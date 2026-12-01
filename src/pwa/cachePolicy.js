// what the service worker is allowed to answer from cache.
// leaderboards, map tiles, wikipedia, and the jworld outlines stay on the network.

export function precacheName(urls) {
  const joined = [...urls].sort().join("\n");
  let hash = 2166136261;
  for (let i = 0; i < joined.length; i += 1) {
    hash ^= joined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `eire-precache-${(hash >>> 0).toString(36)}`;
}

// the flag image cache lives beside this one and has to survive an update
export function stalePrecacheNames(keys, current) {
  return keys.filter((key) => key.startsWith("eire-precache-") && key !== current);
}

export function isAppAsset(pathname) {
  if (pathname === "/manifest.webmanifest" || pathname === "/favicon.ico") return true;
  if (pathname.startsWith("/icons/") && /\.png$/i.test(pathname)) return true;
  return (
    pathname.startsWith("/assets/") &&
    /\.(?:js|mjs|css|woff2?|ttf|otf)$/i.test(pathname)
  );
}

export function cachePlan(rawUrl, { method = "GET", mode = "", destination = "", origin } = {}) {
  let url;
  try {
    url = new URL(rawUrl, origin);
  } catch {
    return "ignore";
  }

  if (method !== "GET") return "ignore";
  if (!origin || url.origin !== origin) return "ignore";

  const path = url.pathname;
  if (path === "/sw.js") return "ignore";
  // natural-earth files for jworld. big, and useless without the tile server
  if (path === "/data" || path.startsWith("/data/")) return "ignore";

  const document =
    mode === "navigate" || destination === "document" || destination === "iframe";
  if (document) return "navigation";
  if (isAppAsset(path)) return "asset";
  return "ignore";
}
