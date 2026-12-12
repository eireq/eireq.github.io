import test from "node:test";
import assert from "node:assert/strict";
import {
  kerfHits,
  kerfWalls,
  createCave,
  createRoof,
  stepCave,
  stepRoof,
} from "../../../src/games/run/logic.js";

function flyCave(seconds, steer) {
  const state = createCave();
  const frames = Math.round(seconds * 60);
  for (let i = 0; i < frames && state.alive; i += 1) {
    stepCave(state, { hold: steer(state) }, 1 / 60);
  }
  return state;
}

function centerHold(state) {
  const wall = kerfWalls(state.distance + 70, state);
  return state.y > (wall.top + wall.bottom) / 2;
}

function frames(step, state, input, seconds) {
  for (let time = 0; time < seconds; time += 1 / 60) step(state, input, 1 / 60);
}

test("holding climbs and letting go drops", () => {
  const up = createCave();
  const start = up.y;
  frames(stepCave, up, { hold: true }, 0.45);
  assert.ok(up.y < start - 40);

  const down = createCave();
  frames(stepCave, down, { hold: false }, 0.45);
  assert.ok(down.y > start + 40);
});

test("the kerf starts wide and closes in", () => {
  assert.ok(kerfWalls(0).gap > 280);
  assert.ok(kerfWalls(6000).gap < kerfWalls(0).gap);
  for (const distance of [0, 400, 2000, 8000, 20000]) {
    const wall = kerfWalls(distance);
    assert.ok(wall.gap >= 112);
    assert.ok(wall.top >= 30);
    assert.ok(wall.bottom <= 692);
    assert.ok(wall.bottom > wall.top);
  }
});

test("a full hold climbs for over a second before the ceiling", () => {
  const state = createCave();
  frames(stepCave, state, { hold: true }, 1.15);
  assert.equal(state.alive, true);
  assert.ok(state.y < kerfWalls(0).top + 80);
  frames(stepCave, state, { hold: true }, 1.4);
  assert.equal(state.alive, false);
  assert.equal(state.reason, "rock");
  assert.equal(state.edge, "ceiling");
  assert.equal(state.thrusted, true);
  assert.equal(state.coasted, false);
});

test("flying into the rock ends the run", () => {
  const held = flyCave(3, () => true);
  assert.equal(held.alive, false);
  assert.equal(held.reason, "rock");

  const dropped = flyCave(3, () => false);
  assert.equal(dropped.alive, false);
  assert.equal(dropped.reason, "rock");
  assert.equal(dropped.edge, "floor");
  assert.equal(dropped.thrusted, false);
  assert.equal(dropped.coasted, true);
});

test("a flyer who aims for the middle survives the opening", () => {
  const state = flyCave(12, centerHold);
  assert.equal(state.alive, true);
  assert.ok(state.score > 1800);
  assert.equal(kerfHits(state.y, state.distance, state), false);
});

test("slow mode closes the gap later than normal", () => {
  const slow = { mode: "slow" };
  assert.ok(kerfWalls(0, slow).gap > 280);
  assert.ok(kerfWalls(12000, slow).gap > kerfWalls(12000).gap + 40);
  assert.ok(kerfWalls(30000, slow).gap < kerfWalls(0, slow).gap);
  const state = createCave("slow");
  for (let i = 0; i < 12 * 60 && state.alive; i += 1) {
    stepCave(state, { hold: centerHold(state) }, 1 / 60);
  }
  assert.equal(state.alive, true);
  assert.equal(state.mode, "slow");
});

test("glide closes the gap like normal, and the arrow flies slower", () => {
  assert.equal(kerfWalls(8000, { mode: "glide" }).gap, kerfWalls(8000).gap);
  assert.ok(kerfWalls(8000, { mode: "glide" }).gap < kerfWalls(0, { mode: "glide" }).gap);

  function fly(mode) {
    const state = createCave(mode, 1);
    for (let i = 0; i < 8 * 60 && state.alive; i += 1) {
      stepCave(state, { hold: centerHold(state) }, 1 / 60);
    }
    return state;
  }

  const normal = fly("normal");
  const glide = fly("glide");
  assert.equal(normal.alive, true);
  assert.equal(glide.alive, true);
  assert.equal(glide.mode, "glide");
  assert.ok(glide.distance < normal.distance * 0.75);
  assert.ok(glide.distance > normal.distance * 0.45);
  assert.ok(glide.bestSpeed < normal.bestSpeed);

  const climbed = createCave();
  const drifted = createCave("glide");
  const start = climbed.y;
  frames(stepCave, climbed, { hold: true }, 0.4);
  frames(stepCave, drifted, { hold: true }, 0.4);
  assert.ok(climbed.y < start - 30);
  assert.ok(drifted.y > climbed.y + 12);
});

