<template>
  <main class="gravity">
    <header class="head">
      <div>
        <h1>{{ t("gravity.title") }}</h1>
        <p class="intro">{{ t("gravity.intro") }}</p>
      </div>
    </header>

    <div class="layout">
      <section class="stage" aria-labelledby="stage-label">
        <h2 id="stage-label" class="sr-only">{{ t("gravity.stage") }}</h2>
        <canvas
          ref="canvasEl"
          class="board"
          :class="{ grabbing: dragging, aiming }"
          :aria-label="t('gravity.stageHint')"
          role="img"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @pointerleave="onPointerLeave"
          @contextmenu.prevent
        />

        <p class="hint">{{ t("gravity.hint") }}</p>

        <div class="shapes" role="group" :aria-label="t('gravity.shapes')">
          <button
            v-for="shape in SHAPES"
            :key="shape"
            type="button"
            class="shape"
            :aria-pressed="spawnKind === shape ? 'true' : 'false'"
            :aria-label="t(`gravity.shape.${shape}`)"
            @click="spawnKind = shape"
          >
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <polygon :points="previewPoints[shape]" />
            </svg>
            <span>{{ t(`gravity.shape.${shape}`) }}</span>
          </button>
        </div>
      </section>

      <aside class="controls">
        <div class="panel">
          <label class="field">
            <span class="label">
              {{ t("gravity.strength") }}
              <output>{{ strength.toFixed(0) }}</output>
            </span>
            <input
              v-model.number="strength"
              type="range"
              min="0"
              max="3000"
              step="50"
              :aria-label="t('gravity.strength')"
            />
          </label>

          <div class="field">
            <span class="label">
              {{ t("gravity.direction") }}
              <output>{{ angleLabel }}</output>
            </span>
            <div class="dial">
              <button
                type="button"
                class="dial-face"
                :aria-label="t('gravity.direction')"
                @pointerdown="onDialDown"
                @pointermove="onDialMove"
                @pointerup="onDialUp"
                @pointercancel="onDialUp"
              >
                <svg viewBox="-50 -50 100 100" aria-hidden="true">
                  <circle class="dial-ring" cx="0" cy="0" r="42" />
                  <line
                    class="dial-arrow"
                    x1="0"
                    y1="0"
                    :x2="arrowX"
                    :y2="arrowY"
                  />
                  <circle class="dial-dot" :cx="arrowX" :cy="arrowY" r="5" />
                </svg>
              </button>
              <div class="dial-presets">
                <button
                  v-for="preset in presets"
                  :key="preset.angle"
                  type="button"
                  :aria-pressed="angle === preset.angle ? 'true' : 'false'"
                  @click="setAngle(preset.angle)"
                >
                  {{ t(preset.label) }}
                </button>
              </div>
            </div>
          </div>

          <label class="field">
            <span class="label">
              {{ t("gravity.bounce") }}
              <output>{{ bounce.toFixed(2) }}</output>
            </span>
            <input
              v-model.number="bounce"
              type="range"
              min="0"
              max="0.9"
              step="0.05"
              :aria-label="t('gravity.bounce')"
            />
          </label>

          <label class="field">
            <span class="label">
              {{ t("gravity.friction") }}
              <output>{{ friction.toFixed(2) }}</output>
            </span>
            <input
              v-model.number="friction"
              type="range"
              min="0"
              max="1"
              step="0.05"
              :aria-label="t('gravity.friction')"
            />
          </label>
        </div>

        <div class="panel">
          <label class="field">
            <span class="label">
              {{ t("gravity.size") }}
              <output>{{ size.toFixed(0) }}</output>
            </span>
            <input
              v-model.number="size"
              type="range"
              min="10"
              max="70"
              step="1"
              :aria-label="t('gravity.size')"
            />
          </label>

          <div class="row">
            <button type="button" @click="spawnRandom">{{ t("gravity.dropOne") }}</button>
            <button type="button" @click="spawnRain">{{ t("gravity.rain") }}</button>
          </div>

          <div class="row">
            <button type="button" :disabled="!paused" @click="paused = false">
              {{ t("gravity.play") }}
            </button>
            <button type="button" :disabled="paused" @click="paused = true">
              {{ t("gravity.pause") }}
            </button>
          </div>

          <button type="button" class="danger" :disabled="!count" @click="clearAll">
            {{ t("gravity.clear") }}
          </button>

          <p class="count">{{ countText }}</p>
        </div>
      </aside>
    </div>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "../i18n.js";
