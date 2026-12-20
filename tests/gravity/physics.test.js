import test from "node:test";
import assert from "node:assert/strict";
import {
  SHAPES,
  addBody,
  bodyAt,
  createBody,
  createWorld,
  outline,
  removeBody,
  setGravity,
  setHeld,
  shapeVerts,
  stepWorld,
} from "../../src/gravity/physics.js";

const DT = 1 / 60;

// an impulse solver lets a resting body sink a pixel or two into the floor
const REST = 3;

function run(world, seconds) {
  const frames = Math.round(seconds / DT);
  for (let i = 0; i < frames; i += 1) stepWorld(world, DT);
}

function drop(world, kind, x = 200, y = 80, radius = 26) {
  return addBody(world, createBody({ kind, radius, x, y }));
}

test("every shape is centred on its own centroid", () => {
  for (const kind of SHAPES) {
    const body = createBody({ kind, radius: 30 });
    assert.ok(body.area > 0, kind);
    assert.ok(body.mass > 0, kind);
    assert.ok(body.inertia > 0, kind);

    let sx = 0;
    let sy = 0;
    for (const v of body.verts) {
      sx += v.x;
      sy += v.y;
    }
    assert.ok(Math.abs(sx / body.verts.length) < 1e-6, kind);
    assert.ok(Math.abs(sy / body.verts.length) < 1e-6, kind);
  }
});

test("a polygon's vertices wind outwards, so normals point out", () => {
  for (const kind of SHAPES) {
    const body = createBody({ kind, radius: 30 });
    for (let i = 0; i < body.verts.length; i += 1) {
      const v = body.verts[i];
      const n = body.normals[i];
      assert.ok(v.x * n.x + v.y * n.y > 0, `${kind} normal ${i}`);
    }
  }
});

test("a circle's inertia is close to the disc formula", () => {
  const radius = 40;
  const body = createBody({ kind: "circle", radius });
  const disc = (body.mass * radius * radius) / 2;
  assert.ok(body.inertia > disc * 0.9 && body.inertia < disc * 1.1);
});

test("gravity pulls a body down and the floor stops it", () => {
  const world = createWorld({ width: 400, height: 300 });
  const box = drop(world, "box", 200, 60, 25);

  stepWorld(world, DT);
  assert.ok(box.vy > 0, "gravity should give it downward speed");

  run(world, 4);
  assert.ok(box.position.y < 300, "it should not fall through the floor");
  assert.ok(box.maxY <= 300 + REST, `bottom edge ${box.maxY} should rest on the floor`);
  assert.ok(box.maxY > 296, "it should actually reach the floor");
  assert.ok(Math.abs(box.vy) < 20, "it should come to rest");
});

test("turning gravity sideways moves the pile to the new floor", () => {
  const world = createWorld({ width: 400, height: 300 });
  const box = drop(world, "box", 200, 150, 25);
  run(world, 2);

  setGravity(world, 900, 0);
  run(world, 4);
  assert.ok(box.maxX <= 400 + REST, `right edge ${box.maxX} should rest on the wall`);
  assert.ok(box.maxX > 396, "it should reach the wall");
});

test("no shape tunnels through a wall at normal speed", () => {
  for (const kind of SHAPES) {
    const world = createWorld({ width: 400, height: 300 });
    const body = drop(world, kind, 200, 20, 30);
    run(world, 5);
    assert.ok(
      body.minX > -REST &&
        body.maxX < 400 + REST &&
        body.minY > -REST &&
        body.maxY < 300 + REST,
      `${kind} escaped: ${body.minX} ${body.maxX} ${body.minY} ${body.maxY}`,
    );
  }
});

test("a stack of boxes stays inside the world", () => {
  const world = createWorld({ width: 300, height: 400 });
  const bodies = [];
  for (let i = 0; i < 12; i += 1) {
    bodies.push(drop(world, i % 2 ? "box" : "hexagon", 150, 40 + i * 26, 22));
  }
  run(world, 6);
  for (const body of bodies) {
    assert.ok(body.maxY < 400 + REST, `body ${body.id} fell through`);
    assert.ok(Number.isFinite(body.position.x) && Number.isFinite(body.position.y));
  }
});

test("a held body ignores gravity and follows the pointer", () => {
  const world = createWorld({ width: 400, height: 300 });
  const box = drop(world, "box", 200, 60, 25);
  setHeld(box, true);

  box.position.x = 320;
  box.position.y = 90;
  run(world, 1);
  assert.ok(Math.abs(box.position.y - 90) < 1, "a held body should not fall");

  setHeld(box, false);
  run(world, 4);
  assert.ok(box.maxY > 290, "released, it should land");
});

test("bodyAt finds the shape under the pointer, topmost first", () => {
  const world = createWorld({ width: 400, height: 300 });
  const low = drop(world, "box", 200, 200, 30);
  const high = drop(world, "circle", 200, 200, 30);

  assert.equal(bodyAt(world, 200, 200), high);
  assert.equal(bodyAt(world, 40, 40), null);
  assert.equal(bodyAt(world, 200, 190), high);

  removeBody(world, high);
  assert.equal(bodyAt(world, 200, 200), low);
});

test("a dropped triangle comes to rest on a corner or a face, not inside out", () => {
  const world = createWorld({ width: 400, height: 300 });
  const body = drop(world, "triangle", 200, 50, 34);
  run(world, 5);

  const verts = outline(body);
  assert.equal(verts.length, 3);
  for (const v of verts) {
    assert.ok(v.y < 300 + REST, "a vertex sank through the floor");
  }
});

test("shapeVerts gives the requested number of sides", () => {
  assert.equal(shapeVerts("box", 10).length, 4);
  assert.equal(shapeVerts("triangle", 10).length, 3);
  assert.equal(shapeVerts("pentagon", 10).length, 5);
  assert.equal(shapeVerts("hexagon", 10).length, 6);
  assert.equal(shapeVerts("circle", 10).length, 16);
});
