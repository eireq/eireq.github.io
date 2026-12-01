<template>
  <main class="periodic">
    <div class="topbar">
      <div>
        <h1>{{ t("periodic.title") }}</h1>
        <p class="intro">{{ t("periodic.intro") }}</p>
      </div>
      <input
        v-model="query"
        class="search"
        type="search"
        :placeholder="t('periodic.search')"
        :aria-label="t('periodic.search')"
        autocomplete="off"
        @keydown.escape="query = ''"
      />
    </div>

    <div class="legend" role="group" :aria-label="t('periodic.category')">
      <button
        v-for="id in categoryIds"
        :key="id"
        type="button"
        :aria-pressed="activeCategory === id ? 'true' : 'false'"
        @click="toggleCategory(id)"
      >
        <span class="swatch" :style="{ background: categories[id].color }" />
        {{ catLabel(id) }}
      </button>
    </div>

    <p class="states">
      <span><i class="phase liquid" /> {{ t("periodic.liquid") }}</span>
      <span><i class="phase gas" /> {{ t("periodic.gas") }}</span>
      <span>{{ t("periodic.solidHint") }}</span>
      <span class="rad-key">
        <svg class="rad" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="2.15" />
          <path d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z" />
          <path
            d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
            transform="rotate(120 12 12)"
          />
          <path
            d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
            transform="rotate(240 12 12)"
          />
        </svg>
        {{ t("periodic.radioactive") }}
      </span>
    </p>

    <p v-if="filtering && matchCount === 0" class="none">{{ t("periodic.none") }}</p>

    <div class="scroll">
      <div class="board" :style="boardStyle">
        <div class="head" :style="{ gridRow: 1, gridColumn: 1 }" />
        <div
          v-for="group in table.groups"
          :key="`g${group}`"
          class="head"
          :style="{ gridRow: 1, gridColumn: group + 1 }"
        >
          {{ group }}
        </div>
        <div
          v-for="period in table.periods"
          :key="`p${period}`"
          class="head"
          :style="{ gridRow: period + 1, gridColumn: 1 }"
        >
          {{ period }}
        </div>
        <div
          v-if="table.rows.length"
          class="break"
          :style="{ gridRow: table.periods.length + 2, gridColumn: '1 / -1' }"
        />
        <div
          v-for="(row, index) in table.rows"
          :key="row.id"
          class="head"
          :style="{ gridRow: table.periods.length + 3 + index, gridColumn: 1 }"
        >
          {{ row.mark || "·" }}
        </div>

        <PeriodicCell
          v-for="spot in spots"
          :key="spot.element.z"
          :ref="(node) => bindCell(spot.element.z, node)"
          :element="spot.element"
          :selected="selected?.z === spot.element.z"
          :dim="!matches(spot.element)"
          :mark="table.marks.get(spot.element.z) || ''"
          :style="{ gridRow: spot.row, gridColumn: spot.column }"
          @select="choose(spot.element)"
          @move="move(spot.element, $event)"
        />
      </div>
    </div>

    <p v-if="table.rows.length" class="caption">
      <span v-for="row in table.rows" :key="row.id">
        {{ row.mark || "·" }} {{ seriesLabel(row) }}
      </span>
    </p>

    <div v-if="table.unplaced.length" class="loose">
      <p>{{ t("periodic.unplaced") }}</p>
      <div class="loose-row">
        <div v-for="element in table.unplaced" :key="element.z" class="loose-slot">
          <PeriodicCell
            :element="element"
            :selected="selected?.z === element.z"
            :dim="!matches(element)"
            @select="choose(element)"
          />
        </div>
      </div>
    </div>

    <article v-if="selected" class="detail">
      <div
        class="tile"
        :style="{ background: selectedCat.color, color: selectedCat.ink }"
      >
        <span class="tile-z">{{ selected.z }}</span>
        <span class="tile-symbol">{{ selected.symbol }}</span>
        <span class="tile-mass">{{ selected.mass }}</span>
      </div>
      <div class="detail-body">
        <h2>
          {{ elementName(selected) }}
          <svg
            v-if="selectedRadioactive"
            class="rad rad-lg"
            viewBox="0 0 24 24"
            :aria-label="t('periodic.radioactive')"
          >
            <circle cx="12" cy="12" r="2.15" />
            <path d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z" />
            <path
              d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
              transform="rotate(120 12 12)"
            />
            <path
              d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
              transform="rotate(240 12 12)"
            />
          </svg>
        </h2>
        <p class="kicker">{{ catLabel(selected.category) }}</p>
        <dl>
          <div>
            <dt>{{ t("periodic.number") }}</dt>
            <dd>{{ selected.z }}</dd>
          </div>
          <div>
            <dt>{{ t("periodic.mass") }}</dt>
            <dd>
              {{ selected.mass }}
              <small v-if="String(selected.mass).includes('[')">{{ t("periodic.massNote") }}</small>
            </dd>
          </div>
          <div>
            <dt>{{ t("periodic.state") }}</dt>
            <dd>{{ stateLabel(selected.state) }}</dd>
          </div>
          <div>
            <dt>{{ t("periodic.period") }}</dt>
            <dd>{{ selected.period || "—" }}</dd>
          </div>
          <div>
            <dt>{{ t("periodic.group") }}</dt>
            <dd>{{ selected.group || "—" }}</dd>
          </div>
          <div>
            <dt>{{ t("periodic.block") }}</dt>
            <dd>{{ selectedBlock ? `${selectedBlock}-block` : "—" }}</dd>
          </div>
          <div v-if="selected.series">
            <dt>{{ t("periodic.row") }}</dt>
            <dd>{{ seriesLabel({ id: selected.series, label: selected.series }) }}</dd>
          </div>
          <div>
            <dt>{{ t("periodic.radioactive") }}</dt>
            <dd>{{ selectedRadioactive ? t("periodic.yes") : t("periodic.no") }}</dd>
          </div>
          <div v-if="selected.config" class="config-row">
            <dt>
              {{ t("periodic.config") }}
              <template v-if="selected.predicted"> · {{ t("periodic.predicted") }}</template>
            </dt>
            <dd class="config">
              <template v-for="(piece, index) in configPieces(selected.config)" :key="index">
                {{ piece.text }}<sup v-if="piece.sup">{{ piece.sup }}</sup>
              </template>
            </dd>
          </div>
        </dl>
      </div>
    </article>
    <p v-else class="hint">{{ t("periodic.hint") }}</p>
  </main>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PeriodicCell from "../components/PeriodicCell.vue";
