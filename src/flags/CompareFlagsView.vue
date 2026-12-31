<template>
  <main class="compare-page">
    <h1>{{ t("compare.title") }}</h1>
    <p class="intro">{{ t("compare.intro") }}</p>

    <p v-if="!ready" class="status">{{ t("compare.loading") }}</p>

    <template v-else>
      <div class="pickers">
        <label>
          <span>{{ t("compare.left") }}</span>
          <input
            v-model="leftQuery"
            type="search"
            :placeholder="t('compare.search')"
            autocomplete="off"
            list="compare-left-options"
          />
          <datalist id="compare-left-options">
            <option
              v-for="flag in leftOptions"
              :key="flag.name + flag.svgUrl"
              :value="flagLabel(flag)"
            />
          </datalist>
        </label>

        <label>
          <span>{{ t("compare.right") }}</span>
          <input
            v-model="rightQuery"
            type="search"
            :placeholder="t('compare.search')"
            autocomplete="off"
            list="compare-right-options"
          />
          <datalist id="compare-right-options">
            <option
              v-for="flag in rightOptions"
              :key="flag.name + flag.svgUrl"
              :value="flagLabel(flag)"
            />
          </datalist>
        </label>
      </div>

      <div class="compare-grid">
        <article v-for="side in sides" :key="side.key" class="compare-card">
          <template v-if="side.flag">
            <img
              :src="side.image"
              :alt="side.flag.name"
              @error="side.imageFailed = true"
            />
            <h2>
              <RouterLink :to="flagRoute(side.flag)">{{
                shortName(side.flag)
              }}</RouterLink>
            </h2>
            <dl>
              <div>
                <dt>{{ t("compare.category") }}</dt>
                <dd>{{ displayCategory(side.flag) }}</dd>
              </div>
              <div>
                <dt>{{ t("compare.adopted") }}</dt>
                <dd>{{ formatDate(side.flag.adoptionDate) }}</dd>
              </div>
              <div>
                <dt>{{ t("compare.proportions") }}</dt>
                <dd>
                  {{ side.proportions || side.flag.proportions || "—" }}
                </dd>
              </div>
              <div>
                <dt>{{ t("compare.colors") }}</dt>
                <dd>
                  <div v-if="side.colors.length" class="swatches">
                    <span
                      v-for="hex in side.colors"
                      :key="hex"
                      class="swatch"
                      :style="{ background: hex }"
                      :title="hex"
                    ></span>
                    <code>{{ side.colors.join(", ") }}</code>
                  </div>
                  <span v-else-if="side.loading">…</span>
                  <span v-else>—</span>
                </dd>
              </div>
            </dl>
            <p class="find-row">
              <button
                type="button"
                class="find-button"
                :disabled="!otherSideFilled(side.key)"
                :title="t('compare.findSimilarHint')"
                @click="findSimilar(side.key)"
              >
                {{ t("compare.findSimilar") }}
              </button>
            </p>
          </template>
          <p v-else class="empty">{{ t("compare.pickPrompt") }}</p>
        </article>
      </div>

      <p v-if="notice" class="notice" role="status">{{ notice }}</p>

      <section v-if="breakdown" class="breakdown" :aria-label="t('compare.breakdown')">
        <h2>{{ t("compare.breakdown") }}</h2>
        <p v-if="breakdown.same" class="similarity">{{ t("compare.sameFlag") }}</p>
        <template v-else>
          <p class="score-line">
            <strong>{{ breakdown.total }}</strong>
            <span class="score-max">/ {{ breakdown.max }}</span>
            <span class="score-label">{{ t("compare.similarity") }}</span>
          </p>
          <ul class="parts">
            <li
              v-for="part in breakdown.parts"
              :key="part.key"
              :class="['part', { 'part--on': part.points > 0 }]"
            >
              <span class="part-label">{{ partLabel(part.key) }}</span>
              <span class="part-bar" aria-hidden="true">
                <span :style="{ width: partWidth(part) }"></span>
              </span>
              <span class="part-points">{{ part.points }} / {{ part.max }}</span>
              <span v-if="part.facts.length" class="part-facts">{{
                part.facts.join(" · ")
              }}</span>
            </li>
          </ul>
        </template>
      </section>

      <section
        v-if="breakdown && !breakdown.same"
        class="palette-overlay"
        :aria-label="t('compare.palette')"
      >
        <h2>{{ t("compare.palette") }}</h2>
        <p v-if="paletteLoading" class="status">{{ t("compare.paletteLoading") }}</p>
        <p v-else-if="!overlayHasColors" class="status">
          {{ t("compare.paletteEmpty") }}
        </p>
        <template v-else>
          <div class="overlay-group">
            <h3>{{ t("compare.paletteMatched") }}</h3>
            <ul v-if="breakdown.overlay.pairs.length" class="pair-list">
              <li
                v-for="pair in breakdown.overlay.pairs"
                :key="pair.source + pair.candidate"
                class="pair"
              >
                <span
                  class="swatch swatch--pair"
                  :style="{ background: pair.source }"
                  :title="pair.source"
                ></span>
                <span class="pair-mark">=</span>
                <span
                  class="swatch swatch--pair"
                  :style="{ background: pair.candidate }"
                  :title="pair.candidate"
                ></span>
              </li>
            </ul>
            <p v-else class="status">{{ t("compare.paletteNone") }}</p>
          </div>

          <div class="overlay-group">
            <h3>{{ t("compare.paletteOnlyLeft") }}</h3>
            <ul v-if="breakdown.overlay.onlySource.length" class="pair-list">
              <li v-for="hex in breakdown.overlay.onlySource" :key="hex" class="pair">
                <span
                  class="swatch swatch--pair"
                  :style="{ background: hex }"
                  :title="hex"
                ></span>
                <code>{{ hex }}</code>
              </li>
            </ul>
            <p v-else class="status">{{ t("compare.paletteNone") }}</p>
          </div>

          <div class="overlay-group">
            <h3>{{ t("compare.paletteOnlyRight") }}</h3>
            <ul v-if="breakdown.overlay.onlyCandidate.length" class="pair-list">
              <li
                v-for="hex in breakdown.overlay.onlyCandidate"
                :key="hex"
                class="pair"
              >
                <span
                  class="swatch swatch--pair"
                  :style="{ background: hex }"
                  :title="hex"
                ></span>
                <code>{{ hex }}</code>
              </li>
            </ul>
            <p v-else class="status">{{ t("compare.paletteNone") }}</p>
          </div>
        </template>
      </section>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  displayCategory,
  loadFlags,
  flagSlug,
  shortName,
} from "@/flags/flags.js";
import { cachedFlagImageUrl } from "@/shared/flagImageCache.js";
import {
  nextSimilarFlag,
  similarityBreakdown,
} from "@/flags/flagSimilarity.js";
import { extractSvgMeta } from "@/flags/wikipedia.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const flags = ref([]);
const ready = ref(false);
const leftQuery = ref("");
const rightQuery = ref("");
const notice = ref("");
const leftMeta = reactive({
  colors: [],
  proportions: null,
  loading: false,
  image: "",
  forName: "",
});
const rightMeta = reactive({
  colors: [],
  proportions: null,
  loading: false,
  image: "",
  forName: "",
});

