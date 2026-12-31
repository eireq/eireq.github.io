import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const {
  SIMILARITY_MAX,
  findSimilarFlags,
  nextSimilarFlag,
  paletteOverlay,
  rankSimilarFlags,
  similarityBreakdown,
  similarityScore,
} = await import("../../src/flags/flagSimilarity.js");

const { messages } = await import("../../src/i18n.js");

function flag(overrides = {}) {
  return {
    name: "Flag of Testland",
    category: "Country",
    svgUrl: "http://example.test/testland.svg",
    proportions: "2:3",
    colors: [],
    emblemMeaning: "",
    funFact: "",
    adoptionDate: null,
    ...overrides,
  };
}

test("the breakdown adds up to the score, part by part", () => {
  const left = flag({
    name: "Flag of Norway",
    emblemMeaning: "red with a navy blue Scandinavian cross bordered in white",
    adoptionDate: "1905-10-26",
  });
  const right = flag({
    name: "Flag of Sweden",
    emblemMeaning: "blue with a yellow Scandinavian cross",
    adoptionDate: "1906-06-22",
  });
  const breakdown = similarityBreakdown(left, right);
  const summed = breakdown.parts.reduce((sum, part) => sum + part.points, 0);
  assert.equal(breakdown.total, summed);
  assert.equal(breakdown.total, similarityScore(left, right));
  assert.equal(breakdown.max, 38);
  assert.equal(
    breakdown.max,
    Object.values(SIMILARITY_MAX).reduce((sum, value) => sum + value, 0),
  );
});

test("no part can earn more than its own maximum", () => {
  const left = flag({ name: "Flag of A A A", emblemMeaning: "cross tricolor stripe stars sun eagle crescent canton" });
  const right = flag({
    name: "Flag of A A A",
    emblemMeaning: "cross tricolor stripe stars sun eagle crescent canton",
  });
  for (const part of similarityBreakdown(left, right, ["#FF0000"], ["#FF0000"]).parts) {
    assert.ok(part.points <= part.max, `${part.key} ${part.points} > ${part.max}`);
    assert.ok(part.points >= 0, `${part.key} went negative`);
  }
});

test("every part is reported even when it earned nothing", () => {
  const breakdown = similarityBreakdown(
    flag({ name: "Flag of Norway", category: "Country" }),
    flag({ name: "Flag of Japan", category: "Historical State" }),
  );
  const keys = breakdown.parts.map((part) => part.key);
  assert.deepEqual(keys, [
    "category",
    "design",
    "proportions",
    "era",
    "name",
    "colors",
  ]);
});

test("a flag compared with itself is flagged as the same and scores nothing", () => {
  const only = flag({ name: "Flag of Norway" });
  assert.deepEqual(similarityBreakdown(only, only), {
    same: true,
    total: 0,
    max: 38,
    parts: [],
    overlay: null,
  });
  assert.equal(similarityScore(only, only), 0);
});

test("a missing side scores -1 rather than pretending to compare", () => {
  assert.equal(similarityScore(null, flag()), -1);
  assert.equal(similarityScore(flag(), null), -1);
  assert.equal(similarityBreakdown(null, flag()), null);
});

test("shared design words are counted, capped, and named in the facts", () => {
  const left = flag({ emblemMeaning: "a tricolor with a cross and stars and a crescent" });
  const right = flag({
    emblemMeaning: "a tricolor with a cross and stars and a crescent",
  });
  const part = similarityBreakdown(left, right).parts.find((item) => item.key === "design");
  assert.equal(part.points, 12, "four shared words must stop at the cap");
  assert.equal(part.max, 12);
  assert.equal(part.facts.length, 3);
  assert.deepEqual(part.facts, ["cross", "tricolor", "crescent"]);
  for (const fact of part.facts) assert.ok(!fact.includes("-"), "tags are shown as words");
});

test("one shared design word is worth four points and shows up in the facts", () => {
  const left = flag({ emblemMeaning: "a blue field with a saltire" });
  const right = flag({ emblemMeaning: "a saltire on white" });
  const part = similarityBreakdown(left, right).parts.find((item) => item.key === "design");
  assert.equal(part.points, 4);
  assert.deepEqual(part.facts, ["cross"]);
});

