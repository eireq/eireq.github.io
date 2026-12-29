import assert from "node:assert/strict";
import test from "node:test";

import {
  LINGO_LINK_PATH,
  LINGO_LINK_TABLE,
  codeFromPaste,
  decodeLingoShare,
  encodeLingoHash,
  encodeLingoShare,
  loadLingoLink,
  makeLingoCode,
  normalizeLingoCode,
  publishLingoLink,
  shortLingoUrl,
} from "../../src/lingo/share.js";
import { normalizeLanguage, WORDS } from "../../src/lingo/lingo.js";

function sample() {
  return normalizeLanguage({
    name: "test-ish",
    words: { i: "ami", you: "tui", hello: "halo", the: "-" },
    phrases: [
      { from: "good morning", to: "halo sun" },
      { from: "go", to: "vai" },
    ],
  });
}

/** A tiny fake supabase table, enough for insert/select/maybeSingle. */
function fakeTable(store = new Map()) {
  return {
    store,
    async insert(row) {
      if (store.has(row.code)) return { error: { code: "23505", message: "duplicate key" } };
      store.set(row.code, row.payload);
      return { error: null };
    },
    select() {
      return {
        eq(column, value) {
          return {
            async maybeSingle() {
              assert.equal(column, "code");
              const payload = store.get(value);
              return { data: payload ? { payload } : null, error: null };
            },
          };
        },
      };
    },
  };
}

test("a language survives the round trip through a share code", () => {
  const language = sample();
  const decoded = decodeLingoShare(encodeLingoShare(language));
  assert.ok(decoded);
  assert.equal(decoded.name, "test-ish");
  assert.equal(decoded.words.i, "ami");
  assert.equal(decoded.words.you, "tui");
  assert.equal(decoded.words.hello, "halo");
  assert.deepEqual(
    decoded.phrases.map((p) => [p.from, p.to]),
    [["good morning", "halo sun"], ["go", "vai"]],
  );
});

test("the deliberately-empty article survives, because it is a real answer", () => {
  // "-" means "this language has no article". Losing it would turn a decision
  // into a blank the translator treats as unknown. It travels as the raw "-"
  // and normalizeLanguage keeps it; interpret() is what maps it to "" at
  // translation time, so the code is not the place to flatten it.
  const decoded = decodeLingoShare(encodeLingoShare(sample()));
  assert.equal(decoded.words.the, "-");
});

test("only the named words are in the payload", () => {
  const token = encodeLingoShare(sample());
  const decoded = decodeLingoShare(token);
  assert.equal(Object.keys(decoded.words).length, 4);
  assert.ok(Object.keys(decoded.words).length < WORDS.length);
});

test("the same language always encodes to the same code", () => {
  // a share code that changed on every click would make a link look unstable
  assert.equal(encodeLingoShare(sample()), encodeLingoShare(sample()));
  // and word order in the object must not matter
  const a = normalizeLanguage({ name: "x", words: { i: "a", you: "b" } });
  const b = normalizeLanguage({ name: "x", words: { you: "b", i: "a" } });
  assert.equal(encodeLingoShare(a), encodeLingoShare(b));
});

test("a payload that is not ours is refused rather than half-read", () => {
  assert.equal(decodeLingoShare(""), null);
  assert.equal(decodeLingoShare("not-base64!!!"), null);
  const wrongVersion = btoa(JSON.stringify({ v: 99, w: [] }))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(decodeLingoShare(wrongVersion), null);
  // a v1 payload with no word list
  const noWords = btoa(JSON.stringify({ v: 1 }))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(decodeLingoShare(noWords), null);
});

test("an out-of-range word index is dropped, not crashed on", () => {
  const bad = btoa(JSON.stringify({ v: 1, n: "x", w: [[99999, "boom"], [0, "ok"]], p: [] }))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const decoded = decodeLingoShare(bad);
  assert.ok(decoded);
  assert.deepEqual(Object.keys(decoded.words), [WORDS[0].id]);
});

test("codes avoid characters that are misread by eye", () => {
  for (let i = 0; i < 200; i += 1) {
    const code = makeLingoCode();
    assert.match(code, /^[a-z0-9]{8}$/);
    assert.doesNotMatch(code, /[lo01]/, code);
  }
});

