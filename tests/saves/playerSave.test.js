import test from "node:test";
import assert from "node:assert/strict";
import { saveProgress, loadProgress } from "../../src/dum/dum.js";
import { saveLanguage, loadLanguage } from "../../src/lingo/lingo.js";
import { savePiProgress, loadPiProgress } from "../../src/pi/piDaily.js";
import { getPlayerName, racingPlayerName, setPlayerName } from "../../src/shared/profile.js";
import { readTierStorage, writeTierStorage } from "../../src/flags/tierList.js";
import {
  collectPlayerSave,
  importPlayerSave,
  presentPieces,
} from "../../src/saves/playerSave.js";

function memory() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    get length() {
      return data.size;
    },
  };
}

function use(storage) {
  globalThis.localStorage = storage;
  globalThis.window = { localStorage: storage };
}

test("changing the name is what getPlayerName and lane runner read", () => {
  use(memory());
  setPlayerName("  alphabetically long name  ");
  assert.equal(getPlayerName(), "alphabetically long name");
  assert.equal(racingPlayerName(), "alphabetically l");
  assert.equal(globalThis.localStorage.getItem("laneRunnerName"), "alphabetically l");

  setPlayerName("");
  assert.equal(getPlayerName(), "a guy");
});

test("a downloaded file restores lingo, dum, pi, and a tier list on a fresh profile", () => {
  const from = memory();
  const to = memory();
  use(from);

  saveLanguage(
    {
      name: "demo",
      words: { hello: "hullo" },
      phrases: [{ id: "p1", from: "hello", to: "hullo" }],
      missing: "keep",
    },
    from,
  );
  saveProgress(
    { xp: 40, streak: 2, lastDay: "2026-12-01", crowns: { "hello:0": true } },
    from,
  );
  savePiProgress({
    mastered: 6,
    streak: 2,
    lastWin: "2026-11-30",
    dateKey: "2026-12-01",
    status: "done",
    step: 0,
    misses: 0,
    gained: 3,
    log: [],
  });
  writeTierStorage({
    title: "mine",
    tiers: [{ id: "s", label: "S", color: "#ff6b6b", ids: ["Ireland"] }],
  });
  setPlayerName("lemur");
  from.setItem("eireRunBest:kerf", "1500");
  from.setItem(
    "eireHexle",
    JSON.stringify({
      dateKey: "2026-12-16",
      done: true,
      won: true,
      guesses: ["0000", "1a2f"],
      streak: 3,
      lastWin: "2026-12-16",
    }),
  );
  from.setItem("jworld-session-v1", JSON.stringify({ token: "secret" }));
  from.setItem("not-a-save", "nope");

  const file = JSON.stringify(collectPlayerSave(from));
  assert.equal(file.includes("secret"), false);
  assert.equal(file.includes("not-a-save"), false);
  assert.equal(file.includes("hullo"), true);

  use(to);
  to.setItem("eire-onion-scores", "[]");
  const result = importPlayerSave(file, to);
  assert.equal(result.ok, true);
  assert.deepEqual(presentPieces(to), ["lingo", "dum", "pi", "tiers", "onion", "hexle", "runs"]);
  assert.equal(loadLanguage(to).words.hello, "hullo");
  assert.equal(loadLanguage(to).phrases[0].to, "hullo");
  const dum = loadProgress(to);
  assert.equal(dum.xp, 40);
  assert.equal(dum.streak, 2);
  assert.equal(dum.crowns["hello:0"], true);
  assert.equal(loadPiProgress("2026-12-01").mastered, 6);
  const tier = readTierStorage();
  assert.equal(tier.title, "mine");
  assert.deepEqual(tier.tiers[0].ids, ["Ireland"]);
  assert.equal(getPlayerName(), "lemur");
  assert.equal(to.getItem("eireRunBest:kerf"), "1500");
  assert.equal(JSON.parse(to.getItem("eireHexle")).streak, 3);
  assert.equal(to.getItem("eire-onion-scores"), "[]");
  assert.equal(to.getItem("jworld-session-v1"), null);
  assert.equal(to.getItem("not-a-save"), null);
});

