// The homepage's stat strip claims numbers about the site, so those numbers had
// better be the real ones. The path lists here are the ones siteVitals.js counts
// from; the views are the source of truth. If a page is added to /games or
// /tools without being added to the list, the strip undercounts and this test
// says so.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const { GAME_PATHS, ROUTE_COUNT, TOOL_PATHS, buildVitals } = await import(
  "../../src/home/siteVitals.js"
);
const { languages } = await import("../../src/i18n.js");

function read(relative) {
  return readFileSync(new URL(`../../${relative}`, import.meta.url), "utf8");
}

function listedPaths(source) {
  return [...source.matchAll(/path:\s*"([^"]+)"/g)].map((match) => match[1]);
}

test("the game list matches the cards on /games", () => {
  const onPage = listedPaths(read("src/views/GamesView.vue"));
  assert.deepEqual(
    [...GAME_PATHS].sort(),
    [...onPage].sort(),
    "GAME_PATHS drifted from GamesView.vue",
  );
});

test("the tool list matches the cards on /tools", () => {
  const onPage = listedPaths(read("src/views/ToolsView.vue"));
  assert.deepEqual(
    [...TOOL_PATHS].sort(),
    [...onPage].sort(),
    "TOOL_PATHS drifted from ToolsView.vue",
  );
});

test("the route count matches the router", () => {
  const routes = listedPaths(read("src/router/index.js")).filter(
    (path) => !path.includes(":"),
  );
  assert.equal(
    routes.length,
    ROUTE_COUNT,
    `router serves ${routes.length} non-parameter routes; update ROUTE_COUNT`,
  );
});

test("the strip reports real numbers, not placeholders", () => {
  const flags = [{ name: "Flag of Norway" }, { name: "Flag of India" }];
  const vitals = buildVitals(flags);
  const byId = Object.fromEntries(vitals.map((entry) => [entry.id, entry]));

  assert.equal(byId.flags.value, 2);
  assert.equal(byId.games.value, GAME_PATHS.length);
  assert.equal(byId.tools.value, TOOL_PATHS.length);
  assert.equal(byId.languages.value, languages.length);
  assert.ok(byId.variants.value > 0);

  for (const entry of vitals) {
    assert.ok(entry.value > 0, `${entry.id} came out empty`);
    assert.match(entry.label, /^home\.vital/);
  }
});

test("an empty corpus does not produce a fake flag count", () => {
  assert.equal(buildVitals().find((entry) => entry.id === "flags").value, 0);
});
