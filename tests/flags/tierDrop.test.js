import assert from "node:assert/strict";
import test from "node:test";

// tierList.js reads localStorage and window only inside functions, but the
// module touches them at call time, so give it a minimal pair to work against
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
globalThis.window = { location: { hash: "" }, history: { replaceState() {} } };

const { addCountryToTier, readTierStorage, defaultTiers, TIER_STORAGE_KEY } = await import(
  "../../src/flags/tierList.js"
);

function reset() {
  store.clear();
}

test("a dropped country lands in the last tier", () => {
  // the last tier is the unranked end of the board, which is where a visitor
  // dropping a country in without choosing expects it to go
  reset();
  const result = addCountryToTier("Nepal");
  assert.ok(result);
  assert.equal(result.tier.id, "f");
  assert.deepEqual(result.tier.ids, ["Nepal"]);
});

test("the drop survives to storage, so the tier page finds it", () => {
  reset();
  addCountryToTier("Nepal");
  const saved = readTierStorage();
  assert.ok(saved, "something should be saved");
  const ids = saved.tiers.flatMap((tier) => tier.ids);
  assert.deepEqual(ids, ["Nepal"]);
});

test("dropping the same country twice moves it instead of duplicating it", () => {
  // sanitizeTierState keeps the first copy, so a naive push would look like
  // nothing happened when the visitor pressed the button again
  reset();
  addCountryToTier("Nepal");
  addCountryToTier("Nepal");
  const ids = readTierStorage().tiers.flatMap((tier) => tier.ids);
  assert.equal(ids.filter((id) => id === "Nepal").length, 1);
});

test("a country already placed is moved to the requested tier", () => {
  reset();
  addCountryToTier("Nepal");
  const result = addCountryToTier("Nepal", { tierId: "s" });
  assert.equal(result.tier.id, "s");
  const saved = readTierStorage();
  assert.deepEqual(saved.tiers.find((tier) => tier.id === "s").ids, ["Nepal"]);
  assert.deepEqual(saved.tiers.find((tier) => tier.id === "f").ids, []);
});

test("an existing list keeps everything else", () => {
  reset();
  addCountryToTier("Nepal");
  addCountryToTier("Bhutan");
  const ids = readTierStorage().tiers.flatMap((tier) => tier.ids);
  assert.deepEqual(ids.sort(), ["Bhutan", "Nepal"]);
});

test("a blank id does nothing at all", () => {
  reset();
  assert.equal(addCountryToTier(""), null);
  assert.equal(addCountryToTier(null), null);
  assert.equal(addCountryToTier("   "), null);
  assert.equal(readTierStorage(), null, "nothing should have been written");
});

test("an unknown tier id falls back to the last tier rather than failing", () => {
  reset();
  const result = addCountryToTier("Nepal", { tierId: "nope" });
  assert.equal(result.tier.id, "f");
});
