// The prerenderer reads the counter's site code out of index.html, because a
// plain node script cannot see Vite's import.meta.env. That read has one trap
// worth a test: the comment above the <html> tag shows an example attribute, and
// a document-wide regex matches the example first — switching the counter on for
// every visitor with the literal word from the comment.
//
// The parse is exercised on synthetic documents here rather than on the shipped
// index.html, because whether the real counter is on or off is a setting the
// site owner flips, not an invariant. The last test still checks the real file
// reads back to whatever it actually declares.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const shell = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

// the parse, copied from scripts/prerender-routes.mjs
function parseCounterCode(source) {
  const htmlTag = /<html\b[^>]*>/i.exec(source);
  const match = htmlTag ? /data-goatcounter-code="([^"]*)"/.exec(htmlTag[0]) : null;
  return match ? match[1].trim() : "";
}

test("an example attribute in a comment does not switch the counter on", () => {
  const doc = [
    "<!DOCTYPE html>",
    "<!--",
    '  put your code here, e.g. data-goatcounter-code="notacode"',
    "-->",
    '<html lang="en" data-goatcounter-code="">',
    "</html>",
  ].join("\n");
  assert.equal(parseCounterCode(doc), "");
});

test("an example in a comment does not beat a real code either", () => {
  const doc = [
    "<!--",
    '  e.g. data-goatcounter-code="notacode"',
    "-->",
    '<html lang="en" data-goatcounter-code="real">',
  ].join("\n");
  assert.equal(parseCounterCode(doc), "real");
});

test("an empty attribute means off, and a missing one is also fine", () => {
  assert.equal(parseCounterCode('<html lang="en" data-goatcounter-code="">'), "");
  assert.equal(parseCounterCode('<html lang="en">'), "");
  assert.equal(parseCounterCode("no html tag at all"), "");
});

test("the shipped index.html reads back what it declares", () => {
  const declared = /<html\b[^>]*data-goatcounter-code="([^"]*)"/i.exec(shell);
  const expected = declared ? declared[1].trim() : "";
  assert.equal(parseCounterCode(shell), expected);

  // whatever it is, it is either off or a bare goatcounter subdomain label
  if (expected) assert.match(expected, /^[a-z0-9-]+$/);
});
