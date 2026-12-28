import test from "node:test";
import assert from "node:assert/strict";
import {
  acceptScore,
  applySuggestion,
  canPlay,
  chooseBotMove,
  clearSuggestion,
  createGame,
  fromDiagram,
  pass,
  play,
  resume,
  scorePosition,
  suggestDead,
  toggleDead,
  undo,
} from "../../src/go/logic.js";

function mustPlay(game, row, col) {
  const result = play(game, row, col);
  assert.equal(result.ok, true, result.reason);
  return result.game;
}

test("players alternate and a corner stone can be captured", () => {
  let game = fromDiagram([".....", ".....", ".....", ".....", "....."]);
  game = mustPlay(game, 0, 0);
  assert.equal(game.turn, "white");
  game = mustPlay(game, 0, 1);
  game = mustPlay(game, 4, 4);
  game = mustPlay(game, 1, 0);
  assert.equal(game.board[0], 0);
  assert.equal(game.captures.white, 1);
  assert.equal(game.turn, "black");
});

test("a group with a liberty left is not captured", () => {
  const game = fromDiagram(["BB.", "...", "..."], "white");
  const next = mustPlay(game, 0, 2);
  assert.equal(next.board[0], "black");
  assert.equal(next.board[1], "black");
  assert.equal(next.captures.white, 0);
});

test("one move can capture several groups and a connected pair", () => {
  const around = mustPlay(
    fromDiagram(["BWB", "W.W", "BWB"]),
    1,
    1,
  );
  assert.equal(around.captures.black, 4);
  assert.equal(around.board[1 * 3 + 1], "black");

  const pair = mustPlay(fromDiagram(["WW.B", "BBB.", "....", "...."]), 0, 2);
  assert.equal(pair.captures.black, 2);
  assert.equal(pair.board[0], 0);
  assert.equal(pair.board[1], 0);
});

test("suicide is illegal, including filling your own last eye", () => {
  const game = fromDiagram(["BBB", "B.B", "BBB"]);
  const result = play(game, 1, 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "suicide");
  assert.equal(game.board[1 * 3 + 1], 0);
});

test("a capture that saves the new stone is legal", () => {
  const game = mustPlay(fromDiagram(["BBBB", "BW.B", "BBBB", "...."]), 1, 2);
  assert.equal(game.board[1 * 4 + 1], 0);
  assert.equal(game.board[1 * 4 + 2], "black");
  assert.equal(game.captures.black, 1);
});

test("positional superko forbids the immediate recapture and allows it after tenuki", () => {
  const start = fromDiagram([".BW.", "BW.W", ".BW.", "...."]);
  const captured = mustPlay(start, 1, 2);
  assert.equal(captured.board[1 * 4 + 1], 0);
  const ko = play(captured, 1, 1);
  assert.equal(ko.ok, false);
  assert.equal(ko.reason, "ko");
  assert.equal(captured.board[1 * 4 + 1], 0);

  let game = mustPlay(captured, 3, 3);
  game = mustPlay(game, 3, 0);
  game = mustPlay(game, 1, 1);
  assert.equal(game.board[1 * 4 + 1], "white");
  assert.equal(game.board[1 * 4 + 2], 0);
  assert.equal(game.captures.white, 1);
});

test("an occupied point is rejected without changing the board", () => {
  const game = fromDiagram(["B.", ".."], "white");
  const result = play(game, 0, 0);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "occupied");
  assert.equal(game.turn, "white");
});

test("undo restores the previous stone and whose turn it is", () => {
  let game = mustPlay(fromDiagram(["...", "...", "..."]), 0, 0);
  game = mustPlay(game, 1, 1);
  game = undo(game);
  assert.equal(game.board[0], "black");
  assert.equal(game.board[1 * 3 + 1], 0);
  assert.equal(game.turn, "white");
  game = undo(game);
  assert.equal(game.board[0], 0);
  assert.equal(game.turn, "black");
  assert.equal(undo(game), game);
});

test("two passes open scoring, empty board is white by komi, and undo returns to play", () => {
  let game = pass(fromDiagram(["..", ".."]));
  assert.equal(game.phase, "play");
  assert.equal(game.passes, 1);
  assert.equal(game.turn, "white");
  game = pass(game);
  assert.equal(game.phase, "mark");
  assert.equal(game.score.black, 0);
  assert.equal(game.score.white, 7.5);
  const done = acceptScore(game);
  assert.equal(done.phase, "done");
  assert.equal(done.winner, "white");
  assert.equal(undo(done).phase, "mark");
  assert.equal(undo(game).passes, 1);
});

