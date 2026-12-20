import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { RULEBOOK_MD, RULEBOOK_NAME, RULEBOOK_PDF, renderRulebook, rulebookFormat } from "../../src/eirchess/rulebook.js";

const source = readFileSync("public/eirchess/eirchess_master_rulebook_v1_6.md", "utf8");

test("the master rulebook renders in page html", () => {
  const html = renderRulebook(source);
  assert.match(html, /<h1 id="eirchess-official-master-rulebook">EIRCHESS/);
  assert.match(html, /<strong>Version 1\.6<\/strong>/);
  assert.match(html, /<pre><code[^>]*>[^<]*eirchess : splat v1\.4/);
  assert.match(html, /<table>/);
  assert.match(html, /<strong>Slider:<\/strong>/);
  assert.match(html, /<p>Examples:<\/p>/);
  assert.match(html, /<code>z0<\/code>/);
  assert.match(html, /<br>/);
  assert.doesNotMatch(html, /EIRTABLESLOT/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /\| :---/);
});

test("the rulebook table of contents is a real collapsible list", () => {
  const html = renderRulebook(source);
  assert.match(html, /<details>\n<summary><strong>table of contents<\/strong>/);
  assert.match(html, /<\/details>/);
  assert.doesNotMatch(html, /&lt;details&gt;/);
});

test("every rulebook table of contents link lands on a heading", () => {
  const html = renderRulebook(source);
  const ids = new Set([...html.matchAll(/<h[1-6] id="([^"]+)"/g)].map((match) => match[1]));
  const links = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length > 40);
  assert.deepEqual(
    links.filter((link) => !ids.has(link)),
    [],
  );
});

test("the published rulebook files exist under both public names", () => {
  assert.equal(RULEBOOK_MD, "/eirchess/eirchess_master_rulebook_v1_6.md");
  assert.equal(RULEBOOK_PDF, "/eirchess/eirchess_master_rulebook_v1_6.pdf");
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v1_6.md"));
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v1_6.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_3.md"));
  assert.equal(RULEBOOK_NAME, "eirchess_master_rulebook_v1_6");
});

test("markup in the rulebook stays text, except table line breaks", () => {
  const html = renderRulebook("hello <script>alert(1)</script>\n\n| A | B |\n| --- | --- |\n| one<br>two | `x` |\n");
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /one<br>two/);
  assert.match(html, /<code>x<\/code>/);
});

test("only the whitelisted bare tags survive rendering", () => {
  const html = renderRulebook('<details onclick="x()"><summary>a <strong>b</strong></summary></details>\n\n<img src=x onerror=alert(1)>\n');
  assert.doesNotMatch(html, /onclick="/);
  assert.doesNotMatch(html, /<img/i);
  assert.doesNotMatch(html, /<details/i);
  assert.match(html, /&lt;details onclick/);
  assert.match(html, /&lt;img src=x/);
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
