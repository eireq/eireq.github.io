// kerf and roof scores that finished without a connection.
//
// a run is queued the moment it ends, and the queue lives in localStorage, so
// it survives a reload, a closed tab, or a browser restart. the leaderboard is
// still online only: a queued score counts for nothing until it is sent, and
// the result screen says so instead of pretending it landed.
//
// delayed submissions are validated exactly like live ones - the same insert,
// the same database check constraints - with three extra rules on this side:
//
//   * an entry older than MAX_AGE_MS is not sent at all, so a score cannot
//     turn up on a board a month after it was played
//   * a score the database refuses for a reason that will not change (a check
//     constraint, row level security, a missing table) is marked rejected and
//     is never retried; the player sees it and can dismiss it
//   * every entry carries an id that is sent as run_scores.client_id, so a
//     retry after a lost response inserts nothing the second time

export const PENDING_KEY = "eireRunPendingScores";
export const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ENTRIES = 20;
export const MAX_SCORE = 10000000;

// no l, o, 0 or 1: an id read off a screen and typed by hand stays an id
const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const ID_LENGTH = 12;
const ID_RE = /^[a-z0-9]{6,40}$/;
const GAME_RE = /^[a-z][a-z-]{1,23}$/;
const STATUSES = new Set(["pending", "syncing", "rejected"]);

// a refusal that will be a refusal again next time
const PERMANENT_CODES = new Set([
  "23514", // check constraint
  "42501", // row level security / permission
  "22P02", // invalid input syntax
  "22003", // numeric out of range
  "42P01", // table does not exist
  "PGRST204", // column not in the schema cache
  "PGRST205", // table not in the schema cache
  "PGRST301", // bad or expired key
]);
const PERMANENT_TEXT =
  /row-level security|permission denied|violates check constraint|invalid input syntax|out of range|does not exist|schema cache|invalid api key|jwt/i;

function defaultRandom() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1);
    cryptoApi.getRandomValues(buffer);
    return buffer[0] / 4294967296;
  }
  return Math.random();
}

export function makeEntryId(random = defaultRandom) {
  let id = "";
  for (let index = 0; index < ID_LENGTH; index += 1) {
    const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0));
    id += ID_ALPHABET[Math.floor(roll * ID_ALPHABET.length)];
  }
  return id;
}

function cleanName(value) {
  return String(value ?? "").trim().slice(0, 16) || "a guy";
}

function wholeNumber(value, max) {
  const number = Math.floor(Number(value));
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.min(number, max);
}

export function normalizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id ?? "").trim();
  if (!ID_RE.test(id)) return null;
  const game = String(raw.game ?? "").trim();
  if (!GAME_RE.test(game)) return null;
  if (!Number.isFinite(Number(raw.score)) || Number(raw.score) < 0) return null;
  const queuedAt = Number(raw.queuedAt);
  if (!Number.isFinite(queuedAt) || queuedAt <= 0) return null;
  return {
    id,
    game,
    name: cleanName(raw.name),
    score: wholeNumber(raw.score, MAX_SCORE),
    distance: wholeNumber(raw.distance, MAX_SCORE),
    queuedAt: Math.floor(queuedAt),
    attempts: wholeNumber(raw.attempts, 999),
    status: STATUSES.has(raw.status) ? raw.status : "pending",
    lastError: String(raw.lastError ?? "").slice(0, 200),
  };
}

// one finished run, ready to sit in the queue
export function scoreEntry(run, options = {}) {
  return normalizeEntry({
    id: options.id || makeEntryId(options.random),
    game: run?.game,
    name: run?.name,
    score: run?.score,
    distance: run?.distance ?? run?.score,
    queuedAt: options.now ?? Date.now(),
    attempts: 0,
    status: "pending",
    lastError: "",
  });
}

function storageOf(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

export function readPending(storage) {
  const store = storageOf(storage);
  if (!store) return [];
  try {
    const raw = JSON.parse(store.getItem(PENDING_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => normalizeEntry(item))
      .filter(Boolean)
      .slice(-MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function writePending(list, storage) {
  const clean = (Array.isArray(list) ? list : [])
    .map((item) => normalizeEntry(item))
    .filter(Boolean)
    .slice(-MAX_ENTRIES);
  const store = storageOf(storage);
  if (store) {
    try {
      store.setItem(PENDING_KEY, JSON.stringify(clean));
    } catch {
      // private mode or a full quota: the run still shows on screen, it just
      // will not survive the reload
    }
  }
  return clean;
}

// the newest MAX_ENTRIES win, so a burst of offline runs cannot push the
// current one out of the queue
export function queueScore(list, entry) {
  const next = (Array.isArray(list) ? list : []).filter((item) => item?.id !== entry?.id);
  if (entry) next.push(entry);
  return next.slice(-MAX_ENTRIES);
}

export function isExpired(entry, now = Date.now()) {
  return Number(now) - Number(entry?.queuedAt || 0) > MAX_AGE_MS;
}

// "done" means the row is already there, so a retry of a submission whose
// response was lost does not turn into a second row
export function classifySubmissionError(error) {
  const code = String(error?.code ?? "");
  if (code === "23505") return "done";
  if (PERMANENT_CODES.has(code)) return "reject";
  const text = String(error?.message ?? error?.error ?? error ?? "");
  if (PERMANENT_TEXT.test(text)) return "reject";
  return "retry";
}
