import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { flagSlug, shortName } from "../src/flags/flags.js";
import {
  SITE,
  escapeHtml,
  fallbackHtml,
  headTags,
  pageUrl,
  pages,
} from "../src/seo.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const shellPath = join(dist, "index.html");
const shell = readFileSync(shellPath, "utf8");

if (!shell.includes("<!--seo:start-->") || !shell.includes("<!--prerender:start-->")) {
  throw new Error("dist/index.html is missing seo markers");
}

function fill(page) {
  const next = shell
    .replace(
      /<!--seo:start-->[\s\S]*?<!--seo:end-->/,
      `<!--seo:start-->\n    ${headTags(page)}\n    <!--seo:end-->`,
    )
    .replace(
      /<!--prerender:start-->[\s\S]*?<!--prerender:end-->/,
      `<!--prerender:start-->${fallbackHtml(page)}<!--prerender:end-->`,
    );

  const canonical = `<link rel="canonical" href="${pageUrl(page.path)}">`;
  if (!next.includes(canonical)) {
    throw new Error(`failed to fill ${page.path}`);
  }
  return next;
}

function writePage(page) {
  const html = fill(page);
  if (page.path === "/") {
    writeFileSync(shellPath, html);
    return;
  }

  const file = join(dist, page.path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function clip(text, max = 155) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).replace(/\s+\S*$/, "");
  return `${cut || clean.slice(0, max - 1)}…`;
}

function flagPages() {
  const flags = JSON.parse(
    readFileSync(join(root, "src/flags/master_flags.json"), "utf8"),
  );
  const seen = new Set(pages.map((page) => page.path));
  const built = [];

  for (const flag of flags) {
    const slug = flagSlug(flag);
    const path = `/flagdb/detail/${slug}`;
    if (!slug || seen.has(path)) continue;
    seen.add(path);

    const name = shortName(flag) || "flag";
    const blurb =
      clip(flag.funFact || flag.emblemMeaning) ||
      `${name} in eire's flag database.`;

    built.push({
      path,
      title: `${name} flag — eire`,
      description: blurb,
      fallback: `<h1>${escapeHtml(name)}</h1><p>${escapeHtml(blurb)}</p><p><a href="/flagdb">flag database</a></p>`,
    });
  }

  return built;
}

const flagRoutes = flagPages();

// The visitor counter's site code lives in index.html as a `data-goatcounter-code`
// attribute on the <html> tag, so a plain node script can read it here and stamp
// the tracking tag into every page. Absent or empty means the counter is off.
//
// The match is scoped to the <html ...> tag itself on purpose: the comment above
// that tag shows an example attribute, and a document-wide regex would find the
// example first and switch the counter on with the literal word "eireq".
const htmlTag = /<html\b[^>]*>/i.exec(shell);
const counterTag = htmlTag ? /data-goatcounter-code="([^"]*)"/.exec(htmlTag[0]) : null;
const counterCode = counterTag ? counterTag[1].trim() : "";
const all = [...pages, ...flagRoutes].map((page) => ({ ...page, counterCode }));

for (const page of all) writePage(page);

// a noindex page is still written (so the url resolves instead of 404ing) but
// it must not be advertised in the sitemap, or search console reports it as an
// "indexed though blocked" style mismatch
const listed = all.filter((page) => !page.noindex);

// lastmod is the day this sitemap was generated, not the day each page last
// changed. it is honest for the pages rebuilt on every deploy, and search
// console ignores lastmod it considers unreliable anyway.
const lastmod = new Date().toISOString().slice(0, 10);
const urls = listed
  .map(
    (page) =>
      `  <url><loc>${page.path === "/" ? `${SITE}/` : `${SITE}${page.path}`}</loc><lastmod>${lastmod}</lastmod></url>`,
  )
  .join("\n");

writeFileSync(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);

console.log(`wrote ${all.length} html pages and sitemap.xml (${listed.length} urls)`);
