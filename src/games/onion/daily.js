import { utcDateKey } from "../../data/flags.js";
import { titleFor } from "./ranks.js";

const KEY = "eireDailyOnion";

export function shiftDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function emptyOnionDaily(dateKey = utcDateKey()) {
  return {
    dateKey,
    done: false,
    clean: false,
    streak: 0,
    lastWin: null,
    wpm: null,
    onions: null,
    mistakes: null,
    board: null,
    title: null,
  };
}

export function normalizeOnionDaily(data, dateKey = utcDateKey()) {
  const sameDay = data?.dateKey === dateKey;
  const streak = Math.max(0, Number(data?.streak) || 0);
  const lastWin = typeof data?.lastWin === "string" ? data.lastWin : null;
  if (!sameDay) {
    return {
      ...emptyOnionDaily(dateKey),
      streak,
      lastWin,
    };
  }

  const done = Boolean(data.done);
  const clean = Boolean(data.clean) && done;
  const wpm = done && Number.isFinite(Number(data.wpm)) ? Math.max(0, Math.floor(Number(data.wpm))) : null;
  const onions =
    done && Number.isFinite(Number(data.onions)) ? Math.max(0, Math.floor(Number(data.onions))) : null;
  const mistakes =
    done && Number.isFinite(Number(data.mistakes))
      ? Math.max(0, Math.floor(Number(data.mistakes)))
      : null;
  const board = done && (data.board === "mistake" || data.board === "onion") ? data.board : null;
  const title =
    done && typeof data.title === "string" && data.title
      ? data.title
      : wpm != null
        ? titleFor(wpm).name
        : null;

  return {
    dateKey,
    done,
    clean,
    streak,
    lastWin,
    wpm,
    onions,
    mistakes,
    board,
    title,
  };
}

export function saveOnionDaily(progress) {
  window.localStorage.setItem(KEY, JSON.stringify(progress));
  return progress;
}

export function loadOnionDaily(dateKey = utcDateKey()) {
  let saved = null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {
    saved = null;
  }
  return normalizeOnionDaily(saved, dateKey);
}

export function visibleStreak(progress, today = utcDateKey()) {
  if (!progress?.lastWin) return 0;
  if (progress.lastWin === today || progress.lastWin === shiftDateKey(today, -1)) {
    return Math.max(0, Number(progress.streak) || 0);
  }
  return 0;
}

export function recordOnionDaily({ dateKey, summary }) {
  const current = loadOnionDaily(dateKey);
  if (current.done) return current;
  if (!summary || summary.blocked) return current;

  const clean = Number(summary.mistakes) === 0 && summary.board === "onion";
  let streak = Math.max(0, Number(current.streak) || 0);
  let lastWin = current.lastWin || null;

  if (clean) {
    streak = lastWin === shiftDateKey(dateKey, -1) ? streak + 1 : 1;
    lastWin = dateKey;
  } else {
    streak = 0;
    lastWin = null;
  }

  const wpm = Math.max(0, Math.floor(Number(summary.wpm) || 0));
  const next = {
    dateKey,
    done: true,
    clean,
    streak,
    lastWin,
    wpm,
    onions: Math.max(0, Math.floor(Number(summary.onions) || 0)),
    mistakes: Math.max(0, Math.floor(Number(summary.mistakes) || 0)),
    board: clean ? "onion" : "mistake",
    title: titleFor(wpm).name,
  };

  return saveOnionDaily(next);
}

export function onionDailyShareText({
  dateKey,
  clean,
  wpm,
  onions,
  mistakes,
  streak,
  title,
}) {
  const onionWord = onions === 1 ? "onion" : "onions";
  const lines = [
    `eire daily onion ${dateKey}`,
    clean
      ? `clean · ${wpm} wpm · ${title}`
      : `missed · ${wpm} wpm · ${mistakes} wrong`,
    `${onions} ${onionWord} · streak ${streak}`,
    "https://eireq.github.io/games/onion",
  ];
  return lines.join("\n");
}
