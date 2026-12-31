import assert from "node:assert/strict";
import test from "node:test";

const { SITE, headTags, pages, pageUrl } = await import("../../src/seo.js");

const byPath = new Map(pages.map((page) => [page.path, page]));

test("every page has a path, a title, and a description", () => {
  for (const page of pages) {
    assert.ok(page.path.startsWith("/"), `${page.path} is not absolute`);
    assert.ok(page.title.trim(), `${page.path} has no title`);
    assert.ok(page.description.trim(), `${page.path} has no description`);
  }
});

test("no page is listed twice", () => {
  const paths = pages.map((page) => page.path);
  assert.deepEqual(
    paths.filter((path, index) => paths.indexOf(path) !== index),
    [],
  );
});

test("the pages linked from the games index are all real pages", () => {
  // a link in the index that has no seo entry is not prerendered, so it 404s
  // for a crawler that never runs the app
  for (const path of [
    "/games/connect",
    "/games/connect/rules",
    "/games/hexo",
    "/games/otrio",
    "/games/go",
    "/games/hexchess",
  ]) {
    assert.ok(byPath.has(path), `${path} is linked but not prerendered`);
  }
});

test("jworld is a real page, not a 404", () => {
  assert.ok(byPath.has("/jworld"));
});

test("a page the router redirects away is marked noindex", () => {
  for (const path of ["/politics", "/elections"]) {
    const page = byPath.get(path);
    assert.ok(page, `${path} is missing`);
    assert.equal(page.noindex, true, `${path} redirects to /misc`);
    assert.match(headTags(page), /name="robots" content="noindex/);
  }
});

test("an ordinary page is not marked noindex", () => {
  for (const page of pages.filter((entry) => !entry.noindex)) {
    assert.doesNotMatch(headTags(page), /name="robots"/);
  }
});

test("canonical urls are absolute and point at the site", () => {
  for (const page of pages) {
    assert.equal(pageUrl(page.path), `${SITE}${page.path === "/" ? "/" : page.path}`);
    assert.match(headTags(page), /<link rel="canonical" href="https:\/\/eireq\.github\.io/);
  }
});
