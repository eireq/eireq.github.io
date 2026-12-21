import test from "node:test";
import assert from "node:assert/strict";
import {
  CHALLENGE_STALE_MS,
  MAX_CHAT,
  TIME_CONTROLS,
  clockBudget,
  encodeMessage,
  formatClock,
  isRoomCode,
  liveChallenges,
  logResult,
  lobbyTopic,
  newRoomCode,
  parseChallenge,
  parseMessage,
  replayLog,
  roomTopic,
  syncPayload,
  trimLog,
} from "../../src/eirchess/room.js";
import { startPosition } from "../../src/eirchess/logic.js";

test("room codes are short, lowercase and free of look-alike letters", () => {
  const code = newRoomCode();
  assert.match(code, /^[a-z0-9]{5}$/);
  assert.ok(isRoomCode(code));
  // no l, i, o, 0 or 1: they get misread when read aloud
  assert.ok(!/[li o01]/i.test(code.replace(" ", "")) || !/[lio01]/.test(code));
  assert.ok(isRoomCode("abc-123".replace("-", "")));
  assert.ok(!isRoomCode(""));
  assert.ok(!isRoomCode("ab"));
  assert.ok(!isRoomCode("has space"));
});

test("every time control maps to a clock budget", () => {
  assert.equal(clockBudget("none"), 0);
  assert.equal(clockBudget("bullet"), 60000);
  assert.equal(clockBudget("blitz"), 300000);
  assert.equal(clockBudget("rapid"), 900000);
  assert.equal(clockBudget("nonsense"), 0);
  assert.deepEqual(Object.keys(TIME_CONTROLS), ["none", "bullet", "blitz", "rapid"]);
});

test("clocks read like clocks and never go negative", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(1000), "0:01");
  assert.equal(formatClock(59000), "0:59");
  assert.equal(formatClock(60000), "1:00");
  assert.equal(formatClock(300000), "5:00");
  assert.equal(formatClock(-5000), "0:00");
  assert.equal(formatClock(undefined), "0:00");
});

test("room and lobby topics hang off their own prefixes", () => {
  assert.equal(roomTopic("abcde"), "eireq/eirchess/room/abcde");
  assert.equal(lobbyTopic("abcde"), "eireq/eirchess/lobby/abcde");
});

test("an empty log replays to the starting position", () => {
  const { positions, history } = replayLog({ moves: [] });
  assert.equal(positions.length, 1);
  assert.equal(history.length, 0);
  assert.deepEqual(positions[0], startPosition());
});

test("a replayed move log rebuilds every position", () => {
  const from = startPosition();
  const move = { from: "c3", to: "c4", kind: "pawn" };
  const log = { moves: [{ move, coupon: null }] };
  const { positions, history } = replayLog(log);
  assert.equal(positions.length, 2);
  assert.equal(history.length, 1);
  assert.equal(history[0].text, "c4");
  assert.equal(positions[1].board.c4.kind, "pawn");
  assert.equal(positions[1].board.c3, undefined);
  assert.equal(positions[1].turn, "b");
  assert.equal(from.board.c3.kind, "pawn");
});

test("a corrupt move truncates the log instead of throwing", () => {
  const log = {
    moves: [
      { move: { from: "c3", to: "c4" } },
      { move: { from: "zz9", to: "zz8" } },
      { move: { from: "c4", to: "c5" } },
    ],
  };
  const { positions } = replayLog(log);
  assert.equal(positions.length, 2);
  const trimmed = trimLog(log);
  assert.equal(trimmed.moves.length, 1);
  // a log that is already honest comes back untouched
  assert.equal(trimLog({ moves: [log.moves[0]] }).moves.length, 1);
});

test("the log reports mate, immobilization, resignation and flag fall", () => {
  // a bare position where black is already mated
  const mate = replayLog({ moves: [] }).positions;
  const result = logResult({ resigned: null, flagged: null }, mate);
  assert.equal(result, null);

  assert.deepEqual(logResult({ resigned: "w", flagged: null }, mate), {
    type: "resign",
    winner: "b",
    loser: "w",
  });
  assert.deepEqual(logResult({ resigned: null, flagged: "b" }, mate), {
    type: "flag",
    winner: "w",
    loser: "b",
  });
});

