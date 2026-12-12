import test from "node:test";
import assert from "node:assert/strict";
import { cachePlan, precacheName, stalePrecacheNames } from "../../src/pwa/cachePolicy.js";

const origin = "https://eireq.github.io";

function plan(url, extra = {}) {
  return cachePlan(url, { origin, ...extra });
}

test("a route refresh is served as navigation", () => {
  for (const path of ["/tiers", "/lingo", "/dum", "/tools/pi", "/games/go", "/games/flagquiz"]) {
    assert.equal(plan(`${origin}${path}`, { mode: "navigate", destination: "document" }), "navigation");
  }
});

test("built js and css are cached with the shell", () => {
  assert.equal(plan(`${origin}/assets/index-abc123.js`, { destination: "script" }), "asset");
  assert.equal(plan(`${origin}/assets/index-abc123.css`, { destination: "style" }), "asset");
  assert.equal(plan(`${origin}/manifest.webmanifest`), "asset");
  assert.equal(plan(`${origin}/icons/icon-192.png`, { destination: "image" }), "asset");
});

test("leaderboards, tiles, and jworld outlines are left on the network", () => {
  assert.equal(
    plan("https://abcdcompany.supabase.co/rest/v1/flag_quiz_scores?select=*"),
    "ignore",
  );
  assert.equal(
    plan("https://basemap.queeniemella.cc/tiles/countries/2/1/1.png", { destination: "image" }),
    "ignore",
  );
  assert.equal(
    plan("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-10m.json"),
    "ignore",
  );
  assert.equal(
    plan("https://upload.wikimedia.org/wikipedia/commons/thumb/a/a.svg"),
    "ignore",
  );
  assert.equal(plan(`${origin}/data/ne_50m_admin_0_countries.geojson`), "ignore");
  assert.equal(
    plan(`${origin}/data/ne_110m_admin_0_countries.geojson`, { mode: "cors" }),
    "ignore",
  );
});

test("the worker script and writes are not cached", () => {
  assert.equal(plan(`${origin}/sw.js`, { destination: "script" }), "ignore");
  assert.equal(plan(`${origin}/tiers`, { method: "POST", mode: "navigate" }), "ignore");
});

test("an update drops old shells and keeps the flag image cache", () => {
  const current = precacheName(["/index.html", "/assets/a.js"]);
  assert.equal(current, precacheName(["/assets/a.js", "/index.html"]));
  assert.notEqual(current, precacheName(["/index.html", "/assets/b.js"]));
  assert.deepEqual(
    stalePrecacheNames(["eire-flag-images-v1", "eire-precache-old", current], current),
    ["eire-precache-old"],
  );
});
