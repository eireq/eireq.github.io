<template>
  <svg
    class="eir-piece"
    :class="`eir-piece--${side}`"
    viewBox="0 0 80 92"
    role="img"
    :aria-label="`${sideLabel} ${name}`"
    xmlns="http://www.w3.org/2000/svg"
  >
    <title>{{ sideLabel }} {{ name }}</title>
    <g class="piece-silhouette">
      <path d="M15 82h50l-4 6H19z" class="piece-base" />
      <path d="M20 78h40l5 4H15z" class="piece-base-top" />
      <path d="M27 72h26l7 6H20z" class="piece-base" />

      <g v-if="kind === 'pawn'">
        <path d="M31 70c2-7 1-13-3-19l7-7h10l7 7c-4 6-5 12-3 19z" class="piece-body" />
        <circle cx="40" cy="35" r="10" class="piece-body" />
        <path d="M34 34h12" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'rook' || kind === 'dummy'">
        <path d="M27 71V39h26v32z" class="piece-body" />
        <path d="M25 42V27h7v7h6v-8h7v8h6v-7h7v15z" class="piece-body" />
        <path d="M34 47v18m12-18v18" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'bishop' || kind === 'archbishop' || kind === 'ferz'">
        <path d="M31 70c1-8-1-15-6-21l15-22 15 22c-5 6-7 13-6 21z" class="piece-body" />
        <path d="M40 30 47 49 40 56 33 49z" class="piece-detail-fill" />
        <path d="m35 45 10 10" class="piece-detail" />
        <g v-if="kind === 'archbishop'">
          <path d="M33 35 40 19l7 16" class="piece-body" />
          <circle cx="40" cy="26" r="2" class="piece-jewel" />
        </g>
        <g v-else-if="kind === 'ferz'">
          <path d="m40 20 7 8-7 8-7-8z" class="piece-jewel" />
        </g>
        <g v-else>
          <path d="M40 19v13" class="piece-detail" />
        </g>
      </g>
      <g v-else-if="kind === 'knight' || kind === 'nightrider' || kind === 'zebra'">
        <path d="M26 70c4-8 3-17-1-25l8-5 3-14 8 7 10 1-4 13c-1 7 1 15 5 23z" class="piece-body" />
        <path d="m35 28 5-10 7 10m-9 10 7 2" class="piece-detail" />
        <circle cx="45" cy="36" r="1.8" class="piece-jewel" />
        <path v-if="kind === 'nightrider'" d="m29 54 7-5 7 5 7-5" class="piece-detail" />
        <path v-if="kind === 'zebra'" d="m34 43 7 5m-8 2 8 5m-7 2 7 5" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'camel'">
        <path d="M24 70c4-8 3-15 0-22l8-5 5 5 5-8 5 8 8 3c-3 7-4 13 0 19z" class="piece-body" />
        <path d="M37 46c1-8 4-13 9-16l5 5 3-2-2 8-7 5" class="piece-body" />
        <path d="m31 53 5 5m11-8 5 5" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'wazir'">
        <path d="M40 19 56 31v21c0 10-7 16-16 21-9-5-16-11-16-21V31z" class="piece-body" />
        <path d="M40 32v25m-8-13h16" class="piece-detail" />
        <circle cx="40" cy="29" r="3" class="piece-jewel" />
      </g>
      <g v-else-if="kind === 'catapult'">
        <path d="M29 70V42h22v28z" class="piece-body" />
        <path d="m27 43 6-20 7 10 7-10 6 20" class="piece-body" />
        <path d="M40 33v19m-8 0h16" class="piece-detail" />
        <circle cx="40" cy="26" r="3" class="piece-jewel" />
      </g>
      <g v-else-if="kind === 'grasshopper'">
        <path d="M29 66c4-9 7-15 11-22 4 7 8 13 12 22z" class="piece-body" />
        <ellipse cx="40" cy="39" rx="8" ry="12" class="piece-body" />
        <path d="m34 31-8-10m20 10 8-10M34 46l-9 8m21-8 9 8m-15-4v12" class="piece-detail" />
        <circle cx="37" cy="36" r="1.5" class="piece-jewel" />
      </g>
      <g v-else-if="kind === 'immobilizer'">
        <path d="M31 70c2-9 1-16-4-23l7-9h12l7 9c-5 7-6 14-4 23z" class="piece-body" />
        <circle cx="40" cy="30" r="12" class="piece-body" />
        <circle cx="40" cy="30" r="5" class="piece-jewel" />
        <path d="M40 12v5m0 26v5M22 30h5m26 0h5M27 17l4 4m18 18 4 4m0-26-4 4m-18 18-4 4" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'prince' || kind === 'king' || kind === 'queen'">
        <path d="M29 70c3-10 2-17-4-26l7-8h16l7 8c-6 9-7 16-4 26z" class="piece-body" />
        <path v-if="kind === 'queen'" d="m27 37 2-15 10 8 10-8 4 15z" class="piece-body" />
        <path v-else-if="kind === 'king'" d="m28 37 2-15 7 7 3-13 4 13 7-7 2 15z" class="piece-body" />
        <path v-else d="m29 37 4-13 7 6 7-6 4 13z" class="piece-body" />
        <path d="M33 46h14m-12 8h10" class="piece-detail" />
        <circle cx="40" cy="32" r="3" class="piece-jewel" />
        <path v-if="kind === 'king'" d="M40 8v8m-4-4h8" class="piece-detail" />
        <path v-if="kind === 'queen'" d="M29 18v-5m11 2V9m11 9v-5" class="piece-detail" />
      </g>
      <g v-else-if="kind === 'amazon' || kind === 'chancellor'">
        <path d="M27 70c3-9 2-16-4-25l9-8h16l9 8c-6 9-7 16-4 25z" class="piece-body" />
        <path v-if="kind === 'amazon'" d="m26 38 1-16 9 8 4-15 5 15 9-8 1 16z" class="piece-body" />
        <path v-else d="M29 38V21h7v7h8v-7h7v17z" class="piece-body" />
        <path d="M33 48h14m-11 8h8" class="piece-detail" />
        <path v-if="kind === 'amazon'" d="m35 32 5 5 5-5" class="piece-detail" />
        <circle v-else cx="40" cy="30" r="3" class="piece-jewel" />
      </g>
      <g v-else>
        <path d="M28 70c3-8 2-16-3-23l9-8h12l9 8c-5 7-6 15-3 23z" class="piece-body" />
        <path d="m32 40 8-18 8 18-8 8z" class="piece-body" />
        <path d="m40 25 4 8-4 7-4-7z" class="piece-jewel" />
      </g>
    </g>
  </svg>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  kind: { type: String, required: true },
  name: { type: String, required: true },
  side: { type: String, default: "white" },
});

