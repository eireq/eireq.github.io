// A small 2D rigid-body sandbox: convex polygons, gravity, and sequential
// impulses. Pure maths with no DOM, so node can run the tests directly.

const SLOP = 0.5; // pixels of overlap we tolerate instead of pushing forever
const CORRECTION = 0.55; // how much of the overlap one position pass removes
const VELOCITY_ITERATIONS = 8;
const RESTITUTION_CUTOFF = 40; // px/s. slower than this and a bounce stops
const MAX_SPEED = 8000; // px/s
const MAX_SPIN = 30; // rad/s
const DENSITY = 0.0015; // mass per square pixel

export const SHAPES = ["box", "triangle", "pentagon", "hexagon", "circle"];

const SIDES = { triangle: 3, pentagon: 5, hexagon: 6, circle: 16 };

let nextId = 1;

// Vertices in local space, centred on the centroid, in one winding order.
export function shapeVerts(kind, radius) {
  if (kind === "box") {
    return [
      { x: -radius, y: -radius },
      { x: radius, y: -radius },
      { x: radius, y: radius },
      { x: -radius, y: radius },
    ];
  }

  const sides = SIDES[kind] || 4;
  const verts = [];
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
    verts.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  }
  return verts;
}

function rectVerts(halfWidth, halfHeight) {
  return [
    { x: -halfWidth, y: -halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: -halfWidth, y: halfHeight },
  ];
}

// area, centroid, outward normals, and the inertia about the centroid
function measure(rawVerts) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < rawVerts.length; i += 1) {
    const a = rawVerts[i];
    const b = rawVerts[(i + 1) % rawVerts.length];
    const cross = a.x * b.y - b.x * a.y;
    area2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }

  const signed = area2 / 2;
  const area = Math.abs(signed);
  const scale = area2 === 0 ? 1 : 3 * area2;
  const centroid = { x: cx / scale, y: cy / scale };

  let verts = rawVerts.map((v) => ({ x: v.x - centroid.x, y: v.y - centroid.y }));
  if (signed < 0) verts = verts.slice().reverse();

  const normals = [];
  let radius = 0;
  let polar = 0;

  for (let i = 0; i < verts.length; i += 1) {
    const p = verts[i];
    const q = verts[(i + 1) % verts.length];

    const ex = q.x - p.x;
    const ey = q.y - p.y;
    const len = Math.hypot(ex, ey) || 1;
    normals.push({ x: ey / len, y: -ex / len });

    const cross = p.x * q.y - q.x * p.y;
    polar +=
      (cross / 12) *
      (p.x * p.x + q.x * q.x + p.x * q.x + p.y * p.y + q.y * q.y + p.y * q.y);

    radius = Math.max(radius, Math.hypot(p.x, p.y));
  }

  return { verts, normals, area, radius, inertia: Math.abs(polar) };
}

export function createBody(options = {}) {
  const {
    kind = "box",
    radius = 30,
    x = 0,
    y = 0,
    angle = 0,
    color = "#fff",
    density = DENSITY,
    isStatic = false,
  } = options;

  const shape = measure(options.verts || shapeVerts(kind, radius));
  const mass = isStatic ? 0 : shape.area * density;
  const inertia = isStatic ? 0 : shape.inertia * density;

  const body = {
    id: nextId++,
    kind,
    color,
    position: { x, y },
    angle,
    vx: 0,
    vy: 0,
    w: 0,
    verts: shape.verts,
    normals: shape.normals,
    area: shape.area,
    radius: shape.radius,
    mass,
    inertia,
    invMass: mass > 0 ? 1 / mass : 0,
    invInertia: inertia > 0 ? 1 / inertia : 0,
    mobile: !isStatic,
    held: false,
    wx: [],
    wy: [],
    nx: [],
    ny: [],
    minX: 0,
    minY: 0,
    maxX: 0,
    maxY: 0,
  };

  body.baseInvMass = body.invMass;
  body.baseInvInertia = body.invInertia;
  cacheWorld(body);
  return body;
}

export function setGravity(world, strength, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  world.gravity = strength;
  world.gravityAngle = angleDeg;
  world.gx = Math.cos(rad) * strength;
  world.gy = Math.sin(rad) * strength;
}

// A held body keeps its place in the world but stops answering to gravity and
// impulses, so the pointer can push it through a pile without being pushed back.
export function setHeld(body, held) {
  body.held = held;
  body.invMass = held ? 0 : body.baseInvMass;
  body.invInertia = held ? 0 : body.baseInvInertia;
}

