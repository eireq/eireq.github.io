import { QUIZ_MODE_VALUES } from "../flags/flags.js";
import { GAMES } from "../connect/logic.js";
import { CAVE_MODES, ROOF_MODES } from "../run/logic.js";

const HEXO_ALTS = [
  "",
  "tri",
  "sq",
  "oct",
  "rad",
  "pen",
  "duck",
  "king",
  "3",
  "4",
  "tri-duck",
  "sq-3",
  "echo",
  "orbit",
  "meteor",
  "rad-4-king",
];

const QUIZ_COUNTS = [5, 10, 20];

function pick(list, random) {
  return list[Math.floor(random() * list.length) % list.length];
}

function connectDestination(random = Math.random) {
  const game = pick(GAMES, random);
  const size = pick(game.sizes, random);
  const mode = pick(["hotseat", "practice"], random);
  const query = {
    g: game.id,
    n: String(size),
    mode,
  };
  if (mode === "practice") query.as = pick(["red", "blue"], random);
  if (game.id === "punct") query.rules = pick(["standard", "basic"], random);
  return { path: "/games/connect", query };
}

function hexoDestination(random = Math.random) {
  const query = { b: pick(["8", "13"], random) };
  const alt = pick(HEXO_ALTS, random);
  if (alt) query.alt = alt;
  return { path: "/games/hexo", query };
}

function kerfDestination(random = Math.random) {
  return {
    path: "/games/kerf",
    query: { mode: pick(CAVE_MODES, random).id, go: "1" },
  };
}

function roofDestination(random = Math.random) {
  return {
    path: "/games/roof",
    query: { mode: pick(ROOF_MODES, random).id, go: "1" },
  };
}

function flagQuizDestination(random = Math.random) {
  return {
    path: "/games/flagquiz",
    query: {
      mode: pick(QUIZ_MODE_VALUES, random),
      n: String(pick(QUIZ_COUNTS, random)),
      go: "1",
    },
  };
}

function onionDestination() {
  return { path: "/games/onion", query: { go: "1" } };
}

function hexleDestination() {
  return { path: "/games/hexle", query: { go: "1" } };
}

function closestDestination() {
  return { path: "/games/closest" };
}

function racingDestination() {
  return { path: "/games/racing", query: { go: "1" } };
}

function goDestination() {
  return { path: "/games/go" };
}

function otrioDestination() {
  return { path: "/games/otrio" };
}

function hexchessDestination() {
  return { path: "/games/hexchess" };
}

function dailyDestination() {
  return { path: "/games/daily" };
}
dailyDestination.excludeFromToday = true;

const GAMES_POOL = [
  connectDestination,
  hexoDestination,
  kerfDestination,
  roofDestination,
  flagQuizDestination,
  onionDestination,
  racingDestination,
  goDestination,
  otrioDestination,
  hexchessDestination,
  closestDestination,
  hexleDestination,
  dailyDestination,
];

/** Pick a random playable game, then a random mode inside it. */
export function pickChaoticDestination(random = Math.random, options = {}) {
  const pool =
    options.includeDaily === false
      ? GAMES_POOL.filter((build) => !build.excludeFromToday)
      : GAMES_POOL;
  const index = Math.floor(random() * pool.length) % pool.length;
  return pool[index](random);
}

export const CHAOTIC_GAME_COUNT = GAMES_POOL.length;
