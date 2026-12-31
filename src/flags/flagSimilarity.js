import { colorHex, displayCategory, shortName } from "./flags.js";

const DESIGN_TAGS = [
  ["nordic-cross", /nordic|scandinavian cross|dannebrog/i],
  ["cross", /\bcross\b|saltire|crux/i],
  ["tricolor", /tricolou?r|three horizontal|three vertical/i],
  ["crescent", /crescent/i],
  ["stars", /\bstars?\b|mullet/i],
  ["canton", /canton/i],
  ["pan-slavic", /pan-?slavic/i],
  ["pan-arab", /pan-?arab/i],
  ["pan-african", /pan-?african/i],
  ["union-jack", /union jack|union flag/i],
  ["eagle", /eagle|double-headed/i],
  ["sun", /\bsun\b|solar/i],
  ["stripe", /stripe|band/i],
];

// how much each part of the comparison can add. the numbers are made up, but
// they are the whole score: similarityScore is the sum of these parts, so the
// breakdown the page shows can never drift from the number beside it.
export const SIMILARITY_MAX = {
  category: 8,
  design: 12,
  proportions: 1,
  era: 3,
  name: 2,
  colors: 12,
};

const MAX_SHARED_TAGS = 3;
const MAX_SHARED_COLORS = 4;
const COLOR_MATCH_DISTANCE = 55;

function textBlob(flag) {
  return [flag?.name, flag?.category, flag?.emblemMeaning, flag?.funFact]
    .filter(Boolean)
    .join(" ");
}

function designTags(flag) {
  const text = textBlob(flag);
  return DESIGN_TAGS.filter(([, pattern]) => pattern.test(text)).map(
    ([tag]) => tag,
  );
}

