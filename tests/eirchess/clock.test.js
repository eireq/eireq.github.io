// The local clock is the one a hotseat or practice game runs on its own
// machine. What matters here is the arithmetic (base, increment, flag) and the
// one-per-ply snapshots that make undo and review show the right times.
import test from "node:test";
import assert from "node:assert/strict";
import {
  clockActive,
  clockPly,
  clockedTc,
  flagIfExpired,
  liveTimes,
  recordMove,
  sideToMove,
  startClock,
  timesAt,
  truncateClock,
  undoPly,
} from "../../src/eirchess/clock.js";

test("a control either has a clock or it does not", () => {
  assert.equal(clockedTc("none"), false);
  assert.equal(clockedTc("5|2"), true);
  assert.equal(clockedTc("blitz"), true);
  assert.equal(clockedTc("nonsense"), false);
});

test("a fresh clock starts both sides on the base", () => {
  const clock = startClock("5|2", 100);
  assert.equal(clock.tc, "5|2");
  assert.deepEqual(timesAt(clock, 0), { w: 300000, b: 300000 });
  assert.equal(clock.flagged, null);
  assert.equal(clock.since, 100);
  // a game with no clock still has a well-formed clock, so nothing has to
  // special-case it downstream
  assert.deepEqual(timesAt(startClock("none"), 0), { w: 0, b: 0 });
  assert.equal(clockActive(startClock("none")), false);
});

test("white moves first, so the side to move alternates from ply zero", () => {
  assert.equal(sideToMove(0), "w");
  assert.equal(sideToMove(1), "b");
  assert.equal(sideToMove(2), "w");
  assert.equal(sideToMove("3"), "b");
});

test("a move charges the mover and then adds their increment", () => {
  const clock = startClock("5|2", 0);
  // white spends three seconds
  const one = recordMove(clock, "w", 3000, 3000);
  assert.deepEqual(timesAt(one, 1), { w: 299000, b: 300000 });
  assert.equal(one.since, 3000);
  // black spends one second, so black pays one and gains two
  const two = recordMove(one, "b", 1000, 4000);
  assert.deepEqual(timesAt(two, 2), { w: 299000, b: 301000 });
  // one snapshot per ply, so a review has one per position
  assert.equal(two.perPly.length, 3);
  assert.equal(clockPly(two), 2);
});

test("a control with no increment charges time and gives nothing back", () => {
  const clock = recordMove(startClock("1|0", 0), "w", 4000, 4000);
  assert.deepEqual(timesAt(clock, 1), { w: 56000, b: 60000 });
});

test("a move that lands with the clock gone flags the mover", () => {
  const clock = recordMove(startClock("1|0", 0), "w", 61000, 61000);
  assert.equal(clock.flagged, "w");
  assert.deepEqual(timesAt(clock, 1), { w: 0, b: 60000 });
  assert.equal(clockActive(clock), false);
});

test("an increment can keep a player alive after a long think", () => {
  // 3|5: black has three minutes, spends all of it, and the increment is not
  // paid because the clock was already gone. a move made in time is paid.
  const clock = startClock("3|5", 0);
  const nearly = recordMove(clock, "w", 175000, 175000);
  assert.equal(nearly.flagged, null);
  // white had 180000, spent 175000, and gained 5000 back
  assert.deepEqual(timesAt(nearly, 1), { w: 10000, b: 180000 });
});

test("the live clock charges only the side to move, and only while live", () => {
  const clock = recordMove(startClock("5|2", 0), "w", 3000, 3000);
  // three seconds into black's turn
  assert.deepEqual(liveTimes(clock, 6000), { w: 299000, b: 297000 });
  // reviewing an earlier ply shows that ply's still clock, and charges nobody
  assert.deepEqual(liveTimes(clock, 6000, 0), { w: 300000, b: 300000 });
  // a clock that has fallen does not keep counting down
  const fallen = recordMove(startClock("1|0", 0), "w", 61000, 61000);
  assert.deepEqual(liveTimes(fallen, 120000), { w: 0, b: 60000 });
  // and a no-clock game never reports a negative
  assert.deepEqual(liveTimes(startClock("none"), 999999), { w: 0, b: 0 });
});

test("running out of time flags without waiting for a move", () => {
  const clock = startClock("1|0", 0);
  // white still has time at 59 seconds
  assert.equal(flagIfExpired(clock, 59000).flagged, null);
  // and has none at 61
  assert.equal(flagIfExpired(clock, 61000).flagged, "w");
  // once white has moved it is black's turn, and black is the one who can fall
  const moved = recordMove(clock, "w", 1000, 1000);
  assert.equal(flagIfExpired(moved, 61000, 1).flagged, "b");
  // a reviewed earlier ply cannot fall, because the game is not being played
  // from there
  assert.equal(flagIfExpired(moved, 61000, 0).flagged, null);
  // a no-clock game never flags
  assert.equal(flagIfExpired(startClock("none"), 999999).flagged, null);
});

test("an undo takes the ply's time back with it", () => {
  const clock = recordMove(startClock("5|2", 0), "w", 3000, 3000);
  const back = undoPly(clock, 5000);
  assert.equal(back.perPly.length, 1);
  assert.deepEqual(timesAt(back, 0), { w: 300000, b: 300000 });
  assert.equal(back.since, 5000);
  // undoing the opening does nothing at all
  assert.equal(undoPly(startClock("5|2", 0)).perPly.length, 1);
  // and an undo after a flag fall clears the fall
  const fallen = recordMove(startClock("1|0", 0), "w", 61000, 61000);
  assert.equal(undoPly(fallen).flagged, null);
});

test("a practice undo takes back both plies and their snapshots", () => {
  // white moves, the bot replies, white moves again: three plies, four clocks
  let clock = startClock("5|2", 0);
  clock = recordMove(clock, "w", 1000, 1000);
  clock = recordMove(clock, "b", 1000, 2000);
  clock = recordMove(clock, "w", 1000, 3000);
  assert.equal(clock.perPly.length, 4);
  // a practice undo rewinds to ply 1, so the bot's reply and white's second
  // move both go, and the clock matches the two positions left
  const cut = truncateClock(clock, 1, 4000);
  assert.equal(cut.perPly.length, 2);
  assert.equal(clockPly(cut), 1);
  assert.equal(cut.since, 4000);
  // cutting to the opening keeps exactly the first snapshot
  assert.equal(truncateClock(clock, 0, 4000).perPly.length, 1);
  // cutting to a length that is already there only re-anchors the clock
  const same = truncateClock(clock, 3, 5000);
  assert.equal(same.perPly.length, 4);
  assert.equal(same.since, 5000);
});
