import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SORT,
  INDEX_SORTS,
  arrangeEntries,
  filterEntries,
  normalizeSort,
} from "../../src/shared/entryIndex.js";

const labelOf = (entry) => entry.label;
const textOf = (entry) => entry.text;

// Names picked so the order is the same whatever locale the collator resolves.
const entries = [
  { path: "/b", label: "banana", text: "the second one", group: "board" },
  { path: "/a", label: "apple", text: "the first one", group: "daily" },
  { path: "/c", label: "coconut", text: "the third one", group: "board" },
  { path: "/d", label: "date", text: "the fourth one", group: "daily" },
];

test("an unknown sort falls back to the default", () => {
  assert.equal(normalizeSort("nope"), DEFAULT_SORT);
  assert.equal(normalizeSort(undefined), DEFAULT_SORT);
  assert.equal(normalizeSort(null), DEFAULT_SORT);
  for (const sort of INDEX_SORTS) assert.equal(normalizeSort(sort), sort);
});

test("sorting by name ignores case and reverses on z to a", () => {
  const asc = arrangeEntries(entries, "name-asc", labelOf).flatMap((s) => s.entries);
  assert.deepEqual(
    asc.map((entry) => entry.path),
    ["/a", "/b", "/c", "/d"],
  );

  const desc = arrangeEntries(entries, "name-desc", labelOf).flatMap((s) => s.entries);
  assert.deepEqual(
    desc.map((entry) => entry.path),
    ["/d", "/c", "/b", "/a"],
  );

  assert.deepEqual(arrangeEntries(entries, "name-asc", labelOf).map((s) => s.id), [""]);
});

test("grouping follows the page's group order and keeps the order inside a group", () => {
  const sections = arrangeEntries(entries, "group", labelOf, ["daily", "board"]);
  assert.deepEqual(
    sections.map((section) => section.id),
    ["daily", "board"],
  );
  assert.deepEqual(
    sections[0].entries.map((entry) => entry.path),
    ["/a", "/d"],
  );
  assert.deepEqual(
    sections[1].entries.map((entry) => entry.path),
    ["/b", "/c"],
  );
});

test("a group missing from the page's order still shows up, and empty groups are dropped", () => {
  const withExtra = [...entries, { path: "/e", label: "fig", text: "x", group: "other" }];
  const sections = arrangeEntries(withExtra, "group", labelOf, ["board", "empty"]);
  assert.deepEqual(
    sections.map((section) => section.id),
    ["board", "daily", "other"],
  );
});

test("search matches the label, the description, or the path", () => {
  assert.deepEqual(
    filterEntries(entries, "first", labelOf, textOf).map((entry) => entry.path),
    ["/a"],
  );
  assert.deepEqual(
    filterEntries(entries, "COCONUT", labelOf, textOf).map((entry) => entry.path),
    ["/c"],
  );
  assert.deepEqual(
    filterEntries(entries, "  /d  ", labelOf, textOf).map((entry) => entry.path),
    ["/d"],
  );
  assert.equal(filterEntries(entries, "", labelOf, textOf).length, 4);
  assert.equal(filterEntries(entries, "zzz", labelOf, textOf).length, 0);
});

test("the arrangements do not mutate the entry list", () => {
  const copy = entries.map((entry) => entry.path);
  arrangeEntries(entries, "name-asc", labelOf);
  arrangeEntries(entries, "group", labelOf, ["board", "daily"]);
  filterEntries(entries, "a", labelOf, textOf);
  assert.deepEqual(
    entries.map((entry) => entry.path),
    copy,
  );
});
