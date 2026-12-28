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
  ukraine: ["ukraine", "ukrainian", "kyiv", "kiev", "zelensk", "putin", "kremlin", "donbas", "kharkiv", "odesa", "crimea", "kursk", "pokrovsk", "zaporizhzhia"],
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
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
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

    const time = Date.parse(date);
    items.push({
      title: cleanTitle,
      summary: stripTags(description).slice(0, 240),
      link: String(link).trim(),
      source,
      time: Number.isNaN(time) ? null : new Date(time).toISOString(),
    });
    if (items.length >= limit) break;
  }

  return items;
}

function pickTag(block, tag) {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = block.match(re);
  return match ? match[1] : "";
}

// Word-boundary test at both ends, so "pla" never matches inside "Play" or
// "players", and "war" never matches "software". A trailing "s" is allowed, so
// "front line" still catches "front lines".
function hits(haystack, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}s?([^a-z0-9]|$)`, "i").test(haystack);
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

// Merge, dedupe, tag, and sort. `now` only matters for the seed items.
export function buildFeed({ snapshot = [], live = [], now = Date.now(), limit = 60 } = {}) {
  const seen = new Set();
  const out = [];

  for (const raw of [...live, ...snapshot]) {
    if (!raw?.title) continue;
    const key = raw.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);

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

  out.sort((a, b) => (Date.parse(b.time || 0) || 0) - (Date.parse(a.time || 0) || 0));
  return spreadSources(out, limit);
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

// 1 quiet .. 5 critical. Weighted by how many flashpoints are hot and how
// recent the heat is. The divisor is deliberately generous: a normal news day
// should read 2-3, and only a genuinely bad week should reach 5.
export function threatLevel(items, now = Date.now()) {
  if (!items?.length) return { level: 1, label: "quiet", score: 0 };

  let score = 0;
  for (const item of items) {
    const ageHours = item.time ? (now - Date.parse(item.time)) / 36e5 : 48;
    if (!Number.isFinite(ageHours) || ageHours > 72) continue;
    const decay = Math.max(0.15, 1 - ageHours / 72);
    // the worst story in the list counts fully; extra regions on the same
    // story add a little, but a story is not five crises
    const reach = 1 + 0.35 * Math.max(0, (item.regions?.length || 1) - 1);
    score += (item.severity || 1) * decay * reach;
  }

  const level = Math.max(1, Math.min(5, Math.round(score / 32)));
  const labels = { 1: "quiet", 2: "watchful", 3: "elevated", 4: "serious", 5: "critical" };
  return { level, label: labels[level], score: Math.round(score * 10) / 10 };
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
