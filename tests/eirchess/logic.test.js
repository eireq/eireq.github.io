import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  applyMove,
  frozenAt,
  legalMoves,
  makePosition,
  movesFrom,
  notation,
  startPosition,
} from "../../src/eirchess/logic.js";

test("starting position matches the full illustrated 12 by 10 setup", () => {
  const position = startPosition();
  assert.equal(Object.keys(position.board).length, 60);
  assert.equal(
    Object.values(position.board).filter((piece) => piece.side === "w").length,
    28,
  );
  assert.equal(
    Object.values(position.board).filter((piece) => piece.side === "b").length,
    28,
  );
  assert.equal(position.board.g1.kind, "king");
  assert.equal(position.board.h1.kind, "prince");
  assert.equal(position.board.i1.kind, "chancellor");
  assert.equal(position.board.a2.kind, "dummy");
  assert.equal(position.board.f5, undefined);
});

test("a first-move pawn zoom records every skipped en-passant square", () => {
  const position = makePosition([
    ["g1", "w", "king"],
    ["g10", "b", "king"],
    ["d3", "w", "pawn"],
    ["e5", "b", "pawn"],
  ]);
  const zoom = movesFrom(position, "d3").find((move) => move.to === "d6");
  assert.ok(zoom);
  const afterZoom = applyMove(position, zoom);
  const enPassant = movesFrom(afterZoom, "e5").find((move) => move.to === "d4");
  assert.equal(enPassant?.enPassant, "d6");
  const afterCapture = applyMove(afterZoom, enPassant);
  assert.equal(notation(afterZoom, enPassant, afterCapture), "exd4 e.p.");
  assert.equal(afterCapture.board.d6, undefined);
  assert.equal(afterCapture.board.d4.kind, "pawn");
});

test("back-rank promotions offer every non-royal piece", () => {
  const position = makePosition([
    ["g1", "w", "king"],
    ["g10", "b", "king"],
    ["c9", "w", "pawn"],
  ]);
  const promotions = movesFrom(position, "c9").filter((move) => move.to === "c10");
  assert.equal(promotions.length, 16);
  assert.ok(promotions.some((move) => move.promotion === "amazon"));
  assert.ok(!promotions.some((move) => move.promotion === "king"));
});

test("accepting a Coupon promotes the pawn and consumes that tile", () => {
  const position = makePosition([
    ["g1", "w", "king"],
    ["g10", "b", "king"],
    ["f4", "w", "pawn"],
  ]);
  const couponMove = movesFrom(position, "f4").find((move) => move.to === "f5");
  assert.equal(couponMove?.coupon, true);
  const after = applyMove(position, couponMove, { couponPromotion: "camel" });
  assert.equal(after.board.f5.kind, "camel");
  assert.equal(after.coupons.f5, false);
});

test("the Immobilizer freezes adjacent enemies and cannot capture", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["e5", "w", "immobilizer"],
    ["f6", "b", "pawn"],
  ]);
  assert.equal(movesFrom(position, "f6").length, 0);
  assert.ok(!movesFrom(position, "e5").some((move) => move.to === "f6"));
});

test("castling moves the correct partner with the King", () => {  const position = makePosition(
    [
      ["g1", "w", "king"],
      ["a1", "w", "rook"],
      ["i1", "w", "chancellor"],
      ["g10", "b", "king"],
    ],
    "w",
    {
      castle: {
        w: { queen: true, king: true },
        b: { queen: false, king: false },
      },
    },
  );
  const castles = movesFrom(position, "g1").filter((move) => move.castle);
  assert.deepEqual(
    castles.map((move) => move.castle).sort(),
    ["king", "queen"],
  );

  const escort = castles.find((move) => move.castle === "king");
  const afterEscort = applyMove(position, escort);
  assert.equal(afterEscort.board.i1.kind, "king");
  assert.equal(afterEscort.board.h1.kind, "chancellor");

  const queenside = castles.find((move) => move.castle === "queen");
  const afterQueenside = applyMove(position, queenside);
  assert.equal(afterQueenside.board.d1.kind, "king");
  assert.equal(afterQueenside.board.e1.kind, "rook");
});

test("a King cannot move into a Rook line", () => {
  const position = makePosition([
    ["g1", "w", "king"],
    ["a10", "b", "king"],
    ["g8", "b", "rook"],
  ]);
  assert.ok(!movesFrom(position, "g1").some((move) => move.to === "g2"));
  assert.equal(analyze(position).type, "play");
});

test("the Grasshopper lands just beyond its first hurdle", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "grasshopper"],
    ["d3", "n", "dummy"],
  ]);
  assert.ok(movesFrom(position, "d1").some((move) => move.to === "d4"));
  assert.ok(!movesFrom(position, "d1").some((move) => move.to === "d5"));
});

