import test from "node:test";
import assert from "node:assert/strict";
import { formatWhatsNewDate, whatsNew } from "../../src/whatsnew/whatsNew.js";

const PAGES = new Set([
  "/",
  "/me",
  "/games",
  "/tools",
  "/tools/periodic",
  "/tools/gravity",
  "/tools/pi",
  "/games/kerf",
  "/games/roof",
  "/games/onion",
  "/games/hexle",
  "/games/closest",
  "/dum",
  "/lingo",
  "/tiers",
  "/games/connect",
  "/games/connect/rules",
  "/games/daily",
  "/games/flagquiz",
  "/games/go",
  "/games/hexo",
  "/games/otrio",
  "/games/hexchess",
  "/flagdb/weeks",
  "/compare",
  "/saves",
  "/pumpernickel",
  "/jpol",
  "/eirchess",
  "/coldwar",
  "/rc",
]);

test("what's new is a newest-first list of on-site pages", () => {
  assert.ok(whatsNew.length > 0);
  const dates = whatsNew.map((entry) => entry.date);
  assert.deepEqual(dates, [...dates].sort().reverse());

  for (const entry of whatsNew) {
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(Number.isNaN(Date.parse(`${entry.date}T00:00:00Z`)), false);
    assert.ok(entry.items.length > 0);
    for (const item of entry.items) {
      assert.equal(typeof item.label, "string");
      assert.ok(item.label.length > 0);
      assert.equal(typeof item.text, "string");
      assert.ok(item.text.length > 10);
      assert.ok(PAGES.has(item.to), item.to);
    }
  }
});

test("dates read as day month year", () => {
  assert.equal(formatWhatsNewDate("2026-12-01"), "1 dec 2026");
  assert.equal(formatWhatsNewDate("2026-10-06"), "6 oct 2026");
});
