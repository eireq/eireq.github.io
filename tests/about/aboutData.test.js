import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const {
  DISCORD_ID,
  PROJECT_CARDS,
  factIndexForDate,
  findFlagByName,
  flagCorpusStats,
  localTimeLabel,
  navCounts,
  normalizePresence,
  pickFact,
  pickFavoriteFlags,
} = await import("../../src/about/aboutData.js");
const { messages } = await import("../../src/i18n.js");
const { siteNav } = await import("../../src/siteNav.js");

// the corpus names a few records with a qualifier the page never writes
const flags = [
  { name: "Flag of Ireland", category: "Country" },
  { name: "Flag of Slovakia", category: "Country" },
  { name: "Flag of Armenia", category: "Country" },
  { name: "Flag of Saint Pierre and Miquelon (local)", category: "Territory" },
  { name: "Flag of Czechoslovakia", category: "Historical State" },
  { name: "Flag of Bavaria", category: "State" },
  { name: "Flag of the United Nations", category: "International organization" },
  { name: "Flag of Bhutan", category: "Country" },
];

test("a written name finds its corpus record even with a qualifier", () => {
  const found = findFlagByName(flags, "Saint Pierre and Miquelon");
  assert.equal(found?.name, "Flag of Saint Pierre and Miquelon (local)");
  assert.equal(findFlagByName(flags, "Ireland")?.name, "Flag of Ireland");
  assert.equal(findFlagByName(flags, "Narnia"), null);
  assert.equal(findFlagByName(flags, ""), null);
  assert.equal(findFlagByName(flags, "ireland")?.name, "Flag of Ireland");
});

test("the favourite four come back in the order the page names them", () => {
  const picked = pickFavoriteFlags(flags);
  assert.deepEqual(
    picked.map((entry) => entry.name),
    ["Ireland", "Slovakia", "Armenia", "Saint Pierre and Miquelon"],
  );
  // a corpus that is missing one drops it rather than leaving a hole
  const partial = pickFavoriteFlags(flags.filter((f) => !/Armenia/.test(f.name)));
  assert.equal(partial.length, 3);
  assert.ok(partial.every((entry) => entry.flag));
});

test("corpus stats count the categories the page quotes", () => {
  const stats = flagCorpusStats(flags);
  assert.equal(stats.total, 8);
  assert.equal(stats.countries, 4);
  assert.equal(stats.territories, 1);
  assert.equal(stats.historical, 1);
  assert.equal(stats.subdivisions, 1);
  assert.equal(stats.organizations, 1);
  assert.equal(stats.pride, 0);
  // an empty or broken corpus must not throw
  assert.deepEqual(flagCorpusStats(null), {
    total: 0,
    countries: 0,
    territories: 0,
    historical: 0,
    pride: 0,
    subdivisions: 0,
    organizations: 0,
  });
});

test("nav counts follow the real menu, not a hardcoded number", () => {
  const counts = navCounts(siteNav);
  const games = siteNav.find((entry) => entry.to === "/games");
  assert.equal(counts.games, games.items.length);
  assert.ok(counts.games > 0);
  assert.ok(counts.tools > 0);
  assert.deepEqual(navCounts([]), { games: 0, tools: 0 });
});

test("the same day gives the same fact and a different day moves on", () => {
  const facts = ["a", "b", "c", "d", "e", "f", "g"];
  assert.equal(pickFact(facts, "2026-12-28"), pickFact(facts, "2026-12-28"));
  // a reroll offset has to leave the fact the date picked
  assert.notEqual(pickFact(facts, "2026-12-28", 1), pickFact(facts, "2026-12-28"));
  const week = new Set();
  for (let day = 1; day <= 28; day += 1) {
    week.add(pickFact(facts, `2026-12-${String(day).padStart(2, "0")}`));
  }
  assert.ok(week.size > 1, "a month should not be one fact");
  assert.equal(pickFact([], "2026-12-28"), "");
  assert.equal(factIndexForDate("2026-12-28", 0), -1);
});

test("a presence payload is optional in every field", () => {
  assert.deepEqual(normalizePresence(null), { ok: false });
  assert.deepEqual(normalizePresence({ success: false }), { ok: false });
  assert.deepEqual(normalizePresence({ success: true }), { ok: false });

  const offline = normalizePresence({
    success: true,
    data: { discord_user: { id: "1", username: "eireq", avatar: "abc" } },
  });
  assert.equal(offline.ok, true);
  assert.equal(offline.status, "offline");
  assert.equal(offline.activity, null);
  assert.match(offline.avatarUrl, /avatars\/1\/abc\.png\?size=160$/);

  // an animated avatar is a gif, or discord answers 415
  const animated = normalizePresence({
    success: true,
    data: { discord_user: { id: "1", avatar: "a_xyz" } },
  });
  assert.match(animated.avatarUrl, /\.gif\?size=160$/);

  const playing = normalizePresence({
    success: true,
    data: {
      discord_user: { id: DISCORD_ID, global_name: "eire" },
      discord_status: "online",
      activities: [{ type: 0, name: "eirchess", state: "room abcd" }],
    },
  });
  assert.equal(playing.name, "eire");
  assert.deepEqual(playing.activity, {
    name: "eirchess",
    kind: "playing",
    detail: "room abcd",
  });
});

test("the local time label survives a bad time zone", () => {
  const at = new Date("2026-12-28T13:49:00Z");
  assert.equal(localTimeLabel(at, "Europe/Bratislava"), "14:49");
  assert.equal(localTimeLabel(at, "Not/AZone"), "");
});

test("every project card points at a page that exists in the menu", () => {
  const paths = siteNav.flatMap((entry) => [
    ...(entry.to ? [entry.to] : []),
    ...(entry.items || []).flatMap((item) => (item.to ? [item.to] : [])),
  ]);
  for (const card of PROJECT_CARDS) {
    assert.ok(paths.includes(card.path), `${card.path} is not in the menu`);
  }
});

test("every project card label and blurb resolves in each real locale", () => {
  const read = (locale, key) =>
    key.split(".").reduce((value, part) => value?.[part], messages[locale]);

  for (const card of PROJECT_CARDS) {
    for (const key of [card.label, card.text]) {
      for (const locale of ["eng", "deu", "rus", "slk", "kgn"]) {
        const text = read(locale, key);
        assert.equal(typeof text, "string", `${locale} ${key} is missing`);
        assert.ok(text.trim().length > 0, `${locale} ${key} is empty`);
      }
    }
  }
});
