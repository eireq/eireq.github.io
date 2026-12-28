import test from "node:test";
import assert from "node:assert/strict";
import { siteNav, siteNavPaths } from "../src/siteNav.js";

const ONE_TAP = [
  "/games/flagquiz",
  "/games/hexo",
  "/lingo",
  "/dum",
  "/jworld",
  "/jpol",
  "/tools/pi",
  "/pumpernickel",
  "/flagdb",
  "/games/daily",
  "/games/closest",
];

const PAGES = [
  "/me",
  "/games",
  "/tools",
  "/art",
  "/misc",
  "/contact",
  "/jworld",
  "/eirchess",
  "/games/actuallyworstfish",
  "/games/flagquiz",
  "/games/hexo",
  "/games/daily",
  "/games/closest",
  "/games/onion",
  "/games/hexle",
  "/games/go",
  "/games/otrio",
  "/games/connect",
  "/games/hexchess",
  "/games/racing",
  "/games/kerf",
  "/games/roof",
  "/kht",
  "/flagdb",
  "/flagdb/weeks",
  "/lingo",
  "/dum",
  "/tools/pi",
  "/tools/periodic",
  "/tools/gravity",
  "/rc",
  "/compare",
  "/tiers",
  "/saves",
  "/pumpernickel",
  "/jpol",
  "/whats-new",
  "/coldwar",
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

test("the header dropdown reaches every page", () => {
  const paths = siteNavPaths();

  for (const path of PAGES) {
    assert.ok(paths.includes(path), path);
  }

  const hrefs = siteNav.flatMap((entry) =>
    (entry.items || []).map((item) => item.href).filter(Boolean),
  );
  assert.ok(hrefs.includes("https://eireq.github.io/modes"));
  assert.ok(hrefs.includes("https://github.com/eireq"));
});
