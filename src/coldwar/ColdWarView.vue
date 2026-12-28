<template>
  <div class="cw">
    <!-- left rail: the briefing -->
    <aside class="cw-rail" :class="{ 'cw-rail--open': railOpen }">
      <header class="cw-head">
        <div class="cw-brand">
          <span class="cw-brand-dot" :style="{ background: threatColor }"></span>
          <h1>cold war ii</h1>
        </div>
        <p class="cw-sub">
          a live-ish map of the current standoff. hand-written dossiers, machine-fetched headlines,
          and a narrator with opinions.
        </p>
        <div class="cw-threat" :style="{ '--tc': threatColor }">
          <div class="cw-threat-row">
            <span class="cw-threat-label">threat level</span>
            <strong>{{ threat.level }}/5 · {{ threat.label }}</strong>
          </div>
          <div class="cw-threat-bar">
            <span v-for="n in 5" :key="n" :class="{ on: n <= threat.level }"></span>
          </div>
          <p class="cw-threat-note">
            computed from {{ feed.items.length }} headlines in the last 72 hours.
            <span v-if="feed.generatedAt">snapshot {{ agoLabel(feed.generatedAt) }}.</span>
            <span v-else-if="feed.snapshotOk === false">snapshot missing, using live feeds only.</span>
          </p>
        </div>
      </header>

      <nav class="cw-tabs" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :class="{ on: activeTab === tab.id }"
          :aria-selected="activeTab === tab.id"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
          <span v-if="tab.count" class="cw-tab-count">{{ tab.count }}</span>
        </button>
      </nav>

      <div class="cw-scroll">
        <!-- situation: the live feed -->
        <section v-if="activeTab === 'situation'" class="cw-section">
          <p class="cw-lede">
            {{ narrator.open }}
          </p>

          <div class="cw-toolbar">
            <label class="cw-search">
              <input v-model="query" type="search" placeholder="filter headlines…" />
            </label>
            <button type="button" class="cw-btn" :disabled="loading" @click="refresh">
              {{ loading ? "fetching…" : "refresh" }}
            </button>
          </div>

          <p v-if="feedError" class="cw-warn">{{ feedError }}</p>

          <ul class="cw-feed">
            <li
              v-for="(item, index) in filteredItems"
              :key="item.link || item.title + index"
              :class="['cw-item', `sev-${item.severity}`]"
              @mouseenter="hoverItem(item)"
              @mouseleave="hoverItem(null)"
            >
              <div class="cw-item-top">
                <span class="cw-sev" :title="`severity ${item.severity}`"></span>
                <span class="cw-item-source">{{ item.source }}</span>
                <span class="cw-item-age">{{ agoLabel(item.time) }}</span>
              </div>
              <a
                v-if="item.link"
                class="cw-item-title"
                :href="item.link"
                target="_blank"
                rel="noreferrer"
                @click="pingRegion(item)"
              >
                {{ item.title }}
              </a>
              <span v-else class="cw-item-title" @click="pingRegion(item)">{{ item.title }}</span>
              <div class="cw-item-tags">
                <button
                  v-for="region in item.regions"
                  :key="region"
                  type="button"
                  class="cw-tag"
                  @click="focusRegion(region)"
                >
                  {{ regionLabel(region) }}
                </button>
              </div>
            </li>
          </ul>

          <p v-if="!filteredItems.length && !loading" class="cw-empty">
            nothing matching. the world is having a quiet hour, allegedly.
          </p>
        </section>

        <!-- flashpoints -->
        <section v-else-if="activeTab === 'flashpoints'" class="cw-section">
          <p class="cw-lede">every place on this map where the argument is the border, the sea, or the pipeline.</p>
          <ul class="cw-cards">
            <li v-for="point in sortedFlashpoints" :key="point.id" class="cw-card">
              <button type="button" class="cw-card-head" @click="focusRegion(point.id)">
                <span class="cw-card-name">{{ point.name }}</span>
                <span class="cw-pips" :aria-label="`severity ${point.severity}`">
                  <span v-for="n in 5" :key="n" :class="{ on: n <= point.severity }"></span>
                </span>
              </button>
              <p class="cw-card-line">{{ point.line }}</p>
              <p class="cw-card-body">{{ point.blurb }}</p>
              <p class="cw-card-meta">
                hot since {{ point.since }} · {{ hotCount(point.id) }} headlines this week
              </p>
              <ul class="cw-watch">
                <li v-for="w in point.watch" :key="w">{{ w }}</li>
              </ul>
            </li>
          </ul>
        </section>

        <!-- countries -->
        <section v-else-if="activeTab === 'countries'" class="cw-section">
          <p class="cw-lede">
            click a country on the map, or pick one here. the note is hand-written, the second line is the narrator.
          </p>
          <div class="cw-toolbar">
            <label class="cw-search">
              <input v-model="countryQuery" type="search" placeholder="filter countries…" />
            </label>
          </div>
          <ul class="cw-country-list">
            <li
              v-for="entry in filteredCountries"
              :key="entry.code"
              :class="['cw-country', { on: selectedCountry === entry.code }]"
            >
              <button type="button" @click="selectCountry(entry.code)">
                <span class="cw-swatch" :style="{ background: blocOf(entry.code)?.color }"></span>
                <span class="cw-country-name">{{ entry.name }}</span>
                <span class="cw-country-status">{{ statusLabel(entry.status) }}</span>
              </button>
            </li>
          </ul>
        </section>

        <!-- alliances -->
        <section v-else-if="activeTab === 'alliances'" class="cw-section">
          <p class="cw-lede">
            the lines are treaties, deployments, and dependency. dashed lines are arrangements that
            both sides describe differently.
          </p>
          <ul class="cw-cards cw-cards--tight">
            <li v-for="link in ALLIANCES" :key="`${link.from}-${link.to}-${link.label}`" class="cw-link-row">
              <span class="cw-link-kind" :class="`kind-${link.kind}`">{{ link.kind }}</span>
              <span class="cw-link-text">{{ nameOf(link.from) }} → {{ nameOf(link.to) }}</span>
              <span class="cw-link-label">{{ link.label }}</span>
            </li>
          </ul>
          <h3 class="cw-h3">chokepoints</h3>
          <ul class="cw-cards cw-cards--tight">
            <li v-for="point in CHOKEPOINTS" :key="point.name" class="cw-link-row">
              <span class="cw-link-kind kind-choke">{{ point.share }}</span>
              <span class="cw-link-text">{{ point.name }}</span>
              <span class="cw-link-label">{{ point.note }}</span>
            </li>
          </ul>
        </section>

        <!-- econ -->
        <section v-else-if="activeTab === 'econ'" class="cw-section">
          <p class="cw-lede">
            who makes what, who owes whom, and which single product makes a country strategically
            interesting for the first time.
          </p>
          <ul class="cw-cards cw-cards--tight">
            <li v-for="link in ECON_LINKS" :key="`${link.from}-${link.to}-${link.label}`" class="cw-link-row">
              <span class="cw-link-kind" :class="`kind-${link.kind.replace(/\s+/g, '-')}`">{{ link.kind }}</span>
              <span class="cw-link-text">{{ nameOf(link.from) }} → {{ nameOf(link.to) }}</span>
              <span class="cw-link-label">{{ link.label }}</span>
            </li>
          </ul>
        </section>

        <!-- bases -->
        <section v-else-if="activeTab === 'bases'" class="cw-section">
          <p class="cw-lede">
            {{ BASES.length }} installations. the ones on the left are how the west projects; the ones
            on the right are how it does not have to.
          </p>
          <ul class="cw-cards cw-cards--tight">
            <li v-for="site in sortedBases" :key="site.name" class="cw-base-row">
              <button type="button" @click="focusSite(site)">
                <span class="cw-base-name">{{ site.name }}</span>
                <span class="cw-base-operator">{{ site.operator }}</span>
              </button>
              <p class="cw-base-note">{{ site.note }}</p>
            </li>
          </ul>
        </section>

        <!-- stance quiz -->
        <section v-else-if="activeTab === 'stance'" class="cw-section">
          <p class="cw-lede">
            the map has opinions. tell it yours and it will adjust the labels, the colour, and how
            rude it is.
          </p>

          <div class="cw-quiz">
            <div v-for="question in QUESTIONS" :key="question.id" class="cw-q">
              <p>{{ question.text }}</p>
              <div class="cw-q-scale">
                <button
                  v-for="option in scale"
                  :key="option.value"
                  type="button"
                  :class="{ on: answers[question.id] === option.value }"
                  :title="option.label"
                  @click="answers[question.id] = option.value"
                >
                  {{ option.mark }}
                </button>
              </div>
            </div>
          </div>

          <div class="cw-result" v-if="stanceResult.answered">
            <h3>{{ stanceResult.stance.name }}</h3>
            <p class="cw-result-line">{{ stanceResult.stance.line }}</p>
            <p class="cw-result-body">{{ stanceResult.stance.blurb }}</p>
            <p class="cw-result-note">{{ narrator.note }}</p>
            <button type="button" class="cw-btn" @click="applyStance">recolour the map</button>
            <button type="button" class="cw-btn cw-btn--ghost" @click="resetStance">reset</button>
          </div>
          <p v-else class="cw-empty">answer a few. the map stays at its default until you do.</p>
        </section>
      </div>

      <footer class="cw-foot">
        <span>dossiers hand-written, {{ DATA_VERSION }}</span>
        <span v-if="feed.liveSources.length">live: {{ feed.liveSources.join(", ") }}</span>
        <span v-if="feed.proxiedSources.length">via proxy: {{ feed.proxiedSources.join(", ") }}</span>
        <span v-if="feed.snapshotSources.length">{{ feed.snapshotSources.length }} snapshot sources</span>
      </footer>
    </aside>

    <!-- the map -->
    <div class="cw-map-wrap">
      <div ref="mapEl" class="cw-map"></div>

      <div class="cw-map-bar">
        <button type="button" class="cw-rail-toggle" @click="railOpen = !railOpen">
          {{ railOpen ? "hide briefing" : "briefing" }}
        </button>
        <div class="cw-modes">
          <button
            v-for="mode in modes"
            :key="mode.id"
            type="button"
            :class="{ on: mapMode === mode.id }"
            @click="setMapMode(mode.id)"
          >
            {{ mode.label }}
          </button>
        </div>
        <label class="cw-labels">
          <input type="checkbox" :checked="labelsOn" @change="toggleLabels" />
          place names
        </label>
      </div>

      <div v-if="selected" class="cw-dossier">
        <button type="button" class="cw-dossier-close" @click="selected = null" aria-label="close">×</button>
        <h2>{{ selected.name }}</h2>
        <p class="cw-dossier-bloc" :style="{ color: blocOf(selected.code)?.color }">
          {{ blocOf(selected.code)?.name }} · {{ statusLabel(selected.status) }}
        </p>
        <p class="cw-dossier-note">{{ selected.note }}</p>
        <p class="cw-dossier-voice">{{ commentary }}</p>
        <div class="cw-item-tags" v-if="selected.tags?.length">
          <span v-for="tag in selected.tags" :key="tag" class="cw-tag cw-tag--static">{{ tag }}</span>
        </div>
        <p class="cw-dossier-related" v-if="selectedHeadlines.length">
          <strong>in the news</strong>
        </p>
        <ul class="cw-dossier-news" v-if="selectedHeadlines.length">
          <li v-for="item in selectedHeadlines" :key="item.title">
            <a v-if="item.link" :href="item.link" target="_blank" rel="noreferrer">{{ item.title }}</a>
            <span v-else>{{ item.title }}</span>
          </li>
        </ul>
      </div>

      <div class="cw-legend">
        <span v-for="bloc in BLOCS" :key="bloc.id">
          <i :style="{ background: bloc.color }"></i>{{ bloc.short }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from "vue";
import {
  ALLIANCES,
  BASES,
  BLOCS,
  BLOC_BY_ID,
  CHOKEPOINTS,
  COUNTRIES,
  DATA_VERSION,
  ECON_LINKS,
  FLASHPOINTS,
  blocOf,
} from "./situation.js";
import {
  QUESTIONS,
  countByRegion,
  narratorFor,
  scoreStance,
  threatLevel,
} from "./logic.js";
import { agoLabel, loadFeed } from "./feed.js";
import { commentaryFor, statusLabel } from "./commentary.js";
import { createColdWarMap } from "./map.js";

const mapEl = ref(null);
const mapApi = shallowRef(null);
const railOpen = ref(window.innerWidth > 900);
const activeTab = ref("situation");
const mapMode = ref("alignment");
const labelsOn = ref(false);
const query = ref("");
const countryQuery = ref("");
const selectedCountry = ref(null);
const hoveredItem = ref(null);
const loading = ref(false);
const feedError = ref("");
const feed = reactive({
  items: [],
  generatedAt: null,
  snapshotOk: null,
  liveSources: [],
  proxiedSources: [],
  snapshotSources: [],
});

const answers = reactive({});
const appliedStance = ref("atlanticist");
// ADM0_A3 -> real name, filled in once the outline file loads
const countryNames = ref({});

const modes = [
  { id: "alignment", label: "alignment" },
  { id: "bases", label: "bases" },
  { id: "alliances", label: "alliances" },
  { id: "econ", label: "economy" },
];

const scale = [
  { value: -2, mark: "no", label: "strongly disagree" },
  { value: -1, mark: "eh", label: "disagree" },
  { value: 1, mark: "ok", label: "agree" },
  { value: 2, mark: "yes", label: "strongly agree" },
];

const regionCounts = computed(() => countByRegion(feed.items));
const threat = computed(() => threatLevel(feed.items));
const threatColor = computed(() => {
  const level = threat.value.level;
  if (level >= 5) return "#ff2d3f";
  if (level === 4) return "#ff6b2d";
  if (level === 3) return "#ffb020";
  return "#5fd38a";
});

const stanceResult = computed(() => scoreStance(answers));
const narrator = computed(() => narratorFor(appliedStance.value));

const tabs = computed(() => [
  { id: "situation", label: "situation", count: feed.items.length },
  { id: "flashpoints", label: "flashpoints", count: FLASHPOINTS.length },
  { id: "countries", label: "countries", count: Object.keys(COUNTRIES).length },
  { id: "alliances", label: "alliances", count: ALLIANCES.length },
  { id: "econ", label: "economy", count: ECON_LINKS.length },
  { id: "bases", label: "bases", count: BASES.length },
  { id: "stance", label: "your stance", count: 0 },
]);

const filteredItems = computed(() => {
  const needle = query.value.trim().toLowerCase();
  if (!needle) return feed.items;
  return feed.items.filter((item) =>
    `${item.title} ${item.source} ${(item.regions || []).join(" ")}`.toLowerCase().includes(needle),
  );
});

const sortedFlashpoints = computed(() =>
  [...FLASHPOINTS].sort(
    (a, b) => (regionCounts.value[b.id] || 0) - (regionCounts.value[a.id] || 0) || b.severity - a.severity,
  ),
);

const sortedBases = computed(() =>
  [...BASES].sort((a, b) => a.operator.localeCompare(b.operator) || a.name.localeCompare(b.name)),
);

const countriesWithNames = computed(() =>
  Object.entries(COUNTRIES)
    .map(([code, entry]) => ({
      code,
      ...entry,
      name: nameOf(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name)),
);

const filteredCountries = computed(() => {
  const needle = countryQuery.value.trim().toLowerCase();
  const list = countriesWithNames.value;
  if (!needle) return list;
  return list.filter((entry) =>
    `${entry.name} ${entry.code} ${entry.status} ${entry.bloc}`.toLowerCase().includes(needle),
  );
});

const selected = computed(() => {
  if (!selectedCountry.value) return null;
  const entry = COUNTRIES[selectedCountry.value];
  if (!entry) return null;
  return {
    code: selectedCountry.value,
    ...entry,
    name: nameOf(selectedCountry.value),
  };
});

const commentary = computed(() => commentaryFor(selected.value, appliedStance.value));

const selectedHeadlines = computed(() => {
  if (!selected.value) return [];
  const words = [
    selected.value.name,
    ...(selected.value.tags || []),
  ]
    .join(" ")
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 3);

  return feed.items
    .filter((item) => {
      const hay = `${item.title} ${item.summary || ""}`.toLowerCase();
      return words.some((word) => hay.includes(word));
    })
    .slice(0, 4);
});

function nameOf(code) {
  return countryNames.value[code] || COUNTRIES[code]?.displayName || code;
}

function regionLabel(id) {
  return FLASHPOINTS.find((point) => point.id === id)?.name || id;
}

function hotCount(id) {
  return regionCounts.value[id] || 0;
}

function hoverItem(item) {
  hoveredItem.value = item;
}

function pingRegion(item) {
  for (const region of item.regions || []) mapApi.value?.pulse?.(region);
}

function focusRegion(id) {
  mapApi.value?.focusFlashpoint?.(id);
  if (window.innerWidth <= 900) railOpen.value = false;
}

function selectCountry(code) {
  selectedCountry.value = code;
  mapApi.value?.focusCountry?.(code);
  if (window.innerWidth <= 900) railOpen.value = false;
}

function focusSite(site) {
  mapApi.value?.map?.flyTo(site.latlng, 5, { duration: 0.8 });
  if (window.innerWidth <= 900) railOpen.value = false;
}

function setMapMode(mode) {
  mapMode.value = mode;
  mapApi.value?.setMode(mode);
}

function toggleLabels() {
  labelsOn.value = !labelsOn.value;
  mapApi.value?.showLabels(labelsOn.value);
}

function applyStance() {
  appliedStance.value = stanceResult.value.id;
  mapApi.value?.setStance(stanceResult.value.id);
}

function resetStance() {
  for (const key of Object.keys(answers)) delete answers[key];
  appliedStance.value = "atlanticist";
  mapApi.value?.setStance("atlanticist");
}

async function refresh() {
  loading.value = true;
  feedError.value = "";
  try {
    const next = await loadFeed();
    feed.items = next.items;
    feed.generatedAt = next.generatedAt;
    feed.snapshotOk = next.snapshotOk;
    feed.liveSources = next.liveSources;
    feed.proxiedSources = next.proxiedSources || [];
    feed.snapshotSources = next.snapshotSources;
    if (!next.items.length) feedError.value = "no headlines came back. the feeds are having a moment.";
  } catch (error) {
    feedError.value = `could not load headlines: ${error?.message || error}`;
  } finally {
    loading.value = false;
  }
}

let ticker = null;

onMounted(() => {
  mapApi.value = createColdWarMap(mapEl.value, {
    onCountry: (code) => {
      selectedCountry.value = code;
    },
    onFlashpoint: (id) => {
      activeTab.value = "flashpoints";
      mapApi.value?.focusFlashpoint?.(id);
    },
    onShapes: (names) => {
      // the outline file has the real spellings; keep them for the lists
      countryNames.value = names;
    },
  });
  refresh();
  ticker = window.setInterval(() => {
    // keeps the "12 min ago" labels honest without refetching
    feed.items = [...feed.items];
  }, 60000);
});

onBeforeUnmount(() => {
  if (ticker) window.clearInterval(ticker);
  mapApi.value?.destroy?.();
});

watch(railOpen, () => {
  // leaflet needs a nudge when its container changes size
  window.setTimeout(() => mapApi.value?.map?.invalidateSize(), 220);
});

defineExpose({ refresh });
</script>

<style scoped>
.cw {
  display: grid;
  grid-template-columns: minmax(320px, 400px) 1fr;
  height: 100vh;
  background: #06080c;
  color: #e8eef7;
  font-family: "Inter", "Segoe UI", system-ui, sans-serif;
  overflow: hidden;
}

/* ---------- rail ---------- */
.cw-rail {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid #1b2331;
  background: linear-gradient(180deg, #080b11 0%, #05070a 100%);
}

.cw-head {
  padding: 18px 18px 12px;
  border-bottom: 1px solid #151d29;
}

.cw-brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.cw-brand-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  box-shadow: 0 0 12px currentColor;
}

.cw-brand h1 {
  margin: 0;
  font-size: 19px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-weight: 600;
}

.cw-sub {
  margin: 8px 0 14px;
  font-size: 12px;
  line-height: 1.5;
  color: #7d8a9e;
}

.cw-threat {
  border: 1px solid #1e2836;
  border-left: 3px solid var(--tc);
  border-radius: 4px;
  padding: 9px 11px;
  background: #0a0f16;
}

.cw-threat-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.cw-threat-label {
  color: #6f7c90;
}

.cw-threat-row strong {
  color: var(--tc);
  font-size: 12px;
}

.cw-threat-bar {
  display: flex;
  gap: 3px;
  margin: 7px 0 6px;
}

.cw-threat-bar span {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: #1b2431;
}

.cw-threat-bar span.on {
  background: var(--tc);
  box-shadow: 0 0 8px var(--tc);
}

.cw-threat-note {
  margin: 0;
  font-size: 10.5px;
  line-height: 1.45;
  color: #5f6c80;
}

.cw-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 10px 12px;
  border-bottom: 1px solid #151d29;
}

.cw-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  color: #7d8a9e;
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

.cw-tabs button:hover {
  color: #cfd9e6;
  background: #0e141d;
}

.cw-tabs button.on {
  color: #eaf2ff;
  border-color: #2a3a52;
  background: #111a26;
}

.cw-tab-count {
  font-size: 9.5px;
  padding: 0 4px;
  border-radius: 6px;
  background: #1b2634;
  color: #8b99ad;
}

.cw-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 20px;
  scrollbar-width: thin;
}

