import { CAVE_MODES } from "./logic.js";

const KEY = "eireCaveAchievements";
const MODE_IDS = new Set(CAVE_MODES.map((mode) => mode.id));

export const CAVE_ACHIEVEMENTS = [
  { id: "flew", name: "flew", text: "you hit the rock.", earn: (_save, run) => !run.ranked },
  {
    id: "shallow",
    name: "shallow",
    text: "die before fifty meters.",
    earn: (_save, run) => !run.ranked && run.score > 0 && run.score < 50,
  },
  { id: "fivehundred", name: "500", text: "one run reaches 500.", earn: (_save, run) => run.score >= 500 },
  { id: "thousand", name: "1,000", text: "one run reaches 1,000.", earn: (_save, run) => run.score >= 1000 },
  { id: "twentyfive", name: "2,500", text: "one run reaches 2,500.", earn: (_save, run) => run.score >= 2500 },
  { id: "five", name: "5,000", text: "one run reaches 5,000.", earn: (_save, run) => run.score >= 5000 },
  { id: "deep", name: "7,500", text: "one run reaches 7,500.", earn: (_save, run) => run.score >= 7500 },
  { id: "ten", name: "10,000", text: "one run reaches 10,000.", earn: (_save, run) => run.score >= 10000 },
  { id: "fifteen", name: "15,000", text: "one run reaches 15,000.", earn: (_save, run) => run.score >= 15000 },
  { id: "twenty", name: "20,000", text: "one run reaches 20,000.", earn: (_save, run) => run.score >= 20000 },
  {
    id: "squeezed",
    name: "squeezed",
    text: "the cave closes as far as it can.",
    earn: (_save, run) => run.gap <= 118,
  },
  {
    id: "closing",
    name: "closing",
    text: "reach 2,000 after the cave has started to pinch.",
    earn: (_save, run) => run.gap <= 200 && run.score >= 2000,
  },
  {
    id: "lean",
    name: "lean",
    text: "reach 3,000 with the walls almost locked.",
    earn: (_save, run) => run.gap <= 140 && run.score >= 3000,
  },
  {
    id: "tryout",
    name: "tryout",
    text: "finish a run in two different caves.",
    earn: (save) => save.modes.length >= 2,
  },
  {
    id: "sampler",
    name: "sampler",
    text: "finish a run in three different caves.",
    earn: (save) => save.modes.length >= 3,
  },
  {
    id: "tourist",
    name: "tourist",
    text: "finish a run in every cave.",
    earn: (save) => MODE_IDS.size > 0 && [...MODE_IDS].every((mode) => save.modes.includes(mode)),
  },
  {
    id: "classic",
    name: "classic",
    text: "5,000 in the usual cave.",
    earn: (_save, run) => run.mode === "normal" && run.score >= 5000,
  },
  {
    id: "unhurried",
    name: "unhurried",
    text: "1,000 while the gap waits.",
    earn: (_save, run) => run.mode === "slow" && run.score >= 1000,
  },
  {
    id: "patient",
    name: "patient",
    text: "5,000 while the gap waits.",
    earn: (_save, run) => run.mode === "slow" && run.score >= 5000,
  },
  {
    id: "stoic",
    name: "stoic",
    text: "10,000 while the gap waits.",
    earn: (_save, run) => run.mode === "slow" && run.score >= 10000,
  },
  {
    id: "soft",
    name: "soft",
    text: "500 while flying slower.",
    earn: (_save, run) => run.mode === "glide" && run.score >= 500,
  },
  {
    id: "drifter",
    name: "drifter",
    text: "1,500 while flying slower.",
    earn: (_save, run) => run.mode === "glide" && run.score >= 1500,
  },
  {
    id: "float",
    name: "float",
    text: "5,000 while flying slower.",
    earn: (_save, run) => run.mode === "glide" && run.score >= 5000,
  },
  {
    id: "upside",
    name: "upside down",
    text: "1,000 in flip.",
    earn: (_save, run) => run.mode === "flip" && run.score >= 1000,
  },
  {
    id: "inverted",
    name: "inverted",
    text: "5,000 in flip.",
    earn: (_save, run) => run.mode === "flip" && run.score >= 5000,
  },
  {
    id: "thread",
    name: "thread",
    text: "1,000 in the tight cave.",
    earn: (_save, run) => run.mode === "narrow" && run.score >= 1000,
  },
  {
    id: "needle",
    name: "needle",
    text: "5,000 in the tight cave.",
    earn: (_save, run) => run.mode === "narrow" && run.score >= 5000,
  },
  {
    id: "wander",
    name: "wander",
    text: "1,000 in a random cave.",
    earn: (_save, run) => run.mode === "random" && run.score >= 1000,
  },
  {
    id: "mapless",
    name: "mapless",
    text: "5,000 in a random cave.",
    earn: (_save, run) => run.mode === "random" && run.score >= 5000,
  },
  {
    id: "committed",
    name: "committed",
    text: "thrust the whole way into the ceiling.",
    earn: (_save, run) => run.thrusted && !run.coasted && run.edge === "ceiling" && run.score >= 300,
  },
  {
    id: "rising",
    name: "rising",
    text: "thrust the whole way into the floor.",
    earn: (_save, run) => run.thrusted && !run.coasted && run.edge === "floor" && run.score >= 300,
  },
  {
    id: "feather",
    name: "feather",
    text: "fall the whole way into the floor.",
    earn: (_save, run) => run.coasted && !run.thrusted && run.edge === "floor" && run.score >= 300,
  },
  {
    id: "drop",
    name: "drop",
    text: "fall the whole way into the ceiling.",
    earn: (_save, run) => run.coasted && !run.thrusted && run.edge === "ceiling" && run.score >= 300,
  },
  {
    id: "steady",
    name: "steady",
    text: "reach 1,000 without changing your mind.",
    earn: (_save, run) => run.flips === 0 && run.score >= 1000,
  },
  {
    id: "busy",
    name: "busy",
    text: "change your mind 10 times and still reach 5,000.",
    earn: (_save, run) => run.flips >= 10 && run.score >= 5000,
  },
  {
    id: "nervous",
    name: "nervous",
    text: "change your mind 20 times and still reach 1,000.",
    earn: (_save, run) => run.flips >= 20 && run.score >= 1000,
  },
  {
    id: "jittery",
    name: "jittery",
    text: "change your mind 40 times and still reach 1,000.",
    earn: (_save, run) => run.flips >= 40 && run.score >= 1000,
  },
  {
    id: "roomy",
    name: "roomy",
    text: "stay well clear of the rock and reach 2,000.",
    earn: (_save, run) => Number.isFinite(run.clearance) && run.clearance >= 24 && run.score >= 2000,
  },
  {
    id: "scrape",
    name: "scrape",
    text: "pass within a few pixels of the rock and reach 1,500.",
    earn: (_save, run) => Number.isFinite(run.clearance) && run.clearance <= 8 && run.score >= 1500,
  },
  {
    id: "whisker",
    name: "whisker",
    text: "pass within a few pixels of the rock and reach 2,000.",
    earn: (_save, run) => Number.isFinite(run.clearance) && run.clearance <= 3 && run.score >= 2000,
  },
  {
    id: "again",
    name: "again",
    text: "ten runs on this device.",
    earn: (save) => save.runs >= 10,
  },
  {
    id: "habit",
    name: "habit",
    text: "twenty-five runs on this device.",
    earn: (save) => save.runs >= 25,
  },
  {
    id: "fixture",
    name: "fixture",
    text: "fifty runs on this device.",
    earn: (save) => save.runs >= 50,
  },
  {
    id: "century",
    name: "century",
    text: "one hundred runs on this device.",
    earn: (save) => save.runs >= 100,
  },
  {
    id: "regular",
    name: "regular",
    text: "20,000 meters, added up.",
    earn: (save) => save.total >= 20000,
  },
  {
    id: "frequent",
    name: "frequent",
    text: "50,000 meters, added up.",
    earn: (save) => save.total >= 50000,
  },
  {
    id: "local",
    name: "local",
    text: "100,000 meters, added up.",
    earn: (save) => save.total >= 100000,
  },
  {
    id: "resident",
    name: "resident",
    text: "250,000 meters, added up.",
    earn: (save) => save.total >= 250000,
  },
  {
    id: "top50",
    name: "top 50",
    text: "a run on a global top 50.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 50,
  },
  {
    id: "top25",
    name: "top 25",
    text: "a run in a global top 25.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 25,
  },
  {
    id: "top10",
    name: "top 10",
    text: "a run in a global top 10.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 10,
  },
  {
    id: "top5",
    name: "top 5",
    text: "a run in a global top 5.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 5,
  },
  {
    id: "top3",
    name: "top 3",
    text: "a run in a global top 3.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 3,
  },
  {
    id: "first",
    name: "first",
    text: "the top score on a global board.",
    earn: (_save, run) => run.ranked && run.rank === 1,
  },
];

