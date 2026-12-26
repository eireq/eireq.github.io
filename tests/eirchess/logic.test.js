import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  applyMove,
  COUPON_KINDS,
  frozenAt,
  glyphFor,
  legalMoves,
  makePosition,
  movesFrom,
  notation,
  PIECE_GLYPHS,
  PROMOTION_KINDS,
  startPosition,
} from "../../src/eirchess/logic.js";

test("starting position matches the splat v1.5 setup", () => {
  const position = startPosition();
  assert.equal(Object.keys(position.board).length, 64);
  assert.equal(
    Object.values(position.board).filter((piece) => piece.side === "w").length,
    30,
  );
  assert.equal(
    Object.values(position.board).filter((piece) => piece.side === "b").length,
    30,
  );

  // royal rank, a to l
  const royal = [
    "rook", "ninja", "klezmerGuy", "leoXiv", "trafficWarden", "queen",
    "king", "sumoGuy", "andres", "frog", "bishop", "taxCollector",
  ];
  const files = "abcdefghijkl";
  royal.forEach((kind, index) => {
    assert.equal(position.board[`${files[index]}1`].kind, kind, `${files[index]}1`);
    assert.equal(position.board[`${files[index]}10`].kind, kind, `${files[index]}10`);
  });

  // v1.9 vanguard: two Knights plus Crab, Duplantis, Cicada and Fake Horse
  assert.equal(position.board.c2.kind, "knight");
  assert.equal(position.board.e2.kind, "crab");
  assert.equal(position.board.f2.kind, "duplantis");
  assert.equal(position.board.g2.kind, "cicada");
  assert.equal(position.board.h2.kind, "fakeHorse");
  assert.equal(position.board.j2.kind, "knight");
  assert.equal(position.board.b2, undefined);
  assert.equal(position.board.k2, undefined);

  // dummies are neutral and sit on the four corners of the vanguard
  for (const square of ["a2", "l2", "a9", "l9"]) {
    assert.equal(position.board[square].kind, "dummy");
    assert.equal(position.board[square].side, "n");
  }
  assert.equal(position.board.f5, undefined);
});

test("the two Knights sit symmetrically on the vanguard rank", () => {
  const position = startPosition();
  // the axis falls between the f and g files, so c and j are the mirror pair
  for (const [left, right] of [["c", "j"]]) {
    assert.equal(position.board[`${left}2`].kind, "knight");
    assert.equal(position.board[`${right}2`].kind, "knight");
  }
  // the four middle pieces read left to right: crab, duplantis, cicada, fake horse
  assert.deepEqual(
    ["e", "f", "g", "h"].map((file) => position.board[`${file}2`].kind),
    ["crab", "duplantis", "cicada", "fakeHorse"],
  );
  // and the black vanguard mirrors the white one by rank
  for (const file of "abcdefghijkl") {
    assert.equal(
      position.board[`${file}9`]?.kind,
      position.board[`${file}2`]?.kind,
      `${file}9 vs ${file}2`,
    );
  }
});

test("the v1.9 board string round-trips through the glyph table", () => {
  const position = startPosition();
  const rank = (number) =>
    "abcdefghijkl"
      .split("")
      .map((file) => {
        const piece = position.board[`${file}${number}`];
        if (!piece) {
          if (file === "f" && number === 5) return "O";
          if (file === "g" && number === 6) return "O";
          return ".";
        }
        if (piece.side === "n") return "X";
        return glyphFor(piece.kind, piece.side);
      })
      .join("");

  assert.equal(rank(10), "rnev+qkoagbt");
  assert.equal(rank(9), "X.h.cdim.h.X");
  assert.equal(rank(2), "X.H.CDIM.H.X");
  assert.equal(rank(1), "R~!%*QK@&^BT");
});

test("every piece has a collision-free glyph pair", () => {
  const seen = new Map();
  for (const [kind, [white, black]] of Object.entries(PIECE_GLYPHS)) {
    if (kind === "dummy") continue;
    for (const glyph of [white, black]) {
      assert.ok(!seen.has(glyph), `${kind} reuses ${glyph} from ${seen.get(glyph)}`);
      seen.set(glyph, kind);
    }
  }
  assert.equal(PIECE_GLYPHS.dummy[0], "X");
  assert.equal(PIECE_GLYPHS.knight[0], "H");
  assert.equal(PIECE_GLYPHS.cicada[0], "I");
});

test("the Shorty is retired in v1.9", () => {
  assert.ok(!("shorty" in PIECE_GLYPHS));
  assert.ok(!PROMOTION_KINDS.includes("shorty"));
  assert.ok(!COUPON_KINDS.includes("shorty"));
  const position = startPosition();
  assert.ok(!Object.values(position.board).some((piece) => piece.kind === "shorty"));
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
  assert.equal(promotions.length, PROMOTION_KINDS.length);
  assert.ok(promotions.some((move) => move.promotion === "taxCollector"));
  assert.ok(promotions.some((move) => move.promotion === "knight"));
  assert.ok(!promotions.some((move) => move.promotion === "king"));
  assert.ok(!promotions.some((move) => move.promotion === "dummy"));
});

