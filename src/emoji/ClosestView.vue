<template>
  <main class="closest">
    <header class="head">
      <h1>{{ t("closest.title") }}</h1>
      <p class="intro">{{ t("closest.intro") }}</p>
    </header>

    <div class="bar">
      <div class="tabs" role="tablist">
        <button
          v-for="option in modes"
          :key="option.id"
          type="button"
          role="tab"
          :aria-selected="mode === option.id"
          :class="{ on: mode === option.id }"
          @click="setMode(option.id)"
        >
          {{ t(option.label) }}
        </button>
      </div>
      <p class="meta">
        <template v-if="mode === 'daily'">
          {{ dateKey }} · {{ t("closest.streak") }}
          <strong>{{ progress.streak }}</strong>
        </template>
        <template v-else>
          {{ t("closest.practiceNote") }}
        </template>
      </p>
    </div>

    <section v-if="!ready" class="status">{{ t("closest.loading") }}</section>

    <template v-else-if="secret">
      <section class="board" aria-live="polite">
        <p v-if="!board.rows.length" class="status">{{ t("closest.empty") }}</p>
        <div v-else-if="finished" class="found">
          <p class="found-line">
            {{ t("closest.found") }}
            <strong class="answer">{{ secret.emoji }} {{ secret.name }}</strong>
          </p>
          <p class="sub">{{ t("closest.foundIn") }} {{ board.rows.length }}</p>
        </div>
        <p v-else-if="board.best" class="status">
          {{ t("closest.closest") }}
          <strong>{{ board.best.emoji }} {{ board.best.name }}</strong>
          — #{{ board.best.rank }} / {{ board.total }}
        </p>

        <ol v-if="board.rows.length" class="rows">
          <li
            v-for="row in sortedRows"
            :key="row.index"
            :class="['row', { solved: row.solved }]"
          >
            <span class="place">#{{ row.rank }}</span>
            <span class="glyph">{{ row.emoji }}</span>
            <span class="label">{{ row.name }}</span>
            <span
              class="heat"
              :aria-label="row.solved ? t('closest.heat0') : t(`closest.heat${row.heat}`)"
            >
              <i
                v-for="step in 5"
                :key="step"
                :class="{ lit: step <= (row.solved ? 5 : row.heat) }"
              />
            </span>
          </li>
        </ol>
      </section>

      <section v-if="!finished" class="picker">
        <div class="search">
          <label class="sr" for="closest-search">{{ t("closest.searchLabel") }}</label>
          <input
            id="closest-search"
            ref="searchInput"
            v-model="query"
            type="text"
            autocomplete="off"
            spellcheck="false"
            :placeholder="t('closest.searchPlaceholder')"
            @input="active = 0"
            @keydown.down.prevent="moveActive(1)"
            @keydown.up.prevent="moveActive(-1)"
            @keydown.enter.prevent="guessActive"
          />
          <button
            type="button"
            class="ghost"
            @click="guessActive"
          >
            {{ t("closest.guess") }}
          </button>
        </div>

        <div v-if="query" class="suggest" role="listbox">
          <button
            v-for="(item, position) in suggestions"
            :key="item.index"
            type="button"
            role="option"
            :aria-selected="position === active"
            :class="['suggest-row', { active: position === active, used: isUsed(item) }]"
            :disabled="isUsed(item)"
            @click="guess(item)"
          >
            <span class="glyph">{{ item.emoji }}</span>
            <span>{{ item.name }}</span>
          </button>
          <p v-if="!suggestions.length" class="nothing">{{ t("closest.noMatch") }}</p>
        </div>

        <template v-else>
          <div class="chips">
            <button
              v-for="chip in chips"
              :key="chip.id"
              type="button"
              :class="['chip', { on: group === chip.id }]"
              @click="pickGroup(chip.id)"
            >
              {{ chip.label }}
            </button>
          </div>
          <div class="palette">
            <button
              v-for="item in palette"
              :key="item.index"
              type="button"
              class="tile"
              :class="{ used: isUsed(item) }"
              :disabled="finished || isUsed(item)"
              :title="item.name"
              @click="guess(item)"
            >
              {{ item.emoji }}
            </button>
          </div>
          <button
            v-if="paletteMore"
            type="button"
            class="ghost more"
            :disabled="finished"
            @click="showMore"
          >
            {{ t("closest.more") }} ({{ paletteMore }})
          </button>
        </template>
      </section>

      <div class="actions">
        <button v-if="mode === 'practice'" type="button" @click="newRound">
          {{ t("closest.newRound") }}
        </button>
        <button type="button" class="ghost" @click="share">
          {{ shareLabel || t("closest.share") }}
        </button>
        <button v-if="!finished" type="button" class="ghost" @click="showAnswer">
          {{ revealed ? t("closest.hideAnswer") : t("closest.giveUp") }}
        </button>
      </div>

      <p v-if="revealed && !finished" class="status">
        {{ t("closest.answer") }}
        <strong>{{ secret.emoji }} {{ secret.name }}</strong>
      </p>

      <p v-if="sharedText" class="shared">{{ sharedText }}</p>

      <p class="legend">{{ t("closest.legend") }}</p>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { utcDateKey } from "../flags/flags.js";