test("an old lane runner name becomes the shared name", () => {
  const storage = memory();
  use(storage);
  const file = JSON.stringify({
    kind: "eire-player",
    version: 1,
    keys: { laneRunnerName: "old racer name please" },
  });
  const result = importPlayerSave(file, storage);
  assert.equal(result.ok, true);
  assert.equal(getPlayerName(), "old racer name p");
  assert.equal(storage.getItem("eirePlayerName"), "old racer name p");
});

test("a nested lingo object in the file is stored as json", () => {
  const storage = memory();
  const result = importPlayerSave(
    {
      kind: "eire-player",
      version: 1,
      keys: { eireLingo: { version: 1, name: "demo", words: { yes: "ja" }, phrases: [] } },
    },
    storage,
  );
  assert.equal(result.ok, true);
  assert.equal(loadLanguage(storage).words.yes, "ja");
});

test("a file that is not a save is refused", () => {
  const storage = memory();
  storage.setItem("eireLingo", "{\"name\":\"keep\"}");
  assert.equal(importPlayerSave("{", storage).error, "bad");
  assert.equal(importPlayerSave("{\"kind\":\"other\",\"version\":1,\"keys\":{}}", storage).error, "bad");
  assert.equal(importPlayerSave('{"kind":"eire-player","version":2,"keys":{}}', storage).error, "bad");
  assert.equal(
    importPlayerSave('{"kind":"eire-player","version":1,"keys":{"not-a-save":"x"}}', storage).ok,
    true,
  );
  assert.equal(storage.getItem("eireLingo"), "{\"name\":\"keep\"}");
  assert.equal(storage.getItem("not-a-save"), null);
});

test("an oversized value is refused before anything is written", () => {
  const storage = memory();
  storage.setItem("eireDum", "stay");
  const result = importPlayerSave(
    JSON.stringify({
      kind: "eire-player",
      version: 1,
      keys: { eireLingo: "x".repeat(400_001), eireDum: "{\"xp\":1}" },
    }),
    storage,
  );
  assert.equal(result.ok, false);
  assert.equal(result.error, "big");
  assert.equal(storage.getItem("eireDum"), "stay");
  assert.equal(storage.getItem("eireLingo"), null);
});

test("eirchess lesson progress travels in the save file", () => {
  const from = memory();
  const to = memory();
  use(from);
  from.setItem("eireEirchessLearn", JSON.stringify(["pawn", "rook"]));

  assert.ok(presentPieces(from).includes("eirchess"));
  const file = JSON.stringify(collectPlayerSave(from));
  assert.equal(file.includes("eireEirchessLearn"), true);

  use(to);
  const result = importPlayerSave(file, to);
  assert.equal(result.ok, true);
  assert.ok(result.pieces.includes("eirchess"));
  assert.deepEqual(JSON.parse(to.getItem("eireEirchessLearn")), ["pawn", "rook"]);
});

test("the eirchess game library travels in the save file too", () => {
  const from = memory();
  const to = memory();
  use(from);
  const library = JSON.stringify({
    version: 1,
    games: [
      {
        id: "g-1",
        at: 1767267000000,
        mode: "hotseat",
        tc: "none",
        names: { w: "white", b: "black" },
        result: { type: "mate", winner: "w", loser: "b" },
        moves: [{ from: "e3", to: "e5" }],
      },
    ],
  });
  from.setItem("eireEirchessGames", library);

  assert.ok(presentPieces(from).includes("eirchess"));
  const file = JSON.stringify(collectPlayerSave(from));
  assert.equal(file.includes("eireEirchessGames"), true);

  use(to);
  const result = importPlayerSave(file, to);
  assert.equal(result.ok, true);
  assert.ok(result.pieces.includes("eirchess"));
  assert.deepEqual(JSON.parse(to.getItem("eireEirchessGames")), JSON.parse(library));
});