test("the Catapult hops one diagonal hurdle, then slides", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "catapult"],
    ["f3", "n", "dummy"],
    ["i6", "b", "pawn"],
  ]);
  const moves = movesFrom(position, "d1");
  assert.ok(moves.some((move) => move.to === "g4"));
  assert.ok(moves.some((move) => move.to === "i6" && move.capture));
  assert.ok(!moves.some((move) => move.to === "f3"));
});

test("the Prince leaps to any other square within five by five, over blockers", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["f5", "w", "prince"],
    ["f6", "n", "dummy"],
  ]);
  const moves = movesFrom(position, "f5");
  assert.equal(moves.length, 23);
  assert.ok(moves.some((move) => move.to === "h7"));
  assert.ok(!moves.some((move) => move.to === "f6"));
});

test("the Nightrider repeats one Knight vector until blocked", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["b2", "w", "nightrider"],
    ["f4", "b", "pawn"],
  ]);
  const moves = movesFrom(position, "b2");
  assert.ok(moves.some((move) => move.to === "d3"));
  assert.ok(moves.some((move) => move.to === "f4" && move.capture));
  assert.ok(!moves.some((move) => move.to === "h5"));
});

test("a position with no legal moves is reported as mate or freeze", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["b2", "b", "immobilizer"],
    ["l10", "b", "king"],
  ]);
  assert.equal(legalMoves(position).length, 0);
  assert.equal(analyze(position).type, "stalemate");
});

test("castling is written C-K and C-Q", () => {
  const position = makePosition(
    [
      ["g1", "w", "king"],
      ["a1", "w", "rook"],
      ["i1", "w", "chancellor"],
      ["g10", "b", "king"],
    ],
    "w",
    {
      castle: {
        w: { queen: true, king: true },
        b: { queen: false, king: false },
      },
    },
  );
  const castles = movesFrom(position, "g1").filter((move) => move.castle);
  const escort = castles.find((move) => move.castle === "king");
  const queenside = castles.find((move) => move.castle === "queen");
  assert.equal(notation(position, escort, applyMove(position, escort)), "C-K");
  assert.equal(notation(position, queenside, applyMove(position, queenside)), "C-Q");
});

test("a frozen partner blocks castling", () => {
  const position = makePosition(
    [
      ["g1", "w", "king"],
      ["a1", "w", "rook"],
      ["i1", "w", "chancellor"],
      ["i2", "b", "immobilizer"],
      ["g10", "b", "king"],
    ],
    "w",
    {
      castle: {
        w: { queen: true, king: true },
        b: { queen: false, king: false },
      },
    },
  );
  assert.equal(frozenAt(position, "i1"), true);
  const castles = movesFrom(position, "g1").filter((move) => move.castle);
  assert.deepEqual(
    castles.map((move) => move.castle),
    ["queen"],
  );
});

test("identical pieces are disambiguated by the shortest unique origin", () => {
  const fileOnly = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["b2", "w", "knight"],
    ["f2", "w", "knight"],
  ]);
  const knightMove = movesFrom(fileOnly, "b2").find((move) => move.to === "d3");
  assert.equal(notation(fileOnly, knightMove, applyMove(fileOnly, knightMove)), "Hbd3");

  const rankOnly = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["b2", "w", "knight"],
    ["b4", "w", "knight"],
  ]);
  const stacked = movesFrom(rankOnly, "b2").find((move) => move.to === "d3");
  assert.equal(notation(rankOnly, stacked, applyMove(rankOnly, stacked)), "H2d3");
});

test("a position with no legal moves and no check is an immobilization win", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["b2", "b", "immobilizer"],
    ["l10", "b", "king"],
  ]);
  const move = makePosition([
    ["a1", "w", "king"],
    ["c2", "b", "immobilizer"],
    ["l10", "b", "king"],
  ], "b");
  const freeze = movesFrom(move, "c2").find((candidate) => candidate.to === "b2");
  assert.ok(freeze);
  assert.equal(notation(move, freeze, applyMove(move, freeze)), "*b2‡");
  assert.equal(analyze(position).type, "stalemate");
});

test("a frozen immobilizer does not freeze other pieces", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["e5", "w", "immobilizer"],
    ["e6", "b", "immobilizer"],
    ["g8", "b", "pawn"],
  ]);
  assert.equal(frozenAt(position, "e6"), true);
  assert.equal(frozenAt(position, "g8"), false);
  assert.equal(frozenAt(position, "e5"), true);
});

test("a frozen piece cannot be used as a hopper hurdle", () => {
  const pieces = [
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "grasshopper"],
    ["d3", "b", "pawn"],
  ];
  const frozen = makePosition([...pieces, ["c2", "w", "immobilizer"]]);
  assert.equal(frozenAt(frozen, "d3"), true);
  // the frozen pawn on d3 is an obstacle, not a hurdle
  assert.ok(!movesFrom(frozen, "d1").some((move) => move.to === "d4"));

  const thawed = makePosition(pieces);
  assert.equal(frozenAt(thawed, "d3"), false);
  assert.ok(movesFrom(thawed, "d1").some((move) => move.to === "d4"));
});