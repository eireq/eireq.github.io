// A CORS proxy for the cold war feed, and the clock that keeps its snapshot fresh.
//
// Two jobs in one worker, because they share the same account and secrets:
//
//   1. fetch()     — a narrow CORS proxy. Most of the good wires (BBC, Al
//                    Jazeera, Guardian, Meduza, Euronews, France 24, SCMP,
//                    Yonhap, Moscow Times) send no Access-Control-Allow-Origin,
//                    so the browser cannot read them directly and only the
//                    snapshot carries them. A proxy adds that header, which
//                    lets the page fetch them live as well.
//
//   2. scheduled() — GitHub's own cron for coldwar-feed.yml is best-effort and
//                    in practice fired about once a day instead of every 30
//                    minutes, so this cron calls the GitHub dispatch API
//                    instead. Cloudflare's cron is punctual.
//
// The proxy is deliberately narrow, because an open proxy is a bad neighbour:
//   - only the hosts on ALLOWED are fetched, so it cannot be used to reach
//     arbitrary sites
//   - only GET and HEAD
//   - the response is capped, so one request cannot stream forever
//   - CORS is granted to the site only
//   - nothing is logged or stored
//
// Deploy (needs a free Cloudflare account), from the cloudflare/ directory:
//   npx wrangler deploy
// The name, the cron and the repo vars live in wrangler.toml, so do not pass
// --name here: the worker is called `coldwarguy` and a different name would
// create a second worker instead of updating it.
// Then set PROXY_URL in src/coldwar/situation.js to the printed workers.dev url.
// Until that is done the page simply skips the proxy: every call is optional.
//
// Secrets the cron needs (set with `npx wrangler secret put <NAME>`):
//   GITHUB_TOKEN   fine-grained PAT, "Actions: read and write" on the repo only
//   TRIGGER_KEY    any long random string, lets you test the cron on demand
// Vars live in wrangler.toml: GITHUB_REPO and GITHUB_WORKFLOW.

// exported so the site's tests can prove PROXIED_SOURCES is all allowed here
//
// Two hosts were removed on 2026-12-29 after probing them through the live
// worker: hindustantimes.com answered 200 with an empty body and arabnews.com
// answered 403, so neither could ever contribute a headline.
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
  "www.defenseone.com",
  "www.19fortyfive.com",
  "www.atlanticcouncil.org",
  "taskandpurpose.com",
  "news.un.org",
  "feeds.npr.org",
  "www.lemonde.fr",
  "thediplomat.com",
]);

// The site, plus the custom domain it is also served from, plus the dev server
// so a local build can use the proxy too.
//
// Every production origin the same build is reachable at has to be listed. The
// canonical domain is eire.sk; eireq.github.io still answers (it 301s to
// eire.sk, but a stale service worker can serve the page from that origin
// before the redirect lands) and eire.foo.ng was the previous custom domain, so
// anyone with the old site open keeps working. A page loaded from an origin
// that is missing here sends that origin, gets a silent CORS refusal, and falls
// back to the snapshot with nothing in the console a visitor would notice.
//
// vite is not pinned to a port, so it uses 5173; the 5201 entries are from a
// session that ran a second dev server on that port.
const ALLOWED_ORIGINS = new Set([
  "https://eire.sk",
  "https://www.eire.sk",
  "https://eireq.github.io",
  "https://eire.foo.ng",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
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

/**
 * Ask GitHub to run the snapshot workflow.
 *
 * The workflow_dispatch API is the same thing `gh workflow run` does, and it is
 * the only trigger GitHub treats as reliable: a push made with GITHUB_TOKEN is
 * ignored on purpose, which is why the snapshot job cannot deploy itself either.
 */
async function dispatchSnapshot(env) {
  const token = env.GITHUB_TOKEN;
  const repo = env.GITHUB_REPO || "eireq/eireq.github.io";
  const workflow = env.GITHUB_WORKFLOW || "coldwar-feed.yml";
  const ref = env.GITHUB_REF || "zapadoslavia";

  if (!token) {
    return { ok: false, status: 500, body: "GITHUB_TOKEN secret is not set" };
  }

  const res = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        // GitHub rejects requests without one
        "user-agent": "eireq-coldwar-clock/1.0",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ref }),
    },
  );

  // a dispatch that succeeds answers 204 with an empty body
  return {
    ok: res.ok,
    status: res.status,
    body: res.ok ? "snapshot dispatched" : (await res.text()).slice(0, 300),
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin") || "";
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("method not allowed", { status: 405, headers: cors });
    }

    const requestUrl = new URL(request.url);

    // A manual pull of the cron, so the clock can be tested without waiting for
    // the half hour. Guarded by a secret: without TRIGGER_KEY the route does not
    // exist, so a bare deploy cannot be used to spam workflow runs.
    if (requestUrl.pathname === "/trigger") {
      if (!env.TRIGGER_KEY) return new Response("not found", { status: 404, headers: cors });
      if (requestUrl.searchParams.get("key") !== env.TRIGGER_KEY) {
        return new Response("forbidden", { status: 403, headers: cors });
      }
      const result = await dispatchSnapshot(env);
      return new Response(`${result.status} ${result.body}\n`, {
        status: result.ok ? 200 : 502,
        headers: { ...cors, "content-type": "text/plain; charset=utf-8" },
      });
    }

    const target = requestUrl.searchParams.get("url");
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

  // Fires on the crons in wrangler.toml. waitUntil keeps the invocation alive
  // until GitHub has answered, instead of the event being cut off mid-request.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      dispatchSnapshot(env).then((result) => {
        console.log(`dispatch ${result.status}: ${result.body}`);
      }),
    );
  },
};