// what "find similar" has already offered for each side, so clicking it twice
// walks down the ranking instead of reloading the same flag
const offered = reactive({ left: [], right: [] });

onMounted(async () => {
  flags.value = await loadFlags();
  ready.value = true;
  if (typeof route.query.a === "string") leftQuery.value = route.query.a;
  if (typeof route.query.b === "string") rightQuery.value = route.query.b;
});

const nameCounts = computed(() => {
  const counts = new Map();
  for (const flag of flags.value) {
    const name = shortName(flag);
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return counts;
});

function flagLabel(flag) {
  const name = shortName(flag);
  if ((nameCounts.value.get(name) || 0) < 2) return name;
  return `${name} · ${flag.category}`;
}

function matchFlag(query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return null;
  const labeled = flags.value.find((flag) => flagLabel(flag).toLowerCase() === needle);
  if (labeled) return labeled;
  const exact = flags.value.filter((flag) => shortName(flag).toLowerCase() === needle);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return exact.find((flag) => flag.category === "Country") || exact[0];
  const partial = flags.value.filter((flag) => shortName(flag).toLowerCase().includes(needle));
  return partial.length === 1 ? partial[0] : null;
}

const leftFlag = computed(() => matchFlag(leftQuery.value));
const rightFlag = computed(() => matchFlag(rightQuery.value));

const leftOptions = computed(() =>
    flags.value
    .filter((flag) =>
      flagLabel(flag)
        .toLowerCase()
        .includes(leftQuery.value.trim().toLowerCase()),
    )
    .slice(0, 40),
);

const rightOptions = computed(() =>
    flags.value
    .filter((flag) =>
      flagLabel(flag)
        .toLowerCase()
        .includes(rightQuery.value.trim().toLowerCase()),
    )
    .slice(0, 40),
);

const sides = computed(() => [
  {
    key: "left",
    flag: leftFlag.value,
    colors: leftMeta.colors,
    proportions: leftMeta.proportions,
    loading: leftMeta.loading,
    image: leftMeta.image,
  },
  {
    key: "right",
    flag: rightFlag.value,
    colors: rightMeta.colors,
    proportions: rightMeta.proportions,
    loading: rightMeta.loading,
    image: rightMeta.image,
  },
]);

const breakdown = computed(() =>
  similarityBreakdown(
    leftFlag.value,
    rightFlag.value,
    leftMeta.colors,
    rightMeta.colors,
    { source: leftMeta.proportions, candidate: rightMeta.proportions },
  ),
);

const paletteLoading = computed(
  () =>
    (leftMeta.loading && !leftMeta.colors.length) ||
    (rightMeta.loading && !rightMeta.colors.length),
);

const overlayHasColors = computed(() => {
  const overlay = breakdown.value?.overlay;
  if (!overlay) return false;
  return Boolean(
    overlay.pairs.length ||
      overlay.onlySource.length ||
      overlay.onlyCandidate.length,
  );
});

const PART_LABELS = {
  category: "compare.partCategory",
  design: "compare.partDesign",
  proportions: "compare.partProportions",
  era: "compare.partEra",
  name: "compare.partName",
  colors: "compare.partColors",
};

function partLabel(key) {
  return t(PART_LABELS[key] || key);
}

function partWidth(part) {
  if (!part.max) return "0%";
  return `${Math.round((part.points / part.max) * 100)}%`;
}

function otherSideFilled(key) {
  return key === "left" ? Boolean(rightFlag.value) : Boolean(leftFlag.value);
}

function findSimilar(key) {
  const source = key === "left" ? leftFlag.value : rightFlag.value;
  if (!source) return;
  const other = key === "left" ? rightFlag.value : leftFlag.value;
  const colors = key === "left" ? leftMeta.colors : rightMeta.colors;
  const pick = nextSimilarFlag(source, flags.value, {
    exclude: [source, other].filter(Boolean),
    seen: offered[key],
    colors,
    limit: 60,
  });
  if (!pick) {
    notice.value = t("compare.noSimilar");
    return;
  }
  if (!offered[key].includes(pick)) offered[key].push(pick);
  const label = flagLabel(pick);
  if (key === "left") rightQuery.value = label;
  else leftQuery.value = label;
  const lead = t(
    key === "left" ? "compare.similarToLeft" : "compare.similarToRight",
  );
  notice.value = `${lead}: ${label}`;
}

// keep the url in step with the two cards, so a comparison can be shared
watch([leftFlag, rightFlag], ([left, right]) => {
  if (!left || !right) return;
  const a = shortName(left);
  const b = shortName(right);
  if (route.query.a === a && route.query.b === b) return;
  router.replace({ path: route.path, query: { ...route.query, a, b } });
});

watch(leftFlag, (flag) => loadSide(flag, leftMeta), { immediate: true });
watch(rightFlag, (flag) => loadSide(flag, rightMeta), { immediate: true });

async function loadSide(flag, target) {
  target.colors = [];
  target.proportions = null;
  target.image = "";
  target.forName = flag ? flag.name : "";
  if (!flag) {
    target.loading = false;
    return;
  }
  target.loading = true;
  const expected = flag.name;
  try {
    const [image, meta] = await Promise.all([
      cachedFlagImageUrl(flag.svgUrl),
      extractSvgMeta(flag.svgUrl),
    ]);
    if (target.forName === expected) {
      target.image = image;
      target.colors = meta.colors || [];
      target.proportions = meta.proportions;
    }
  } finally {
    if (target.forName === expected) target.loading = false;
  }
}

function flagRoute(flag) {
  return {
    name: "flag-detail",
    params: { flagId: flagSlug(flag) },
  };
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}
</script>

<style scoped>
.compare-page {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 80px 30px;
}

h1 {
  font-size: clamp(42px, 8vw, 72px);
  line-height: 0.95;
  margin: 0 0 16px;
  letter-spacing: -3px;
}

.intro,
.status,
.empty,
.similarity,
.notice {
  color: #888;
  line-height: 1.6;
}

.pickers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin: 28px 0 32px;
}

