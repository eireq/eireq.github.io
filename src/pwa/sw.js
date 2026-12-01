import { cachePlan, precacheName, stalePrecacheNames } from "./cachePolicy.js";

const PRECACHE = __EIRE_PRECACHE__;
const CACHE = precacheName(PRECACHE);

async function put(cache, url, response) {
  if (!response.redirected) {
    await cache.put(url, response);
    return;
  }

  await cache.put(
    url,
    new Response(await response.blob(), {
      status: response.status,
      statusText: response.statusText,
      headers: new Headers(response.headers),
    }),
  );
}

async function fill(cache, urls) {
  const missed = [];
  for (const url of urls) {
    try {
      const response = await fetch(new Request(url, { cache: "reload" }));
      if (!response.ok) {
        missed.push(url);
        continue;
      }
      await put(cache, url, response);
    } catch {
      missed.push(url);
    }
  }

  const shell =
    (await cache.match("/index.html", { ignoreVary: true })) ||
    (await cache.match("/", { ignoreVary: true }));
  if (!shell) throw new Error(`offline shell missing (${missed.join(" ")})`);

  const assets = missed.filter((url) => url !== "/" && url !== "/index.html");
  if (assets.length) throw new Error(`offline precache missed ${assets.join(" ")}`);
}

async function fromNetworkOrShell(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE);
    const shell =
      (await cache.match("/index.html", { ignoreVary: true })) ||
      (await cache.match("/", { ignoreVary: true }));
    if (shell) return shell;
    return new Response("offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function fromCacheOrNetwork(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) await put(cache, request, response.clone());
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await fill(cache, PRECACHE);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(stalePrecacheNames(keys, CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const strategy = cachePlan(event.request.url, {
    method: event.request.method,
    mode: event.request.mode,
    destination: event.request.destination,
    origin: self.location.origin,
  });

  if (strategy === "navigation") {
    event.respondWith(fromNetworkOrShell(event.request));
    return;
  }

  if (strategy === "asset") event.respondWith(fromCacheOrNetwork(event.request));
});
