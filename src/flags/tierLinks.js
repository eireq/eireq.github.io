import { decodeTierShare, encodeTierShare } from "./tierList.js";

// short share links for the tier list. the list itself is stored once in the
// shared database and the url only carries a code, so a full list fits in a
// message. the #t. hash and the PNG import stay as offline fallbacks.
export const TIER_LINK_TABLE = "tier_lists";
export const TIER_LINK_PATH = "/tiers/s/";

// no l, o, 0 or 1: a code read off a screen and typed by hand stays a code
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const CODE_LENGTH = 8;
const CODE_RE = /^[a-z0-9]{4,16}$/;
const MAX_PAYLOAD = 40000;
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

export function makeTierCode(random = defaultRandom) {
  let code = "";
  for (let index = 0; index < CODE_LENGTH; index += 1) {
    const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0));
    code += CODE_ALPHABET[Math.floor(roll * CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeTierCode(value) {
  const text = String(Array.isArray(value) ? value[0] ?? "" : value ?? "")
    .trim()
    .toLowerCase();
  return CODE_RE.test(text) ? text : "";
}

export function shortTierUrl(code, origin = "") {
  const clean = normalizeTierCode(code);
  if (!clean) return "";
  const base = String(origin || "").replace(/\/+$/, "");
  return `${base}${TIER_LINK_PATH}${clean}`;
}

// the long link is still a working link, so it is what a failed upload falls
// back to instead of leaving the visitor with nothing to paste
export function longTierUrl(state, origin = "") {
  const base = String(origin || "").replace(/\/+$/, "");
  return `${base}/tiers#t.${encodeTierShare(state)}`;
}

function isDuplicate(error) {
  return (
    error?.code === "23505" ||
    /duplicate key|unique constraint/i.test(String(error?.message || ""))
  );
}

// supabase is only pulled in when a link is actually made or opened, so the
// tier list page itself stays a light chunk
async function tierTable() {
  const { ensureGameDb } = await import("../shared/gameDb.js");
  const db = ensureGameDb();
  if (!db.ready()) return null;
  return db.client.from(TIER_LINK_TABLE);
}

export async function publishTierLink(state, options = {}) {
  const origin =
    options.origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  const payload = encodeTierShare(state);
  if (!payload || payload.length > MAX_PAYLOAD) {
    return { ok: false, error: "tier list too large" };
  }

  const table = options.table || (await tierTable());
  if (!table) return { ok: false, error: "database not configured" };

  let lastError = "could not save the tier list";
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const code = makeTierCode(options.random);
    const { error } = await table.insert({ code, payload });
    if (!error) return { ok: true, code, url: shortTierUrl(code, origin) };
    if (!isDuplicate(error)) return { ok: false, error: error.message || lastError };
    lastError = error.message || lastError;
  }
  return { ok: false, error: lastError };
}

export async function loadTierLink(code, options = {}) {
  const clean = normalizeTierCode(code);
  if (!clean) return { ok: false, error: "bad code" };

  const table = options.table || (await tierTable());
  if (!table) return { ok: false, error: "database not configured" };

  const { data, error } = await table
    .select("payload")
    .eq("code", clean)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data?.payload) return { ok: false, error: "not found" };

  const state = decodeTierShare(data.payload);
  if (!state) return { ok: false, error: "bad payload" };
  return { ok: true, state };
}

// which code this browser already opened. a short link is fetched once; after
// that the copy in this browser wins, so a reload keeps the edits made since
export const TIER_LINK_STORAGE_KEY = "eire-tier-list-link-v1";

export function readTierLinkCode() {
  try {
    return normalizeTierCode(localStorage.getItem(TIER_LINK_STORAGE_KEY));
  } catch {
    return "";
  }
}

export function writeTierLinkCode(code) {
  try {
    const clean = normalizeTierCode(code);
    if (clean) localStorage.setItem(TIER_LINK_STORAGE_KEY, clean);
  } catch {
    // private mode. the link still opens, it just re-fetches on reload
  }
}
