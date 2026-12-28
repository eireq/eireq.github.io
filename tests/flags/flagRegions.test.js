import test from "node:test";
import assert from "node:assert/strict";
import {
  filterFlagsByMode,
  isCorrectFlagAnswer,
  QUIZ_MODE_VALUES,
  shortName,
} from "../../src/flags/flags.js";
import {
  filterFlagsByRegion,
  flagRegion,
  REGION_VALUES,
  regionCounts,
  regionForName,
} from "../../src/flags/flagRegions.js";
import { flagKey, markSeen, readSeenWeek, writeSeenWeek } from "../../src/flagquiz/seenFlags.js";
import { isExpired, remainingMs, timerLabel, TIMER_OPTIONS } from "../../src/flagquiz/quizTimer.js";
import flags from "../../src/flags/master_flags.json" with { type: "json" };

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
}

test("every country flag belongs to exactly one region", () => {
  const countries = filterFlagsByMode(flags, "countries");
  const counts = regionCounts(countries);
  assert.equal(
    Object.values(counts).reduce((sum, count) => sum + count, 0),
    countries.length,
  );
  for (const flag of countries) {
    assert.ok(REGION_VALUES.includes(flagRegion(flag)), shortName(flag));
  }
});

test("europe narrows the country pool without replacing the mode", () => {
  const countries = filterFlagsByMode(flags, "countries");
  const europe = filterFlagsByRegion(countries, "europe");
  assert.ok(europe.length > 20);
  assert.ok(europe.length < countries.length);
  const names = europe.map(shortName);
  assert.ok(names.includes("France"));
  assert.ok(names.includes("Poland"));
  assert.equal(names.includes("Japan"), false);
  assert.equal(names.includes("Kenya"), false);
});

test("a flag name always lands in the same region, never two", () => {
  const all = filterFlagsByMode(flags, "all");
  const byName = new Map();
  for (const flag of all) {
    const name = shortName(flag);
    const region = flagRegion(flag);
    if (byName.has(name)) {
      assert.equal(byName.get(name), region, `${name} in two regions`);
    } else {
      byName.set(name, region);
    }
  }
  assert.ok(byName.size > 1000);
});

test("an unknown region leaves the pool alone", () => {
  const all = filterFlagsByMode(flags, "all");
  assert.equal(filterFlagsByRegion(all, "").length, all.length);
  assert.equal(filterFlagsByRegion(all, "atlantis").length, all.length);
});

test("subdivisions inherit the country they belong to", () => {
  const subdivisions = filterFlagsByMode(flags, "subdivisions");
  const europe = filterFlagsByRegion(subdivisions, "europe").map(shortName);
  const northAmerica = filterFlagsByRegion(subdivisions, "north-america").map(shortName);
  assert.ok(europe.includes("Bavaria"));
  assert.ok(northAmerica.includes("California"));
  assert.equal(europe.includes("California"), false);
});

test("historical states are placed by name, not by category", () => {
  assert.equal(regionForName("Flag of the Soviet Union"), "europe");
  assert.equal(regionForName("Flag of the Ottoman Empire"), "asia");
  assert.equal(regionForName("Flag of the Qing dynasty"), "asia");
  assert.equal(regionForName("Flag of Zaire"), "africa");
  assert.equal(regionForName("Flag of the Inca Empire"), "south-america");
});

test("longer place names win, so Georgia the state and Guinea the country stay apart", () => {
  assert.equal(regionForName("Flag of South Georgia and the South Sandwich Islands"), "south-america");
  assert.equal(regionForName("Flag of Papua New Guinea"), "oceania");
  assert.equal(regionForName("Flag of Guinea"), "africa");
  assert.equal(regionForName("Flag of Equatorial Guinea"), "africa");
});

test("organizations and pride flags have no region", () => {
  assert.equal(regionForName("Flag of the United Nations"), "");
  assert.equal(regionForName("Flag of Europe"), "");
  assert.equal(flagRegion({ name: "Flag of NATO", category: "International organization" }), "");
});

test("an accepted answer still works for a flag picked by region", () => {
  const europe = filterFlagsByRegion(filterFlagsByMode(flags, "countries"), "europe");
  const usa = europe.find((flag) => shortName(flag) === "United Kingdom");
  assert.ok(usa);
  assert.equal(isCorrectFlagAnswer("uk", usa), true);
});

test("the seen list is per week and only keeps that week", () => {
  const storage = memory();
  markSeen(["a", "b"], storage, "2026-W52");
  assert.deepEqual([...readSeenWeek(storage, "2026-W52")].sort(), ["a", "b"]);
  assert.deepEqual([...readSeenWeek(storage, "2026-W53")], []);
});

test("marking seen adds to the week and ignores duplicates", () => {
  const storage = memory();
  markSeen(["a"], storage, "2026-W52");
  markSeen(["a", "b"], storage, "2026-W52");
  const seen = readSeenWeek(storage, "2026-W52");
  assert.equal(seen.size, 2);
  assert.equal(seen.has("a"), true);
  assert.equal(seen.has("b"), true);
});

test("a broken or hostile seen list reads as empty", () => {
  const storage = memory();
  storage.setItem("eireFlagQuizSeen", "{not json");
  assert.equal(readSeenWeek(storage, "2026-W52").size, 0);
  storage.setItem("eireFlagQuizSeen", JSON.stringify({ week: "2026-W52", keys: "nope" }));
  assert.equal(readSeenWeek(storage, "2026-W52").size, 0);
  storage.setItem("eireFlagQuizSeen", JSON.stringify({ week: "2026-W52", keys: [1, "", "ok"] }));
  assert.deepEqual([...readSeenWeek(storage, "2026-W52")], ["ok"]);
});

test("the seen list has a ceiling so a long week cannot fill storage", () => {
  const storage = memory();
  const many = Array.from({ length: 3000 }, (_, index) => `flag-${index}`);
  writeSeenWeek(many, storage, "2026-W52");
  assert.equal(readSeenWeek(storage, "2026-W52").size, 2500);
});

test("a timer reads as m:ss and never goes negative", () => {
  assert.equal(timerLabel(0), "0:00");
  assert.equal(timerLabel(9), "0:09");
  assert.equal(timerLabel(60), "1:00");
  assert.equal(timerLabel(125), "2:05");
  assert.equal(timerLabel(-30), "0:00");
  assert.equal(remainingMs(1000, 1250), 0);
  assert.equal(remainingMs(5000, 2000), 3000);
});

test("the clock expires at zero and not before", () => {
  assert.equal(isExpired(1000, 999), false);
  assert.equal(isExpired(1000, 1000), true);
  assert.equal(isExpired(1000, 4000), true);
});

test("the timer choices include no timer and a few real ones", () => {
  assert.ok(TIMER_OPTIONS.includes(0));
  assert.ok(TIMER_OPTIONS.includes(60));
  assert.ok(TIMER_OPTIONS.every((value) => Number.isInteger(value) && value >= 0));
});

test("the quiz modes are still the old six", () => {
  assert.deepEqual(QUIZ_MODE_VALUES, [
    "countries",
    "territorial",
    "historical",
    "subdivisions",
    "organizations",
    "all",
  ]);
});
