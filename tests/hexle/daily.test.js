import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY,
  dailySecret,
  loadDaily,
  normalizeDaily,
  recordDaily,
  saveGuesses,
  shiftDateKey,
  visibleStreak,
} from "../../src/hexle/daily.js";
import { LENGTH, isFullGuess } from "../../src/hexle/logic.js";

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(String(key), String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

test("the daily number is stable, four hex digits, and moves with the day", () => {
  const first = dailySecret("2026-12-16");
  assert.equal(dailySecret("2026-12-16"), first);
  assert.equal(isFullGuess(first), true);
  assert.equal(first.length, LENGTH);
  assert.match(first, /^[0-9a-f]{4}$/);

  const week = new Set();
  for (let day = 1; day <= 14; day += 1) {
    week.add(dailySecret(`2026-12-${String(day).padStart(2, "0")}`));
  }
  assert.ok(week.size > 1, `expected different numbers, got ${[...week]}`);
});

test("a clean daily starts the streak and extends it on consecutive days", () => {
  const store = memory();
  const first = recordDaily({
    dateKey: "2026-12-16",
    guesses: ["0000", "1a2f"],
    won: true,
    store,
  });
  assert.equal(first.done, true);
  assert.equal(first.won, true);
  assert.equal(first.streak, 1);
  assert.equal(first.lastWin, "2026-12-16");

  const next = recordDaily({
    dateKey: "2026-12-17",
    guesses: ["1a2f"],
    won: true,
    store,
  });
  assert.equal(next.streak, 2);
  assert.equal(next.lastWin, "2026-12-17");
});

test("a loss locks the day and clears the streak", () => {
  const store = memory();
  recordDaily({ dateKey: "2026-12-16", guesses: ["1a2f"], won: true, store });
  const lost = recordDaily({
    dateKey: "2026-12-17",
    guesses: ["0000", "0001"],
    won: false,
    store,
  });
  assert.equal(lost.done, true);
  assert.equal(lost.won, false);
  assert.equal(lost.streak, 0);
  assert.equal(lost.lastWin, null);

  const back = recordDaily({
    dateKey: "2026-12-18",
    guesses: ["1a2f"],
    won: true,
    store,
  });
  assert.equal(back.streak, 1);
});

test("the daily only records once per day", () => {
  const store = memory();
  recordDaily({ dateKey: "2026-12-16", guesses: ["0000", "0001"], won: false, store });
  const again = recordDaily({
    dateKey: "2026-12-16",
    guesses: ["1a2f"],
    won: true,
    store,
  });
  assert.equal(again.won, false);
  assert.equal(again.guesses.length, 2);
});

test("guesses survive a reload", () => {
  const store = memory();
  recordDaily({ dateKey: "2026-12-16", guesses: ["0000", "1a2e"], won: false, store });
  const reloaded = loadDaily("2026-12-16", store);
  assert.deepEqual(reloaded.guesses, ["0000", "1a2e"]);
  assert.equal(reloaded.done, true);
});

test("an unfinished daily resumes where it was left", () => {
  const store = memory();
  const kept = saveGuesses({ dateKey: "2026-12-16", guesses: ["0000", "1a2e"], store });
  assert.equal(kept.done, false);
  assert.deepEqual(kept.guesses, ["0000", "1a2e"]);

  const resumed = loadDaily("2026-12-16", store);
  assert.equal(resumed.done, false);
  assert.deepEqual(resumed.guesses, ["0000", "1a2e"]);

  // finishing after a resume still records normally
  const done = recordDaily({
    dateKey: "2026-12-16",
    guesses: ["0000", "1a2e", "1a2f"],
    won: true,
    store,
  });
  assert.equal(done.done, true);
  assert.equal(done.streak, 1);
  assert.equal(done.guesses.length, 3);
});

test("a finished daily is never reopened by saving guesses", () => {
  const store = memory();
  recordDaily({ dateKey: "2026-12-16", guesses: ["1a2f"], won: true, store });
  const after = saveGuesses({ dateKey: "2026-12-16", guesses: ["0000"], store });
  assert.equal(after.done, true);
  assert.deepEqual(after.guesses, ["1a2f"]);
  assert.equal(after.streak, 1);
});

test("a new utc day reopens the daily but keeps the streak in view", () => {
  const store = memory();
  recordDaily({ dateKey: "2026-12-16", guesses: ["1a2f"], won: true, store });

  const tomorrow = loadDaily("2026-12-17", store);
  assert.equal(tomorrow.done, false);
  assert.deepEqual(tomorrow.guesses, []);
  assert.equal(tomorrow.streak, 1);
  assert.equal(visibleStreak(tomorrow, "2026-12-17"), 1);

  const later = loadDaily("2026-12-19", store);
  assert.equal(visibleStreak(later, "2026-12-19"), 0);
});

test("junk in storage does not throw or leak a win", () => {
  const store = memory();
  store.setItem(STORAGE_KEY, "{not json");
  const broken = loadDaily("2026-12-16", store);
  assert.equal(broken.done, false);
  assert.equal(broken.won, false);

  store.setItem(
    STORAGE_KEY,
    JSON.stringify({ dateKey: "2026-12-16", done: "yes", won: "yes", guesses: "1a2f" }),
  );
  const odd = loadDaily("2026-12-16", store);
  assert.equal(odd.done, true);
  assert.equal(odd.won, true);
  assert.deepEqual(odd.guesses, []);
});

test("normalizeDaily keeps a usable shape and drops non-string guesses", () => {
  const fresh = normalizeDaily(null, "2026-12-16");
  assert.deepEqual(fresh, {
    dateKey: "2026-12-16",
    done: false,
    won: false,
    guesses: [],
    streak: 0,
    lastWin: null,
  });

  const mixed = normalizeDaily(
    { dateKey: "2026-12-16", done: true, won: true, guesses: ["0000", 5, null, "1a2f"] },
    "2026-12-16",
  );
  assert.deepEqual(mixed.guesses, ["0000", "1a2f"]);
});

test("shiftDateKey moves by whole utc days", () => {
  assert.equal(shiftDateKey("2026-12-16", -1), "2026-12-15");
  assert.equal(shiftDateKey("2026-01-01", 1), "2026-01-02");
  assert.equal(shiftDateKey("2026-02-28", 1), "2026-03-01");
});
