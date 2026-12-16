// Comparing emoji by meaning.
//
// emojiData.js holds one sparse unit vector per emoji, built offline from CLDR
// keywords, glove word vectors, and conceptnet edges. Two emoji are compared by
// cosine over those vectors, so "soccer ball" sits near "goal net" without
// anyone hand-writing that pair.

import { BLOB, EMOJI, VECTOR_SCALE } from "./emojiData.js";

export const FIELD = {
  emoji: 0,
  name: 1,
  group: 2,
  subgroup: 3,
  terms: 4,
  playable: 5,
  familiar: 6,
};

const SCALE = VECTOR_SCALE * VECTOR_SCALE;

function bytesOf(base64) {
  if (typeof Buffer !== "undefined") return Uint8Array.from(Buffer.from(base64, "base64"));
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function decode() {
  const bytes = bytesOf(BLOB);
  const vectors = [];
  let cursor = 0;
  for (let index = 0; index < EMOJI.length; index += 1) {
    const count = bytes[cursor];
    cursor += 1;
    const terms = new Uint16Array(count);
    const weights = new Uint8Array(count);
    for (let term = 0; term < count; term += 1) {
      terms[term] = (bytes[cursor] << 8) | bytes[cursor + 1];
      weights[term] = bytes[cursor + 2];
      cursor += 3;
    }
    vectors.push(sortByTerm(terms, weights));
  }
  return vectors;
}

// the packer writes terms heaviest first; comparisons walk term ids in order
function sortByTerm(terms, weights) {
  const order = Array.from(terms.keys()).sort((a, b) => terms[a] - terms[b]);
  const sortedTerms = new Uint16Array(order.length);
  const sortedWeights = new Uint8Array(order.length);
  order.forEach((from, to) => {
    sortedTerms[to] = terms[from];
    sortedWeights[to] = weights[from];
  });
  return { terms: sortedTerms, weights: sortedWeights };
}

let cache = null;

export function loadEmoji() {
  if (cache) return cache;
  const vectors = decode();
  const items = EMOJI.map((row, index) => ({
    index,
    emoji: row[FIELD.emoji],
    name: row[FIELD.name],
    group: row[FIELD.group],
    subgroup: row[FIELD.subgroup],
    playable: Boolean(row[FIELD.playable]),
    familiar: Boolean(row[FIELD.familiar]),
  }));
  cache = { items, vectors, byEmoji: new Map(items.map((item) => [item.emoji, item])) };
  return cache;
}

export function cosine(indexA, indexB) {
  if (indexA === indexB) return 1;
  const { vectors } = loadEmoji();
  const a = vectors[indexA];
  const b = vectors[indexB];
  let sum = 0;
  let x = 0;
  let y = 0;
  while (x < a.terms.length && y < b.terms.length) {
    const left = a.terms[x];
    const right = b.terms[y];
    if (left === right) {
      sum += a.weights[x] * b.weights[y];
      x += 1;
      y += 1;
    } else if (left < right) {
      x += 1;
    } else {
      y += 1;
    }
  }
  return sum / SCALE;
}

export function playableIndexes() {
  const { items } = loadEmoji();
  return items.filter((item) => item.playable).map((item) => item.index);
}

/** Every emoji that can be guessed. All of them carry a vector. */
export function guessableIndexes() {
  return loadEmoji().items.map((item) => item.index);
}

export function findEmoji(emoji) {
  return loadEmoji().byEmoji.get(emoji) || null;
}

export function findByName(name) {
  const wanted = String(name || "").toLowerCase();
  return loadEmoji().items.find((item) => item.name.toLowerCase() === wanted) || null;
}

/**
 * Distances from one secret to every playable emoji, plus the position of each
 * guess on that list. Rank 1 is the secret itself.
 *
 * Plain cosine leaves plenty of pairs at exactly the same tiny value, which
 * would hand a crowd of unrelated emoji one shared rank and make the board
 * useless. Two small additions fix that without letting anything outrank a real
 * semantic match:
 *   - a prior for sharing a category, so "goal net" leans towards sport things
 *     before it leans towards clock buttons;
 *   - a stable per-pair tiebreak, used only when the scores are actually equal.
 */
const SUBGROUP_PRIOR = 0.02;
const GROUP_PRIOR = 0.008;

function tiebreak(secretIndex, otherIndex) {
  let hash = 2166136261 ^ secretIndex;
  hash = Math.imul(hash ^ otherIndex, 16777619);
  hash ^= hash >>> 13;
  return hash >>> 0;
}

export function rankFrom(secretIndex) {
  const { items } = loadEmoji();
  const secret = items[secretIndex];
  const pool = guessableIndexes();
  if (!pool.includes(secretIndex)) pool.push(secretIndex);

  const scores = pool.map((index) => {
    if (index === secretIndex) return 1;
    // quantised the same way the packed weights are, so equal really is equal
    const base = Math.round(cosine(secretIndex, index) * 100000) / 100000;
    const item = items[index];
    let prior = 0;
    if (item.subgroup === secret.subgroup) prior = SUBGROUP_PRIOR;
    else if (item.group === secret.group) prior = GROUP_PRIOR;
    return base + prior;
  });

  const order = pool
    .map((index, position) => ({
      index,
      position,
      score: scores[position],
      tie: tiebreak(secretIndex, index),
    }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie);

  const rankOf = new Map();
  order.forEach((entry, position) => rankOf.set(entry.index, position + 1));

  const scoreLookup = new Map(pool.map((index, position) => [index, scores[position]]));

  return {
    total: pool.length,
    scoreOf: (index) => scoreLookup.get(index) ?? 0,
    rankOf: (index) => rankOf.get(index) ?? pool.length,
    order,
  };
}

export function nearest(secretIndex, count = 3) {
  const { items } = loadEmoji();
  const pool = guessableIndexes().filter((index) => index !== secretIndex);
  return pool
    .map((index) => ({ item: items[index], score: cosine(secretIndex, index) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

/** Name search, prefix matches first. Empty query returns every emoji. */
export function searchEmoji(query) {
  const { items } = loadEmoji();
  const pool = items;
  const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return pool;
  const scored = [];
  for (const item of pool) {
    const name = item.name.toLowerCase();
    if (!words.every((word) => name.includes(word))) continue;
    const prefix = words.every((word, index) => {
      if (index === 0) return name.startsWith(word);
      return name.split(" ").some((part) => part.startsWith(word));
    });
    scored.push({ item, rank: prefix ? 0 : 1, length: name.length });
  }
  scored.sort((a, b) => a.rank - b.rank || a.length - b.length || a.item.name.localeCompare(b.item.name));
  return scored.map((entry) => entry.item);
}

/**
 * Heat from the rank, on log-spaced bands, so the bars never contradict the
 * number printed next to them.
 *
 * Equal slices of the pool were useless (a rank-300 guess looked as cold as a
 * rank-1000 one), and going by raw score was worse: two emoji tied at zero
 * distance could show a colder bar than one a little further out, because the
 * score says nothing about how many others sit between. Bands spaced by ratio
 * keep the bars monotone in rank while still spreading the top out.
 */
export const HEAT_BANDS = [5, 15, 60, 250];

export function heatOf(rank, solved = false) {
  if (solved || rank <= 1) return 0;
  if (rank <= HEAT_BANDS[0]) return 5;
  if (rank <= HEAT_BANDS[1]) return 4;
  if (rank <= HEAT_BANDS[2]) return 3;
  if (rank <= HEAT_BANDS[3]) return 2;
  return 1;
}
