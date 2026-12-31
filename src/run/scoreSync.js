// sending the queue in src/run/pendingScores.js to the leaderboard.
//
// the whole queue is flushed in order, oldest first, so a device that played
// three runs offline posts them in the order they happened. anything the
// database will refuse again is kept as "rejected" instead of being retried
// forever, and anything that failed for a reason that might clear (a dropped
// connection, a timeout, a 5xx) stays queued for the next attempt.

import {
  classifySubmissionError,
  isExpired,
  readPending,
  writePending,
} from "./pendingScores.js";

function defaultDb() {
  try {
    return globalThis.window?.db || null;
  } catch {
    return null;
  }
}

export function summarize(list) {
  const entries = Array.isArray(list) ? list : [];
  return {
    total: entries.length,
    waiting: entries.filter((entry) => entry.status !== "rejected").length,
    rejected: entries.filter((entry) => entry.status === "rejected").length,
  };
}

export async function flushPending(options = {}) {
  const storage = options.storage;
  const db = options.db || defaultDb();
  const now = Number(options.now ?? Date.now());
  const list = options.list ? [...options.list] : readPending(storage);

  const report = {
    submitted: [],
    rejected: [],
    expired: [],
    failed: [],
    blocked: false,
    pending: list,
  };
  if (!list.length) return report;

  if (!db || typeof db.submitRunScore !== "function" || !db.ready?.()) {
    // nothing was attempted, so nothing is charged against an entry
    report.blocked = true;
    return report;
  }

  const keep = [];
  const rejected = [];
  for (const entry of list) {
    if (entry.status === "rejected") {
      // already refused for a reason that will not change; kept only so the
      // player can see it, retry after fixing the cause, or dismiss it
      rejected.push(entry);
      continue;
    }
    if (isExpired(entry, now)) {
      report.expired.push(entry);
      continue;
    }

    let response;
    try {
      response = await db.submitRunScore({
        game: entry.game,
        name: entry.name,
        score: entry.score,
        distance: entry.distance,
        clientId: entry.id,
      });
    } catch (error) {
      response = { ok: false, error: String(error?.message || error), code: "" };
    }

    if (response?.ok) {
      report.submitted.push(entry);
      continue;
    }

    const verdict = classifySubmissionError({ code: response?.code, message: response?.error });
    if (verdict === "done") {
      // the row is already there: an earlier attempt landed and its answer was lost
      report.submitted.push(entry);
      continue;
    }
    if (verdict === "reject") {
      const dead = {
        ...entry,
        status: "rejected",
        attempts: entry.attempts + 1,
        lastError: String(response?.error || "rejected"),
      };
      rejected.push(dead);
      report.rejected.push(dead);
      continue;
    }

    report.failed.push(entry);
    keep.push({
      ...entry,
      status: "pending",
      attempts: entry.attempts + 1,
      lastError: String(response?.error || "not sent"),
    });
  }

  report.pending = writePending([...keep, ...rejected], storage);
  return report;
}

export function dismissRejected(list, id, storage) {
  const next = (Array.isArray(list) ? list : []).filter((entry) => entry.id !== id);
  return writePending(next, storage);
}

export function requeueRejected(list, id, storage) {
  const next = (Array.isArray(list) ? list : []).map((entry) =>
    entry.id === id && entry.status === "rejected"
      ? { ...entry, status: "pending", lastError: "" }
      : entry,
  );
  return writePending(next, storage);
}

export function renameQueued(list, id, name, storage) {
  const clean = String(name ?? "").trim().slice(0, 16) || "a guy";
  const next = (Array.isArray(list) ? list : []).map((entry) =>
    entry.id === id ? { ...entry, name: clean } : entry,
  );
  return writePending(next, storage);
}
