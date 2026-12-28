// The local game library. These tests hold the three promises the feature
// makes: a finished game is stored with everything needed to describe it, a
// replay never writes back, and a corrupt or hostile record cannot break the
// board or the storage.
import test from "node:test";
import assert from "node:assert/strict";
import {
  HISTORY_KEY,
  MAX_GAMES,
  clearGames,
  deleteGame,
  describeGame,
  filterGames,
  gameFilename,
  gameText,
  historyStats,
  isDrawn,
  moveLogText,
  newGameId,
  normalizeRecord,
  readGames,
  replayGame,
  saveGame,
  timeControlLabel,
} from "../../src/eirchess/history.js";
import { startPosition } from "../../src/eirchess/logic.js";

function memory() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    get length() {
      return data.size;
    },
  };
}

// the opening move of every game: the white pawn on e3 goes up two squares
// (pawns start on rank 3 in the v2.1 layout)
const OPENING = { from: "e3", to: "e5" };
// a fixed local time, so the date line does not depend on the machine's zone
const AT = new Date(2026, 0, 1, 12, 30).getTime();

function record(extra = {}) {
  return {
    id: newGameId(AT),
    at: AT,
    mode: "hotseat",
    tc: "none",
    names: { w: "white", b: "black" },
    human: null,
    code: null,
    result: { type: "mate", winner: "w", loser: "b" },
    moves: [OPENING],
    ...extra,
  };
}

test("a finished game is stored and read back with everything it needs", () => {
  const storage = memory();
  const saved = saveGame(record(), storage);
  assert.equal(saved.ok, true);

  const games = readGames(storage);
  assert.equal(games.length, 1);
  assert.equal(games[0].mode, "hotseat");
  assert.deepEqual(games[0].names, { w: "white", b: "black" });
  assert.deepEqual(games[0].result, { type: "mate", winner: "w", loser: "b" });
  assert.deepEqual(games[0].moves, [OPENING]);
  assert.ok(games[0].id.startsWith("g-"));
});

test("the newest game comes first", () => {
  const storage = memory();
  saveGame(record({ id: "g-old", at: 1000 }), storage);
  saveGame(record({ id: "g-new", at: 2000 }), storage);
  assert.deepEqual(
    readGames(storage).map((game) => game.id),
    ["g-new", "g-old"],
  );
});

test("the library keeps a bounded number of games", () => {
  const storage = memory();
  for (let index = 0; index < MAX_GAMES + 5; index += 1) {
    saveGame(record({ id: `g-${index}`, at: 1000 + index }), storage);
  }
  const games = readGames(storage);
  assert.equal(games.length, MAX_GAMES);
  // the five oldest went first
  assert.equal(games.at(-1).id, `g-${5}`);
});

test("a game with the same id replaces rather than duplicates", () => {
  const storage = memory();
  saveGame(record({ id: "g-same", at: 1000 }), storage);
  saveGame(record({ id: "g-same", at: 3000 }), storage);
  const games = readGames(storage);
  assert.equal(games.length, 1);
  assert.equal(games[0].at, 3000);
});

test("reloading into a finished online room does not save the game twice", () => {
  const storage = memory();
  const online = {
    mode: "online",
    code: "abcde",
    result: { type: "mate", winner: "w", loser: "b" },
    moves: [OPENING],
  };
  saveGame(record({ id: "g-first", ...online }), storage);
  const again = saveGame(record({ id: "g-second", at: 9999, ...online }), storage);
  assert.equal(again.ok, true);
  assert.equal(again.duplicate, true);
  assert.equal(again.game.id, "g-first");
  assert.equal(readGames(storage).length, 1);
});

test("a different online game in the same room is kept", () => {
  const storage = memory();
  const base = {
    mode: "online",
    code: "abcde",
    result: { type: "mate", winner: "w", loser: "b" },
    moves: [OPENING],
  };
  saveGame(record({ id: "g-first", ...base }), storage);
  saveGame(record({ id: "g-second", ...base, moves: [OPENING, { from: "e8", to: "e6" }] }), storage);
  assert.equal(readGames(storage).length, 2);
});

test("a replay rebuilds every position from the stored log", () => {
  const { positions, history, truncated } = replayGame(record());
  assert.equal(positions.length, 2);
  assert.equal(history.length, 1);
  assert.equal(truncated, false);
  assert.equal(positions[0].board.e3.kind, "pawn");
  assert.equal(positions[1].board.e5.kind, "pawn");
  assert.equal(positions[1].board.e3, undefined);
  assert.equal(history[0].text, "e5");
});

