<template>
  <img
    v-if="image"
    class="eir-piece eir-piece--image"
    :class="`eir-piece--${side}`"
    :src="image"
    :alt="`${sideLabel} ${name}`"
    draggable="false"
  />
  <svg
    v-else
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

      <!-- pawn: squashed body with a round head -->
      <g v-if="kind === 'pawn'">
        <path d="M31 70c2-7 1-13-3-19l7-7h10l7 7c-4 6-5 12-3 19z" class="piece-body" />
        <circle cx="40" cy="35" r="10" class="piece-body" />
        <path d="M34 34h12" class="piece-detail" />
      </g>

      <!-- knight: the classic horse head, back in the starting lineup -->
      <g v-else-if="kind === 'knight'">
        <path d="M25 72c4-9 3-18-1-26l9-6 3-15 9 8 11 1-4 14c-1 8 1 16 5 24z" class="piece-body" />
        <path d="m36 27 5-11 8 11m-10 11 8 2" class="piece-detail" />
        <circle cx="47" cy="37" r="2" class="piece-jewel" />
        <path d="m30 54 7-4 7 4" class="piece-detail" />
      </g>

      <!-- shorty: retired in v1.9, kept so an old position still draws -->
      <g v-else-if="kind === 'shorty'">
        <path d="M30 72c3-6 2-10-3-14l8-6h10l8 6c-5 4-6 8-3 14z" class="piece-body" />
        <circle cx="40" cy="50" r="7.5" class="piece-body" />
        <path d="m26 47 28-8 3 9-28 8z" class="piece-body" />
        <path d="m22 50 36-10 2 6-36 10z" class="piece-body" />
        <circle cx="39" cy="38" r="2.6" class="piece-jewel" />
        <path d="m30 53 14-4" class="piece-detail" />
      </g>

      <!-- rook: crenellated tower -->
      <g v-else-if="kind === 'rook'">
        <path d="M27 71V39h26v32z" class="piece-body" />
        <path d="M25 42V27h7v7h6v-8h7v8h6v-7h7v15z" class="piece-body" />
        <path d="M34 47v18m12-18v18" class="piece-detail" />
      </g>

      <!-- dummy: low slate bollard with a carved X -->
      <g v-else-if="kind === 'dummy'">
        <path d="M29 72V45h22v27z" class="piece-body" />
        <path d="M26 45V37h28v8z" class="piece-body" />
        <path d="m32 52 16 15m0-15L32 67" class="piece-detail" />
      </g>

      <!-- bishop family: miter, plus a Leo XIV cross and knight-ear notch -->
      <g v-else-if="kind === 'bishop' || kind === 'leoXiv'">
        <path d="M31 70c1-8-1-15-6-21l15-22 15 22c-5 6-7 13-6 21z" class="piece-body" />
        <path d="M40 30 47 49 40 56 33 49z" class="piece-detail-fill" />
        <path d="m35 45 10 10" class="piece-detail" />
        <g v-if="kind === 'leoXiv'">
          <path d="M33 27h14v4H33z" class="piece-body" />
          <path d="M40 14v9m-4-6h8" class="piece-detail" />
          <path d="m52 40 6 7-6 4z" class="piece-body" />
        </g>
        <path v-else d="M40 19v13" class="piece-detail" />
      </g>

      <!-- crab: wide low shell flanked by oversized pincers -->
      <g v-else-if="kind === 'crab'">
        <ellipse cx="40" cy="58" rx="17" ry="10" class="piece-body" />
        <path d="M22 54 10 39l4-6 11 13z" class="piece-body" />
        <path d="M21 57 8 51l2-6 12 8z" class="piece-body" />
        <path d="M58 54 70 39l-4-6-11 13z" class="piece-body" />
        <path d="M59 57 72 51l-2-6-12 8z" class="piece-body" />
        <path d="M35 48v-6m10 6v-6" class="piece-detail" />
        <circle cx="35" cy="40" r="2.5" class="piece-jewel" />
        <circle cx="45" cy="40" r="2.5" class="piece-jewel" />
        <path d="m30 66-4 6m12-6-2 6m14-6 4 6m-12-6 2 6" class="piece-detail" />
      </g>

      <!-- cicada: compact thorax, antennae, and two wings in an inverted V -->
      <g v-else-if="kind === 'cicada'">
        <ellipse cx="40" cy="52" rx="11" ry="16" class="piece-body" />
        <circle cx="40" cy="33" r="7" class="piece-body" />
        <path d="m35 28-7-11m17 11 7-11" class="piece-detail" />
        <ellipse cx="27" cy="55" rx="5.5" ry="15" transform="rotate(16 27 55)" class="piece-body" />
        <ellipse cx="53" cy="55" rx="5.5" ry="15" transform="rotate(-16 53 55)" class="piece-body" />
        <path d="M40 38v18" class="piece-detail" />
      </g>

      <!-- ninja: forward-leaning hood, eye-slit visor, katana hilt behind the shoulder -->
      <g v-else-if="kind === 'ninja'">
        <path d="M28 72c4-8 3-15-1-22l6-12 16 3 8 11c-6 7-8 13-6 20z" class="piece-body" />
        <path d="M33 40 57 45l-2 6-24-5z" class="piece-body" />
        <path d="M35 43h18v3H35z" class="piece-detail-fill" />
        <path d="m55 45 14-19" class="piece-detail" />
        <path d="m58 39 5 6" class="piece-detail" />
        <path d="m31 55 14 4" class="piece-detail" />
      </g>

      <!-- fake horse: a stick with a cardboard sock-puppet head -->
      <g v-else-if="kind === 'fakeHorse'">
        <path d="M37 72V42h6v30z" class="piece-body" />
        <path d="M31 42V27h22v15z" class="piece-body" />
        <path d="m33 27 3-9 4 9z" class="piece-body" />
        <path d="M31 32h-8v9h8z" class="piece-body" />
        <circle cx="44" cy="32" r="2.6" class="piece-jewel" />
        <path d="M24 41h3v4h-3zM28 41h3v4h-3z" class="piece-detail-fill" />
      </g>

      <!-- camel: humped body and a curved neck -->
      <g v-else-if="kind === 'camel'">
        <path d="M24 70c4-8 3-15 0-22l8-5 5 5 5-8 5 8 8 3c-3 7-4 13 0 19z" class="piece-body" />
        <path d="M37 46c1-8 4-13 9-16l5 5 3-2-2 8-7 5" class="piece-body" />
        <path d="m31 53 5 5m11-8 5 5" class="piece-detail" />
      </g>

      <!-- duplantis: a leaping vaulter under a sweeping pole -->
      <g v-else-if="kind === 'duplantis'">
        <path d="M8 34C6 12 22 3 41 8" class="piece-detail" />
        <circle cx="38" cy="21" r="4" class="piece-body" />
        <path d="M34 26 40 24 43 35 37 36z" class="piece-body" />
        <path d="m36 26-10-5m8 6 10-4" class="piece-detail" />
        <path d="m38 36-9 13m10-13 9 11" class="piece-detail" />
      </g>

      <!-- sumo guy: wider than every other piece, with a topknot and a knotted mawashi -->
      <g v-else-if="kind === 'sumoGuy'">
        <path d="M12 72c0-16 7-25 13-29h30c6 4 13 13 13 29z" class="piece-body" />
        <path d="M32 43V29h16v14z" class="piece-body" />
        <path d="M33 29h14v4H33z" class="piece-body" />
        <path d="M40 25v-6" class="piece-detail" />
        <circle cx="40" cy="16" r="4.2" class="piece-body" />
        <path d="M15 58h50v9H15z" class="piece-body" />
        <circle cx="40" cy="62.5" r="4.2" class="piece-jewel" />
        <path d="m26 47 6 9m22-9-6 9" class="piece-detail" />
      </g>

      <!-- frog: crouched body with folded hind legs and two eyes on top -->
      <g v-else-if="kind === 'frog'">
        <ellipse cx="40" cy="57" rx="18" ry="14" class="piece-body" />
        <ellipse cx="40" cy="41" rx="12" ry="9" class="piece-body" />
        <circle cx="33" cy="31" r="5.5" class="piece-body" />
        <circle cx="47" cy="31" r="5.5" class="piece-body" />
        <circle cx="33" cy="31" r="2" class="piece-jewel" />
        <circle cx="47" cy="31" r="2" class="piece-jewel" />
        <path d="M22 55c-5 5-5 11-1 15m37-15c5 5 5 11 1 15" class="piece-detail" />
        <path d="M33 55c3 3 11 3 14 0" class="piece-detail" />
      </g>

      <!-- klezmer guy: wide-brim fedora, clarinet angled up at forty-five degrees -->
      <g v-else-if="kind === 'klezmerGuy'">
        <path d="M30 72c2-9 1-17-4-25l8-9h12l8 9c-5 8-6 16-4 25z" class="piece-body" />
        <ellipse cx="40" cy="34" rx="21" ry="4.5" class="piece-body" />
        <path d="M31 34V22c0-4 18-4 18 0v12z" class="piece-body" />
        <path d="M31 27h18" class="piece-detail" />
        <path d="M28 63 51 27l5 3-23 36z" class="piece-body" />
        <path d="m51 27 3-8 12 7-2 7-8 1z" class="piece-body" />
        <path d="m56 23 6 4" class="piece-detail" />
      </g>

      <!-- traffic warden: bobby helmet and a raised stop hand -->
      <g v-else-if="kind === 'trafficWarden'">
        <path d="M31 72c2-9 1-16-4-23l7-9h12l7 9c-5 7-6 14-4 23z" class="piece-body" />
        <path d="M26 34c0-8 6-15 14-15s14 7 14 15z" class="piece-body" />
        <path d="M23 34h34v4H23z" class="piece-body" />
        <circle cx="40" cy="24" r="2.4" class="piece-jewel" />
        <path d="M33 48h14v11H33z" class="piece-body" />
        <path d="M34 48v-6m4 6v-7m4 7v-7m4 7v-6" class="piece-detail" />
      </g>

      <!-- tax collector: queen torso, tall top hat, and a dollar cut into the body -->
      <g v-else-if="kind === 'taxCollector'">
        <path d="M29 72c3-10 2-18-4-27l7-8h16l7 8c-6 9-7 17-4 27z" class="piece-body" />
        <path d="M31 37V13h18v24z" class="piece-body" />
        <path d="M23 37h34v5H23z" class="piece-body" />
        <path d="M31 20h18" class="piece-detail" />
        <path d="M40 45v18" class="piece-detail" />
        <path d="M45 49c0-4-10-4-10 0s10 4 10 8-10 4-10 0" class="piece-detail" />
      </g>

      <!-- andres: royal-height tower body, flat top, sunglasses, and vest straps -->
      <g v-else-if="kind === 'andres'">
        <path d="M29 72c2-9 1-17-3-24l6-9h16l6 9c-4 7-5 15-3 24z" class="piece-body" />
        <path d="M30 39V26h20v13z" class="piece-body" />
        <path d="M26 26V16h28v10z" class="piece-body" />
        <path d="M31 29h7v5h-7zM42 29h7v5h-7z" class="piece-detail-fill" />
        <path d="M38 31h4" class="piece-detail" />
        <path d="m32 49 16 15m0-15L32 64" class="piece-detail" />
      </g>

      <!-- king and queen -->
      <g v-else-if="kind === 'king' || kind === 'queen'">
        <path d="M29 70c3-10 2-17-4-26l7-8h16l7 8c-6 9-7 16-4 26z" class="piece-body" />
        <path v-if="kind === 'queen'" d="m27 37 2-15 10 8 10-8 4 15z" class="piece-body" />
        <path v-else d="m28 37 2-15 7 7 3-13 4 13 7-7 2 15z" class="piece-body" />
        <path d="M33 46h14m-12 8h10" class="piece-detail" />
        <circle cx="40" cy="32" r="3" class="piece-jewel" />
        <path v-if="kind === 'king'" d="M40 8v8m-4-4h8" class="piece-detail" />
        <path v-if="kind === 'queen'" d="M29 18v-5m11 2V9m11 9v-5" class="piece-detail" />
      </g>

      <!-- last-resort shape for a kind the board does not know yet -->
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
import { pieceImage } from "./pieceImages.js";

