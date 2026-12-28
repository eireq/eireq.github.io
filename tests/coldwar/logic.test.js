import assert from "node:assert/strict";
import test from "node:test";

import {
  BASES,
  BLOCS,
  BLOC_BY_ID,
  CHOKEPOINTS,
  COUNTRIES,
  ECON_LINKS,
  ALLIANCES,
  FLASHPOINTS,
  blocOf,
} from "../../src/coldwar/situation.js";
import {
  QUESTIONS,
  STANCES,
  buildFeed,
  countByRegion,
  narratorFor,
  parseRssItems,
  scoreStance,
  stripTags,
  tagItem,
  threatLevel,
} from "../../src/coldwar/logic.js";
import { commentaryFor, statusLabel } from "../../src/coldwar/commentary.js";

test("every country points at a real bloc and status", () => {
  const statuses = new Set([
    "core", "member", "ally", "partner", "candidate", "client",
    "vassal", "contested", "fence", "hedging", "wildcard", "pariah",
  ]);

  for (const [code, entry] of Object.entries(COUNTRIES)) {
    assert.match(code, /^[A-Z]{2,4}$/, code);
    assert.ok(BLOC_BY_ID[entry.bloc], `${code} bloc ${entry.bloc}`);
    assert.ok(statuses.has(entry.status), `${code} status ${entry.status}`);
    assert.ok(entry.note.length > 20, `${code} needs a note`);
    assert.ok(Array.isArray(entry.tags), `${code} tags`);
  }
});

test("blocs are unique and have a colour", () => {
  const ids = BLOCS.map((bloc) => bloc.id);
  assert.deepEqual(ids, [...new Set(ids)]);
  for (const bloc of BLOCS) {
    assert.match(bloc.color, /^#[0-9a-f]{6}$/i);
    assert.ok(bloc.name && bloc.short && bloc.line);
  }
});

test("flashpoints are unique, placed, and carry a watchlist", () => {
  const ids = new Set();
  for (const point of FLASHPOINTS) {
    assert.equal(ids.has(point.id), false, `duplicate ${point.id}`);
    ids.add(point.id);
    assert.equal(point.latlng.length, 2);
    assert.ok(point.latlng[0] > -90 && point.latlng[0] < 90, `${point.id} lat`);
    assert.ok(point.latlng[1] > -180 && point.latlng[1] < 180, `${point.id} lng`);
    assert.ok(point.severity >= 1 && point.severity <= 5, `${point.id} severity`);
    assert.ok(point.watch.length >= 2, `${point.id} watch`);
    assert.ok(point.blurb.length > 30, `${point.id} blurb`);
  }
});

test("bases, chokepoints, and links are placed on the globe", () => {
  for (const site of BASES) {
    assert.ok(site.latlng[0] > -90 && site.latlng[0] < 90, site.name);
    assert.ok(site.latlng[1] > -180 && site.latlng[1] < 180, site.name);
    assert.ok(site.note.length > 10, site.name);
  }
  for (const point of CHOKEPOINTS) {
    assert.ok(point.latlng[0] > -90 && point.latlng[0] < 90, point.name);
    assert.ok(point.note.length > 10, point.name);
  }
  for (const link of [...ALLIANCES, ...ECON_LINKS]) {
    assert.ok(link.from && link.to, link.label);
    assert.notEqual(link.from, link.to);
  }
});

test("rss parsing pulls titles, links, dates, and strips tags", () => {
  const xml = `<rss><channel>
    <item>
      <title><![CDATA[Zelensky hails strike on Russia]]></title>
      <link>https://example.com/a</link>
      <pubDate>Sun, 27 Dec 2026 23:05:52 GMT</pubDate>
      <description>&lt;p&gt;Ukraine hit a refinery.&lt;/p&gt;</description>
    </item>
    <item><title>   </title><link>x</link></item>
  </channel></rss>`;

  const items = parseRssItems(xml, { source: "test" });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Zelensky hails strike on Russia");
  assert.equal(items[0].link, "https://example.com/a");
  assert.equal(items[0].source, "test");
  assert.equal(items[0].summary, "Ukraine hit a refinery.");
  assert.ok(items[0].time.startsWith("2026-12-27"));
});

test("stripTags decodes entities and drops escaped markup", () => {
  // rss feeds escape their html, so &lt;i&gt; has to be dropped too, not shown
  assert.equal(stripTags("<b>a</b>  &amp;  b &lt;i&gt;"), "a & b");
  assert.equal(stripTags("&lt;p&gt;Ukraine hit a refinery.&lt;/p&gt;"), "Ukraine hit a refinery.");
});

test("tagging finds regions and escalates severity", () => {
  const calm = tagItem({ title: "eu and china hold trade talks", summary: "" });
  const loud = tagItem({
    title: "drone strike kills civilians as north korea sends artillery to russia",
    summary: "casualties reported near the front line",
  });

  assert.ok(loud.severity > calm.severity, `${calm.severity} -> ${loud.severity}`);
  assert.ok(loud.regions.includes("korea") || loud.regions.includes("ukraine"));
  assert.equal(calm.severity >= 1, true);
});

test("irrelevant headlines are dropped and the feed sorts newest first", () => {
  const feed = buildFeed({
    snapshot: [
      { title: "a football team won a match", source: "x", time: "2026-12-28T10:00:00Z" },
      { title: "nato sends more troops to the baltic", source: "y", time: "2026-12-28T09:00:00Z" },
      { title: "taiwan reports chinese aircraft near the strait", source: "z", time: "2026-12-28T11:00:00Z" },
    ],
    now: Date.parse("2026-12-28T12:00:00Z"),
  });

  assert.equal(feed.length, 2);
  assert.match(feed[0].title, /taiwan/);
  assert.match(feed[1].title, /nato/);
});

test("a headline with no place is left untagged instead of filed under cyber", () => {
  const tagged = tagItem({ title: "nato holds a summit in brussels", summary: "" });
  assert.equal(tagged.relevant, true);
  assert.deepEqual(tagged.regions, []);
});

test("short keywords only match whole words", () => {
  // "pla" is inside "Play" and "explain"; it must not pull a story to taiwan
  const tagged = tagItem({ title: "Players explain why they left", summary: "" });
  assert.equal(tagged.regions.includes("taiwan"), false);

  const real = tagItem({ title: "PLA aircraft cross the median line", summary: "" });
  assert.equal(real.regions.includes("taiwan"), true);
});

test("one outlet cannot own the whole feed", () => {
  const flood = Array.from({ length: 40 }, (_, index) => ({
    title: `nato sends troops to the border, report ${index}`,
    source: "loud outlet",
    time: `2026-12-28T${String(10 - Math.floor(index / 6)).padStart(2, "0")}:00:00Z`,
  }));
  const others = Array.from({ length: 5 }, (_, index) => ({
    title: `taiwan reports chinese aircraft near the strait, report ${index}`,
    source: `quiet ${index}`,
    time: "2026-12-28T08:00:00Z",
  }));

  const feed = buildFeed({ snapshot: [...flood, ...others], limit: 20 });
  const fromLoud = feed.filter((item) => item.source === "loud outlet").length;
  assert.ok(fromLoud <= 8, `loud outlet contributed ${fromLoud}`);
  assert.ok(feed.some((item) => item.source.startsWith("quiet")));
});

test("the feed falls back to seeds when every source is empty", () => {
  const feed = buildFeed({ snapshot: [], live: [], now: Date.parse("2026-12-28T12:00:00Z") });
  assert.ok(feed.length >= 5);
  assert.ok(feed.every((item) => item.source === "seed"));
});

test("duplicate headlines from two feeds collapse into one", () => {
  const feed = buildFeed({
    snapshot: [{ title: "NATO sends troops", source: "a", time: "2026-12-28T09:00:00Z" }],
    live: [{ title: "nato sends  troops", source: "b", time: "2026-12-28T09:00:00Z" }],
  });
  assert.equal(feed.length, 1);
});

test("threat level rises with fresh severe items and decays with age", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  const quiet = threatLevel([], now);
  assert.equal(quiet.level, 1);

  // one quiet story is not a crisis, and neither is one severe story
  const single = threatLevel(
    [{ severity: 5, regions: ["ukraine"], time: "2026-12-28T11:00:00Z" }],
    now,
  );
  assert.ok(single.level <= 2, `single story reached level ${single.level}`);

  const loud = threatLevel(
    Array.from({ length: 25 }, () => ({
      severity: 5,
      regions: ["ukraine", "taiwan"],
      time: "2026-12-28T11:00:00Z",
    })),
    now,
  );
  assert.ok(loud.level >= 4, `level ${loud.level}`);

  const stale = threatLevel(
    Array.from({ length: 25 }, () => ({
      severity: 5,
      regions: ["ukraine"],
      time: "2026-12-20T11:00:00Z",
    })),
    now,
  );
  assert.equal(stale.level, 1);
});