.cw-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cw-lede {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: #8b99ad;
}

.cw-toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
}

.cw-search {
  flex: 1;
}

.cw-search input {
  width: 100%;
  padding: 6px 9px;
  border: 1px solid #1e2836;
  border-radius: 3px;
  background: #0a0f16;
  color: #dbe5f1;
  font-size: 12px;
  font-family: inherit;
}

.cw-search input:focus {
  outline: none;
  border-color: #2f4a6b;
}

.cw-btn {
  padding: 6px 11px;
  border: 1px solid #2a3a52;
  border-radius: 3px;
  background: #111a26;
  color: #cfd9e6;
  font-size: 11px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;
}

.cw-btn:hover:not(:disabled) {
  background: #16222f;
  border-color: #3b557a;
}

.cw-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.cw-btn--ghost {
  background: transparent;
}

.cw-warn {
  margin: 0;
  padding: 7px 9px;
  border-radius: 3px;
  background: #2a1216;
  border: 1px solid #5c2027;
  color: #ff9aa2;
  font-size: 11.5px;
}

/* ---------- feed ---------- */
.cw-feed {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.cw-item {
  padding: 9px 10px;
  border-left: 2px solid #22303f;
  background: #080d13;
  cursor: default;
}

.cw-item:hover {
  background: #0d141d;
  border-left-color: #3d5a7a;
}

.cw-item.sev-4 {
  border-left-color: #a8461f;
}

.cw-item.sev-5 {
  border-left-color: #a81f2b;
}

.cw-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 9.5px;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #66738a;
}

