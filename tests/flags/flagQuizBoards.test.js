import test from "node:test";
import assert from "node:assert/strict";
import {
  flagQuizRow,
  isMissingTimedColumn,
  quizMode,
  rowsForBoard,
  withoutTimedColumn,
} from "../../src/shared/flagQuizBoards.js";

test("a timed run is stored with timed true and an untimed run with false", () => {
  const timed = flagQuizRow({ name: "ada", score: 8, mode: "countries", timed: true }, 10);
  const untimed = flagQuizRow({ name: "bea", score: 9, mode: "countries", timed: false }, 10);
  assert.equal(timed.timed, true);
  assert.equal(untimed.timed, false);
  assert.equal(timed.percentage, 80);
  assert.equal(untimed.percentage, 90);
});

test("a score is clamped into the run, and the name is cleaned", () => {
  assert.equal(flagQuizRow({ name: "  ada  ", score: 99 }, 10).score, 10);
  assert.equal(flagQuizRow({ name: "ada", score: -3 }, 10).score, 0);
  assert.equal(flagQuizRow({ name: "", score: 1 }, 10).name, "a guy");
  assert.equal(flagQuizRow({ name: "x".repeat(40), score: 1 }, 10).name.length, 30);
  assert.equal(flagQuizRow({ name: "ada", score: 1 }, 0).total, 1);
});

test("an unknown mode falls back to countries", () => {
  assert.equal(quizMode("nonsense"), "countries");
  assert.equal(quizMode("historical"), "historical");
  assert.equal(flagQuizRow({ name: "ada", score: 1, mode: "wat" }, 10).mode, "countries");
});

test("a database without the timed column still takes the score, on the untimed board", () => {
  const row = flagQuizRow({ name: "ada", score: 8, mode: "countries", timed: true }, 10);
  const older = withoutTimedColumn(row);
  assert.equal(Object.hasOwn(older, "timed"), false);
  assert.equal(older.score, 8);
  assert.equal(older.mode, "countries");
});

test("only a missing-column error triggers the retry", () => {
  assert.equal(isMissingTimedColumn({ message: 'column "timed" of relation does not exist' }), true);
  assert.equal(isMissingTimedColumn({ message: "permission denied" }), false);
  assert.equal(isMissingTimedColumn(null), false);
});

test("the client fallback keeps each board apart, and a null timed row is untimed", () => {
  const rows = [
    { id: 1, timed: true },
    { id: 2, timed: false },
    { id: 3, timed: null },
  ];
  assert.deepEqual(
    rowsForBoard(rows, true).map((row) => row.id),
    [1],
  );
  assert.deepEqual(
    rowsForBoard(rows, false).map((row) => row.id),
    [2, 3],
  );
  assert.deepEqual(rowsForBoard(null, true), []);
});
