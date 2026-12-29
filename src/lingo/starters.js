// Starter languages for lingo.
//
// A new language starts empty, which means there is nothing to translate, and
// nothing worth sharing now that sharing exists. These are three finished
// languages you can open and read immediately, and then rename and rewrite.
//
// Each one is generated from a small sound system rather than written out word
// by word, so the result is consistent: every word obeys the same syllable
// rules and the same category habits (how a verb ends, how a quality ends). A
// list of 500 hand-invented words would drift; a generator cannot.
//
// The generators are deterministic: the same id always yields the same word, so
// a starter can be regenerated, diffed and tested, and a word does not change
// if a language is added later.
//
// Two things the generator has to guarantee, both learned by measuring it:
//   - no two words collide, because a translator that maps two english words to
//     one foreign word is ambiguous in a way the person cannot fix by editing
//   - words stay a readable length, because a 500-word list of 15-character
//     words is not a language anyone wants to learn
//
// Kept free of DOM and storage so it tests on its own; LingoView.vue applies
// the result the same way an imported file is applied.

import { WORDS, normalizeLanguage } from "./lingo.js";

/** Deterministic hash, so an id maps to the same word forever. */
function hash(text) {
  let value = 2166136261;
  for (const char of String(text)) {
    value ^= char.codePointAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/** A tiny deterministic sequence from one seed, so a word's parts stay related. */
function stream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pick(list, roll) {
  return list[Math.min(list.length - 1, Math.floor(roll * list.length))];
}

/**
 * One word, from a spec and a salt.
 *
 * The salt exists so a collision can be retried with a different stream rather
 * than a different rule, which keeps every word obeying the same sound system.
 *
 * Syllable count follows the english word's own length, so a short common word
 * stays short: "i" and "go" come out as one syllable, not three. That is the
 * single most important thing for the list to read like a language.
 */
function wordFor(spec, id, salt = 0) {
  const entry = WORDS.find((word) => word.id === id);
  if (!entry) return "";

  const roll = stream(hash(`${spec.id}:${id}:${salt}`));

  // english length drives the target, capped so nothing runs away
  const englishLength = id.replace(/[^a-z]/g, "").length;
  let syllables = englishLength <= 2 ? 1 : englishLength <= 4 ? 2 : englishLength <= 7 ? 2 : 3;
  if (syllables > 1 && roll() < 0.12) syllables -= 1;
  syllables = Math.max(1, syllables);

  let word = "";
  for (let index = 0; index < syllables; index += 1) {
    const onset = pick(spec.onset, roll());
    const vowel = pick(spec.vowel, roll());
    // a coda is optional, which is what keeps the language from sounding uniform
    const coda = roll() < spec.codaChance ? pick(spec.coda, roll()) : "";
    word += onset + vowel + coda;
  }

  // a category habit, applied consistently and only to words with room for it
  const habit = entry.cat === "verbs" ? spec.verbSuffix : entry.cat === "qualities" ? spec.adjSuffix : "";
  if (habit && word.length + habit.length <= spec.maxLength) word += habit;

  // tidy impossible clusters the generator can produce at a syllable join
  for (const [from, to] of spec.fix || []) word = word.split(from).join(to);

  return word;
}

/**
 * Build every word of a language from a sound system.
 *
 * Collisions are retried with a fresh salt rather than accepted, and a word
 * that will not fit the length cap is retried too. Both loops are bounded: if a
 * spec cannot produce 500 distinct short words it is a bug in the spec, and the
 * tests catch it rather than the loop running forever.
 */
export function starterWords(spec) {
  const words = {};
  const used = new Map();

  for (const entry of WORDS) {
    let chosen = "";
    for (let salt = 0; salt < 400; salt += 1) {
      const candidate = wordFor(spec, entry.id, salt);
      if (!candidate) break;
      if (candidate.length > spec.maxLength) continue;
      if (used.has(candidate)) continue;
      chosen = candidate;
      break;
    }
    // a spec this tight would be a bug; fall back to the last attempt so the
    // language is still complete and the test reports the duplicate
    if (!chosen) chosen = wordFor(spec, entry.id, 399);
    if (!chosen) continue;
    used.set(chosen, entry.id);
    words[entry.id] = chosen;
  }

  return words;
}

/** How the language is described in the picker. */
export const STARTER_SPECS = [
  {
    id: "solenne",
    name: "solenne",
    blurb: "soft and open. long vowels, few clusters, verbs ending in -ar.",
    // a romance-ish system: mostly open syllables, no hard clusters
    onset: ["l", "m", "n", "s", "v", "r", "t", "c", "p", "d", "f", "b"],
    vowel: ["a", "e", "i", "o", "u", "ae", "ia"],
    coda: ["n", "s", "l", "r", "m"],
    codaChance: 0.3,
    verbSuffix: "ar",
    adjSuffix: "oso",
    maxLength: 10,
    fix: [["aeae", "ae"], ["ii", "i"], ["uu", "u"], ["aa", "a"]],
    phrases: [
      { id: "p0", from: "good morning", to: "bono manea" },
      { id: "p1", from: "thank you", to: "gratia ti" },
    ],
  },
  {
    id: "kharzh",
    name: "kharzh",
    blurb: "hard and clipped. clusters, throaty endings, verbs in -kh.",
    // a harsher system: consonant clusters allowed, short vowels
    onset: ["kh", "z", "zh", "dr", "tr", "gr", "br", "sk", "st", "v", "th", "sh", "k", "g", "b"],
    vowel: ["a", "e", "i", "o", "u"],
    coda: ["k", "g", "sh", "zh", "r", "t", "th"],
    codaChance: 0.55,
    verbSuffix: "kh",
    adjSuffix: "uz",
    maxLength: 11,
    fix: [["shsh", "sh"], ["zhzh", "zh"], ["kk", "k"], ["kkh", "kh"], ["thth", "th"]],
    phrases: [
      { id: "p0", from: "good morning", to: "brak drazh" },
      { id: "p1", from: "thank you", to: "zho tek" },
    ],
  },
  {
    id: "tamira",
    name: "tamira",
    blurb: "even and syllabic. one consonant between vowels, verbs in -mi.",
    // a simple five-vowel system with almost no codas
    onset: ["t", "m", "n", "k", "p", "s", "h", "w", "y", "r", "l", "ng"],
    vowel: ["a", "i", "u", "e", "o"],
    coda: ["n", "m", "ng"],
    codaChance: 0.15,
    verbSuffix: "mi",
    adjSuffix: "ri",
    maxLength: 10,
    fix: [["ngng", "ng"], ["aa", "a"], ["ii", "i"], ["uu", "u"], ["oo", "o"]],
    phrases: [
      { id: "p0", from: "good morning", to: "mira kano" },
      { id: "p1", from: "thank you", to: "suka pe" },
    ],
  },
];

/**
 * A ready-to-use language object for one starter.
 *
 * It goes through normalizeLanguage, exactly like an imported file or a shared
 * link, so a starter cannot contain a word the editor would reject.
 */
export function starterLanguage(id) {
  const spec = STARTER_SPECS.find((item) => item.id === id);
  if (!spec) return null;
  return normalizeLanguage({
    version: 1,
    name: spec.name,
    words: starterWords(spec),
    phrases: spec.phrases || [],
    missing: "keep",
  });
}

export const STARTERS = STARTER_SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  blurb: spec.blurb,
}));
