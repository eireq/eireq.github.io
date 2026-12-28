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
    "repetition",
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
  // 31 plies is move 16, because white's 16th move was the last one played
  assert.equal(card.meta, "16 moves");
  assert.equal(card.summary, "white wins — checkmate after 16 moves");
  // no perspective means no "you" anywhere
  assert.ok(!card.title.includes("you"));
  assert.ok(!card.detail.includes("you"));
});

test("a game is measured in move numbers, never in single moves", () => {
  const at = (plies) => describeResult({ type: "mate", winner: "w", loser: "b" }, { moves: plies });
  // 1. e4 e5 is one move, so both plies belong to move 1
  assert.equal(at(1).meta, "1 move");
  assert.equal(at(2).meta, "1 move");
  assert.equal(at(3).meta, "2 moves");
  assert.equal(at(4).meta, "2 moves");
  assert.equal(at(30).meta, "15 moves");
  assert.equal(at(31).meta, "16 moves");
  assert.equal(at(31).moves, 16, "the card reports move numbers too");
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

test("second person reads as a sentence, not 'you is'", () => {
  const mated = describeResult({ type: "mate", winner: "w", loser: "b" }, { perspective: "b" });
  assert.match(mated.detail, /^you are checkmated/);
  assert.ok(!/you is/.test(mated.detail), mated.detail);

  const stuck = describeResult({ type: "immobilized", winner: "w", loser: "b" }, { perspective: "b" });
  assert.match(stuck.detail, /^you have no legal move/);
  assert.ok(!/you has/.test(stuck.detail), stuck.detail);

  // and a third party still gets the third person
  const third = describeResult({ type: "mate", winner: "w", loser: "b" }, { perspective: "w" });
  assert.match(third.detail, /^black is checkmated/);
});

test("a game with no moves says so instead of counting zero", () => {  const card = describeResult({ type: "draw", winner: null, loser: null }, { moves: 0 });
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

test("a claimed repetition reads as a draw with its own reason", () => {
  const card = describeResult({ type: "repetition", winner: null, loser: null }, { perspective: "w" });
  assert.equal(card.title, "draw");
  assert.equal(card.verdict, "draw");
  assert.equal(card.score, "½–½");
  assert.equal(card.reason, "threefold repetition");
  assert.match(card.detail, /three times/);
  assert.equal(card.summary, "draw — threefold repetition");
});

test("each automatic draw names itself instead of just 'agreement'", () => {
  const fifty = describeResult({ type: "draw", draw: { type: "fifty", count: 100 } }, { moves: 100 });
  assert.equal(fifty.reason, "fifty-move rule");
  assert.match(fifty.detail, /fifty moves each/);
  assert.equal(fifty.score, "½–½");
  // 100 plies is fifty moves each, which is exactly what the rule counts
  assert.equal(fifty.summary, "draw — fifty-move rule after 50 moves");

  const fivefold = describeResult({ type: "draw", draw: { type: "fivefold", count: 5 } });
  assert.equal(fivefold.reason, "fivefold repetition");
  assert.match(fivefold.detail, /five times/);

  const bare = describeResult({ type: "draw", draw: { type: "material", count: 0 } });
  assert.equal(bare.reason, "insufficient material");
  assert.match(bare.detail, /only the kings/);

  // an agreed draw is still the plain agreement
  const agreed = describeResult({ type: "draw", winner: null, loser: null });
  assert.equal(agreed.reason, "agreement");
});
