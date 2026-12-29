import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import test from "node:test";

const { SITE_SHOTS, SHOT_DIR, shotFile, shotUrl } = await import(
  "../../src/about/projectShots.js"
);
const { PROJECT_CARDS } = await import("../../src/about/aboutData.js");
const { siteNavPaths } = await import("../../src/siteNav.js");

const SHOTS_DIR = new URL(`../../public/${SHOT_DIR}/`, import.meta.url);

test("every screenshot named in the map exists on disk", () => {
  // a typo here would ship a broken <img> that nobody sees in review
  for (const [route, file] of Object.entries(SITE_SHOTS)) {
    const path = new URL(file, SHOTS_DIR);
    assert.ok(existsSync(path), `${route} points at a missing file: ${file}`);
    assert.ok(statSync(path).size > 2000, `${file} is suspiciously small`);
  }
});

test("every screenshot key is a route the site actually has", () => {
  const routes = new Set(siteNavPaths());
  // /eirchess and /jworld are linked straight from the nav, but a page can
  // also be reachable without being in the menu, so those are listed here
  for (const route of ["/eirchess", "/jworld"]) routes.add(route);
  for (const route of Object.keys(SITE_SHOTS)) {
    assert.ok(routes.has(route), `${route} is not a real page`);
  }
});

test("every project card has a screenshot", () => {
  for (const card of PROJECT_CARDS) {
    assert.ok(shotFile(card.path), `${card.path} has no screenshot`);
  }
});

test("the file naming rule is the route with dashes", () => {
  assert.equal(shotFile("/games/hexchess"), "games-hexchess.jpg");
  assert.equal(shotFile("/eirchess"), "eirchess.jpg");
  assert.equal(shotFile("/nope"), "");
  assert.equal(shotFile(undefined), "");
});

test("shot urls respect the base path", () => {
  assert.equal(shotUrl("/eirchess", "/"), "/me/shots/eirchess.jpg");
  assert.equal(shotUrl("/eirchess", "/repo/"), "/repo/me/shots/eirchess.jpg");
  assert.equal(shotUrl("/nope", "/"), "");
});

test("the gallery has enough pictures to be worth a section", () => {
  const gallery = Object.keys(SITE_SHOTS).filter((path) => path !== "/eirchess");
  assert.ok(gallery.length >= 20, `only ${gallery.length} pictures in the gallery`);
});

test("the montage the coding section leads with exists", () => {
  // it is not a route, so it is not in the map above and nothing else checks it
  const path = new URL("collage.jpg", SHOTS_DIR);
  assert.ok(existsSync(path), "public/me/shots/collage.jpg is missing");
  assert.ok(statSync(path).size > 20000, "the collage is suspiciously small");
});