test("accepting a Coupon promotes the pawn and consumes that tile", () => {
  const position = makePosition([
    ["g1", "w", "king"],
    ["g10", "b", "king"],
    ["f4", "w", "pawn"],
  ]);
  const couponMove = movesFrom(position, "f4").find((move) => move.to === "f5");
  assert.equal(couponMove?.coupon, true);
  const after = applyMove(position, couponMove, { couponPromotion: "duplantis" });
  assert.equal(after.board.f5.kind, "duplantis");
  assert.equal(after.coupons.f5, false);
});

test("coupon promotions are knight, fake horse, duplantis, crab and cicada", () => {
  assert.deepEqual(COUPON_KINDS, ["knight", "fakeHorse", "duplantis", "crab", "cicada"]);
  const position = makePosition([
    ["g1", "w", "king"],
    ["g10", "b", "king"],
    ["g5", "w", "pawn"],
  ]);
  const couponMove = movesFrom(position, "g5").find((move) => move.to === "g6");
  for (const kind of COUPON_KINDS) {
    const after = applyMove(position, couponMove, { couponPromotion: kind });
    assert.equal(after.board.g6.kind, kind);
  }
  // a piece that is not a coupon option is refused
  const refused = applyMove(position, couponMove, { couponPromotion: "queen" });
  assert.equal(refused.board.g6.kind, "pawn");
  assert.equal(refused.coupons.g6, true);
});

test("the Traffic Warden freezes adjacent enemies and cannot capture", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["e5", "w", "trafficWarden"],
    ["f6", "b", "pawn"],
  ]);
  assert.equal(movesFrom(position, "f6").length, 0);
  assert.ok(!movesFrom(position, "e5").some((move) => move.to === "f6"));
});

test("castling moves the correct partner with the King", () => {
  const position = makePosition(
    [
      ["g1", "w", "king"],
      ["a1", "w", "rook"],
      ["i1", "w", "andres"],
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
  assert.equal(afterEscort.board.h1.kind, "andres");

  const queenside = castles.find((move) => move.castle === "queen");
  const afterQueenside = applyMove(position, queenside);
  assert.equal(afterQueenside.board.d1.kind, "king");
  assert.equal(afterQueenside.board.e1.kind, "rook");
});

test("the kingside escort needs Andres, not a generic partner", () => {
  const position = makePosition(
    [
      ["g1", "w", "king"],
      ["i1", "w", "rook"],
      ["g10", "b", "king"],
    ],
    "w",
    {
      castle: {
        w: { queen: false, king: true },
        b: { queen: false, king: false },
      },
    },
  );
  assert.equal(movesFrom(position, "g1").filter((move) => move.castle).length, 0);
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

test("the Frog lands just beyond its first hurdle", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "frog"],
    ["d3", "n", "dummy"],
  ]);
  assert.ok(movesFrom(position, "d1").some((move) => move.to === "d4"));
  assert.ok(!movesFrom(position, "d1").some((move) => move.to === "d5"));
});

test("the Klezmer Guy flies down its diagonals over any number of pieces", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "klezmerGuy"],
    ["e2", "w", "pawn"],
    ["f3", "n", "dummy"],
    ["g4", "b", "pawn"],
    ["i6", "b", "pawn"],
  ]);
  const moves = movesFrom(position, "d1");
  const targets = moves.map((move) => move.to);
  // no hurdle is needed at all: h5 is empty and four pieces away
  assert.ok(targets.includes("h5"));
  // every empty square on the diagonal is reachable, past friendly and enemy alike
  for (const square of ["h5", "j7", "k8", "l9", "c2", "b3", "a4"]) {
    assert.ok(targets.includes(square), square);
  }
  // enemy pieces beyond the crowd are captured, not blocked
  assert.ok(moves.some((move) => move.to === "g4" && move.capture));
  assert.ok(moves.some((move) => move.to === "i6" && move.capture));
  // own pieces and bollards are still off limits
  assert.ok(!targets.includes("e2"));
  assert.ok(!targets.includes("f3"));
  // it is a bishop: no orthogonal destinations at all
  assert.ok(!targets.includes("d2"));
  assert.ok(!targets.includes("c1"));
});

test("the Klezmer Guy still needs a diagonal to stand on", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["a5", "w", "klezmerGuy"],
  ]);
  const targets = movesFrom(position, "a5").map((move) => move.to).sort();
  // the long diagonal runs a5 to f10, and the short one to e1
  assert.deepEqual(targets, ["b4", "b6", "c3", "c7", "d2", "d8", "e1", "e9", "f10"]);
  // nothing orthogonal, ever
  assert.ok(!targets.includes("a6"));
  assert.ok(!targets.includes("b5"));
});

