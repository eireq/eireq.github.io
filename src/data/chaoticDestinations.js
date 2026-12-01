import { QUIZ_MODE_VALUES } from "./flags.js";
import { GAMES } from "../games/connect/logic.js";
import { CAVE_MODES, ROOF_MODES } from "../games/run/logic.js";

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

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function connectDestination() {
  const game = pick(GAMES);
  const size = pick(game.sizes);
  const mode = pick(["hotseat", "practice"]);
  const query = {
    g: game.id,
    n: String(size),
    mode,
  };
  if (mode === "practice") query.as = pick(["red", "blue"]);
  if (game.id === "punct") query.rules = pick(["standard", "basic"]);
  return { path: "/games/connect", query };
}

function hexoDestination() {
  const query = { b: pick(["8", "13"]) };
  const alt = pick(HEXO_ALTS);
  if (alt) query.alt = alt;
  return { path: "/games/hexo", query };
}

function kerfDestination() {
  return {
    path: "/games/kerf",
    query: { mode: pick(CAVE_MODES).id, go: "1" },
  };
}

function roofDestination() {
  return {
    path: "/games/roof",
    query: { mode: pick(ROOF_MODES).id, go: "1" },
  };
}

function flagQuizDestination() {
  return {
    path: "/games/flagquiz",
    query: {
      mode: pick(QUIZ_MODE_VALUES),
      n: String(pick(QUIZ_COUNTS)),
      go: "1",
    },
  };
}

const GAMES_POOL = [
  connectDestination,
  hexoDestination,
  kerfDestination,
  roofDestination,
  flagQuizDestination,
  () => ({ path: "/games/onion", query: { go: "1" } }),
  () => ({ path: "/games/racing", query: { go: "1" } }),
  () => ({ path: "/games/go" }),
  () => ({ path: "/games/otrio" }),
  () => ({ path: "/games/hexchess" }),
  () => ({ path: "/games/daily" }),
];

/** Pick a random playable game, then a random mode inside it. */
export function pickChaoticDestination(random = Math.random) {
  const index = Math.floor(random() * GAMES_POOL.length);
  return GAMES_POOL[index]();
}

export const CHAOTIC_GAME_COUNT = GAMES_POOL.length;
