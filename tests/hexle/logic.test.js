import test from "node:test";
import assert from "node:assert/strict";
import { randomSecret } from "../../src/hexle/daily.js";
import {
  GUESS_LIMIT,
  LENGTH,
  addChar,
  directionOf,
  guessesLeft,
  isFullGuess,
  isOver,
  isWon,
  keyStates,
  marksFor,
  removeChar,
  replay,
  rowFor,
  sanitize,
  shareText,
  startGame,
  submit,
  valueOf,
} from "../../src/hexle/logic.js";

const SECRET = "1a2f";

function type(board, text) {
  let next = board;
  for (const char of text) next = addChar(next, char);
  return next;
}

test("a guess is four hex digits", () => {
  assert.equal(LENGTH, 4);
  assert.equal(isFullGuess("1a2f"), true);
  assert.equal(isFullGuess("1a2"), false);
  assert.equal(isFullGuess("1a2g"), false);
  assert.equal(isFullGuess("ABCD"), false);
  assert.equal(sanitize(" 1A2F!! "), "1a2f");
  assert.equal(sanitize("zz1az2fz"), "1a2f");
  assert.equal(sanitize("123456"), "1234");
  assert.equal(valueOf("1a2f"), 0x1a2f);
});

test("exact digits are green and duplicates only count as often as the number has them", () => {
  assert.deepEqual(marksFor("1a2f", SECRET), ["exact", "exact", "exact", "exact"]);
  assert.deepEqual(marksFor("f2a1", SECRET), ["near", "near", "near", "near"]);
  assert.deepEqual(marksFor("ffff", SECRET), ["miss", "miss", "miss", "exact"]);
  assert.deepEqual(marksFor("1111", SECRET), ["exact", "miss", "miss", "miss"]);
  assert.deepEqual(marksFor("2222", SECRET), ["miss", "miss", "exact", "miss"]);
  assert.deepEqual(marksFor("0000", SECRET), ["miss", "miss", "miss", "miss"]);
});

test("the row also says whether to aim higher or lower", () => {
  assert.equal(directionOf("1a2f", SECRET), "hit");
  assert.equal(directionOf("1a2e", SECRET), "up");
  assert.equal(directionOf("1a30", SECRET), "down");
  assert.equal(directionOf("0000", SECRET), "up");
  assert.equal(directionOf("ffff", SECRET), "down");
});

test("a clean solve ends the game on the last row used", () => {
  let board = startGame(SECRET);
  assert.equal(board.limit, GUESS_LIMIT);
  assert.equal(guessesLeft(board), GUESS_LIMIT);

  board = type(board, "0000");
  ({ game: board } = submit(board));
  assert.equal(board.rows.length, 1);
  assert.equal(board.rows[0].direction, "up");
  assert.equal(isWon(board), false);
  assert.equal(guessesLeft(board), GUESS_LIMIT - 1);

  board = type(board, SECRET);
  ({ game: board } = submit(board));
  assert.equal(isWon(board), true);
  assert.equal(isOver(board), true);
  assert.equal(guessesLeft(board), GUESS_LIMIT - 2);

  // nothing more can be typed or submitted after the win
  const typed = type(board, "abcd");
  assert.equal(typed.draft, "");
  assert.equal(submit(board).error, "over");
});

test("short and repeated guesses are refused without using a turn", () => {
  let board = type(startGame(SECRET), "123");

  const short = submit(board);
  assert.equal(short.error, "short");
  assert.equal(short.game.rows.length, 0);

  board = type(board, "4");
  ({ game: board } = submit(board));
  assert.equal(board.rows.length, 1);

  board = type(board, "1234");
  const again = submit(board);
  assert.equal(again.error, "repeat");
  assert.equal(again.game.rows.length, 1);
  assert.equal(again.game.draft, "1234");
});

test("backspace takes one digit at a time and stops at empty", () => {
  let board = type(startGame(SECRET), "1a");
  board = removeChar(board);
  assert.equal(board.draft, "1");
  board = removeChar(board);
  board = removeChar(board);
  assert.equal(board.draft, "");
});

test("running out of guesses closes the game unsolved", () => {
  let board = startGame(SECRET);
  for (let turn = 0; turn < GUESS_LIMIT; turn += 1) {
    board = type(board, `000${turn.toString(16)}`);
    ({ game: board } = submit(board));
  }
  assert.equal(board.rows.length, GUESS_LIMIT);
  assert.equal(isOver(board), true);
  assert.equal(isWon(board), false);
  assert.equal(guessesLeft(board), 0);
});

test("a stuck random source still yields a usable practice number", () => {
  // the guard steps forward instead of looping forever or repeating the answer
  assert.equal(randomSecret(() => 0, "0000"), "0001");
  assert.equal(randomSecret(() => 0, ""), "0000");
  assert.equal(randomSecret(() => 1, ""), "ffff");
  assert.equal(randomSecret(() => 0.5, "0000"), "8000");
  assert.equal(isFullGuess(randomSecret(() => 0.5, "0000")), true);
});

test("a saved daily can be rebuilt from its guesses", () => {
  const board = replay(SECRET, ["0000", "1a2e", SECRET, "dead"]);
  assert.equal(board.rows.length, 3);
  assert.equal(board.rows[0].direction, "up");
  assert.equal(board.rows[2].direction, "hit");
  // replay stops at the winning row and ignores junk
  assert.equal(board.rows.every((row) => isFullGuess(row.guess)), true);
  assert.equal(replay(SECRET, ["zzz", "12345"]).rows.length, 0);
});

test("the keypad remembers the best mark a digit has earned", () => {
  let board = startGame(SECRET);
  board = type(board, "0000");
  ({ game: board } = submit(board));
  board = type(board, "1f00");
  ({ game: board } = submit(board));

  const states = keyStates(board.rows);
  assert.equal(states["0"], "miss");
  assert.equal(states["1"], "exact");
  assert.equal(states["f"], "near");
  assert.equal(states.a, undefined);
});

test("share text hides the number until the day is done", () => {
  const rows = [rowFor("0000", SECRET), rowFor(SECRET, SECRET)];
  const won = shareText({ dateKey: "2026-12-16", rows, won: true, limit: 7, secret: SECRET });
  assert.match(won, /eire hexle 2026-12-16/);
  assert.match(won, /solved in 2\/7/);
  assert.match(won, /⬛⬛⬛⬛ ⬆️/);
  assert.match(won, /🟩🟩🟩🟩 🎯/);
  assert.match(won, /https:\/\/eireq\.github\.io\/games\/hexle/);

  const lost = shareText({
    dateKey: "2026-12-16",
    rows,
    won: false,
    limit: 7,
    secret: SECRET,
  });
  assert.match(lost, /missed · the number was 1a2f/);
});
