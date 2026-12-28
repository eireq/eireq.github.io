// A clock for a game that never leaves this browser: hotseat and practice.
//
// The arithmetic is the room's, not a second implementation of it: a control is
// parsed by room.js's parseTc, the base comes from freshTimes and the increment
// from addIncrement. What is different is where the time is kept. An online room
// trusts the mover's report, because the mover is the only one who knows when
// their own clock stopped. Here there is nobody to trust, so every move writes a
// snapshot of both clocks into the log and the live clock is the last snapshot
// charged for the time since it was written.
//
// Keeping one snapshot per ply is what makes undo and review honest: stepping
// back to move 12 shows the clocks as they stood at move 12, and an undo drops
// the ply that took the time instead of rewinding a running count.

import { addIncrement, freshTimes, incrementMs, parseTc } from "./room.js";

const SIDES = ["w", "b"];

export function clockedTc(tc) {
  return parseTc(tc).minutes > 0;
}

// the side to move at a ply: white opens, so even plies are white's
export function sideToMove(ply) {
  return Math.max(0, Math.floor(Number(ply) || 0)) % 2 === 0 ? "w" : "b";
}

// A fresh game: one snapshot, both sides on the base. `since` is the monotonic
// reading the current ply began at, so a live clock never has to guess how long
// it has been running.
export function startClock(tc, since = 0) {
  const control = parseTc(tc);
  return {
    tc: control.id,
    // index 0 is the position before the first move
    perPly: [freshTimes(control.id)],
    // the side that ran out, which ends the game exactly as a room's flag does
    flagged: null,
    since: Number(since) || 0,
  };
}

export function clockPly(clock) {
  return Math.max(0, (clock?.perPly?.length || 1) - 1);
}

// the clocks as they stood at a ply, so a review reads the position and its
// clock together
export function timesAt(clock, ply) {
  const list = clock?.perPly || [];
  if (!list.length) return { w: 0, b: 0 };
  const index = Math.max(0, Math.min(list.length - 1, Math.floor(Number(ply) || 0)));
  return { ...list[index] };
}

// The clock on screen right now: the last snapshot, charged for the time since
// it was written. Only the side to move is charged, and only while the game is
// live, so a review or a finished game shows a still clock.
export function liveTimes(clock, now = 0, ply = clockPly(clock)) {
  const times = timesAt(clock, ply);
  if (!clockedTc(clock?.tc) || clock?.flagged) return times;
  // an earlier ply is being reviewed: no time has run since that snapshot
  if (ply < clockPly(clock)) return times;
  const side = sideToMove(ply);
  const spent = Math.max(0, (Number(now) || 0) - (Number(clock?.since) || 0));
  return { ...times, [side]: Math.max(0, times[side] - spent) };
}

// A move is recorded once it has been made: the mover is charged for the time
// they took and then given their increment, which is the order a real clock
// uses. A move that lands with the clock already gone flags the mover instead,
// so a move played after the flag fell cannot save the game.
export function recordMove(clock, side, spent, now = 0) {
  const control = parseTc(clock?.tc);
  const before = timesAt(clock, clockPly(clock));
  if (!SIDES.includes(side)) return clock;
  if (!control.minutes) {
    return { ...clock, perPly: [...clock.perPly, { ...before }], since: Number(now) || 0 };
  }
  const left = Math.max(0, before[side] - Math.max(0, Number(spent) || 0));
  if (left <= 0) {
    return {
      ...clock,
      flagged: side,
      perPly: [...clock.perPly, { ...before, [side]: 0 }],
      since: Number(now) || 0,
    };
  }
  const paid = addIncrement({ ...before, [side]: left }, side, incrementMs(control.id));
  return { ...clock, perPly: [...clock.perPly, paid], since: Number(now) || 0 };
}

// stepping back one ply takes its time with it
export function undoPly(clock, now = 0) {
  if ((clock?.perPly?.length || 0) <= 1) return clock;
  return {
    ...clock,
    perPly: clock.perPly.slice(0, -1),
    flagged: null,
    since: Number(now) || 0,
  };
}

// an undo in a practice game takes back two plies, and a new move after a
// review drops everything ahead of it, so the snapshots are cut to the game
// that is actually left
export function truncateClock(clock, plies, now = 0) {
  const keep = Math.max(1, Math.floor(Number(plies) || 0) + 1);
  if ((clock?.perPly?.length || 0) <= keep) {
    return { ...clock, flagged: null, since: Number(now) || 0 };
  }
  return {
    ...clock,
    perPly: clock.perPly.slice(0, keep),
    flagged: null,
    since: Number(now) || 0,
  };
}

// a clock is only worth showing when the game has one that has not fallen
export function clockActive(clock) {
  return clockedTc(clock?.tc) && !clock?.flagged;
}

// A live clock that reaches zero flags its owner without waiting for a move:
// running out of time should end the game where it happens, not on the next
// click. Only the ply actually being played can flag; a reviewed position
// cannot.
export function flagIfExpired(clock, now = 0, ply = clockPly(clock)) {
  if (!clockActive(clock)) return clock;
  if (Math.max(0, Math.floor(Number(ply) || 0)) < clockPly(clock)) return clock;
  const side = sideToMove(ply);
  if (liveTimes(clock, now, ply)[side] > 0) return clock;
  return { ...clock, flagged: side };
}

export { SIDES };
