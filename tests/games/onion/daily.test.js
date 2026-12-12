import test from "node:test";
import assert from "node:assert/strict";
import {
  loadOnionDaily,
  onionDailyShareText,
  recordOnionDaily,
  shiftDateKey,
  visibleStreak,
} from "../../../src/games/onion/daily.js";

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
  },
};

function reset() {
  store.clear();
}

function cleanSummary(overrides = {}) {
  return {
    wpm: 72,
    onions: 8,
    mistakes: 0,
    board: "onion",
    blocked: false,
    ...overrides,
  };
}

function missSummary(overrides = {}) {
  return {
    wpm: 61,
    onions: 6,
    mistakes: 2,
    board: "mistake",
    blocked: false,
    ...overrides,
  };
}

test("a clean daily starts the streak at 1 and extends on consecutive days", () => {
  reset();
  const first = recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary(),
  });
  assert.equal(first.done, true);
  assert.equal(first.clean, true);
  assert.equal(first.streak, 1);
  assert.equal(first.lastWin, "2026-10-24");
  assert.equal(first.title, "speedy");

  const next = recordOnionDaily({
    dateKey: "2026-10-25",
    summary: cleanSummary({ wpm: 105 }),
  });
  assert.equal(next.streak, 2);
  assert.equal(next.lastWin, "2026-10-25");
  assert.equal(next.title, "blistering");
});

test("a mistake day clears the streak, and the next clean starts at 1", () => {
  reset();
  recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary(),
  });
  const lost = recordOnionDaily({
    dateKey: "2026-10-25",
    summary: missSummary(),
  });
  assert.equal(lost.done, true);
  assert.equal(lost.clean, false);
  assert.equal(lost.streak, 0);
  assert.equal(lost.lastWin, null);
  assert.equal(lost.board, "mistake");

  const again = recordOnionDaily({
    dateKey: "2026-10-26",
    summary: cleanSummary({ wpm: 40 }),
  });
  assert.equal(again.streak, 1);
  assert.equal(again.lastWin, "2026-10-26");
});

test("a second record on the same day is ignored", () => {
  reset();
  recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary({ wpm: 50 }),
  });
  const again = recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary({ wpm: 120, onions: 20 }),
  });
  assert.equal(again.wpm, 50);
  assert.equal(again.onions, 8);
  assert.equal(again.streak, 1);
});

test("a blocked script run does not lock the day", () => {
  reset();
  const blocked = recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary({ blocked: true, wpm: 200 }),
  });
  assert.equal(blocked.done, false);
  assert.equal(blocked.wpm, null);

  const open = loadOnionDaily("2026-10-24");
  assert.equal(open.done, false);
});

test("visibleStreak drops after a skipped day", () => {
  reset();
  const won = recordOnionDaily({
    dateKey: "2026-10-24",
    summary: cleanSummary(),
  });
  assert.equal(visibleStreak(won, "2026-10-24"), 1);
  assert.equal(visibleStreak(won, "2026-10-25"), 1);
  assert.equal(visibleStreak(won, "2026-10-26"), 0);

  const later = loadOnionDaily("2026-10-26");
  assert.equal(later.done, false);
  assert.equal(later.streak, 1);
  assert.equal(later.lastWin, "2026-10-24");
  assert.equal(visibleStreak(later, "2026-10-26"), 0);
});

test("share text names the day and links the onion page", () => {
  const text = onionDailyShareText({
    dateKey: "2026-10-24",
    clean: true,
    wpm: 72,
    onions: 8,
    mistakes: 0,
    streak: 3,
    title: "speedy",
  });
  assert.match(text, /eire daily onion 2026-10-24/);
  assert.match(text, /clean · 72 wpm · speedy/);
  assert.match(text, /8 onions · streak 3/);
  assert.match(text, /https:\/\/eireq\.github\.io\/games\/onion/);
});

test("shiftDateKey moves by whole utc days", () => {
  assert.equal(shiftDateKey("2026-10-24", -1), "2026-10-23");
  assert.equal(shiftDateKey("2026-01-01", 1), "2026-01-02");
});
