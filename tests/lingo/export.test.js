import assert from "node:assert/strict";
import test from "node:test";

import {
  EXPORTS,
  definedPhrases,
  definedWords,
  fileSlug,
  phrasesToCsv,
  wordsToCsv,
  wordsToTsv,
} from "../../src/lingo/export.js";
import { normalizeLanguage, WORDS } from "../../src/lingo/lingo.js";

/** A small language with a few words, a deliberate blank, and two phrases. */
function sample() {
  return normalizeLanguage({
    name: "test-ish",
    words: {
      i: "ami",
      you: "tui",
      hello: "halo",
      the: "-", // deliberately empty: this language has no article
      water: 'va"ter', // a quote, to prove the CSV quoting
    },
    phrases: [
      { from: "good morning", to: "halo sun" },
      { from: "go", to: "vai" },
    ],
  });
}

test("only the words a person actually wrote are exported", () => {
  const words = definedWords(sample());
  // 5 named, but "the" is "-" so it is defined-and-empty, not dropped
  assert.equal(words.length, 5);
  const ids = words.map((w) => w.id).sort();
  assert.deepEqual(ids, ["hello", "i", "the", "water", "you"]);
  // the other ~495 words must not appear as blank rows
  assert.ok(words.length < WORDS.length);
});

test("a hyphen means deliberately empty, and survives the export", () => {
  const words = definedWords(sample());
  const the = words.find((w) => w.id === "the");
  assert.equal(the.word, "");
});

test("an unnamed word is not exported, an empty string is not a word", () => {
  const words = definedWords(normalizeLanguage({ words: { i: "   ", you: "tui" } }));
  assert.deepEqual(words.map((w) => w.id), ["you"]);
});

test("each word is paired with the english it replaces", () => {
  const words = definedWords(sample());
  assert.equal(words.find((w) => w.id === "i").english, "i");
  assert.equal(words.find((w) => w.id === "you").english, "you");
  // a camelCase id becomes readable english
  const camel = normalizeLanguage({ words: { goodMorning: "halo sun" } });
  if (WORDS.some((w) => w.id === "goodMorning")) {
    assert.equal(definedWords(camel)[0].english, "good morning");
  }
});

test("the csv is front,back with a header and no blanks", () => {
  const csv = wordsToCsv(sample());
  const lines = csv.trimEnd().split("\n");
  assert.equal(lines[0], "english,foreign");
  assert.equal(lines.length, 6, "header plus five words");
  for (const line of lines.slice(1)) {
    assert.ok(line.split(",").length >= 2, line);
  }
});

test("a quote in a word is escaped so the row still parses", () => {
  const csv = wordsToCsv(sample());
  assert.ok(csv.includes('"va""ter"'), csv);
});

test("the category column is opt-in", () => {
  const plain = wordsToCsv(sample()).split("\n")[0];
  const withCat = wordsToCsv(sample(), { category: true }).split("\n")[0];
  assert.equal(plain, "english,foreign");
  assert.equal(withCat, "english,foreign,category");
  // and the row really carries a category when asked
  const row = wordsToCsv(sample(), { category: true }).split("\n")[1];
  assert.equal(row.split(",").length, 3, row);
});

test("the anki file is tab separated with no header row", () => {
  const tsv = wordsToTsv(sample());
  const lines = tsv.trimEnd().split("\n");
  assert.equal(lines.length, 5, "five words, no header");
  for (const line of lines) {
    assert.equal(line.split("\t").length, 2, line);
  }
  assert.ok(tsv.includes("ami"), "the first column is the english word, the second the foreign one");
  assert.ok(!/english\tforeign/.test(tsv), "a header row would become a card");
});

test("tabs and newlines inside a word cannot break an anki row", () => {
  const nasty = normalizeLanguage({ words: { i: "a\tb\nc" } });
  const tsv = wordsToTsv(nasty);
  assert.equal(tsv.trimEnd().split("\n").length, 1);
  assert.equal(tsv.trimEnd().split("\t").length, 2);
});

test("phrases export separately and longest first", () => {
  const phrases = definedPhrases(sample());
  assert.deepEqual(phrases.map((p) => p.from), ["good morning", "go"]);
  const csv = phrasesToCsv(sample());
  assert.equal(csv.split("\n")[0], "english,foreign");
  assert.equal(csv.split("\n")[1], "good morning,halo sun");
});

test("an empty language exports a header and nothing else, not a crash", () => {
  const empty = normalizeLanguage({});
  assert.equal(wordsToCsv(empty), "english,foreign\n");
  assert.equal(wordsToTsv(empty), "");
  assert.equal(phrasesToCsv(empty), "english,foreign\n");
});

test("the filename slug is safe and never empty", () => {
  assert.equal(fileSlug("My Language!"), "my-language");
  assert.equal(fileSlug("  "), "language");
  assert.equal(fileSlug(""), "language");
  assert.equal(fileSlug("Ünïcode"), "unicode");
});

test("every export advertises a distinct extension", () => {
  const exts = EXPORTS.map((e) => e.extension);
  assert.deepEqual(exts, [...new Set(exts)]);
  for (const item of EXPORTS) {
    assert.ok(item.id && item.mime, item.id);
  }
});
