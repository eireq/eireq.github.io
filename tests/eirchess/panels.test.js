// The player panels read their hauls off the move list, not off a roster diff,
// so these tests pin the cases where the two disagree: a promotion adds a piece
// without anybody capturing one, an en passant capture takes a piece that never
// stood on the target square, and a game in review shows the material as it
// stood at the move on screen.
import test from "node:test";
import assert from "node:assert/strict";

import { applyMove, legalMoves, makePosition, startPosition } from "../../src/eirchess/logic.js";
import {
  formatMaterial,
  materialBalance,
  materialEdge,
  sideCaptures,
} from "../../src/eirchess/panels.js";

// a small harness: play moves by from/to and keep the positions the view keeps
function game(start = startPosition()) {
  const positions = [start];
  const moves = [];
  function play(from, to, options = {}) {
    const before = positions.at(-1);
    const move = legalMoves(before).find(
      (candidate) =>
        candidate.from === from &&
        candidate.to === to &&
        (options.promotion ? candidate.promotion === options.promotion : !candidate.promotion),
    );
    assert.ok(move, `no legal move ${from}-${to}${options.promotion ? `=${options.promotion}` : ""}`);
    const after = applyMove(before, move);
    moves.push({ move, text: "" });
    positions.push(after);
    return move;
  }
  return { positions, moves, play };
}

test("nothing is captured in the opening", () => {
  const { positions, moves, play } = game();
  play("e3", "e5");
  play("h8", "h6");
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(haul.w, []);
  assert.deepEqual(haul.b, []);
  assert.deepEqual(materialBalance(haul), { w: 0, b: 0, diff: 0 });
});

test("a capture goes on the mover's plate, not the loser's", () => {
  const { positions, moves, play } = game();
  play("e3", "e5");
  play("h8", "h6");
  play("e5", "e6");
  play("h6", "h5");
  play("e6", "e7");
  play("h5", "h4");
  play("e7", "d8");
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(haul.w, [{ kind: "pawn", side: "b" }]);
  assert.deepEqual(haul.b, []);
  assert.deepEqual(materialBalance(haul), { w: 1, b: 0, diff: 1 });
  assert.equal(materialEdge(haul, "w"), 1);
  assert.equal(materialEdge(haul, "b"), 0, "the side that is behind shows no lead");
});

test("an en passant capture takes the pawn beside the square, not on it", () => {
  // a white pawn on f6, a black pawn that zooms e8-e6 past the square it
  // passed, so f6xe7 takes a piece that never stood on e7
  const pos = makePosition(
    [
      ["g1", "w", "king"],
      ["g10", "b", "king"],
      ["f6", "w", "pawn"],
      ["e8", "b", "pawn"],
    ],
    "b",
  );
  const { positions, moves, play } = game(pos);
  play("e8", "e6");
  play("f6", "e7");
  const move = moves.at(-1).move;
  assert.equal(move.enPassant, "e6", "the capture must be marked as en passant");
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(haul.w, [{ kind: "pawn", side: "b" }]);
  assert.deepEqual(materialBalance(haul), { w: 1, b: 0, diff: 1 });
});

test("a promotion does not invent a captured pawn", () => {
  const pos = makePosition(
    [
      ["g1", "w", "king"],
      ["g10", "b", "king"],
      ["e9", "w", "pawn"],
    ],
    "w",
  );
  const { positions, moves, play } = game(pos);
  play("e9", "e10", { promotion: "queen" });
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(haul.w, [], "the pawn left the board by promoting, not by being taken");
  assert.deepEqual(haul.b, []);
  assert.equal(materialBalance(haul).diff, 0);
});

test("the haul follows the move on screen while a game is being reviewed", () => {
  const { positions, moves, play } = game();
  play("e3", "e5");
  play("h8", "h6");
  play("e5", "e6");
  play("h6", "h5");
  play("e6", "e7");
  play("h5", "h4");
  play("e7", "d8");
  assert.deepEqual(sideCaptures(positions, moves, 6).w, [], "before the capture");
  assert.deepEqual(sideCaptures(positions, moves, 7).w, [{ kind: "pawn", side: "b" }]);
  // a ply past the end, or a negative one, is clamped rather than throwing
  assert.deepEqual(sideCaptures(positions, moves, 99).w, [{ kind: "pawn", side: "b" }]);
  assert.deepEqual(sideCaptures(positions, moves, -1).w, []);
});

test("the haul is sorted by value, so the scary pieces read first", () => {
  const positions = [
    {
      board: {
        e3: { kind: "rook", side: "w" },
        e6: { kind: "pawn", side: "b" },
      },
    },
    {
      board: {
        e6: { kind: "rook", side: "w" },
        f6: { kind: "queen", side: "b" },
      },
    },
  ];
  const moves = [
    { move: { from: "e3", to: "e6" } },
    { move: { from: "e6", to: "f6" } },
  ];
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(
    haul.w.map((piece) => piece.kind),
    ["queen", "pawn"],
    "the queen must come before the pawn",
  );
  assert.equal(materialBalance(haul).diff, 10);
});

test("a move with no piece on its from-square is skipped, not crashed on", () => {
  const positions = [{ board: { a1: { kind: "queen", side: "b" } } }];
  const moves = [{ move: { from: "x", to: "a1" } }];
  assert.deepEqual(sideCaptures(positions, moves).w, []);
});

test("a neutral stone is nobody's capture", () => {
  const positions = [
    {
      board: {
        e3: { kind: "rook", side: "w" },
        e6: { kind: "dummy", side: "n" },
      },
    },
  ];
  const moves = [{ move: { from: "e3", to: "e6" } }];
  const haul = sideCaptures(positions, moves);
  assert.deepEqual(haul.w, []);
  assert.deepEqual(haul.b, []);
});

test("material points print without trailing zeros", () => {
  assert.equal(formatMaterial(3), "3");
  assert.equal(formatMaterial(2.5), "2.5");
  assert.equal(formatMaterial(4.75), "4.75");
  assert.equal(formatMaterial(0), "0");
  assert.equal(formatMaterial(undefined), "0");
});

test("both plates can show a lead only when the material is uneven", () => {
  const haul = { w: [{ kind: "bishop", side: "b" }], b: [] };
  assert.equal(materialEdge(haul, "w"), 3);
  assert.equal(materialEdge(haul, "b"), 0);
  const even = { w: [], b: [] };
  assert.equal(materialEdge(even, "w"), 0);
  assert.equal(materialEdge(even, "b"), 0);
});
