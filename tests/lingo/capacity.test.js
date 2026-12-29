import assert from "node:assert/strict";
import test from "node:test";

import { MAX_PAYLOAD, encodeLingoShare, publishLingoLink } from "../../src/lingo/share.js";
import { PHRASE_LIMIT, WORDS, normalizeLanguage } from "../../src/lingo/lingo.js";

const cap = 40000;

function named(count, length) {
  return Object.fromEntries(WORDS.slice(0, count).map((word) => [word.id, "y".repeat(length)]));
}

test("a complete language fits the payload cap the sql enforces", () => {
  // 500 words at ten characters each is the shape a person actually builds
  const language = normalizeLanguage({ name: "a language", words: named(WORDS.length, 10) });
  const payload = encodeLingoShare(language);
  assert.ok(payload.length < cap, `a full 500-word language was ${payload.length} chars`);
  // and the shared constant must agree with the sql constraint
  assert.equal(MAX_PAYLOAD, cap);
});

test("phrases do not push a complete language over", () => {
  const language = normalizeLanguage({
    name: "a language",
    words: named(WORDS.length, 10),
    phrases: Array.from({ length: PHRASE_LIMIT }, (_, i) => ({ from: `f${i}`.padEnd(20, "x"), to: `t${i}`.padEnd(20, "y") })),
  });
  const payload = encodeLingoShare(language);
  assert.ok(payload.length < cap, `full language plus ${PHRASE_LIMIT} phrases was ${payload.length} chars`);
});

test("an absurdly long language is refused as too large, not silently truncated", async () => {
  // every word at the 80-character clip is not a language anyone writes, but it
  // is reachable, and it must fail in a way the page can explain
  const language = normalizeLanguage({ name: "w".repeat(60), words: named(WORDS.length, 80) });
  const result = await publishLingoLink(language, { table: { insert: async () => ({ error: null }) } });
  assert.equal(result.ok, false);
  assert.equal(result.tooLarge, true);
  assert.ok(result.size > cap);
});

test("a language just under the cap still publishes", async () => {
  // 500 words at 40 characters lands under the cap; it must go through
  const language = normalizeLanguage({ name: "ok", words: named(WORDS.length, 40) });
  const payload = encodeLingoShare(language);
  assert.ok(payload.length <= cap, `expected under the cap, got ${payload.length}`);
  const stored = new Map();
  const result = await publishLingoLink(language, {
    origin: "https://eireq.github.io",
    random: () => 0,
    table: { insert: async (row) => { stored.set(row.code, row.payload); return { error: null }; } },
  });
  assert.equal(result.ok, true);
  assert.equal(stored.get(result.code), payload);
});
