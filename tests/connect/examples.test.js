// The worked positions in the rules panel are real boards, and the sentences
// beside them quote numbers. These tests keep the two together: every example
// is scored by the engine, and the claim in its note is checked against that
// score.
import test from "node:test";
import assert from "node:assert/strict";
import { boardOf, explainScore, scoreSStar, scoreStar } from "../../src/connect/logic.js";
import { SSTAR_EXAMPLES, STAR_EXAMPLES, examplesFor, noteKey } from "../../src/connect/examples.js";
import { examples, shapeOf } from "../../src/connect/worked.js";

function place(board, cells) {
  const stones = Array(board.cells.length).fill(0);
  for (const [key, color] of cells) {
    const [q, r] = key.split(",").map(Number);
    const id = board.at.get(`${q},${r}`);
    assert.ok(id != null, `${key} is not a cell on this board`);
    stones[id] = color === "red" ? 1 : 2;
  }
  return stones;
}

function placeEdge(board, edge) {
  const stones = Array(board.cells.length).fill(0);
  for (const [index, color] of edge) {
    const id = board.perimeter[index];
    assert.ok(id != null, `perimeter index ${index} is out of range`);
    stones[id] = color === "red" ? 1 : 2;
  }
  return stones;
}

test("every star example lands on real cells and scores what the note says", () => {
  const byId = Object.fromEntries(STAR_EXAMPLES.map((example) => [example.id, example]));
  assert.deepEqual(Object.keys(byId).sort(), ["one", "points", "row", "split"]);

  const one = scoreStar(boardOf("star", 3), place(boardOf("star", 3), byId.one.cells));
  assert.equal(one.red, 1, "a stone on a border point scores 3 - 2 = 1");
  assert.equal(one.blue, 0);
  assert.equal(one.groups.red[0].border, 3);

  const row = scoreStar(boardOf("star", 3), place(boardOf("star", 3), byId.row.cells));
  assert.equal(row.red, 2, "three on the flat edge touch four border cells");
  assert.deepEqual(row.groups.red.map((group) => group.border), [4]);

  const points = scoreStar(boardOf("star", 3), place(boardOf("star", 3), byId.points.cells));
  assert.equal(points.red, 4, "the same three on the slanted edge touch six");
  assert.deepEqual(points.groups.red.map((group) => group.border), [6]);
  assert.ok(points.red > row.red, "placement decides the value of the same three stones");

  const split = scoreStar(boardOf("star", 3), place(boardOf("star", 3), byId.split.cells));
  assert.equal(split.red, 3, "two separate groups score 1 + 2");
  assert.deepEqual(
    split.groups.red.map((group) => [group.border, group.points]).sort(),
    [[3, 1], [4, 2]],
  );
  assert.ok(split.red < points.red, "separate groups pay the -2 more than once");
});

test("star border cells are exactly the cells the scorer counts", () => {
  for (const size of [3, 4, 5]) {
    const board = boardOf("star", size);
    const border = board.cells.filter((cell) => cell.border);
    assert.ok(border.length > 0, `star ${size}`);
    for (const cell of board.cells) {
      assert.equal(
        Boolean(cell.border),
        board.cellPartials[cell.id].length > 0,
        `star ${size} cell ${cell.id}`,
      );
    }
    // a border cell touches the outside, and an inside cell never does
    const inside = board.cells.filter((cell) => !cell.border);
    assert.ok(inside.length > 0, `star ${size} has no interior`);
  }
});

test("every *star example scores what its note says", () => {
  const byId = Object.fromEntries(SSTAR_EXAMPLES.map((example) => [example.id, example]));

  const evenBoard = boardOf("sstar", 4);
  const even = scoreSStar(evenBoard, placeEdge(evenBoard, byId.even.edge));
  assert.equal(even.stars.red, 1);
  assert.equal(even.stars.blue, 1);
  assert.equal(even.penalty.red, 0, "level star counts carry no penalty");
  assert.equal(even.red, 4);
  assert.equal(even.blue, 3);

  const cornersBoard = boardOf("sstar", 4);
  const corners = scoreSStar(cornersBoard, placeEdge(cornersBoard, byId.corners.edge));
  assert.equal(corners.edges.red.length, 9, "nine owned edge cells");
  assert.equal(corners.corners.red, 3, "three of them are corners");
  assert.equal(corners.cornerBonus.red, 1, "three corners are worth one extra point");
  assert.equal(corners.red, 10, "9 + 1");
  assert.equal(corners.blue, 3);

  const fewerBoard = boardOf("sstar", 4);
  const fewer = scoreSStar(fewerBoard, placeEdge(fewerBoard, byId.fewer.edge));
  assert.equal(fewer.stars.red, 1, "one star for red");
  assert.equal(fewer.stars.blue, 2, "two stars for blue");
  assert.equal(fewer.edges.red.length, 7);
  assert.equal(fewer.edges.blue.length, 4);
  assert.equal(fewer.penalty.red, 2, "2 x (2 - 1)");
  assert.equal(fewer.penalty.blue, -2);
  assert.equal(fewer.red, 9, "7 owned + 2 for the extra star");
  assert.equal(fewer.blue, 2, "4 owned - 2");
  assert.ok(fewer.red > fewer.blue, "fewer stars wins the note's claim");
});

