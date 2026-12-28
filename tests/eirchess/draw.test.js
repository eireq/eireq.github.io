// The draw book is pure: it reads a list of positions and says which draw, if
// any, is standing. These tests pin the four of them, the position key that
// makes repetition honest, and the one ordering rule that matters — a game
// that is already over cannot be claimed again.
import test from "node:test";
import assert from "node:assert/strict";
import {
  FIFTY_MOVE_PLIES,
  FIVEFOLD,
  THREEFOLD,
  automaticDraw,
  claimableRepetition,
  insufficientMaterial,
  positionKey,
  repetitionCount,
} from "../../src/eirchess/draw.js";
import {
  applyMove,
  legalMoves,
  makePosition,
  startPosition,
} from "../../src/eirchess/logic.js";

// two kings and two knights: a live game (so not a dead position) in which
// every piece can shuffle quietly for as long as a test needs
function shuffleBoard(halfmove = 0, turn = "w") {
  return makePosition(
    [
      ["f1", "w", "king"],
      ["f10", "b", "king"],
      ["c3", "w", "knight"],
      ["c8", "b", "knight"],
    ],
    turn,
    { halfmove },
  );
}

// replay a list of { from, to } through the real engine
function playAll(pos, moves) {
  const positions = [pos];
  let current = pos;
  for (const move of moves) {
    const legal = legalMoves(current).find(
      (candidate) => candidate.from === move.from && candidate.to === move.to,
    );
    assert.ok(legal, `expected ${move.from}-${move.to} to be legal`);
    current = applyMove(current, legal);
    positions.push(current);
  }
  return positions;
}

// knights out and back: four quiet plies that return to the same position
const KNIGHT_CYCLE = [
  { from: "c3", to: "d5" },
  { from: "c8", to: "d6" },
  { from: "d5", to: "c3" },
  { from: "d6", to: "c8" },
];

test("the fifty-move clock starts at zero and only a capture or a pawn move resets it", () => {
  const start = startPosition();
  assert.equal(start.halfmove, 0);

  // a knight out and a knight back are two quiet plies
  const quiet = playAll(start, [
    { from: "c2", to: "d4" },
    { from: "c9", to: "d7" },
  ]);
  assert.equal(quiet.at(-1).halfmove, 2);

  // a pawn move puts it back to zero
  const withPawn = playAll(quiet.at(-1), [{ from: "e3", to: "e4" }]);
  assert.equal(withPawn.at(-1).halfmove, 0);
});

test("a capture resets the fifty-move clock", () => {
  const pos = makePosition(
    [
      ["f1", "w", "king"],
      ["f10", "b", "king"],
      ["e4", "w", "rook"],
      ["e6", "b", "rook"],
    ],
    "w",
    { halfmove: 40 },
  );
  const capture = legalMoves(pos).find((move) => move.from === "e4" && move.to === "e6");
  assert.ok(capture, "the rooks must be able to meet");
  assert.equal(applyMove(pos, capture).halfmove, 0);
});

test("fifty quiet plies end the game automatically", () => {
  const quiet = playAll(shuffleBoard(), KNIGHT_CYCLE.slice(0, 2));
  assert.equal(quiet.at(-1).halfmove, 2);
  assert.equal(automaticDraw(quiet), null);

  // one quiet ply short of the rule is still a live game
  const nearly = playAll(shuffleBoard(98), [{ from: "c3", to: "d5" }]);
  assert.equal(nearly.at(-1).halfmove, 99);
  assert.equal(automaticDraw(nearly), null, "99 plies is not yet fifty moves each");

  // the hundredth quiet ply ends it
  const over = playAll(shuffleBoard(99), [{ from: "c3", to: "d5" }]);
  assert.equal(over.at(-1).halfmove, FIFTY_MOVE_PLIES);
  assert.deepEqual(automaticDraw(over), { type: "fifty", count: FIFTY_MOVE_PLIES });
});

test("a position that repeats is counted, and the count is per position", () => {
  const positions = playAll(shuffleBoard(), KNIGHT_CYCLE);
  // the opening position has now stood twice: at the start and at the end
  assert.equal(repetitionCount(positions), 2);
  assert.equal(repetitionCount(positions, 0), 1);
  assert.equal(claimableRepetition(positions), 0, "two is not yet three");
});

