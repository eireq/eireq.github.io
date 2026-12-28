// A CORS proxy for the cold war feed, running on Cloudflare Workers.
//
// Why this exists: most of the good wires (BBC, Al Jazeera, Guardian, Meduza,
// Euronews, France 24, SCMP, Yonhap, Moscow Times) send no
// Access-Control-Allow-Origin, so the browser cannot read them directly and
// only the 30-minute snapshot carries them. A proxy adds that header, which
// lets the page fetch them live as well.
//
// It is deliberately narrow, because an open proxy is a bad neighbour:
//   - only the hosts on ALLOWED are fetched, so it cannot be used to reach
//     arbitrary sites
//   - only GET and HEAD
//   - the response is capped, so one request cannot stream forever
//   - CORS is granted to the site only
//   - nothing is logged or stored
//
// Deploy (needs a free Cloudflare account):
//   npx wrangler deploy cloudflare/coldwar-proxy.js --name coldwar-proxy \
//     --compatibility-date 2026-12-01
// then set PROXY_URL in src/coldwar/situation.js to the printed workers.dev url.
// Until that is done the page simply skips the proxy: every call is optional.

// exported so the site's tests can prove PROXIED_SOURCES is all allowed here
export const ALLOWED_HOSTS = new Set([
  "feeds.bbci.co.uk",
  "www.theguardian.com",
  "www.aljazeera.com",
  "www.euronews.com",
  "www.france24.com",
  "www.scmp.com",
  "en.yna.co.kr",
  "www.themoscowtimes.com",
  "meduza.io",
  "www.thehindu.com",
  "www.hindustantimes.com",
  "www.arabnews.com",
  "www.defenseone.com",
  "www.19fortyfive.com",
  "www.atlanticcouncil.org",
  "taskandpurpose.com",
  "news.un.org",
  "feeds.npr.org",
  "www.lemonde.fr",
  "thediplomat.com",
]);

// the site, plus localhost so the dev server can use it too
const ALLOWED_ORIGINS = new Set([
  "https://eireq.github.io",
  "http://localhost:5201",
  "http://127.0.0.1:5201",
]);

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 15000;

function corsHeaders(origin) {
  return {
    "access-control-allow-origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://eireq.github.io",
    "access-control-allow-methods": "GET, HEAD, OPTIONS",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("origin") || "";
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("method not allowed", { status: 405, headers: cors });
    }

    const target = new URL(request.url).searchParams.get("url");
    if (!target) {
      return new Response("missing ?url=", { status: 400, headers: cors });
    }

    let upstream;
    try {
      upstream = new URL(target);
    } catch {
      return new Response("bad url", { status: 400, headers: cors });
    }

    if (upstream.protocol !== "https:" || !ALLOWED_HOSTS.has(upstream.hostname)) {
      return new Response(`host not allowed: ${upstream.hostname}`, { status: 403, headers: cors });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(upstream.toString(), {
        signal: controller.signal,
        headers: {
          "user-agent": "eireq-coldwar-feed/1.0 (+https://eireq.github.io/coldwar)",
          accept: "application/rss+xml, application/xml, text/xml, */*",
        },
        redirect: "follow",
      });

      const body = await res.text();
      const trimmed = body.length > MAX_BYTES ? body.slice(0, MAX_BYTES) : body;

      return new Response(trimmed, {
        status: res.status,
        headers: {
          ...cors,
          "content-type": res.headers.get("content-type") || "application/xml; charset=utf-8",
          "cache-control": "public, max-age=120",
          "x-proxied-host": upstream.hostname,
        },
      });
    } catch (error) {
      return new Response(`upstream failed: ${error?.message || error}`, { status: 502, headers: cors });
    } finally {
      clearTimeout(timer);
    }
  },
};
