export const RUN_W = 480;
export const RUN_H = 720;

export const CAVE = {
  gravity: 720,
  thrust: 1280,
  maxFall: 240,
  maxRise: -170,
  radius: 12,
  startSpeed: 200,
  accel: 0.016,
  maxSpeed: 310,
  playerX: 150,
};

export const ROOF = {
  gravity: 1900,
  jump: -640,
  height: 36,
  startSpeed: 230,
  accel: 0.02,
  maxSpeed: 320,
  coyote: 0.1,
  maxFall: 900,
  playerX: 132,
  foot: 4,
};

export const RUNS = {
  kerf: {
    title: "kerf",
    tagline: "hold to climb. let go to drop. the rock closes in.",
    hint: "hold space, or press and hold on the screen. p pauses. esc leaves.",
    aria: "kerf",
    extra: "gap",
    other: { to: "/games/roof", label: "roof run" },
  },
  roof: {
    title: "roof run",
    tagline: "the roofs stay this size. jump the gaps. see how long you last.",
    hint: "space, click, or tap to jump. p pauses. esc leaves.",
    aria: "roof run",
    extra: "jumps",
    other: { to: "/games/kerf", label: "kerf" },
  },
};

export function runMeta(kind) {
  return RUNS[kind] || RUNS.kerf;
}

export function deathTitle(kind, reason) {
  if (kind === "roof" && reason === "wall") return "you hit the lip";
  if (kind === "roof") return "you missed the roof";
  return "you hit the rock";
}

function clampDt(dt) {
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return Math.min(dt, 0.05);
}

function slices(dt) {
  const total = clampDt(dt);
  const count = Math.max(1, Math.ceil(total / (1 / 120)));
  return { total, count, h: total / count };
}

export const CAVE_MODES = [
  { id: "normal", label: "normal" },
  { id: "slow", label: "slow" },
  { id: "glide", label: "glide" },
  { id: "flip", label: "flip" },
  { id: "narrow", label: "narrow" },
  { id: "random", label: "random" },
];

const CAVE_PACE = {
  glide: 0.6,
};

const CAVE_SCORE_GAME = {
  slow: "kerf-slow",
  glide: "kerf-glide",
  flip: "kerf-flip",
  narrow: "kerf-narrow",
  random: "kerf-random",
};

export function kerfMode(mode) {
  return CAVE_MODES.some((item) => item.id === mode) ? mode : "normal";
}

export function kerfScoreGame(mode) {
  return CAVE_SCORE_GAME[kerfMode(mode)] || "kerf";
}

function kerfPace(mode) {
  return CAVE_PACE[mode] || 1;
}

function kerfGap(distance, mode) {
  if (mode === "narrow") return 168;
  const shrink = mode === "slow" ? 0.011 : 0.028;
  return Math.max(118, 500 - distance * shrink);
}

function sineCenter(distance, gap) {
  const margin = 32;
  const travel = Math.max(0, RUN_H - margin * 2 - gap);
  const sharp = Math.min(1.6, Math.max(0, (distance - 3600) / 10000));
  const wobble =
    Math.sin(distance * (0.0022 + sharp * 0.0024)) * 0.7 +
    Math.sin(distance * (0.0048 + sharp * 0.0046) + 1.2) * (0.22 + sharp * 0.18);
  const mix = 0.5 + 0.5 * Math.max(-1, Math.min(1, wobble));
  return margin + gap / 2 + mix * travel;
}

function centerAt(knots, distance) {
  if (!knots?.length) return RUN_H / 2;
  if (distance <= knots[0].d) return knots[0].center;
  let index = 0;
  while (index < knots.length - 2 && knots[index + 1].d <= distance) index += 1;
  const from = knots[index];
  const to = knots[index + 1] || from;
  const span = to.d - from.d;
  const t = span <= 0 ? 1 : Math.max(0, Math.min(1, (distance - from.d) / span));
  const smooth = t * t * (3 - 2 * t);
  return from.center + (to.center - from.center) * smooth;
}

function fillCaveKnots(state) {
  let last = state.knots[state.knots.length - 1];
  while (last.d < state.distance + 1600) {
    const span = 210 + state.rng() * 170;
    const d = last.d + span;
    const gap = kerfGap(d, "random");
    const margin = 32;
    const minCenter = margin + gap / 2;
    const maxCenter = RUN_H - margin - gap / 2;
    const harsh = state.rng() < 0.35;
    const swing = Math.min(maxCenter - minCenter, (harsh ? 130 : 70) + d * 0.0025);
    let center = last.center + (state.rng() * 2 - 1) * swing;
    const maxStep = span * 0.34;
    center = last.center + Math.max(-maxStep, Math.min(maxStep, center - last.center));
    center = Math.max(minCenter, Math.min(maxCenter, center));
    state.knots.push({ d, center });
    last = state.knots[state.knots.length - 1];
  }
  while (state.knots.length > 3 && state.knots[1].d < state.distance - 500) {
    state.knots.shift();
  }
}

