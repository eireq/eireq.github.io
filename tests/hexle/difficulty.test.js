// A difficulty guard, not a strategy test. If the board size, the guess limit,
// or the scoring ever changes, this fails loudly instead of shipping a daily
// that people cannot finish.
//
// The "player" here is deliberately simple: keep only the guesses consistent
// with every hint shown so far, then guess the median of what is left by
// numeric value. No search, no lookahead. That is roughly what the up/down
// arrow invites a person to do.
import test from "node:test";
import assert from "node:assert/strict";
import { GUESS_LIMIT, LENGTH, rowFor } from "../../src/hexle/logic.js";

const ALL = (() => {
  const total = 16 ** LENGTH;
  const list = new Array(total);
  for (let i = 0; i < total; i += 1) list[i] = i.toString(16).padStart(LENGTH, "0");
  return list;
})();

function consistentWith(row, secret) {
  const other = rowFor(row.guess, secret);
  if (other.direction !== row.direction) return false;
  return other.marks.every((mark, at) => mark === row.marks[at]);
}

/** Guesses used to solve, or null if the player runs out. */
function medianPlayer(secret, limit = GUESS_LIMIT) {
  let candidates = ALL;
  for (let turn = 0; turn < limit; turn += 1) {
    const guess = candidates[Math.floor(candidates.length / 2)];
    const row = rowFor(guess, secret);
    if (row.direction === "hit") return turn + 1;
    // a guess that narrows nothing is a wasted turn; the arrow always narrows
    assert.ok(candidates.length > 1, `stuck on ${secret} at turn ${turn}`);
    candidates = candidates.filter((value) => consistentWith(row, value));
    if (!candidates.length) return null;
  }
  return null;
}

// a stride across the whole range plus the edges, so no region is untested
const SAMPLES = [
  ...ALL.filter((_, index) => index % 977 === 0),
  "0000",
  "0001",
  "ffff",
  "fffe",
  "8000",
  "7fff",
  "0fff",
  "f000",
];

test("a plain median player finishes nearly every number in the limit", () => {
  const solved = SAMPLES.map((secret) => medianPlayer(secret)).filter((turns) => turns);
  const rate = solved.length / SAMPLES.length;
  assert.ok(
    rate >= 0.85,
    `only ${Math.round(rate * 100)}% of numbers are winnable in ${GUESS_LIMIT} guesses`,
  );
  assert.ok(Math.max(...solved) <= GUESS_LIMIT);
});

test("the limit is tight but not trivial: it takes most of the row", () => {
  const solved = SAMPLES.map((secret) => medianPlayer(secret)).filter((turns) => turns);
  const average = solved.reduce((total, turns) => total + turns, 0) / solved.length;
  assert.ok(average > 4, `average solve of ${average.toFixed(2)} is too easy`);
  assert.ok(average < GUESS_LIMIT, `average solve of ${average.toFixed(2)} is too hard`);
});

test("one guess fewer would make the daily unfair", () => {
  const solved = SAMPLES.map((secret) => medianPlayer(secret, GUESS_LIMIT - 1)).filter(
    (turns) => turns,
  );
  const rate = solved.length / SAMPLES.length;
  assert.ok(
    rate < 0.95,
    `with ${GUESS_LIMIT - 1} guesses ${Math.round(rate * 100)}% still solve, so the limit is slack`,
  );
});
