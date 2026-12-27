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
  rulebookSections,
} from "../../src/eirchess/rulebook.js";

const source = readFileSync("public/eirchess/eirchess_master_rulebook_v2_1.md", "utf8");
const local = readFileSync("src/eirchess/eirchess_rulebook_v2.1.md", "utf8");

test("the master rulebook renders in page html", () => {
  const html = renderRulebook(source);
  assert.match(html, /<h1 id="eirchess---official-rulebook">EIRCHESS/);
  assert.match(html, /<strong>Version 2\.1<\/strong>/);
  assert.match(html, /<pre><code[^>]*>[^<]*rneb\+qkotgbr/);
  assert.match(html, /<table>/);
  assert.match(html, /<pre><code[^>]*>[^<]*w2m KQkq z0 i0/);
  assert.doesNotMatch(html, /EIRTABLESLOT/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /\| :---/);
});

test("the published rulebook files exist under both public names", () => {
  assert.equal(RULEBOOK_MD, "/eirchess/eirchess_master_rulebook_v2_1.md");
  assert.equal(RULEBOOK_PDF, "/eirchess/eirchess_master_rulebook_v2_1.pdf");
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_1.md"));
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_1.pdf"));
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_0.md"));
  assert.ok(existsSync("public/eirchess/eirchess_master_rulebook_v2_0.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_9.md"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_9.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_7.md"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_7.pdf"));
  assert.ok(!existsSync("public/eirchess/eirchess_master_rulebook_v1_6.md"));
  assert.equal(RULEBOOK_NAME, "eirchess_master_rulebook_v2_1");
  assert.equal(RULEBOOK_VERSION, "2.1");
});

test("the source and public rulebooks stay byte-identical", () => {
  assert.equal(local, source);
});

test("the rulebook uses the streamlined piece roster", () => {
  for (const name of [
    "Tax Collector",
    "Sumo Guy",
    "Traffic Warden",
    "Ninja",
    "Klezmer Guy",
    "Frog",
    "Fake Horse",
    "Duplantis",
    "Knight",
  ]) {
    assert.match(source, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), name);
  }
  for (const name of ["Cicada", "Crab", "Andres", "Leo XIV", "Dummies", "Coupon Squares"]) {
    assert.doesNotMatch(source, new RegExp(name, "i"));
  }
});

test("the rulebook has 28 pieces and restored algebraic and S.P.L.A.T. notation", () => {
  assert.match(source, /\*\*28 army pieces\*\*/);
  assert.match(source, /S\.P\.L\.A\.T\. v1\.5 board-state format/);
  assert.match(source, /Algebraic move notation/);
  assert.match(source, /Hbf4/);
  assert.match(source, /\[turn\] \[castling\] \[en-passant\] \[ice\]/);
  assert.match(source, /10 :: r n e b \+ q k o t g b r ::/);
  assert.match(source, /R~!B\*QK@T\^BR/);
  assert.match(source, /w2m KQkq z0 i0/);
  assert.doesNotMatch(source, /side active-mode castle-rights ep-state move-counter/);
  assert.doesNotMatch(source, /Cicada moves|Crab moves|Andrés “N”|Leo XIV moves/);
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

test("rulebook sections provide links for an interactive contents panel", () => {
  const sections = rulebookSections("## 1. Game and board\n\n### Starting position\n");
  assert.deepEqual(sections, [
    { id: "1-game-and-board", level: 2, title: "1. Game and board" },
    { id: "starting-position", level: 3, title: "Starting position" },
  ]);
});

test("rulebook format accepts the page query", () => {
  assert.equal(rulebookFormat("md"), "md");
  assert.equal(rulebookFormat("markdown"), "md");
  assert.equal(rulebookFormat("pdf"), "pdf");
  assert.equal(rulebookFormat(["pdf"]), "pdf");
  assert.equal(rulebookFormat("nope"), null);
  assert.equal(rulebookFormat(undefined), null);
});