export function kerfWalls(distance, kerf) {
  const mode = kerfMode(kerf?.mode);
  const gap = kerfGap(distance, mode);
  const margin = 32;
  const minCenter = margin + gap / 2;
  const maxCenter = RUN_H - margin - gap / 2;
  const raw = mode === "random" ? centerAt(kerf?.knots, distance) : sineCenter(distance, gap);
  const center = Math.max(minCenter, Math.min(maxCenter, raw));
  return { top: center - gap / 2, bottom: center + gap / 2, gap };
}

export function kerfHits(y, distance, kerf) {
  const r = CAVE.radius;
  for (const ahead of [-r, 0, r]) {
    const wall = kerfWalls(distance + ahead, kerf);
    if (y - r < wall.top || y + r > wall.bottom) return true;
  }
  return false;
}

export function createCave(mode = "normal", seed = 1) {
  const safe = kerfMode(mode);
  const pace = kerfPace(safe);
  const state = {
    kind: "kerf",
    mode: safe,
    alive: true,
    reason: "",
    distance: 0,
    score: 0,
    speed: CAVE.startSpeed * pace,
    bestSpeed: CAVE.startSpeed * pace,
    y: RUN_H / 2,
    vy: 0,
    elapsed: 0,
    jumps: 0,
    seed: seed >>> 0,
    rng: null,
    knots: null,
    gap: 0,
    clearance: null,
    flips: 0,
    thrusted: false,
    coasted: false,
    thrusting: false,
    thrustKnown: false,
    edge: "",
  };
  if (safe === "random") {
    state.rng = mulberry32(seed);
    state.knots = [{ d: 0, center: RUN_H / 2 }];
    fillCaveKnots(state);
  }
  const wall = kerfWalls(0, state);
  state.y = (wall.top + wall.bottom) / 2;
  return state;
}

function hitEdge(state) {
  const r = CAVE.radius;
  let ceiling = false;
  let floor = false;
  for (const ahead of [-r, 0, r]) {
    const wall = kerfWalls(state.distance + ahead, state);
    if (state.y - r < wall.top) ceiling = true;
    if (state.y + r > wall.bottom) floor = true;
  }
  if (ceiling && !floor) return "ceiling";
  if (floor && !ceiling) return "floor";
  return "both";
}

function stepCaveOnce(state, input, dt) {
  const pace = kerfPace(state.mode);
  const climbing = state.mode === "flip" ? !input.hold : input.hold;
  if (state.thrustKnown && climbing !== state.thrusting) state.flips += 1;
  state.thrusting = climbing;
  state.thrustKnown = true;
  if (climbing) state.thrusted = true;
  else state.coasted = true;
  const thrust = climbing ? CAVE.thrust * pace : 0;
  state.vy += (CAVE.gravity * pace - thrust) * dt;
  state.vy = Math.max(CAVE.maxRise * pace, Math.min(CAVE.maxFall * pace, state.vy));
  state.y += state.vy * dt;
  const cruise = Math.min(CAVE.maxSpeed, CAVE.startSpeed + state.distance * CAVE.accel);
  state.speed = cruise * pace;
  if (state.speed > state.bestSpeed) state.bestSpeed = state.speed;
  state.distance += state.speed * dt;
  state.elapsed += dt;
  if (state.mode === "random") fillCaveKnots(state);
  const wall = kerfWalls(state.distance, state);
  state.gap = wall.gap;
  const above = state.y - CAVE.radius - wall.top;
  const below = wall.bottom - (state.y + CAVE.radius);
  if (above >= 0 && below >= 0) {
    const room = Math.min(above, below);
    if (state.clearance == null || room < state.clearance) state.clearance = room;
  }
  if (kerfHits(state.y, state.distance, state)) {
    state.alive = false;
    state.reason = "rock";
    state.edge = hitEdge(state);
  }
}