.cw-sev {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #3a4a5e;
}

.sev-3 .cw-sev {
  background: #ffb020;
}

.sev-4 .cw-sev {
  background: #ff6b2d;
}

.sev-5 .cw-sev {
  background: #ff2d3f;
}

.cw-item-source {
  color: #7d8a9e;
}

.cw-item-age {
  margin-left: auto;
}

.cw-item-title {
  display: block;
  margin: 4px 0 5px;
  font-size: 12.5px;
  line-height: 1.42;
  color: #dce6f2;
  text-decoration: none;
  cursor: pointer;
}

.cw-item-title:hover {
  color: #ffffff;
  text-decoration: underline;
  text-decoration-color: #3b557a;
}

.cw-item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.cw-tag {
  padding: 1px 6px;
  border: 1px solid #22303f;
  border-radius: 8px;
  background: transparent;
  color: #7d8a9e;
  font-size: 9.5px;
  letter-spacing: 0.05em;
  cursor: pointer;
  font-family: inherit;
}

.cw-tag:hover {
  border-color: #3b557a;
  color: #cfd9e6;
}

.cw-tag--static {
  cursor: default;
}

.cw-empty {
  margin: 0;
  font-size: 12px;
  color: #5f6c80;
  font-style: italic;
}

/* ---------- cards ---------- */
.cw-cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.cw-card {
  border: 1px solid #18212e;
  border-radius: 4px;
  padding: 10px 11px;
  background: #080d13;
}

