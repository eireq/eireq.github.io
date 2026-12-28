// The shared analysis board and the pgn writer both work on any engine that
// can start, list, apply and notate, so the tests drive them with a fake one
// that is trivial to reason about and then with the two real engines.

import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const {
  appendMove,
  buildLine,
  candidateMoves,
  dropMove,
  moveNumber,
  moveRows,
  pgnDate,
  pgnMoves,
  pgnResult,
  pgnTags,
  pgnText,
  sameMove,
  variationLength,
} = await import("../../src/shared/variation.js");

const { hexEngine, hexPgn } = await import("../../src/hexchess/engine.js");
const { eirEngine, eirPgn } = await import("../../src/eirchess/engine.js");

// a one-dimensional engine: three squares, one piece walking right. enough to
// pin every rule in variation.js without dragging chess along.
const toy = {
  start: () => ({ at: 0 }),
  legal: (pos) => (pos.at < 3 ? [{ from: pos.at, to: pos.at + 1 }] : []),
  apply: (pos, move) => ({ at: move.to }),
  notation: (before, move) => `s${move.from}-s${move.to}`,
};

const walk = [
  { from: 0, to: 1 },
  { from: 1, to: 2 },
  { from: 2, to: 3 },
];

test("a line replays only the plies asked for", () => {
  const line = buildLine(toy, walk, 2);
  assert.equal(line.history.length, 2);
  assert.equal(line.positions.length, 3);
  assert.equal(line.positions.at(-1).at, 2);
  assert.equal(line.truncated, false);
});

test("a move the engine refuses ends the replay instead of inventing one", () => {
  const line = buildLine(toy, [{ from: 0, to: 3 }, ...walk], 4);
  assert.equal(line.history.length, 0, "the impossible first move stops it dead");
  assert.equal(line.truncated, true);
  assert.equal(line.positions.length, 1);
});

test("a ply past the end of the move list is clamped, not a crash", () => {
  const line = buildLine(toy, walk, 99);
  assert.equal(line.history.length, 3);
  const under = buildLine(toy, walk, -4);
  assert.equal(under.history.length, 0);
});

test("appending keeps the old line untouched", () => {
  const base = buildLine(toy, walk, 1);
  const grown = appendMove(toy, base, { from: 1, to: 2 });
  assert.equal(base.history.length, 1, "the line passed in is not mutated");
  assert.equal(grown.history.length, 2);
  assert.deepEqual(grown.history.map((entry) => entry.text), ["s0-s1", "s1-s2"]);
});

test("appending in the middle truncates what came after it", () => {
  const base = buildLine(toy, walk, 3);
  const branched = appendMove(toy, base, { from: 1, to: 2 }, 1);
  assert.equal(branched.history.length, 2, "the ply after the branch is gone");
  assert.equal(branched.positions.at(-1).at, 2);
});

test("an illegal move cannot be appended at all", () => {
  const base = buildLine(toy, walk, 1);
  assert.equal(appendMove(toy, base, { from: 2, to: 3 }), null);
});

test("dropping a move stops at the start of the line", () => {
  let line = buildLine(toy, walk, 2);
  line = dropMove(line);
  assert.equal(line.history.length, 1);
  line = dropMove(line);
  line = dropMove(line);
  assert.equal(line.history.length, 0);
  assert.equal(line.positions.length, 1);
});

test("the branch point is how deep the variation is counted", () => {
  const line = buildLine(toy, walk, 3);
  assert.equal(variationLength(line, 1), 2);
  assert.equal(variationLength(line, 3), 0);
  assert.equal(variationLength(line, 9), 0, "never negative");
});

test("moves are compared on what identifies them, not on decoration", () => {
  assert.ok(sameMove({ from: "a1", to: "b2" }, { from: "a1", to: "b2", text: "x" }));
  assert.ok(sameMove({ from: "a1", to: "b2", promotion: null }, { from: "a1", to: "b2" }));
  assert.ok(!sameMove({ from: "a1", to: "b2" }, { from: "a1", to: "b2", promotion: "queen" }));
  assert.ok(!sameMove(null, { from: "a1", to: "b2" }));
});

