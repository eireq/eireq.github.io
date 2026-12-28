// The local game library. A finished game is written here once and never
// touched again: a replay rebuilds its positions from the stored move list, so
// looking at an old game can never change it.
//
// A record is deliberately plain json, because it has to survive a round trip
// through localStorage and the player save file:
//
//   {
//     id: "g-1a2b3c-4d5e",       unique per finished game
//     at: 1766916000000,          when the game ended
//     mode: "hotseat" | "practice" | "online",
//     tc: "none" | "1|0" | "5|2" | ... the time control spec the game was played at,
//     names: { w, b },            who played each side
//     human: "w" | "b" | null,    the side a practice player held
//     code: "abcde" | null,       the room an online game was played in
//     result: { type, winner, loser, draw? },   exactly logResult's shape
//     moves: [{ from, to, ... }]  the move log, as the engine wrote it
//   }

import { applyMove, notation, startPosition } from "./logic.js";
import { describeResult } from "./result.js";
import { parseTc, tcLabel } from "./room.js";

export const HISTORY_KEY = "eireEirchessGames";
export const HISTORY_VERSION = 1;
// a browser has about 5 mb of storage and a game is a few kb, so this is a
// comfortable ceiling rather than a hard one: the oldest game goes first
export const MAX_GAMES = 60;
// nobody plays two thousand moves, but a corrupted file must not fill storage
export const MAX_MOVES = 2000;

export const MODES = ["hotseat", "practice", "online"];
export const MODE_LABELS = {
  hotseat: "two players",
  practice: "practice rival",
  online: "online",
};
export const RESULT_TYPES = ["mate", "immobilized", "resign", "flag", "draw", "repetition"];
export const DRAW_TYPES = ["material", "fifty", "fivefold"];
const SIDES = ["w", "b"];
const MAX_NAME = 24;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function isSide(value) {
  return value === "w" || value === "b";
}

function cleanName(value, fallback) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME);
  return text || fallback;
}

// a square on the 12x10 board: files a-l, ranks 1-10
function isSquare(value) {
  return typeof value === "string" && /^[a-l](10|[1-9])$/.test(value);
}

// only the squares and the flags a move cannot be replayed without are kept:
// the piece and the capture are read off the board again when it is replayed,
// so a stored move can never claim a capture that did not happen
function normalizeMove(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (!isSquare(raw.from) || !isSquare(raw.to)) return null;
  if (raw.from === raw.to) return null;
  const move = { from: raw.from, to: raw.to };
  if (raw.enPassant) {
    if (!isSquare(raw.enPassant)) return null;
    move.enPassant = raw.enPassant;
  }
  if (raw.castle) {
    if (raw.castle !== "king" && raw.castle !== "queen") return null;
    if (!isSquare(raw.partnerFrom) || !isSquare(raw.partnerTo)) return null;
    move.castle = raw.castle;
    move.partnerFrom = raw.partnerFrom;
    move.partnerTo = raw.partnerTo;
  }
  if (raw.promotion) {
    if (typeof raw.promotion !== "string" || raw.promotion.length > 24) return null;
    move.promotion = raw.promotion;
  }
  if (typeof raw.coupon === "string" && raw.coupon) move.coupon = raw.coupon.slice(0, 24);
  return move;
}

function normalizeResult(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (!RESULT_TYPES.includes(raw.type)) return null;
  const result = {
    type: raw.type,
    winner: isSide(raw.winner) ? raw.winner : null,
    loser: isSide(raw.loser) ? raw.loser : null,
  };
  if (raw.type === "draw" && raw.draw && DRAW_TYPES.includes(raw.draw.type)) {
    result.draw = {
      type: raw.draw.type,
      count: Number.isFinite(raw.draw.count) ? Math.max(0, Math.floor(raw.draw.count)) : 0,
    };
  }
  return result;
}

function normalizeNames(raw) {
  const names = {};
  for (const side of SIDES) {
    names[side] = cleanName(raw?.[side], side === "w" ? "white" : "black");
  }
  return names;
}

// everything off localStorage, a save file or an old version is untrusted
export function normalizeRecord(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (typeof raw.id !== "string" || !raw.id.trim()) return null;
  const at = Number(raw.at);
  if (!Number.isFinite(at) || at <= 0) return null;
  const result = normalizeResult(raw.result);
  if (!result) return null;
  if (!Array.isArray(raw.moves)) return null;

  const moves = [];
  for (const entry of raw.moves.slice(0, MAX_MOVES)) {
    const move = normalizeMove(entry);
    if (!move) break;
    moves.push(move);
  }

  return {
    id: raw.id.slice(0, 64),
    at: Math.floor(at),
    mode: MODES.includes(raw.mode) ? raw.mode : "hotseat",
    tc: parseTc(raw.tc).id,
    names: normalizeNames(raw.names),
    human: isSide(raw.human) ? raw.human : null,
    code: typeof raw.code === "string" && /^[a-z0-9]{3,24}$/.test(raw.code) ? raw.code : null,
    result,
    moves,
  };
}

