import { existsSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const ROOT_FILES = [
  "index.html",
  "manifest.webmanifest",
  "favicon.ico",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

const ASSET_EXT = /\.(?:js|mjs|css|woff2?|ttf|otf)$/i;

function toUrl(relPath) {
  return `/${relPath.split(sep).join("/")}`;
}

function walkFiles(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      for (const child of walkFiles(full)) files.push(join(name, child));
    } else {
      files.push(name);
    }
  }
  return files;
}

// urls the worker fetches while it installs. one html shell, not every
// prerendered route, and not the jworld geojson under /data.
export function precacheUrls(distDir) {
  const urls = new Set();

  for (const rel of ROOT_FILES) {
    if (existsSync(join(distDir, rel))) urls.add(toUrl(rel));
  }

  const assets = join(distDir, "assets");
  if (existsSync(assets)) {
    for (const file of walkFiles(assets)) {
      if (!ASSET_EXT.test(file)) continue;
      urls.add(toUrl(join("assets", file)));
    }
  }

  if (urls.has("/index.html")) urls.add("/");
  return [...urls].sort();
}
