// The online room's clock. The composable needs a live MQTT socket, so what is
// pinned here is the arithmetic it applies, read from the same room.js it uses:
// every move earns its increment (the first one included), and the side to move
// is charged the transit rather than the mover.
import test from "node:test";
import assert from "node:assert/strict";
import {
  addIncrement,
  afterMoveTimes,
  freshTimes,
  incrementMs,
  parseTc,
} from "../../src/eirchess/room.js";

test("an incremented room pays the increment on every move, including the first", () => {
  const control = parseTc("1|5");
  let times = freshTimes(control.id);
  assert.deepEqual(times, { w: 60000, b: 60000 });

  // white's first move: no time has run, but the move still earns the increment
  times = addIncrement(times, "w", incrementMs(control.id));
  assert.deepEqual(times, { w: 65000, b: 60000 });

  // black receives it and is charged the transit, not white
  times = afterMoveTimes(times, "b", 250);
  assert.deepEqual(times, { w: 65000, b: 59750 });

  // black replies and earns theirs too
  times = addIncrement(times, "b", incrementMs(control.id));
  assert.deepEqual(times, { w: 65000, b: 64750 });
});

test("a room with no increment only ever charges time", () => {
  const control = parseTc("3|0");
  let times = freshTimes(control.id);
  times = afterMoveTimes(times, "b", 0);
  // white thought for four seconds before the report
  times = { ...times, w: 176000 };
  times = addIncrement(times, "w", incrementMs(control.id));
  assert.deepEqual(times, { w: 176000, b: 180000 });
});

test("a room with no clock never gains time from a move", () => {
  const control = parseTc("none");
  const times = freshTimes(control.id);
  assert.deepEqual(times, { w: 0, b: 0 });
  assert.equal(incrementMs(control.id), 0);
  assert.deepEqual(addIncrement(times, "w", 0), { w: 0, b: 0 });
});
