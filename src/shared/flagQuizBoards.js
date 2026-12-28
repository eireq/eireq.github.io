// The flag quiz has two boards per mode: a relaxed one and a timed one.
// These are the pure bits the supabase client needs, kept apart so they can be
// tested without a network or a browser.

import { QUIZ_MODE_VALUES } from "../flags/flags.js";

export function quizMode(mode) {
  return QUIZ_MODE_VALUES.includes(mode) ? mode : "countries";
}

export function cleanName(name, max) {
  return (name || "a guy").trim().slice(0, max) || "a guy";
}

export function flagQuizRow(score, total) {
  const safeTotal = Math.max(1, Math.floor(Number(total) || 0));
  const safeScore = Math.max(0, Math.min(safeTotal, Math.floor(Number(score?.score) || 0)));
  return {
    name: cleanName(score?.name, 30),
    score: safeScore,
    total: safeTotal,
    percentage: Math.round((safeScore / safeTotal) * 100),
    mode: quizMode(score?.mode),
    timed: score?.timed === true,
  };
}

// Older databases have no timed column. Dropping the key keeps the run on the
// untimed board instead of losing it.
export function withoutTimedColumn(row) {
  const { timed, ...rest } = row;
  return rest;
}

export function isMissingTimedColumn(error) {
  return /timed|column|schema/i.test(String(error?.message || error || ""));
}

// The rows a client-side fallback keeps for one board.
export function rowsForBoard(rows, timed) {
  const list = Array.isArray(rows) ? rows : [];
  return timed ? list.filter((row) => row.timed === true) : list.filter((row) => !row.timed);
}
