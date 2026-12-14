import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderRulebook, rulebookFormat } from "../../../src/games/eirchess/rulebook.js";

const source = readFileSync("public/eirchess/eirchess_master_rulebook_v1_3.md", "utf8");

test("the master rulebook renders in page html", () => {
  const html = renderRulebook(source);
  assert.match(html, /<h1>EIRCHESS/);
  assert.match(html, /Chapter 1/);
  assert.match(html, /<pre><code[^>]*>[^<]*eirchess : splat v0\.3/);
  assert.equal(html.match(/<table>/g).length, 3);
  assert.match(html, /<strong>King<\/strong>/);
  assert.match(html, /<em>Examples:<\/em>/);
  assert.match(html, /<code>z0<\/code>/);
  assert.match(html, /<br>/);
  assert.doesNotMatch(html, /EIRTABLESLOT/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /\| :---/);
});

test("markup in the rulebook stays text, except table line breaks", () => {
  const html = renderRulebook("hello <script>alert(1)</script>\n\n| A | B |\n| --- | --- |\n| one<br>two | `x` |\n");
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /one<br>two/);
  assert.match(html, /<code>x<\/code>/);
});

test("a fenced board is not treated as a table", () => {
  const html = renderRulebook("```text\n| a | b |\n| --- | --- |\n```\n");
  assert.doesNotMatch(html, /<table>/);
  assert.match(html, /\| a \| b \|/);
});

test("rulebook format accepts the page query", () => {
  assert.equal(rulebookFormat("md"), "md");
  assert.equal(rulebookFormat("markdown"), "md");
  assert.equal(rulebookFormat("pdf"), "pdf");
  assert.equal(rulebookFormat(["pdf"]), "pdf");
  assert.equal(rulebookFormat("nope"), null);
  assert.equal(rulebookFormat(undefined), null);
});