test("a promotion offers every candidate on the same square", () => {
  const pos = {
    board: { a1: { kind: "pawn", side: "w", moved: false } },
  };
  const engine = {
    start: () => pos,
    legal: () => [
      { from: "a1", to: "b1", promotion: "queen" },
      { from: "a1", to: "b1", promotion: "rook" },
      { from: "a1", to: "c1" },
    ],
    apply: (p) => p,
    notation: () => "",
  };
  const line = buildLine(engine, [], 0);
  const found = candidateMoves(engine, line, "a1", "b1");
  assert.equal(found.length, 2);
  assert.deepEqual(found.map((move) => move.promotion).sort(), ["queen", "rook"]);
});

test("pgn results map from the shapes the site actually stores", () => {
  assert.equal(pgnResult(null), "*");
  assert.equal(pgnResult({ type: "mate", winner: "w" }), "1-0");
  assert.equal(pgnResult({ type: "resign", winner: "b" }), "0-1");
  assert.equal(pgnResult({ type: "draw" }), "1/2-1/2");
  assert.equal(pgnResult({ type: "repetition" }), "1/2-1/2");
  assert.equal(pgnResult({ type: "flag", winner: "w" }), "1-0");
});

test("a date is written the way pgn wants it, and never guessed", () => {
  const at = new Date(2026, 11, 28, 15, 4).getTime();
  assert.equal(pgnDate(at), "2026.12.28");
  assert.equal(pgnDate(0), "????.??.??");
  assert.equal(pgnDate("nonsense"), "????.??.??");
});

test("tags quote-escape and keep the order a reader expects", () => {
  const tags = pgnTags({ white: 'a "name"', black: "back\\slash", at: 0, result: null });
  assert.equal(tags[0], '[Event "casual game"]');
  assert.equal(tags[1], '[Site "eireq.github.io"]');
  assert.ok(tags[3].includes('a \\"name\\"'));
  assert.ok(tags[4].includes("back\\\\slash"));
  assert.equal(tags[5], '[Result "*"]');
  assert.equal(tags.length, 6, "no Variant tag unless one is asked for");
  assert.ok(pgnTags({ variant: "Eirchess" }).at(-1).includes("Eirchess"));
});

test("moves are numbered from white, and a missing reply is left out", () => {
  const history = [{ text: "e4" }, { text: "e5" }, { text: "Nf3" }];
  // ply 0 is white's move 1, ply 1 is black's move 1, ply 2 is white's move 2
  assert.equal(pgnMoves(history), "1. e4 e5 2. Nf3");
  // a black move with no white move before it still carries its number
  assert.equal(pgnMoves([{ text: "" }, { text: "e5" }]), "1... e5");
});

test("a move number counts a pair of plies, never a single one", () => {
  assert.equal(moveNumber(0), 0);
  assert.equal(moveNumber(1), 1, "white's first move is move 1");
  assert.equal(moveNumber(2), 1, "black's reply is still move 1");
  assert.equal(moveNumber(3), 2);
  assert.equal(moveNumber(4), 2);
  assert.equal(moveNumber(31), 16);
  assert.equal(moveNumber(-3), 0, "never a negative move");
});

test("the move list is one row per move number, white beside black", () => {
  const history = [{ text: "e4" }, { text: "e5" }, { text: "Nf3" }];
  const rows = moveRows(history);
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((row) => [row.n, row.w?.text ?? null, row.b?.text ?? null]),
    [
      [1, "e4", "e5"],
      [2, "Nf3", null],
    ],
  );
  // each entry still knows the ply it steps to, because the board shows one
  assert.deepEqual(rows.map((row) => [row.w?.ply ?? null, row.b?.ply ?? null]), [
    [1, 2],
    [3, null],
  ]);
});

