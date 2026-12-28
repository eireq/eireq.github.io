<template>
  <section v-if="explain" class="breakdown" aria-live="polite">
    <h2>{{ t("connect.scoreTitle") }}</h2>

    <div class="sides">
      <div v-for="color in ['red', 'blue']" :key="color" class="side" :class="[color, { win: explain.winner === color }]">
        <p class="who">
          <i :class="color" />
          {{ color === "red" ? t("play.red") : t("play.blue") }}
          <strong>{{ explain[color].total }}</strong>
        </p>

        <ul v-if="game === 'star'" class="math">
          <li v-if="!explain[color].groups.length" class="none">{{ t("connect.scoreNone") }}</li>
          <li v-for="(group, index) in explain[color].groups" :key="index">
            <span class="label">{{ t("connect.scoreGroup") }} {{ index + 1 }}</span>
            <span class="fig">{{ group.border }} − 2 = {{ group.points }}</span>
          </li>
        </ul>

        <ul v-else class="math">
          <li>
            <span class="label">{{ t("connect.scoreOwned") }}</span>
            <span class="fig">{{ explain[color].owned }}</span>
          </li>
          <li v-if="explain[color].cornerBonus">
            <span class="label">{{ t("connect.scoreCornerBonus") }}</span>
            <span class="fig">+{{ explain[color].cornerBonus }}</span>
          </li>
          <li>
            <span class="label">{{ t("connect.scoreStars") }}</span>
            <span class="fig">{{ explain[color].stars }}</span>
          </li>
          <li v-if="explain[color].penalty">
            <span class="label">{{ t("connect.scorePenalty") }}</span>
            <span class="fig">{{ signed(explain[color].penalty) }}</span>
          </li>
        </ul>
      </div>
    </div>

    <p class="why">{{ explain.level ? t("connect.scoreTie") : t("connect.scoreWhy") }}</p>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "@/i18n.js";
import { explainScore } from "@/connect/logic.js";

const props = defineProps({
  state: { type: Object, required: true },
});

const { t } = useI18n();
const game = computed(() => props.state.game);
const explain = computed(() => explainScore(props.state));

function signed(value) {
  return value > 0 ? `+${value}` : String(value);
}
</script>

<style scoped>
.breakdown {
  margin: 4px 0 14px;
  padding: 12px;
  border: 1px solid #2a2a2a;
  background: #060606;
}

h2 {
  margin: 0 0 10px;
  color: #888;
  font-size: 11px;
  font-weight: normal;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.sides {
  display: grid;
  gap: 10px;
}

.side {
  padding: 8px 10px;
  border: 1px solid #1e1e1e;
}

.side.win {
  border-color: #666;
}

.who {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  color: #999;
  font-size: 13px;
}

.side.win .who {
  color: #fff;
}

.who strong {
  margin-left: auto;
  color: #fff;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.who i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.who i.red {
  background: #e23b3b;
}

.who i.blue {
  background: #3c7dff;
}

.math {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 3px;
  color: #aaa;
  font-size: 12px;
}

.math li {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.math .label {
  color: #777;
}

.math .fig {
  color: #ddd;
  font-variant-numeric: tabular-nums;
}

.math .none {
  color: #666;
}

.why {
  margin: 10px 0 0;
  color: #888;
  font-size: 12px;
}
</style>
