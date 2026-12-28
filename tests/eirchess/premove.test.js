// Eirchess premoves.
//
// A premove is queued against a position that does not exist yet, so the cases
// that matter are the ones where the opponent's reply makes it illegal. These
// tests play real moves on the real 12x10 board and check what the queue does
// with the position that actually arrives.
import test from "node:test";
import assert from "node:assert/strict";

import { applyMove, legalMoves, makePosition, startPosition } from "../../src/eirchess/logic.js";
import {
  canQueuePremove,
  makePremove,
  premoveAllowed,
  premoveSquares,
  prunePremove,
  resolvePremove,
} from "../../src/eirchess/premove.js";

function play(position, from, to) {
  const move = legalMoves(position).find(
    (candidate) => candidate.from === from && candidate.to === to,
  );
  assert.ok(move, `no legal move ${from}-${to}`);
  return applyMove(position, move);
}

test("a premove is just the two squares", () => {
  assert.deepEqual(makePremove("e8", "e6"), { from: "e8", to: "e6" });
  assert.equal(makePremove("e8", "e8"), null, "no move to where it already is");
  assert.equal(makePremove("", "e6"), null);
  assert.equal(makePremove("e8"), null);
  assert.equal(makePremove(null, "e6"), null);
  assert.equal(makePremove(42, "e6"), null);
});

test("a premove is checked against the position that actually arrives", () => {
  const start = startPosition();
  const queued = makePremove("e8", "e6");
  // white has not moved yet, so black has no turn to queue against
  assert.equal(premoveAllowed(start, queued), false);

  const afterWhite = play(start, "e3", "e5");
  assert.equal(afterWhite.turn, "b");
  assert.equal(premoveAllowed(afterWhite, queued), true);
});

test("a premove that the opponent's move invalidated is refused", () => {
  const start = startPosition();
  const queued = makePremove("e8", "e6");

  // white steps a pawn onto e5; that is not on the e8-e6 path, so the two-step
  // is still available and the premove survives
  const alongside = play(start, "e3", "e5");
  assert.equal(premoveAllowed(alongside, queued), true);

  // now the case that matters: white puts a piece on e6, the premove's target
  const blocked = makePosition(
    [
      ["f10", "b", "king"],
      ["e8", "b", "pawn"],
      ["e6", "w", "bishop"],
      ["f1", "w", "king"],
    ],
    "b",
  );
  assert.equal(blocked.board.e6?.side, "w");
  assert.equal(premoveAllowed(blocked, queued), false, "the target square is taken");
  assert.equal(resolvePremove(blocked, queued), null);

  // the pawn's single step is a different premove, and it still works
  assert.equal(premoveAllowed(blocked, makePremove("e8", "e7")), true);

  // a piece on e7 blocks the two-step as well
  const pinned = makePosition(
    [
      ["f10", "b", "king"],
      ["e8", "b", "pawn"],
      ["e7", "w", "bishop"],
      ["f1", "w", "king"],
    ],
    "b",
  );
  assert.equal(premoveAllowed(pinned, queued), false, "the path is blocked");
  assert.equal(premoveAllowed(pinned, makePremove("e8", "e7")), false, "the step is blocked too");
});

test("a premove is refused when it is not the queued side's turn", () => {
  // white moves, black answers; now it is white's turn and black's premove is
  // for a turn that has passed
  const afterWhite = play(startPosition(), "e3", "e5");
  const afterBlack = play(afterWhite, "e8", "e6");
  assert.equal(afterBlack.turn, "w");
  assert.equal(premoveAllowed(afterBlack, makePremove("e8", "e6")), false);
  assert.equal(prunePremove(afterBlack, makePremove("e8", "e6")), null);
});

test("resolving a premove returns a real legal move", () => {
  const afterWhite = play(startPosition(), "e3", "e5");
  const move = resolvePremove(afterWhite, makePremove("e8", "e6"));
  assert.ok(move);
  assert.equal(move.from, "e8");
  assert.equal(move.to, "e6");
  assert.equal(move.kind, "pawn");
  assert.equal(resolvePremove(afterWhite, makePremove("e8", "e9")), null);
  assert.equal(resolvePremove(null, makePremove("e8", "e6")), null);
});

test("a premove is only for the side that is waiting, in a live game", () => {
  const waiting = { online: true, myTurn: false, reviewing: false, over: false, seat: "b" };
  assert.equal(canQueuePremove(waiting), true);
  assert.equal(canQueuePremove({ ...waiting, online: false }), false, "hotseat has nobody to wait for");
  assert.equal(canQueuePremove({ ...waiting, myTurn: true }), false, "it is your turn");
  assert.equal(canQueuePremove({ ...waiting, reviewing: true }), false, "a review is not a game");
  assert.equal(canQueuePremove({ ...waiting, over: true }), false, "the game is done");
  assert.equal(canQueuePremove({ ...waiting, seat: null }), false, "a spectator cannot move");
});

test("a stale premove is dropped, a live one is kept", () => {
  const queued = makePremove("e8", "e6");
  assert.equal(prunePremove(startPosition(), queued), null, "black is not to move yet");
  const afterWhite = play(startPosition(), "e3", "e5");
  assert.deepEqual(prunePremove(afterWhite, queued), queued);
  assert.equal(prunePremove(afterWhite, null), null);
});

test("the board can highlight the queued squares", () => {
  assert.deepEqual(premoveSquares(makePremove("e8", "e6")), ["e8", "e6"]);
  assert.deepEqual(premoveSquares(null), []);
  // half entered: the piece is picked up but no target yet
  assert.deepEqual(premoveSquares({ from: "e8", to: null }), ["e8"]);
});