.cw-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: #eaf2ff;
  cursor: pointer;
  font-family: inherit;
}

.cw-card-name {
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.cw-card-head:hover .cw-card-name {
  color: #8ad8ff;
}

.cw-pips {
  display: inline-flex;
  gap: 2px;
}

.cw-pips span {
  width: 4px;
  height: 9px;
  background: #22303f;
}

.cw-pips span.on {
  background: #ff6b2d;
}

.cw-card-line {
  margin: 5px 0 0;
  font-size: 11.5px;
  color: #8b99ad;
  font-style: italic;
}

.cw-card-body {
  margin: 7px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: #c2cede;
}

.cw-card-meta {
  margin: 7px 0 0;
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #5f6c80;
}

.cw-watch {
  margin: 7px 0 0;
  padding-left: 15px;
  font-size: 11px;
  line-height: 1.5;
  color: #7d8a9e;
}

.cw-cards--tight {
  gap: 2px;
}

.cw-link-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 8px;
  padding: 6px 8px;
  border-left: 2px solid #1b2634;
  background: #080d13;
  font-size: 11.5px;
}

.cw-link-kind {
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 1px 5px;
  border-radius: 2px;
  background: #16222f;
  color: #8b99ad;
  align-self: center;
}

.cw-link-kind.kind-axis {
  background: #2a1216;
  color: #ff9aa2;
}

