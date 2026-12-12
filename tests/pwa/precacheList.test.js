import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { precacheUrls } from "../../src/pwa/precacheList.js";

test("the precache is the shell and the built assets", () => {
  const dist = mkdtempSync(join(tmpdir(), "eire-precache-"));
  mkdirSync(join(dist, "assets"), { recursive: true });
  mkdirSync(join(dist, "icons"), { recursive: true });
  mkdirSync(join(dist, "data"), { recursive: true });
  mkdirSync(join(dist, "tiers"), { recursive: true });

  writeFileSync(join(dist, "index.html"), "<html></html>");
  writeFileSync(join(dist, "manifest.webmanifest"), "{}");
  writeFileSync(join(dist, "favicon.ico"), "");
  writeFileSync(join(dist, "icons", "icon-192.png"), "");
  writeFileSync(join(dist, "icons", "icon-512.png"), "");
  writeFileSync(join(dist, "assets", "index-abc.js"), "");
  writeFileSync(join(dist, "assets", "index-abc.css"), "");
  writeFileSync(join(dist, "assets", "index-abc.js.map"), "");
  writeFileSync(join(dist, "data", "ne_50m_admin_0_countries.geojson"), "");
  writeFileSync(join(dist, "tiers", "index.html"), "");
  writeFileSync(join(dist, "sw.js"), "");

  assert.deepEqual(precacheUrls(dist), [
    "/",
    "/assets/index-abc.css",
    "/assets/index-abc.js",
    "/favicon.ico",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/index.html",
    "/manifest.webmanifest",
  ]);
});
