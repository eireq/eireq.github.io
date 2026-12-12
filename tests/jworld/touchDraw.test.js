import test from "node:test";
import assert from "node:assert/strict";
import {
  CLAIM_RADIUS_PX,
  CLAIM_TARGET_PX,
  resolveTouchDrawEnd,
  vertexSize,
} from "../../src/jworld/touchDraw.js";

test("claim target is bigger than leaflet-draw's 10px touch close", () => {
  assert.ok(CLAIM_RADIUS_PX > 10);
  assert.ok(CLAIM_TARGET_PX >= CLAIM_RADIUS_PX);

  const nearMiss = resolveTouchDrawEnd({
    gesture: "draw",
    markerCount: 3,
    finishDistancePx: 20,
    dragDistancePx: 0,
  });
  assert.equal(nearMiss, "close");

  const leafletWouldMiss = resolveTouchDrawEnd({
    gesture: "draw",
    markerCount: 3,
    finishDistancePx: 12,
    dragDistancePx: 0,
  });
  assert.equal(leafletWouldMiss, "close");
});

test("a tap outside the claim ring still drops a corner", () => {
  assert.equal(
    resolveTouchDrawEnd({
      gesture: "draw",
      markerCount: 3,
      finishDistancePx: 80,
      dragDistancePx: 0,
    }),
    "vertex",
  );
});

test("pan mode never claims or drops a point", () => {
  assert.equal(
    resolveTouchDrawEnd({
      gesture: "pan",
      markerCount: 4,
      finishDistancePx: 0,
      dragDistancePx: 0,
    }),
    "ignore",
  );
  assert.equal(
    resolveTouchDrawEnd({
      gesture: "pan",
      markerCount: 1,
      finishDistancePx: 400,
      dragDistancePx: 4,
    }),
    "ignore",
  );
});

test("a sliding finger in draw mode does not drop a point", () => {
  assert.equal(
    resolveTouchDrawEnd({
      gesture: "draw",
      markerCount: 2,
      finishDistancePx: 120,
      dragDistancePx: 40,
      pixelRatio: 1,
    }),
    "ignore",
  );
});

test("touch vertices are larger than the mouse ones", () => {
  assert.ok(vertexSize(true, true) > vertexSize(true, false));
  assert.ok(vertexSize(false, true) > vertexSize(false, false));
  assert.equal(vertexSize(true, true), CLAIM_TARGET_PX);
});