test("matching proportions are one point and the pair is shown either way", () => {
  const same = similarityBreakdown(
    flag({ proportions: "1:2" }),
    flag({ proportions: "1:2" }),
  ).parts.find((part) => part.key === "proportions");
  assert.equal(same.points, 1);
  assert.deepEqual(same.facts, ["1:2 · 1:2"]);

  const different = similarityBreakdown(
    flag({ proportions: "1:2" }),
    flag({ proportions: "2:3" }),
  ).parts.find((part) => part.key === "proportions");
  assert.equal(different.points, 0);
  assert.deepEqual(different.facts, ["1:2 · 2:3"]);
});

test("a ratio measured off the svg beats the stored one", () => {
  const left = flag({ proportions: "1:2" });
  const right = flag({ proportions: "1:2" });
  const part = similarityBreakdown(left, right, [], [], {
    source: "2:3",
    candidate: "1.38:1",
  }).parts.find((item) => item.key === "proportions");
  assert.equal(part.points, 0, "the measured ratios disagree even though the stored ones match");
  assert.deepEqual(part.facts, ["2:3 · 1.38:1"]);

  const agreed = similarityBreakdown(left, right, [], [], {
    source: "2:3",
    candidate: "2:3",
  }).parts.find((item) => item.key === "proportions");
  assert.equal(agreed.points, 1);
});

test("the era part only pays out when both adoption years are known", () => {
  const near = similarityBreakdown(
    flag({ adoptionDate: "1905-10-26" }),
    flag({ adoptionDate: "1906-06-22" }),
  ).parts.find((part) => part.key === "era");
  assert.equal(near.points, 3);

  const far = similarityBreakdown(
    flag({ adoptionDate: "1905-10-26" }),
    flag({ adoptionDate: "1975-01-01" }),
  ).parts.find((part) => part.key === "era");
  assert.equal(far.points, 0);

  const unknown = similarityBreakdown(
    flag({ adoptionDate: "1905-10-26" }),
    flag({ adoptionDate: null }),
  ).parts.find((part) => part.key === "era");
  assert.equal(unknown.points, 0);
  assert.deepEqual(unknown.facts, ["1905 · ?"]);
});

test("the palette overlay pairs each colour at most once", () => {
  const overlay = paletteOverlay(
    ["#FF0000", "#FF0000", "#FFFFFF"],
    ["#FF0101", "#FFFFFF"],
  );
  assert.equal(overlay.pairs.length, 2);
  assert.deepEqual(overlay.pairs[0], { source: "#FF0000", candidate: "#FF0101" });
  assert.deepEqual(overlay.onlySource, []);
  assert.deepEqual(overlay.onlyCandidate, []);
});

test("a colour that only one side has is reported as belonging to that side", () => {
  const overlay = paletteOverlay(["#FF0000", "#0000FF"], ["#00FF00"]);
  assert.deepEqual(overlay.pairs, []);
  assert.deepEqual(overlay.onlySource, ["#FF0000", "#0000FF"]);
  assert.deepEqual(overlay.onlyCandidate, ["#00FF00"]);
});

test("shared colours are worth three each and stop at four", () => {
  const left = flag();
  const right = flag();
  const part = similarityBreakdown(
    left,
    right,
    ["#FF0000", "#00FF00", "#0000FF", "#FFFFFF", "#000000"],
    ["#FF0000", "#00FF00", "#0000FF", "#FFFFFF", "#000000"],
  ).parts.find((item) => item.key === "colors");
  assert.equal(part.points, 12);
  assert.equal(part.facts.length, 4);
  assert.deepEqual(part.facts[0], "#FF0000 · #FF0000");
});

test("colours read off the svg count, so the same pair scores higher once palettes load", () => {
  const left = flag({ name: "Flag of Norway" });
  const right = flag({ name: "Flag of Sweden" });
  const cold = similarityScore(left, right);
  const warm = similarityScore(left, right, ["#FF0000", "#FFFFFF"], ["#FF0000", "#FFD700"]);
  assert.ok(warm > cold, `${warm} should beat ${cold}`);
});

test("a shared word in the name is worth a point, capped at two", () => {
  const part = similarityBreakdown(
    flag({ name: "Flag of the Northern Isles" }),
    flag({ name: "Flag of Northern Northern Isles" }),
  ).parts.find((item) => item.key === "name");
  assert.equal(part.points, 2);
  assert.deepEqual(part.facts, ["northern", "isles"]);
});

