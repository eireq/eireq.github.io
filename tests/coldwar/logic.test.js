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
  LIVE_SOURCES,
  PROXIED_SOURCES,
  SNAPSHOT_SOURCES,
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
  // zero-padded numeric entities were reaching the page as literal "&#039;"
  assert.equal(stripTags("Pentagon&#039;s list"), "Pentagon's list");
  assert.equal(stripTags("caf&#233; &#8211; bar"), "café – bar");
  assert.equal(stripTags("keep &bogus; as is"), "keep &bogus; as is");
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

test("a stem keyword catches the spelling variants of a name", () => {
  // "zelensk" as a whole word never matches "Zelensky", so it was matching nothing
  for (const spelling of ["Zelensky", "Zelenskyy", "Zelenska"]) {
    const tagged = tagItem({ title: `${spelling} warns of a massed strike`, summary: "" });
    assert.equal(tagged.regions.includes("ukraine"), true, spelling);
  }
});

test("one story cannot own the whole feed either", () => {
  // 2026-12-28: the cuba strikes were 76 of 160 items and ukraine vanished
  // from the page while it was still being bombed
  const now = Date.parse("2026-12-28T12:00:00Z");
  const angles = [
    "protests in rome", "pentagon confirms fighter aircraft", "airlines halt flights",
    "congress seeks war powers vote", "markets dip", "guantanamo reinforced",
    "brazil denounces the attack", "eu urges restraint", "drone evidence questioned",
    "cuba calls an emergency un session", "miami crowds celebrate", "diplomatic ties severed",
  ];
  const flood = Array.from({ length: 120 }, (_, index) => ({
    title: `cuba strikes: ${angles[index % angles.length]} report ${index}`,
    source: `outlet ${index % 12}`,
    regions: ["caribbean"],
    time: `2026-12-28T${String(10 - Math.floor(index / 12)).padStart(2, "0")}:00:00Z`,
  }));
  const towns = [
    "pokrovsk", "kupiansk", "kharkiv", "sumy", "zaporizhzhia", "kherson",
    "bakhmut", "avdiivka", "lyman", "sloviansk", "kramatorsk", "nikopol",
    "chernihiv", "odesa", "dnipro", "poltava", "zhytomyr", "vinnytsia",
    "cherkasy", "kirovohrad", "mykolaiv", "rivne", "lutsk", "ternopil",
    "uzhhorod", "chernivtsi", "ivano", "frankivsk", "kryvyi", "melitopol",
  ];
  const ukraine = Array.from({ length: 30 }, (_, index) => ({
    title: `ukraine: russian shelling hits ${towns[index]}`,
    source: `kyiv ${index % 10}`,
    regions: ["ukraine"],
    time: "2026-12-28T11:00:00Z",
  }));

  const feed = buildFeed({ snapshot: [...flood, ...ukraine], now, limit: 60 });
  const cuba = feed.filter((item) => item.regions.includes("caribbean")).length;
  const ukr = feed.filter((item) => item.regions.includes("ukraine")).length;

  assert.ok(cuba <= Math.ceil(60 * 0.35), `caribbean took ${cuba} of ${feed.length}`);
  assert.ok(ukr >= 10, `ukraine only got ${ukr}`);
});

test("building the feed twice does not halve it", () => {
  // the snapshot is built with the caps applied, then the page merges live
  // headlines in and builds again: at two different limits the caps fired
  // twice and 140 stories reached the page as 43
  const now = Date.parse("2026-12-28T12:00:00Z");
  const angles = ["protests in rome", "airlines halt flights", "markets dip", "guantanamo reinforced"];
  const snapshot = [
    ...Array.from({ length: 90 }, (_, index) => ({
      title: `cuba strikes: ${angles[index % angles.length]} report ${index}`,
      source: `outlet ${index % 9}`,
      regions: ["caribbean"],
      time: "2026-12-28T11:00:00Z",
    })),
    ...Array.from({ length: 40 }, (_, index) => ({
      title: `ukraine: russian shelling hits position ${index}`,
      source: `kyiv ${index % 8}`,
      regions: ["ukraine"],
      time: "2026-12-28T11:00:00Z",
    })),
  ];

  const once = buildFeed({ snapshot, now });
  const twice = buildFeed({ snapshot: once, now });
  assert.equal(twice.length, once.length, `${once.length} -> ${twice.length}`);
});

