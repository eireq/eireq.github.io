import test from "node:test";
import assert from "node:assert/strict";
import {
  CAVE_ACHIEVEMENTS,
  emptyCaveAchievements,
  rankOnBoard,
  grantCaveAchievements,
  loadCaveAchievements,
  saveCaveAchievements,
} from "../../../src/games/run/achievements.js";

function run(extra = {}) {
  return {
    mode: "normal",
    score: 100,
    gap: 400,
    clearance: 40,
    flips: 0,
    thrusted: true,
    coasted: true,
    edge: "ceiling",
    ...extra,
  };
}

test("a crash earns flew, and the same run does not earn it twice", () => {
  const first = grantCaveAchievements(emptyCaveAchievements(), run());
  assert.deepEqual(first.fresh.map((item) => item.id), ["flew"]);
  const again = grantCaveAchievements(first.save, run());
  assert.deepEqual(again.fresh, []);
  assert.equal(again.save.ids.filter((id) => id === "flew").length, 1);
  assert.equal(again.save.runs, 2);
  assert.equal(again.save.total, 200);
});

test("distance marks unlock on the run that crosses them", () => {
  const save = grantCaveAchievements(emptyCaveAchievements(), run({ score: 10000, gap: 118 })).save;
  assert.ok(save.ids.includes("thousand"));
  assert.ok(save.ids.includes("five"));
  assert.ok(save.ids.includes("ten"));
  assert.ok(save.ids.includes("squeezed"));
});

test("tourist needs a finished run in every cave", () => {
  let save = emptyCaveAchievements();
  for (const mode of ["normal", "slow", "glide", "flip", "narrow"]) {
    save = grantCaveAchievements(save, run({ mode, score: 10 })).save;
  }
  assert.equal(save.ids.includes("tourist"), false);
  const last = grantCaveAchievements(save, run({ mode: "random", score: 10 }));
  assert.ok(last.fresh.some((item) => item.id === "tourist"));
});

test("mode marks look at that cave only", () => {
  const flip = grantCaveAchievements(emptyCaveAchievements(), run({ mode: "flip", score: 1000 }));
  assert.ok(flip.save.ids.includes("upside"));
  assert.equal(flip.save.ids.includes("thread"), false);

  const narrow = grantCaveAchievements(emptyCaveAchievements(), run({ mode: "narrow", score: 1000 }));
  assert.ok(narrow.save.ids.includes("thread"));

  const glide = grantCaveAchievements(emptyCaveAchievements(), run({ mode: "glide", score: 1500 }));
  assert.ok(glide.save.ids.includes("drifter"));

  const random = grantCaveAchievements(emptyCaveAchievements(), run({ mode: "random", score: 1000 }));
  assert.ok(random.save.ids.includes("wander"));

  const slow = grantCaveAchievements(emptyCaveAchievements(), run({ mode: "slow", score: 5000 }));
  assert.ok(slow.save.ids.includes("patient"));
});

test("how you flew is part of the run", () => {
  const committed = grantCaveAchievements(
    emptyCaveAchievements(),
    run({ score: 400, thrusted: true, coasted: false, edge: "ceiling" }),
  );
  assert.ok(committed.save.ids.includes("committed"));

  const feather = grantCaveAchievements(
    emptyCaveAchievements(),
    run({ score: 400, thrusted: false, coasted: true, edge: "floor" }),
  );
  assert.ok(feather.save.ids.includes("feather"));

  const mixed = grantCaveAchievements(
    emptyCaveAchievements(),
    run({ score: 400, thrusted: true, coasted: true, edge: "ceiling" }),
  );
  assert.equal(mixed.save.ids.includes("committed"), false);

  const nervous = grantCaveAchievements(emptyCaveAchievements(), run({ score: 1000, flips: 20 }));
  assert.ok(nervous.save.ids.includes("nervous"));

  const scrape = grantCaveAchievements(emptyCaveAchievements(), run({ score: 1500, clearance: 3 }));
  assert.ok(scrape.save.ids.includes("scrape"));
  const wide = grantCaveAchievements(emptyCaveAchievements(), run({ score: 1500, clearance: 30 }));
  assert.equal(wide.save.ids.includes("scrape"), false);
});

test("regular adds every run together", () => {
  let save = emptyCaveAchievements();
  save = grantCaveAchievements(save, run({ score: 9000 })).save;
  const done = grantCaveAchievements(save, run({ score: 11000 }));
  assert.ok(done.fresh.some((item) => item.id === "regular"));
  assert.equal(done.save.total, 20000);
});

test("the list round-trips through storage", () => {
  const store = new Map();
  const previous = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
  try {
    const granted = grantCaveAchievements(emptyCaveAchievements(), run({ score: 1000 }));
    saveCaveAchievements(granted.save);
    const loaded = loadCaveAchievements();
    assert.ok(loaded.ids.includes("flew"));
    assert.ok(loaded.ids.includes("thousand"));
    assert.equal(loaded.total, 1000);
    assert.deepEqual(loaded.modes, ["normal"]);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});

test("a place on the global board earns the matching marks", () => {
  const board = Array.from({ length: 12 }, (_, index) => ({ score: 5000 - index * 100 }));
  assert.equal(rankOnBoard(board, 4300), 8);
  assert.equal(rankOnBoard(board, 5000), 1);
  assert.equal(rankOnBoard(board, 900), 13);
  assert.equal(rankOnBoard(Array.from({ length: 50 }, () => ({ score: 100 })), 99), null);
  assert.equal(rankOnBoard([{ score: 100 }, { score: 100 }], 100), 1);

  const placed = grantCaveAchievements(emptyCaveAchievements(), { ranked: true, rank: 8 });
  assert.deepEqual(
    placed.fresh.map((item) => item.id),
    ["top50", "top25", "top10"],
  );
  assert.equal(placed.save.runs, 0);
  assert.equal(placed.save.total, 0);

  const won = grantCaveAchievements(placed.save, { ranked: true, rank: 1 });
  assert.deepEqual(
    won.fresh.map((item) => item.id),
    ["top5", "top3", "first"],
  );
  const again = grantCaveAchievements(won.save, { ranked: true, rank: 1 });
  assert.deepEqual(again.fresh, []);
});

test("every achievement has a name and a line", () => {
  const ids = new Set();
  assert.ok(CAVE_ACHIEVEMENTS.length >= 50);
  for (const item of CAVE_ACHIEVEMENTS) {
    assert.equal(ids.has(item.id), false);
    ids.add(item.id);
    assert.ok(item.name);
    assert.ok(item.text.endsWith("."));
  }
});

test("extra marks unlock from the same run stats", () => {
  const shallow = grantCaveAchievements(emptyCaveAchievements(), run({ score: 20 }));
  assert.ok(shallow.save.ids.includes("shallow"));

  const steady = grantCaveAchievements(emptyCaveAchievements(), run({ score: 1000, flips: 0 }));
  assert.ok(steady.save.ids.includes("steady"));

  const roomy = grantCaveAchievements(emptyCaveAchievements(), run({ score: 2000, clearance: 30 }));
  assert.ok(roomy.save.ids.includes("roomy"));

  const rising = grantCaveAchievements(
    emptyCaveAchievements(),
    run({ score: 400, thrusted: true, coasted: false, edge: "floor" }),
  );
  assert.ok(rising.save.ids.includes("rising"));

  let save = emptyCaveAchievements();
  for (let i = 0; i < 10; i += 1) {
    save = grantCaveAchievements(save, run({ score: 10 })).save;
  }
  assert.ok(save.ids.includes("again"));
});
