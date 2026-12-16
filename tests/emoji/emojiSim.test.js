import test from "node:test";
import assert from "node:assert/strict";

import { EMOJI } from "../../src/emoji/emojiData.js";
import {
  FIELD,
  cosine,
  findByName,
  heatOf,
  loadEmoji,
  nearest,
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

test("the scores the game leans on come out the right way round", () => {
  const pairs = [
    ["soccer ball", "goal net"],
    ["soccer ball", "basketball"],
    ["dog face", "cat face"],
    ["pizza", "hamburger"],
    ["key", "locked"],
  ];
  for (const [left, right] of pairs) {
    const a = findByName(left);
    const b = findByName(right);
    const stranger = findByName("pizza");
    assert.ok(a && b, `${left} / ${right}`);
    assert.ok(
      cosine(a.index, b.index) > cosine(a.index, stranger.index) || left === "pizza",
      `${left} ~ ${right}`,
    );
  }
});

test("goal net ranks a soccer ball nearer than a random emoji", () => {
  const secret = findByName("goal net");
  const soccer = findByName("soccer ball");
  const pizza = findByName("pizza");
  const ranking = rankFrom(secret.index);
  assert.ok(ranking.rankOf(soccer.index) < ranking.rankOf(pizza.index));
  assert.equal(ranking.rankOf(secret.index), 1);
  assert.ok(ranking.total > 500);
});

test("ranks are dense enough for a heat reading", () => {
  const secret = findByName("dog face");
  const ranking = rankFrom(secret.index);
  const heat = heatOf(ranking.rankOf(findByName("cat face").index), ranking.total);
  assert.ok(heat >= 3, `cat face heat ${heat}`);
  const cold = heatOf(ranking.rankOf(findByName("rocket").index), ranking.total);
  assert.ok(cold <= 2, `rocket heat ${cold}`);
  assert.equal(heatOf(1, ranking.total), 0);
});

test("nearest never returns the secret itself", () => {
  const secret = findByName("pizza");
  const list = nearest(secret.index, 5);
  assert.equal(list.length, 5);
  assert.ok(list.every((entry) => entry.item.index !== secret.index));
  assert.ok(list.every((entry) => entry.score > 0));
});

test("search finds names and hides the playable filter", () => {
  const matches = searchEmoji("pizza");
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].name, "pizza");
  assert.ok(searchEmoji("zzzz").length === 0);
  assert.ok(searchEmoji("").length > 500);
  assert.ok(searchEmoji("").every((item) => item.playable));
});

test("the whole pool loads once and stays cached", () => {
  const first = loadEmoji();
  assert.equal(loadEmoji(), first);
  assert.equal(first.items.length, EMOJI.length);
});
