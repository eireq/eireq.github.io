// HeXO opening book and bot levels.
//
// The book has to stay inside the board on both sizes, and it must only ever
// name an empty cell. The levels have to differ in behaviour: easy is not
// allowed to be the same search as medium, and hard has to beat easy.

import assert from "node:assert/strict";
import test from "node:test";

import {
  BOOK_LENGTH,
  BOOK_LINE_COUNT,
  bookCells,
  bookMove,
  lineCells,
} from "../../src/hexo/book.ts";
import {
  BOT_LEVELS,
  asBotLevel,
  boardFor,
  chooseBotMove,
  keyOf,
  winningLines,
} from "../../src/hexo/logic.ts";

test("every book line resolves to real cells on both board sizes", () => {
  for (const size of [8, 13]) {
    for (let line = 0; line < BOOK_LINE_COUNT; line += 1) {
      const cells = lineCells(line, size);
      assert.ok(cells, `line ${line} on base ${size}`);
      assert.equal(cells.length, BOOK_LENGTH);
      const board = boardFor(size);
      for (const cell of cells) {
        assert.ok(board.byKey[keyOf(cell.letter, cell.number)], `${cell.letter}${cell.number}`);
      }
      assert.equal(new Set(cells.map((c) => keyOf(c.letter, c.number))).size, cells.length);
    }
  }
});

test("every book line opens in the centre", () => {
  for (const size of [8, 13]) {
    const centre = boardFor(size).center;
    for (let line = 0; line < BOOK_LINE_COUNT; line += 1) {
      const cells = lineCells(line, size);
      assert.equal(keyOf(cells[0].letter, cells[0].number), centre);
    }
  }
});

test("the book follows its own lines stone by stone", () => {
  for (let line = 0; line < BOOK_LINE_COUNT; line += 1) {
    const cells = lineCells(line, 8);
    const played = [];
    for (let step = 0; step < cells.length; step += 1) {
      const next = bookMove(played, 8, () => line);
      assert.ok(next, `line ${line} step ${step}`);
      assert.equal(keyOf(next.letter, next.number), keyOf(cells[step].letter, cells[step].number));
      played.push(next);
    }
    assert.equal(bookMove(played, 8, () => line), null, "the book ends");
  }
});

test("a move off the book gets no book reply", () => {
  const off = [{ letter: "h", number: 8 }, { letter: "h", number: 9 }];
  assert.equal(bookMove(off, 8), null);
  assert.equal(bookMove([], 8, () => 0)?.letter, "h");
});

test("the book never names a cell that is already taken", () => {
  const first = bookMove([], 8, () => 0);
  assert.ok(first);
  const second = bookMove([first], 8, () => 0);
  assert.ok(second, "the book continues the line after the opening stone");
  // take the cell the book wants next and it must refuse rather than repeat it
  const taken = bookMove([first, second], 8, () => 0);
  assert.ok(taken);
  assert.notEqual(keyOf(taken.letter, taken.number), keyOf(second.letter, second.number));
});

test("bookCells is the union of the lines", () => {
  const cells = bookCells(8);
  const seen = new Set(cells.map((c) => keyOf(c.letter, c.number)));
  for (let line = 0; line < BOOK_LINE_COUNT; line += 1) {
    for (const cell of lineCells(line, 8)) seen.delete(keyOf(cell.letter, cell.number));
  }
  assert.deepEqual([...seen], []);
});

test("bot levels fall back to medium", () => {
  assert.deepEqual([...BOT_LEVELS], ["easy", "medium", "hard"]);
  assert.equal(asBotLevel("hard"), "hard");
  assert.equal(asBotLevel("easy"), "easy");
  assert.equal(asBotLevel("nonsense"), "medium");
  assert.equal(asBotLevel(undefined), "medium");
});

// a six-line with one hole: the only winning stone
function winningStone() {
  const board = boardFor(8);
  const centre = board.byKey[board.center];
  const line = [];
  for (let step = 1; step <= 6; step += 1) {
    const cell = board.cells.find((c) => c.q === centre.q + step && c.r === centre.r);
    assert.ok(cell, `cell ${step}`);
    line.push(cell);
  }
  const hole = line[2];
  const stones = {};
  for (const cell of line) if (cell.key !== hole.key) stones[cell.key] = "X";
  return { stones, hole: keyOf(hole.letter, hole.number) };
}

test("every level takes a win that is sitting there", () => {
  const { stones, hole } = winningStone();
  for (const level of BOT_LEVELS) {
    const move = chooseBotMove(stones, "X", 8, { level, random: () => 0 });
    assert.ok(move, level);
    assert.equal(keyOf(move.letter, move.number), hole, `${level} should win`);
  }
});

test("the bot only ever plays an empty cell", () => {
  const board = boardFor(8);
  const stones = {};
  for (const cell of board.cells.slice(0, 40)) stones[cell.key] = "X";
  for (const level of BOT_LEVELS) {
    const move = chooseBotMove(stones, "O", 8, { level, random: () => 0 });
    assert.ok(move, level);
    assert.equal(stones[keyOf(move.letter, move.number)], undefined, level);
  }
});

test("a full board has no move at any level", () => {
  const stones = {};
  for (const cell of boardFor(8).cells) stones[cell.key] = "X";
  for (const level of BOT_LEVELS) {
    assert.equal(chooseBotMove(stones, "X", 8, { level }), null, level);
  }
});

// play a whole game, both sides at the given levels, and return the winner
function playGame(xLevel, oLevel, seed) {
  let state = seed;
  const random = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  const stones = {};
  let turn = "X";
  for (let ply = 0; ply < 400; ply += 1) {
    const move = chooseBotMove(stones, turn, 8, {
      level: turn === "X" ? xLevel : oLevel,
      random,
    });
    if (!move) return "draw";
    const key = keyOf(move.letter, move.number);
    assert.equal(stones[key], undefined, "a bot must not reuse a cell");
    stones[key] = turn;
    if (winningLines(stones, move.letter, move.number, 8).length) return turn;
    turn = turn === "X" ? "O" : "X";
  }
  return "draw";
}

test("hard beats easy from both seats", () => {
  for (const seed of [7919, 104729]) {
    assert.equal(playGame("hard", "easy", seed), "X", `seed ${seed} hard as X`);
    assert.equal(playGame("easy", "hard", seed), "O", `seed ${seed} hard as O`);
  }
});

test("easy does not play the same stone as hard every time", () => {
  // easy picks from a small window near the middle, so two rolls can differ
  const stones = { h8: "X", g7: "O" };
  const first = chooseBotMove(stones, "O", 8, { level: "easy", random: () => 0 });
  const second = chooseBotMove(stones, "O", 8, { level: "easy", random: () => 0.9 });
  assert.ok(first && second);
  assert.notEqual(keyOf(first.letter, first.number), keyOf(second.letter, second.number));
});
