import test from "node:test";
import assert from "node:assert/strict";

// room.js reads and writes localStorage, so give it one before importing
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
};

const {
  MAX_MOVES,
  isNewer,
  isRoomCode,
  makeCode,
  packState,
  parseNote,
  readRoom,
  roomTopic,
  seatFromQuery,
  unpackState,
  writeRoom,
} = await import("../../src/otrio/room.js");
const { createMatch, place } = await import("../../src/otrio/logic.js");

function played(...moves) {
  let game = createMatch({ players: 2, start: "tan" });
  for (const move of moves) game = place(game, ...move);
  return game;
}

test("a room code is five letters and digits with no look-alikes", () => {
  const code = makeCode();
  assert.match(code, /^[a-z0-9]{5}$/);
  assert.ok(isRoomCode(code));
  assert.ok(!/[0o1li]/.test(code));
  assert.ok(!isRoomCode("abcd"));
  assert.ok(!isRoomCode("abcde!"));
  assert.ok(!isRoomCode(null));
  assert.equal(roomTopic("abcde"), "eireq/otrio/abcde");
});

test("a seat in the link is a whole number from 0 to 3", () => {
  assert.equal(seatFromQuery("0"), 0);
  assert.equal(seatFromQuery("3"), 3);
  assert.equal(seatFromQuery("4"), null);
  assert.equal(seatFromQuery("-1"), null);
  assert.equal(seatFromQuery("1.5"), null);
  assert.equal(seatFromQuery("watch"), null);
  assert.equal(seatFromQuery(""), null);
  assert.equal(seatFromQuery(undefined), null);
});

test("a game packs to its setup and moves and comes back whole", () => {
  const game = played([0, 0, 2], [2, 2, 0], [0, 1, 2]);
  const packed = packState(game);
  assert.equal(packed.players, 2);
  assert.equal(packed.start, "tan");
  assert.deepEqual(packed.moves, [
    [0, 0, 2],
    [2, 2, 0],
    [0, 1, 2],
  ]);
  const back = unpackState(packed);
  assert.deepEqual(back.game.board, game.board);
  assert.deepEqual(back.game.stock, game.stock);
  assert.equal(back.game.turn, game.turn);
  assert.equal(back.game.history.length, 3);
});

test("an illegal move anywhere in the list refuses the whole game", () => {
  // the first move is fine, the second puts a ring where one already sits
  assert.equal(unpackState({ moves: [[0, 0, 2], [0, 0, 2]] }), null);
  assert.equal(unpackState({ moves: [[0, 0, 9]] }), null);
  assert.equal(unpackState({ moves: [[0, 0]] }), null);
  assert.equal(unpackState({ moves: [[0, 0, "2"]] }), null);
  assert.equal(unpackState(null), null);
  assert.equal(unpackState("nope"), null);
});

test("a move list longer than the board is refused", () => {
  assert.equal(MAX_MOVES, 27);
  const moves = Array.from({ length: MAX_MOVES + 1 }, () => [0, 0, 0]);
  assert.equal(unpackState({ moves }), null);
});

test("the setup survives the round trip, including three players", () => {
  let game = createMatch({ players: 3, sittingOut: "blue", start: "white" });
  game = place(game, 1, 1, 2);
  const back = unpackState(packState(game));
  assert.equal(back.players, 3);
  assert.equal(back.sittingOut, "blue");
  assert.equal(back.start, "white");
  assert.equal(back.game.stock.blue[0], 0);
});

test("a nonsense setup falls back to a plain two-player game", () => {
  const back = unpackState({ players: 9, sittingOut: "purple", start: "green", moves: [] });
  assert.equal(back.players, 2);
  assert.equal(back.sittingOut, "tan");
  assert.equal(back.start, "tan");
  assert.equal(back.game.history.length, 0);
});

test("a note is a hello or a snapshot, and anything else is dropped", () => {
  const game = played([0, 0, 0]);
  const hello = parseNote({ kind: "hi", id: "abc", seat: 1, at: 5, version: 3 });
  assert.equal(hello.kind, "hi");
  assert.equal(hello.seat, 1);
  assert.equal(hello.version, 3);
  assert.equal(hello.state, null);

  const go = parseNote({
    kind: "go",
    id: "abc",
    seat: 0,
    at: 5,
    epoch: 2,
    version: 4,
    state: packState(game),
  });
  assert.equal(go.kind, "go");
  assert.equal(go.epoch, 2);
  assert.equal(go.version, 4);
  assert.equal(go.state.game.history.length, 1);

  assert.equal(parseNote(null), null);
  assert.equal(parseNote({ kind: "hi" }), null);
  assert.equal(parseNote({ kind: "say", id: "abc" }), null);
  assert.equal(parseNote({ kind: "go", id: "abc", state: { moves: [[0, 0, 0], [0, 0, 0]] } }), null);
});

test("a snapshot is newer only when its epoch or version says so", () => {
  assert.ok(isNewer({ epoch: 2, version: 0 }, 1, 9));
  assert.ok(!isNewer({ epoch: 1, version: 9 }, 2, 0));
  assert.ok(isNewer({ epoch: 1, version: 4 }, 1, 3));
  assert.ok(!isNewer({ epoch: 1, version: 3 }, 1, 3));
  assert.ok(!isNewer({ epoch: 1, version: 2 }, 1, 3));
});

test("a room is remembered so a reload shows the board before the broker answers", () => {
  store.clear();
  const game = played([1, 1, 2], [0, 0, 0]);
  writeRoom("abcde", game, 7, 3);
  const saved = readRoom("abcde");
  assert.equal(saved.version, 7);
  assert.equal(saved.epoch, 3);
  assert.equal(saved.game.history.length, 2);
  assert.deepEqual(saved.game.board, game.board);
  assert.equal(readRoom("zzzzz"), null);
});

test("a corrupted or impossible stored room reads as nothing at all", () => {
  store.clear();
  store.set("otrio-room:badly", "{not json");
  assert.equal(readRoom("badly"), null);
  store.set("otrio-room:clash", JSON.stringify({ moves: [[0, 0, 0], [0, 0, 0]], version: 2 }));
  assert.equal(readRoom("clash"), null);
});
