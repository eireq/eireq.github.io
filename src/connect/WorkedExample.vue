<template>
  <figure class="example">
    <svg
      class="mini"
      :viewBox="example.viewBox"
      role="img"
      :aria-label="note"
      preserveAspectRatio="xMidYMid meet"
    >
      <polygon
        v-for="partial in example.partials"
        :key="`p${partial.id}`"
        class="mini-partial"
        :class="{
          'touch-red': partial.touch === 1 || partial.touch === 3,
          'touch-blue': partial.touch === 2 || partial.touch === 3,
        }"
        :points="partial.points"
      />
      <polygon
        v-for="cell in example.cells"
        :key="cell.id"
        class="mini-cell"
        :class="{
          border: cell.border,
          corner: cell.corner,
          'own-red': cell.owned === 1 && !cell.color,
          'own-blue': cell.owned === 2 && !cell.color,
        }"
        :points="cell.points"
      />
      <circle
        v-for="cell in stones"
        :key="`s${cell.id}`"
        class="mini-stone"
        :class="cell.color === 1 ? 'red' : 'blue'"
        :cx="cell.x"
        :cy="cell.y"
        :r="example.scale * 0.66"
      />
    </svg>
    <figcaption>
      <p class="note">{{ note }}</p>
      <p class="figures">
        <span class="red">{{ t("play.red") }} {{ example.red }}</span>
        <span class="blue">{{ t("play.blue") }} {{ example.blue }}</span>
        <span v-if="groups.length" class="detail">
          {{ t("connect.exampleGroups") }}
          <template v-for="(border, index) in groups" :key="index">
            <template v-if="index">, </template>{{ border }} − 2 = {{ border - 2 }}
          </template>
        </span>
      </p>
    </figcaption>
  </figure>
</template>

<script setup>
// One worked position: a small board drawn from the real board data, the
// numbers the engine returns for it, and a sentence saying what it shows.
import { computed } from "vue";
import { useI18n } from "@/i18n.js";

const props = defineProps({
  example: { type: Object, required: true },
  game: { type: String, required: true },
});

const { t } = useI18n();

const note = computed(() => t(props.example.note));

const stones = computed(() => props.example.cells.filter((cell) => cell.color));

const groups = computed(() => {
  if (props.game !== "star") return [];
  return props.example.scores.groups.red
    .map((group) => group.border)
    .filter((border) => border >= 3);
});
</script>

<style scoped>
.example {
  margin: 0;
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  padding: 10px;
  border: 1px solid #1e1e1e;
}

.mini {
  width: 100%;
  height: auto;
  display: block;
  background: #050505;
}

.mini-cell {
  fill: #161616;
  stroke: #2a2a2a;
  stroke-width: 1.4;
}

.mini-cell.border {
  fill: #1d1d1d;
  stroke: #3d3d3d;
}

.mini-cell.corner {
  stroke-width: 2.4;
}

.mini-cell.own-red {
  fill: #2a1518;
}

.mini-cell.own-blue {
  fill: #101b30;
}

.mini-stone.red {
  fill: #e23b3b;
  stroke: #000;
  stroke-width: 1.2;
}

.mini-stone.blue {
  fill: #3c7dff;
  stroke: #000;
  stroke-width: 1.2;
}

.mini-partial {
  fill: #0c0c0c;
  stroke: #333;
  stroke-width: 1.2;
}

.mini-partial.touch-red {
  fill: #55242c;
}

.mini-partial.touch-blue {
  fill: #1d3559;
}

.mini-partial.touch-red.touch-blue {
  fill: #4a3b52;
}

figcaption {
  min-width: 0;
}

.note {
  margin: 0 0 8px;
  color: #ccc;
  font-size: 13px;
  line-height: 1.45;
}

.figures {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.figures .red {
  color: #e77;
}

.figures .blue {
  color: #7aa8ff;
}

.figures .detail {
  color: #888;
}

@media (max-width: 560px) {
  .example {
    grid-template-columns: 1fr;
  }

  .mini {
    max-width: 200px;
    margin: 0 auto;
  }
}
</style>
