import assert from "node:assert/strict";
import test from "node:test";

import {
  compareWeekQuery,
  editorialEntries,
  pickFlagOfTheWeek,
  shiftWeekKey,
  utcWeekKey,
  weekIndex,
  weekKeyToMonday,
  weekRange,
  weekSchedule,
} from "../../src/flags/flagOfTheWeek.js";

// a small corpus that still contains every written-up flag the module knows.
// the parenthetical and the "Flag of" prefix are here on purpose: the real
// corpus has both, and a write-up has to find its flag anyway
const NAMES = [
  "Saint Pierre and Miquelon (local)",
  "Armenia",
  "Slovakia",
  "Ireland",
  "Bhutan",
  "Nepal",
  "South Africa",
  "Mozambique",
  "Principality of Wales",
  "Kiribati",
];

const FLAGS = NAMES.map((name, index) => ({
  name: `Flag of ${name}`,
  category: "Country",
  svgUrl: `https://example.test/${index}.svg`,
  adoptionDate: "1990-01-01",
}));

test("iso week keys are stable and pad to two digits", () => {
  assert.equal(utcWeekKey(new Date("2026-01-01T12:00:00Z")), "2026-W01");
  assert.equal(utcWeekKey(new Date("2026-01-05T00:00:00Z")), "2026-W02");
  assert.equal(utcWeekKey(new Date("2026-12-28T00:00:00Z")), "2026-W53");
});

test("a week key maps back to its monday", () => {
  assert.equal(weekKeyToMonday("2026-W53").toISOString(), "2026-12-28T00:00:00.000Z");
  assert.equal(weekKeyToMonday("2026-W01").toISOString(), "2025-12-29T00:00:00.000Z");
  assert.equal(weekKeyToMonday("not-a-week"), null);
  assert.equal(weekKeyToMonday("2026-W54"), null);
});

test("weeks step backwards across a year boundary", () => {
  assert.equal(shiftWeekKey("2026-W01", -1), "2025-W52");
  assert.equal(shiftWeekKey("2025-W52", 1), "2026-W01");
  assert.equal(shiftWeekKey("2026-W10", -3), "2026-W07");
  assert.equal(shiftWeekKey("2026-W10", 0), "2026-W10");
});

test("week index counts whole weeks from a fixed monday", () => {
  assert.equal(weekIndex("1970-W02") - weekIndex("1970-W01"), 1);
  assert.equal(weekIndex("2026-W01") - weekIndex("2025-W01"), 52);
  assert.equal(weekIndex("garbage"), 0);
});

test("a week range is monday to sunday", () => {
  assert.deepEqual(weekRange("2026-W53"), { start: "2026-12-28", end: "2027-01-03" });
});

test("every editorial entry carries a one-liner and a longer write-up", () => {
  const entries = editorialEntries(FLAGS);
  assert.equal(entries.length, NAMES.length);
  for (const entry of entries) {
    assert.ok(entry.blurb.length > 40, entry.name);
    assert.ok(entry.writeUp.length >= entry.blurb.length, entry.name);
    assert.ok(entry.flag, entry.name);
  }
  // the long version must not be a copy of the short one
  for (const entry of entries) {
    assert.notEqual(entry.writeUp, entry.blurb, entry.name);
  }
});

test("a qualified record name still finds its write-up", () => {
  // the corpus stores "Flag of Saint Pierre and Miquelon (local)"
  const names = editorialEntries(FLAGS).map((entry) => entry.name);
  assert.ok(names.includes("Saint Pierre and Miquelon (local)"), names.join(", "));
  assert.ok(names.includes("Principality of Wales"), names.join(", "));
});

test("the archive is a full rotation: no repeats until every flag has had a week", () => {
  const schedule = weekSchedule(FLAGS, { weeks: NAMES.length, now: new Date("2026-12-28T00:00:00Z") });
  assert.equal(schedule.length, NAMES.length);
  const names = schedule.map((entry) => entry.name);
  assert.equal(new Set(names).size, NAMES.length, names.join(", "));
  assert.deepEqual(
    schedule.map((entry) => entry.weekKey),
    ["2026-W53", "2026-W52", "2026-W51", "2026-W50", "2026-W49", "2026-W48", "2026-W47", "2026-W46", "2026-W45", "2026-W44"],
  );
});

test("the current week is first, marked, and the same as the home page pick", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  const schedule = weekSchedule(FLAGS, { now });
  const current = schedule[0];
  assert.equal(current.isCurrent, true);
  assert.equal(current.weekKey, "2026-W53");
  assert.deepEqual(current.range, { start: "2026-12-28", end: "2027-01-03" });
  assert.deepEqual(current.flag, pickFlagOfTheWeek(FLAGS, "2026-W53").flag);
  assert.equal(schedule[1].isCurrent, false);
});

test("each entry links to the week before it", () => {
  const schedule = weekSchedule(FLAGS, { weeks: 4, now: new Date("2026-12-28T00:00:00Z") });
  assert.equal(schedule[0].previous.name, schedule[1].name);
  assert.equal(schedule[1].previous.name, schedule[2].name);
  // the last entry still gets a partner, resolved one week past the list
  const last = schedule[schedule.length - 1];
  assert.ok(last.previous);
  assert.notEqual(last.previous.name, last.name);
});

test("the compare link fills both sides of /compare", () => {
  const schedule = weekSchedule(FLAGS, { weeks: 3, now: new Date("2026-12-28T00:00:00Z") });
  const query = compareWeekQuery(schedule[0]);
  assert.equal(query.path, "/compare");
  assert.equal(query.query.a, schedule[0].name);
  assert.equal(query.query.b, schedule[0].previous.name);
  assert.equal(compareWeekQuery(null), null);
});

test("a flag with no editorial write-up falls back to the country pool", () => {
  const pool = [
    { name: "Flag of Peru", category: "Country", svgUrl: "https://example.test/peru.svg", funFact: "A fun fact." },
    { name: "Flag of Chile", category: "Country", svgUrl: "https://example.test/chile.svg", funFact: "Another fact." },
  ];
  const pick = pickFlagOfTheWeek(pool, "2026-W53");
  assert.ok(pool.includes(pick.flag));
  assert.equal(pick.weekKey, "2026-W53");
  assert.ok(pick.blurb.length > 0);
  assert.ok(pick.writeUp.length > 0);
  assert.equal(pickFlagOfTheWeek([], "2026-W53"), null);
});
