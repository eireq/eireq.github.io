// The counter's tracking tag is generated, not typed into index.html, so these
// tests pin the two things that can silently break: it must be absent when no
// code is configured (a build before the account exists ships no third-party
// request), and present on every page when one is.
import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const { counterSiteCode, headTags } = await import("../../src/seo.js");

const page = { path: "/", title: "eire", description: "a site" };

test("no code means no tag, and no third-party request", () => {
  const html = headTags(page);
  assert.equal(html.includes("goatcounter"), false);
  assert.equal(html.includes("gc.zgo.at"), false);
});

test("a code from the prerenderer puts the tag on the page", () => {
  const html = headTags({ ...page, counterCode: "eireq" });
  assert.match(
    html,
    /<script data-goatcounter="https:\/\/eireq\.goatcounter\.com\/count" async src="https:\/\/gc\.zgo\.at\/count\.js"><\/script>/,
  );
});

test("the code is read from the html attribute when the build has no env var", () => {
  assert.equal(counterSiteCode(undefined, '<html data-goatcounter-code="eireq">'), "eireq");
  assert.equal(counterSiteCode(undefined, "<html>"), "");
  assert.equal(counterSiteCode({}, ""), "");
  // the env var wins over the attribute, so CI can override a committed value
  assert.equal(
    counterSiteCode({ VITE_GOATCOUNTER_CODE: "from-ci" }, 'data-goatcounter-code="committed"'),
    "from-ci",
  );
});

test("a code is escaped rather than injected", () => {
  const html = headTags({ ...page, counterCode: 'x"><script>alert(1)</script>' });
  assert.equal(html.includes("<script>alert(1)</script>"), false);
});