test("the Klezmer Guy flies over a frozen piece too", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["d1", "w", "klezmerGuy"],
    ["e2", "b", "pawn"],
    ["f1", "w", "trafficWarden"],
  ]);
  assert.equal(frozenAt(position, "e2"), true);
  const targets = movesFrom(position, "d1").map((move) => move.to);
  assert.ok(targets.includes("e2"));
  assert.ok(targets.includes("f3"));
});

test("the Sumo Guy leaps to any other square within five by five, over blockers", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["f5", "w", "sumoGuy"],
    ["f6", "n", "dummy"],
  ]);
  const moves = movesFrom(position, "f5");
  assert.equal(moves.length, 23);
  assert.ok(moves.some((move) => move.to === "h7"));
  assert.ok(!moves.some((move) => move.to === "f6"));
});

test("the Ninja repeats one Knight vector until blocked", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["b2", "w", "ninja"],
    ["f4", "b", "pawn"],
  ]);
  const moves = movesFrom(position, "b2");
  assert.ok(moves.some((move) => move.to === "d3"));
  assert.ok(moves.some((move) => move.to === "f4" && move.capture));
  assert.ok(!moves.some((move) => move.to === "h5"));
});

test("the vanguard leapers keep their leaps", () => {
  const leapers = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["b2", "w", "duplantis"],
    ["e2", "w", "crab"],
    ["h2", "w", "cicada"],
  ]);

  const duplantis = movesFrom(leapers, "b2").map((move) => move.to);
  assert.ok(duplantis.includes("d5"));
  assert.ok(duplantis.includes("e4"));

  const crab = movesFrom(leapers, "e2").map((move) => move.to).sort();
  assert.deepEqual(crab, ["d2", "e1", "e3", "f2"]);

  // v1.9: the cicada is the 1-square diagonal stepper
  const cicada = movesFrom(leapers, "h2").map((move) => move.to).sort();
  assert.deepEqual(cicada, ["g1", "g3", "i1", "i3"]);
});

test("the fake horse is the 3x1 leaper, the knight the 2x1", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["f5", "w", "fakeHorse"],
    ["b2", "w", "knight"],
  ]);
  const horse = movesFrom(position, "f5").map((move) => move.to).sort();
  assert.deepEqual(horse, ["c4", "c6", "e2", "e8", "g2", "g8", "i4", "i6"]);
  const knight = movesFrom(position, "b2").map((move) => move.to).sort();
  assert.deepEqual(knight, ["a4", "c4", "d1", "d3"]);
});

test("a position with no legal moves is reported as mate or freeze", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["b2", "b", "trafficWarden"],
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
      ["i1", "w", "andres"],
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
      ["i1", "w", "andres"],
      ["i2", "b", "trafficWarden"],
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
    ["b2", "b", "trafficWarden"],
    ["l10", "b", "king"],
  ]);
  const move = makePosition([
    ["a1", "w", "king"],
    ["c2", "b", "trafficWarden"],
    ["l10", "b", "king"],
  ], "b");
  const freeze = movesFrom(move, "c2").find((candidate) => candidate.to === "b2");
  assert.ok(freeze);
  assert.equal(notation(move, freeze, applyMove(move, freeze)), "*b2‡");
  assert.equal(analyze(position).type, "stalemate");
});

test("a frozen Traffic Warden does not freeze other pieces", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["e5", "w", "trafficWarden"],
    ["e6", "b", "trafficWarden"],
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
    ["d1", "w", "frog"],
    ["d3", "b", "pawn"],
  ];
  const frozen = makePosition([...pieces, ["c2", "w", "trafficWarden"]]);
  assert.equal(frozenAt(frozen, "d3"), true);
  // the frozen pawn on d3 is an obstacle, not a hurdle
  assert.ok(!movesFrom(frozen, "d1").some((move) => move.to === "d4"));

  const thawed = makePosition(pieces);
  assert.equal(frozenAt(thawed, "d3"), false);
  assert.ok(movesFrom(thawed, "d1").some((move) => move.to === "d4"));
});

test("the new glyphs reach move notation", () => {
  const position = makePosition([
    ["a1", "w", "king"],
    ["l10", "b", "king"],
    ["e2", "w", "taxCollector"],
    ["j4", "w", "andres"],
    ["b2", "w", "crab"],
    ["d2", "w", "knight"],
    ["f2", "w", "cicada"],
  ]);
  const tax = movesFrom(position, "e2").find((move) => move.to === "e4");
  assert.equal(notation(position, tax, applyMove(position, tax)), "Te4");
  const andres = movesFrom(position, "j4").find((move) => move.to === "j5");
  assert.equal(notation(position, andres, applyMove(position, andres)), "&j5");
  const crab = movesFrom(position, "b2").find((move) => move.to === "b3");
  assert.equal(notation(position, crab, applyMove(position, crab)), "Cb3");
  const knight = movesFrom(position, "d2").find((move) => move.to === "e4");
  assert.equal(notation(position, knight, applyMove(position, knight)), "He4");
  const cicada = movesFrom(position, "f2").find((move) => move.to === "e3");
  assert.equal(notation(position, cicada, applyMove(position, cicada)), "Ie3");
});
