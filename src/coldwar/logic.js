// Logic that does not need a browser: news item parsing, keyword tagging,
// threat level, and the stance quiz. Tested under node --test.

import { FLASHPOINTS, SEED_INCIDENTS } from "./situation.js";

export const SEVERITY_WORDS = [
  { re: /\b(nuclear|warhead|icbm|hypersonic|ballistic missile test)\b/i, bump: 2 },
  { re: /\b(invasion|invaded|offensive|front line|frontline)\b/i, bump: 2 },
  { re: /\b(killed|dead|deaths|casualties|massacre|famine)\b/i, bump: 2 },
  { re: /\b(military strike|strikes on|airstrikes?|air strikes?|bombardment|shelling|drone attack)\b/i, bump: 3 },
  { re: /\b(launches|launched)\b.{0,30}\b(strike|attack|missile)/i, bump: 2 },
  { re: /\b(declares? war|mobilis|mobiliz|troops cross|downed|explosions?)\b/i, bump: 2 },
  // a bare "strike" is usually a labour dispute or a lucky goal, so it barely counts
  { re: /\b(strike|struck)\b/i, bump: 1 },
  { re: /\b(sanctions?|export controls?|tariffs?|embargo)\b/i, bump: 1 },
  { re: /\b(seized|intercepted|expelled|detained|sabotage)\b/i, bump: 1 },
  { re: /\b(talks|summit|ceasefire|agreement|treaty signed)\b/i, bump: -1 },
];

// Each flashpoint gets a bag of words. A headline can hit several.
// Matched on word boundaries: a plain substring test has "pla" hitting "Play".
export const KEYWORDS = {
  ukraine: ["ukraine", "ukrainian", "kyiv", "kiev", "zelensk*", "putin", "kremlin", "donbas", "kharkiv", "odesa", "crimea", "kursk", "pokrovsk", "zaporizhzhia"],
  taiwan: ["taiwan", "taipei", "beijing", "pla", "taiwan strait", "tsmc", "semiconductor"],
  baltic: ["estonia", "latvia", "lithuania", "baltic", "suwalki", "suwałki", "vilnius", "riga", "tallinn", "kaliningrad", "gotland"],
  scs: ["south china sea", "scarborough", "spratly", "paracel", "philippine", "manila", "coast guard", "reef"],
  korea: ["north korea", "pyongyang", "kim jong", "dmz", "seoul", "icbm", "korean peninsula"],
  hormuz: ["iran", "iranian", "tehran", "hormuz", "persian gulf", "irgc", "enrichment", "uranium"],
  levant: ["israel", "gaza", "hezbollah", "lebanon", "syria", "syrian", "netanyahu", "hamas", "idf", "west bank"],
  redsea: ["houthi", "red sea", "bab el-mandeb", "yemen", "tanker", "suez"],
  sahel: ["sahel", "mali", "burkina", "niger", "junta", "wagner", "africa corps"],
  sudan: ["sudan", "khartoum", "darfur", "rsf", "el fasher", "port sudan"],
  balkans: ["serbia", "serbian", "kosovo", "bosnia", "republika srpska", "belgrade", "pristina", "vucic", "vučić"],
  belarus: ["belarus", "lukashenko", "minsk"],
  moldova: ["moldova", "transnistria", "tiraspol", "chisinau", "chișinău"],
  arctic: ["arctic", "greenland", "svalbard", "northern sea route", "polar"],
  guyana: ["guyana", "essequibo", "venezuela", "maduro", "caracas"],
  caribbean: ["cuba", "cuban", "havana", "haiti", "port-au-prince"],
  cyber: ["cyber", "ransomware", "hack", "hacked", "malware", "disinformation", "undersea cable", "sabotage"],
};

// A country name alone is not enough: "taiwan's best global brands" is a
// business story. An item must hit a conflict, military, or statecraft word.
// Place names are deliberately NOT in this list; KEYWORDS already handles those.
export const SECURITY_TERMS = [
  "sanction", "military", "missile", "drone", "troops", "navy", "war", "warfare",
  "defence", "defense", "arms", "weapons", "summit", "treaty", "alliance", "export control",
  "semiconductor", "chip", "nuclear", "border", "ceasefire", "kremlin", "pentagon",
  "strike", "struck", "attack", "invasion", "blockade", "embargo", "intelligence", "spy",
  "espionage", "aircraft", "warship", "fleet", "exercise", "deployment", "referendum",
  "coup", "junta", "militia", "insurgent", "terror", "hostage", "refugee", "famine",
  "artillery", "shelling", "offensive", "frontline", "front line", "mobilisation",
  "mobilization", "conscription", "deterrence", "escalation", "provocation", "sabotage",
  "intercept", "airspace", "no-fly", "peacekeeping", "peace talks", "armistice",
  "nato", "warsaw pact", "brics", "g7", "g20", "un security council", "veto",
];