test("a code is normalized and bad ones are refused", () => {
  assert.equal(normalizeLingoCode("  ABCD2345  "), "abcd2345");
  assert.equal(normalizeLingoCode(["abcd2345"]), "abcd2345");
  assert.equal(normalizeLingoCode("ab"), "");
  assert.equal(normalizeLingoCode(""), "");
  assert.equal(normalizeLingoCode(null), "");
});

test("the short url is built from the code and never empty", () => {
  assert.equal(shortLingoUrl("abcd2345", "https://eireq.github.io"), `https://eireq.github.io${LINGO_LINK_PATH}abcd2345`);
  assert.equal(shortLingoUrl("abcd2345", "https://eireq.github.io/"), `https://eireq.github.io${LINGO_LINK_PATH}abcd2345`);
  assert.equal(shortLingoUrl("", "https://eireq.github.io"), "");
});

test("pasting the short link, the code, or a messy version all work", () => {
  const code = "abcd2345";
  assert.equal(codeFromPaste(code), code);
  assert.equal(codeFromPaste("  ABCD2345 "), code);
  assert.equal(codeFromPaste("https://eireq.github.io/lingo/s/abcd2345"), code);
  assert.equal(codeFromPaste("eireq.github.io/lingo/s/abcd2345"), code);
  assert.equal(codeFromPaste("here you go: https://eireq.github.io/lingo/s/abcd2345."), code);
  assert.equal(codeFromPaste("(abcd2345)"), code);
  assert.equal(codeFromPaste(""), "");
  assert.equal(codeFromPaste("nonsense that is too long to be a code"), "");
});

test("the hash fallback carries the language without a database", () => {
  const hash = encodeLingoHash(sample());
  assert.ok(hash.startsWith("#l."));
  const decoded = decodeLingoShare(hash.slice(3));
  assert.equal(decoded.words.i, "ami");
});

test("publishing stores the payload and hands back a code and url", async () => {
  const table = fakeTable();
  const result = await publishLingoLink(sample(), {
    table,
    origin: "https://eireq.github.io",
    random: () => 0,
  });
  assert.equal(result.ok, true);
  assert.equal(result.code, "aaaaaaaa");
  assert.equal(result.url, `https://eireq.github.io${LINGO_LINK_PATH}aaaaaaaa`);
  assert.ok(table.store.has("aaaaaaaa"));

  const loaded = await loadLingoLink(result.code, { table });
  assert.equal(loaded.ok, true);
  assert.equal(loaded.language.words.hello, "halo");
});

test("a duplicate code is retried instead of failing the share", async () => {
  const table = fakeTable();
  table.store.set("aaaaaaaa", "someone else's");
  const rolls = [0, 0.5];
  let call = 0;
  const result = await publishLingoLink(sample(), {
    table,
    origin: "https://eireq.github.io",
    // first attempt collides, second lands on a different code
    random: () => rolls[Math.min(call++, rolls.length - 1)],
  });
  assert.equal(result.ok, true);
  assert.notEqual(result.code, "aaaaaaaa");
});

test("a missing code reports not found rather than an empty language", async () => {
  const table = fakeTable();
  const loaded = await loadLingoLink("abcd2345", { table });
  assert.equal(loaded.ok, false);
  assert.equal(loaded.error, "not found");
});

test("a bad code never reaches the database", async () => {
  let touched = false;
  const table = { insert: async () => { touched = true; }, select: () => { touched = true; } };
  const loaded = await loadLingoLink("!!", { table });
  assert.equal(loaded.ok, false);
  assert.equal(touched, false);
});

test("publishing without a database fails cleanly", async () => {
  const result = await publishLingoLink(sample(), { table: null, origin: "" });
  // table: null falls through to the real helper, which has no window here
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, "string");
});

test("the table name and path are the ones the sql creates", async () => {
  assert.equal(LINGO_LINK_TABLE, "lingo_languages");
  assert.equal(LINGO_LINK_PATH, "/lingo/s/");
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(new URL("../../src/lingo/supabase.sql", import.meta.url), "utf8");
  assert.ok(sql.includes(`public.${LINGO_LINK_TABLE}`), "sql must create the table the code uses");
  assert.match(sql, /enable row level security/);
  assert.match(sql, /for select/);
  assert.match(sql, /for insert/);
  assert.ok(!/for update/i.test(sql), "no update policy, matching tier_lists");
});
