// Eirchess multiplayer protocol. Two browsers meet on a room topic, every
// action is broadcast as an event, and both sides rebuild the position by
// replaying the event log. That way neither player has to be trusted as a
// server, and a full snapshot can repair anything that got lost on the way.

import { applyMove, analyze, notation, opposite, startPosition } from "./logic.js";
import { automaticDraw, claimableRepetition, insufficientMaterial } from "./draw.js";

export const LOBBY_TOPIC = "eireq/eirchess/lobby";
export const LOBBY_PATTERN = `${LOBBY_TOPIC}/+`;
export const ROOM_PREFIX = "eireq/eirchess/room";
export const PROTOCOL = 1;
export const MAX_CHAT = 240;

// no increment, no delay. the flag falls, the game ends.
export const TIME_CONTROLS = {
  none: { id: "none", label: "no clock", minutes: 0 },
  bullet: { id: "bullet", label: "bullet 1 min", minutes: 1 },
  blitz: { id: "blitz", label: "blitz 5 min", minutes: 5 },
  rapid: { id: "rapid", label: "rapid 15 min", minutes: 15 },
};

export const TIME_CONTROL_IDS = Object.keys(TIME_CONTROLS);

// no l, i, o, 0 or 1: they get misread when someone reads a code out loud
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const CODE_LENGTH = 5;

export function timeControl(id) {
  return TIME_CONTROLS[id] || TIME_CONTROLS.none;
}

export function clockBudget(id) {
  return timeControl(id).minutes * 60 * 1000;
}

