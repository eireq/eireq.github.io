<template>
  <!-- one player's plate: who they are, whether they are here, what they have
       taken, and their clock. the same element is used beside the board on a
       wide screen and in the strip above it on a phone. -->
  <div
    class="plate"
    :class="{ live, check, low, away: presence && !present, compact }"
    :data-side="side"
  >
    <div class="plate-row">
      <!-- the plate already names the side, so the king is decoration here -->
      <EirchessPiece
        class="plate-king"
        kind="king"
        name="king"
        :side="side === 'w' ? 'white' : 'black'"
        aria-hidden="true"
      />
      <span class="plate-text">
        {{ sideName }}
        <small>{{ label }}</small>
      </span>
      <span v-if="check" class="plate-flag">check</span>
      <span
        v-if="presence"
        class="presence"
        :class="{ away: !present }"
        :title="present ? 'connected' : 'not connected'"
        :aria-label="present ? `${sideName} is connected` : `${sideName} is not connected`"
      ></span>
      <span v-if="clock" class="plate-clock" :class="{ low }">{{ clock }}</span>
    </div>
    <div class="plate-taken" :aria-label="takenLabel">
      <span
        v-for="(piece, index) in captures"
        :key="`${piece.kind}-${index}`"
        class="taken"
        aria-hidden="true"
      >
        <EirchessPiece
          :kind="piece.kind"
          :name="piece.kind"
          :side="piece.side === 'w' ? 'white' : 'black'"
        />
      </span>
      <b v-if="edge" class="plate-edge" aria-hidden="true">+{{ formatMaterial(edge) }}</b>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import EirchessPiece from "./EirchessPiece.vue";
import { formatMaterial } from "./panels.js";

const props = defineProps({
  side: { type: String, required: true },
  label: { type: String, default: "" },
  clock: { type: String, default: "" },
  // the side to move, so the active clock has an owner
  live: { type: Boolean, default: false },
  check: { type: Boolean, default: false },
  low: { type: Boolean, default: false },
  // an online plate always shows presence, even while nobody holds the seat
  presence: { type: Boolean, default: false },
  present: { type: Boolean, default: true },
  captures: { type: Array, default: () => [] },
  edge: { type: Number, default: 0 },
  compact: { type: Boolean, default: false },
});

const sideName = computed(() => (props.side === "w" ? "white" : "black"));

// the strip is glyphs, so it needs its own sentence: "white has taken a queen,
// a rook · 8 ahead"
const takenLabel = computed(() => {
  const names = props.captures.map((piece) => piece.kind);
  const taken = names.length ? names.join(", ") : "nothing yet";
  const lead = props.edge ? ` · ${formatMaterial(props.edge)} ahead` : "";
  return `${sideName.value} has taken ${taken}${lead}`;
});
</script>

<style scoped>
.plate {
  display: grid;
  gap: 4px;
  min-width: 0;
  min-height: 48px;
  padding: 7px;
  border: 1px solid #222;
  color: #777;
  font-size: 14px;
}
.plate.live { border-color: #ddd; color: #fff; }
.plate.check { border-color: #c66; }
.plate.away { border-style: dashed; }

.plate-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.plate-king { flex: 0 0 24px; width: 24px; height: 30px; }
.plate-text { min-width: 0; overflow: hidden; }
.plate-text small {
  display: block;
  margin-top: 3px;
  overflow: hidden;
  color: #666;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.plate.live .plate-text small { color: #aaa; }

.plate-flag {
  flex: none;
  padding: 1px 4px;
  border: 1px solid #c66;
  color: #e99;
  font-size: 9px;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.plate-clock {
  flex: none;
  margin-left: auto;
  padding-left: 4px;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -.5px;
}
.plate-clock.low { color: #e66; }

.presence {
  flex: none;
  width: 7px;
  height: 7px;
  margin-left: 4px;
  border-radius: 50%;
  background: #6c6;
}
.presence.away { background: #555; box-shadow: inset 0 0 0 1px #888; }

/* the haul, smallest first-class citizen on the plate: a wrapped run of tiny
   glyphs with the points lead beside them */
.plate-taken {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1px 2px;
  min-height: 16px;
  max-height: 34px;
  overflow: hidden;
}
.taken { flex: none; width: 13px; height: 16px; opacity: .85; }
.taken :deep(.eir-piece) { width: 100%; height: 100%; }
.plate-edge {
  margin-left: 3px;
  color: #cfc;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}
.plate:not(.live) .plate-edge { color: #9c9; }

/* the phone strip is one line per side: the glyphs are the whole story */
.plate.compact { gap: 2px; padding: 4px 6px; min-height: 0; font-size: 12px; }
.plate.compact .plate-king { flex: 0 0 15px; width: 15px; height: 19px; }
.plate.compact .plate-text small { display: inline; margin: 0 0 0 4px; }
.plate.compact .plate-taken { flex: 1 1 auto; flex-wrap: nowrap; max-height: 18px; min-width: 0; }
.plate.compact .taken { width: 11px; height: 14px; }
.plate.compact .plate-clock { font-size: 13px; }
</style>
