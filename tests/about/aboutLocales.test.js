import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const { messages, languages } = await import("../../src/i18n.js");
const { siteNav } = await import("../../src/siteNav.js");
const { ABOUT_KEYS, PROJECT_CARDS, flagCorpusStats, navCounts } = await import(
  "../../src/about/aboutData.js"
);

// Every written locale, plus klingon, which is hand-written here too.
const LOCALES = ["eng", "deu", "rus", "slk", "kgn"];

test("the about page has every new string in every hand-written locale", () => {
  for (const code of LOCALES) {
    const about = messages[code]?.about;
    assert.ok(about, `${code} has no about section`);
    for (const key of ABOUT_KEYS) {
      const value = about[key];
      assert.equal(typeof value, "string", `${code} about.${key} is missing`);
      assert.ok(value.trim().length > 0, `${code} about.${key} is empty`);
    }
  }
});

test("no locale is secretly showing the english string for a new key", () => {
  // a key that only exists in english falls back silently at runtime, which is
  // exactly the bug this page would otherwise ship with
  for (const code of ["deu", "rus", "slk", "kgn"]) {
    for (const key of ABOUT_KEYS) {
      assert.notEqual(
        messages[code].about[key],
        messages.eng.about[key],
        `${code} about.${key} is still the english text`,
      );
    }
  }
});

test("the about page still keeps every string it had before", () => {
  const older = [
    "title",
    "who",
    "intro",
    "first",
    "names",
    "origin",
    "pronouns",
    "interests",
    "interestsText",
    "flagsText",
    "movies",
    "moviesText",
    "tvText",
    "music",
    "musicText",
    "musicLikes",
    "jazz",
    "coding",
    "codingText",
    "projectsText",
    "projectsInclude",
    "go",
    "hexo",
    "hexchess",
    "otrio",
    "pi",
    "jworld",
    "moreProjects",
    "currently",
    "currentlyText",
    "planning",
    "favoriteFlags",
    "favoriteFlagsText",
    "randomFacts",
    "where",
    "contactText",
    "contactMore",
    "username",
    "final",
  ];
  for (const code of LOCALES) {
    for (const key of older) {
      assert.ok(messages[code].about[key] != null, `${code} lost about.${key}`);
    }
  }
  // the facts list has to stay a list of strings in every locale
  for (const code of LOCALES) {
    const facts = messages[code].about.facts;
    assert.ok(Array.isArray(facts), `${code} facts is not a list`);
    assert.ok(facts.length > 0, `${code} facts is empty`);
    for (const fact of facts) {
      assert.equal(typeof fact, "string");
      assert.ok(fact.trim().length > 0);
    }
  }
});

test("project cards are still resolvable after the string edits", () => {
  const read = (locale, key) =>
    key.split(".").reduce((value, part) => value?.[part], messages[locale]);

  for (const card of PROJECT_CARDS) {
    for (const locale of LOCALES) {
      const label = read(locale, card.label);
      const text = read(locale, card.text);
      assert.equal(typeof label, "string", `${locale} ${card.label}`);
      assert.equal(typeof text, "string", `${locale} ${card.text}`);
    }
  }
});

test("the fact of the day leads with real facts, not meta-jokes", () => {
  // the first four are the ones that can come up as the featured fact on a good
  // day; the meta jokes about the section belong at the end, where a reroll
  // reaches them on purpose
  const metaJokes = [
    "what to put here?",
    "i really shouldn't make this section",
    "why are you still reading this? go away, i have nothing else to say.",
    "sorry for being rude",
  ];
  const facts = messages.eng.about.facts;
  assert.ok(facts.length >= 10, "there should be more real facts than jokes");

  const firstMetaIndex = facts.findIndex((fact) => metaJokes.includes(fact));
  assert.ok(firstMetaIndex > 0, "the meta jokes should not open the list");

  // every meta joke sits after every non-joke
  for (const [index, fact] of facts.entries()) {
    if (metaJokes.includes(fact)) {
      assert.ok(index >= firstMetaIndex, `${fact} is out of order`);
    } else {
      assert.ok(index < firstMetaIndex, `${fact} should come before the jokes`);
    }
  }

  // the day's pick is a stable function of the date, so a real fact has to be
  // reachable on some day rather than the list being all one kind
  assert.ok(firstMetaIndex >= 4, "at least four real facts before the jokes");

  // the count the page shows has to match every locale
  for (const code of LOCALES) {
    assert.equal(
      messages[code].about.facts.length,
      facts.length,
      `${code} has a different number of facts`,
    );
  }
});

test("the tl;dr numbers match the corpus and the menu", () => {
  // these are the only hand-typed numbers on the page, so they are the ones
  // that go stale. every other count is computed from the data
  const flags = JSON.parse(
    readFileSync(new URL("../../src/flags/master_flags.json", import.meta.url), "utf8"),
  );
  const corpus = flagCorpusStats(flags);
  const menu = navCounts(siteNav);
  const languageCount = languages.length;

  const expectations = {
    eng: `this site is ${menu.games} games, ${menu.tools} tools, ${corpus.total.toLocaleString("en-US")} flags, and ${languageCount} languages, all in a browser.`,
  };

  assert.equal(messages.eng.about.tldrTwo, expectations.eng);
});