export function newRoomCode() {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

export function isRoomCode(code) {
  return typeof code === "string" && /^[a-z0-9]{3,24}$/.test(code);
}

export function roomTopic(code) {
  return `${ROOM_PREFIX}/${code}`;
}

export function lobbyTopic(code) {
  return `${LOBBY_TOPIC}/${code}`;
}

export function formatClock(ms) {
  const safe = Math.max(0, Math.round(Number(ms) || 0));
  const totalSeconds = Math.ceil(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// the event log

export function emptyLog(tc = "none") {
  const control = TIME_CONTROLS[tc] ? tc : "none";
  return {
    moves: [],
    times: { w: clockBudget(control), b: clockBudget(control) },
    resigned: null,
    flagged: null,
    agreedDraw: false,
    // the threefold a player asked for, and the draws the engine declared
    claimedDraw: null,
    autoDraw: null,
    tc: control,
    epoch: 1,
  };
}

// a move is replayed from its stored form, so a snapshot is just the log
export function replayLog(log) {
  const positions = [startPosition()];
  const history = [];
  for (const entry of log.moves) {
    const before = positions[positions.length - 1];
    const move = entry?.move;
    if (!move || typeof move.from !== "string" || typeof move.to !== "string") break;
    if (!before.board[move.from]) break;
    const coupon = typeof entry.coupon === "string" ? entry.coupon : null;
    const after = applyMove(before, move, { couponPromotion: coupon });
    positions.push(after);
    history.push({
      move,
      coupon,
      text: notation(before, move, after, { couponPromotion: coupon }),
    });
  }
  return { positions, history };
}

// the log is the truth, but the engine is the referee: if a stored move could
// not have been played, the log is cut back to the last honest position
export function trimLog(log) {
  const { positions } = replayLog(log);
  if (positions.length - 1 === log.moves.length) return log;
  return { ...log, moves: log.moves.slice(0, positions.length - 1) };
}

export function logResult(log, positions) {
  const last = positions[positions.length - 1];
  if (log.resigned) {
    return { type: "resign", winner: opposite(log.resigned), loser: log.resigned };
  }
  if (log.agreedDraw) return { type: "draw", winner: null, loser: null };
  // a threefold repetition claimed by a player, which the referee has to be
  // able to see on the board before it counts
  if (log.claimedDraw) return { type: "repetition", winner: null, loser: null };
  if (log.flagged) {
    // a flag fall against bare kings is a draw: there was nothing to mate with
    if (insufficientMaterial(last)) return { type: "draw", winner: null, loser: null };
    return { type: "flag", winner: opposite(log.flagged), loser: log.flagged };
  }
  // fivefold repetition, the fifty-move rule and a dead position all end the
  // game the moment the move that caused them lands. the snapshot only carries
  // a marker that a draw was declared; the reason is read off the board, so
  // both sides always name it the same way.
  const automatic = automaticDraw(positions);
  if (automatic) return { type: "draw", winner: null, loser: null, draw: automatic };
  if (log.autoDraw) return { type: "draw", winner: null, loser: null };
  const verdict = analyze(last);
  if (verdict.type === "mate") return { type: "mate", winner: verdict.winner, loser: last.turn };
  if (verdict.type === "stalemate") {
    return { type: "immobilized", winner: verdict.winner, loser: last.turn };
  }
  return null;
}

// the clock only ever runs once somebody has actually moved
export function clockRuns(log) {
  return log.tc !== "none" && log.moves.length > 0 && !logResult(log, replayLog(log).positions);
}

// what a player may claim right now: a threefold repetition, which the referee
// checks against the real board rather than taking on trust
export function claimableDraw(log, positions) {
  if (logResult(log, positions)) return 0;
  return claimableRepetition(positions);
}

// ---------------------------------------------------------------------------
// messages

function isSeat(value) {
  return value === "w" || value === "b";
}

function cleanName(value, max = 24) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return text || "a guy";
}

function safeTimes(value) {
  if (!value || typeof value !== "object") return null;
  const w = Number(value.w);
  const b = Number(value.b);
  if (!Number.isFinite(w) || !Number.isFinite(b)) return null;
  return { w: Math.max(0, w), b: Math.max(0, b) };
}

function safeSeat(value) {
  if (!value || typeof value !== "object") return null;
  const id = typeof value.id === "string" ? value.id.slice(0, 40) : "";
  if (!id) return null;
  return { name: cleanName(value.name), id };
}

// every payload off the wire is untrusted, so each field is checked and
// dropped rather than trusted
export function parseMessage(text) {
  if (typeof text !== "string" || !text) return null;
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  if (value.v !== PROTOCOL) return null;
  if (typeof value.from !== "string" || !value.from) return null;

  const base = {
    from: value.from.slice(0, 40),
    at: Number.isFinite(value.at) ? value.at : Date.now(),
    epoch: Number.isFinite(value.epoch) && value.epoch > 0 ? Math.floor(value.epoch) : 1,
  };

  if (value.kind === "hi") {
    // a joiner claims nothing and lets the referee hand out a free seat
    const seat = isSeat(value.seat) ? value.seat : null;
    return {
      ...base,
      kind: "hi",
      seat,
      name: cleanName(value.name),
      watch: Boolean(value.watch),
    };
  }

  if (value.kind === "ask") {
    return { ...base, kind: "ask" };
  }

  if (value.kind === "move") {
    const move = value.move;
    if (!move || typeof move !== "object") return null;
    if (typeof move.from !== "string" || typeof move.to !== "string") return null;
    if (move.from.length > 4 || move.to.length > 4) return null;
    const ply = Number(value.ply);
    if (!Number.isInteger(ply) || ply < 0) return null;
    return {
      ...base,
      kind: "move",
      ply,
      move,
      coupon: typeof value.coupon === "string" ? value.coupon.slice(0, 24) : null,
      times: safeTimes(value.times),
    };
  }

  if (value.kind === "sync") {
    const moves = Array.isArray(value.moves)
      ? value.moves
          .filter(
            (entry) =>
              entry &&
              typeof entry === "object" &&
              entry.move &&
              typeof entry.move.from === "string" &&
              typeof entry.move.to === "string",
          )
          .slice(0, 4000)
      : [];
    const tc = TIME_CONTROLS[value.tc] ? value.tc : "none";
    return {
      ...base,
      kind: "sync",
      // a rematch bumps the epoch, which is the one thing that may rewind a log
      epoch: Number.isFinite(value.epoch) && value.epoch > 0 ? Math.floor(value.epoch) : 1,
      moves,
      times: safeTimes(value.times) || { w: clockBudget(tc), b: clockBudget(tc) },
      resigned: isSeat(value.resigned) ? value.resigned : null,
      flagged: isSeat(value.flagged) ? value.flagged : null,
      agreedDraw: Boolean(value.agreedDraw),
      claimedDraw: isSeat(value.claimedDraw) ? value.claimedDraw : null,
      autoDraw: isSeat(value.autoDraw) ? value.autoDraw : null,
      tc,
      seats: { w: safeSeat(value.seats?.w), b: safeSeat(value.seats?.b) },
    };
  }

  // everything below is an offer, an answer to one, or a resignation
  if (
    value.kind === "resign" ||
    value.kind === "flag" ||
    value.kind === "rematch" ||
    value.kind === "rematch-accept" ||
    value.kind === "rematch-decline" ||
    value.kind === "draw" ||
    value.kind === "draw-accept" ||
    value.kind === "draw-decline" ||
    value.kind === "claim-draw"
  ) {
    if (!isSeat(value.seat)) return null;
    return { ...base, kind: value.kind, seat: value.seat };
  }

  if (value.kind === "chat") {
    const text = String(value.text ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_CHAT);
    if (!text) return null;
    return {
      ...base,
      kind: "chat",
      text,
      seat: isSeat(value.seat) ? value.seat : null,
      name: cleanName(value.name),
    };
  }

  if (value.kind === "challenge" || value.kind === "challenge-gone") {
    return { ...base, kind: value.kind };
  }

  return null;
}

export function encodeMessage(message) {
  return JSON.stringify({ v: PROTOCOL, ...message });
}

export function syncPayload(log, seats) {
  return {
    kind: "sync",
    epoch: log.epoch || 1,
    moves: log.moves,
    times: log.times,
    resigned: log.resigned,
    flagged: log.flagged,
    agreedDraw: Boolean(log.agreedDraw),
    claimedDraw: log.claimedDraw || null,
    autoDraw: log.autoDraw || null,
    tc: log.tc,
    seats,
  };
}

// ---------------------------------------------------------------------------
// the lobby

export function parseChallenge(topic, text) {
  const code = String(topic || "").split("/").pop() || "";
  if (!isRoomCode(code)) return null;
  if (!text) return { code, kind: "challenge-gone" };
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || value.v !== PROTOCOL || value.kind !== "challenge") return null;
  return {
    code,
    kind: "challenge",
    host: cleanName(value.host),
    seat: isSeat(value.seat) ? value.seat : "w",
    tc: TIME_CONTROLS[value.tc] ? value.tc : "none",
    at: Number.isFinite(value.at) ? value.at : 0,
    id: typeof value.id === "string" ? value.id.slice(0, 40) : "",
  };
}

// a retained challenge outlives the browser that posted it, so anything that
// has not been refreshed recently is treated as abandoned
export const CHALLENGE_STALE_MS = 45000;

export function liveChallenges(entries, now = Date.now()) {
  const seen = new Map();
  for (const entry of entries) {
    if (!entry) continue;
    if (entry.kind === "challenge-gone") {
      seen.delete(entry.code);
      continue;
    }
    if (now - entry.at > CHALLENGE_STALE_MS) continue;
    const current = seen.get(entry.code);
    if (!current || current.at < entry.at) seen.set(entry.code, entry);
  }
  return [...seen.values()].sort((a, b) => b.at - a.at);
}