export function emptyCaveAchievements() {
  return { ids: [], total: 0, runs: 0, modes: [] };
}

function knownIds(ids) {
  const allowed = new Set(CAVE_ACHIEVEMENTS.map((item) => item.id));
  return [...new Set((ids || []).filter((id) => allowed.has(id)))];
}

export function rankOnBoard(rows, score) {
  const value = Math.max(0, Math.floor(Number(score) || 0));
  if (value <= 0) return null;
  const scores = (Array.isArray(rows) ? rows : []).map((row) => Math.max(0, Math.floor(Number(row?.score) || 0)));
  const lowest = scores.length ? Math.min(...scores) : 0;
  if (scores.length >= 50 && value < lowest) return null;
  return scores.filter((item) => item > value).length + 1;
}

export function grantCaveAchievements(save, run, options = {}) {
  const record = options.record !== false && !run?.ranked;
  const score = Math.max(0, Math.floor(Number(run?.score) || 0));
  const mode = MODE_IDS.has(run?.mode) ? run.mode : "";
  const next = {
    ids: knownIds(save?.ids),
    total: Math.max(0, Math.floor(Number(save?.total) || 0)) + (record ? score : 0),
    runs: Math.max(0, Math.floor(Number(save?.runs) || 0)) + (record ? 1 : 0),
    modes: [
      ...new Set(
        [...(save?.modes || []).filter((item) => MODE_IDS.has(item)), record ? mode : ""].filter(Boolean),
      ),
    ],
  };
  const have = new Set(next.ids);
  const fresh = [];
  for (const item of CAVE_ACHIEVEMENTS) {
    if (have.has(item.id)) continue;
    if (!item.earn(next, { ...run, score, mode })) continue;
    next.ids.push(item.id);
    fresh.push({ id: item.id, name: item.name, text: item.text });
  }
  return { save: next, fresh };
}

export function loadCaveAchievements() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || typeof raw !== "object") return emptyCaveAchievements();
    return {
      ids: knownIds(raw.ids),
      total: Math.max(0, Math.floor(Number(raw.total) || 0)),
      runs: Math.max(0, Math.floor(Number(raw.runs) || 0)),
      modes: [...new Set((raw.modes || []).filter((mode) => MODE_IDS.has(mode)))],
    };
  } catch {
    return emptyCaveAchievements();
  }
}

export function saveCaveAchievements(save) {
  localStorage.setItem(KEY, JSON.stringify(save));
}
