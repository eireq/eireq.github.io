// Flags you already got right this week, so a run can skip them.
//
// One week of keys at a time: when the ISO week changes the old list is
// dropped rather than merged, because "this week" is the whole point.

import { utcWeekKey } from "../flags/flagOfTheWeek.js";

export const SEEN_KEY = "eireFlagQuizSeen";
const MAX_KEYS = 2500;

function storageOf(storage) {
  return storage || globalThis.localStorage || null;
}

export function flagKey(flag) {
  return String(flag?.svgUrl || flag?.name || "").trim();
}

function readRaw(storage) {
  const store = storageOf(storage);
  if (!store) return null;
  try {
    const parsed = JSON.parse(store.getItem(SEEN_KEY) || "null");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    if (typeof parsed.week !== "string" || !Array.isArray(parsed.keys)) return null;
    return parsed;
  } catch {
    return null;
  }
}

// The keys answered correctly in `weekKey`. A list from an older week is
// ignored, and the caller gets an empty set.
export function readSeenWeek(storage, weekKey = utcWeekKey()) {
  const parsed = readRaw(storage);
  if (!parsed || parsed.week !== weekKey) return new Set();
  return new Set(parsed.keys.filter((key) => typeof key === "string" && key));
}

export function writeSeenWeek(keys, storage, weekKey = utcWeekKey()) {
  const store = storageOf(storage);
  if (!store) return new Set();
  const unique = [...new Set([...keys].filter((key) => typeof key === "string" && key))].slice(
    -MAX_KEYS,
  );
  try {
    store.setItem(SEEN_KEY, JSON.stringify({ week: weekKey, keys: unique }));
  } catch {
    // a full quota should not stop the quiz
  }
  return new Set(unique);
}

// Adds keys to this week's list and returns the new set.
export function markSeen(keys, storage, weekKey = utcWeekKey()) {
  const list = Array.isArray(keys) ? keys : [keys];
  const current = readSeenWeek(storage, weekKey);
  for (const key of list) {
    if (typeof key === "string" && key) current.add(key);
  }
  return writeSeenWeek(current, storage, weekKey);
}

export function clearSeen(storage) {
  const store = storageOf(storage);
  if (!store) return;
  try {
    store.removeItem(SEEN_KEY);
  } catch {
    // nothing to do
  }
}