test("a list starting on black's move keeps its number instead of renumbering", () => {
  // a continuation pasted into the panel starts mid-move, and row one is black's
  const rows = moveRows([{ text: "" }, { text: "e5" }, { text: "Nf3" }]);
  assert.deepEqual(
    rows.map((row) => [row.n, row.w?.text ?? null, row.b?.text ?? null]),
    [
      [1, null, "e5"],
      [2, "Nf3", null],
    ],
  );
  // and a line that begins at move 4 does not pretend to begin at move 1
  const eight = Array.from({ length: 8 }, (_, index) => ({ text: `m${index}` }));
  const late = moveRows(eight, { startPly: 6 });
  assert.deepEqual(late.map((row) => row.n), [4]);
  assert.deepEqual([late[0].w?.ply, late[0].b?.ply], [7, 8]);
});

test("pgn text wraps, and the result always closes the game", () => {
  const history = Array.from({ length: 40 }, (_, index) => ({ text: `m${index}` }));
  const text = pgnText({ tags: ['[Event "t"]'], history, result: { type: "mate", winner: "w" } });
  const lines = text.split("\n");
  assert.equal(lines[0], '[Event "t"]');
  assert.equal(lines[1], "", "a blank line separates tags from moves");
  assert.equal(lines.at(-1).endsWith("1-0"), true);
  for (const line of lines.slice(2)) {
    assert.ok(line.length <= 80, `line too long: ${line.length}`);
  }
});

test("an empty game still writes a legal, if pointless, pgn", () => {
  const text = pgnText({ tags: ['[Event "t"]'], history: [], result: null });
  assert.equal(text, '[Event "t"]\n\n*');
});

// ---------------------------------------------------------------------------
// the real engines

test("the hex engine replays a real opening and refuses a fake move", () => {
  const line = buildLine(hexEngine, [], 0);
  const first = hexEngine.legal(hexEngine.start())[0];
  const grown = appendMove(hexEngine, line, first);
  assert.ok(grown, "a legal first move is accepted");
  assert.equal(grown.history.length, 1);
  assert.ok(grown.history[0].text.length > 0, "the move is notated");
  const bogus = appendMove(hexEngine, grown, { from: "a1", to: "l11" });
  assert.equal(bogus, null, "a move the engine refuses never enters the line");
});

test("the eirchess engine replays a real opening and refuses a fake move", () => {
  const line = buildLine(eirEngine, [], 0);
  const first = eirEngine.legal(eirEngine.start())[0];
  const grown = appendMove(eirEngine, line, first);
  assert.ok(grown);
  assert.equal(grown.history.length, 1);
  const bogus = appendMove(eirEngine, grown, { from: "a1", to: "l10" });
  assert.equal(bogus, null);
});

test("a hex game is exported as pgn with its variant named", () => {
  const line = buildLine(hexEngine, [], 0);
  const move = hexEngine.legal(hexEngine.start())[0];
  const grown = appendMove(hexEngine, line, move);
  const text = hexPgn({ history: grown.history, at: 0, result: null });
  assert.ok(text.includes('[Variant "Gliński hexagonal chess"]'));
  assert.ok(text.includes("1."), "the move is numbered");
  assert.ok(text.trimEnd().endsWith("*"), "an unfinished game closes with *");
});

test("an eirchess game is exported as pgn with its variant and both names", () => {
  const line = buildLine(eirEngine, [], 0);
  const move = eirEngine.legal(eirEngine.start())[0];
  const grown = appendMove(eirEngine, line, move);
  const text = eirPgn({
    history: grown.history,
    at: 0,
    result: { type: "resign", winner: "b" },
    names: { w: "eire", b: "a rival" },
  });
  assert.ok(text.includes('[White "eire"]'));
  assert.ok(text.includes('[Black "a rival"]'));
  assert.ok(text.includes('[Variant "Eirchess"]'));
  assert.ok(text.trimEnd().endsWith("0-1"));
});