// Kept as an alias so older imports keep working.
export const RELEVANCE = SECURITY_TERMS;

export function stripTags(text) {
  const decode = (value) =>
    value
      // numeric entities arrive zero-padded (&#039;) as often as not, and a
      // literal "&#039;" on the page is a bug the reader can see
      .replace(/&#(x?)([0-9a-f]+);/gi, (match, hex, code) => {
        const point = Number.parseInt(code, hex ? 16 : 10);
        return Number.isFinite(point) && point > 0 && point < 0x110000
          ? String.fromCodePoint(point)
          : match;
      })
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");

  // rss descriptions arrive with their html escaped, so decode once, drop the
  // tags that exposes, then decode whatever the tags were wrapping
  const raw = String(text ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return decode(decode(raw).replace(/<[^>]+>/g, " "))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// RSS is not a schema. Pull out the fields we need without a parser dependency.
export function parseRssItems(xml, { source = "rss", limit = 40 } = {}) {
  const items = [];
  const blocks = String(xml ?? "").match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const entries = blocks.length
    ? blocks
    : String(xml ?? "").match(/<entry\b[\s\S]*?<\/entry>/gi) || [];

  for (const block of entries) {
    const title = pickTag(block, "title");
    const link =
      pickTag(block, "link") ||
      (block.match(/<link[^>]*href="([^"]+)"/i) || [])[1] ||
      "";
    const date =
      pickTag(block, "pubDate") ||
      pickTag(block, "published") ||
      pickTag(block, "updated") ||
      pickTag(block, "dc:date");
    const description =
      pickTag(block, "description") || pickTag(block, "summary") || "";

    const cleanTitle = stripTags(title);
    if (!cleanTitle) continue;

    // a CDATA-wrapped pubDate (the hindu, the diplomat, hindustan times) parses
    // to NaN unless the wrapper is gone first, which silently undated a source
    const time = Date.parse(stripCdata(date));
    items.push({
      title: cleanTitle,
      summary: stripTags(description).slice(0, 240),
      // the hindu and hindustan times wrap the link in CDATA too, so the raw
      // "<![CDATA[https://...]]>" was becoming the href and every one of their
      // headlines linked nowhere
      link: stripCdata(link).trim(),
      source,
      time: Number.isNaN(time) ? null : new Date(time).toISOString(),
    });
    if (items.length >= limit) break;
  }

  return items;
}

function stripCdata(value) {
  return String(value ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
}

function pickTag(block, tag) {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = block.match(re);
  return match ? match[1] : "";
}

// Word-boundary test at both ends, so "pla" never matches inside "Play" or
// "players", and "war" never matches "software". A trailing "s" is allowed, so
// "front line" still catches "front lines".
//
// A trailing "*" marks a stem: "zelensk*" catches Zelensky, Zelenskyy and
// Zelenska, none of which a both-ends boundary can reach.
function hits(haystack, word) {
  const stem = word.endsWith("*");
  const body = stem ? word.slice(0, -1) : word;
  const escaped = body.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tail = stem ? "[a-z]*" : "s?";
  return new RegExp(`(^|[^a-z0-9])${escaped}${tail}([^a-z0-9]|$)`, "i").test(haystack);
}

export function tagItem(item) {
  const haystack = `${item.title} ${item.summary || ""}`.toLowerCase();
  const regions = [];

  for (const [id, words] of Object.entries(KEYWORDS)) {
    if (words.some((word) => hits(haystack, word))) regions.push(id);
  }

  let severity = 1;
  for (const { re, bump } of SEVERITY_WORDS) {
    if (re.test(haystack)) severity += bump;
  }
  severity = Math.max(1, Math.min(5, severity));

  // a place name on its own is not enough. "taiwan's best brands" is business
  // news; "taiwan reports chinese aircraft" is the standoff.
  const relevant = SECURITY_TERMS.some((word) => hits(haystack, word));

  return { ...item, regions: relevant ? regions : [], severity, relevant };
}

// Wire copy is the same story filed under a dozen bylines, but detecting it by
// comparing headlines does not work. Measured on a real 140-item snapshot:
//
//   duplicate  "Cuban Americans in Miami hail Trump and celebrate US strikes…"
//          vs  "Cuban Americans in Florida Respond With Jubilation to U.S.…"   0.27
//   distinct   "russian shelling hits pokrovsk as drones target the grid"
//          vs  "russian shelling hits kupiansk as drones target the grid"      0.75
//
// The score is inverted: rewording changes every content word, while two
// different towns in the same template change one. Any threshold that caught
// the first pair would swallow the second, so there is no title-similarity
// dedupe here. The region cap in spreadRegions is what stops one story from
// taking the page, and that is a budget, not a guess.
//
// What is safe is the house style of a wire service: yonhap files the same
// story as "(LEAD) Seoul shares fall…" and "(2nd LD) Seoul shares fall…", which
// the exact-title dedupe in buildFeed misses only because of the prefix.
const WIRE_PREFIX_RE = /^\s*\((?:lead|\d+(?:st|nd|rd|th)\s+ld|ld|urgent|update)\)\s*/i;

/** The comparison key for exact-duplicate detection. */
export function titleKey(title) {
  return String(title || "")
    .replace(WIRE_PREFIX_RE, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 80);
}


// A feed that answers 200 with last year's stories is worse than a dead feed:
// wsj's RSS served January 2025 items for a whole day without anyone noticing,
// because nothing checked the dates. Anything older than this is dropped.
export const MAX_AGE_HOURS = 96;

// "Live Updates: Trump Claims Cuba Poses 'Direct' Threat" is a live blog that
// the nyt rewrites in place, so it is never the story, it is the ticker for the
// story. Those entries are dropped: the page has its own live layer.
//
// The leading emoji matters: france 24 marks its rolling coverage "🔴 Live:",
// which a ^-anchored pattern misses.
const LIVE_BLOG_RE = /^\s*[^\p{L}\p{N}]{0,4}\s*live(?:\s+updates?|\s+blog)?\s*[:\-–—]/iu;

// How many headlines the page holds. The snapshot builder and the browser both
// use this number, because the per-source and per-region caps are proportions of
// it: applying the same cap at two different limits dropped stories twice.
export const FEED_LIMIT = 160;

// Merge, dedupe, tag, and sort. `now` only matters for the seed items and for
// deciding what counts as stale.
export function buildFeed({
  snapshot = [],
  live = [],
  now = Date.now(),
  limit = FEED_LIMIT,
  maxAgeHours = MAX_AGE_HOURS,
} = {}) {
  const seen = new Set();
  const out = [];
  const oldest = maxAgeHours * 36e5;

  for (const raw of [...live, ...snapshot]) {
    if (!raw?.title) continue;
    const key = titleKey(raw.title);
    if (seen.has(key)) continue;
    seen.add(key);

    // undated items are kept (they sort to the bottom) but an item that says it
    // is from 2025 has no business on a page about this week
    const stamp = Date.parse(raw.time || "");
    if (Number.isFinite(stamp) && now - stamp > oldest) continue;

    if (LIVE_BLOG_RE.test(raw.title)) continue;

    const tagged = tagItem(raw);
    if (!tagged.relevant) continue;
    // a story that names no place is general news, not a flashpoint: it stays
    // untagged rather than being filed under cyber
    out.push(tagged);
  }

  if (!out.length) {
    for (const seed of SEED_INCIDENTS) {
      out.push({
        ...seed,
        regions: [seed.region],
        relevant: true,
        time: new Date(now).toISOString(),
        summary: "",
        link: "",
      });
    }
  }

  // newest first, so the version of a story that survives deduplication is the
  // freshest wording of it rather than whichever feed happened to be listed first
  out.sort((a, b) => (Date.parse(b.time || 0) || 0) - (Date.parse(a.time || 0) || 0));
  return spreadRegions(spreadSources(out, limit), limit);
}

// One outlet should not own the whole list. A first pass caps each source at a
// share of the list; a second pass lets a source reach an absolute ceiling, so
// a quiet news day still fills the list without one wire service taking it all.
export function spreadSources(items, limit = 60, perSource = 8) {
  const cap = Math.max(2, Math.min(perSource, Math.ceil(limit / 3)));
  const taken = [];
  const held = [];
  const counts = new Map();

  for (const item of items) {
    const used = counts.get(item.source) || 0;
    if (used < cap) {
      counts.set(item.source, used + 1);
      taken.push(item);
    } else {
      held.push(item);
    }
    if (taken.length >= limit) break;
  }

  // second pass: only up to the absolute ceiling, never past it
  for (const item of held) {
    if (taken.length >= limit) break;
    const used = counts.get(item.source) || 0;
    if (used >= perSource) continue;
    counts.set(item.source, used + 1);
    taken.push(item);
  }

  taken.sort((a, b) => (Date.parse(b.time || 0) || 0) - (Date.parse(a.time || 0) || 0));
  return taken.slice(0, limit);
}

// One story should not own the whole list either. On 2026-12-28 the us strikes
// on cuba produced 76 of 160 items: every outlet filed a dozen variations, and
// the other flashpoints fell off the page even though ukraine was still being
// bombed. A first pass caps each region; a second pass lets it reach a higher
// ceiling so a quiet day still fills the list.
export function spreadRegions(items, limit = 60, perRegion = 0.2, ceiling = 0.35) {
  if (!items?.length) return items;

  const softCap = Math.max(2, Math.ceil(limit * perRegion));
  const hardCap = Math.max(softCap + 1, Math.ceil(limit * ceiling));

  const taken = [];
  const held = [];
  const counts = new Map();
  // an item tagged with several regions counts against all of them, so a
  // "ukraine,caribbean" story cannot sneak past the cuba cap
  const room = (item) => (item.regions?.length ? item.regions : ["untagged"])
    .every((region) => (counts.get(region) || 0) < softCap);
  const add = (item) => {
    taken.push(item);
    for (const region of item.regions?.length ? item.regions : ["untagged"]) {
      counts.set(region, (counts.get(region) || 0) + 1);
    }
  };

  for (const item of items) {
    if (taken.length >= limit) break;
    if (room(item)) add(item);
    else held.push(item);
  }

  for (const item of held) {
    if (taken.length >= limit) break;
    const regions = item.regions?.length ? item.regions : ["untagged"];
    if (regions.some((region) => (counts.get(region) || 0) >= hardCap)) continue;
    add(item);
  }

  taken.sort((a, b) => (Date.parse(b.time || 0) || 0) - (Date.parse(a.time || 0) || 0));
  return taken.slice(0, limit);
}

// 1 quiet .. 5 critical. Weighted by how many flashpoints are hot and how
// recent the heat is.
//
// This used to be a raw sum divided by a constant, which meant the number was
// really a measure of how many feeds were wired up: adding eleven sources on
// 2026-12-28 doubled the list and pinned the meter at 5 regardless of the news.
// It now reads density (weighted severity per headline) and breadth (how many
// flashpoints have a genuinely bad story in them), so the level describes the
// week rather than the plumbing. A single severe story cannot shout on its own:
// the volume factor keeps one headline at 1.
export function threatLevel(items, now = Date.now()) {
  if (!items?.length) return { level: 1, label: "quiet", score: 0, density: 0 };

  let score = 0;
  let counted = 0;
  let peak = 1;
  const hot = new Set();

  for (const item of items) {
    const ageHours = item.time ? (now - Date.parse(item.time)) / 36e5 : 48;
    if (!Number.isFinite(ageHours) || ageHours > 72) continue;
    const decay = Math.max(0.15, 1 - ageHours / 72);
    // the worst story in the list counts fully; extra regions on the same
    // story add a little, but a story is not five crises
    const reach = 1 + 0.35 * Math.max(0, (item.regions?.length || 1) - 1);
    const severity = item.severity || 1;
    score += severity * decay * reach;
    counted += 1;
    peak = Math.max(peak, severity);
    if (severity >= 3) for (const region of item.regions || []) hot.add(region);
  }

  if (!counted) return { level: 1, label: "quiet", score: 0, density: 0 };

  const density = score / counted;
  // one loud headline is not a crisis; a dozen of them is a week
  const volume = Math.min(1, counted / 12);
  const breadth = Math.min(hot.size, 4);

  const raw =
    volume * ((density - 1) * 0.8 + (peak - 1) * 0.5 + breadth * 0.35);

  const level = Math.max(1, Math.min(5, Math.round(raw)));
  const labels = { 1: "quiet", 2: "watchful", 3: "elevated", 4: "serious", 5: "critical" };
  return {
    level,
    label: labels[level],
    score: Math.round(score * 10) / 10,
    density: Math.round(density * 100) / 100,
  };
}

export function countByRegion(items) {
  const counts = Object.fromEntries(FLASHPOINTS.map((point) => [point.id, 0]));
  for (const item of items || []) {
    for (const region of item.regions || []) {
      if (region in counts) counts[region] += 1;
    }
  }
  return counts;
}

// --- the stance quiz -------------------------------------------------------
// Six statements. Agreeing with all of them makes you a certain kind of
// person, and the map recolours itself to match.

export const QUESTIONS = [
  {
    id: "arms",
    text: "ukraine should get whatever weapons it needs, including the ones that reach russia.",
    west: 2,
    axis: -2,
    swing: 0,
  },
  {
    id: "nato",
    text: "nato should keep expanding, and countries next to russia are right to want in.",
    west: 2,
    axis: -2,
    swing: 0,
  },
  {
    id: "escalation",
    text: "the risk of escalation is exaggerated; deterrence only works if it is real.",
    west: 1,
    axis: -1,
    swing: 0,
  },
  {
    id: "chips",
    text: "chip export controls are worth the cost to western industry.",
    west: 1,
    axis: -1,
    swing: 0,
  },
  {
    id: "south",
    text: "the global south is right that western sanctions are selective and hypocritical.",
    west: -1,
    axis: 0,
    swing: 2,
  },
  {
    id: "double",
    text: "the west is as responsible for this cold war as moscow and beijing are.",
    west: -2,
    axis: 2,
    swing: 1,
  },
];

export const STANCES = [
  {
    id: "atlanticist",
    name: "atlanticist",
    line: "you read the news with a nato flag on the wall",
    blurb:
      "you think the alliance is the reason this stayed cold, and you would rather spend money on shells than on the argument about spending money on shells.",
  },
  {
    id: "hawk",
    name: "hawk",
    line: "you think the west is already losing on purpose",
    blurb:
      "you have a view about escalation dominance and you are tired of hearing about red lines. the map is, in your opinion, too generous to everyone.",
  },
  {
    id: "realist",
    name: "realist",
    line: "everyone here is a great power doing great power things",
    blurb:
      "you do not have a side so much as a spreadsheet. you think the moral language is decoration and the interests are the actual text.",
  },
  {
    id: "non-aligned",
    name: "non-aligned",
    line: "you would like both camps to stop using your continent as a venue",
    blurb:
      "you think the cold war is being fought over the global south, not with it. you are suspicious of everyone's development loans.",
  },
  {
    id: "sceptic",
    name: "sceptic of the west",
    line: "you think the other side has a point about being encircled",
    blurb:
      "you are not on moscow's side exactly, but you find the expansion argument more persuasive than the values argument.",
  },
];

/** answers: { [questionId]: -2..2 } where 2 = strongly agree */
export function scoreStance(answers = {}) {
  const totals = { west: 0, axis: 0, swing: 0 };

  for (const question of QUESTIONS) {
    const answer = Number(answers[question.id] ?? 0);
    if (!Number.isFinite(answer)) continue;
    totals.west += question.west * answer;
    totals.axis += question.axis * answer;
    totals.swing += question.swing * answer;
  }

  const answered = Object.keys(answers).length;
  let id = "realist";
  if (answered === 0) id = "realist";
  else if (totals.west >= 5) id = "hawk";
  else if (totals.swing >= 4 && totals.swing > totals.west) id = "non-aligned";
  else if (totals.axis >= 4) id = "sceptic";
  else if (totals.west > 0) id = "atlanticist";
  else id = "realist";

  return {
    id,
    stance: STANCES.find((item) => item.id === id) || STANCES[2],
    totals,
    answered,
  };
}

// The narrator is pro-west by default, gets shoutier when the reader is, and
// gets flatter when the reader is not. Never fully neutral, per the brief.
export function narratorFor(stanceId) {
  switch (stanceId) {
    case "hawk":
      return {
        mood: "unimpressed",
        open: "you have already decided. the map is here so you can point at it.",
        note: "labels are harsher than usual, because you asked for that.",
      };
    case "atlanticist":
      return {
        mood: "concerned",
        open: "the map is on your side. the commentary is too, mostly.",
        note: "this is the default voice: pro-kyiv, pro-nato, and rude about the other side.",
      };
    case "realist":
      return {
        mood: "flat",
        open: "no flags on the wall. just interests, ports, and who owes whom.",
        note: "the commentary stays factual and the adjectives go missing.",
      };
    case "non-aligned":
      return {
        mood: "irritated",
        open: "both camps are guests here. neither was invited.",
        note: "the map highlights the countries both sides fly out to.",
      };
    case "sceptic":
      return {
        mood: "contrarian",
        open: "you asked for the other argument. it is in the notes.",
        note: "the dossier text gains the case you would make, not because it is right.",
      };
    default:
      return { mood: "concerned", open: "", note: "" };
  }
}
