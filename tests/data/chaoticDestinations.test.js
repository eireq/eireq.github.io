import test from "node:test";
import assert from "node:assert/strict";
import {
  CHAOTIC_GAME_COUNT,
  pickChaoticDestination,
} from "../../src/data/chaoticDestinations.js";
import { QUIZ_MODE_VALUES } from "../../src/data/flags.js";
import { GAMES } from "../../src/games/connect/logic.js";
import { CAVE_MODES, ROOF_MODES } from "../../src/games/run/logic.js";

test("chaotic pool covers more than one game", () => {
  assert.ok(CHAOTIC_GAME_COUNT > 1);
});

test("forced picks land on playable destinations", () => {
  const connect = pickChaoticDestination(() => 0);
  assert.equal(connect.path, "/games/connect");
  assert.ok(GAMES.some((game) => game.id === connect.query.g));
  assert.ok(connect.query.mode === "hotseat" || connect.query.mode === "practice");

  const hexo = pickChaoticDestination(() => 1 / CHAOTIC_GAME_COUNT);
  assert.equal(hexo.path, "/games/hexo");
  assert.ok(hexo.query.b === "8" || hexo.query.b === "13");

  const kerf = pickChaoticDestination(() => 2 / CHAOTIC_GAME_COUNT);
  assert.equal(kerf.path, "/games/kerf");
  assert.equal(kerf.query.go, "1");
  assert.ok(CAVE_MODES.some((mode) => mode.id === kerf.query.mode));

  const roof = pickChaoticDestination(() => 3 / CHAOTIC_GAME_COUNT);
  assert.equal(roof.path, "/games/roof");
  assert.equal(roof.query.go, "1");
  assert.ok(ROOF_MODES.some((mode) => mode.id === roof.query.mode));

  const quiz = pickChaoticDestination(() => 4 / CHAOTIC_GAME_COUNT);
  assert.equal(quiz.path, "/games/flagquiz");
  assert.equal(quiz.query.go, "1");
  assert.ok(QUIZ_MODE_VALUES.includes(quiz.query.mode));

  const onion = pickChaoticDestination(() => 5 / CHAOTIC_GAME_COUNT);
  assert.deepEqual(onion, { path: "/games/onion", query: { go: "1" } });

  const racing = pickChaoticDestination(() => 6 / CHAOTIC_GAME_COUNT);
  assert.deepEqual(racing, { path: "/games/racing", query: { go: "1" } });

  const go = pickChaoticDestination(() => 7 / CHAOTIC_GAME_COUNT);
  assert.deepEqual(go, { path: "/games/go" });
});

test("many rolls hit more than one path and mode", () => {
  const paths = new Set();
  const modes = new Set();
  for (let i = 0; i < 200; i += 1) {
    const dest = pickChaoticDestination();
    paths.add(dest.path);
    if (dest.query?.mode) modes.add(`${dest.path}:${dest.query.mode}`);
    if (dest.query?.g) modes.add(`connect:${dest.query.g}:${dest.query.mode}`);
    if (dest.query?.alt != null || dest.path === "/games/hexo") {
      modes.add(`hexo:${dest.query?.b}:${dest.query?.alt || ""}`);
    }
  }
  assert.ok(paths.size > 1, `expected multiple games, got ${[...paths]}`);
  assert.ok(modes.size > 1, `expected multiple modes, got ${[...modes]}`);
});