test("a multi-region headline counts against every region it names", () => {  const feed = buildFeed({
    snapshot: Array.from({ length: 40 }, (_, index) => ({
      title: `kremlin condemns cuba strike, report ${index}`,
      source: `outlet ${index % 8}`,
      regions: ["ukraine", "caribbean"],
      time: "2026-12-28T11:00:00Z",
    })),
    now: Date.parse("2026-12-28T12:00:00Z"),
    limit: 30,
  });
  assert.ok(feed.length <= Math.ceil(30 * 0.35) + 1, `${feed.length} survived`);
});

test("one outlet cannot own the whole feed", () => {  const flood = Array.from({ length: 40 }, (_, index) => ({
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

test("a CDATA-wrapped pubDate still yields a date", () => {
  // the hindu, hindustan times and the diplomat wrap pubDate in CDATA; the raw
  // wrapper went to Date.parse, which returned NaN, and the whole source was
  // silently undated (so it sorted to the bottom and never showed a time)
  const xml = `<rss><channel><item>
    <title>U.S. strikes Cuba LIVE updates</title>
    <link>https://example.com/x</link>
    <pubDate><![CDATA[Mon, 28 Dec 2026 22:35:32 +0530]]></pubDate>
  </item></channel></rss>`;

  const items = parseRssItems(xml, { source: "the hindu" });
  assert.equal(items.length, 1);
  assert.ok(items[0].time, "no date parsed");
  assert.equal(items[0].time, new Date("2026-12-28T22:35:32+05:30").toISOString());
});

test("a CDATA-wrapped link does not become the href", () => {
  // the same feeds wrap <link> too, so the page was rendering
  // href="<![CDATA[https://...]]>" and every headline linked nowhere
  const xml = `<rss><channel><item>
    <title>Putin admits responsibility for missile entering Finland</title>
    <link><![CDATA[https://www.hindustantimes.com/world-news/story-101798484269399.html]]></link>
    <pubDate><![CDATA[Tue, 29 Dec 2026 00:27:48 +0530]]></pubDate>
  </item></channel></rss>`;

  const items = parseRssItems(xml, { source: "hindustan times" });
  assert.equal(items.length, 1);
  assert.equal(
    items[0].link,
    "https://www.hindustantimes.com/world-news/story-101798484269399.html",
  );
  assert.ok(!items[0].link.includes("CDATA"), items[0].link);
});

test("duplicate headlines from two feeds collapse into one", () => {
  const feed = buildFeed({
    snapshot: [{ title: "NATO sends troops", source: "a", time: "2026-12-28T09:00:00Z" }],
    live: [{ title: "nato sends  troops", source: "b", time: "2026-12-28T09:00:00Z" }],
  });
  assert.equal(feed.length, 1);
});

test("a wire prefix does not hide a duplicate", () => {
  // yonhap files the same story three times with a service prefix
  const feed = buildFeed({
    snapshot: [
      { title: "(LEAD) Seoul shares fall over 2 pct on chip export curb woes", source: "a", time: "2026-12-28T09:00:00Z" },
      { title: "(2nd LD) Seoul shares fall over 2 pct on chip export curb woes", source: "a", time: "2026-12-28T08:55:00Z" },
      { title: "Seoul shares fall over 2 pct on chip export curb woes", source: "a", time: "2026-12-28T08:50:00Z" },
    ],
    now: Date.parse("2026-12-28T12:00:00Z"),
  });
  assert.equal(feed.length, 1);
});

test("a feed that serves last year's stories cannot pad the list", () => {
  // wsj's rss answered 200 with january 2025 items; nothing checked the dates
  const now = Date.parse("2026-12-28T12:00:00Z");
  const feed = buildFeed({
    snapshot: [
      { title: "nato sends troops to the baltic", source: "fresh", time: "2026-12-28T09:00:00Z" },
      { title: "russia launches missile attack on ukraine", source: "wsj world", time: "2025-01-27T15:07:00Z" },
      { title: "israel strikes hezbollah in beirut", source: "wsj world", time: "2025-01-26T23:30:00Z" },
    ],
    now,
  });

  assert.equal(feed.length, 1);
  assert.equal(feed[0].source, "fresh");
});

test("an undated headline is kept, because some feeds simply do not say", () => {
  const feed = buildFeed({
    snapshot: [{ title: "nato holds a summit in brussels", source: "undated", time: null }],
    now: Date.parse("2026-12-28T12:00:00Z"),
  });
  assert.equal(feed.length, 1);
});

test("live-blog entries are dropped instead of topping the page", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  const feed = buildFeed({
    snapshot: [
      { title: "Live Updates: Trump Says U.S. Has Launched Military Strike on Cuba", source: "nyt world", time: "2026-12-28T11:55:00Z" },
      { title: "Live: Cuba calls for an emergency UN security council meeting", source: "nyt world", time: "2026-12-28T11:50:00Z" },
      { title: "Cubans report strikes on a container terminal", source: "nyt world", time: "2026-12-28T11:45:00Z" },
    ],
    now,
  });

  assert.equal(feed.length, 1);
  assert.match(feed[0].title, /container terminal/);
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

test("the threat level measures the week, not how many feeds are wired up", () => {
  // 2026-12-28: eleven more sources were added and the old raw-sum score
  // pinned itself at 5 for a routine news day. The same stories, duplicated
  // across twice as many sources, must read the same.
  const now = Date.parse("2026-12-28T12:00:00Z");
  const make = (count, source) =>
    Array.from({ length: count }, (_, index) => ({
      severity: index % 3 === 0 ? 4 : 2,
      regions: ["ukraine", "levant"],
      source,
      time: "2026-12-28T11:00:00Z",
    }));

  const small = threatLevel(make(20, "a"), now);
  const large = threatLevel(make(80, "b"), now);
  assert.equal(large.level, small.level, `${small.level} vs ${large.level}`);
  assert.ok(large.level <= 4, `level ${large.level}`);

  // a genuinely bad week still reaches the top
  const awful = threatLevel(
    Array.from({ length: 60 }, () => ({
      severity: 5,
      regions: ["ukraine", "taiwan", "levant", "caribbean"],
      time: "2026-12-28T11:00:00Z",
    })),
    now,
  );
  assert.equal(awful.level, 5);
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

test("the live sources only name feeds that send a CORS header", () => {
  // a live source that cannot be read cross-origin is worse than none: it
  // silently contributes nothing on every load
  for (const source of LIVE_SOURCES) {
    assert.ok(source.url.startsWith("https://"), source.name);
    assert.equal(source.cors, true, `${source.name} must be marked cors`);
  }
});

test("every proxied source is on the worker's allowlist", async () => {
  // the worker refuses hosts it does not know, so a feed added here without
  // being added there would fail at runtime and nowhere else
  const worker = await import("../../cloudflare/coldwar-proxy.js");
  const allowed = worker.ALLOWED_HOSTS;
  assert.ok(allowed instanceof Set, "worker should export ALLOWED_HOSTS");

  for (const source of PROXIED_SOURCES) {
    const host = new URL(source.url).hostname;
    assert.ok(allowed.has(host), `${source.name} (${host}) is not allowed by the worker`);
  }
});

test("proxied source ids and names are unique", () => {
  // loadProxied reports which feeds answered by name, so a duplicate would
  // silently look like one source instead of two
  const ids = PROXIED_SOURCES.map((s) => s.id);
  assert.deepEqual(ids, [...new Set(ids)], "duplicate id in PROXIED_SOURCES");
  const names = PROXIED_SOURCES.map((s) => s.name);
  assert.deepEqual(names, [...new Set(names)], "duplicate name in PROXIED_SOURCES");
  for (const source of PROXIED_SOURCES) {
    assert.ok(source.url.startsWith("https://"), source.name);
  }
});

test("the worker allows the vite dev server, not just the deployed site", async () => {
  // vite is not pinned to a port, so it serves on 5173. If the worker only
  // allowed the production origin, a local page would get a CORS refusal and
  // silently fall back to the snapshot with no error anyone would notice.
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../../cloudflare/coldwar-proxy.js", import.meta.url), "utf8");
  assert.match(src, /"http:\/\/localhost:5173"/, "worker should allow the vite dev origin");
  assert.match(src, /"http:\/\/127\.0\.0\.1:5173"/);
});

test("the worker allows every production origin the site answers on", async () => {
  // the same build is reachable at eire.sk (canonical), eireq.github.io and the
  // retired eire.foo.ng, so a page loaded from any of them sends that origin.
  // Leaving one out is a silent CORS refusal and a fall back to the snapshot.
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../../cloudflare/coldwar-proxy.js", import.meta.url), "utf8");
  const block = src.match(/const ALLOWED_ORIGINS = new Set\(\[([\s\S]*?)\]\)/);
  assert.ok(block, "ALLOWED_ORIGINS should be a literal set so this test can read it");
  const origins = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(origins.includes("https://eire.sk"), origins.join(", "));
  assert.ok(origins.includes("https://www.eire.sk"), "the www host must be allowed too");
  assert.ok(origins.includes("https://eireq.github.io"));
  // eire.foo.ng is retired but a stale service worker can still serve from it
  assert.ok(origins.includes("https://eire.foo.ng"), "the previous custom domain must stay allowed");
  // and an arbitrary site is still not
  assert.ok(!origins.includes("https://evil.example.com"));
});

test("snapshot and live lists do not overlap into double counting", () => {
  // the same wire can be in both halves; buildFeed dedupes by title, and the
  // per-source cap is applied after, so a wire in both is not counted twice
  const ids = SNAPSHOT_SOURCES.map((s) => s.id);
  assert.deepEqual(ids, [...new Set(ids)], "duplicate source id in SNAPSHOT_SOURCES");
  const names = SNAPSHOT_SOURCES.map((s) => s.name);
  assert.deepEqual(names, [...new Set(names)], "duplicate source name in SNAPSHOT_SOURCES");

  for (const source of SNAPSHOT_SOURCES) {
    assert.ok(source.url.startsWith("https://"), source.name);
  }
});

test("the worker's cron points at the snapshot workflow it is meant to run", async () => {
  // the cron and the workflow name are in two files that nothing else ties
  // together, so a rename would silently turn the clock off
  const { readFileSync } = await import("node:fs");
  const toml = readFileSync(new URL("../../cloudflare/wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /crons\s*=\s*\["\*\/30 \* \* \* \*"\]/, "cron should be every 30 minutes");

  const workflow = toml.match(/GITHUB_WORKFLOW\s*=\s*"([^"]+)"/)?.[1];
  assert.equal(workflow, "coldwar-feed.yml");

  const yml = readFileSync(new URL("../../.github/workflows/coldwar-feed.yml", import.meta.url), "utf8");
  assert.ok(yml.includes("workflow_dispatch:"), "the worker dispatches it, so it must be dispatchable");
  assert.ok(yml.includes("contents: write"), "it commits the snapshot");
});

test("the snapshot survives a hand push landing mid-run", async () => {
  // a bare `git push` on a checkout taken two minutes earlier loses the race
  // whenever a person commits during the fetch: 2026-12-29T10:00Z and 11:00Z
  // both failed with "fetch first" after building a perfectly good feed
  const { readFileSync } = await import("node:fs");
  const yml = readFileSync(new URL("../../.github/workflows/coldwar-feed.yml", import.meta.url), "utf8");
  assert.match(yml, /for attempt in 1 2 3; do/, "the push needs a retry loop");
  assert.match(yml, /git fetch origin zapadoslavia/, "it must fetch the new tip before retrying");
  // --soft would keep the stale index and revert whatever landed in between
  assert.match(yml, /git reset --hard origin\/zapadoslavia/, "move onto the new tip, discarding the old index");
  assert.ok(!yml.includes("reset --soft"), "a soft reset would revert the commits it retried over");
  // retrying must not merge the JSON by hand: rebuild it from the newer tree
  const retry = yml.slice(yml.indexOf("for attempt in 1 2 3; do"));
  assert.match(retry, /node scripts\/coldwar\/fetch-feed\.mjs/, "rebuild rather than merge the snapshot");
});

test("the deploy workflow is wired to the snapshot, not just to pushes", async () => {
  // a push made with GITHUB_TOKEN does not start workflows, so a push-only
  // deploy leaves the snapshot committed but unpublished
  const { readFileSync } = await import("node:fs");
  const yml = readFileSync(new URL("../../.github/workflows/deploy.yml", import.meta.url), "utf8");
  assert.match(yml, /workflow_run:/, "deploy must listen for the snapshot workflow");
  assert.match(yml, /workflows:\s*\["cold war feed snapshot"\]/);
  assert.match(yml, /types:\s*\[completed\]/);
});