test("threefold is claimable and fivefold ends the game on its own", () => {
  // two cycles: the opening position has stood three times, and the game is
  // standing on it again
  const threefold = playAll(shuffleBoard(), [...KNIGHT_CYCLE, ...KNIGHT_CYCLE]);
  assert.equal(repetitionCount(threefold), THREEFOLD);
  assert.equal(claimableRepetition(threefold), THREEFOLD);
  assert.equal(automaticDraw(threefold), null, "threefold is claimed, never automatic");

  // four cycles: the position has stood five times
  const fivefold = playAll(shuffleBoard(), [
    ...KNIGHT_CYCLE, ...KNIGHT_CYCLE, ...KNIGHT_CYCLE, ...KNIGHT_CYCLE,
  ]);
  assert.equal(repetitionCount(fivefold), FIVEFOLD);
  assert.deepEqual(automaticDraw(fivefold), { type: "fivefold", count: FIVEFOLD });
  // and it is no longer claimable, because it already ended the game
  assert.equal(claimableRepetition(fivefold), 0);
});

test("the position key ignores the move counter but honours turn and castling", () => {
  const base = shuffleBoard();
  const same = shuffleBoard(77);
  assert.equal(positionKey(base), positionKey(same), "the counter is not part of a position");

  const flipped = shuffleBoard(0, "b");
  assert.notEqual(positionKey(base), positionKey(flipped), "the side to move matters");

  const castling = shuffleBoard();
  castling.castle.w.queen = true;
  assert.notEqual(positionKey(base), positionKey(castling), "castling rights matter");
});

test("an en passant square only counts while the capture can be played", () => {
  // a white pawn on e5 with a black pawn that has just zoomed e8-e6: exd6 e.p.
  // is on, so d6 belongs to the position
  const board = [
    ["f1", "w", "king"],
    ["f10", "b", "king"],
    ["e5", "w", "pawn"],
    ["e6", "b", "pawn"],
  ];
  const withoutEp = makePosition(board, "w");
  const live = makePosition(board, "w", { epTargets: [{ square: "d6", victim: "e6" }] });
  assert.notEqual(positionKey(live), positionKey(withoutEp));

  // the same board with an en passant square nobody can use is the same position
  const stale = makePosition(board, "w", { epTargets: [{ square: "a6", victim: "a6" }] });
  assert.equal(positionKey(stale), positionKey(withoutEp));

  // and so is a real en passant right on the other side's turn, when the
  // capturing pawn no longer has a move
  const otherTurn = makePosition(board, "b", { epTargets: [{ square: "d6", victim: "e6" }] });
  const otherTurnPlain = makePosition(board, "b");
  assert.equal(positionKey(otherTurn), positionKey(otherTurnPlain));
});

test("only kings on the board is a dead position", () => {
  const bare = makePosition([["f1", "w", "king"], ["f10", "b", "king"]], "w");
  assert.equal(insufficientMaterial(bare), true);

  // one stray piece is enough to keep the game alive, even a warden that
  // cannot capture
  const warden = makePosition(
    [
      ["f1", "w", "king"],
      ["f10", "b", "king"],
      ["e5", "w", "trafficWarden"],
    ],
    "w",
  );
  assert.equal(insufficientMaterial(warden), false);
  assert.equal(automaticDraw([warden]), null);
});

test("bare kings end the game before the fifty-move clock does", () => {
  const bare = makePosition(
    [["f1", "w", "king"], ["f10", "b", "king"]],
    "w",
    { halfmove: FIFTY_MOVE_PLIES },
  );
  // both conditions are true; the dead position is the more honest reason
  assert.deepEqual(automaticDraw([bare]), { type: "material", count: 0 });
});

test("the draw book never invents a draw out of a live game", () => {
  assert.equal(automaticDraw([startPosition()]), null);
  assert.equal(claimableRepetition([startPosition()]), 0);
  assert.equal(automaticDraw([]), null);
  assert.equal(claimableRepetition([]), 0);
});