const props = defineProps({
  kind: { type: String, required: true },
  name: { type: String, required: true },
  side: { type: String, default: "white" },
});

const sideLabel = computed(() => {
  if (props.side === "stone") return "neutral";
  return props.side === "white" ? "white" : "black";
});

// image mode (beta) is opt-in; without a found png this stays null and the
// drawn piece below is what renders
const image = computed(() => pieceImage(props.kind, props.side));
</script>

<style scoped>
.eir-piece {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  filter: drop-shadow(0 2px 2px rgb(0 0 0 / 24%));
}

/* square png in image mode: keep the whole picture, never stretch it */
.eir-piece--image {
  object-fit: contain;
  object-position: center;
  overflow: hidden;
  user-select: none;
  -webkit-user-drag: none;
}

.piece-silhouette {
  --piece-fill: #ffffff;
  --piece-stroke: #1a1a1a;
  --piece-detail: #1a1a1a;
  --piece-jewel: #555;
}

.eir-piece--black .piece-silhouette {
  --piece-fill: #2b2b2b;
  --piece-stroke: #111111;
  --piece-detail: #e6e6e6;
  --piece-jewel: #aaa;
}

.eir-piece--stone .piece-silhouette {
  --piece-fill: #848d96;
  --piece-stroke: #222222;
  --piece-detail: #2c2c2c;
  --piece-jewel: #5a626b;
}

.piece-base,
.piece-body {
  fill: var(--piece-fill);
  stroke: var(--piece-stroke);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.piece-base-top {
  fill: #d6d6d6;
  stroke: var(--piece-stroke);
  stroke-width: 1.5;
}

.eir-piece--black .piece-base-top { fill: #555; }
.eir-piece--stone .piece-base-top { fill: #9aa3ab; }

.piece-detail {
  fill: none;
  stroke: var(--piece-detail);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.eir-piece--black .piece-detail { stroke-width: 1.4; }

.piece-detail-fill,
.piece-jewel {
  fill: var(--piece-jewel);
  stroke: var(--piece-stroke);
  stroke-width: 1.5;
}
</style>
