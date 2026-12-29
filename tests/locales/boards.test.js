import assert from "node:assert/strict";
import test from "node:test";

globalThis.window = {
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
};

const { messages } = await import("../../src/i18n.js");

function leaves(value, prefix = "") {
  if (typeof value === "string") return [prefix];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => leaves(item, `${prefix}.${index}`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      leaves(item, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

const sections = ["play", "hexo", "connect", "go", "otrio", "hexchess", "run", "dum", "lingo", "randomCountry"];

test("cave, dum, and the game menus match in the four real locales", () => {
  for (const section of sections) {
    const eng = leaves(messages.eng[section]).sort();
    assert.ok(eng.length > 0, section);
    for (const code of ["deu", "rus", "slk"]) {
      const local = leaves(messages[code][section]).sort();
      const missing = eng.filter((key) => !local.includes(key));
      const extra = local.filter((key) => !eng.includes(key));
      assert.deepEqual(missing, [], `${code} ${section} missing`);
      assert.deepEqual(extra, [], `${code} ${section} extra`);
    }
  }
});

test("the jPol quiz keeps the same keys in every written locale", () => {
  const eng = leaves(messages.eng.jpol).sort();
  assert.ok(eng.length > 0);
  // every axis and every ideology label the quiz can show must be translated,
  // otherwise a german or russian result silently falls back to english.
  for (const code of ["deu", "rus", "slk"]) {
    const local = leaves(messages[code].jpol).sort();
    const missing = eng.filter((key) => !local.includes(key));
    const extra = local.filter((key) => !eng.includes(key));
    assert.deepEqual(missing, [], `${code} jpol missing`);
    assert.deepEqual(extra, [], `${code} jpol extra`);
  }
});

test("joke filters still clone the new english menus", () => {
  assert.notEqual(messages.dnk.hexo.openOn, messages.eng.hexo.openOn);
  assert.match(messages.dnk.play.start, /hic/);
  assert.equal(messages.kgn.play.start, messages.eng.play.start);
});