function buildWalls(world) {
  const thickness = 400;
  const { width, height } = world;
  const specs = [
    { x: width / 2, y: height + thickness / 2, hw: width / 2 + thickness, hh: thickness / 2 },
    { x: width / 2, y: -thickness / 2, hw: width / 2 + thickness, hh: thickness / 2 },
    { x: -thickness / 2, y: height / 2, hw: thickness / 2, hh: height / 2 + thickness },
    { x: width + thickness / 2, y: height / 2, hw: thickness / 2, hh: height / 2 + thickness },
  ];

  world.walls = specs.map((spec) => {
    const wall = createBody({
      verts: rectVerts(spec.hw, spec.hh),
      x: spec.x,
      y: spec.y,
      isStatic: true,
    });
    wall.kind = "wall";
    return wall;
  });
}

export function resizeWorld(world, width, height) {
  world.width = width;
  world.height = height;
  buildWalls(world);
}

export function createWorld(options = {}) {
  const {
    width = 800,
    height = 500,
    strength = 900,
    angle = 90,
    restitution = 0.2,
    friction = 0.4,
  } = options;

  const world = {
    width,
    height,
    gx: 0,
    gy: 0,
    gravity: strength,
    gravityAngle: angle,
    restitution,
    friction,
    bodies: [],
    walls: [],
    contacts: 0,
    linearDamping: 0.999,
    angularDamping: 0.996,
  };

  setGravity(world, strength, angle);
  buildWalls(world);
  return world;
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  const index = world.bodies.indexOf(body);
  if (index >= 0) world.bodies.splice(index, 1);
}

export function cacheWorld(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  const { wx, wy, nx, ny } = body;

  wx.length = body.verts.length;
  wy.length = body.verts.length;
  nx.length = body.verts.length;
  ny.length = body.verts.length;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < body.verts.length; i += 1) {
    const v = body.verts[i];
    const x = body.position.x + v.x * c - v.y * s;
    const y = body.position.y + v.x * s + v.y * c;
    wx[i] = x;
    wy[i] = y;

    const n = body.normals[i];
    nx[i] = n.x * c - n.y * s;
    ny[i] = n.x * s + n.y * c;

    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  body.minX = minX;
  body.minY = minY;
  body.maxX = maxX;
  body.maxY = maxY;
}

export function outline(body) {
  cacheWorld(body);
  return body.wx.map((x, i) => ({ x, y: body.wy[i] }));
}

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i -= 1) {
    const body = world.bodies[i];
    const dx = x - body.position.x;
    const dy = y - body.position.y;
    if (Math.abs(dx) > body.radius || Math.abs(dy) > body.radius) continue;

    const c = Math.cos(-body.angle);
    const s = Math.sin(-body.angle);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;

    let inside = true;
    for (let j = 0; j < body.verts.length; j += 1) {
      const v = body.verts[j];
      const n = body.normals[j];
      if ((lx - v.x) * n.x + (ly - v.y) * n.y > 0) {
        inside = false;
        break;
      }
    }
    if (inside) return body;
  }
  return null;
}

function aabbOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

// How far two convex shapes overlap along an axis, or a negative number when
// they are apart. Textbook SAT: the smallest such overlap is the push-out axis.
function axisOverlap(a, b, nx, ny) {
  let amin = Infinity;
  let amax = -Infinity;
  let bmin = Infinity;
  let bmax = -Infinity;

  for (let i = 0; i < a.wx.length; i += 1) {
    const d = a.wx[i] * nx + a.wy[i] * ny;
    if (d < amin) amin = d;
    if (d > amax) amax = d;
  }

  for (let i = 0; i < b.wx.length; i += 1) {
    const d = b.wx[i] * nx + b.wy[i] * ny;
    if (d < bmin) bmin = d;
    if (d > bmax) bmax = d;
  }

  return Math.min(amax, bmax) - Math.max(amin, bmin);
}

// The axis of least overlap between a and b, oriented so it points from a
// towards b. A positive overlap on every face means they intersect.
function leastAxis(a, b) {
  let best = Infinity;
  let axisX = 0;
  let axisY = 0;

  const scan = (from) => {
    for (let i = 0; i < from.nx.length; i += 1) {
      const nx = from.nx[i];
      const ny = from.ny[i];
      const overlap = axisOverlap(a, b, nx, ny);
      if (overlap <= 0) return false;
      if (overlap < best) {
        best = overlap;
        axisX = nx;
        axisY = ny;
      }
    }
    return true;
  };

  if (!scan(a)) return null;
  if (!scan(b)) return null;

  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  if (axisX * dx + axisY * dy < 0) {
    axisX = -axisX;
    axisY = -axisY;
  }

  return { nx: axisX, ny: axisY };
}

