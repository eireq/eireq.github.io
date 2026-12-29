import assert from "node:assert/strict";
import test from "node:test";

import {
  STARTERS,
  STARTER_SPECS,
  starterLanguage,
  starterWords,
} from "../../src/lingo/starters.js";
import { PHRASE_LIMIT, WORDS, definedCount } from "../../src/lingo/lingo.js";

const spec = (id) => STARTER_SPECS.find((item) => item.id === id);

test("every starter fills the whole word list", () => {
  for (const starter of STARTERS) {
    const language = starterLanguage(starter.id);
    assert.ok(language, starter.id);
    assert.equal(definedCount(language), WORDS.length, `${starter.id} should define every word`);
  }
});

test("no two words in a starter are the same", () => {
  // a translator that maps two english words to one foreign word is ambiguous
  // in a way the person cannot fix by editing, so the generator must not allow
  // it: collisions are retried with a fresh salt
  for (const starter of STARTERS) {
    const words = starterWords(spec(starter.id));
    const values = Object.values(words);
    const unique = new Set(values);
    assert.equal(values.length, WORDS.length, starter.id);
    assert.equal(unique.size, values.length, `${starter.id} has duplicate words`);
  }
});

test("words stay a readable length", () => {
  // 500 words of fifteen characters is not a language anyone learns
  for (const starter of STARTERS) {
    const words = starterWords(spec(starter.id));
    const lengths = Object.values(words).map((word) => word.length);
    const longest = Math.max(...lengths);
    const average = lengths.reduce((sum, n) => sum + n, 0) / lengths.length;
    assert.ok(longest <= 11, `${starter.id} has a ${longest}-character word`);
    assert.ok(average < 8, `${starter.id} averages ${average.toFixed(1)} characters`);
    // and nothing is so short it looks like a typo
    assert.ok(Math.min(...lengths) >= 2, `${starter.id} has a one-character word`);
  }
});

test("a short english word gets a short foreign word", () => {
  // "i" and "go" coming out as three syllables is the thing that makes a
  // generated language look generated. kharzh is allowed a little more room
  // because its syllables carry consonant clusters by design.
  const cap = { solenne: 6, kharzh: 9, tamira: 6 };
  for (const starter of STARTERS) {
    const words = starterWords(spec(starter.id));
    for (const id of ["i", "you", "go", "we", "no"]) {
      assert.ok(words[id].length <= cap[starter.id], `${starter.id} ${id} = ${words[id]}`);
    }
    // and the very shortest words really are short
    for (const id of ["i", "we", "he", "it"]) {
      assert.ok(words[id].length <= 5, `${starter.id} ${id} = ${words[id]}`);
    }
  }
});

test("generation is deterministic", () => {
  // a starter must not change between builds, or a language someone shared
  // stops matching the one on the page
  for (const starter of STARTERS) {
    assert.deepEqual(starterWords(spec(starter.id)), starterWords(spec(starter.id)));
    assert.equal(starterLanguage(starter.id).words.water, starterLanguage(starter.id).words.water);
  }
});

test("each starter has its own sound", () => {
  // three starters that shared a vocabulary would be one starter three times.
  // Two-letter words do collide by chance (a five-vowel language and a
  // twelve-consonant one will both produce "po" somewhere), so the bar is that
  // the overlap is negligible rather than zero.
  const words = STARTERS.map((s) => starterWords(spec(s.id)));
  for (let a = 0; a < words.length; a += 1) {
    for (let b = a + 1; b < words.length; b += 1) {
      const left = new Set(Object.values(words[a]));
      const overlap = Object.values(words[b]).filter((word) => left.has(word));
      assert.ok(
        overlap.length <= 12,
        `${STARTERS[a].id} and ${STARTERS[b].id} share ${overlap.length} words: ${overlap.slice(0, 5).join(", ")}`,
      );
      // a shared word of five or more characters would mean the two systems are
      // producing the same shapes, not coinciding on a short one
      for (const word of overlap) {
        assert.ok(word.length <= 4, `${STARTERS[a].id}/${STARTERS[b].id} share the long word "${word}"`);
      }
    }
  }
  // and the surface really differs: kharzh uses clusters the others do not
  const kharzh = Object.values(words[1]).join(" ");
  assert.ok(/kh|zh|sk|dr/.test(kharzh), "kharzh should have its clusters");
});

test("a starter is a language the editor would accept", () => {
  // starterLanguage runs normalizeLanguage, the same gate an imported file
  // passes, so every word has to survive it
  for (const starter of STARTERS) {
    const language = starterLanguage(starter.id);
    assert.equal(language.version, 1);
    assert.ok(language.name.length > 0);
    assert.ok(language.phrases.length <= PHRASE_LIMIT);
    for (const [id, word] of Object.entries(language.words)) {
      assert.ok(WORDS.some((entry) => entry.id === id), id);
      assert.equal(typeof word, "string");
      assert.ok(word.trim().length > 0, `${starter.id}:${id} is blank`);
      assert.ok(word.length <= 80, "the editor clip");
    }
  }
});

test("a starter arrives with phrases, so the phrase tab is not empty", () => {
  for (const starter of STARTERS) {
    const language = starterLanguage(starter.id);
    assert.ok(language.phrases.length > 0, starter.id);
    for (const phrase of language.phrases) {
      assert.ok(phrase.from.trim().length > 0, starter.id);
      assert.ok(phrase.to.trim().length > 0, starter.id);
    }
  }
});

test("an unknown starter id is null, not an empty language", () => {
  assert.equal(starterLanguage("nope"), null);
  assert.equal(starterLanguage(""), null);
});

test("the picker list carries a name and a blurb for each", () => {
  assert.equal(STARTERS.length, STARTER_SPECS.length);
  assert.ok(STARTERS.length >= 3);
  for (const starter of STARTERS) {
    assert.ok(starter.id && starter.name && starter.blurb, starter.id);
  }
  // ids and names must be distinct, or the picker shows two identical rows
  assert.deepEqual(
    STARTERS.map((s) => s.id),
    [...new Set(STARTERS.map((s) => s.id))],
  );
});