test("area scoring counts eyes, dame, and stones marked dead", () => {
  let game = pass(fromDiagram(["BBB", "B.B", "BBW"]));
  game = pass(game);
  assert.equal(game.score.black, 8);
  assert.equal(game.score.white, 8.5);
  assert.equal(game.score.territory[1 * 3 + 1], "black");

  game = toggleDead(game, 2, 2);
  assert.deepEqual(game.dead, [2 * 3 + 2]);
  assert.equal(game.score.black, 9);
  assert.equal(game.score.white, 7.5);
  game = toggleDead(game, 2, 2);
  assert.deepEqual(game.dead, []);
  assert.equal(game.score.black, 8);

  const dame = pass(pass(fromDiagram(["BW", ".."])));
  assert.equal(dame.score.black, 1);
  assert.equal(dame.score.white, 8.5);
  assert.equal(dame.score.territory[2], 0);
});

test("resume keeps playing and undo can return to the score", () => {
  let game = pass(pass(fromDiagram(["BW", ".."])));
  game = toggleDead(game, 0, 0);
  const marked = game.score.black;
  game = resume(game);
  assert.equal(game.phase, "play");
  assert.equal(game.passes, 0);
  assert.equal(game.dead.length, 0);
  game = undo(game);
  assert.equal(game.phase, "mark");
  assert.equal(game.score.black, marked);
  assert.deepEqual(game.dead, [0]);
});

test("the bot only plays legal moves and never fills its own eye", () => {
  const eye = fromDiagram([".....", ".BBB.", ".B.B.", ".BBB.", "....."], "black");
  const seen = new Set();
  for (let i = 0; i < 40; i += 1) {
    const move = chooseBotMove(eye);
    assert.equal(move.pass, undefined);
    assert.equal(canPlay(eye, move.row, move.col), true);
    seen.add(`${move.row},${move.col}`);
  }
  assert.equal(seen.has("2,2"), false);
  assert.ok(seen.size > 1, "the bot should not always play the same point");
});

test("the bot takes a stone it can capture", () => {
  const game = fromDiagram(["BWB", "W.W", "BWB"], "black");
  assert.deepEqual(chooseBotMove(game, { random: () => 0 }), { row: 1, col: 1 });
});

test("the bot passes when every point left is its own eye", () => {
  const game = fromDiagram(["BBB", "B.B", "BBB"], "black");
  assert.deepEqual(chooseBotMove(game, { random: () => 0 }), { pass: true });
  assert.equal(chooseBotMove(pass(pass(fromDiagram(["..", ".."])))), null);
});

test("a game against the bot runs to a score without illegal moves", () => {
  let game = createGame({ size: 9 });
  let plies = 0;
  while (game.phase === "play" && plies < 400) {
    const move = chooseBotMove(game);
    if (move.pass) {
      game = pass(game);
    } else {
      const result = play(game, move.row, move.col);
      assert.equal(result.ok, true, result.reason);
      game = result.game;
    }
    plies += 1;
  }
  assert.equal(game.phase, "mark");
  assert.ok(game.score.black > 0);
  assert.ok(game.score.white > 0);
  assert.ok(plies < 400, "the bot should finish a 9x9 game");
});

test("dead groups are suggested, not marked, and the help can be applied or dropped", () => {
  const settled = fromDiagram(["BBBBBB", "BBWWBB", "BBW.BB", "BBBBBB", "BBBBBB", "BBBBBB"]);
  const game = pass(pass(settled));
  assert.deepEqual(game.suggested, [8, 9, 14]);
  assert.deepEqual(game.dead, []);
  assert.equal(game.score.black, 32);

  const applied = applySuggestion(game);
  assert.deepEqual(applied.dead, [8, 9, 14]);
  assert.equal(applied.score.black, 36);

  const dropped = clearSuggestion(applied);
  assert.deepEqual(dropped.dead, []);
  assert.deepEqual(dropped.suggested, []);
  assert.equal(dropped.score.black, 32);
});

test("the help stays quiet about groups with two eyes or open space", () => {
  const twoEyes = fromDiagram(["WWWWW", "W.W.W", "WWWWW", ".....", "....."]);
  assert.deepEqual(suggestDead(twoEyes), []);

  const open = fromDiagram(["...", "...", "..."]);
  assert.deepEqual(suggestDead(open), []);

  const even = fromDiagram(["BBWW", "BBWW", "WWBB", "WWBB"]);
  assert.deepEqual(suggestDead(even), []);
});

test("tapping a suggested group marks it and drops it from the suggestion", () => {
  const game = pass(pass(fromDiagram(["BBBBBB", "BBWWBB", "BBW.BB", "BBBBBB", "BBBBBB", "BBBBBB"])));
  const tapped = toggleDead(game, 1, 2);
  assert.deepEqual(tapped.suggested, []);
  assert.deepEqual(tapped.dead, [8, 9, 14]);
  assert.equal(tapped.score.black, 36);
});

test("the score breaks down into stones, empty points, and komi", () => {
  const score = scorePosition(fromDiagram(["BBB", "B.B", "BBW"]).board, 3, 7.5, []);
  assert.deepEqual(score.stones, { black: 7, white: 1 });
  assert.deepEqual(score.area, { black: 1, white: 0 });
  assert.equal(score.black, score.stones.black + score.area.black);
  assert.equal(score.white, score.stones.white + score.area.white + score.komi);
});
