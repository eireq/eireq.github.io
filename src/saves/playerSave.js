// One file for the progress and settings this browser keeps.
// The jWorld login token is left out. Nothing here is sent to a server.

export const SAVE_KIND = "eire-player";
export const SAVE_VERSION = 1;
export const MAX_SAVE_FILE = 2_000_000;

const MAX_VALUE = 400_000;
const MAX_TOTAL = 1_500_000;
const MAX_NAME = 30;
const RACING_MAX = 16;
const NAME_KEY = "eirePlayerName";
const RACING_KEY = "laneRunnerName";

const EXACT_KEYS = new Set([
  NAME_KEY,
  RACING_KEY,
  "eireLingo",
  "eireDum",
  "eireDailyPi",
  "eire-tier-list-v1",
  "eireDailyFlag",
  "eireEmojiClosest",
  "eireDailyOnion",
  "eireHexle",
  "eire-onion-scores",
  "eireCaveAchievements",
  "language",
  "flagdb-view",
  "hexo-setup",
  "hexo-intro",
  "hexo-guides",
  "connect-setup",
  "connect-intro",
  "jpol-history",
  "eireEirchessLearn",
  "eireEirchessGames",
  "eireFlagQuizSeen",
]);

const PREFIXES = ["eireRunBest:", "hexo-room:"];

// Shown on the saves screen, in this order.
export const SAVE_PIECES = [
  { id: "lingo", keys: ["eireLingo"] },
  { id: "dum", keys: ["eireDum"] },
  { id: "pi", keys: ["eireDailyPi"] },
  { id: "tiers", keys: ["eire-tier-list-v1"] },
  { id: "flag", keys: ["eireDailyFlag"] },
  { id: "closest", keys: ["eireEmojiClosest"] },
  { id: "onion", keys: ["eireDailyOnion", "eire-onion-scores"] },
  { id: "hexle", keys: ["eireHexle"] },
  { id: "runs", prefixes: ["eireRunBest:"] },
  { id: "achievements", keys: ["eireCaveAchievements"] },
  { id: "hexo", keys: ["hexo-setup", "hexo-intro", "hexo-guides"], prefixes: ["hexo-room:"] },
  { id: "connect", keys: ["connect-setup", "connect-intro"] },
  { id: "flagquiz", keys: ["eireFlagQuizSeen"] },
  { id: "eirchess", keys: ["eireEirchessLearn", "eireEirchessGames"] },
  { id: "language", keys: ["language"] },
  { id: "flagdb", keys: ["flagdb-view"] },
  { id: "jpol", keys: ["jpol-history"] },
];

function cleanName(value, max = MAX_NAME) {
  return String(value || "")
    .trim()
    .slice(0, max);
}

export function isPlayerSaveKey(key) {
  if (typeof key !== "string" || !/^[a-zA-Z0-9:_-]{1,64}$/.test(key)) return false;
  if (EXACT_KEYS.has(key)) return true;
  return PREFIXES.some((prefix) => key.startsWith(prefix) && key.length > prefix.length);
}

function listKeys(storage) {
  if (!storage || typeof storage.key !== "function") return [];
  const total = Number(storage.length) || 0;
  const keys = [];
  for (let index = 0; index < total; index += 1) {
    const key = storage.key(index);
    if (key) keys.push(key);
  }
  return keys;
}

function pieceIds(keys) {
  const names = new Set(keys);
  return SAVE_PIECES.filter((piece) => {
    if (piece.keys?.some((key) => names.has(key))) return true;
    return piece.prefixes?.some((prefix) =>
      [...names].some((key) => key.startsWith(prefix)),
    );
  }).map((piece) => piece.id);
}

export function presentPieces(storage) {
  return pieceIds(listKeys(storage).filter((key) => isPlayerSaveKey(key) && key !== NAME_KEY && key !== RACING_KEY));
}

export function collectPlayerSave(storage, now = new Date()) {
  const keys = Object.create(null);
  for (const key of listKeys(storage)) {
    if (!isPlayerSaveKey(key)) continue;
    const value = storage.getItem(key);
    if (typeof value !== "string" || value.length > MAX_VALUE) continue;
    keys[key] = value;
  }
  return {
    kind: SAVE_KIND,
    version: SAVE_VERSION,
    exportedAt: now.toISOString(),
    keys,
  };
}

export function playerSaveFilename(date = new Date()) {
  return `eire-saves-${date.toISOString().slice(0, 10)}.json`;
}

function asStored(entry) {
  if (typeof entry === "string") return entry;
  if (typeof entry === "number" && Number.isFinite(entry)) return JSON.stringify(entry);
  if (typeof entry === "boolean") return JSON.stringify(entry);
  if (entry && typeof entry === "object") return JSON.stringify(entry);
  return null;
}

function nameFromFile(keys) {
  const hasProfile = Object.prototype.hasOwnProperty.call(keys, NAME_KEY);
  const hasRacing = Object.prototype.hasOwnProperty.call(keys, RACING_KEY);
  if (!hasProfile && !hasRacing) return null;
  if (hasProfile) return cleanName(asStored(keys[NAME_KEY])) || "a guy";
  return cleanName(asStored(keys[RACING_KEY]), RACING_MAX) || "a guy";
}

export function importPlayerSave(input, storage) {
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false, error: "bad" };
  }

  const text = typeof input === "string" ? input : null;
  if (text != null && text.length > MAX_SAVE_FILE) return { ok: false, error: "big" };

  let data = input;
  if (text != null) {
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: "bad" };
    }
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "bad" };
  }
  if (data.kind !== SAVE_KIND || data.version !== SAVE_VERSION) {
    return { ok: false, error: "bad" };
  }
  if (!data.keys || typeof data.keys !== "object" || Array.isArray(data.keys)) {
    return { ok: false, error: "bad" };
  }

  const incoming = Object.create(null);
  for (const key of Object.keys(data.keys)) {
    if (!isPlayerSaveKey(key)) continue;
    incoming[key] = data.keys[key];
  }

  const prepared = Object.create(null);
  let total = 0;
  for (const key of Object.keys(incoming)) {
    if (key === NAME_KEY || key === RACING_KEY) continue;
    const value = asStored(incoming[key]);
    if (value == null) continue;
    if (value.length > MAX_VALUE) return { ok: false, error: "big" };
    total += value.length;
    if (total > MAX_TOTAL) return { ok: false, error: "big" };
    prepared[key] = value;
  }

  const name = nameFromFile(incoming);
  if (name) {
    prepared[NAME_KEY] = name;
    prepared[RACING_KEY] = name.slice(0, RACING_MAX);
  }

  const written = Object.keys(prepared);
  for (const key of written) storage.setItem(key, prepared[key]);

  return {
    ok: true,
    keys: written,
    pieces: pieceIds(written.filter((key) => key !== NAME_KEY && key !== RACING_KEY)),
  };
}