import { loadEmoji, searchEmoji } from "./emojiSim.js";
import {
  buildBoard,
  dailySecret,
  loadClosest,
  randomSecret,
  recordDailyGuess,
  recordPractice,
  shareClosestText,
} from "./closest.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();

const modes = [
  { id: "daily", label: "closest.daily" },
  { id: "practice", label: "closest.practice" },
];

const chips = [
  { id: "all", label: "all" },
  { id: "Smileys & Emotion", label: "😀" },
  { id: "Animals & Nature", label: "🐻" },
  { id: "Food & Drink", label: "🍕" },
  { id: "Travel & Places", label: "🚗" },
  { id: "Activities", label: "⚽" },
  { id: "Objects", label: "💡" },
  { id: "Symbols", label: "🔣" },
  { id: "People & Body", label: "👤" },
];
const mode = ref("daily");
const dateKey = ref(utcDateKey());
const progress = ref(loadClosest(dateKey.value));
const secret = ref(null);
const revealed = ref(false);
const ready = ref(false);
const query = ref("");
const active = ref(0);
const group = ref("all");
const paletteLimit = ref(240);
const shareLabel = ref("");
const sharedText = ref("");
const searchInput = ref(null);
let dayTimer = 0;

function reroll() {
  if (mode.value === "daily") {
    dateKey.value = utcDateKey();
    progress.value = loadClosest(dateKey.value);
    secret.value = dailySecret(dateKey.value);
  } else {
    secret.value = randomSecret(Math.random, dailySecret(dateKey.value)?.name || "");
    progress.value = { ...loadClosest(dateKey.value), daily: { guesses: [], solved: false, solvedIn: null } };
  }
  revealed.value = false;
  query.value = "";
  active.value = 0;
  sharedText.value = "";
}

function setMode(next) {
  if (mode.value === next) return;
  mode.value = next;
  reroll();
  searchInput.value?.focus();
}

function newRound() {
  secret.value = randomSecret(Math.random, secret.value?.name || "");
  progress.value = { ...progress.value, daily: { guesses: [], solved: false, solvedIn: null } };
  revealed.value = false;
  query.value = "";
  active.value = 0;
  sharedText.value = "";
}

const board = computed(() =>
  secret.value ? buildBoard(secret.value, progress.value.daily.guesses) : { rows: [], total: 0, best: null },
);

const sortedRows = computed(() =>
  [...board.value.rows].sort((a, b) => a.rank - b.rank || b.score - a.score),
);

const finished = computed(() => Boolean(progress.value.daily.solved));

const suggestions = computed(() => {
  const text = query.value.trim();
  if (!text) return [];
  return searchEmoji(text).slice(0, 40);
});

const usedIndexes = computed(
  () => new Set(progress.value.daily.guesses.map((guess) => guess.index)),
);

const PALETTE_STEP = 240;

const paletteAll = computed(() => {
  const all = loadEmoji().items;
  return group.value === "all" ? all : all.filter((item) => item.group === group.value);
});

const palette = computed(() => paletteAll.value.slice(0, paletteLimit.value));
const paletteMore = computed(() => Math.max(0, paletteAll.value.length - paletteLimit.value));

function showMore() {
  paletteLimit.value += PALETTE_STEP;
}

function pickGroup(id) {
  group.value = id;
  paletteLimit.value = PALETTE_STEP;
}

function isUsed(item) {
  return usedIndexes.value.has(item.index);
}

function moveActive(step) {
  const list = suggestions.value;
  if (!list.length) return;
  active.value = (active.value + step + list.length) % list.length;
}

function pickActive() {
  const item = suggestions.value[active.value] || suggestions.value[0];
  if (item) guess(item);
}

function guessActive() {
  const text = query.value.trim().toLowerCase();
  if (!text) return;
  // an exact name always wins, unless the player has arrowed somewhere else
  const exact = suggestions.value.find((item) => item.name.toLowerCase() === text);
  if (active.value > 0) {
    pickActive();
    return;
  }
  if (exact) {
    guess(exact);
    return;
  }
  pickActive();
}

function guess(item) {
  if (!secret.value || finished.value || isUsed(item)) return;
  progress.value =
    mode.value === "daily"
      ? recordDailyGuess(progress.value, dateKey.value, secret.value, item)
      : recordPractice(progress.value, secret.value, item);
  query.value = "";
  active.value = 0;
  if (finished.value) revealed.value = false;
  sharedText.value = "";
  searchInput.value?.focus();
}

function showAnswer() {
  if (finished.value) return;
  revealed.value = !revealed.value;
}

