// Builds src/emoji/emojiData.js from public corpora.
//
//   node scripts/emoji/build-emoji-sim.mjs
//
// Sources (downloaded once into a cache folder outside the repo, ~570 MB):
//   - unicode emoji list          https://unicode.org/Public/emoji/16.0/emoji-test.txt
//   - CLDR english keywords       unicode-org/cldr-json annotations
//   - glove 50d word vectors      gensim-data release of glove-wiki-gigaword-50
//   - conceptnet 5.7 assertions   conceptnet-assertions-5.7.0.csv.gz
//
// The output holds the emoji list plus one sparse vector per emoji. The vectors
// are what the game compares, so the browser does no word wrangling at runtime.

import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { get } from "node:https";
import { tmpdir } from "node:os";
import { createInterface } from "node:readline";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
// The raw corpora are about 570 MB, so they stay in the system temp folder
// instead of the repo. Delete it whenever; the next run downloads again.
const cache = process.env.EMOJI_CACHE || join(tmpdir(), "eire-emoji-cache");
const outFile = join(root, "src", "emoji", "emojiData.js");

// Tuning. These numbers were picked by ranking 96 related pairs that should sit
// near each other (dog face / cat face, hammer / wrench, soccer ball / goal net)
// and keeping the setting that put the most of them close.
const ALPHA = 0.7; // how much a term borrows from its conceptnet neighbours
const TOP_TERMS = 40; // terms kept per emoji vector
const GRAPH_NEIGHBOURS = 24;

const SOURCES = {
  emojiTest: {
    url: "https://unicode.org/Public/emoji/16.0/emoji-test.txt",
    file: "emoji-test.txt",
  },
  annotations: {
    url: "https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-annotations-full/annotations/en/annotations.json",
    file: "annotations.json",
  },
  glove: {
    url: "https://github.com/RaRe-Technologies/gensim-data/releases/download/glove-wiki-gigaword-50/glove-wiki-gigaword-50.gz",
    file: "glove-wiki-gigaword-50.gz",
  },
  conceptnet: {
    url: "https://s3.amazonaws.com/conceptnet/downloads/2019/edges/conceptnet-assertions-5.7.0.csv.gz",
    file: "conceptnet-assertions-5.7.0.csv.gz",
  },
};

export const SKIP_GROUPS = new Set(["Flags"]);
export const SKIP_SUBGROUPS = new Set([
  "country-flag",
  "subdivision-flag",
  "keycap",
  "alphanum",
  "family",
  "person-role",
]);
const TONE = /[\u{1F3FB}-\u{1F3FF}]/u;

function download(url, file) {
  return new Promise((resolve, reject) => {
    const request = (target, redirects = 0) => {
      get(target, (response) => {
        const redirect = response.statusCode >= 300 && response.statusCode < 400;
        if (redirect && response.headers.location && redirects < 6) {
          response.resume();
          request(new URL(response.headers.location, target).href, redirects + 1);
          return;
        }
        if (response.statusCode !== 200) {
          response.resume();
          reject(new Error(`${response.statusCode} for ${target}`));
          return;
        }
        const stream = createWriteStream(file);
        response.pipe(stream);
        stream.on("finish", () => stream.close(() => resolve(file)));
        stream.on("error", reject);
      }).on("error", reject);
    };
    request(url);
  });
}

async function ensure() {
  mkdirSync(cache, { recursive: true });
  for (const [name, source] of Object.entries(SOURCES)) {
    const path = join(cache, source.file);
    if (existsSync(path)) {
      console.log(`cached  ${name}`);
      continue;
    }
    console.log(`fetch   ${name}`);
    await download(source.url, path);
  }
}