export function newGameId(now = Date.now()) {
  const bytes = new Uint8Array(4);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  const tail = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `g-${now.toString(36)}-${tail}`;
}

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function sorted(games) {
  return [...games].sort((a, b) => b.at - a.at);
}

export function readGames(storage = defaultStorage()) {
  if (!storage || typeof storage.getItem !== "function") return [];
  let data;
  try {
    data = JSON.parse(storage.getItem(HISTORY_KEY) || "null");
  } catch {
    return [];
  }
  // a bare array is what an early build wrote, so both shapes are read
  const list = Array.isArray(data) ? data : Array.isArray(data?.games) ? data.games : [];
  const seen = new Set();
  const games = [];
  for (const raw of list) {
    const record = normalizeRecord(raw);
    if (!record || seen.has(record.id)) continue;
    seen.add(record.id);
    games.push(record);
  }
  return sorted(games).slice(0, MAX_GAMES);
}

function writeGames(games, storage) {
  storage.setItem(HISTORY_KEY, JSON.stringify({ version: HISTORY_VERSION, games }));
}

// saving is best effort: a full or disabled storage must never break a game,
// so the list is halved and retried before giving up
export function saveGame(raw, storage = defaultStorage()) {
  const record = normalizeRecord(raw);
  if (!record) return { ok: false, error: "bad", games: readGames(storage) };
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false, error: "storage", games: [] };
  }
  const existing = readGames(storage).filter((game) => game.id !== record.id);
  // reloading into a finished room replays the same game with a new token, so
  // an online game that is already in the library is not written twice
  const already = existing.find((game) => sameOnlineGame(game, record));
  if (already) return { ok: true, game: already, games: readGames(storage), duplicate: true };
  let games = sorted([record, ...existing]).slice(0, MAX_GAMES);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      writeGames(games, storage);
      return { ok: true, game: record, games };
    } catch {
      if (games.length <= 1) break;
      games = games.slice(0, Math.max(1, Math.floor(games.length / 2)));
    }
  }
  return { ok: false, error: "storage", games: readGames(storage) };
}

// two records are the same game when the room, the ending and every move agree
function sameOnlineGame(a, b) {
  if (a.mode !== "online" || b.mode !== "online") return false;
  if (!a.code || a.code !== b.code) return false;
  if (a.result.type !== b.result.type) return false;
  if ((a.result.winner || "") !== (b.result.winner || "")) return false;
  if ((a.result.loser || "") !== (b.result.loser || "")) return false;
  if (a.moves.length !== b.moves.length) return false;
  return a.moves.every((move, index) => {
    const other = b.moves[index];
    return (
      move.from === other.from &&
      move.to === other.to &&
      (move.promotion || "") === (other.promotion || "") &&
      (move.castle || "") === (other.castle || "")
    );
  });
}

export function deleteGame(id, storage = defaultStorage()) {
  const games = readGames(storage).filter((game) => game.id !== id);
  if (storage && typeof storage.setItem === "function") {
    try {
      writeGames(games, storage);
    } catch {
      return { ok: false, error: "storage", games: readGames(storage) };
    }
  }
  return { ok: true, games };
}