async function share() {
  const text = shareClosestText({
    dateKey: dateKey.value,
    rows: sortedRows.value,
    solved: finished.value,
  });
  sharedText.value = "";
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return;
    }
  } catch {
    // fall through to the clipboard
  }
  try {
    await navigator.clipboard.writeText(text);
    shareLabel.value = t("closest.copied");
    window.setTimeout(() => {
      shareLabel.value = "";
    }, 1400);
  } catch {
    // clipboard blocked: show the text so it can be selected by hand
    shareLabel.value = t("closest.copyFailed");
    sharedText.value = text;
  }
}

function onVisible() {
  if (document.visibilityState !== "visible" || mode.value !== "daily") return;
  if (utcDateKey() !== dateKey.value) reroll();
}

onMounted(() => {
  reroll();
  ready.value = true;
  dayTimer = window.setInterval(onVisible, 30000);
  document.addEventListener("visibilitychange", onVisible);
});

onUnmounted(() => {
  window.clearInterval(dayTimer);
  document.removeEventListener("visibilitychange", onVisible);
});
</script>

<style scoped>
.closest {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 80px 30px 100px;
}

h1 {
  font-size: clamp(46px, 9vw, 84px);
  line-height: 0.95;
  margin: 0 0 16px;
  letter-spacing: -4px;
}

.intro {
  margin: 0 0 28px;
  max-width: 560px;
  color: #888;
  font-size: 18px;
  line-height: 1.6;
}

.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 18px;
  border-bottom: 1px solid #222;
}

.tabs {
  display: flex;
  gap: 8px;
}

.tabs button,
.chip,
.ghost,
button {
  font: inherit;
  cursor: pointer;
}

.tabs button {
  padding: 9px 14px;
  border: 1px solid #333;
  background: #000;
  color: #888;
}

.tabs button.on {
  border-color: #fff;
  color: #000;
  background: #fff;
}

.meta {
  margin: 0;
  color: #888;
  font-size: 14px;
}

.meta strong {
  color: #fff;
}

.status,
.legend {
  color: #888;
  font-size: 14px;
  line-height: 1.6;
}

.board {
  margin: 22px 0 0;
}

.rows {
  list-style: none;
  margin: 0;
  padding: 0;
}

.row {
  display: grid;
  grid-template-columns: 62px 34px 1fr 74px;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #1a1a1a;
}

.row.solved {
  border-bottom-color: #2f6b2f;
}

.row.solved .label {
  color: #9be29b;
}

.place {
  color: #666;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.glyph {
  font-size: 22px;
  line-height: 1;
  font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
}

.label {
  color: #ddd;
  font-size: 16px;
  overflow-wrap: anywhere;
}

.heat {
  display: flex;
  gap: 3px;
  justify-content: flex-end;
}

.heat i {
  width: 9px;
  height: 9px;
  background: #1d1d1d;
  border: 1px solid #262626;
}

.heat i.lit {
  background: #fff;
  border-color: #fff;
}

.row.solved .heat i.lit {
  background: #9be29b;
  border-color: #9be29b;
}

.found {
  margin: 0 0 8px;
}

.found-line {
  margin: 0;
  font-size: 18px;
}

.answer {
  font-weight: 700;
}

.sub {
  display: block;
  margin: 4px 0 0;
  color: #888;
  font-size: 14px;
}

.shared {
  margin: 16px 0 0;
  padding: 12px 14px;
  border: 1px solid #222;
  color: #ccc;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.picker {
  margin-top: 26px;
}

.search {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

input {
  flex: 1 1 240px;
  padding: 13px 14px;
  background: #000;
  border: 1px solid #333;
  color: #fff;
  font: inherit;
}

input:disabled {
  color: #555;
}

button {
  padding: 13px 16px;
  border: 1px solid #fff;
  background: #fff;
  color: #000;
}

button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.ghost {
  background: #000;
  color: #fff;
}

.suggest {
  margin-top: 10px;
  border: 1px solid #222;
  max-height: 320px;
  overflow-y: auto;
}

.suggest-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid #161616;
  background: #000;
  color: #ccc;
  text-align: left;
}

.suggest-row.active {
  background: #111;
  color: #fff;
}

.suggest-row.used {
  color: #444;
}

.nothing {
  margin: 0;
  padding: 14px 12px;
  color: #666;
  font-size: 14px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.chip {
  padding: 6px 10px;
  border: 1px solid #262626;
  background: #000;
  color: #888;
  font-size: 14px;
}

.chip.on {
  border-color: #fff;
  color: #fff;
}

.palette {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: 4px;
  max-height: 300px;
  overflow-y: auto;
  padding: 8px;
  border: 1px solid #1c1c1c;
}

.tile {
  padding: 4px;
  border: 1px solid transparent;
  background: #000;
  font-size: 22px;
  line-height: 1.2;
  font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
}

.tile:hover:not(:disabled) {
  border-color: #fff;
}

.tile.used {
  opacity: 0.25;
}

.more {
  margin-top: 10px;
  padding: 9px 14px;
  font-size: 14px;
  color: #888;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.legend {
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1px solid #222;
}

@media (max-width: 640px) {
  .closest {
    padding: 56px 18px 72px;
  }

  .row {
    grid-template-columns: 52px 30px 1fr 60px;
  }
}
</style>
