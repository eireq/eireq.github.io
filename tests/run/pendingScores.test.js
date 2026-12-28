import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ENTRIES,
  MAX_AGE_MS,
  PENDING_KEY,
  classifySubmissionError,
  isExpired,
  makeEntryId,
  normalizeEntry,
  queueScore,
  readPending,
  scoreEntry,
  writePending,
} from "../../src/run/pendingScores.js";

function memoryStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    dump: () => Object.fromEntries(map),
  };
}

const RUN = {
  game: "kerf",
  name: "eire",
  score: 1234,
  distance: 1234,
};

test("a finished run becomes a queued entry with its own id", () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  assert.equal(entry.game, "kerf");
  assert.equal(entry.name, "eire");
  assert.equal(entry.score, 1234);
  assert.equal(entry.distance, 1234);
  assert.equal(entry.queuedAt, 1000);
  assert.equal(entry.status, "pending");
  assert.match(entry.id, /^[a-z0-9]{12}$/);
});

test("ids avoid the characters people misread", () => {
  const ids = new Set();
  for (let i = 0; i < 200; i += 1) ids.add(makeEntryId());
  assert.equal(ids.size, 200);
  for (const id of ids) assert.doesNotMatch(id, /[lo01]/);
});

test("a broken entry is dropped rather than queued", () => {
  assert.equal(normalizeEntry(null), null);
  assert.equal(normalizeEntry({}), null);
  assert.equal(scoreEntry({ game: "", score: 10 }), null);
  assert.equal(scoreEntry({ game: "kerf", score: Number.NaN }), null);
  assert.equal(scoreEntry({ game: "kerf", score: 10 }, { now: 0 }), null);
});

test("the queue round-trips through storage and survives a reload", () => {
  const store = memoryStore();
  const entry = scoreEntry(RUN, { now: 5000 });
  writePending([entry], store);
  const loaded = readPending(store);
  assert.deepEqual(loaded, [entry]);
  assert.ok(store.getItem(PENDING_KEY).includes(entry.id));
});

test("a corrupt or foreign payload reads as an empty queue", () => {
  assert.deepEqual(readPending(memoryStore({ [PENDING_KEY]: "not json" })), []);
  assert.deepEqual(readPending(memoryStore({ [PENDING_KEY]: '{"a":1}' })), []);
  const mixed = JSON.stringify([scoreEntry(RUN, { now: 1 }), { id: "nope" }]);
  assert.equal(readPending(memoryStore({ [PENDING_KEY]: mixed })).length, 1);
});

test("queueing the same entry twice keeps one copy", () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const once = queueScore([], entry);
  const twice = queueScore(once, entry);
  assert.equal(twice.length, 1);
  assert.equal(twice[0].id, entry.id);
});

test("the queue keeps the newest entries when it overflows", () => {
  let list = [];
  for (let index = 0; index < MAX_ENTRIES + 5; index += 1) {
    list = queueScore(list, scoreEntry({ ...RUN, score: index }, { now: 1000 + index }));
  }
  assert.equal(list.length, MAX_ENTRIES);
  assert.equal(list[list.length - 1].score, MAX_ENTRIES + 4);
  assert.equal(list[0].score, 5);
});

test("writing caps what is stored at the same limit", () => {
  const many = Array.from({ length: MAX_ENTRIES + 3 }, (_, index) =>
    scoreEntry({ ...RUN, score: index }, { now: 1000 + index }),
  );
  const store = memoryStore();
  const saved = writePending(many, store);
  assert.equal(saved.length, MAX_ENTRIES);
  assert.equal(readPending(store).length, MAX_ENTRIES);
});

test("a score too old to send is expired", () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  assert.equal(isExpired(entry, 1000 + MAX_AGE_MS), false);
  assert.equal(isExpired(entry, 1000 + MAX_AGE_MS + 1), true);
});

test("a duplicate key means the row already landed", () => {
  assert.equal(classifySubmissionError({ code: "23505", message: "duplicate key" }), "done");
});

test("a refusal that cannot change is a rejection", () => {
  assert.equal(
    classifySubmissionError({ code: "23514", message: "violates check constraint" }),
    "reject",
  );
  assert.equal(
    classifySubmissionError({ code: "42501", message: "new row violates row-level security policy" }),
    "reject",
  );
  assert.equal(classifySubmissionError({ code: "", message: "column client_id does not exist" }), "reject");
});

test("a network failure stays queued for the next try", () => {
  assert.equal(classifySubmissionError({ code: "", message: "Failed to fetch" }), "retry");
  assert.equal(classifySubmissionError({ code: "500", message: "internal error" }), "retry");
  assert.equal(classifySubmissionError(new Error("timeout")), "retry");
  assert.equal(classifySubmissionError(undefined), "retry");
});

test("storage that refuses to write does not throw", () => {
  const hostile = {
    getItem: () => null,
    setItem() {
      throw new Error("quota exceeded");
    },
  };
  const entry = scoreEntry(RUN, { now: 1000 });
  assert.equal(writePending([entry], hostile).length, 1);
  assert.deepEqual(readPending(hostile), []);
});
