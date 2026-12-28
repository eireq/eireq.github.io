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

// ---------------------------------------------------------------------------
// time controls
//
// A control is a base and an increment: "5|2" is five minutes each, with two
// seconds added to your clock every time you make a move. "none" is a game
// with no clock at all. The spec string is what travels and what is stored,
// so a room, a saved game and a challenge all describe the same control
// without a lookup table having to agree with them.
//
// The old ids are still read, so a saved game or an open tab from before
// increments existed keeps the control it was actually played at.

export const MAX_MINUTES = 90;
export const MAX_INCREMENT = 60;
// how long a clock is allowed to credit back for a slow connection, in ms
export const MAX_LAG_MS = 2500;

// the presets the setup box offers. "custom" takes its numbers from the form
export const TIME_CONTROLS = {
  none: { id: "none", label: "no clock", minutes: 0, increment: 0, spec: "none" },
  bullet: { id: "bullet", label: "bullet 1|0", minutes: 1, increment: 0, spec: "1|0" },
  blitz: { id: "blitz", label: "blitz 5|2", minutes: 5, increment: 2, spec: "5|2" },
  rapid: { id: "rapid", label: "rapid 15|10", minutes: 15, increment: 10, spec: "15|10" },
  custom: { id: "custom", label: "custom", minutes: 5, increment: 2, spec: "" },
};

export const TIME_CONTROL_IDS = Object.keys(TIME_CONTROLS);

// a control with no clock. every unreadable value lands here, because a game
// that cannot describe its clock must not invent one.
const NO_CLOCK = { id: "none", minutes: 0, increment: 0 };

// what the old three ids meant, before there was an increment
const LEGACY_CONTROLS = {
  bullet: "1|0",
  blitz: "5|0",
  rapid: "15|0",
};

// anything off the wire, out of storage or out of the address bar is read
// here: "5|2", "5+2", "blitz", or nonsense. a base of zero is no clock, since
// a side with nothing on the clock could never make its first move.
export function parseTc(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (!text || text === "none" || text === "null" || text === "undefined") return { ...NO_CLOCK };
  const source = LEGACY_CONTROLS[text] || text;
  const match = /^(\d{1,3})\s*[|+]\s*(\d{1,3})$/.exec(source);
  if (!match) return { ...NO_CLOCK };
  const minutes = Math.min(MAX_MINUTES, Math.max(0, Number(match[1])));
  const increment = Math.min(MAX_INCREMENT, Math.max(0, Number(match[2])));
  if (!minutes) return { ...NO_CLOCK };
  return { id: `${minutes}|${increment}`, minutes, increment };
}

// the preset a control most looks like: bullet up to 2 minutes, blitz up to
// 10, rapid above that
export function tcClass(value) {
  const { minutes } = parseTc(value);
  if (!minutes) return "none";
  if (minutes <= 2) return "bullet";
  if (minutes <= 10) return "blitz";
  return "rapid";
}

// "blitz 5|2", "rapid 15|10", "no clock"
export function tcLabel(value) {
  const control = parseTc(value);
  if (!control.minutes) return "no clock";
  return `${tcClass(control.id)} ${control.minutes}|${control.increment}`;
}

// what the setup form sends: two numbers in, one spec out
export function specFrom(minutes, increment) {
  return parseTc(`${Number(minutes) || 0}|${Number(increment) || 0}`).id;
}

export function clockBudget(value) {
  return parseTc(value).minutes * 60 * 1000;
}

export function incrementMs(value) {
  return parseTc(value).increment * 1000;
}

export function freshTimes(value) {
  const base = clockBudget(value);
  return { w: base, b: base };
}

// the mover earns their increment the moment the move is made
export function addIncrement(times, side, increment) {
  if (!times || !isSeat(side) || !increment) return times;
  return { ...times, [side]: Math.max(0, Number(times[side]) || 0) + increment };
}

// The clocks after a move: the mover reports both remainders as they stood
// when the move was sent, already including their increment. The side to move
// is charged the time the message spent in transit, so a slow connection does
// not silently eat their clock; the charge is capped, so a slow or dishonest
// peer cannot mint time either.
export function afterMoveTimes(reported, toMove, lag = 0) {
  const times = safeTimes(reported);
  if (!times || !isSeat(toMove)) return times;
  const transit = Math.min(MAX_LAG_MS, Math.max(0, Number(lag) || 0));
  return { ...times, [toMove]: Math.max(0, times[toMove] - transit) };
}

// no l, i, o, 0 or 1: they get misread when someone reads a code out loud
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const CODE_LENGTH = 5;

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

// Under ten seconds a clock reads as 0:09.4, so a player can see the tenths
// they are actually playing on. The tenth is truncated rather than rounded up,
// so the display never shows time the player does not have.
export function formatClockPrecise(ms) {
  const safe = Math.max(0, Math.round(Number(ms) || 0));
  if (safe >= 10000) return formatClock(safe);
  const tenths = Math.floor(safe / 100);
  const seconds = Math.floor(tenths / 10);
  return `${seconds}.${tenths % 10}`;
}

// ---------------------------------------------------------------------------
// the event log

export function emptyLog(tc = "none") {
  const control = parseTc(tc);
  return {
    moves: [],
    times: freshTimes(control.id),
    resigned: null,
    flagged: null,
    agreedDraw: false,
    // the threefold a player asked for, and the draws the engine declared
    claimedDraw: null,
    autoDraw: null,
    tc: control.id,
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
  return parseTc(log.tc).minutes > 0 && log.moves.length > 0 && !logResult(log, replayLog(log).positions);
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
    const tc = parseTc(value.tc).id;
    return {
      ...base,
      kind: "sync",
      // a rematch bumps the epoch, which is the one thing that may rewind a log
      epoch: Number.isFinite(value.epoch) && value.epoch > 0 ? Math.floor(value.epoch) : 1,
      moves,
      times: safeTimes(value.times) || freshTimes(tc),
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
    tc: parseTc(value.tc).id,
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
