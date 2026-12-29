import test from "node:test";
import assert from "node:assert/strict";
import { MAX_AGE_MS, PENDING_KEY, scoreEntry, writePending } from "../../src/run/pendingScores.js";
import {
  dismissRejected,
  flushPending,
  renameQueued,
  requeueRejected,
  summarize,
} from "../../src/run/scoreSync.js";

function memoryStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    dump: () => Object.fromEntries(map),
  };
}

const RUN = { game: "kerf", name: "eire", score: 900, distance: 900 };

// a stand-in for shared/db.js: it records every call and answers with whatever
// the test set up, so the sync can be checked without a network
function fakeDb(answers = []) {
  const calls = [];
  const queue = [...answers];
  return {
    calls,
    ready: () => true,
    async submitRunScore(score) {
      calls.push(score);
      const answer = queue.shift();
      return answer ?? { ok: true };
    },
  };
}

test("nothing queued means nothing is sent", async () => {
  const db = fakeDb();
  const report = await flushPending({ list: [], db, storage: memoryStore() });
  assert.equal(db.calls.length, 0);
  assert.equal(report.pending.length, 0);
  assert.deepEqual(report.submitted, []);
});

test("a queued score goes out with the id it was given", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const db = fakeDb([{ ok: true }]);
  const storage = memoryStore();
  const report = await flushPending({ list: [entry], db, storage, now: 2000 });

  assert.equal(db.calls.length, 1);
  assert.equal(db.calls[0].clientId, entry.id);
  assert.equal(db.calls[0].game, "kerf");
  assert.equal(db.calls[0].score, 900);
  assert.deepEqual(report.submitted.map((item) => item.id), [entry.id]);
  assert.deepEqual(report.pending, []);
});

test("a run that never left the device stays queued across a reload", async () => {
  const storage = memoryStore();
  const entry = scoreEntry(RUN, { now: 1000 });
  writePending([entry], storage);

  // offline: the db is not ready, so the flush is blocked and charges nothing
  const offline = { ready: () => false, submitRunScore: async () => ({ ok: true }) };
  const first = await flushPending({ storage, db: offline, now: 2000 });
  assert.equal(first.blocked, true);
  assert.equal(first.pending[0].attempts, 0);
  assert.equal(storage.getItem(PENDING_KEY).includes(entry.id), true);

  // back online in the next visit, with the queue read back from storage
  const second = await flushPending({ storage, db: fakeDb([{ ok: true }]), now: 3000 });
  assert.deepEqual(second.submitted.map((item) => item.id), [entry.id]);
  assert.equal(storage.getItem(PENDING_KEY), "[]");
});

test("a retry that collides with the first attempt counts as sent", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const db = fakeDb([{ ok: false, error: "duplicate key value violates unique constraint", code: "23505" }]);
  const report = await flushPending({ list: [entry], db, storage: memoryStore(), now: 2000 });
  assert.equal(report.submitted.length, 1);
  assert.equal(report.pending.length, 0);
});

test("a dropped connection leaves the entry waiting, not rejected", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const storage = memoryStore();
  const db = fakeDb([{ ok: false, error: "Failed to fetch" }]);
  const report = await flushPending({ list: [entry], db, storage, now: 2000 });

  assert.equal(report.failed.length, 1);
  assert.equal(report.rejected.length, 0);
  const kept = report.pending[0];
  assert.equal(kept.id, entry.id);
  assert.equal(kept.status, "pending");
  assert.equal(kept.attempts, 1);
  assert.match(kept.lastError, /fetch/i);
  assert.equal(storage.getItem(PENDING_KEY).includes(entry.id), true);
});

test("a score the board will never take is rejected once and kept out of the queue", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const storage = memoryStore();
  const db = fakeDb([
    { ok: false, error: "new row violates row-level security policy", code: "42501" },
  ]);
  const report = await flushPending({ list: [entry], db, storage, now: 2000 });

  assert.equal(report.rejected.length, 1);
  assert.equal(report.pending[0].status, "rejected");
  assert.equal(report.pending[0].attempts, 1);

  // a rejected entry is not sent again on the next flush
  const again = fakeDb();
  await flushPending({ storage, db: again, now: 3000 });
  assert.equal(again.calls.length, 0);
});