import {
  blockOf,
  buildTable,
  categories,
  cellSpots,
  elements,
  isRadioactive,
} from "../data/elements.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const table = buildTable();
const spots = cellSpots(table);
const spotByZ = new Map(spots.map((spot) => [spot.element.z, spot]));
const categoryIds = Object.keys(categories);

const query = ref("");
const activeCategory = ref("");
const selectedZ = ref(numberFromQuery(route.query.z));
const cells = new Map();

const selected = computed(
  () => elements.find((element) => element.z === selectedZ.value) || null,
);
const selectedCat = computed(() =>
  selected.value ? categories[selected.value.category] || categories.unknown : categories.unknown,
);
const selectedBlock = computed(() => (selected.value ? blockOf(selected.value) : ""));
const selectedRadioactive = computed(() =>
  selected.value ? isRadioactive(selected.value) : false,
);
const filtering = computed(() => query.value.trim() !== "" || activeCategory.value !== "");
const matchCount = computed(() => elements.filter((element) => matches(element)).length);

const boardStyle = {
  gridTemplateColumns: `28px repeat(${table.groups.length}, minmax(62px, 1fr))`,
  gridTemplateRows: templateRows(table),
};

watch(
  () => route.query.z,
  (value) => {
    selectedZ.value = numberFromQuery(value);
  },
);

onMounted(() => {
  if (selected.value) focusElement(selected.value, true);
});

function numberFromQuery(value) {
  const z = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(z) ? z : null;
}

function templateRows(source) {
  const rows = ["20px", ...source.periods.map(() => "minmax(74px, auto)")];
  if (source.rows.length) {
    rows.push("14px");
    for (let index = 0; index < source.rows.length; index += 1) {
      rows.push("minmax(74px, auto)");
    }
  }
  return rows.join(" ");
}

function elementName(element) {
  const key = `periodic.names.${element.symbol}`;
  const value = t(key);
  return value === key ? element.name : value;
}

function catLabel(id) {
  const key = `periodic.cat.${id}`;
  const value = t(key);
  return value === key ? id : value;
}

function seriesLabel(row) {
  const key = `periodic.series.${row.id}`;
  const value = t(key);
  return value === key ? row.label : value;
}

function stateLabel(state) {
  if (state === "solid") return t("periodic.solid");
  if (state === "liquid") return t("periodic.liquid");
  if (state === "gas") return t("periodic.gas");
  return t("periodic.unknown");
}

function matches(element) {
  if (activeCategory.value && element.category !== activeCategory.value) return false;
  const q = query.value.trim().toLowerCase();
  if (!q) return true;
  if (/^\d+$/.test(q)) return String(element.z).startsWith(q);
  const local = elementName(element).toLowerCase();
  return (
    local.includes(q) ||
    element.name.toLowerCase().includes(q) ||
    element.symbol.toLowerCase().includes(q)
  );
}

function toggleCategory(id) {
  activeCategory.value = activeCategory.value === id ? "" : id;
}

function bindCell(z, node) {
  if (node) cells.set(z, node);
  else cells.delete(z);
}

function choose(element) {
  selectedZ.value = element.z;
  const next = String(element.z);
  if (String(route.query.z || "") === next) return;
  router.replace({ query: { ...route.query, z: next } });
}