function yearValue(flag) {
  const raw = flag?.adoptionDate;
  if (!raw) return null;
  const year = Number(String(raw).slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

function paletteOf(flag, extraColors = []) {
  const stored = Array.isArray(flag?.colors)
    ? flag.colors.map(colorHex).filter(Boolean)
    : [];
  return [...new Set([...stored, ...extraColors])];
}

function rgb(hex) {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}

function colorDistance(a, b) {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return Math.hypot(ar - br, ag - bg, ab - bb);
}

// one colour in each palette pairs with at most one in the other, so a flag
// that is red-white-red cannot claim the same red twice
export function paletteOverlay(sourceColors = [], candidateColors = []) {
  const source = [...new Set(sourceColors.filter(Boolean))];
  const candidate = [...new Set(candidateColors.filter(Boolean))];
  const pairs = [];
  const onlySource = [];
  const used = new Set();

  for (const color of source) {
    const index = candidate.findIndex(
      (other, position) =>
        !used.has(position) && colorDistance(color, other) < COLOR_MATCH_DISTANCE,
    );
    if (index === -1) {
      onlySource.push(color);
      continue;
    }
    used.add(index);
    pairs.push({ source: color, candidate: candidate[index] });
  }

  return {
    pairs,
    onlySource,
    onlyCandidate: candidate.filter((_, index) => !used.has(index)),
  };
}

function categoryPart(source, candidate) {
  const sameCategory = source.category === candidate.category;
  const sameDisplay = displayCategory(source) === displayCategory(candidate);
  const points = (sameCategory ? 6 : 0) + (sameDisplay ? 2 : 0);
  const facts = [];
  if (sameCategory || sameDisplay) {
    facts.push(displayCategory(source) || String(source.category || ""));
  }
  return { key: "category", points, max: SIMILARITY_MAX.category, facts };
}

function designPart(source, candidate) {
  const sourceTags = new Set(designTags(source));
  const shared = designTags(candidate).filter((tag) => sourceTags.has(tag));
  const counted = shared.slice(0, MAX_SHARED_TAGS);
  return {
    key: "design",
    points: counted.length * 4,
    max: SIMILARITY_MAX.design,
    facts: counted.map((tag) => tag.replace(/-/g, " ")),
    tags: shared,
  };
}

function proportionsPart(source, candidate, measured) {
  // prefer the ratio measured off each svg, since that is what the cards show
  const left = measured.source || source.proportions || null;
  const right = measured.candidate || candidate.proportions || null;
  const same = Boolean(left && right && left === right);
  return {
    key: "proportions",
    points: same ? 1 : 0,
    max: SIMILARITY_MAX.proportions,
    facts: left || right ? [`${left || "?"} · ${right || "?"}`] : [],
  };
}

function eraPart(source, candidate) {
  const sourceYear = yearValue(source);
  const candidateYear = yearValue(candidate);
  const facts = sourceYear || candidateYear ? [`${sourceYear || "?"} · ${candidateYear || "?"}`] : [];
  if (!sourceYear || !candidateYear) {
    return { key: "era", points: 0, max: SIMILARITY_MAX.era, facts };
  }
  const gap = Math.abs(sourceYear - candidateYear);
  const points = gap <= 10 ? 3 : gap <= 40 ? 1 : 0;
  return { key: "era", points, max: SIMILARITY_MAX.era, facts };
}

function namePart(source, candidate) {
  const sourceName = shortName(source).toLowerCase();
  const candidateName = shortName(candidate).toLowerCase();
  const shared = sourceName
    .split(/\s+/)
    .filter((token) => token.length > 3 && candidateName.includes(token));
  const counted = shared.slice(0, 2);
  return {
    key: "name",
    points: counted.length,
    max: SIMILARITY_MAX.name,
    facts: counted,
  };
}

function colorsPart(overlay) {
  const counted = overlay.pairs.slice(0, MAX_SHARED_COLORS);
  return {
    key: "colors",
    points: counted.length * 3,
    max: SIMILARITY_MAX.colors,
    facts: counted.map((pair) => `${pair.source} · ${pair.candidate}`),
  };
}

// the score, part by part. every part carries the points it earned, the most it
// could earn, and the facts behind those points so the page can say why.
// `measured` carries ratios read off the svgs, which beat the stored ones.
export function similarityBreakdown(
  source,
  candidate,
  sourceColors = [],
  candidateColors = [],
  measured = {},
) {
  if (!source || !candidate) return null;
  if (source === candidate) {
    return { same: true, total: 0, max: totalMax(), parts: [], overlay: null };
  }

  const overlay = paletteOverlay(
    paletteOf(source, sourceColors),
    paletteOf(candidate, candidateColors),
  );
  const parts = [
    categoryPart(source, candidate),
    designPart(source, candidate),
    proportionsPart(source, candidate, measured),
    eraPart(source, candidate),
    namePart(source, candidate),
    colorsPart(overlay),
  ];

  return {
    same: false,
    total: parts.reduce((sum, part) => sum + part.points, 0),
    max: totalMax(),
    parts,
    overlay,
  };
}

function totalMax() {
  return Object.values(SIMILARITY_MAX).reduce((sum, value) => sum + value, 0);
}

// a made-up points system. same category and shared design words count most,
// close adoption years and matching colors add a bit. 0 means not related at all
export function similarityScore(source, candidate, sourceColors = [], candidateColors = []) {
  if (!source || !candidate) return -1;
  const breakdown = similarityBreakdown(
    source,
    candidate,
    sourceColors,
    candidateColors,
  );
  return breakdown ? breakdown.total : -1;
}

// scored candidates, best first, so "find similar" can walk down the list
export function rankSimilarFlags(
  source,
  flags,
  { limit = 6, colors = [], exclude = [] } = {},
) {
  if (!source) return [];
  const skip = new Set(exclude);
  return [...flags]
    .filter((candidate) => candidate && candidate !== source && !skip.has(candidate))
    .map((candidate) => ({
      flag: candidate,
      score: similarityScore(source, candidate, colors),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        shortName(left.flag).localeCompare(shortName(right.flag)),
    )
    .slice(0, limit);
}

export function findSimilarFlags(source, flags, options = {}) {
  return rankSimilarFlags(source, flags, options).map((entry) => entry.flag);
}

// one click of "find similar": the best candidate not already on screen or
// already offered for this flag, and a fresh walk from the top once exhausted
export function nextSimilarFlag(
  source,
  flags,
  { exclude = [], seen = [], colors = [], limit = 40 } = {},
) {
  if (!source) return null;
  const skip = new Set([...exclude, ...seen]);
  const ranked = rankSimilarFlags(source, flags, {
    limit,
    colors,
    exclude: [...skip],
  });
  if (ranked.length) return ranked[0].flag;

  const restart = rankSimilarFlags(source, flags, { limit, colors, exclude });
  return restart.length ? restart[0].flag : null;
}
