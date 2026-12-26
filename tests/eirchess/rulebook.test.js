import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  RULEBOOK_MD,
  RULEBOOK_NAME,
  RULEBOOK_PDF,
  RULEBOOK_VERSION,
  renderRulebook,
  rulebookFormat,
} from "../../src/eirchess/rulebook.js";

const source = readFileSync("public/eirchess/eirchess_master_rulebook_v2_0.md", "utf8");
const local = readFileSync("src/eirchess/eirchess_rulebook_v2.0.md", "utf8");

test("the master rulebook renders in page html", () => {
  const html = renderRulebook(source);
  assert.match(html, /<h1 id="eirchess-official-master-rulebook">EIRCHESS/);
  assert.match(html, /<strong>Version 2\.0<\/strong>/);
  assert.match(html, /<pre><code[^>]*>[^<]*eirchess : splat v1\.5/);
  assert.match(html, /<table>/);
  assert.match(html, /<strong>Slider:<\/strong>/);
  assert.match(html, /<strong>Flyer:<\/strong>/);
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
  assert.equal(RULEBOOK_MD, "/eirchess/eirchess_master_rulebook_v2_0.md");
  assert.equal(RULEBOOK_PDF, "/eirchess/eirchess_master_rulebook_v2_0.pdf");
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_0.md"));
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_0.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_9.md"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_9.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_7.md"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_7.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_6.md"));
  assert.equal(RULEBOOK_NAME, "eirchess_master_rulebook_v2_0");
  assert.equal(RULEBOOK_VERSION, "2.0");
});

test("the published pdf is a real, non-trivial pdf", () => {
  const pdf = readFileSync("public/eirchess/eirchess_master_rulebook_v2_0.pdf");
  assert.ok(pdf.length > 100_000);
  assert.equal(pdf.subarray(0, 5).toString("latin1"), "%PDF-");
  assert.match(pdf.subarray(-1024).toString("latin1"), /%%EOF/);
});

test("the source and public rulebooks stay byte-identical", () => {
  assert.equal(local, source);
});

test("the rulebook uses the v1.7 piece names everywhere", () => {
  for (const retired of [
    "Amazon",
    "Chancellor",
    "Archbishop",
    "Immobilizer",
    "Nightrider",
    "Catapult",
    "Grasshopper",
    "Camel",
    "Zebra",
    "Wazir",
    "Ferz",
    "Prince",
  ]) {
    assert.doesNotMatch(source, new RegExp(`\\b${retired}\\b`), retired);
  }
  for (const name of [
    "Tax Collector",
    "Andrés “N”",
    "Sumo Guy",
    "Leo XIV",
    "Traffic Warden",
    "Ninja",
    "Klezmer Guy",
    "Frog",
    "Cicada",
    "Fake Horse",
    "Duplantis",
    "Crab",
    "Knight",
  ]) {
    assert.match(source, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), name);
  }
});

test("v1.9 retires the Shorty and restores the Knight as a starting piece", () => {
  assert.doesNotMatch(source, /Shorty/);
  assert.doesNotMatch(source, /promotion-only/);
  // 30 army pieces per side
  assert.match(source, /\*\*30 army pieces\*\*/);
  assert.match(source, /30 White army pieces/);
  assert.match(source, /30 Black army pieces/);
  assert.match(source, /64 occupied squares/);
  // the new vanguard rows in the S.P.L.A.T. block
  assert.match(source, /09 :: X \. h \. c d i m \. h \. X ::/);
  assert.match(source, /02 :: X \. H \. C D I M \. H \. X ::/);
  // coupon options now lead with the Knight
  assert.match(source, /Knight \(H\), Fake Horse \(M\), Duplantis \(D\), Crab \(C\) or Cicada \(I\)/);
});

test("v2.0 makes the Klezmer Guy an infinite bishop", () => {
  assert.match(source, /infinite bishop/);
  // the old hurdle rule is gone from the piece's own rule text
  const section = source.slice(
    source.indexOf("### 4.11 Klezmer Guy"),
    source.indexOf("### 4.12 Frog"),
  );
  assert.ok(section.length > 200, "the Klezmer Guy section is missing");
  const rule = section.slice(0, section.indexOf("*Changed in v2.0"));
  assert.doesNotMatch(rule, /hurdle/i);
  assert.doesNotMatch(rule, /must hop/i);
  assert.match(rule, /any number of pieces/);
  // the roster row describes a flyer, not a hopper
  assert.match(source, /\| Klezmer Guy \| ! \/ e \| `!` \| Diagonal flyer/);
  // and the worked example shows it flying through a crowd
  assert.match(source, /### 8\.5 Klezmer Guy example/);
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
