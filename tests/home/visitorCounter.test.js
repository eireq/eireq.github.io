// The counter must be inert until someone sets a code, and must never break the
// homepage when the network, the account, or an adblocker says no. These tests
// cover both halves without touching the real GoatCounter.
import assert from "node:assert/strict";
import test from "node:test";

import {
  counterApiUrl,
  counterCode,
  counterScriptUrl,
  fetchVisitCount,
  installCounter,
} from "../../src/home/visitorCounter.js";

function fakeDocument() {
  const appended = [];
  const script = () => ({
    setAttribute() {},
    addEventListener(event, handler) {
      this["on" + event] = handler;
    },
  });
  return {
    appended,
    documentElement: { getAttribute: () => null },
    body: { appendChild: (node) => appended.push(node) },
    querySelector: () => null,
    createElement: () => {
      const node = script();
      node.async = false;
      node.src = "";
      return node;
    },
  };
}

test("nothing is configured, nothing is loaded", async () => {
  const doc = fakeDocument();
  assert.equal(counterCode(), "");
  assert.equal(counterScriptUrl(), "");
  assert.equal(counterApiUrl(), "");
  assert.equal(await installCounter({ code: "", doc }), false);
  assert.equal(doc.appended.length, 0);
  assert.equal(await fetchVisitCount({ code: "", fetchImpl: () => assert.fail("no request") }), null);
});

test("a configured code builds the two goatcounter urls", () => {
  assert.equal(counterScriptUrl("eireq"), "https://eireq.goatcounter.com/count");
  assert.equal(counterApiUrl("eireq"), "https://eireq.goatcounter.com/counter/TOTAL.json");
});

test("a date range narrows the total without losing the path", () => {
  assert.equal(
    counterApiUrl("eireq", { start: "2026-12-31" }),
    "https://eireq.goatcounter.com/counter/TOTAL.json?start=2026-12-31",
  );
  assert.equal(
    counterApiUrl("eireq", { start: "2026-12-01", end: "2026-12-31" }),
    "https://eireq.goatcounter.com/counter/TOTAL.json?start=2026-12-01&end=2026-12-31",
  );
  assert.equal(counterApiUrl("eireq", {}), "https://eireq.goatcounter.com/counter/TOTAL.json");
  assert.equal(counterApiUrl("", { start: "2026-12-31" }), "");
});

test("the tracking script is appended once, and only once", async () => {
  const doc = fakeDocument();
  const pending = installCounter({ code: "eireq", doc });
  assert.equal(doc.appended.length, 1);
  assert.equal(doc.appended[0].src, "https://gc.zgo.at/count.js");
  assert.equal(doc.appended[0].async, true);
  doc.appended[0].onload();
  assert.equal(await pending, true);

  // a second call finds the tag already there and does nothing
  const again = fakeDocument();
  again.querySelector = () => ({});
  assert.equal(await installCounter({ code: "eireq", doc: again }), true);
  assert.equal(again.appended.length, 0);
});

test("the public count is parsed, and its thousands separators kept", async () => {
  const result = await fetchVisitCount({
    code: "eireq",
    fetchImpl: async () => ({ ok: true, json: async () => ({ count: "12,431" }) }),
  });
  assert.deepEqual(result, { text: "12,431", digits: "12431", value: 12431 });
});

test("a blocked, empty, or failed request is null, not an exception", async () => {
  const fail = async () => {
    throw new Error("blocked by an adblocker");
  };
  assert.equal(await fetchVisitCount({ code: "eireq", fetchImpl: fail }), null);
  assert.equal(
    await fetchVisitCount({ code: "eireq", fetchImpl: async () => ({ ok: false }) }),
    null,
  );
  assert.equal(
    await fetchVisitCount({
      code: "eireq",
      fetchImpl: async () => ({ ok: true, json: async () => ({}) }),
    }),
    null,
  );
  assert.equal(
    await fetchVisitCount({
      code: "eireq",
      fetchImpl: async () => ({ ok: true, json: async () => ({ count: "no data" }) }),
    }),
    null,
  );
});

test("a range is passed through to the request url", async () => {
  let requested;
  await fetchVisitCount({
    code: "eireq",
    start: "2026-12-31",
    fetchImpl: async (url) => {
      requested = url;
      return { ok: true, json: async () => ({ count: "3" }) };
    },
  });
  assert.equal(requested, "https://eireq.goatcounter.com/counter/TOTAL.json?start=2026-12-31");
});

test("the fetch is given a timeout so a hanging request cannot hold the page", async () => {
  let signal;
  await fetchVisitCount({
    code: "eireq",
    fetchImpl: async (_url, options) => {
      signal = options.signal;
      return { ok: true, json: async () => ({ count: "1" }) };
    },
  });
  assert.ok(signal, "expected an AbortSignal");
  assert.equal(signal.aborted, false);
});
