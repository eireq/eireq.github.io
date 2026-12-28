// The post-game card is a pure description of a finished game, so it can be
// pinned without a browser: every ending the engine can report has to say the
// same thing here, in the player's words when the reader is one of the sides.
import test from "node:test";
import assert from "node:assert/strict";
import { RESULT_REASONS, describeResult } from "../../src/eirchess/result.js";

test("every ending the engine can report has a reason", () => {
  assert.deepEqual(Object.keys(RESULT_REASONS).sort(), [
    "draw",
    "flag",
    "immobilized",
    "mate",
    "resign",
  ]);
});

test("a checkmate reads as a win for the mating side", () => {
  const card = describeResult(
    { type: "mate", winner: "w", loser: "b" },
    { moves: 31 },
  );
  assert.equal(card.kind, "mate");
  assert.equal(card.title, "white wins");
  assert.equal(card.neutralTitle, "white wins");
  assert.equal(card.score, "1–0");
  assert.equal(card.reason, "checkmate");
  assert.equal(card.meta, "31 moves");
  assert.equal(card.summary, "white wins — checkmate after 31 moves");
  // no perspective means no "you" anywhere
  assert.ok(!card.title.includes("you"));
  assert.ok(!card.detail.includes("you"));
});

test("the reader's own side is the one that gets 'you'", () => {
  const won = describeResult({ type: "mate", winner: "b", loser: "w" }, { perspective: "b" });
  assert.equal(won.title, "you win");
  assert.equal(won.verdict, "win");
  // the neutral line stays neutral, so a copied summary never says "you"
  assert.equal(won.neutralTitle, "black wins");
  assert.ok(!won.summary.includes("you"));

  const lost = describeResult({ type: "mate", winner: "b", loser: "w" }, { perspective: "w" });
  assert.equal(lost.title, "you lose");
  assert.equal(lost.verdict, "loss");
  assert.equal(lost.score, "0–1");
});

test("each reason gets its own detail line", () => {
  const resign = describeResult({ type: "resign", winner: "b", loser: "w" });
  assert.equal(resign.reason, "resignation");
  assert.match(resign.detail, /resigned/);

  const flag = describeResult({ type: "flag", winner: "w", loser: "b" });
  assert.equal(flag.reason, "flag fall");
  assert.match(flag.detail, /ran out of time/);

  const stuck = describeResult({ type: "immobilized", winner: "w", loser: "b" });
  assert.equal(stuck.reason, "immobilization");
  assert.match(stuck.detail, /no legal move/);

  const mate = describeResult({ type: "mate", winner: "w", loser: "b" });
  assert.match(mate.detail, /checkmated/);
});

test("a draw has no winner and a half point each", () => {
  const card = describeResult({ type: "draw", winner: null, loser: null }, { perspective: "w" });
  assert.equal(card.title, "draw");
  assert.equal(card.neutralTitle, "draw");
  assert.equal(card.score, "½–½");
  assert.equal(card.winner, null);
  assert.equal(card.reason, "agreement");
  // a draw is never a win or a loss, whoever is reading
  assert.equal(card.verdict, "draw");
});

test("player names replace the colour words when the room knows them", () => {
  const card = describeResult(
    { type: "resign", winner: "w", loser: "b" },
    { names: { w: "eire", b: "nina" } },
  );
  assert.equal(card.title, "eire wins");
  assert.match(card.detail, /nina resigned/);
  assert.equal(card.summary, "eire wins — resignation");

  // and "you" still wins over a name for the reader's own side
  const mine = describeResult(
    { type: "resign", winner: "w", loser: "b" },
    { names: { w: "eire", b: "nina" }, perspective: "b" },
  );
  assert.equal(mine.title, "you lose");
  assert.match(mine.detail, /you resigned/);
});

test("a game with no moves says so instead of counting zero", () => {
  const card = describeResult({ type: "draw", winner: null, loser: null }, { moves: 0 });
  assert.equal(card.meta, "no moves were played");
  assert.equal(card.summary, "draw — agreement");

  const one = describeResult({ type: "resign", winner: "w", loser: "b" }, { moves: 1 });
  assert.equal(one.meta, "1 move");
});

test("an unknown or missing result makes no card", () => {
  assert.equal(describeResult(null), null);
  assert.equal(describeResult(undefined), null);
  assert.equal(describeResult({ type: "nonsense", winner: "w" }), null);
  assert.equal(describeResult({}), null);
});