test("rankSimilarFlags puts the closest first and drops the ones that score zero", () => {
  const source = flag({ name: "Flag of Norway", emblemMeaning: "Nordic cross" });
  const close = flag({ name: "Flag of Sweden", emblemMeaning: "Nordic cross" });
  const mid = flag({ name: "Flag of Denmark", emblemMeaning: "a cross" });
  const unrelated = flag({
    name: "Flag of Japan",
    category: "Historical State",
    emblemMeaning: "a red disc",
    proportions: "1:3",
    adoptionDate: "1800-01-01",
  });
  const ranked = rankSimilarFlags(source, [unrelated, mid, close, source]);
  assert.deepEqual(
    ranked.map((entry) => entry.flag),
    [close, mid],
  );
  assert.ok(ranked[0].score > ranked[1].score);
  assert.ok(!ranked.some((entry) => entry.flag === source), "never ranks the source against itself");
});

test("findSimilarFlags keeps its old shape and its limit", () => {
  const source = flag({ name: "Flag of Norway", emblemMeaning: "Nordic cross" });
  const many = Array.from({ length: 10 }, (_, index) =>
    flag({ name: `Flag of Nord ${index}`, emblemMeaning: "Nordic cross" }),
  );
  const found = findSimilarFlags(source, many, { limit: 3 });
  assert.equal(found.length, 3);
  for (const item of found) assert.ok(item.name.startsWith("Flag of Nord"));
});

test("find me something similar walks down the list instead of repeating itself", () => {
  const source = flag({ name: "Flag of Norway", emblemMeaning: "Nordic cross" });
  const candidates = [
    flag({ name: "Flag of Sweden", emblemMeaning: "Nordic cross" }),
    flag({ name: "Flag of Denmark", emblemMeaning: "Nordic cross" }),
    flag({ name: "Flag of Finland", emblemMeaning: "Nordic cross" }),
  ];
  const seen = [];
  for (let step = 0; step < 3; step += 1) {
    const pick = nextSimilarFlag(source, candidates, { seen });
    assert.ok(pick, `step ${step} found nothing`);
    assert.ok(!seen.includes(pick), `step ${step} repeated ${pick.name}`);
    seen.push(pick);
  }
  assert.equal(new Set(seen.map((item) => item.name)).size, 3);
});

test("find me something similar never lands on the flag already on screen", () => {
  const source = flag({ name: "Flag of Norway", emblemMeaning: "Nordic cross" });
  const other = flag({ name: "Flag of Sweden", emblemMeaning: "Nordic cross" });
  const third = flag({ name: "Flag of Denmark", emblemMeaning: "Nordic cross" });
  const pick = nextSimilarFlag(source, [source, other, third], {
    exclude: [source, other],
  });
  assert.equal(pick, third);
});

test("an exhausted list starts over rather than going dead", () => {
  const source = flag({ name: "Flag of Norway", emblemMeaning: "Nordic cross" });
  const only = flag({ name: "Flag of Sweden", emblemMeaning: "Nordic cross" });
  const seen = [only];
  const pick = nextSimilarFlag(source, [only], { seen });
  assert.equal(pick, only, "one candidate, already offered, is offered again");
});

test("nothing similar returns null instead of a wrong flag", () => {
  const source = flag({ name: "Flag of Norway" });
  const unrelated = flag({
    name: "Flag of Japan",
    category: "Historical State",
    proportions: "1:3",
    emblemMeaning: "a red disc",
  });
  assert.equal(nextSimilarFlag(source, [unrelated]), null);
  assert.equal(nextSimilarFlag(null, [unrelated]), null);
  assert.deepEqual(rankSimilarFlags(null, [unrelated]), []);
});

test("the compare menu is translated in every written locale", () => {
  const english = Object.keys(messages.eng.compare).sort();
  assert.ok(english.includes("breakdown"));
  assert.ok(english.includes("findSimilar"));
  for (const code of ["deu", "rus", "slk", "kgn"]) {
    const local = Object.keys(messages[code].compare).sort();
    assert.deepEqual(local, english, `${code} compare keys`);
    for (const key of english) {
      assert.equal(
        typeof messages[code].compare[key],
        "string",
        `${code} compare.${key} is not a string`,
      );
      assert.ok(
        messages[code].compare[key].length > 0,
        `${code} compare.${key} is empty`,
      );
    }
  }
});