import {
  SHAPES,
  addBody,
  bodyAt,
  createBody,
  createWorld,
  resizeWorld,
  setGravity,
  setHeld,
  shapeVerts,
  stepWorld,
} from "./physics.js";

const { t } = useI18n();

const COLORS = ["#f5cf3d", "#7fd8a3", "#7fb2f5", "#f58fb2", "#c79bf5", "#f5a05f", "#8de0e0"];

const canvasEl = ref(null);
const spawnKind = ref("box");
const strength = ref(900);
const angle = ref(90);
const bounce = ref(0.2);
const friction = ref(0.4);
const size = ref(28);
const paused = ref(false);
const count = ref(0);
const dragging = ref(false);
const aiming = ref(false);

const world = createWorld({ width: 900, height: 600 });
let ctx = null;
let frame = 0;
let last = 0;
let observer = null;
let dpr = 1;

// pointer state: drag a body, or draw a new one with a slingshot
let pointer = null;

const presets = [
  { angle: 90, label: "gravity.down" },
  { angle: 270, label: "gravity.up" },
  { angle: 180, label: "gravity.left" },
  { angle: 0, label: "gravity.right" },
];

const angleLabel = computed(() => `${Math.round(angle.value)}°`);

const countText = computed(() =>
  count.value === 1 ? t("gravity.countOne") : `${count.value} ${t("gravity.countMany")}`,
);

const arrowX = computed(() => Math.cos((angle.value * Math.PI) / 180) * 30);
const arrowY = computed(() => Math.sin((angle.value * Math.PI) / 180) * 30);

const previewPoints = computed(() => {
  const out = {};
  for (const kind of SHAPES) {
    out[kind] = shapeVerts(kind, 42).map((v) => `${v.x},${v.y}`).join(" ");
  }
  return out;
});

watch(strength, (value) => setGravity(world, value, angle.value));
watch(angle, (value) => setGravity(world, strength.value, value));
watch(bounce, (value) => {
  world.restitution = value;
});
watch(friction, (value) => {
  world.friction = value;
});

function nextColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

function spawn(kind, x, y, radius = size.value) {
  const body = createBody({ kind, radius, x, y, color: nextColor() });
  body.angle = (Math.random() - 0.5) * 0.6;
  addBody(world, body);
  count.value = world.bodies.length;
  return body;
}

function spawnRandom() {
  const kind = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  spawn(kind, 60 + Math.random() * Math.max(1, world.width - 120), size.value + 10);
}

function spawnRain() {
  for (let i = 0; i < 12; i += 1) {
    const kind = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const radius = size.value * (0.6 + Math.random() * 0.6);
    spawn(
      kind,
      radius + Math.random() * Math.max(1, world.width - radius * 2),
      radius + Math.random() * world.height * 0.3,
      radius,
    );
  }
}

function clearAll() {
  world.bodies.length = 0;
  count.value = 0;
}

// --- pointer -------------------------------------------------------------

function toWorld(event) {
  const rect = canvasEl.value.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * world.width,
    y: ((event.clientY - rect.top) / rect.height) * world.height,
  };
}

function deleteAt(point) {
  const hit = bodyAt(world, point.x, point.y);
  if (!hit) return;
  const index = world.bodies.indexOf(hit);
  if (index >= 0) world.bodies.splice(index, 1);
  count.value = world.bodies.length;
}

function onPointerDown(event) {
  const point = toWorld(event);

  // right-click (or ctrl-click on a trackpad) removes the shape under the cursor
  if (event.button === 2 || event.ctrlKey) {
    deleteAt(point);
    return;
  }
  if (event.button !== 0) return;

  canvasEl.value.setPointerCapture?.(event.pointerId);

  const hit = bodyAt(world, point.x, point.y);
  if (hit) {
    setHeld(hit, true);
    pointer = { mode: "drag", body: hit, x: point.x, y: point.y, vx: 0, vy: 0, time: performance.now() };
    dragging.value = true;
    return;
  }

  pointer = { mode: "aim", kind: spawnKind.value, from: point, to: point };
  aiming.value = true;
}

