import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { filterFlagsByMode, shortName } from "../../src/flags/flags.js";
import {
  WEIRD_FLAGS,
  WEIRD_NAMES,
  WEIRD_SHARE,
  isWeird,
  pickWeird,
  splitPool,
  weirdReason,
} from "../../src/flags/weirdFlags.js";

const corpus = JSON.parse(
  readFileSync(new URL("../../src/flags/master_flags.json", import.meta.url), "utf8"),
);
const countries = filterFlagsByMode(corpus, "countries");
const nameOf = (flag) => shortName(flag);

test("every curated country exists in the corpus", () => {
  // a rename upstream would otherwise quietly shrink the weird pool and nobody
  // would notice until the button stopped surprising anyone
  const names = new Set(countries.map(nameOf));
  const missing = WEIRD_NAMES.filter((name) => !names.has(name));
  assert.deepEqual(missing, [], "curated names that are not in the flag corpus");
});

test("every curated country explains itself", () => {
  for (const [name, reason] of Object.entries(WEIRD_FLAGS)) {
    assert.equal(typeof reason, "string", name);
    assert.ok(reason.trim().length > 10, `${name} needs a real reason`);
    assert.ok(reason.length <= 160, `${name} reason is too long to show`);
  }
});

test("the weird pool is a real subset, not most of the world", () => {
  // a bias toward "weird" that includes most countries is not a bias
  const share = WEIRD_NAMES.length / countries.length;
  assert.ok(share > 0.15, `only ${WEIRD_NAMES.length} of ${countries.length} are curated`);
  assert.ok(share < 0.75, `${WEIRD_NAMES.length} of ${countries.length} is too many to be weird`);
});

test("isWeird and weirdReason agree with the table", () => {
  assert.equal(isWeird("Nepal"), true);
  assert.equal(isWeird("nepal"), false, "names are exact, as the corpus spells them");
  assert.equal(isWeird(""), false);
  assert.equal(isWeird(undefined), false);
  assert.equal(weirdReason("Nepal"), WEIRD_FLAGS.Nepal);
  assert.equal(weirdReason("France"), "");
  // a name that exists on Object.prototype must not read as curated
  assert.equal(isWeird("constructor"), false);
  assert.equal(isWeird("toString"), false);
});

test("splitPool separates the curated from the rest without losing any", () => {
  const { odd, ordinary } = splitPool(countries, nameOf);
  assert.equal(odd.length, WEIRD_NAMES.length);
  assert.equal(odd.length + ordinary.length, countries.length);
  for (const flag of odd) assert.equal(isWeird(nameOf(flag)), true);
  for (const flag of ordinary) assert.equal(isWeird(nameOf(flag)), false);
});

test("a curated name missing from the pool is simply absent, not an error", () => {
  // the runtime path: only names that are actually in the pool can be drawn
  const tiny = countries.filter((flag) => ["Nepal", "France"].includes(nameOf(flag)));
  const { odd, ordinary } = splitPool(tiny, nameOf);
  assert.equal(odd.length, 1);
  assert.equal(ordinary.length, 1);
});

test("the weird button really does bias the pick", () => {
  // This is the acceptance criterion: weird must not be a second roll of the
  // full pool.
  //
  // Measured rather than sampled. The first version of this test drew 4000
  // times from Math.random() and asserted the share beat twice the baseline —
  // but the true mean is 0.8 + 0.2 * baseline, which is only 0.003 above that
  // threshold with a standard deviation of 0.005, so it failed about a quarter
  // of the time. A test that is right 75% of the time is worse than no test.
  //
  // Instead: count how often each branch is taken with a roll that forces it,
  // and confirm the drawn pool is the one the branch promises.
  const baseline = WEIRD_NAMES.length / countries.length;
  const expected = WEIRD_SHARE + (1 - WEIRD_SHARE) * baseline;

  // below the share, the pool must be only curated flags
  for (const roll of [0, 0.1, WEIRD_SHARE - 0.01]) {
    for (let i = 0; i < 40; i += 1) {
      const flag = pickWeird(countries, { random: () => roll, nameOf });
      assert.equal(isWeird(nameOf(flag)), true, `roll ${roll} should stay in the curated pool`);
    }
  }

  // at or above it, the full pool is used, so ordinary flags must appear.
  // A constant roll would always index the same position, so the branch roll
  // stays high while the index roll walks the pool.
  const seen = new Set();
  let index = 0;
  const walk = () => (index++ % 2 === 0 ? WEIRD_SHARE + 0.05 : (index % 97) / 97);
  for (let i = 0; i < 200; i += 1) {
    const flag = pickWeird(countries, { random: walk, nameOf });
    seen.add(isWeird(nameOf(flag)));
  }
  assert.deepEqual([...seen].sort(), [false, true], "the fallback branch should reach both pools");

  // and the arithmetic the branches imply is a clear improvement on the baseline
  assert.ok(expected > baseline * 1.8, `expected share ${expected.toFixed(2)} vs baseline ${baseline.toFixed(2)}`);
});

test("the bias is deterministic when the roll is", () => {
  // a roll below WEIRD_SHARE draws from the curated pool
  const always = () => 0.1;
  const flag = pickWeird(countries, { random: always, nameOf });
  assert.equal(isWeird(nameOf(flag)), true);
  // a roll above it draws from everything
  const never = () => WEIRD_SHARE + 0.05;
  const any = pickWeird(countries, { random: never, nameOf });
  assert.ok(any, "should still return a flag");
});

test("pressing the button twice does not repeat the same flag", () => {
  const first = pickWeird(countries, { nameOf });
  for (let i = 0; i < 50; i += 1) {
    const next = pickWeird(countries, { avoid: first, nameOf });
    assert.notEqual(nameOf(next), nameOf(first), "avoid should rule out the current flag");
  }
});

test("a one-flag pool still returns that flag", () => {
  const one = [countries[0]];
  assert.equal(pickWeird(one, { nameOf }), one[0]);
});

test("an empty pool returns null rather than throwing", () => {
  assert.equal(pickWeird([], { nameOf }), null);
});

test("the default nameOf matches the curated names", () => {
  // a caller that forgets nameOf used to get flag.name ("Flag of Spain"), which
  // matches nothing, so the bias silently did nothing and the button was a
  // plain reshuffle. The browser caught it; this pins it.
  const { odd } = splitPool(countries);
  assert.equal(odd.length, WEIRD_NAMES.length, "splitPool must find the curated flags by default");

  let weird = 0;
  for (let i = 0; i < 300; i += 1) {
    if (isWeird(nameOf(pickWeird(countries)))) weird += 1;
  }
  assert.ok(weird / 300 > 0.6, `the default call should be biased, got ${(weird / 300).toFixed(2)}`);
});

test("the weird share is a sensible proportion", () => {
  assert.ok(WEIRD_SHARE > 0.5 && WEIRD_SHARE < 1, String(WEIRD_SHARE));
});