.cw-link-kind.kind-nato,
.cw-link-kind.kind-bilateral,
.cw-link-kind.kind-aukus,
.cw-link-kind.kind-quad {
  background: #101f33;
  color: #8ac4ff;
}

.cw-link-kind.kind-choke {
  background: #2a2410;
  color: #ffd85a;
}

.cw-link-text {
  color: #dbe5f1;
}

.cw-link-label {
  grid-column: 2;
  color: #66738a;
  font-size: 10.5px;
}

.cw-h3 {
  margin: 6px 0 0;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #6f7c90;
}

.cw-base-row {
  padding: 7px 8px;
  border-left: 2px solid #1b2634;
  background: #080d13;
}

.cw-base-row button {
  display: flex;
  width: 100%;
  justify-content: space-between;
  padding: 0;
  border: 0;
  background: transparent;
  color: #dbe5f1;
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
}

.cw-base-row button:hover {
  color: #8ad8ff;
}

.cw-base-operator {
  font-size: 9.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #66738a;
}

.cw-base-note {
  margin: 3px 0 0;
  font-size: 11px;
  line-height: 1.45;
  color: #7d8a9e;
}

/* ---------- country list ---------- */
.cw-country-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.cw-country button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  border: 0;
  border-left: 2px solid transparent;
  background: #080d13;
  color: #c2cede;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
}