test("a replay reads the piece and the capture off the board, not the log", () => {
  // a stored move that lies about what it is cannot change what is printed
  const lying = record({ moves: [{ from: "e3", to: "e5", kind: "queen", capture: true }] });
  const { history } = replayGame(lying);
  assert.equal(history[0].move.kind, "pawn");
  assert.equal(history[0].move.capture, false);
  assert.equal(history[0].text, "e5");
});

test("a replay never writes to the stored game", () => {
  const original = record();
  const copy = JSON.parse(JSON.stringify(original));
  const { positions } = replayGame(original);
  positions[1].board.e5 = { side: "w", kind: "queen" };
  positions.push(startPosition());
  assert.deepEqual(original, copy, "replaying must not touch the record");
});

test("a move the engine refuses ends the replay instead of throwing", () => {
  const broken = record({
    moves: [
      OPENING,
      { from: "a9", to: "a8" }, // nothing of the mover's is on a9
      { from: "e5", to: "e6" },
    ],
  });
  const { positions, history, truncated } = replayGame(broken);
  assert.equal(positions.length, 2);
  assert.equal(history.length, 1);
  assert.equal(truncated, true);
});

test("a log that moves the wrong side stops where the engine disagrees", () => {
  const twice = record({
    moves: [OPENING, { from: "e3", to: "e4" }],
  });
  const { history } = replayGame(twice);
  // the second move is white's again, but black is to move
  assert.equal(history.length, 1);
});

test("a record with no valid move is still a game", () => {
  const empty = record({ moves: [], result: { type: "resign", winner: "w", loser: "b" } });
  const { positions, history } = replayGame(empty);
  assert.equal(positions.length, 1);
  assert.equal(history.length, 0);
  const game = describeGame(empty);
  assert.equal(game.moves, 0);
  assert.equal(game.meta, "no moves were played");
  assert.equal(game.summary, "white wins — resignation");
});

test("a record is normalised, so junk fields cannot reach the board", () => {
  const dirty = normalizeRecord({
    ...record(),
    mode: "teleport",
    tc: "ultra",
    human: "x",
    code: "NOPE!",
    names: { w: "   spaced   out   name   ", b: "" },
    moves: [{ from: "zz9", to: "a1" }, OPENING],
  });
  assert.equal(dirty.mode, "hotseat");
  assert.equal(dirty.tc, "none");
  assert.equal(dirty.human, null);
  assert.equal(dirty.code, null);
  assert.equal(dirty.names.w, "spaced out name");
  assert.equal(dirty.names.b, "black");
  // the log is a sequence, so an unreadable first move ends it: keeping the
  // moves after it would replay a game that never happened
  assert.deepEqual(dirty.moves, []);
});

test("a record missing its essentials is refused", () => {
  assert.equal(normalizeRecord(null), null);
  assert.equal(normalizeRecord({}), null);
  assert.equal(normalizeRecord(record({ id: "" })), null);
  assert.equal(normalizeRecord(record({ at: 0 })), null);
  assert.equal(normalizeRecord(record({ at: "soon" })), null);
  assert.equal(normalizeRecord(record({ result: { type: "vibes" } })), null);
  assert.equal(normalizeRecord(record({ moves: "e4" })), null);
  assert.equal(saveGame({ id: "g-bad" }, memory()).ok, false);
});

test("a corrupted storage value reads as an empty library, not a crash", () => {
  const storage = memory();
  storage.setItem(HISTORY_KEY, "{not json");
  assert.deepEqual(readGames(storage), []);
  storage.setItem(HISTORY_KEY, JSON.stringify({ version: 1, games: [record(), { id: 5 }] }));
  assert.equal(readGames(storage).length, 1);
});

test("the two draws and the winner split the list", () => {
  const games = [
    record({ id: "g-win", result: { type: "mate", winner: "w", loser: "b" } }),
    record({ id: "g-agreed", result: { type: "draw", winner: null, loser: null } }),
    record({ id: "g-rep", result: { type: "repetition", winner: null, loser: null } }),
  ];
  assert.equal(isDrawn(games[1]), true);
  assert.equal(isDrawn(games[2]), true);
  assert.deepEqual(filterGames(games, { outcome: "drawn" }).map((game) => game.id), ["g-agreed", "g-rep"]);
  assert.deepEqual(filterGames(games, { outcome: "decided" }).map((game) => game.id), ["g-win"]);
  assert.equal(filterGames(games, { outcome: "all" }).length, 3);
});