function onPointerMove(event) {
  if (!pointer) return;
  const point = toWorld(event);

  if (pointer.mode === "drag") {
    const now = performance.now();
    const dt = Math.max(now - pointer.time, 1) / 1000;
    // remember how fast the pointer is going so a release can throw the shape
    pointer.vx = (point.x - pointer.x) / dt;
    pointer.vy = (point.y - pointer.y) / dt;
    pointer.time = now;

    pointer.body.position.x += point.x - pointer.x;
    pointer.body.position.y += point.y - pointer.y;
    pointer.body.vx = 0;
    pointer.body.vy = 0;
    pointer.body.w = 0;
    pointer.x = point.x;
    pointer.y = point.y;
    return;
  }

  pointer.to = point;
}

function onPointerUp(event) {
  if (!pointer) return;
  canvasEl.value?.releasePointerCapture?.(event.pointerId);

  if (pointer.mode === "drag") {
    const body = pointer.body;
    setHeld(body, false);

    // throw it where the pointer was heading, but never faster than a throw
    const speed = Math.hypot(pointer.vx, pointer.vy);
    const cap = 1800;
    const scale = speed > cap ? cap / speed : 1;
    body.vx = pointer.vx * scale;
    body.vy = pointer.vy * scale;

    dragging.value = false;
    pointer = null;
    return;
  }

  const kind = pointer.kind;
  const from = pointer.from;
  const to = pointer.to;
  const body = spawn(kind, from.x, from.y);

  // pull away from the spawn point and it launches the other way
  body.vx = (from.x - to.x) * 6;
  body.vy = (from.y - to.y) * 6;

  aiming.value = false;
  pointer = null;
}

function onPointerLeave() {
  if (pointer?.mode === "drag") return;
  if (pointer?.mode === "aim") {
    aiming.value = false;
    pointer = null;
  }
}

// --- gravity dial --------------------------------------------------------

let dialId = null;

function setAngle(value) {
  angle.value = ((Math.round(value) % 360) + 360) % 360;
}

