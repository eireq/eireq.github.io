import test from "node:test";
import assert from "node:assert/strict";
import { defaultTiers, encodeTierShare } from "../../src/flags/tierList.js";
import {
  longTierUrl,
  loadTierLink,
  makeTierCode,
  normalizeTierCode,
  publishTierLink,
  readTierLinkCode,
  shortTierUrl,
  writeTierLinkCode,
} from "../../src/flags/tierLinks.js";

function state() {
  return {
    title: "every country",
    tiers: [
      { id: "s", label: "S", color: "#ff6b6b", ids: ["Japan", "Ireland"] },
      { id: "f", label: "F", color: "#ff8787", ids: [] },
    ],
  };
}

// a table stub that behaves like the supabase client: insert, and select one
// row by code. codes already in `rows` collide, which is how a unique code is
// found in the first place
function fakeTable(rows = [], options = {}) {
  const table = {
    rows,
    inserts: 0,
    async insert(row) {
      table.inserts += 1;
      if (options.insertError) return { error: options.insertError };
      if (rows.some((item) => item.code === row.code)) {
        return { error: { code: "23505", message: "duplicate key value" } };
      }
      rows.push(row);
      return { error: null };
    },
    select(columns) {
      table.columns = columns;
      const query = {
        value: "",
        eq(column, value) {
          query.value = value;
          return query;
        },
        async maybeSingle() {
          if (options.selectError) return { data: null, error: options.selectError };
          const found = rows.find((item) => item.code === query.value);
          return { data: found ? { payload: found.payload } : null, error: null };
        },
      };
      return query;
    },
  };
  return table;
}

test("codes avoid characters that are easy to misread", () => {
  const code = makeTierCode();
  assert.match(code, /^[a-z0-9]{8}$/);
  assert.equal(/[lo01]/.test(code), false);

  // the same roll always gives the same code, so a retry is testable
  assert.equal(makeTierCode(() => 0), "aaaaaaaa");
  assert.equal(makeTierCode(() => 0.999999), "99999999");
});

test("a pasted code is cleaned up, and nonsense is refused", () => {
  assert.equal(normalizeTierCode("  AbCdEfGh "), "abcdefgh");
  assert.equal(normalizeTierCode(["abcd2345"]), "abcd2345");
  assert.equal(normalizeTierCode(""), "");
  assert.equal(normalizeTierCode("../etc"), "");
  assert.equal(normalizeTierCode("ab"), "");
  assert.equal(normalizeTierCode("a".repeat(17)), "");
});

test("links point at the tier page with a trailing slash removed from the origin", () => {
  assert.equal(shortTierUrl("abcd2345", "https://eireq.github.io/"), "https://eireq.github.io/tiers/s/abcd2345");
  assert.equal(shortTierUrl("ABCD2345", "https://eireq.github.io"), "https://eireq.github.io/tiers/s/abcd2345");
  assert.equal(shortTierUrl("", "https://eireq.github.io"), "");
  assert.match(longTierUrl(state(), "https://eireq.github.io"), /^https:\/\/eireq\.github\.io\/tiers#t\./);
});

test("a short link is a code, not the whole list", () => {
  const long = encodeTierShare(state());
  const url = shortTierUrl("abcd2345", "https://eireq.github.io");
  assert.ok(url.length < 60);
  assert.equal(url.includes(long), false);
});

test("publishing stores the list once and hands back a short link", async () => {
  const table = fakeTable();
  const result = await publishTierLink(state(), {
    table,
    origin: "https://eireq.github.io",
    random: () => 0,
  });

  assert.equal(result.ok, true);
  assert.equal(result.code, "aaaaaaaa");
  assert.equal(result.url, "https://eireq.github.io/tiers/s/aaaaaaaa");
  assert.equal(table.rows.length, 1);
  assert.equal(table.rows[0].payload, encodeTierShare(state()));
});

test("a taken code is retried instead of failing the share", async () => {
  const table = fakeTable([{ code: "aaaaaaaa", payload: "old" }]);
  // eight rolls make one code: the first code is taken, the second is not
  let rolls = 0;
  const result = await publishTierLink(state(), {
    table,
    origin: "https://eireq.github.io",
    random: () => {
      rolls += 1;
      return rolls <= 8 ? 0 : 0.25;
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.code, "iiiiiiii");
  assert.equal(table.inserts, 2);
  assert.equal(table.rows.length, 2);
});

test("a database that is not there is reported, not thrown", async () => {
  const result = await publishTierLink(state(), {
    table: fakeTable([], { insertError: { message: "row-level security" } }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.error, "row-level security");
});

test("a short link opens the list that was saved", async () => {
  const table = fakeTable();
  const published = await publishTierLink(state(), { table, random: () => 0 });
  const opened = await loadTierLink(published.code, { table });

  assert.equal(opened.ok, true);
  assert.equal(opened.state.title, "every country");
  assert.deepEqual(opened.state.tiers[0].ids, ["Japan", "Ireland"]);
  assert.deepEqual(opened.state.tiers[1].ids, []);
});

test("a code with no list behind it says so", async () => {
  const missing = await loadTierLink("abcd2345", { table: fakeTable() });
  assert.equal(missing.ok, false);
  assert.equal(missing.error, "not found");

  const bad = await loadTierLink("!!!", { table: fakeTable() });
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "bad code");
});

test("a stored payload that is not a tier list is refused", async () => {
  const table = fakeTable([{ code: "abcd2345", payload: "not-a-list" }]);
  const result = await loadTierLink("abcd2345", { table });
  assert.equal(result.ok, false);
  assert.equal(result.error, "bad payload");
});

test("the browser remembers which code it opened", () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  };

  assert.equal(readTierLinkCode(), "");
  writeTierLinkCode("ABCD2345");
  assert.equal(readTierLinkCode(), "abcd2345");
  writeTierLinkCode("nonsense!");
  assert.equal(readTierLinkCode(), "abcd2345");

  delete globalThis.localStorage;
});

test("a list with no tiers still keeps the default ladder", () => {
  assert.ok(defaultTiers().length > 0);
});