test("countByRegion only counts known flashpoints", () => {
  const counts = countByRegion([
    { regions: ["ukraine", "nowhere"] },
    { regions: ["ukraine"] },
  ]);
  assert.equal(counts.ukraine, 2);
  assert.equal("nowhere" in counts, false);
});

test("the stance quiz lands on the stance the answers imply", () => {
  const all = (value) => Object.fromEntries(QUESTIONS.map((q) => [q.id, value]));

  assert.equal(scoreStance({}).id, "realist");
  assert.equal(scoreStance(all(2)).id, "hawk");
  assert.equal(scoreStance(all(1)).id, "atlanticist");
  assert.equal(scoreStance(all(-2)).id, "sceptic");
  assert.equal(scoreStance({ south: 2, double: 1 }).id, "non-aligned");

  for (const stance of STANCES) {
    assert.ok(stance.name && stance.line && stance.blurb, stance.id);
  }
});

test("the narrator changes voice with the stance", () => {
  const hawk = narratorFor("hawk");
  const flat = narratorFor("realist");
  assert.notEqual(hawk.open, flat.open);
  assert.ok(narratorFor("nonsense").open !== undefined);
});

test("commentary is deterministic and always non-empty for known entries", () => {
  const entry = COUNTRIES.RUS;
  const first = commentaryFor(entry, "atlanticist");
  const second = commentaryFor(entry, "atlanticist");
  assert.equal(first, second);
  assert.ok(first.length > 10);

  for (const [code, item] of Object.entries(COUNTRIES)) {
    assert.ok(commentaryFor(item).length > 0, code);
    assert.ok(statusLabel(item.status).length > 0, code);
  }
});

test("blocOf is null for countries without a dossier", () => {
  assert.equal(blocOf("RUS").id, "axis");
  assert.equal(blocOf("ZZZ"), null);
});