test("flip drops while you hold and climbs when you let go", () => {
  const dropped = createCave("flip");
  const start = dropped.y;
  frames(stepCave, dropped, { hold: true }, 0.45);
  assert.ok(dropped.y > start + 40);

  const climbed = createCave("flip");
  frames(stepCave, climbed, { hold: false }, 0.45);
  assert.ok(climbed.y < start - 40);
  assert.equal(kerfWalls(4000, { mode: "flip" }).gap, kerfWalls(4000).gap);

  const state = createCave("flip");
  for (let i = 0; i < 12 * 60 && state.alive; i += 1) {
    const wall = kerfWalls(state.distance + 70, state);
    const below = state.y > (wall.top + wall.bottom) / 2;
    stepCave(state, { hold: !below }, 1 / 60);
  }
  assert.equal(state.alive, true);
  assert.equal(state.mode, "flip");
  assert.ok(state.score > 1800);
});

test("narrow starts tight and the gap stays there", () => {
  const gap = kerfWalls(0, { mode: "narrow" }).gap;
  assert.ok(gap < 200);
  assert.ok(gap < kerfWalls(0).gap - 200);
  assert.equal(kerfWalls(12000, { mode: "narrow" }).gap, gap);

  const state = createCave("narrow");
  for (let i = 0; i < 8 * 60 && state.alive; i += 1) {
    stepCave(state, { hold: centerHold(state) }, 1 / 60);
  }
  assert.equal(state.alive, true);
  assert.equal(state.mode, "narrow");
  assert.ok(state.score > 1000);
});

test("a random kerf is a new set of turns, and the gap still closes", () => {
  const one = createCave("random", 4);
  const again = createCave("random", 4);
  const other = createCave("random", 9);
  const sample = (kerf) => [200, 700, 1400].map((distance) => Math.round(kerfWalls(distance, kerf).top));
  assert.deepEqual(sample(one), sample(again));
  assert.notDeepEqual(sample(one), sample(other));
  assert.ok(kerfWalls(16000, one).gap < kerfWalls(0, one).gap);

  for (const seed of [1, 4, 9]) {
    const state = createCave("random", seed);
    for (let i = 0; i < 12 * 60 && state.alive; i += 1) {
      stepCave(state, { hold: centerHold(state) }, 1 / 60);
    }
    assert.equal(state.alive, true, `seed ${seed} died at ${Math.floor(state.distance)}`);
    assert.ok(state.score > 1800);
  }
});

test("roof layout is the same for the same seed", () => {
  const a = createRoof(7);
  const b = createRoof(7);
  assert.deepEqual(
    a.platforms.map(({ x, w, y }) => [x, w, y]),
    b.platforms.map(({ x, w, y }) => [x, w, y]),
  );
});

test("standing still on a roof is not a thing, but running the first roof is safe", () => {
  const state = createRoof(1);
  for (let i = 0; i < 60; i += 1) stepRoof(state, { pressed: false }, 1 / 60);
  assert.equal(state.alive, true);
  assert.equal(state.grounded, true);
  assert.ok(state.score > 100);
});

test("one press jumps, and the runner lands back on the opening roof", () => {
  const state = createRoof(1);
  stepRoof(state, { pressed: true }, 1 / 60);
  assert.equal(state.jumps, 1);
  assert.equal(state.grounded, false);
  for (let i = 0; i < 90 && !state.grounded && state.alive; i += 1) {
    stepRoof(state, { pressed: false }, 1 / 60);
  }
  assert.equal(state.alive, true);
  assert.equal(state.grounded, true);
  assert.equal(state.jumps, 1);
});

test("a second press in the air does not jump again", () => {
  const state = createRoof(1);
  stepRoof(state, { pressed: true }, 1 / 30);
  assert.equal(state.jumps, 1);
  assert.equal(state.grounded, false);
  stepRoof(state, { pressed: true }, 1 / 60);
  assert.equal(state.jumps, 1);
});

test("refusing to jump ends the run", () => {
  const state = createRoof(1);
  for (let i = 0; i < 360 && state.alive; i += 1) {
    stepRoof(state, { pressed: false }, 1 / 60);
  }
  assert.equal(state.alive, false);
  assert.ok(state.reason === "gap" || state.reason === "wall");
});

test("a wide gap drops the runner", () => {
  const state = createRoof(1);
  const first = state.platforms[0];
  state.platforms = [
    first,
    { x: first.x + first.w + 420, w: 200, y: 560 },
  ];
  for (let i = 0; i < 300 && state.alive; i += 1) {
    stepRoof(state, { pressed: false }, 1 / 60);
  }
  assert.equal(state.alive, false);
  assert.equal(state.reason, "gap");
});

function roofBot(state, memory) {
  const here = state.platforms.find(
    (platform) => state.x >= platform.x && state.x <= platform.x + platform.w,
  );
  if (!here) return false;
  const lead = here.x + here.w - state.x;
  if (lead > 52) memory.armed = true;
  if (!memory.armed || lead > 38 || lead < 8) return false;
  if (!(state.grounded || state.coyote > 0)) return false;
  memory.armed = false;
  return true;
}

