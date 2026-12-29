import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const { FIRST_COMMIT, MOSAIC_FLAGS, TIMELINE } = await import("../../src/about/timeline.js");
const { flagExtras, monthsSince } = await import("../../src/about/aboutData.js");
const { messages } = await import("../../src/i18n.js");

const flags = JSON.parse(
  (await import("node:fs")).readFileSync(
    new URL("../../src/flags/master_flags.json", import.meta.url),
    "utf8",
  ),
);

test("every timeline entry is dated, ordered and translated", () => {
  const dates = TIMELINE.map((entry) => entry.date);
  for (const date of dates) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/, `${date} is not a date key`);
  }
  // newest last, so the list reads down the page like a history
  assert.deepEqual(dates, [...dates].sort(), "the timeline is out of order");

  for (const entry of TIMELINE) {
    for (const key of [entry.title, entry.text]) {
      for (const locale of ["eng", "deu", "rus", "slk", "kgn"]) {
        const text = messages[locale].about[key];
        assert.equal(typeof text, "string", `${locale} about.${key} is missing`);
        assert.ok(text.trim().length > 0, `${locale} about.${key} is empty`);
      }
    }
  }
});

test("every highlight resolves its label and kicker in every locale", () => {
  // a key missing its `about.` prefix renders the raw key on the page, which is
  // exactly the bug this caught when the section was first written. The check
  // covers the data file and the template calls, because the prefix can be
  // added in either place.
  const source = readFileSync(
    new URL("../../src/views/AboutMeView.vue", import.meta.url),
    "utf8",
  );
  const block = source.slice(source.indexOf("const HIGHLIGHTS"), source.indexOf("const highlights ="));
  // kickers and blurbs are bare keys the view prefixes with "about."; labels
  // are full keys
  const keys = [
    ...[...block.matchAll(/"((?:games|tools)\.[A-Za-z]+)"/g)].map((m) => m[1]),
    ...[...block.matchAll(/(?:kicker|text): "(highlight[A-Za-z]+)"/g)].map(
      (m) => `about.${m[1]}`,
    ),
  ];
  assert.ok(keys.length >= 12, `only ${keys.length} highlight keys to check`);

  // and the template has to actually prefix the bare ones
  assert.match(source, /t\(`about\.\$\{item\.kicker\}`\)/);
  assert.match(source, /t\(`about\.\$\{item\.text\}`\)/);

  const read = (locale, key) =>
    key.split(".").reduce((value, part) => value?.[part], messages[locale]);

  for (const key of keys) {
    for (const locale of ["eng", "deu", "rus", "slk", "kgn"]) {
      const text = read(locale, key);
      assert.equal(typeof text, "string", `${locale} ${key} is missing`);
      assert.ok(text.trim().length > 0, `${locale} ${key} is empty`);
    }
  }
});

test("every timeline date is in the past or today", () => {
  // a future date would render as a milestone that has not happened yet
  const today = new Date().toISOString().slice(0, 10);
  for (const entry of TIMELINE) {
    assert.ok(entry.date <= today, `${entry.date} is in the future`);
  }
});

test("the timeline starts on the account, not on the website", () => {
  assert.equal(TIMELINE[0].date, "2026-02-13");
  assert.equal(TIMELINE[0].kind, "start");
  // and the first commit is the second thing that happened
  assert.equal(TIMELINE[1].date, FIRST_COMMIT);
});

test("every flag in the mosaic is in the corpus", () => {
  const names = new Set(flags.map((flag) => flag.name));
  const missing = MOSAIC_FLAGS.filter((name) => !names.has(name));
  assert.deepEqual(missing, [], "these mosaic flags are not in the corpus");
});

test("the mosaic is big enough to read as a wall", () => {
  assert.ok(MOSAIC_FLAGS.length >= 24, `only ${MOSAIC_FLAGS.length} flags`);
});

test("the github picture is shipped locally", () => {
  // the page falls back to it whenever discord says nothing, so a missing file
  // would leave the hero empty for most visitors
  const path = new URL("../../public/me/github-avatar.jpg", import.meta.url);
  assert.ok(existsSync(path), "public/me/github-avatar.jpg is missing");
});

test("corpus extras are counted, not hand-typed", () => {
  const extras = flagExtras(flags);
  const dated = flags.filter((flag) => flag.adoptionDate).length;
  assert.equal(extras.dated, dated);
  assert.ok(extras.designers > 0, "no designers found");
  assert.ok(extras.designers < 100, "the designer field is probably not a name");
});

test("corpus extras survive an empty or broken corpus", () => {
  assert.deepEqual(flagExtras([]), { designers: 0, dated: 0, oldest: "" });
  assert.deepEqual(flagExtras(null), { designers: 0, dated: 0, oldest: "" });
  const extras = flagExtras([{ designer: "  ", adoptionDate: "" }, {}]);
  assert.equal(extras.designers, 0);
  assert.equal(extras.dated, 0);
});

test("months since counts whole months only", () => {
  const start = "2026-08-13";
  assert.equal(monthsSince(start, new Date("2026-08-12T00:00:00Z")), -1);
  assert.equal(monthsSince(start, new Date("2026-08-13T00:00:00Z")), 0);
  assert.equal(monthsSince(start, new Date("2026-09-12T00:00:00Z")), 0);
  assert.equal(monthsSince(start, new Date("2026-09-13T00:00:00Z")), 1);
  assert.equal(monthsSince(start, new Date("2026-12-29T00:00:00Z")), 4);
  assert.equal(monthsSince("", new Date()), 0);
  assert.equal(monthsSince("not-a-date", new Date()), 0);
});
