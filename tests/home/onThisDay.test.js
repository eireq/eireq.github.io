// The homepage's "on this day" card is only as good as the corpus dates behind
// it, and two of those are booby-trapped: rows repeat by name, and 1 January is
// a "year known, day unknown" placeholder rather than a real date. Both are
// pinned here so a later corpus refresh cannot quietly turn the card into a
// wall of 1,159 flags.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  PLACEHOLDER_DAYS,
  dedupeFlags,
  eventsOn,
  formatDayMonth,
  pickOnThisDay,
} from "../../src/home/onThisDay.js";

const corpus = JSON.parse(
  readFileSync(new URL("../../src/flags/master_flags.json", import.meta.url), "utf8"),
);

test("rows that share a name are merged into one flag", () => {
  const merged = dedupeFlags(corpus);
  assert.ok(merged.length < corpus.length, "expected duplicates to collapse");
  assert.equal(new Set(merged.map((flag) => flag.name)).size, merged.length);

  // this one is filed four times, and used to be counted four times
  const hungary = merged.filter((flag) => flag.name === "Flag of Kingdom of Hungary (1000–1301)");
  assert.equal(hungary.length, 1);
  assert.equal(hungary[0].adoptionDate, "1000-12-31");
});

test("31 december keeps its adopted flag and all seven abolitions", () => {
  const events = eventsOn("12-31", dedupeFlags(corpus));
  assert.deepEqual(
    events.adopted.map((entry) => entry.short),
    ["Kingdom of Hungary (1000–1301)"],
  );
  assert.equal(events.abolished.length, 7);
  assert.ok(events.abolished.some((entry) => entry.short === "Czechoslovakia"));
  // oldest first, so the card reads as a timeline
  const years = events.abolished.map((entry) => entry.year);
  assert.deepEqual(years, [...years].sort((a, b) => a - b));
});

test("a day with no history walks forward instead of showing an empty card", () => {
  // 02-09 has nothing in the corpus at all
  assert.equal(eventsOn("02-09", dedupeFlags(corpus)).adopted.length, 0);

  const picked = pickOnThisDay(corpus, "2026-02-09");
  assert.ok(picked, "expected a fallback day");
  assert.equal(picked.exact, false);
  assert.equal(picked.requested, "02-09");
  assert.ok(picked.adopted.length + picked.abolished.length > 0);
  assert.ok(picked.daysAhead > 0 && picked.daysAhead < 366);
});

test("1 january is treated as a placeholder, never as the featured day", () => {
  assert.ok(PLACEHOLDER_DAYS.has("01-01"));

  // the raw count is absurd on purpose: it is what makes 01-01 unusable
  const raw = eventsOn("01-01", dedupeFlags(corpus));
  assert.ok(raw.adopted.length > 500, `expected the placeholder pile, got ${raw.adopted.length}`);

  const picked = pickOnThisDay(corpus, "2026-01-01");
  assert.ok(picked);
  assert.notEqual(picked.dateKey, "01-01");
  assert.ok(picked.adopted.length < 100, "the placeholder day leaked into the card");
});

test("a real day is used as-is", () => {
  const picked = pickOnThisDay(corpus, "2026-08-15");
  assert.equal(picked.dateKey, "08-15");
  assert.equal(picked.exact, true);
  assert.equal(picked.daysAhead, 0);
  // south korea, india, bahrain, and two older koreas
  assert.ok(picked.adopted.some((entry) => entry.short === "India"));
});

test("bc dates and junk are skipped rather than throwing", () => {
  const flags = [
    { name: "Flag of Dacia", adoptionDate: "-0059-01-0", cancellationDate: "-0028-06-14" },
    { name: "Flag of Nowhere", adoptionDate: "not a date", cancellationDate: null },
    { name: "Flag of Somewhere", adoptionDate: "1900-06-14", cancellationDate: null },
  ];
  const events = eventsOn("06-14", dedupeFlags(flags));
  assert.deepEqual(
    events.adopted.map((entry) => entry.short),
    ["Somewhere"],
  );
});

test("the day label reads as a date", () => {
  assert.equal(formatDayMonth("12-31"), "31 December");
  assert.equal(formatDayMonth("08-15", "de"), "15 August");
  assert.equal(formatDayMonth("nonsense"), "");
});