test("jumping near each lip clears a long stretch of roofs", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const state = createRoof(seed);
    const memory = { armed: true };
    for (let i = 0; i < 20 * 60 && state.alive; i += 1) {
      const pressed = roofBot(state, memory);
      stepRoof(state, { pressed }, 1 / 60);
    }
    assert.equal(state.alive, true, `seed ${seed} died at ${Math.floor(state.distance)} (${state.reason})`);
    assert.ok(state.jumps > 8, `seed ${seed} only jumped ${state.jumps} times`);
    assert.ok(state.score > 4000, `seed ${seed} score ${state.score}`);
  }
});

function roofsAhead(seed, mode, distance) {
  const state = createRoof(seed, mode);
  state.x = distance;
  state.y = 480;
  state.grounded = true;
  state.platforms = [{ x: distance - 200, w: 500, y: 480 }];
  stepRoof(state, { pressed: false }, 1 / 60);
  return state.platforms;
}

function spanStats(platforms, from) {
  const pads = [];
  for (let i = 0; i < platforms.length - 1; i += 1) {
    const pad = platforms[i];
    const next = platforms[i + 1];
    if (pad.x < from) continue;
    pads.push({ w: pad.w, gap: next.x - (pad.x + pad.w) });
  }
  const avg = (key) => pads.reduce((sum, pad) => sum + pad[key], 0) / pads.length;
  return {
    n: pads.length,
    avgWidth: avg("w"),
    avgGap: avg("gap"),
    minWidth: Math.min(...pads.map((pad) => pad.w)),
    maxGap: Math.max(...pads.map((pad) => pad.gap)),
  };
}

test("short starts like endurance, then the roofs shrink and the gaps open", () => {
  const opening = createRoof(7, "short");
  const same = createRoof(7, "endurance");
  assert.equal(opening.mode, "short");
  assert.equal(same.mode, "endurance");
  assert.deepEqual(
    opening.platforms.map(({ x, w, y }) => [x, w, y]),
    same.platforms.map(({ x, w, y }) => [x, w, y]),
  );

  const early = spanStats(roofsAhead(3, "short", 500), 500);
  const late = spanStats(roofsAhead(3, "short", 14000), 14000);
  const held = spanStats(roofsAhead(3, "endurance", 14000), 14000);
  assert.ok(early.n >= 2 && late.n >= 2);
  assert.ok(late.avgWidth < early.avgWidth - 70, `width ${late.avgWidth} vs ${early.avgWidth}`);
  assert.ok(late.avgGap > early.avgGap + 50, `gap ${late.avgGap} vs ${early.avgGap}`);
  assert.ok(late.avgWidth < held.avgWidth - 40, `short ${late.avgWidth} endurance ${held.avgWidth}`);
  assert.ok(late.avgGap > held.avgGap + 40, `short gap ${late.avgGap} endurance ${held.avgGap}`);
  assert.ok(held.maxGap <= 78);
  assert.ok(held.minWidth >= 180);
  assert.ok(late.minWidth < 170);
  assert.ok(late.maxGap > 120);
});

function flightSeconds(drop) {
  const disc = 640 * 640 - 4 * 950 * drop;
  if (disc <= 0) return 0.55;
  return (640 + Math.sqrt(disc)) / 1900;
}

function shortBot(state) {
  const here = state.platforms.find(
    (platform) => state.x >= platform.x && state.x <= platform.x + platform.w + 2,
  );
  if (!here || !(state.grounded || state.coyote > 0)) return false;
  const next = state.platforms.find((platform) => platform.x > here.x + here.w - 1);
  const lead = here.x + here.w - state.x;
  if (!next) return lead < 40 && lead > 6;
  const gap = next.x - (here.x + here.w);
  const cover = state.speed * flightSeconds(here.y - next.y);
  const pad = Math.min(42, Math.max(18, next.w * 0.34));
  const ideal = cover - gap - pad;
  const earliest = Math.min(here.w - 8, Math.max(10, ideal));
  return lead <= earliest && lead >= 6;
}

test("a timed jump keeps going once the short roofs have closed in", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const state = createRoof(seed, "short");
    for (let i = 0; i < 50 * 60 && state.alive; i += 1) {
      stepRoof(state, { pressed: shortBot(state) }, 1 / 60);
    }
    assert.equal(state.alive, true, `seed ${seed} died at ${Math.floor(state.distance)} (${state.reason})`);
    assert.ok(state.distance > 12000, `seed ${seed} only reached ${Math.floor(state.distance)}`);
  }
});

test("running into a higher roof ends on the lip", () => {
  const state = createRoof(1);
  state.platforms[1] = {
    x: state.platforms[0].x + state.platforms[0].w + 40,
    w: 200,
    y: state.platforms[0].y - 80,
  };
  for (let i = 0; i < 300 && state.alive; i += 1) {
    stepRoof(state, { pressed: false }, 1 / 60);
  }
  assert.equal(state.alive, false);
  assert.equal(state.reason, "wall");
});