// ---------------------------------------------------------------------------
// emoji list
// ---------------------------------------------------------------------------
function readEmoji() {
  const text = readFileSync(join(cache, "emoji-test.txt"), "utf8");
  const rows = [];
  let group = "";
  let subgroup = "";
  for (const line of text.split(/\r?\n/)) {
    let match = line.match(/^# group: (.*)$/);
    if (match) { group = match[1]; continue; }
    match = line.match(/^# subgroup: (.*)$/);
    if (match) { subgroup = match[1]; continue; }
    match = line.match(/^([0-9A-F ]+);\s*(\S+)\s*#\s*(\S+)\s+E([\d.]+)\s+(.*)$/);
    if (!match) continue;
    if (match[2] !== "fully-qualified") continue;
    rows.push({
      emoji: match[3],
      name: match[5].trim(),
      group,
      subgroup,
      version: Number.parseFloat(match[4]),
    });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// words
// ---------------------------------------------------------------------------
const STOP = new Set([
  "a", "an", "the", "of", "and", "or", "with", "in", "on", "for", "to", "at", "by",
  "symbol", "sign", "button", "marked",
]);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOP.has(token));
}

function stemOf(token, known) {
  const candidates = [token];
  if (token.endsWith("ies")) candidates.push(`${token.slice(0, -3)}y`);
  if (token.endsWith("ing")) {
    candidates.push(token.slice(0, -3), `${token.slice(0, -3)}e`);
  }
  if (token.endsWith("ed")) candidates.push(token.slice(0, -2), `${token.slice(0, -2)}e`);
  if (token.endsWith("es")) candidates.push(token.slice(0, -2));
  if (token.endsWith("s")) candidates.push(token.slice(0, -1));
  for (const candidate of candidates) {
    if (candidate.length > 2 && known.has(candidate) && !candidate.endsWith("s")) return candidate;
  }
  return candidates.find((candidate) => candidate.length > 2 && known.has(candidate)) || token;
}

function readGlove() {
  const gz = createReadStream(join(cache, "glove-wiki-gigaword-50.gz")).pipe(createGunzip());
  return new Promise((resolve, reject) => {
    const vectors = new Map();
    // the file is ordered by descending corpus frequency, so the line number
    // stands in for how common a word is
    let rank = 0;
    const lines = createInterface({ input: gz, crlfDelay: Infinity });
    lines.on("line", (line) => {
      const space = line.indexOf(" ");
      if (space < 0) return;
      vectors.set(line.slice(0, space), { rank, vector: line.slice(space + 1).split(" ").map(Number) });
      rank += 1;
    });
    lines.on("close", () => resolve(vectors));
    lines.on("error", reject);
  });
}

const REL_WEIGHT = {
  "/r/Synonym": 3.0, "/r/SimilarTo": 2.0, "/r/RelatedTo": 1.0, "/r/IsA": 1.4,
  "/r/InstanceOf": 1.2, "/r/UsedFor": 1.5, "/r/AtLocation": 1.3, "/r/HasA": 1.2,
  "/r/PartOf": 1.5, "/r/MadeOf": 1.1, "/r/CapableOf": 1.0, "/r/HasSubevent": 0.9,
  "/r/HasPrerequisite": 0.9, "/r/Causes": 0.9, "/r/HasContext": 0.7,
  "/r/FormOf": 1.2, "/r/DerivedFrom": 1.0, "/r/HasProperty": 0.9,
  "/r/Desires": 0.8, "/r/MotivatedByGoal": 0.7, "/r/ReceivesAction": 0.8,
  "/r/CreatedBy": 0.9, "/r/CausesDesire": 0.6, "/r/ExternalURL": 0.3,
};

function englishWord(uri) {
  const parts = uri.split("/");
  if (parts.length < 4) return null;
  if (parts[1] !== "c" || parts[2] !== "en") return null;
  const word = parts[3];
  return /^[a-z0-9]+$/.test(word) ? word : null;
}

async function readConceptNet(vocab) {
  const gz = createReadStream(join(cache, "conceptnet-assertions-5.7.0.csv.gz")).pipe(createGunzip());
  const lines = createInterface({ input: gz, crlfDelay: Infinity });
  const edges = new Map();
  const add = (a, b, weight) => {
    if (a === b) return;
    if (!edges.has(a)) edges.set(a, new Map());
    if (!edges.has(b)) edges.set(b, new Map());
    const forward = edges.get(a);
    if (weight > (forward.get(b) || 0)) forward.set(b, weight);
    const backward = edges.get(b);
    if (weight > (backward.get(a) || 0)) backward.set(a, weight);
  };

  for await (const line of lines) {
    const columns = line.split("\t");
    if (columns.length < 5) continue;
    const base = REL_WEIGHT[columns[1]];
    if (!base) continue;
    const a = englishWord(columns[2]);
    const b = englishWord(columns[3]);
    if (!a || !b || !vocab.has(a) || !vocab.has(b)) continue;
    const weightMatch = /weight":([0-9.]+)/.exec(columns[4]);
    add(a, b, base * (weightMatch ? Number(weightMatch[1]) : 1));
  }
  return edges;
}

// ---------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------
await ensure();

const emojiRows = readEmoji();
const annotations = JSON.parse(readFileSync(join(cache, "annotations.json"), "utf8")).annotations.annotations;
const keywordsOf = (emoji) => (annotations[emoji]?.default ? [...annotations[emoji].default] : []);

const baseNames = new Set(emojiRows.map((row) => row.name));
const hasPersonForm = (name) => {
  const match = name.match(/^(man|woman) (.+)$/);
  return match ? baseNames.has(`person ${match[2]}`) : false;
};

const pool = emojiRows.filter(
  (row) =>
    !TONE.test(row.emoji) &&
    !SKIP_GROUPS.has(row.group) &&
    !SKIP_SUBGROUPS.has(row.subgroup) &&
    !hasPersonForm(row.name),
);

const known = new Set();
for (const row of pool) {
  for (const token of [...tokenize(row.name), ...keywordsOf(row.emoji).flatMap(tokenize)]) known.add(token);
}
const stems = new Set([...known].map((token) => stemOf(token, known)));

const glove = await readGlove();
const graph = await readConceptNet(stems);

console.log(`emoji ${pool.length}  stems ${stems.size}`);

// token -> unit vector in glove space, if the word is known
const tokenVector = new Map();
const tokenRank = new Map();
for (const stem of stems) {
  const entry = glove.get(stem);
  if (!entry) continue;
  let norm = 0;
  for (const value of entry.vector) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  tokenVector.set(stem, entry.vector.map((value) => value / norm));
  // rank 0 is the most common word in the corpus
  tokenRank.set(stem, entry.rank);
}

// conceptnet neighbours, normalised so the strongest link is 1
const neighbours = new Map();
for (const stem of stems) {
  const edges = graph.get(stem);
  if (!edges) continue;
  const entries = [...edges]
    .filter(([other]) => stems.has(other))
    .sort((a, b) => b[1] - a[1])
    .slice(0, GRAPH_NEIGHBOURS);
  if (!entries.length) continue;
  const max = entries[0][1] || 1;
  neighbours.set(stem, entries.map(([other, weight]) => [other, weight / max]));
}

// emoji -> weighted terms
const emojiTerms = pool.map((row) => {
  const terms = new Map();
  const add = (token, weight) => {
    const stem = stemOf(token, known);
    if (!tokenVector.has(stem)) return;
    if (weight > (terms.get(stem) || 0)) terms.set(stem, weight);
  };
  tokenize(row.name).forEach((token) => add(token, 2.0));
  for (const keyword of keywordsOf(row.emoji)) {
    for (const token of tokenize(keyword)) add(token, 1.0);
  }
  return terms;
});

// term document frequency, used to stop "person" or "white" from dominating
const frequency = new Map();
for (const terms of emojiTerms) {
  for (const term of terms.keys()) frequency.set(term, (frequency.get(term) || 0) + 1);
}
const total = pool.length;
const idf = (term) => Math.log((total + 1) / ((frequency.get(term) || 0) + 1)) + 0.15;

// final vectors: spread each term into its conceptnet neighbours, then normalise
const vectors = emojiTerms.map((terms) => {
  const spread = new Map();
  const add = (term, weight) => spread.set(term, (spread.get(term) || 0) + weight);
  for (const [term, weight] of terms) {
    const value = weight * Math.max(0.5, Math.min(2.2, idf(term)));
    add(term, value);
    for (const [other, closeness] of neighbours.get(term) || []) {
      add(other, value * ALPHA * closeness);
    }
  }
  const kept = [...spread].sort((a, b) => b[1] - a[1]).slice(0, TOP_TERMS);
  let norm = 0;
  for (const [, weight] of kept) norm += weight * weight;
  norm = Math.sqrt(norm) || 1;
  return kept.map(([term, weight]) => [term, weight / norm]);
});

const glossary = [...new Set(vectors.flatMap((vector) => vector.map(([term]) => term)))].sort();
const termIndex = new Map(glossary.map((term, index) => [term, index]));

let peak = 0;
for (const vector of vectors) for (const [, weight] of vector) peak = Math.max(peak, weight);
const scale = 255 / peak;

const packed = Buffer.alloc(vectors.reduce((size, vector) => size + 1 + vector.length * 3, 0));
let cursor = 0;
for (const vector of vectors) {
  packed[cursor] = vector.length;
  cursor += 1;
  for (const [term, weight] of vector) {
    packed.writeUInt16BE(termIndex.get(term), cursor);
    packed[cursor + 2] = Math.max(1, Math.round(weight * scale));
    cursor += 3;
  }
}

const rows = pool.map((row, index) => [row.emoji, row.name, row.group, row.subgroup, vectors[index].length]);

// ---------------------------------------------------------------------------
// playable secrets
// ---------------------------------------------------------------------------
// A secret is only fair if some guesses land near it. Quantise first, then
// measure, so the check matches what the browser will compute.
const quantised = vectors.map((vector) => {
  let peakVector = 0;
  for (const [, weight] of vector) peakVector = Math.max(peakVector, weight);
  return vector
    .map(([term, weight]) => [termIndex.get(term), Math.max(1, Math.round((weight / peak) * 255))])
    .sort((a, b) => a[0] - b[0]);
});

function cosine(a, b) {
  let sum = 0;
  let x = 0;
  let y = 0;
  while (x < a.length && y < b.length) {
    if (a[x][0] === b[y][0]) { sum += a[x][1] * b[y][1]; x += 1; y += 1; }
    else if (a[x][0] < b[y][0]) x += 1;
    else y += 1;
  }
  return sum / (scale * scale);
}

const NEAR = 0.18;
const CLOSE = 0.35;
const playable = quantised.map((vector, index) => {
  let near = 0;
  let top = 0;
  for (let other = 0; other < quantised.length; other += 1) {
    if (other === index) continue;
    const value = cosine(vector, quantised[other]);
    if (value > top) top = value;
    if (value >= NEAR) near += 1;
  }
  return top >= CLOSE && near >= 8;
});
for (let index = 0; index < rows.length; index += 1) rows[index].push(playable[index] ? 1 : 0);
console.log(`playable secrets ${playable.filter(Boolean).length} / ${rows.length}`);

// ---------------------------------------------------------------------------
// familiar secrets
// ---------------------------------------------------------------------------
// A daily answer has to be something a person could name from memory, so it
// needs all of these:
//   - shipped before the last couple of unicode releases, so it is not brand new;
//   - no rare word in its name, measured against a news-sized corpus, which
//     throws out "suspension railway" and "black nib";
//   - three words or fewer, because long names are a chore to search for;
//   - a subgroup people actually know: animals, food, weather, sport, tools.
//     Clock faces, arrows, and media buttons are common words but nobody wants
//     to guess "envelope with arrow".
// About a third of the pool survives, which is a year and a bit of dailies.
const MAX_EMOJI_VERSION = 13;
const MAX_WORD_RANK = 20000;
const MAX_NAME_WORDS = 3;
const GOOD_SUBGROUPS = new Set([
  "face-smiling", "face-affection", "face-tongue", "face-hand",
  "face-neutral-skeptical", "face-sleepy", "face-unwell", "face-hat",
  "face-glasses", "face-concerned", "face-negative", "face-costume",
  "monkey-face", "cat-face", "emotion", "heart",
  "animal-mammal", "animal-bird", "animal-marine", "animal-bug",
  "animal-reptile", "animal-amphibian",
  "plant-flower", "plant-other",
  "food-fruit", "food-vegetable", "food-prepared", "food-asian",
  "food-sweet", "drink", "dishware",
  "transport-ground", "transport-air", "transport-water",
  "place-geographic", "place-building", "sky & weather",
  "sport", "game", "event", "award-medal", "musical-instrument",
  "arts & crafts", "clothing", "tool", "computer", "phone",
  "book-paper", "money", "light & video", "lock", "science",
  "medical", "music", "writing", "household", "other-object",
]);

const familiar = pool.map((row, index) => {
  if (!playable[index]) return false;
  if (row.version > MAX_EMOJI_VERSION) return false;
  if (!GOOD_SUBGROUPS.has(row.subgroup)) return false;
  // gendered face names read as a chore ("man: curly hair")
  if (row.name.includes(":")) return false;
  const words = tokenize(row.name);
  if (!words.length || words.length > MAX_NAME_WORDS) return false;
  for (const word of words) {
    const rank = tokenRank.get(stemOf(word, known));
    if (rank == null || rank > MAX_WORD_RANK) return false;
  }
  return true;
});
for (let index = 0; index < rows.length; index += 1) rows[index].push(familiar[index] ? 1 : 0);
console.log(`familiar secrets ${rows.filter((row) => row[6] === 1).length} / ${rows.length}`);

const source = `// Generated by scripts/emoji/build-emoji-sim.mjs. Do not edit by hand.
//
// emoji vectors: unicode emoji list + CLDR english keywords + glove 50d word
// vectors + conceptnet 5.7 edges. Two emoji are compared by cosine over the
// sparse unit vectors packed in BLOB below.

export const TOP_TERMS = ${TOP_TERMS};
export const VECTOR_SCALE = ${scale};

// [emoji, name, group, subgroup, term count, playable, familiar]
export const EMOJI = ${JSON.stringify(rows)};

// space separated term list, indexed by the packed vectors
export const GLOSSARY = ${JSON.stringify(glossary.join(" ") || " ")};

// per emoji: u8 term count, then u16 term index + u8 weight, all big endian
export const BLOB = "${packed.toString("base64")}";
`;

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, source);
console.log(`wrote ${outFile}  ${(source.length / 1024).toFixed(0)} kB  terms ${glossary.length}`);
