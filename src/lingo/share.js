// Share codes for a lingo language.
//
// The .lingo.json download already moves a language between browsers, but only
// as a file. This gives a code you can paste into a message, plus a short link,
// using the same transport the tier list settled on (#60): the language is
// stored once in the shared table and the url carries only the code. No account,
// no server of our own.
//
// The payload is the tier-list shape with the 500-word map kept, because a
// language IS its words: unlike a tier list, nothing here can be rebuilt from
// ids alone.
//
// Kept free of DOM and storage so it tests on its own; LingoView.vue does the
// paste box and the status line.

import { normalizeLanguage, WORDS } from "./lingo.js";

export const LINGO_LINK_TABLE = "lingo_languages";
export const LINGO_LINK_PATH = "/lingo/s/";

// Same alphabet as the tier codes: no l, o, 0 or 1, so a code read off a screen
// and typed by hand stays a code.
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const CODE_LENGTH = 8;
const CODE_RE = /^[a-z0-9]{4,16}$/;
export const MAX_PAYLOAD = 40000;
const ATTEMPTS = 4;

function defaultRandom() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1);
    cryptoApi.getRandomValues(buffer);
    return buffer[0] / 4294967296;
  }
  return Math.random();
}

export function makeLingoCode(random = defaultRandom) {
  let code = "";
  for (let index = 0; index < CODE_LENGTH; index += 1) {
    const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0));
    code += CODE_ALPHABET[Math.floor(roll * CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeLingoCode(value) {
  const text = String(Array.isArray(value) ? value[0] ?? "" : value ?? "")
    .trim()
    .toLowerCase();
  return CODE_RE.test(text) ? text : "";
}

export function shortLingoUrl(code, origin = "") {
  const clean = normalizeLingoCode(code);
  if (!clean) return "";
  const base = String(origin || "").replace(/\/+$/, "");
  return `${base}${LINGO_LINK_PATH}${clean}`;
}

// base64url, the same encoding the tier list uses, so one decoder style covers
// both and neither needs a compression library
function bytesToBinary(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return binary;
}

function binaryToBytes(binary) {
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/**
 * Pack a language into a code payload.
 *
 * Only the words that were named are written, and they are written as a list of
 * [index, word] pairs against WORDS rather than as an object keyed by id. That
 * keeps the payload small — most languages name a handful of the 500 — and it
 * means a renamed word id cannot silently carry over to the wrong word.
 */
export function encodeLingoShare(language) {
  const clean = normalizeLanguage(language);
  const index = new Map(WORDS.map((word, position) => [word.id, position]));

  const words = [];
  for (const [id, text] of Object.entries(clean.words)) {
    const position = index.get(id);
    if (position === undefined) continue;
    words.push([position, text]);
  }
  // stable order, so the same language always encodes to the same code
  words.sort((a, b) => a[0] - b[0]);

  const phrases = clean.phrases.map((phrase) => [phrase.from, phrase.to]);
  const payload = { v: 1, n: clean.name, w: words, p: phrases };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return btoa(bytesToBinary(bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

/** Unpack a payload back into a language, or null if it is not one of ours. */
export function decodeLingoShare(token) {
  try {
    const text = String(token || "");
    if (!text || text.length > MAX_PAYLOAD * 2) return null;
    const padded = text.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
    const binary = atob(padded + pad);
    const payload = JSON.parse(new TextDecoder().decode(binaryToBytes(binary)));
    if (!payload || payload.v !== 1 || !Array.isArray(payload.w)) return null;

    const words = {};
    for (const row of payload.w) {
      if (!Array.isArray(row)) continue;
      const word = WORDS[row[0]];
      if (!word) continue;
      if (typeof row[1] !== "string") continue;
      words[word.id] = row[1];
    }

    const phrases = (Array.isArray(payload.p) ? payload.p : [])
      .filter((row) => Array.isArray(row))
      .map((row, position) => ({
        id: `p${position}`,
        from: typeof row[0] === "string" ? row[0] : "",
        to: typeof row[1] === "string" ? row[1] : "",
      }));

    // normalizeLanguage is the same gate an imported file goes through, so a
    // shared language cannot arrive in a state a downloaded one could not
    return normalizeLanguage({ name: payload.n, words, phrases });
  } catch {
    return null;
  }
}

function isDuplicate(error) {
  return (
    error?.code === "23505" ||
    /duplicate key|unique constraint/i.test(String(error?.message || ""))
  );
}

// supabase is only pulled in when a link is actually made or opened, so the
// lingo page itself stays a light chunk.
//
// Returns null rather than throwing when the site is running without a
// database config (a plain node import, or a build with the env vars missing),
// so the page can say "sharing is off" instead of dying on the click.
async function lingoTable() {
  try {
    const { ensureGameDb } = await import("../shared/gameDb.js");
    const db = ensureGameDb();
    if (!db.ready()) return null;
    return db.client.from(LINGO_LINK_TABLE);
  } catch {
    return null;
  }
}

export async function publishLingoLink(language, options = {}) {
  const origin =
    options.origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  const payload = encodeLingoShare(language);
  if (!payload) {
    return { ok: false, error: "nothing to share" };
  }
  if (payload.length > MAX_PAYLOAD) {
    // A real language is nowhere near this: a complete 500-word language with
    // ten-character words is about 12k. Only one built out of very long words
    // gets here, and it must say so rather than fail as "database not
    // configured" or silently truncate.
    return { ok: false, error: "too large", tooLarge: true, size: payload.length };
  }

  // an explicit null means "there is no table", which is how the tests exercise
  // the failure path without reaching for the network
  const table = options.table !== undefined ? options.table : await lingoTable();
  if (!table) return { ok: false, error: "database not configured" };

  let lastError = "could not save the language";
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const code = makeLingoCode(options.random);
    const { error } = await table.insert({ code, payload });
    if (!error) return { ok: true, code, url: shortLingoUrl(code, origin) };
    if (!isDuplicate(error)) return { ok: false, error: error.message || lastError };
    lastError = error.message || lastError;
  }
  return { ok: false, error: lastError };
}

export async function loadLingoLink(code, options = {}) {
  const clean = normalizeLingoCode(code);
  if (!clean) return { ok: false, error: "bad code" };

  const table = options.table !== undefined ? options.table : await lingoTable();
  if (!table) return { ok: false, error: "database not configured" };

  const { data, error } = await table
    .select("payload")
    .eq("code", clean)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data?.payload) return { ok: false, error: "not found" };

  const language = decodeLingoShare(data.payload);
  if (!language) return { ok: false, error: "bad payload" };
  return { ok: true, language };
}

/**
 * The code out of whatever someone pasted.
 *
 * A person will paste the short link, the code on its own, or a link with
 * trailing punctuation from a chat client, so accept all three rather than
 * making them find the exact substring.
 */
export function codeFromPaste(text) {
  const raw = String(text || "").trim();
  if (!raw) return "";

  const direct = normalizeLingoCode(raw);
  if (direct) return direct;

  // a url, with or without the scheme, and possibly with punctuation after it
  const match = raw.match(/\/lingo\/s\/([a-z0-9]{4,16})/i);
  if (match) return normalizeLingoCode(match[1]);

  // a bare code wrapped in quotes or brackets
  const stripped = raw.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
  return normalizeLingoCode(stripped);
}

export function encodeLingoHash(language) {
  return `#l.${encodeLingoShare(language)}`;
}
