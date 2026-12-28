// Data and small helpers behind /me. Kept out of the view so the parts that
// can be wrong (matching a written name to a corpus record, counting a corpus,
// reading a presence payload) are testable without a browser.

import { SUBDIVISION_CATEGORIES } from "../flags/flags.js";

// The four the about page has always named, in the order it names them.
export const FAVORITE_FLAGS = [
  "Ireland",
  "Slovakia",
  "Armenia",
  "Saint Pierre and Miquelon",
];

// Discord id from the contact page. Lanyard is a free public presence relay, so
// the about page can show a live avatar and activity with no key and no server.
export const DISCORD_ID = "1177928523005038613";
export const LANYARD_URL = `https://api.lanyard.rest/v1/users/${DISCORD_ID}`;

// The projects worth opening, in the order they are shown. Labels and blurbs
// reuse the keys the games and tools indexes already translate, so a new
// language does not need this page touched twice.
export const PROJECT_CARDS = [
  { path: "/eirchess", label: "games.eirchess", text: "games.eirchessText" },
  { path: "/games/hexo", label: "games.hexo", text: "games.hexoText" },
  { path: "/games/go", label: "games.go", text: "games.goText" },
  { path: "/games/hexchess", label: "games.hexchess", text: "games.hexchessText" },
  { path: "/games/otrio", label: "games.otrio", text: "games.otrioText" },
  { path: "/tools/pi", label: "tools.pi", text: "tools.piText" },
  { path: "/jworld", label: "home.featJworld", text: "home.featJworldText" },
  { path: "/pumpernickel", label: "tools.pumpernickel", text: "tools.pumpernickelText" },
];

// What the site is built on. Brand names, so they stay untranslated on purpose.
export const STACK = [
  "vue",
  "vite",
  "javascript",
  "no backend",
  "github pages",
  "supabase",
  "mqtt",
  "fl studio",
];

// Every string the page asks for that did not exist before. The locale test
// walks this list, so a key added to the view without its four translations
// fails the suite instead of showing an English fallback mid-page.
export const ABOUT_KEYS = [
  "tldr",
  "tldrOne",
  "tldrTwo",
  "tldrThree",
  "toc",
  "localTime",
  "avatarAlt",
  "presenceOffline",
  "presenceOnline",
  "projects",
  "projectsHint",
  "stack",
  "stackText",
  "statsTitle",
  "statTotal",
  "statCountries",
  "statHistorical",
  "statSubdivisions",
  "statPride",
  "statOrgs",
  "statGames",
  "statTools",
  "statLanguages",
  "flagOpen",
  "flagProportions",
  "flagAdopted",
  "factToday",
  "factReroll",
  "factCount",
];

// the corpus qualifies some records, e.g. "Saint Pierre and Miquelon (local)",
// so a plain name still has to find its flag
function plainName(value) {
  return String(value || "")
    .replace(/^flag of /i, "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function findFlagByName(flags, name) {
  const wanted = plainName(name);
  if (!wanted) return null;
  return flags.find((flag) => plainName(flag?.name) === wanted) || null;
}

export function pickFavoriteFlags(flags) {
  return FAVORITE_FLAGS.map((name) => ({
    name,
    flag: findFlagByName(flags, name),
  })).filter((entry) => entry.flag);
}

const STAT_CATEGORIES = {
  countries: "Country",
  territories: "Territory",
  historical: "Historical State",
  pride: "Pride flag",
  subdivisions: "subdivision",
  organizations: "organization",
};

function countCategory(flags, wanted) {
  return flags.filter((flag) => {
    const category = String(flag?.category || "");
    if (wanted === "subdivision") {
      // "Historical State" is its own bucket, so the exact set is used here
      // rather than a pattern that would swallow it
      return SUBDIVISION_CATEGORIES.has(category);
    }
    if (wanted === "organization") {
      return /organization|humanitarian|international|maritime|sports/i.test(category);
    }
    return category === wanted;
  }).length;
}

// the numbers the about page quotes, straight off the corpus so they cannot
// drift away from what the flag pages actually show
export function flagCorpusStats(flags) {
  const list = Array.isArray(flags) ? flags : [];
  const stats = { total: list.length };
  for (const [key, category] of Object.entries(STAT_CATEGORIES)) {
    stats[key] = countCategory(list, category);
  }
  return stats;
}

// how many entries each nav group holds, so "16 games" is never hand-typed
export function navCounts(nav = []) {
  const count = (path) => {
    const entry = nav.find((item) => item.to === path);
    return (entry?.items || []).length;
  };
  return { games: count("/games"), tools: count("/tools") };
}

function hashString(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// the same fact for a whole utc day, so two people looking at the page at the
// same time see the same one and a reload is not a slot machine
export function factIndexForDate(dateKey, length, offset = 0) {
  const size = Number(length) || 0;
  if (size <= 0) return -1;
  const base = hashString(String(dateKey || "")) + Math.abs(Number(offset) || 0);
  return base % size;
}

export function pickFact(facts, dateKey, offset = 0) {
  const list = Array.isArray(facts) ? facts : [];
  const index = factIndexForDate(dateKey, list.length, offset);
  return index < 0 ? "" : list[index];
}

const ACTIVITY_LABELS = {
  0: "playing",
  1: "streaming",
  2: "listening to",
  3: "watching",
  4: "custom",
  5: "competing in",
};

// Lanyard answers { success, data }, and anything at all can be missing, so
// every field is treated as optional. A failed or refused call returns
// { ok: false } and the page falls back to the drawn avatar.
export function normalizePresence(payload) {
  const data = payload?.data;
  if (!payload?.success || !data || typeof data !== "object") return { ok: false };

  const user = data.discord_user || {};
  const id = String(user.id || DISCORD_ID);
  const avatarHash = user.avatar ? String(user.avatar) : "";
  const animated = avatarHash.startsWith("a_");
  const avatarUrl = avatarHash
    ? `https://cdn.discordapp.com/avatars/${id}/${avatarHash}.${
        animated ? "gif" : "png"
      }?size=160`
    : "";

  const activity = Array.isArray(data.activities) ? data.activities[0] : null;
  const activityName = String(activity?.name || "").trim();

  return {
    ok: true,
    name: String(user.global_name || user.username || "").trim(),
    avatarUrl,
    status: String(data.discord_status || "offline"),
    activity: activityName
      ? {
          name: activityName,
          kind: ACTIVITY_LABELS[activity?.type] || "",
          detail: String(activity?.state || activity?.details || "").trim(),
        }
      : null,
  };
}

export function localTimeLabel(date = new Date(), timeZone) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return "";
  }
}