// the safe clear: one key removed, nothing else touched
export function clearGames(storage = defaultStorage()) {
  if (!storage || typeof storage.removeItem !== "function") {
    return { ok: false, error: "storage" };
  }
  try {
    storage.removeItem(HISTORY_KEY);
  } catch {
    return { ok: false, error: "storage" };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// replay

// a replay is a fresh set of positions. the stored record is only ever read,
// so stepping through an old game cannot overwrite it, and a move the engine
// refuses ends the replay at the last honest position instead of throwing.
// the piece and the capture are read off the board, so the notation a replay
// prints is the engine's own and cannot be forged by the stored log.
export function replayGame(record) {
  const moves = Array.isArray(record?.moves) ? record.moves : [];
  const positions = [startPosition()];
  const history = [];
  for (const entry of moves) {
    const before = positions[positions.length - 1];
    const stored = normalizeMove(entry);
    if (!stored) break;
    const mover = before.board[stored.from];
    // the log is only trusted as far as the engine agrees with it: a move from
    // an empty square, or by the side that is not to move, ends the replay
    if (!mover || mover.side !== before.turn) break;
    const move = {
      ...stored,
      kind: mover.kind,
      capture: Boolean(before.board[stored.enPassant || stored.to]),
    };
    let after;
    try {
      after = applyMove(before, move, { couponPromotion: move.coupon || null });
    } catch {
      break;
    }
    positions.push(after);
    history.push({
      move,
      text: notation(before, move, after, { couponPromotion: move.coupon || null }),
    });
  }
  return { positions, history, truncated: history.length < moves.length };
}

// ---------------------------------------------------------------------------
// reading a record

export function formatGameDate(at) {
  const date = new Date(Number(at) || 0);
  if (Number.isNaN(date.getTime())) return "an unknown day";
  const day = date.getDate();
  const month = MONTHS[date.getMonth()] || "???";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${date.getFullYear()}, ${hours}:${minutes}`;
}

export function modeLabel(mode) {
  return MODE_LABELS[mode] || MODE_LABELS.hotseat;
}

export function timeControlLabel(tc) {
  return tcLabel(tc);
}

// the same description the result card shows, so a saved game and the game
// itself can never word an ending differently
export function describeGame(record) {
  const normal = normalizeRecord(record);
  if (!normal) return null;
  // the card counts move numbers, so the game's length is handed over as plies
  // and counted back the same way here
  const result = describeResult(normal.result, { moves: normal.moves.length });
  return {
    id: normal.id,
    at: normal.at,
    date: formatGameDate(normal.at),
    mode: normal.mode,
    modeLabel: modeLabel(normal.mode),
    tc: normal.tc,
    timeControl: timeControlLabel(normal.tc),
    names: normal.names,
    human: normal.human,
    code: normal.code,
    moves: result ? result.moves : 0,
    result,
    summary: result ? result.summary : "an unfinished game",
    meta: result ? result.meta : "",
    score: result ? result.score : "",
  };
}

// the move log on its own, numbered in pairs, for pasting into a chat
export function moveLogText(record) {
  const { history } = replayGame(record);
  const lines = [];
  for (let index = 0; index < history.length; index += 2) {
    lines.push(`${index / 2 + 1}. ${history[index].text} ${history[index + 1]?.text || ""}`.trim());
  }
  return lines.join("\n");
}

// a whole game as a plain-text file: who played, how it ended, every move
export function gameText(record) {
  const game = describeGame(record);
  if (!game) return "";
  const names = game.names;
  const lines = [
    `eirchess · ${game.date}`,
    `${names.w} (white) vs ${names.b} (black)`,
    game.modeLabel,
    game.summary,
  ];
  if (game.code) lines.push(`room ${game.code}`);
  lines.push("");
  const log = moveLogText(record);
  lines.push(log || "no moves were played");
  return lines.join("\n");
}

export function gameFilename(record) {
  const date = new Date(Number(record?.at) || 0);
  const day = Number.isNaN(date.getTime())
    ? "game"
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const id = String(record?.id || "").replace(/[^a-z0-9-]/gi, "").slice(-9);
  return `eirchess-${day}${id ? `-${id}` : ""}.txt`;
}

// ---------------------------------------------------------------------------
// the list

// outcome is about the game, not about the reader: a hotseat game has no
// "you", so "a winner" and "draws" are the honest two groups
export const OUTCOMES = ["all", "decided", "drawn"];
export const OUTCOME_LABELS = { all: "all results", decided: "a winner", drawn: "draws" };

export function isDrawn(record) {
  const type = record?.result?.type;
  return type === "draw" || type === "repetition";
}

export function filterGames(games, { mode = "all", outcome = "all" } = {}) {
  return (Array.isArray(games) ? games : []).filter((record) => {
    if (mode !== "all" && record.mode !== mode) return false;
    if (outcome === "drawn" && !isDrawn(record)) return false;
    if (outcome === "decided" && isDrawn(record)) return false;
    return true;
  });
}

export function historyStats(games) {
  const list = Array.isArray(games) ? games : [];
  if (!list.length) return { count: 0, newest: null, oldest: null, moves: 0 };
  let newest = list[0];
  let oldest = list[0];
  let moves = 0;
  for (const record of list) {
    if (record.at > newest.at) newest = record;
    if (record.at < oldest.at) oldest = record;
    moves += record.moves?.length || 0;
  }
  return { count: list.length, newest: newest.at, oldest: oldest.at, moves };
}
