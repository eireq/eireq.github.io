import { CAVE_MODES } from "./logic.js";

const KEY = "eireCaveAchievements";
const MODE_IDS = new Set(CAVE_MODES.map((mode) => mode.id));

export const CAVE_ACHIEVEMENTS = [
  { id: "flew", name: "flew", text: "you hit the rock.", earn: (_save, run) => !run.ranked },
  { id: "thousand", name: "1,000", text: "one run reaches 1,000.", earn: (_save, run) => run.score >= 1000 },
  { id: "five", name: "5,000", text: "one run reaches 5,000.", earn: (_save, run) => run.score >= 5000 },
  { id: "ten", name: "10,000", text: "one run reaches 10,000.", earn: (_save, run) => run.score >= 10000 },
  {
    id: "squeezed",
    name: "squeezed",
    text: "the cave closes as far as it can.",
    earn: (_save, run) => run.gap <= 118,
  },
  {
    id: "tourist",
    name: "tourist",
    text: "finish a run in every cave.",
    earn: (save) => MODE_IDS.size > 0 && [...MODE_IDS].every((mode) => save.modes.includes(mode)),
  },
  {
    id: "upside",
    name: "upside down",
    text: "1,000 in flip.",
    earn: (_save, run) => run.mode === "flip" && run.score >= 1000,
  },
  {
    id: "thread",
    name: "thread",
    text: "1,000 in the tight cave.",
    earn: (_save, run) => run.mode === "narrow" && run.score >= 1000,
  },
  {
    id: "drifter",
    name: "drifter",
    text: "1,500 while flying slower.",
    earn: (_save, run) => run.mode === "glide" && run.score >= 1500,
  },
  {
    id: "wander",
    name: "wander",
    text: "1,000 in a random cave.",
    earn: (_save, run) => run.mode === "random" && run.score >= 1000,
  },
  {
    id: "patient",
    name: "patient",
    text: "5,000 while the gap waits.",
    earn: (_save, run) => run.mode === "slow" && run.score >= 5000,
  },
  {
    id: "committed",
    name: "committed",
    text: "thrust the whole way into the ceiling.",
    earn: (_save, run) => run.thrusted && !run.coasted && run.edge === "ceiling" && run.score >= 300,
  },
  {
    id: "feather",
    name: "feather",
    text: "fall the whole way into the floor.",
    earn: (_save, run) => run.coasted && !run.thrusted && run.edge === "floor" && run.score >= 300,
  },
  {
    id: "nervous",
    name: "nervous",
    text: "change your mind 20 times and still reach 1,000.",
    earn: (_save, run) => run.flips >= 20 && run.score >= 1000,
  },
  {
    id: "scrape",
    name: "scrape",
    text: "pass within a few pixels of the rock and reach 1,500.",
    earn: (_save, run) => Number.isFinite(run.clearance) && run.clearance <= 8 && run.score >= 1500,
  },
  {
    id: "regular",
    name: "regular",
    text: "20,000 meters, added up.",
    earn: (save) => save.total >= 20000,
  },
  {
    id: "top50",
    name: "top 50",
    text: "a run on a global top 50.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 50,
  },
  {
    id: "top10",
    name: "top 10",
    text: "a run in a global top 10.",
    earn: (_save, run) => run.ranked && run.rank >= 1 && run.rank <= 10,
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
