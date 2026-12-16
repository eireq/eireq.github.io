import test from "node:test";
import assert from "node:assert/strict";

import { findByName } from "../../src/emoji/emojiSim.js";
import {
  buildBoard,
  dailySecret,
  loadClosest,
  normalizeClosest,
  randomSecret,
  recordDailyGuess,
  recordPractice,
  shareClosestText,
} from "../../src/emoji/closest.js";

function memoryStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
    dump: () => Object.fromEntries(data),
  };
}

const soccer = findByName("soccer ball");
const goal = findByName("goal net");
const pizza = findByName("pizza");
const basketball = findByName("basketball");

test("the daily secret is one familiar emoji per utc day", () => {
  const first = dailySecret("2026-12-16");
  assert.ok(first);
  assert.deepEqual(first, dailySecret("2026-12-16"));
  assert.ok(first.familiar);
});

test("the daily answer cycles through the whole pool before repeating", () => {
  const start = Date.parse("2026-12-17T12:00:00Z");
  const seen = new Map();
  let repeats = 0;
  for (let day = 0; day < 400; day += 1) {
    const key = new Date(start + day * 86400000).toISOString().slice(0, 10);
    const secret = dailySecret(key);
    if (seen.has(secret.name)) repeats += 1;
    // never the same emoji two days running
    if (day > 0) assert.notEqual(secret.name, dailySecret(new Date(start + (day - 1) * 86400000).toISOString().slice(0, 10)).name);
    seen.set(secret.name, day);
  }
  assert.equal(repeats, 0, `saw ${repeats} repeats in 400 days`);
  assert.ok(seen.size >= 400);
});

test("practice secrets come from the familiar pool", () => {
  for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
    const secret = randomSecret(() => roll);
    assert.ok(secret.familiar, secret.name);
  }
});

test("progress survives a round trip and drops another day", () => {
  const storage = memoryStorage();
  let progress = loadClosest("2026-12-16", storage);
  assert.equal(progress.daily.guesses.length, 0);

  progress = recordDailyGuess(progress, "2026-12-16", goal, pizza, storage);
  assert.equal(progress.daily.guesses.length, 1);
  assert.equal(progress.daily.solved, false);

  const reloaded = loadClosest("2026-12-16", storage);
  assert.equal(reloaded.daily.guesses.length, 1);
  assert.equal(reloaded.daily.guesses[0].name, "pizza");

  const tomorrow = loadClosest("2026-12-17", storage);
  assert.equal(tomorrow.daily.guesses.length, 0);
});

test("a repeat guess does nothing", () => {
  const storage = memoryStorage();
  let progress = loadClosest("2026-12-16", storage);
  progress = recordDailyGuess(progress, "2026-12-16", goal, pizza, storage);
  progress = recordDailyGuess(progress, "2026-12-16", goal, pizza, storage);
  assert.equal(progress.daily.guesses.length, 1);
});

test("solving locks the day and extends the streak", () => {
  const storage = memoryStorage();
  let progress = loadClosest("2026-12-15", storage);
  progress = recordDailyGuess(progress, "2026-12-15", goal, goal, storage);
  assert.equal(progress.daily.solved, true);
  assert.equal(progress.streak, 1);

  const nextDay = loadClosest("2026-12-16", storage);
  assert.equal(nextDay.streak, 1);
  progress = recordDailyGuess(nextDay, "2026-12-16", pizza, pizza, storage);
  assert.equal(progress.streak, 2);

  // a third guess on the same solved day changes nothing
  progress = recordDailyGuess(progress, "2026-12-16", pizza, soccer, storage);
  assert.equal(progress.daily.guesses.length, 1);
  assert.equal(progress.streak, 2);
});

test("a skipped day starts the streak again", () => {
  const storage = memoryStorage();
  let progress = loadClosest("2026-12-10", storage);
  progress = recordDailyGuess(progress, "2026-12-10", goal, goal, storage);
  const later = loadClosest("2026-12-14", storage);
  const fresh = recordDailyGuess(later, "2026-12-14", pizza, pizza, storage);
  assert.equal(fresh.streak, 1);
});

test("a wrong guess keeps the day open", () => {
  const storage = memoryStorage();
  let progress = loadClosest("2026-12-16", storage);
  progress = recordDailyGuess(progress, "2026-12-16", goal, pizza, storage);
  assert.equal(progress.daily.solved, false);
  assert.equal(progress.streak, 0);
  assert.equal(progress.lastWin, null);
});

test("practice keeps no streak", () => {
  let progress = normalizeClosest(null, "2026-12-16");
  progress = recordPractice(progress, goal, pizza);
  progress = recordPractice(progress, goal, goal);
  assert.equal(progress.daily.solved, true);
  assert.equal(progress.daily.solvedIn, 2);
  assert.equal(progress.streak, 0);
  assert.equal(progress.solved, 1);
});

test("the board sorts guesses by rank and marks the best one", () => {
  const rows = [pizza, basketball, soccer];
  const board = buildBoard(goal, rows);
  assert.equal(board.rows.length, 3);
  assert.equal(board.total > 500, true);
  const solvedRow = board.rows.find((row) => row.index === goal.index);
  assert.equal(solvedRow, undefined);
  assert.ok(board.best.rank > 1);
  assert.ok(board.rows.every((row) => row.heat >= 1 && row.heat <= 5));
  const soccerRow = board.rows.find((row) => row.index === soccer.index);
  const pizzaRow = board.rows.find((row) => row.index === pizza.index);
  assert.ok(soccerRow.rank < pizzaRow.rank);
});

test("the board marks a solved guess", () => {
  const board = buildBoard(goal, [pizza, goal]);
  const row = board.rows.find((item) => item.index === goal.index);
  assert.equal(row.solved, true);
  assert.equal(row.heat, 0);
  assert.equal(row.rank, 1);
});

test("share text stays short and points at the game", () => {
  const board = buildBoard(goal, [pizza, soccer]);
  const text = shareClosestText({ dateKey: "2026-12-16", rows: board.rows, solved: false });
  assert.match(text, /eire closest 2026-12-16/);
  assert.match(text, /https:\/\/eireq\.github\.io\/games\/closest/);
  assert.ok(text.split("\n").length <= 4);
});

test("stored guesses that no longer exist are dropped quietly", () => {
  const storage = memoryStorage({
    eireEmojiClosest: JSON.stringify({
      dateKey: "2026-12-16",
      daily: { guesses: ["pizza", "not an emoji"], solved: false, solvedIn: null },
      streak: 3,
      lastWin: "2026-12-15",
    }),
  });
  const progress = loadClosest("2026-12-16", storage);
  assert.equal(progress.daily.guesses.length, 1);
  assert.equal(progress.streak, 3);
});