test("a rejected entry can be dismissed", () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const storage = memoryStore();
  const dead = { ...entry, status: "rejected" };
  writePending([dead], storage);
  assert.deepEqual(dismissRejected([dead], entry.id, storage), []);
  assert.equal(storage.getItem(PENDING_KEY), "[]");
});

test("a rejected score can be retried after its cause is fixed", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const dead = { ...entry, status: "rejected", lastError: "missing column" };
  const storage = memoryStore();
  writePending([dead], storage);

  const queued = requeueRejected([dead], entry.id, storage);
  assert.equal(queued[0].status, "pending");
  assert.equal(queued[0].lastError, "");

  const report = await flushPending({
    list: queued,
    db: fakeDb([{ ok: true }]),
    storage,
    now: 2000,
  });
  assert.deepEqual(report.submitted.map((item) => item.id), [entry.id]);
  assert.deepEqual(report.pending, []);
});

test("a score older than the window is not sent at all", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const db = fakeDb();
  const storage = memoryStore();
  writePending([entry], storage);
  const report = await flushPending({ storage, db, now: 1000 + MAX_AGE_MS + 1 });
  assert.equal(db.calls.length, 0);
  assert.deepEqual(report.expired.map((item) => item.id), [entry.id]);
  assert.equal(storage.getItem(PENDING_KEY), "[]");
});

test("several offline runs go up in the order they were played", async () => {
  const list = [100, 200, 300].map((score, index) =>
    scoreEntry({ ...RUN, score }, { now: 1000 + index }),
  );
  const db = fakeDb([{ ok: true }, { ok: true }, { ok: true }]);
  await flushPending({ list, db, storage: memoryStore(), now: 5000 });
  assert.deepEqual(db.calls.map((call) => call.score), [100, 200, 300]);
});

test("one failure does not stop the rest of the queue", async () => {
  const list = [100, 200].map((score, index) => scoreEntry({ ...RUN, score }, { now: 1000 + index }));
  const db = fakeDb([{ ok: false, error: "Failed to fetch" }, { ok: true }]);
  const report = await flushPending({ list, db, storage: memoryStore(), now: 5000 });
  assert.equal(report.submitted.length, 1);
  assert.equal(report.pending.length, 1);
  assert.equal(report.pending[0].score, 100);
});

test("a thrown request is treated like a failed one", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const db = {
    ready: () => true,
    async submitRunScore() {
      throw new Error("network down");
    },
  };
  const report = await flushPending({ list: [entry], db, storage: memoryStore(), now: 2000 });
  assert.equal(report.failed.length, 1);
  assert.equal(report.pending[0].status, "pending");
});

test("a missing database blocks the flush without losing anything", async () => {
  const entry = scoreEntry(RUN, { now: 1000 });
  const report = await flushPending({ list: [entry], db: null, storage: memoryStore(), now: 2000 });
  assert.equal(report.blocked, true);
  assert.equal(report.pending.length, 1);
  assert.equal(report.pending[0].attempts, 0);
});

test("renaming a queued run only touches that entry", () => {
  const first = scoreEntry(RUN, { now: 1000 });
  const second = scoreEntry({ ...RUN, score: 50 }, { now: 2000 });
  const storage = memoryStore();
  const next = renameQueued([first, second], first.id, "  someone  ", storage);
  assert.equal(next[0].name, "someone");
  assert.equal(next[1].name, "eire");
});

test("the summary counts what still needs sending", () => {
  const list = [
    scoreEntry(RUN, { now: 1000 }),
    { ...scoreEntry({ ...RUN, score: 10 }, { now: 2000 }), status: "rejected" },
  ];
  assert.deepEqual(summarize(list), { total: 2, waiting: 1, rejected: 1 });
  assert.deepEqual(summarize(null), { total: 0, waiting: 0, rejected: 0 });
});
