// The daily hexle number, plus the little bit of progress this browser keeps.

import { seededIndex, utcDateKey } from "../flags/flags.js";
import { LENGTH, SYMBOLS } from "./logic.js";

export const STORAGE_KEY = "eireHexle";

export function shiftDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Every four-digit hex number, as one shared pick for the utc day. */
export function dailySecret(dateKey = utcDateKey()) {
  const value = seededIndex(`hexle:${dateKey}`, SYMBOLS.length ** LENGTH);
  return value.toString(16).padStart(LENGTH, "0");
}

/** A practice number that is not this day's number. */
export function randomSecret(random = Math.random, avoid = "") {
  const roll = Number(random());
  const span = SYMBOLS.length ** LENGTH;
  const scaled = Number.isFinite(roll) ? Math.floor(Math.min(0.999999, Math.abs(roll)) * span) : 0;
  // step forward until it differs, so a degenerate random source still works
  let value = ((scaled % span) + span) % span;
  let secret = value.toString(16).padStart(LENGTH, "0");
  while (secret === avoid) {
    value = (value + 1) % span;
    secret = value.toString(16).padStart(LENGTH, "0");
  }
  return secret;
}

export function emptyDaily(dateKey = utcDateKey()) {
  return { dateKey, done: false, won: false, guesses: [], streak: 0, lastWin: null };
}

export function normalizeDaily(data, dateKey = utcDateKey()) {
  const streak = Math.max(0, Math.floor(Number(data?.streak) || 0));
  const lastWin = typeof data?.lastWin === "string" ? data.lastWin : null;
  if (data?.dateKey !== dateKey) {
    return { ...emptyDaily(dateKey), streak, lastWin };
  }
  const guesses = Array.isArray(data.guesses)
    ? data.guesses.filter((guess) => typeof guess === "string").slice(0, 40)
    : [];
  return {
    dateKey,
    done: Boolean(data.done),
    won: Boolean(data.won) && Boolean(data.done),
    guesses,
    streak,
    lastWin,
  };
}

function storage(fallback = null) {
  if (fallback) return fallback;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDaily(dateKey = utcDateKey(), store = storage()) {
  if (!store) return emptyDaily(dateKey);
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return emptyDaily(dateKey);
    return normalizeDaily(JSON.parse(raw), dateKey);
  } catch {
    return emptyDaily(dateKey);
  }
}

export function saveDaily(progress, store = storage()) {
  if (!store) return progress;
  store.setItem(STORAGE_KEY, JSON.stringify(progress));
  return progress;
}

/**
 * Keep the guesses so far for an unfinished daily, so quitting or reloading
 * does not throw the day away. The day stays open.
 */
export function saveGuesses({ dateKey, guesses, store = storage() }) {
  const current = loadDaily(dateKey, store);
  if (current.done) return current;
  const clean = (guesses || []).filter((guess) => typeof guess === "string");
  return saveDaily(
    {
      dateKey,
      done: false,
      won: false,
      guesses: clean,
      streak: current.streak,
      lastWin: current.lastWin,
    },
    store,
  );
}

/**
 * Write the finished daily. One attempt per utc day: a loss locks the day and
 * clears the streak, a win extends it only if yesterday was won too.
 */
export function recordDaily({ dateKey, guesses, won, store = storage() }) {
  const current = loadDaily(dateKey, store);
  if (current.done) return current;

  const clean = (guesses || []).filter((guess) => typeof guess === "string");
  let streak = current.streak;
  let lastWin = current.lastWin;

  if (won) {
    streak = lastWin === shiftDateKey(dateKey, -1) ? streak + 1 : 1;
    lastWin = dateKey;
  } else {
    streak = 0;
    lastWin = null;
  }

  return saveDaily(
    { dateKey, done: true, won: Boolean(won), guesses: clean, streak, lastWin },
    store,
  );
}

/** A streak only shows while today or yesterday was won. */
export function visibleStreak(progress, today = utcDateKey()) {
  if (!progress?.lastWin) return 0;
  if (progress.lastWin === today || progress.lastWin === shiftDateKey(today, -1)) {
    return Math.max(0, Math.floor(Number(progress.streak) || 0));
  }
  return 0;
}
