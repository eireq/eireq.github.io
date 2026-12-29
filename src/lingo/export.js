// Turning a lingo language into something another app can eat.
//
// The .lingo.json download is the site's own format: it keeps the whole 500-word
// list keyed by id, including the words this language never named. That is right
// for re-importing here and useless anywhere else, because a flashcard deck
// cannot do anything with 400 blanks.
//
// So the exports below emit only what the person actually wrote, and pair each
// entry with the english word it replaces, which is the one thing every other
// tool needs and the .lingo.json file does not state.
//
// Kept free of DOM and storage so it is testable on its own; LingoView.vue does
// the Blob and the anchor.

import { WORDS, interpret } from "./lingo.js";

/** "good morning" from "goodMorning", "apple" from "apple". */
function spaced(id) {
  return String(id)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .trim();
}

/**
 * Every word this language defines, in the order WORDS lists them.
 *
 * `interpret` is the same function the translator uses, so a word counts here
 * exactly when it counts there: blank is undefined, and a lone "-" means
 * deliberately empty (an article a language does not have), which is still a
 * real answer and is exported as such.
 */
export function definedWords(language) {
  const named = language?.words || {};
  const out = [];
  for (const word of WORDS) {
    const meaning = interpret(named[word.id]);
    if (meaning === null) continue;
    out.push({
      id: word.id,
      english: spaced(word.id),
      cat: word.cat,
      // "" is the "-" case: defined, but with no written form
      word: meaning,
    });
  }
  return out;
}

/** Phrase swaps, longest source first, so the translator's own precedence holds. */
export function definedPhrases(language) {
  const phrases = Array.isArray(language?.phrases) ? language.phrases : [];
  return phrases
    .filter((phrase) => phrase && (String(phrase.from || "").trim() || String(phrase.to || "").trim()))
    .map((phrase) => ({
      from: String(phrase.from || "").trim(),
      to: String(phrase.to || "").trim(),
    }))
    .sort((a, b) => b.from.length - a.from.length);
}

/**
 * RFC 4180 quoting: wrap in quotes and double any quote inside, but only when
 * the field would otherwise be misread.
 */
function csvField(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text) || text !== text.trim()) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * A CSV of english,foreign, one row per defined word.
 *
 * Anki, Quizlet and most spreadsheet imports want plain "front,back" columns,
 * so that is the default. `category` adds a third column for people who want to
 * sort by part of speech; it is off by default because Anki would otherwise
 * treat it as a third field on every note.
 */
export function wordsToCsv(language, { category = false } = {}) {
  const rows = definedWords(language);
  const lines = [category ? "english,foreign,category" : "english,foreign"];
  for (const row of rows) {
    const cells = [csvField(row.english), csvField(row.word)];
    if (category) cells.push(csvField(row.cat));
    lines.push(cells.join(","));
  }
  return `${lines.join("\n")}\n`;
}

/**
 * A CSV of phrase,translation. Separate from the word list because a phrase
 * deck is usually studied apart from the single words.
 */
export function phrasesToCsv(language) {
  const lines = ["english,foreign"];
  for (const phrase of definedPhrases(language)) {
    lines.push([csvField(phrase.from), csvField(phrase.to)].join(","));
  }
  return `${lines.join("\n")}\n`;
}

/**
 * Tab-separated text for Anki.
 *
 * This is the format Anki's own "Import File" accepts most reliably: one note
 * per line, front and back separated by a tab, no header row (a header becomes
 * a card unless the importer is told otherwise, and the user importing a
 * language file does not want to be told anything).
 */
export function wordsToTsv(language) {
  const lines = [];
  for (const row of definedWords(language)) {
    // a tab or newline inside a field would break the row, so flatten it
    const front = row.english.replace(/[\t\r\n]+/g, " ");
    const back = row.word.replace(/[\t\r\n]+/g, " ");
    lines.push(`${front}\t${back}`);
  }
  return lines.length ? `${lines.join("\n")}\n` : "";
}

/** A filename-safe slug for the language name, shared by every export. */
export function fileSlug(name) {
  const slug = String(name || "")
    .toLowerCase()
    .normalize("NFKD")
    // NFKD splits "ü" into "u" plus a combining mark, so drop the marks before
    // replacing non-alphanumerics, or every accented name grows stray dashes
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "language";
}

/** What each export is called, so the view and the tests agree. */
export const EXPORTS = [
  { id: "json", extension: "lingo.json", mime: "application/json" },
  { id: "csv", extension: "csv", mime: "text/csv;charset=utf-8" },
  { id: "phrases", extension: "phrases.csv", mime: "text/csv;charset=utf-8" },
  { id: "anki", extension: "anki.txt", mime: "text/tab-separated-values;charset=utf-8" },
];
