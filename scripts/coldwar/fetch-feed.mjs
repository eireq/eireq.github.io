// Builds public/data/coldwar-feed.json for the cold war map.
//
// Runs in the coldwar-feed workflow (and by hand with `node scripts/coldwar/fetch-feed.mjs`).
// GDELT and most news feeds send no CORS header, so the browser cannot call them;
// this script can, and the page then reads one small same-origin JSON file.
//
// Design notes:
//   - every source is optional. one dead feed must not empty the file.
//   - GDELT rate-limits hard (429s from ordinary machines), so it is tried once
//     per query with a delay, and skipped entirely if it keeps refusing.
//   - output is capped so the file stays small enough to fetch on a phone.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { GDELT_QUERIES, SNAPSHOT_SOURCES } from "../../src/coldwar/situation.js";
import { FEED_LIMIT, MAX_AGE_HOURS, buildFeed, parseRssItems, stripTags } from "../../src/coldwar/logic.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const outFile = join(root, "public", "data", "coldwar-feed.json");

// One number for both halves: the caps inside buildFeed are proportions of the
// limit, so the snapshot and the browser have to agree on it.
const MAX_ITEMS = FEED_LIMIT;
const TIMEOUT_MS = 20000;
const USER_AGENT =
  "eireq-coldwar-feed/1.0 (+https://eireq.github.io/coldwar; static site snapshot builder)";

async function get(url, { accept = "*/*" } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": USER_AGENT, accept },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRss(source) {
  const text = await get(source.url, {
    accept: "application/rss+xml, application/xml, text/xml, */*",
  });
  if (/^\s*</.test(text) === false) throw new Error("not xml");
  return parseRssItems(text, { source: source.name, limit: 25 });
}

async function fetchGdelt(query) {
  const url =
    "https://api.gdeltproject.org/api/v2/doc/doc" +
    `?query=${encodeURIComponent(query)}` +
    "&mode=artlist&maxrecords=15&format=json&sort=datedesc&timespan=3d";
  const text = await get(url, { accept: "application/json" });
  const data = JSON.parse(text);
  const articles = data?.articles;
  if (!Array.isArray(articles)) throw new Error("no articles");

  return articles.map((article) => ({
    title: stripTags(article.title),
    summary: "",
    link: article.url || "",
    source: `gdelt · ${article.domain || "unknown"}`,
    time: gdeltDate(article.seendate),
  }));
}

// GDELT uses YYYYMMDDTHHMMSSZ
function gdeltDate(value) {
  const match = String(value || "").match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  return `${y}-${mo}-${d}T${h}:${mi}:${s}.000Z`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const items = [];
  const usedSources = [];
  const failures = [];

  const rssResults = await Promise.allSettled(SNAPSHOT_SOURCES.map(fetchRss));
  rssResults.forEach((result, index) => {
    const source = SNAPSHOT_SOURCES[index];
    if (result.status === "fulfilled" && result.value.length) {
      // a feed can answer 200 and still be dead: wsj served january 2025 for a
      // day. if every item is old, say so instead of quietly padding the file.
      const fresh = result.value.filter((item) => {
        const stamp = Date.parse(item.time || "");
        return !Number.isFinite(stamp) || Date.now() - stamp < MAX_AGE_HOURS * 36e5;
      });
      if (!fresh.length) {
        failures.push(`${source.name} (stale)`);
        return;
      }
      items.push(...fresh);
      usedSources.push(source.name);
    } else {
      failures.push(source.name);
    }
  });

  // GDELT: one query at a time, and stop asking after the first hard refusal
  let gdeltBlocked = false;
  for (const query of GDELT_QUERIES) {
    if (gdeltBlocked) break;
    try {
      const found = await fetchGdelt(query);
      items.push(...found);
      if (!usedSources.includes("gdelt")) usedSources.push("gdelt");
    } catch (error) {
      if (/429|403/.test(String(error?.message))) gdeltBlocked = true;
      failures.push(`gdelt:${query}`);
    }
    await sleep(1200);
  }

  const tagged = buildFeed({ snapshot: items, live: [], limit: MAX_ITEMS });

  const payload = {
    generatedAt: new Date().toISOString(),
    sources: usedSources,
    failures,
    count: tagged.length,
    items: tagged.map((item) => ({
      title: item.title,
      summary: item.summary || "",
      link: item.link || "",
      source: item.source,
      time: item.time,
      regions: item.regions,
      severity: item.severity,
      relevant: true,
    })),
  };

  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, `${JSON.stringify(payload, null, 0)}\n`, "utf8");

  console.log(
    `wrote ${outFile}: ${tagged.length} items from ${usedSources.length} sources` +
      (failures.length ? `, ${failures.length} failures` : ""),
  );
}

main().catch((error) => {
  console.error("coldwar feed failed:", error);
  process.exitCode = 1;
});
