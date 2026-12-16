import test from "node:test";
import assert from "node:assert/strict";
import { QUIZ_MODE_VALUES } from "../../src/flags/flags.js";
import { GAMES } from "../../src/connect/logic.js";
import { CAVE_MODES, ROOF_MODES } from "../../src/run/logic.js";
import {
  describeTodayGame,
  latestWhatsNew,
  pickTodayDaily,
  pickTodayGame,
} from "../../src/home/todayStrip.js";
import { whatsNew } from "../../src/whatsnew/whatsNew.js";

test("daily highlight flips with the utc day and stays put", () => {
  assert.equal(pickTodayDaily("2026-12-02"), "flag");
  assert.equal(pickTodayDaily("2026-12-01"), "pi");
  assert.equal(pickTodayDaily("2026-12-01"), pickTodayDaily("2026-12-01"));
});

test("today's game is stable, playable, and not the daily flag", () => {
  const first = pickTodayGame("2026-12-01");
  assert.deepEqual(pickTodayGame("2026-12-01"), first);
  assert.notEqual(first.path, "/games/daily");

  const seen = new Set();
  for (let day = 1; day <= 28; day += 1) {
    const key = `2026-12-${String(day).padStart(2, "0")}`;
    const dest = pickTodayGame(key);
    seen.add(JSON.stringify(dest));
    assert.notEqual(dest.path, "/games/daily");
    const info = describeTodayGame(dest);
    assert.ok(info.titleKey || info.title, JSON.stringify(dest));

    if (dest.path === "/games/connect") {
      assert.ok(GAMES.some((game) => game.id === dest.query.g));
      assert.ok(dest.query.mode === "hotseat" || dest.query.mode === "practice");
    } else if (dest.path === "/games/hexo") {
      assert.ok(dest.query.b === "8" || dest.query.b === "13");
    } else if (dest.path === "/games/kerf") {
      assert.equal(dest.query.go, "1");
      assert.ok(CAVE_MODES.some((mode) => mode.id === dest.query.mode));
    } else if (dest.path === "/games/roof") {
      assert.equal(dest.query.go, "1");
      assert.ok(ROOF_MODES.some((mode) => mode.id === dest.query.mode));
    } else if (dest.path === "/games/flagquiz") {
      assert.equal(dest.query.go, "1");
      assert.ok(QUIZ_MODE_VALUES.includes(dest.query.mode));
    } else if (dest.path === "/games/onion" || dest.path === "/games/racing") {
      assert.equal(dest.query.go, "1");
    } else if (dest.path === "/games/hexle") {
      assert.equal(dest.query.go, "1");
    } else {
      // any other game page is fine as long as it is one of ours and not the
      // daily card; listing them here breaks whenever a game is added
      assert.match(dest.path, /^\/games\/[\w-]+$/);
    }
  }
  assert.ok(seen.size > 1, "expected the game to change across the month");
});

test("what's new line is the newest item", () => {
  const newest = whatsNew[0];
  assert.deepEqual(latestWhatsNew(), {
    date: newest.date,
    label: newest.items[0].label,
    text: newest.items[0].text,
    to: newest.items[0].to,
  });
  assert.equal(latestWhatsNew([]), null);
});