// The face of `body` whose outward normal is closest to (dirX, dirY), plus how
// well it lines up. Used to turn a collision normal back into a real face.
function faceAlong(body, dirX, dirY) {
  let index = 0;
  let dot = -Infinity;
  for (let i = 0; i < body.nx.length; i += 1) {
    const d = body.nx[i] * dirX + body.ny[i] * dirY;
    if (d > dot) {
      dot = d;
      index = i;
    }
  }
  return { index, dot };
}
// keep the part of the segment on the negative side of the plane
function clipSegment(points, nx, ny, offset) {
  if (points.length < 2) return points;

  const [p1, p2] = points;
  const d1 = p1.x * nx + p1.y * ny - offset;
  const d2 = p2.x * nx + p2.y * ny - offset;

  const out = [];
  if (d1 <= 0) out.push(p1);
  if (d2 <= 0) out.push(p2);
  if (d1 * d2 < 0) {
    const t = d1 / (d1 - d2);
    out.push({ x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t });
  }

  return out.slice(0, 2);
}

function collide(a, b, world) {
  const axis = leastAxis(a, b);
  if (!axis) return null;

  const { nx, ny } = axis;

  // the reference face is a's if its outward normal matches the axis; the
  // incident face on the other body faces straight back at it
  const aFace = faceAlong(a, nx, ny);
  const bFace = faceAlong(b, -nx, -ny);

  let ref = a;
  let inc = b;
  let refIndex = aFace.index;

  if (bFace.dot > aFace.dot + 1e-6) {
    ref = b;
    inc = a;
    refIndex = bFace.index;
  }

  const rnx = ref.nx[refIndex];
  const rny = ref.ny[refIndex];

  let best = Infinity;
  let incIndex = 0;
  for (let i = 0; i < inc.nx.length; i += 1) {
    const d = inc.nx[i] * rnx + inc.ny[i] * rny;
    if (d < best) {
      best = d;
      incIndex = i;
    }
  }

  const incNext = (incIndex + 1) % inc.wx.length;
  let points = [
    { x: inc.wx[incIndex], y: inc.wy[incIndex] },
    { x: inc.wx[incNext], y: inc.wy[incNext] },
  ];

  const refNext = (refIndex + 1) % ref.wx.length;
  const v1x = ref.wx[refIndex];
  const v1y = ref.wy[refIndex];
  const v2x = ref.wx[refNext];
  const v2y = ref.wy[refNext];

  let tx = v2x - v1x;
  let ty = v2y - v1y;
  const tlen = Math.hypot(tx, ty) || 1;
  tx /= tlen;
  ty /= tlen;

  points = clipSegment(points, -tx, -ty, -(tx * v1x + ty * v1y));
  if (points.length === 0) return null;
  points = clipSegment(points, tx, ty, tx * v2x + ty * v2y);
  if (points.length === 0) return null;

  const e = world.restitution;
  const out = [];

  for (const point of points) {
    // depth below the reference face, along that face's own outward normal
    const sep = (point.x - v1x) * rnx + (point.y - v1y) * rny;
    if (sep > 0.01) continue;

    const rAx = point.x - a.position.x;
    const rAy = point.y - a.position.y;
    const rBx = point.x - b.position.x;
    const rBy = point.y - b.position.y;

    const vax = a.vx - a.w * rAy;
    const vay = a.vy + a.w * rAx;
    const vbx = b.vx - b.w * rBy;
    const vby = b.vy + b.w * rBx;
    const vn = (vbx - vax) * nx + (vby - vay) * ny;

    out.push({
      x: point.x,
      y: point.y,
      rAx,
      rAy,
      rBx,
      rBy,
      penetration: -sep,
      target: vn < -RESTITUTION_CUTOFF ? -e * vn : 0,
    });
  }

  if (out.length === 0) return null;
  return { a, b, nx, ny, points: out, friction: world.friction };
}