export function stepCave(state, input, dt) {
  if (!state.alive) return state;
  const { total, count, h } = slices(dt);
  if (total === 0) {
    state.score = Math.floor(state.distance);
    return state;
  }
  for (let i = 0; i < count; i += 1) {
    stepCaveOnce(state, input, h);
    if (!state.alive) break;
  }
  state.score = Math.floor(state.distance);
  return state;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ROOF_MODES = [
  { id: "endurance", label: "endurance" },
  { id: "short", label: "short" },
];

const ROOF_SCORE_GAME = {
  short: "roof-short",
};

export function roofMode(mode) {
  return ROOF_MODES.some((item) => item.id === mode) ? mode : "endurance";
}

export function roofScoreGame(mode) {
  return ROOF_SCORE_GAME[roofMode(mode)] || "roof";
}

function nextRoof(last, rng, mode) {
  const along = Math.max(0, last.x);
  const short = mode === "short";
  const t = Math.min(1, along / (short ? 12000 : 8000));
  const roll = rng();
  const gapJitter = rng();
  const widthJitter = rng();
  const stepJitter = rng();
  const gap = short
    ? Math.max(40, Math.min(172, 46 + t * 112 + (gapJitter - 0.62) * (10 + t * 16)))
    : Math.max(40, Math.min(78, 46 + t * 24 + (gapJitter - 0.62) * (10 + t * 14)));
  const width = short
    ? Math.max(96, Math.min(340, 300 - t * 190 + (widthJitter - 0.4) * (28 + t * 8)))
    : Math.max(180, Math.min(340, 300 - t * 80 + (widthJitter - 0.4) * (28 + t * 36)));
  const step = 8 + t * 16;
  let dy;
  if (roll < 0.62) dy = (stepJitter - 0.5) * step * 0.5;
  else if (roll < 0.88) dy = stepJitter * step;
  else dy = -stepJitter * step * 0.4;
  return {
    x: last.x + last.w + gap,
    w: width,
    y: Math.max(360, Math.min(530, last.y + dy)),
  };
}

function fillRoofs(state) {
  let last = state.platforms[state.platforms.length - 1];
  while (last.x + last.w < state.x + 1200) {
    const next = nextRoof(last, state.rng, state.mode);
    state.platforms.push(next);
    last = next;
  }
  const keep = state.x - 500;
  while (state.platforms.length > 6 && state.platforms[0].x + state.platforms[0].w < keep) {
    state.platforms.shift();
  }
}

export function createRoof(seed = 1, mode = "endurance") {
  const safe = roofMode(mode);
  const state = {
    kind: "roof",
    mode: safe,
    alive: true,
    reason: "",
    seed: seed >>> 0,
    rng: mulberry32(seed),
    x: 90,
    y: 500,
    vy: 0,
    grounded: true,
    coyote: ROOF.coyote,
    jumps: 0,
    distance: 0,
    score: 0,
    speed: ROOF.startSpeed,
    bestSpeed: ROOF.startSpeed,
    elapsed: 0,
    platforms: [{ x: -80, w: 1200, y: 500 }],
  };
  fillRoofs(state);
  return state;
}

function support(state) {
  let best = null;
  for (const platform of state.platforms) {
    if (state.x < platform.x + ROOF.foot || state.x > platform.x + platform.w - ROOF.foot) {
      continue;
    }
    if (state.y >= platform.y - 0.5 && state.y <= platform.y + 22) {
      if (!best || platform.y < best.y) best = platform;
    }
  }
  return best;
}

function hitsRoofFace(state, prevX, prevY) {
  for (const platform of state.platforms) {
    if (prevX >= platform.x || state.x < platform.x) continue;
    if (prevY <= platform.y + 2) continue;
    if (state.y - ROOF.height < RUN_H) return true;
  }
  return false;
}

function stepRoofOnce(state, input, dt) {
  const prevX = state.x;
  const prevY = state.y;
  state.speed = Math.min(ROOF.maxSpeed, ROOF.startSpeed + state.distance * ROOF.accel);
  if (state.speed > state.bestSpeed) state.bestSpeed = state.speed;

  if (state.grounded) {
    state.vy = 0;
    state.coyote = ROOF.coyote;
  } else {
    state.vy = Math.min(ROOF.maxFall, state.vy + ROOF.gravity * dt);
    state.coyote = Math.max(0, state.coyote - dt);
  }

  if (input.pressed && (state.grounded || state.coyote > 0)) {
    state.vy = ROOF.jump;
    state.grounded = false;
    state.coyote = 0;
    state.jumps += 1;
  }

  state.x += state.speed * dt;
  state.y += state.vy * dt;
  state.distance += state.speed * dt;
  state.elapsed += dt;

  if (hitsRoofFace(state, prevX, prevY)) {
    state.alive = false;
    state.reason = "wall";
    state.y = prevY;
    return;
  }

  const pad = support(state);
  if (pad && state.vy >= 0 && prevY <= pad.y + 1) {
    state.y = pad.y;
    state.vy = 0;
    state.grounded = true;
    state.coyote = ROOF.coyote;
  } else if (state.grounded) {
    state.grounded = false;
  }

  if (state.y > RUN_H + 60) {
    state.alive = false;
    state.reason = "gap";
  }

  fillRoofs(state);
}

export function stepRoof(state, input, dt) {
  if (!state.alive) return state;
  const { total, count, h } = slices(dt);
  if (total === 0) {
    state.score = Math.floor(state.distance);
    return state;
  }
  for (let i = 0; i < count; i += 1) {
    stepRoofOnce(state, { pressed: i === 0 && Boolean(input.pressed) }, h);
    if (!state.alive) break;
  }
  state.score = Math.floor(state.distance);
  return state;
}

export function platformUnder(state) {
  return support(state);
}