function angleFromDial(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function onDialDown(event) {
  event.currentTarget.setPointerCapture?.(event.pointerId);
  dialId = event.pointerId;
  setAngle(angleFromDial(event));
}

function onDialMove(event) {
  if (dialId !== event.pointerId) return;
  setAngle(angleFromDial(event));
}

function onDialUp(event) {
  if (dialId !== event.pointerId) return;
  dialId = null;
  event.currentTarget.releasePointerCapture?.(event.pointerId);
}

// --- drawing -------------------------------------------------------------

function resize() {
  const canvas = canvasEl.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  world.width = rect.width;
  world.height = rect.height;
  resizeWorld(world, world.width, world.height);

  // keep whatever is on the board inside the new bounds
  for (const body of world.bodies) {
    body.position.x = Math.min(Math.max(body.position.x, body.radius), world.width - body.radius);
    body.position.y = Math.min(Math.max(body.position.y, body.radius), world.height - body.radius);
  }
}

function draw() {
  const canvas = canvasEl.value;
  if (!canvas || !ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, world.width, world.height);

  ctx.fillStyle = "#0b0b0b";
  ctx.fillRect(0, 0, world.width, world.height);

  // a faint floor line under each wall so the box reads as a container
  ctx.strokeStyle = "#1e1e1e";
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, world.width - 1, world.height - 1);

  for (const body of world.bodies) {
    ctx.beginPath();
    for (let i = 0; i < body.wx.length; i += 1) {
      const x = body.wx[i];
      const y = body.wy[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    ctx.fillStyle = body.color;
    ctx.globalAlpha = body.held ? 0.75 : 1;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (pointer?.mode === "aim") {
    const from = pointer.from;
    const to = pointer.to;
    const body = createPreview(pointer.kind, from.x, from.y);
    if (body) {
      ctx.beginPath();
      body.wx.forEach((x, i) => {
        if (i === 0) ctx.moveTo(x, body.wy[i]);
        else ctx.lineTo(x, body.wy[i]);
      });
      ctx.closePath();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(from.x + (from.x - to.x), from.y + (from.y - to.y));
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// a throwaway shape used only to preview where a drag would place something
let previewBody = null;
function createPreview(kind, x, y) {
  previewBody = createBody({ kind, radius: size.value, x, y });
  return previewBody;
}

function loop(time) {
  frame = requestAnimationFrame(loop);
  const dt = last ? Math.min((time - last) / 1000, 1 / 30) : 1 / 60;
  last = time;

  if (!paused.value) {
    // fixed 60 Hz substeps keep a big pile stable
    const steps = Math.max(1, Math.round(dt / (1 / 60)));
    for (let i = 0; i < steps; i += 1) stepWorld(world, 1 / 60);
  }

  draw();
}

onMounted(() => {
  ctx = canvasEl.value.getContext("2d");
  resize();

  observer = new ResizeObserver(resize);
  observer.observe(canvasEl.value);

  // a small welcome pile so the page is not empty on arrival
  for (let i = 0; i < 5; i += 1) {
    spawn(SHAPES[i % SHAPES.length], 80 + i * 70, 120 + (i % 3) * 40);
  }

  frame = requestAnimationFrame(loop);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  observer?.disconnect();
  if (pointer?.mode === "drag") setHeld(pointer.body, false);
});
</script>

<style scoped>
.gravity {
  align-items: stretch;
  justify-content: flex-start;
  max-width: 1280px;
  margin: 0 auto;
  padding: 70px 30px 60px;
  line-height: 1.5;
}

.head h1 {
  margin: 0 0 14px;
  font-size: clamp(44px, 7vw, 76px);
  letter-spacing: -3px;
}

.intro {
  margin: 0 0 28px;
  max-width: 640px;
  color: #888;
  font-size: 17px;
  line-height: 1.6;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 22px;
  align-items: start;
}

.stage {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.board {
  display: block;
  width: 100%;
  height: min(62vh, 620px);
  min-height: 320px;
  border: 1px solid #222;
  border-radius: 0;
  touch-action: none;
  cursor: grab;
  background: #0b0b0b;
}

.board.grabbing {
  cursor: grabbing;
}

.board.aiming {
  cursor: crosshair;
}

.hint {
  margin: 0;
  color: #777;
  font-size: 14px;
}

.shapes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.shape {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 14px 0 8px;
  border: 1px solid #2a2a2a;
  background: #000;
  color: #bbb;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: 0.15s;
}

.shape svg {
  width: 26px;
  height: 26px;
}

.shape polygon {
  fill: none;
  stroke: currentColor;
  stroke-width: 7;
  stroke-linejoin: round;
}

.shape:hover {
  border-color: #666;
  color: #fff;
}

.shape[aria-pressed="true"] {
  border-color: #fff;
  background: #fff;
  color: #000;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px;
  border: 1px solid #222;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #888;
  font-size: 13px;
  letter-spacing: 0.4px;
  text-transform: lowercase;
}

.label output {
  color: #fff;
  font-variant-numeric: tabular-nums;
}

input[type="range"] {
  width: 100%;
  height: 22px;
  margin: 0;
  accent-color: #fff;
  background: transparent;
  cursor: pointer;
}

.dial {
  display: flex;
  align-items: center;
  gap: 14px;
}

.dial-face {
  flex: 0 0 auto;
  width: 78px;
  height: 78px;
  padding: 0;
  border: 1px solid #2a2a2a;
  background: #0b0b0b;
  cursor: grab;
  touch-action: none;
}

.dial-face svg {
  width: 100%;
  height: 100%;
}

.dial-ring {
  fill: none;
  stroke: #333;
  stroke-width: 4;
}

.dial-arrow {
  stroke: #fff;
  stroke-width: 5;
  stroke-linecap: round;
}

.dial-dot {
  fill: #f5cf3d;
}

.dial-presets {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  flex: 1 1 auto;
}

.dial-presets button,
.row button,
.danger {
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid #2a2a2a;
  background: #000;
  color: #bbb;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: 0.15s;
}

.dial-presets button:hover,
.row button:hover:not(:disabled),
.danger:hover:not(:disabled) {
  border-color: #fff;
  color: #fff;
}

.dial-presets button[aria-pressed="true"] {
  border-color: #fff;
  background: #fff;
  color: #000;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

button:disabled {
  opacity: 0.4;
  cursor: default;
}

.danger {
  width: 100%;
  border-color: #3a2020;
  color: #d98b8b;
}

.danger:hover:not(:disabled) {
  border-color: #d98b8b;
  color: #ffb3b3;
}

.count {
  margin: 0;
  color: #777;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .board {
    height: min(55vh, 460px);
  }
}

@media (max-width: 700px) {
  .gravity {
    padding: 50px 18px 40px;
  }

  .dial {
    align-items: stretch;
  }
}
</style>