const sideLabel = computed(() => {
  if (props.side === "stone") return "neutral";
  return props.side === "white" ? "white" : "black";
});
</script>

<style scoped>
.eir-piece {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: drop-shadow(0 2px 2px rgb(0 0 0 / 24%));
}

.piece-silhouette {
  --piece-fill: #f5f5f5;
  --piece-stroke: #222;
  --piece-detail: #222;
  --piece-jewel: #555;
}

.eir-piece--black .piece-silhouette {
  --piece-fill: #222;
  --piece-stroke: #050505;
  --piece-detail: #ddd;
  --piece-jewel: #aaa;
}

.eir-piece--stone .piece-silhouette {
  --piece-fill: #888;
  --piece-stroke: #333;
  --piece-detail: #ddd;
  --piece-jewel: #bbb;
}

.piece-base,
.piece-body {
  fill: var(--piece-fill);
  stroke: var(--piece-stroke);
  stroke-width: 2;
  stroke-linejoin: round;
}

.piece-base-top {
  fill: #c7c7c7;
  stroke: var(--piece-stroke);
  stroke-width: 1.5;
}

.eir-piece--black .piece-base-top { fill: #555; }
.eir-piece--stone .piece-base-top { fill: #aaa; }

.piece-detail {
  fill: none;
  stroke: var(--piece-detail);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.piece-detail-fill,
.piece-jewel {
  fill: var(--piece-jewel);
  stroke: var(--piece-stroke);
  stroke-width: 1.5;
}
</style>
