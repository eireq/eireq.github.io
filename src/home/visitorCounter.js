// Visitor counting, in two deliberately separate halves.
//
//   1. `installCounter()` — the tracking script. GoatCounter's count.js, loaded
//      from their CDN once, only when a site code is configured. It sets no
//      cookies, keeps no identifiers, and is ~3.5KB.
//
//   2. `fetchVisitCount()` — the public number, for the homepage. Reads
//      GoatCounter's /counter/TOTAL.json, which needs no key because it is the
//      endpoint GoatCounter publishes for embedding a counter.
//
// Both halves are no-ops until a code is set, so the site ships before the
// account exists and nothing 404s. Set one of these:
//
//   - VITE_GOATCOUNTER_CODE=eireq      (build-time, from a GitHub Actions secret)
//   - <html data-goatcounter-code="eireq">  (a one-line edit to index.html)
//
// The build-time variable wins. `src/seo.js` reads the same two sources when it
// writes the tag into every prerendered page, so a visitor who lands on a flag
// detail page is counted as well as one who lands on the homepage.

const CONFIGURED_CODE = (import.meta.env?.VITE_GOATCOUNTER_CODE || "").trim();

// Read from the shell's own attributes rather than from an env var only, so a
// code can be switched on without rebuilding.
function documentCode() {
  if (typeof document === "undefined") return "";
  const value = document.documentElement?.getAttribute("data-goatcounter-code");
  return String(value || "").trim();
}

/** The GoatCounter site code, or "" when the counter is not configured. */
export function counterCode() {
  return CONFIGURED_CODE || documentCode();
}

/** Where the tracking script lives, or "" when there is nothing to load. */
export function counterScriptUrl(code = counterCode()) {
  return code ? `https://${code}.goatcounter.com/count` : "";
}

/** The public totals endpoint the homepage reads. */
export function counterApiUrl(code = counterCode(), { start, end } = {}) {
  if (!code) return "";
  const url = new URL(`https://${code}.goatcounter.com/counter/TOTAL.json`);
  // ?start=week / month / year, or a yyyy-mm-dd date, as GoatCounter documents.
  if (start) url.searchParams.set("start", start);
  if (end) url.searchParams.set("end", end);
  return url.toString();
}

/**
 * Load the tracking script, once.
 *
 * `async` and `defer`-ish by construction: the tag goes in after mount, so a
 * slow or blocked gc.zgo.at can never delay the page. If an adblocker eats the
 * request the promise still resolves — the counter simply does not count that
 * visit, which is the documented behaviour of every privacy-friendly counter.
 */
export function installCounter({ code = counterCode(), doc = document } = {}) {
  if (!code || !doc) return Promise.resolve(false);
  if (doc.querySelector?.("script[data-goatcounter]")) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = doc.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.setAttribute("data-goatcounter", `https://${code}.goatcounter.com/count`);
    script.addEventListener("load", () => resolve(true));
    script.addEventListener("error", () => resolve(false));
    (doc.body || doc.documentElement).appendChild(script);
  });
}

/**
 * Fetch the total pageview count.
 *
 * Returns `null` rather than throwing when the counter is off, the request is
 * blocked, or the account has no data yet: the homepage treats the number as
 * optional decoration and must never break because of it. GoatCounter formats
 * the count as a string with thousands separators ("1,234"); `digits` is the
 * same number with the separators stripped, for re-formatting in the page's own
 * locale.
 */
export async function fetchVisitCount({
  code = counterCode(),
  fetchImpl = globalThis.fetch,
  timeoutMs = 4000,
  start,
  end,
} = {}) {
  const url = counterApiUrl(code, { start, end });
  if (!url || typeof fetchImpl !== "function") return null;

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(url, {
      signal: controller?.signal,
      // the endpoint is cacheable for a few hours upstream; no need to bust it
      cache: "no-store",
    });
    if (!response?.ok) return null;
    const payload = await response.json();
    const raw = String(payload?.count ?? "").trim();
    if (!raw) return null;
    const digits = raw.replace(/\D/g, "");
    if (!digits) return null;
    return { text: raw, digits, value: Number(digits) };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