.pickers label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #aaa;
  font-size: 14px;
}

.pickers input {
  padding: 13px 14px;
  background: #000;
  border: 1px solid #333;
  color: #fff;
  font: inherit;
}

.compare-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.compare-card {
  display: flex;
  flex-direction: column;
  border: 1px solid #222;
  padding: 20px;
  min-height: 320px;
}

.compare-card img {
  width: 100%;
  max-height: 180px;
  object-fit: contain;
  background: #111;
  border: 1px solid #1a1a1a;
}

.compare-card h2 {
  margin: 16px 0 12px;
  font-size: 28px;
  letter-spacing: -1px;
}

.compare-card a {
  color: #fff;
  text-decoration: none;
  border-bottom: 1px solid #f5cf3d;
}

dl {
  margin: 0;
}

dl > div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 10px;
  padding: 8px 0;
  border-top: 1px solid #1a1a1a;
  font-size: 14px;
}

dt {
  color: #777;
}

dd {
  margin: 0;
  color: #ddd;
  overflow-wrap: anywhere;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.swatch {
  width: 16px;
  height: 16px;
  border: 1px solid #333;
}

.find-row {
  margin: auto 0 0;
  padding-top: 16px;
}

.find-button {
  width: 100%;
  padding: 11px 14px;
  background: transparent;
  border: 1px solid #f5cf3d;
  color: #f5cf3d;
  font: inherit;
  cursor: pointer;
}

.find-button:hover:not(:disabled) {
  background: #f5cf3d;
  color: #000;
}

.find-button:disabled {
  border-color: #333;
  color: #555;
  cursor: not-allowed;
}

.notice {
  margin: 16px 0 0;
  color: #f5cf3d;
  font-size: 14px;
}

.breakdown,
.palette-overlay {
  margin-top: 34px;
  padding-top: 24px;
  border-top: 1px solid #222;
}

.breakdown h2,
.palette-overlay h2 {
  margin: 0 0 16px;
  font-size: clamp(24px, 4vw, 32px);
  letter-spacing: -1px;
}

.score-line {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0 0 18px;
  color: #888;
}

.score-line strong {
  color: #fff;
  font-size: 34px;
  line-height: 1;
}

.score-max {
  color: #777;
}

.score-label {
  font-size: 14px;
}

.parts {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.part {
  display: grid;
  grid-template-columns: 130px minmax(80px, 1fr) 66px;
  gap: 12px;
  align-items: center;
  padding: 9px 0;
  border-top: 1px solid #1a1a1a;
  font-size: 14px;
  color: #666;
}

.part--on {
  color: #ddd;
}

.part-label {
  color: inherit;
}

.part-bar {
  height: 6px;
  background: #1a1a1a;
  overflow: hidden;
}

.part-bar > span {
  display: block;
  height: 100%;
  background: #444;
}

.part--on .part-bar > span {
  background: #f5cf3d;
}

.part-points {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.part-facts {
  grid-column: 2 / -1;
  color: #777;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.part--on .part-facts {
  color: #999;
}

.palette-overlay {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 18px;
  align-items: start;
}

.palette-overlay h2 {
  grid-column: 1 / -1;
  margin-bottom: 0;
}

.overlay-group h3 {
  margin: 0 0 10px;
  color: #aaa;
  font-size: 13px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.pair-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pair {
  display: flex;
  gap: 8px;
  align-items: center;
  color: #888;
  font-size: 13px;
}

.swatch--pair {
  width: 22px;
  height: 22px;
}

.pair-mark {
  color: #666;
}

@media (max-width: 800px) {
  .compare-page {
    padding: 48px 18px;
  }

  .pickers,
  .compare-grid {
    grid-template-columns: 1fr;
  }

  .part {
    grid-template-columns: 110px minmax(50px, 1fr) 58px;
    gap: 8px;
  }
}
</style>
