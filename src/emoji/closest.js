// The daily and practice bookkeeping for closest.
//
// A round is one secret emoji. You guess emoji, and each guess is scored by how
// near it sits to the secret (see emojiSim.js). Guesses are stored by name so a
// rebuilt emojiData.js does not scramble old saves.

import { seededIndex, utcDateKey } from "../flags/flags.js";
import { findByName, heatOf, loadEmoji, rankFrom } from "./emojiSim.js";

const KEY = "eireEmojiClosest";

export const HEAT_SQUARES = ["🎯", "⬛", "🟥", "🟧", "🟨", "🟩"];

export function secrets({ familiarOnly = false } = {}) {
  const items = loadEmoji().items;
  return items.filter((item) => (familiarOnly ? item.familiar : item.playable));
}

function dayNumber(dateKey) {
  const ms = Date.parse(`${dateKey}T00:00:00Z`);
  return Number.isNaN(ms) ? 0 : Math.floor(ms / 86400000);
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

/**
 * One secret per utc day, walking the pool as a cycle instead of hashing.
 *
 * Hashing the date into an index repeats: with 479 familiar emoji and 90 days
 * of dailies, the birthday rule expects about eight repeats, and a repeated
 * answer within three months is obvious to a player. Stepping by a fixed amount
 * that shares no factor with the pool size visits every emoji before any of them
 * comes back, which is a year and a bit for the current pool.
 */
export function dailySecret(dateKey = utcDateKey()) {
  const pool = secrets({ familiarOnly: true });
  if (!pool.length) return null;
  const size = pool.length;
  const offset = seededIndex(`closest-start:${size}`, size);
  let step = seededIndex(`closest-step:${size}`, size - 1) + 1;
  while (gcd(step, size) !== 1) step = (step % size) + 1;
  const position = (((offset + dayNumber(dateKey) * step) % size) + size) % size;
  return pool[position];
}

export function randomSecret(random = Math.random, avoid = "") {
  const pool = secrets({ familiarOnly: true });
  if (!pool.length) return null;
  const roll = Number(random());
  const base = Number.isFinite(roll) ? Math.floor(Math.min(0.999999, Math.abs(roll)) * pool.length) : 0;
  // step forward until it differs, so practice never spoils today's daily
  let position = ((base % pool.length) + pool.length) % pool.length;
  let secret = pool[position];
  while (secret.name === avoid) {
    position = (position + 1) % pool.length;
    secret = pool[position];
  }
  return secret;
}

function freshProgress(dateKey) {
  return {
    dateKey,
    daily: { guesses: [], solved: false, solvedIn: null },
    streak: 0,
    lastWin: null,
    played: 0,
    solved: 0,
  };
}

function namesToItems(names) {
  return (Array.isArray(names) ? names : []).map((name) => findByName(name)).filter(Boolean);
}

export function normalizeClosest(data, dateKey = utcDateKey()) {
  const base = freshProgress(dateKey);
  if (!data || typeof data !== "object") return base;
  const sameDay = data.dateKey === dateKey;
  const daily = sameDay ? data.daily || {} : {};
  return {
    dateKey,
    daily: {
      guesses: namesToItems(daily.guesses),
      solved: Boolean(daily.solved) && sameDay,
      solvedIn: sameDay && Number.isFinite(daily.solvedIn) ? daily.solvedIn : null,
    },
    streak: Math.max(0, Math.floor(Number(data.streak) || 0)),
    lastWin: typeof data.lastWin === "string" ? data.lastWin : null,
    played: Math.max(0, Math.floor(Number(data.played) || 0)),
    solved: Math.max(0, Math.floor(Number(data.solved) || 0)),
  };
}

function defaultStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadClosest(dateKey = utcDateKey(), storage = defaultStorage()) {
  if (!storage) return freshProgress(dateKey);
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return freshProgress(dateKey);
    return normalizeClosest(JSON.parse(raw), dateKey);
  } catch {
    return freshProgress(dateKey);
  }
}

export function saveClosest(progress, storage = defaultStorage()) {
  if (!storage) return progress;
  const stored = {
    ...progress,
    daily: {
      ...progress.daily,
      guesses: progress.daily.guesses.map((item) => item.name),
    },
  };
  storage.setItem(KEY, JSON.stringify(stored));
  return progress;
}

function shiftDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** One guess against the daily secret. Repeat guesses are ignored. */
export function recordDailyGuess(progress, dateKey, secret, item, storage = defaultStorage()) {
  const current = progress.dateKey === dateKey ? progress : normalizeClosest(progress, dateKey);
  if (current.daily.solved) return current;
  if (current.daily.guesses.some((guess) => guess.index === item.index)) return current;

  const guesses = [...current.daily.guesses, item];
  const solved = item.index === secret.index;
  const solvedIn = solved ? guesses.length : null;

  let { streak, lastWin } = current;
  if (solved && lastWin !== dateKey) {
    const yesterday = shiftDateKey(dateKey, -1);
    streak = lastWin === yesterday || lastWin === dateKey ? streak + 1 : 1;
    // playing again on a day you already won keeps the streak where it was
    lastWin = dateKey;
  }

  return saveClosest(
    {
      ...current,
      dateKey,
      daily: { guesses, solved, solvedIn },
      streak,
      lastWin,
      played: current.played + (solved ? 1 : 0),
      solved: current.solved + (solved ? 1 : 0),
    },
    storage,
  );
}

/** Practice keeps no streak, just a running count. */
export function recordPractice(progress, secret, item) {
  if (progress.daily.guesses.some((guess) => guess.index === item.index)) return progress;
  const guesses = [...progress.daily.guesses, item];
  const solved = item.index === secret.index;
  return {
    ...progress,
    daily: { guesses, solved, solvedIn: solved ? guesses.length : null },
    played: progress.played + (solved ? 1 : 0),
    solved: progress.solved + (solved ? 1 : 0),
  };
}

/**
 * Everything the screen needs for one secret: a row per guess with its heat,
 * rank and score, plus the nearest guess so far.
 */
export function buildBoard(secret, guesses) {
  const ranking = rankFrom(secret.index);
  const rows = guesses.map((item) => {
    const rank = ranking.rankOf(item.index);
    const score = ranking.scoreOf(item.index);
    const solved = item.index === secret.index;
    return {
      ...item,
      rank,
      score,
      heat: heatOf(rank, solved),
      solved,
    };
  });
  const best = rows.reduce((top, row) => (!top || row.rank < top.rank ? row : top), null);
  return { ranking, rows, best, total: ranking.total };
}

export function shareClosestText({ dateKey, rows, solved }) {
  const squares = rows.map((row) => HEAT_SQUARES[row.heat] || "⬛").join("");
  const lines = [`eire closest ${dateKey}`];
  lines.push(solved ? `found in ${rows.length}` : `${rows.length} guesses, still looking`);
  if (squares) lines.push(squares);
  lines.push("https://eireq.github.io/games/closest");
  return lines.join("\n");
}
