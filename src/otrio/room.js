// The Otrio hotseat link: a room code, a seat number, and the move list that
// travels between browsers over the shared MQTT link. Nothing here touches the
// network — this module only names rooms, packs a game into a small message,
// and rebuilds a game from one, so both halves can be tested on their own.

import { COLOR_IDS, createMatch, place } from "./logic.js";

// 27 is every groove on the board filled, so a longer list cannot be a game
export const MAX_MOVES = 27;

// no 0/o or 1/l/i, so a code read out loud still works
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

export function isRoomCode(code) {
  return typeof code === "string" && /^[a-z0-9]{5}$/.test(code);
}

export function roomTopic(code) {
  return `eireq/otrio/${code}`;
}

// who holds which colors. two players hold two opposite colors each, so a seat
// is a player number, not a color.
export function colorsForSeat(state, seat) {
  if (seat == null) return [];
  return COLOR_IDS.filter((color) => state.owners[color] === seat);
}

// a link carries the seat it hands out. the player count is not known until the
// board arrives, so anything from 1 to 4 is accepted here and a seat the game
// does not have is treated as watching later.
export function seatFromQuery(value) {
  if (value == null || value === "") return null;
  const seat = Number(value);
  if (!Number.isInteger(seat) || seat < 0 || seat > 3) return null;
  return seat;
}

// a game as it goes over the wire: the setup plus the moves, nothing derived
export function packState(state) {
  return {
    players: state.players,
    sittingOut: state.sittingOut || "tan",
    start: state.start,
    moves: state.history.map((move) => [move.r, move.c, move.size]),
  };
}

// the same game rebuilt, or null when the message is not a game this code plays
export function unpackState(packed) {
  if (!packed || typeof packed !== "object") return null;
  const players = packed.players === 3 || packed.players === 4 ? packed.players : 2;
  const sittingOut = COLOR_IDS.includes(packed.sittingOut) ? packed.sittingOut : "tan";
  const start = COLOR_IDS.includes(packed.start) ? packed.start : "tan";
  const moves = Array.isArray(packed.moves) ? packed.moves : [];
  if (moves.length > MAX_MOVES) return null;
  let game = createMatch({ players, sittingOut, start });
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 3) return null;
    if (!move.every((value) => Number.isInteger(value))) return null;
    const [r, c, size] = move;
    const next = place(game, r, c, size);
    // place() hands back the same object when the move is illegal, and a list
    // with one illegal move in it is not a game at all
    if (next === game) return null;
    game = next;
  }
  return {
    players: game.players,
    sittingOut: game.sittingOut || "tan",
    start: game.start,
    game,
  };
}

// epoch counts new games on one link, version counts moves in the current game
function count(value) {
  return Number.isInteger(value) && value > 0 ? value : 0;
}

// a snapshot is newer when its epoch is, or the same epoch and a higher version
export function isNewer(note, epoch, version) {
  if (note.epoch > epoch) return true;
  if (note.epoch < epoch) return false;
  return note.version > version;
}

export function parseNote(value) {
  if (!value || typeof value !== "object") return null;
  if (typeof value.id !== "string" || !value.id) return null;
  const at = typeof value.at === "number" ? value.at : Date.now();
  const seat = Number.isInteger(value.seat) ? value.seat : null;
  const epoch = count(value.epoch);
  if (value.kind === "hi") {
    return { kind: "hi", id: value.id, at, seat, epoch, version: count(value.version), state: null };
  }
  if (value.kind !== "go") return null;
  const state = unpackState(value.state);
  if (!state) return null;
  return { kind: "go", id: value.id, at, seat, epoch, version: count(value.version), state };
}

// a stored room, so a reload shows the board before the broker answers
export function readRoom(code) {
  try {
    const raw = window.localStorage.getItem(`otrio-room:${code}`);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const state = unpackState(saved);
    if (!state) return null;
    return {
      ...state,
      version: Number.isInteger(saved.version) && saved.version > 0 ? saved.version : 0,
      epoch: Number.isInteger(saved.epoch) && saved.epoch > 0 ? saved.epoch : 0,
    };
  } catch {
    return null;
  }
}

export function writeRoom(code, state, version, epoch) {
  try {
    window.localStorage.setItem(
      `otrio-room:${code}`,
      JSON.stringify({ ...packState(state), version, epoch }),
    );
  } catch {
    // a full or blocked storage just means the room is not remembered
  }
}
