import test from "node:test";
import assert from "node:assert/strict";
import { siteNav, siteNavPaths } from "../src/siteNav.js";

const ONE_TAP = [
  "/games/flagquiz",
  "/games/hexo",
  "/lingo",
  "/dum",
  "/jworld",
  "/tools/pi",
  "/flagdb",
  "/games/daily",
];

test("phone menu reaches the pages people open without another index", () => {
  const paths = siteNavPaths();

  for (const path of ONE_TAP) {
    assert.ok(paths.includes(path), path);
  }

  assert.ok(paths.includes("/games"));
  assert.ok(paths.includes("/tools"));
  assert.equal(
    siteNav.some((entry) => entry.items?.some((item) => item.items)),
    false,
  );
});