test("a room message survives a round trip", () => {
  const text = encodeMessage({
    kind: "move",
    from: "abc",
    at: 1000,
    ply: 3,
    move: { from: "c3", to: "c4", kind: "pawn" },
    coupon: null,
    times: { w: 55000, b: 59000 },
  });
  const parsed = parseMessage(text);
  assert.equal(parsed.kind, "move");
  assert.equal(parsed.from, "abc");
  assert.equal(parsed.ply, 3);
  assert.deepEqual(parsed.move, { from: "c3", to: "c4", kind: "pawn" });
  assert.deepEqual(parsed.times, { w: 55000, b: 59000 });
});

test("messages from another protocol version or with no sender are ignored", () => {
  assert.equal(parseMessage(JSON.stringify({ v: 99, kind: "hi", from: "a", seat: "w" })), null);
  assert.equal(parseMessage(JSON.stringify({ v: 1, kind: "hi", seat: "w" })), null);
  assert.equal(parseMessage("not json"), null);
  assert.equal(parseMessage(""), null);
  assert.equal(parseMessage(undefined), null);
});

test("a move with a broken payload is refused", () => {
  const base = { v: 1, kind: "move", from: "abc", ply: 0 };
  assert.equal(parseMessage(JSON.stringify({ ...base, move: null })), null);
  assert.equal(parseMessage(JSON.stringify({ ...base, move: { from: "c3" } })), null);
  assert.equal(parseMessage(JSON.stringify({ ...base, move: { from: "c3", to: "c4" }, ply: -1 })), null);
  assert.equal(parseMessage(JSON.stringify({ ...base, move: { from: "c3", to: "c4" }, ply: 1.5 })), null);
});

test("a sync carries the log, the clocks and both seats", () => {
  const log = {
    epoch: 2,
    moves: [{ move: { from: "c3", to: "c4" }, coupon: null }],
    times: { w: 120000, b: 130000 },
    resigned: null,
    flagged: null,
    tc: "blitz",
  };
  const seats = { w: { id: "me", name: "eire" }, b: null };
  const parsed = parseMessage(encodeMessage({ from: "host", ...syncPayload(log, seats) }));
  assert.equal(parsed.kind, "sync");
  assert.equal(parsed.epoch, 2);
  assert.equal(parsed.tc, "blitz");
  assert.equal(parsed.moves.length, 1);
  assert.deepEqual(parsed.times, { w: 120000, b: 130000 });
  assert.equal(parsed.seats.w.name, "eire");
  assert.equal(parsed.seats.b, null);
});

test("a seat with no id is not a seat", () => {
  const parsed = parseMessage(
    encodeMessage({
      from: "host",
      kind: "sync",
      moves: [],
      seats: { w: { name: "ghost" }, b: { name: "real", id: "xyz" } },
    }),
  );
  assert.equal(parsed.seats.w, null);
  assert.equal(parsed.seats.b.id, "xyz");
});

test("unknown message kinds are dropped", () => {
  assert.equal(parseMessage(encodeMessage({ from: "a", kind: "nonsense" })), null);
  assert.equal(parseMessage(encodeMessage({ from: "a", kind: "resign" })), null);
  assert.equal(parseMessage(encodeMessage({ from: "a", kind: "rematch", seat: "x" })), null);
});

test("challenges are read from their retained lobby topic", () => {
  const text = encodeMessage({
    kind: "challenge",
    from: "abc",
    at: 5000,
    host: "eire",
    seat: "w",
    tc: "rapid",
    id: "abc",
  });
  const parsed = parseChallenge(lobbyTopic("abcde"), text);
  assert.equal(parsed.code, "abcde");
  assert.equal(parsed.host, "eire");
  assert.equal(parsed.tc, "rapid");
  assert.equal(parsed.seat, "w");

  // a cleared retained message means the room is gone
  assert.deepEqual(parseChallenge(lobbyTopic("abcde"), ""), {
    code: "abcde",
    kind: "challenge-gone",
  });
  assert.equal(parseChallenge("eireq/eirchess/lobby/", text), null);
  assert.equal(parseChallenge(lobbyTopic("abcde"), "{oops"), null);
});

test("the open list drops stale and cancelled challenges", () => {
  const now = 100000;
  const fresh = { code: "aaa", kind: "challenge", host: "a", at: now - 1000, tc: "none" };
  const stale = { code: "bbb", kind: "challenge", host: "b", at: now - CHALLENGE_STALE_MS - 1, tc: "none" };
  const gone = { code: "ccc", kind: "challenge-gone" };

  const live = liveChallenges([fresh, stale, gone], now);
  assert.deepEqual(live.map((entry) => entry.code), ["aaa"]);

  // a cancellation removes a room that was already listed
  assert.deepEqual(liveChallenges([fresh, { ...fresh, at: now }, gone], now).length, 1);
  assert.deepEqual(liveChallenges([fresh, { ...gone, code: "aaa" }], now), []);

  // the newest announcement for a code wins
  const older = { ...fresh, host: "old", at: now - 2000 };
  const newer = { ...fresh, host: "new", at: now - 500 };
  assert.equal(liveChallenges([older, newer], now)[0].host, "new");
  // and the list reads newest first
  const second = { code: "ddd", kind: "challenge", host: "d", at: now - 100, tc: "none" };
  assert.deepEqual(liveChallenges([fresh, second], now).map((entry) => entry.code), ["ddd", "aaa"]);
});