.cw-country button:hover {
  background: #0d141d;
  color: #eaf2ff;
}

.cw-country.on button {
  border-left-color: #8ad8ff;
  background: #101a26;
}

.cw-swatch {
  width: 8px;
  height: 8px;
  border-radius: 1px;
  flex: none;
}

.cw-country-name {
  flex: 1;
}

.cw-country-status {
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #5f6c80;
}

/* ---------- quiz ---------- */
.cw-quiz {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.cw-q p {
  margin: 0 0 6px;
  font-size: 12px;
  line-height: 1.45;
  color: #c2cede;
}

.cw-q-scale {
  display: flex;
  gap: 3px;
}

.cw-q-scale button {
  flex: 1;
  padding: 4px 0;
  border: 1px solid #1e2836;
  border-radius: 3px;
  background: #0a0f16;
  color: #6f7c90;
  font-size: 10.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;
}

.cw-q-scale button:hover {
  border-color: #3b557a;
  color: #cfd9e6;
}

.cw-q-scale button.on {
  border-color: #4d9dff;
  background: #101f33;
  color: #8ac4ff;
}

.cw-result {
  border: 1px solid #1e2836;
  border-left: 3px solid #4d9dff;
  border-radius: 4px;
  padding: 11px 12px;
  background: #0a0f16;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.cw-result h3 {
  margin: 0;
  font-size: 14px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cw-result-line {
  margin: 0;
  font-size: 12px;
  font-style: italic;
  color: #8ad8ff;
}

.cw-result-body,
.cw-result-note {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: #8b99ad;
}

.cw-result-note {
  color: #5f6c80;
}

.cw-result .cw-btn {
  align-self: flex-start;
}

/* ---------- footer ---------- */
.cw-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 16px;
  border-top: 1px solid #151d29;
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #4d5768;
}

/* ---------- map ---------- */
.cw-map-wrap {
  position: relative;
  min-width: 0;
  background: #05070a;
}

.cw-map {
  position: absolute;
  inset: 0;
  background: #05070a;
}

.cw-map-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 500;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.cw-map-bar > * {
  pointer-events: auto;
}

.cw-rail-toggle {
  display: none;
  padding: 6px 10px;
  border: 1px solid #2a3a52;
  border-radius: 3px;
  background: rgba(8, 13, 19, 0.92);
  color: #cfd9e6;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  backdrop-filter: blur(6px);
  font-family: inherit;
}

.cw-modes {
  display: flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid #1e2836;
  border-radius: 4px;
  background: rgba(8, 13, 19, 0.92);
  backdrop-filter: blur(6px);
}

.cw-modes button {
  padding: 4px 9px;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: #7d8a9e;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;
}

.cw-modes button:hover {
  color: #cfd9e6;
}

.cw-modes button.on {
  background: #16222f;
  color: #8ad8ff;
}

.cw-labels {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: 1px solid #1e2836;
  border-radius: 4px;
  background: rgba(8, 13, 19, 0.92);
  color: #7d8a9e;
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  backdrop-filter: blur(6px);
}

.cw-legend {
  position: absolute;
  bottom: 12px;
  left: 12px;
  z-index: 500;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 6px 10px;
  border: 1px solid #1e2836;
  border-radius: 4px;
  background: rgba(8, 13, 19, 0.92);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #8b99ad;
  backdrop-filter: blur(6px);
}

.cw-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cw-legend i {
  width: 8px;
  height: 8px;
  border-radius: 1px;
}

.cw-dossier {
  position: absolute;
  bottom: 12px;
  right: 12px;
  z-index: 600;
  width: min(330px, calc(100% - 24px));
  max-height: 58vh;
  overflow-y: auto;
  padding: 13px 14px;
  border: 1px solid #22303f;
  border-radius: 5px;
  background: rgba(6, 9, 13, 0.96);
  backdrop-filter: blur(10px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6);
}

.cw-dossier h2 {
  margin: 0 24px 3px 0;
  font-size: 16px;
  letter-spacing: 0.03em;
}

.cw-dossier-close {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 22px;
  height: 22px;
  border: 1px solid #22303f;
  border-radius: 3px;
  background: transparent;
  color: #8b99ad;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  font-family: inherit;
}

.cw-dossier-close:hover {
  color: #fff;
  border-color: #3b557a;
}

.cw-dossier-bloc {
  margin: 0 0 8px;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cw-dossier-note {
  margin: 0 0 7px;
  font-size: 12px;
  line-height: 1.55;
  color: #c2cede;
}

.cw-dossier-voice {
  margin: 0 0 8px;
  padding-left: 8px;
  border-left: 2px solid #22303f;
  font-size: 11.5px;
  line-height: 1.5;
  color: #7d8a9e;
  font-style: italic;
}

.cw-dossier-related {
  margin: 9px 0 3px;
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #5f6c80;
}

.cw-dossier-news {
  margin: 0;
  padding-left: 15px;
  font-size: 11px;
  line-height: 1.5;
  color: #8b99ad;
}

.cw-dossier-news a {
  color: #8b99ad;
  text-decoration: none;
}

.cw-dossier-news a:hover {
  color: #fff;
  text-decoration: underline;
}

/* leaflet bits */
:deep(.leaflet-container) {
  background: #05070a;
  font-family: inherit;
}

:deep(.cw-tooltip) {
  background: rgba(6, 9, 13, 0.96);
  border: 1px solid #22303f;
  border-radius: 3px;
  color: #dbe5f1;
  font-size: 11px;
  padding: 5px 8px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.6);
}

:deep(.cw-tooltip::before) {
  border-top-color: #22303f;
}

:deep(.cw-tt-muted) {
  color: #7d8a9e;
  font-size: 10px;
}

:deep(.cw-tt-bloc) {
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

:deep(.cw-pulse) {
  animation: cw-pulse 1.6s ease-out forwards;
}

@keyframes cw-pulse {
  from {
    opacity: 0.95;
    transform: scale(0.6);
  }
  to {
    opacity: 0;
    transform: scale(2.6);
  }
}

:deep(.leaflet-control-attribution) {
  background: rgba(6, 9, 13, 0.8);
  color: #4d5768;
  font-size: 9px;
}

:deep(.leaflet-control-attribution a) {
  color: #6f7c90;
}

:deep(.leaflet-bar a) {
  background: #0a0f16;
  border-color: #1e2836;
  color: #cfd9e6;
}

:deep(.leaflet-bar a:hover) {
  background: #16222f;
}

/* ---------- small screens ---------- */
@media (max-width: 900px) {
  .cw {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr;
  }

  .cw-rail {
    position: absolute;
    z-index: 700;
    inset: 0 0 0 0;
    width: 100%;
    transform: translateY(100%);
    transition: transform 0.24s ease;
    border-right: 0;
    border-top: 1px solid #1b2331;
  }

  .cw-rail--open {
    transform: translateY(0);
  }

  .cw-map-wrap {
    grid-column: 1;
  }

  .cw-rail-toggle {
    display: inline-block;
  }

  .cw-dossier {
    bottom: auto;
    top: 58px;
    max-height: 42vh;
  }

  .cw-legend {
    font-size: 9px;
    gap: 7px;
  }
}
</style>
