// Optional "image pieces (beta)".
//
// The drawn svg pieces are the default and stay the default. When a visitor
// turns image mode on, every piece looks for a picture of its own in
// /eirchess/pieces/ and quietly falls back to the drawing when that file is
// not there. The files themselves are dropped in by whoever owns the site, so
// a visitor only ever chooses whether to look at them.
//
// Names are one side letter plus the lowercased piece id, and the extension is
// free because the folder holds a mix of pngs and jpgs:
//   wking.png   bfakehorse.jpg   btaxcollector.jpeg   ndummy.png
//
// Sides: w = white, b = black, and the neutral stone dummy answers to n or s.

import { computed, reactive, ref } from "vue";
import { PIECE_GLYPHS } from "./logic.js";

export const IMAGE_MODE_KEY = "eireEirchessImages";

// vite rewrites BASE_URL; plain node (tests) has no import.meta.env
const BASE = (import.meta.env && import.meta.env.BASE_URL) || "/";
export const PIECE_IMAGE_DIR = `${BASE}eirchess/pieces/`;

// tried in this order and the first one that exists wins
export const PIECE_IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];

// shorty is retired in v1.9 but an old position still draws it, so it gets a
// slot too rather than being the one piece that can never be a picture
export const PIECE_IMAGE_KINDS = [...Object.keys(PIECE_GLYPHS), "shorty"];

export const PIECE_IMAGE_LABELS = {
  king: "king",
  queen: "queen",
  taxCollector: "tax collector",
  andres: "andrés “n”",
  sumoGuy: "sumo guy",
  leoXiv: "leo xiv",
  trafficWarden: "traffic warden",
  rook: "rook",
  ninja: "ninja",
  klezmerGuy: "klezmer guy",
  frog: "frog",
  bishop: "bishop",
  cicada: "cicada",
  fakeHorse: "fake horse",
  duplantis: "duplantis",
  crab: "crab",
  knight: "knight",
  pawn: "pawn",
  dummy: "dummy (stone)",
  shorty: "shorty (retired)",
};

// the dummy is neutral stone; everything else plays for white and black
export function pieceImageSides(kind) {
  return kind === "dummy" ? ["stone"] : ["white", "black"];
}

// a piece belongs to one side, so this is what a filename starts with
export function pieceImageSideLetters(side) {
  if (side === "white") return ["w"];
  if (side === "black") return ["b"];
  return ["n", "s"]; // neutral: the stone dummy, either letter is accepted
}

export function pieceImageStem(kind, side) {
  return `${pieceImageSideLetters(side)[0]}${kind.toLowerCase()}`;
}

// every filename that would count, most likely first
export function pieceImageCandidates(kind, side) {
  const name = kind.toLowerCase();
  const urls = [];
  for (const letter of pieceImageSideLetters(side)) {
    for (const extension of PIECE_IMAGE_EXTENSIONS) {
      urls.push(`${PIECE_IMAGE_DIR}${letter}${name}.${extension}`);
    }
  }
  return urls;
}

function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function readFlag() {
  const storage = store();
  return storage ? storage.getItem(IMAGE_MODE_KEY) === "1" : false;
}

// on or off, remembered per browser. off unless the visitor asks for it.
export const imageMode = ref(readFlag());

// "kind/side" -> the url that was found, or null when every candidate missed
const status = reactive(new Map());
const asking = new Set();

// bumped by refreshPieceImages so a re-check cannot be answered from the
// browser's cache of the old 404
let stamp = 0;

function assetUrl(url) {
  return stamp ? `${url}?v=${stamp}` : url;
}

function load(url) {
  return new Promise((resolve) => {
    if (typeof Image !== "function") return resolve(false);
    const probe = new Image();
    probe.onload = () => resolve(probe.naturalWidth > 0);
    probe.onerror = () => resolve(false);
    probe.src = assetUrl(url);
  });
}

export function imageStatus(kind, side) {
  const key = `${kind}/${side}`;
  if (!status.has(key)) return "unknown";
  return status.get(key) ? "found" : "missing";
}

// walk the extensions until one loads, then remember which one it was
export async function resolvePieceImage(kind, side) {
  const key = `${kind}/${side}`;
  if (!imageMode.value || status.has(key) || asking.has(key)) return;
  asking.add(key);
  // all the extensions for one piece go out together, then the first success in
  // priority order wins, so a png still beats a jpg when both are there
  const candidates = pieceImageCandidates(kind, side);
  const results = await Promise.all(candidates.map(load));
  const hit = results.indexOf(true);
  asking.delete(key);
  status.set(key, hit === -1 ? null : candidates[hit]);
}

export function probeAllPieceImages() {
  if (!imageMode.value) return;
  for (const kind of PIECE_IMAGE_KINDS) {
    for (const side of pieceImageSides(kind)) resolvePieceImage(kind, side);
  }
}

export function setImageMode(on) {
  imageMode.value = Boolean(on);
  const storage = store();
  if (storage) {
    try {
      storage.setItem(IMAGE_MODE_KEY, imageMode.value ? "1" : "0");
    } catch {
      // private mode with storage full: the toggle still works this session
    }
  }
  if (imageMode.value) probeAllPieceImages();
}

// forget what was found and look again, so files added later show up
export function refreshPieceImages() {
  status.clear();
  asking.clear();
  stamp = Date.now();
  probeAllPieceImages();
}

// the url to draw, or null to keep the drawn piece
export function pieceImage(kind, side) {
  if (!imageMode.value) return null;
  const key = `${kind}/${side}`;
  if (!status.has(key)) {
    resolvePieceImage(kind, side);
    return null;
  }
  const url = status.get(key);
  return url ? assetUrl(url) : null;
}

export const imageStats = computed(() => {
  let found = 0;
  let asked = 0;
  let total = 0;
  for (const kind of PIECE_IMAGE_KINDS) {
    for (const side of pieceImageSides(kind)) {
      total += 1;
      if (!status.has(`${kind}/${side}`)) continue;
      asked += 1;
      if (status.get(`${kind}/${side}`)) found += 1;
    }
  }
  return { found, asked, total, settled: asked === total };
});