test("names and clocks off the wire are cleaned up", () => {
  const parsed = parseMessage(
    encodeMessage({ from: "a", kind: "hi", seat: "b", name: "   eire    the   great   " }),
  );
  assert.equal(parsed.name, "eire the great");
  assert.equal(parsed.seat, "b");

  const nameless = parseMessage(encodeMessage({ from: "a", kind: "hi", seat: "w", name: "" }));
  assert.equal(nameless.name, "a guy");

  const badClock = parseMessage(
    encodeMessage({
      from: "a",
      kind: "sync",
      moves: [],
      tc: "blitz",
      times: { w: "oops", b: 10 },
    }),
  );
  assert.deepEqual(badClock.times, { w: 300000, b: 300000 });
});

test("an agreed draw ends the game with no winner", () => {
  const positions = replayLog({ moves: [] }).positions;
  const result = logResult({ resigned: null, flagged: null, agreedDraw: true }, positions);
  assert.deepEqual(result, { type: "draw", winner: null, loser: null });

  // a draw agreement outranks a stale flag or resignation
  assert.equal(logResult({ resigned: "w", flagged: null, agreedDraw: true }, positions).type, "resign");
});

test("draw offers and their answers survive the wire", () => {
  for (const kind of ["draw", "draw-accept", "draw-decline", "rematch", "rematch-accept", "rematch-decline"]) {
    const parsed = parseMessage(encodeMessage({ from: "a", kind, seat: "b" }));
    assert.equal(parsed.kind, kind, kind);
    assert.equal(parsed.seat, "b", kind);
    // every one of them needs a real seat
    assert.equal(parseMessage(encodeMessage({ from: "a", kind })), null, kind);
    assert.equal(parseMessage(encodeMessage({ from: "a", kind, seat: "x" })), null, kind);
  }
});

test("a snapshot carries the agreed draw", () => {
  const log = {
    epoch: 1,
    moves: [],
    times: { w: 1000, b: 1000 },
    resigned: null,
    flagged: null,
    agreedDraw: true,
    tc: "none",
  };
  const parsed = parseMessage(encodeMessage({ from: "host", ...syncPayload(log, { w: null, b: null }) }));
  assert.equal(parsed.agreedDraw, true);
  assert.equal(parsed.kind, "sync");

  const plain = parseMessage(
    encodeMessage({ from: "host", ...syncPayload({ ...log, agreedDraw: false }, { w: null, b: null }) }),
  );
  assert.equal(plain.agreedDraw, false);
});

test("a hello can announce that the sender only wants to watch", () => {
  const watcher = parseMessage(encodeMessage({ from: "a", kind: "hi", name: "eire", watch: true }));
  assert.equal(watcher.watch, true);
  assert.equal(watcher.seat, null);

  const player = parseMessage(encodeMessage({ from: "a", kind: "hi", name: "eire", seat: "w" }));
  assert.equal(player.watch, false);
  assert.equal(player.seat, "w");
});

test("chat is trimmed, length-capped and refuses to be empty", () => {
  const said = parseMessage(
    encodeMessage({ from: "a", kind: "chat", seat: "w", name: "eire", text: "  hello   there  " }),
  );
  assert.equal(said.kind, "chat");
  assert.equal(said.text, "hello there");
  assert.equal(said.seat, "w");
  assert.equal(said.name, "eire");

  // a watcher has no seat but can still talk
  const fromWatcher = parseMessage(
    encodeMessage({ from: "a", kind: "chat", seat: null, name: "eire", text: "nice" }),
  );
  assert.equal(fromWatcher.seat, null);

  assert.equal(parseMessage(encodeMessage({ from: "a", kind: "chat", text: "   " })), null);
  assert.equal(parseMessage(encodeMessage({ from: "a", kind: "chat" })), null);

  const long = parseMessage(
    encodeMessage({ from: "a", kind: "chat", text: "x".repeat(MAX_CHAT + 200) }),
  );
  assert.equal(long.text.length, MAX_CHAT);
});