test("*star penalties are symmetric", () => {
  const board = boardOf("sstar", 6);
  const stones = Array(board.cells.length).fill(0);
  // red gets two stars, blue four
  for (const index of [0, 1, 6, 7]) stones[board.perimeter[index]] = 1;
  for (const index of [10, 11, 16, 17, 22, 23, 28, 29]) stones[board.perimeter[index]] = 2;
  const scores = scoreSStar(board, stones);
  assert.equal(scores.stars.red, 2);
  assert.equal(scores.stars.blue, 4);
  assert.equal(scores.penalty.red, 4, "2 x (4 - 2)");
  assert.equal(scores.penalty.blue, -4);
  assert.equal(scores.penalty.red + scores.penalty.blue, 0);
});

test("the rules panel only shows examples for the two scored games", () => {
  assert.equal(examplesFor("star").length, STAR_EXAMPLES.length);
  assert.equal(examplesFor("sstar").length, SSTAR_EXAMPLES.length);
  for (const game of ["hex", "y", "twixt", "bluding", "punct"]) {
    assert.deepEqual(examplesFor(game), [], game);
  }
  for (const game of ["star", "sstar"]) {
    for (const example of examplesFor(game)) {
      assert.match(noteKey(game, example.id), new RegExp(`^connect\\.exampleNotes\\.${game}\\.`));
    }
  }
});

test("a worked shape draws every cell and keeps the example's score", () => {
  for (const game of ["star", "sstar"]) {
    for (const example of examples(game)) {
      assert.equal(example.cells.length, boardOf(game, example.size).cells.length);
      assert.ok(example.cells.some((cell) => cell.color), `${game} ${example.id} has stones`);
      assert.ok(example.viewBox.split(" ").length === 4);
      assert.ok(example.red >= 0 && example.blue >= 0);
    }
  }
  const shape = shapeOf("star", 3, STAR_EXAMPLES.find((item) => item.id === "row"));
  assert.equal(shape.red, 2);
  assert.equal(shape.cells.filter((cell) => cell.color).length, 3);
});

test("explainScore breaks a star total into its groups", () => {
  const board = boardOf("star", 3);
  const state = { game: "star", size: 3, stones: place(board, STAR_EXAMPLES[3].cells) };
  state.result = { winner: "red", reason: "count", red: 3, blue: 0 };
  const explain = explainScore(state);
  assert.equal(explain.red.total, 3);
  assert.deepEqual(
    explain.red.groups.map((group) => [group.border, group.points]),
    [[4, 2], [3, 1]],
  );
  assert.equal(explain.blue.total, 0);
  assert.equal(explain.blue.groups.length, 0);
  assert.equal(explain.level, false);
});

test("explainScore breaks a *star total into owned, corners, stars, penalty", () => {
  const board = boardOf("sstar", 4);
  const state = {
    game: "sstar",
    size: 4,
    stones: placeEdge(board, SSTAR_EXAMPLES[2].edge),
  };
  state.result = { winner: "red", reason: "count", red: 9, blue: 2 };
  const explain = explainScore(state);
  assert.equal(explain.red.owned, 7);
  assert.equal(explain.red.stars, 1);
  assert.equal(explain.red.penalty, 2);
  assert.equal(explain.red.total, 9);
  assert.equal(explain.blue.owned, 4);
  assert.equal(explain.blue.stars, 2);
  assert.equal(explain.blue.penalty, -2);
  assert.equal(explain.blue.total, 2);
});

test("explainScore stays silent for games that are not scored", () => {
  for (const game of ["hex", "y", "twixt", "bluding", "punct"]) {
    assert.equal(explainScore({ game, size: 4, stones: [] }), null, game);
  }
});