function focusElement(element, scroll) {
  const node = cells.get(element.z)?.$el;
  if (!node) return;
  node.focus({ preventScroll: true });
  if (scroll) node.scrollIntoView({ inline: "nearest", block: "nearest" });
}

const steps = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
};

function move(element, key) {
  const spot = spotByZ.get(element.z);
  const step = steps[key];
  if (!spot || !step) return;
  let row = spot.row + step[0];
  let column = spot.column + step[1];
  const limit = 40;
  for (let hop = 0; hop < limit; hop += 1) {
    const next = spots.find((item) => item.row === row && item.column === column);
    if (next) {
      choose(next.element);
      focusElement(next.element, true);
      return;
    }
    row += step[0];
    column += step[1];
    if (row < 2 || column < 2 || row > 80 || column > 80) return;
  }
}

function configPieces(config) {
  return String(config)
    .split(/(\s+)/)
    .filter(Boolean)
    .map((token) => {
      if (/^\s+$/.test(token)) return { text: " " };
      const match = token.match(/^(\[[^\]]+\]|\d*[spdfg])(\d+)$/);
      if (!match) return { text: token };
      return { text: match[1], sup: match[2] };
    });
}
</script>

<style scoped>
.periodic {
  align-items: stretch;
  justify-content: flex-start;
  width: 100%;
  max-width: 1480px;
  margin: 0 auto;
  padding: 56px 22px 80px;
}

h1 {
  font-size: clamp(42px, 6vw, 68px);
  line-height: 0.95;
  margin: 0 0 12px;
  letter-spacing: -3px;
}

.intro,
.hint,
.none,
.caption,
.loose p,
.kicker,
dt,
small {
  color: #888;
}

.intro {
  margin: 0;
  max-width: 560px;
  font-size: 17px;
  line-height: 1.5;
}

.topbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 22px;
}

.search {
  width: min(320px, 100%);
  padding: 10px 12px;
  border: 1px solid #333;
  background: #000;
  color: #fff;
  font: inherit;
  font-size: 15px;
}

.search::placeholder {
  color: #666;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 4px;
  margin-bottom: 8px;
}

.legend button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #bbb;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.legend button[aria-pressed="true"] {
  border-color: #fff;
  color: #fff;
}

.swatch {
  width: 12px;
  height: 12px;
  flex: none;
}

.states,
.caption {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 0 0 16px;
  color: #888;
  font-size: 13px;
}

.states span,
.rad-key {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.phase {
  width: 8px;
  height: 8px;
  border: 1.5px solid #ccc;
  border-radius: 50%;
  display: inline-block;
}

.phase.liquid {
  background: #ccc;
}

.rad {
  width: 12px;
  height: 12px;
  fill: #ccc;
}

.rad-lg {
  width: 16px;
  height: 16px;
  margin-left: 8px;
  fill: currentColor;
  vertical-align: -2px;
}

.none {
  margin: 0 0 10px;
}

.scroll {
  overflow-x: auto;
  padding: 3px;
}

.board {
  display: grid;
  gap: 3px;
  width: max-content;
  min-width: 100%;
}

.head {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
  font-size: 11px;
}

.caption {
  margin-top: 10px;
}

.loose {
  margin-top: 18px;
}

.loose-row {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}

.loose-slot {
  width: 78px;
  height: 82px;
}

.hint {
  margin: 18px 0 0;
}

.detail {
  display: flex;
  gap: 22px;
  align-items: stretch;
  margin-top: 22px;
  padding: 18px;
  border: 1px solid #222;
}

.tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 116px;
  min-height: 124px;
  flex: none;
  padding: 10px 12px 12px;
}

.tile-z,
.tile-mass {
  font-size: 13px;
  font-weight: 700;
}

.tile-symbol {
  font-size: 46px;
  font-weight: 700;
  letter-spacing: -2px;
  line-height: 0.9;
}

.detail h2 {
  margin: 0;
  font-size: clamp(28px, 4vw, 36px);
  letter-spacing: -1px;
  line-height: 1;
}

.kicker {
  margin: 6px 0 0;
  font-size: 14px;
}

dl {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 26px;
  margin: 16px 0 0;
}

dd {
  margin: 2px 0 0;
  font-size: 16px;
}

dt {
  font-size: 12px;
}

small {
  display: block;
  margin-top: 2px;
  font-size: 12px;
}

.config {
  font-variant-numeric: tabular-nums;
}

.config sup {
  font-size: 0.72em;
}

@media (max-width: 800px) {
  .periodic {
    padding: 40px 14px 64px;
  }

  .topbar {
    flex-direction: column;
    align-items: stretch;
  }

  .search {
    width: 100%;
  }

  h1 {
    letter-spacing: -2px;
  }

  .detail {
    flex-direction: column;
  }

  .tile {
    width: 100%;
    min-height: 0;
    flex-direction: row;
    align-items: center;
    gap: 16px;
  }

  .tile-symbol {
    font-size: 40px;
  }
}
</style>