function applyImpulse(a, b, px, py, point) {
  b.vx += px * b.invMass;
  b.vy += py * b.invMass;
  b.w += (point.rBx * py - point.rBy * px) * b.invInertia;

  a.vx -= px * a.invMass;
  a.vy -= py * a.invMass;
  a.w -= (point.rAx * py - point.rAy * px) * a.invInertia;
}

function solveVelocity(contact) {
  const { a, b, nx, ny, points } = contact;
  const count = points.length;
  const tx = -ny;
  const ty = nx;

  for (const point of points) {
    const raCrossN = point.rAx * ny - point.rAy * nx;
    const rbCrossN = point.rBx * ny - point.rBy * nx;
    const invSum =
      a.invMass +
      b.invMass +
      raCrossN * raCrossN * a.invInertia +
      rbCrossN * rbCrossN * b.invInertia;
    if (invSum <= 0) continue;

    const vax = a.vx - a.w * point.rAy;
    const vay = a.vy + a.w * point.rAx;
    const vbx = b.vx - b.w * point.rBy;
    const vby = b.vy + b.w * point.rBx;
    const vn = (vbx - vax) * nx + (vby - vay) * ny;

    let jn = (point.target - vn) / invSum / count;
    if (jn < 0) jn = 0;
    if (jn > 0) applyImpulse(a, b, jn * nx, jn * ny, point);

    const raCrossT = point.rAx * ty - point.rAy * tx;
    const rbCrossT = point.rBx * ty - point.rBy * tx;
    const invSumT =
      a.invMass +
      b.invMass +
      raCrossT * raCrossT * a.invInertia +
      rbCrossT * rbCrossT * b.invInertia;
    if (invSumT <= 0) continue;

    const wax = a.vx - a.w * point.rAy;
    const way = a.vy + a.w * point.rAx;
    const wbx = b.vx - b.w * point.rBy;
    const wby = b.vy + b.w * point.rBx;
    const vt = (wbx - wax) * tx + (wby - way) * ty;

    let jt = -vt / invSumT / count;
    const limit = contact.friction * jn;
    if (jt > limit) jt = limit;
    else if (jt < -limit) jt = -limit;
    if (jt !== 0) applyImpulse(a, b, jt * tx, jt * ty, point);
  }
}

function solvePosition(contact) {
  const { a, b, nx, ny, points } = contact;
  const invSum = a.invMass + b.invMass;
  if (invSum <= 0) return;

  let penetration = 0;
  for (const point of points) penetration += point.penetration;
  penetration /= points.length;

  const push = (Math.max(penetration - SLOP, 0) * CORRECTION) / invSum;
  if (push === 0) return;

  a.position.x -= nx * push * a.invMass;
  a.position.y -= ny * push * a.invMass;
  b.position.x += nx * push * b.invMass;
  b.position.y += ny * push * b.invMass;
}

export function stepWorld(world, dt) {
  const bodies = world.bodies;

  for (const body of bodies) {
    if (!body.mobile) continue;

    if (!body.held) {
      body.vx += world.gx * dt;
      body.vy += world.gy * dt;
    }

    body.vx *= world.linearDamping;
    body.vy *= world.linearDamping;
    body.w *= world.angularDamping;

    const speed = Math.hypot(body.vx, body.vy);
    if (speed > MAX_SPEED) {
      body.vx = (body.vx / speed) * MAX_SPEED;
      body.vy = (body.vy / speed) * MAX_SPEED;
    }
    if (body.w > MAX_SPIN) body.w = MAX_SPIN;
    else if (body.w < -MAX_SPIN) body.w = -MAX_SPIN;

    body.position.x += body.vx * dt;
    body.position.y += body.vy * dt;
    body.angle += body.w * dt;
  }

  for (const body of bodies) cacheWorld(body);
  for (const wall of world.walls) cacheWorld(wall);

  const contacts = [];
  for (let i = 0; i < bodies.length; i += 1) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j += 1) {
      const b = bodies[j];
      if (!aabbOverlap(a, b)) continue;
      const contact = collide(a, b, world);
      if (contact) contacts.push(contact);
    }
    for (const wall of world.walls) {
      if (!aabbOverlap(a, wall)) continue;
      const contact = collide(a, wall, world);
      if (contact) contacts.push(contact);
    }
  }

  for (let i = 0; i < VELOCITY_ITERATIONS; i += 1) {
    for (const contact of contacts) solveVelocity(contact);
  }

  for (const contact of contacts) solvePosition(contact);

  world.contacts = contacts.length;
  return contacts;
}
