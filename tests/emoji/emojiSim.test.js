import test from "node:test";
import assert from "node:assert/strict";

import { EMOJI } from "../../src/emoji/emojiData.js";
import {
  FIELD,
  cosine,
  findByName,
  heatOf,
  loadEmoji,
  rankFrom,
  searchEmoji,
} from "../../src/emoji/emojiSim.js";

const pool = EMOJI.filter((row) => row[FIELD.playable]);

test("the emoji list has names, groups, and both flags", () => {
  assert.ok(EMOJI.length > 1000);
  for (const row of EMOJI) {
    assert.ok(row[FIELD.emoji].length > 0);
    assert.equal(typeof row[FIELD.name], "string");
    assert.ok(row[FIELD.name].length > 1);
    assert.equal(typeof row[FIELD.group], "string");
    assert.equal(typeof row[FIELD.terms], "number");
    assert.ok(row[FIELD.terms] > 0 && row[FIELD.terms] <= 40);
  }
  assert.ok(pool.length > 500, `playable ${pool.length}`);
  assert.ok(EMOJI.some((row) => row[FIELD.familiar]));
});

test("every field index still lines up with the generated rows", () => {
  assert.deepEqual(Object.keys(FIELD), [
    "emoji",
    "name",
    "group",
    "subgroup",
    "terms",
    "playable",
    "familiar",
  ]);
  assert.equal(EMOJI[0].length, 7);
});

test("an emoji is identical to itself and shares nothing with a stranger", () => {
  const soccer = findByName("soccer ball");
  const pizza = findByName("pizza");
  assert.ok(soccer && pizza);
  assert.equal(cosine(soccer.index, soccer.index), 1);
  assert.ok(cosine(soccer.index, pizza.index) < 0.1);
});

test("related pairs score above unrelated ones", () => {
  const pairs = [
    ["soccer ball", "basketball"],
    ["dog face", "cat face"],
    ["pizza", "hamburger"],
    ["key", "locked"],
  ];
  for (const [left, right] of pairs) {
    const a = findByName(left);
    const b = findByName(right);
    const stranger = findByName("rocket");
    assert.ok(a && b, `${left} / ${right}`);
    assert.ok(
      cosine(a.index, b.index) > cosine(a.index, stranger.index),
      `${left} ~ ${right}`,
    );
  }
});

test("goal net ranks a soccer ball nearer than a stranger", () => {
  const secret = findByName("goal net");
  const soccer = findByName("soccer ball");
  const pizza = findByName("pizza");
  const ranking = rankFrom(secret.index);
  assert.ok(ranking.rankOf(soccer.index) < ranking.rankOf(pizza.index));
  assert.equal(ranking.rankOf(secret.index), 1);
  assert.ok(ranking.total > 500);
});

test("every rank is unique, including the unrelated guesses", () => {
  const secret = findByName("goal net");
  const ranking = rankFrom(secret.index);
  const ranks = ranking.order.map((entry) => ranking.rankOf(entry.index));
  assert.equal(new Set(ranks).size, ranks.length);
  assert.equal(Math.max(...ranks), ranking.total);
});

test("heat follows the rank, so the bars never contradict the number", () => {
  const secret = findByName("pizza");
  const ranking = rankFrom(secret.index);
  let previousHeat = 6;
  for (const entry of ranking.order) {
    if (entry.index === secret.index) continue;
    const heat = heatOf(ranking.rankOf(entry.index));
    assert.ok(heat >= 1 && heat <= 5);
    assert.ok(heat <= previousHeat, `rank ${ranking.rankOf(entry.index)} heat ${heat}`);
    previousHeat = heat;
  }
  assert.equal(heatOf(1, true), 0);
});

test("a natural first guess usually lands warm", () => {
  const cases = [
    ["dog face", "cat face"],
    ["pizza", "hamburger"],
    ["birthday cake", "wrapped gift"],
    ["snow-capped mountain", "mountain"],
    ["guitar", "violin"],
    ["soccer ball", "baseball"],
  ];
  for (const [secretName, guessName] of cases) {
    const ranking = rankFrom(findByName(secretName).index);
    const heat = heatOf(ranking.rankOf(findByName(guessName).index));
    assert.ok(heat >= 3, `${guessName} for ${secretName} was ${heat}`);
  }
});

test("search covers every emoji, not just the fun secrets", () => {
  const matches = searchEmoji("pizza");
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].name, "pizza");
  assert.equal(searchEmoji("zzzz").length, 0);
  assert.equal(searchEmoji("").length, loadEmoji().items.length);
  // rocket is a dull secret but a perfectly good guess
  assert.ok(searchEmoji("rocket").some((item) => item.name === "rocket"));
});

test("the whole pool loads once and stays cached", () => {
  const first = loadEmoji();
  assert.equal(loadEmoji(), first);
  assert.equal(first.items.length, EMOJI.length);
});
