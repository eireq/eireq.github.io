// Loading the news half of the map.
//
// Three sources, in this order:
//   1. /data/coldwar-feed.json — written by .github/workflows/coldwar-feed.yml
//      from GDELT + every wire feed. Same origin, so it always works.
//   2. LIVE_SOURCES — the handful of feeds that send a CORS header, fetched
//      straight from the browser so the page has genuinely live headlines even
//      if the snapshot is half an hour old.
//   3. PROXIED_SOURCES — the good wires that send no CORS header, read through
//      our own Cloudflare Worker (cloudflare/coldwar-proxy.js). Skipped entirely
//      until PROXY_URL is set, so an undeployed proxy costs nothing.
//
// /data/ is excluded from the service worker cache (see src/pwa/cachePolicy.js),
// so a stale snapshot never survives a reload.

import { LIVE_SOURCES, PROXIED_SOURCES, PROXY_URL } from "./situation.js";
import { buildFeed, parseRssItems } from "./logic.js";

const SNAPSHOT_URL = "/data/coldwar-feed.json";
const TIMEOUT_MS = 9000;

async function fetchText(url, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function loadSnapshot() {
  try {
    const text = await fetchText(SNAPSHOT_URL);
    const data = JSON.parse(text);
    if (!Array.isArray(data?.items)) throw new Error("no items");
    return {
      items: data.items,
      generatedAt: data.generatedAt || null,
      sources: data.sources || [],
      ok: true,
    };
  } catch {
    return { items: [], generatedAt: null, sources: [], ok: false };
  }
}

export async function loadLive() {
  const results = await Promise.allSettled(
    LIVE_SOURCES.map(async (source) => {
      const xml = await fetchText(source.url);
      return parseRssItems(xml, { source: source.name, limit: 25 });
    }),
  );

  const items = [];
  const used = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value.length) {
      items.push(...result.value);
      used.push(LIVE_SOURCES[index].name);
    }
  });

  return { items, sources: used };
}

/** The blocked wires, read through our own worker. Empty if it is not deployed. */
export async function loadProxied() {
  if (!PROXY_URL) return { items: [], sources: [] };

  const results = await Promise.allSettled(
    PROXIED_SOURCES.map(async (source) => {
      const xml = await fetchText(`${PROXY_URL}?url=${encodeURIComponent(source.url)}`);
      return parseRssItems(xml, { source: source.name, limit: 15 });
    }),
  );

  const items = [];
  const used = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value.length) {
      items.push(...result.value);
      used.push(PROXIED_SOURCES[index].name);
    }
  });

  return { items, sources: used };
}

/** Everything the page needs, merged, tagged, and sorted. */
export async function loadFeed({ now = Date.now() } = {}) {
  const [snapshot, live, proxied] = await Promise.all([
    loadSnapshot(),
    loadLive(),
    loadProxied(),
  ]);
  const items = buildFeed({
    snapshot: snapshot.items,
    live: [...proxied.items, ...live.items],
    now,
  });

  return {
    items,
    generatedAt: snapshot.generatedAt,
    snapshotOk: snapshot.ok,
    liveSources: live.sources,
    proxiedSources: proxied.sources,
    snapshotSources: snapshot.sources,
  };
}

/** "3 hours ago", "12 min ago", "just now". */
export function agoLabel(time, now = Date.now()) {
  if (!time) return "undated";
  const diff = now - Date.parse(time);
  if (!Number.isFinite(diff) || diff < 0) return "just now";
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}
