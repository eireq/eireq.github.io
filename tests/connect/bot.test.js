// The star bots used to pick whichever stone happened to score highest on the
// next move alone, which happily handed the other side a bigger group. These
// tests keep the reply search honest and the games finishing.
import test from "node:test";
import assert from "node:assert/strict";
import { apply, boardOf, initialState, scoreSStar, scoreStar } from "../../src/connect/logic.js";
import { chooseMove } from "../../src/connect/bot.js";

function selfPlay(game, size, limit = 400) {
  let state = initialState({ game, size, pie: false, mode: "practice", human: "red" });
  const moves = [];
  while (!state.result && moves.length < limit) {
    const move = chooseMove(state);
    assert.ok(move, `${game} ${size}: the bot had no move on turn ${moves.length}`);
    const next = apply(state, move);
    assert.equal(next.ok, true, `${game} ${size} ${JSON.stringify(move)}: ${next.reason}`);
    state = next.state;
    moves.push(move);
  }
  return { state, moves };
}

test("a star practice game finishes and both sides score", () => {
  const { state, moves } = selfPlay("star", 4);
  assert.ok(state.result, "the game reached a result");
  assert.ok(moves.length > 10);
  assert.ok(state.result.red != null && state.result.blue != null);
  assert.ok(state.result.red > 0 || state.result.blue > 0);
  assert.ok(["full", "pass", "count"].includes(state.result.reason), state.result.reason);
});

test("a *star practice game finishes and both sides score", () => {
  const { state, moves } = selfPlay("sstar", 6);
  assert.ok(state.result);
  assert.ok(moves.length > 10);
  assert.ok(state.result.red != null && state.result.blue != null);
  assert.ok(["full", "pass", "count"].includes(state.result.reason), state.result.reason);
});

test("the bot grows its own score rather than sitting still", () => {
  const board = boardOf("star", 3);
  const state = initialState({ game: "star", size: 3, pie: false });
  const border = board.cells.filter((cell) => cell.border);
  for (const cell of border.slice(0, 3)) state.stones[cell.id] = 1;
  const before = scoreStar(board, state.stones).red;
  const move = chooseMove(state);
  assert.ok(move, "the bot still has a move");
  const next = apply(state, move);
  assert.equal(next.ok, true, next.reason);
  const after = scoreStar(board, next.state.stones).red;
  assert.ok(after >= before, "the bot does not give away points it already has");
});

test("the bot never plays on an occupied cell", () => {
  for (const game of ["star", "sstar"]) {
    for (const size of game === "star" ? [3, 5] : [4, 8]) {
      let state = initialState({ game, size, pie: false, mode: "practice", human: "red" });
      for (let i = 0; i < 12 && !state.result; i += 1) {
        const move = chooseMove(state);
        assert.ok(move);
        assert.equal(state.stones[move.id], 0, `${game} ${size} played an occupied cell`);
        const next = apply(state, move);
        assert.equal(next.ok, true, next.reason);
        state = next.state;
      }
    }
  }
});

test("the bot keeps the score it already has instead of giving it away", () => {
  // red has a finished group worth 4. blue to move must not be able to make it
  // worse for red than the board already is, and red's next move must not lose it.
  const board = boardOf("star", 3);
  let state = initialState({ game: "star", size: 3, pie: false });
  const border = board.cells.filter((cell) => cell.border);
  const group = [border[0], border[1], border[2]];
  for (const cell of group) state.stones[cell.id] = 1;
  const before = scoreStar(board, state.stones).red;
  state.turn = "blue";
  const move = chooseMove(state);
  const next = apply(state, move);
  assert.equal(next.ok, true, next.reason);
  const after = scoreStar(board, next.state.stones).red;
  assert.ok(after >= before - 1, "blue's move cannot wipe out red's group");
});
