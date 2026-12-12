import test from "node:test";
import assert from "node:assert/strict";
import { registerOffline } from "../../src/pwa/register.js";

test("dev does not register a worker", () => {
  let calls = 0;
  registerOffline({
    prod: false,
    nav: { serviceWorker: { register() { calls += 1; } } },
    win: { addEventListener() { calls += 1; } },
  });
  assert.equal(calls, 0);
});

test("production registers the worker once the page has loaded", () => {
  let registered = null;
  const listeners = {};
  registerOffline({
    prod: true,
    nav: {
      serviceWorker: {
        register(url, options) {
          registered = { url, options };
          return Promise.resolve();
        },
      },
    },
    win: {
      addEventListener(type, fn) {
        listeners[type] = fn;
      },
    },
  });

  assert.equal(registered, null);
  listeners.load();
  assert.deepEqual(registered, {
    url: "/sw.js",
    options: { scope: "/", updateViaCache: "none" },
  });
});