test("filtering by mode narrows to one kind of game", () => {
  const games = [
    record({ id: "g-1", mode: "hotseat" }),
    record({ id: "g-2", mode: "practice", human: "b" }),
    record({ id: "g-3", mode: "online", code: "abcde", tc: "blitz" }),
  ];
  assert.deepEqual(filterGames(games, { mode: "online" }).map((game) => game.id), ["g-3"]);
  assert.deepEqual(filterGames(games, { mode: "practice" }).map((game) => game.id), ["g-2"]);
  assert.equal(filterGames(games, { mode: "all" }).length, 3);
});

test("a game is described in the same words the result card uses", () => {
  const game = describeGame(record());
  assert.equal(game.summary, "white wins — checkmate after 1 move");
  assert.equal(game.score, "1–0");
  assert.equal(game.modeLabel, "two players");
  assert.equal(game.timeControl, "no clock");
  assert.match(game.date, /^1 jan 2026/);
});

test("an automatic draw keeps its reason in the library", () => {
  const game = describeGame(
    record({ result: { type: "draw", winner: null, loser: null, draw: { type: "fifty", count: 100 } } }),
  );
  assert.equal(game.summary, "draw — fifty-move rule after 1 move");
});

test("the move log can be copied on its own", () => {
  const text = moveLogText(record());
  assert.equal(text.split("\n").length, 1);
  assert.match(text, /^1\. /);
  assert.match(text, /e5/);
});

test("the exported text names the players, the mode and every move", () => {
  const text = gameText(
    record({
      mode: "online",
      code: "abcde",
      tc: "blitz",
      names: { w: "eire", b: "rival" },
    }),
  );
  assert.match(text, /eire \(white\) vs rival \(black\)/);
  assert.match(text, /online/);
  assert.match(text, /room abcde/);
  assert.match(text, /white wins — checkmate/);
  assert.match(text, /1\. /);
  assert.equal(gameText({ id: "g-bad" }), "");
});

test("an exported file is named after the day and the game", () => {
  const name = gameFilename(record({ id: "g-abc123", at: Date.UTC(2026, 0, 1, 12) }));
  assert.match(name, /^eirchess-\d{4}-\d{2}-\d{2}-/);
  assert.match(name, /\.txt$/);
});

test("one game can be deleted without touching the rest", () => {
  const storage = memory();
  saveGame(record({ id: "g-keep", at: 2000 }), storage);
  saveGame(record({ id: "g-drop", at: 1000 }), storage);
  const after = deleteGame("g-drop", storage);
  assert.equal(after.ok, true);
  assert.deepEqual(after.games.map((game) => game.id), ["g-keep"]);
  assert.deepEqual(readGames(storage).map((game) => game.id), ["g-keep"]);
});

test("clearing removes the library key and nothing else", () => {
  const storage = memory();
  storage.setItem("eireEirchessLearn", "[\"pawn\"]");
  saveGame(record(), storage);
  assert.equal(clearGames(storage).ok, true);
  assert.deepEqual(readGames(storage), []);
  assert.equal(storage.getItem("eireEirchessLearn"), "[\"pawn\"]");
});

test("a storage that refuses to write never breaks a game", () => {
  const full = memory();
  full.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  const result = saveGame(record(), full);
  assert.equal(result.ok, false);
  assert.equal(result.error, "storage");
  // and a storage that is simply missing is the same story
  assert.equal(saveGame(record(), null).ok, false);
  assert.deepEqual(readGames(null), []);
});

test("the stats line counts games and moves", () => {
  const games = [
    record({ id: "g-a", at: 1000, moves: [OPENING, { from: "e7", to: "e5", kind: "pawn" }] }),
    record({ id: "g-b", at: 3000 }),
  ];
  const stats = historyStats(games);
  assert.equal(stats.count, 2);
  assert.equal(stats.moves, 3);
  assert.equal(stats.newest, 3000);
  assert.equal(stats.oldest, 1000);
  assert.deepEqual(historyStats([]), { count: 0, newest: null, oldest: null, moves: 0 });
});

test("a time control reads the way the room labels it", () => {
  assert.equal(timeControlLabel("none"), "no clock");
  // a spec carries both numbers, and the class is read off the base
  assert.equal(timeControlLabel("5|2"), "blitz 5|2");
  assert.equal(timeControlLabel("3|2"), "blitz 3|2");
  assert.equal(timeControlLabel("15|10"), "rapid 15|10");
  assert.equal(timeControlLabel("1|0"), "bullet 1|0");
  // a game saved before increments existed keeps the control it was played at
  assert.equal(timeControlLabel("blitz"), "blitz 5|0");
  assert.equal(timeControlLabel("nonsense"), "no clock");
});
