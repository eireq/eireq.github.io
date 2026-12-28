<template>
  <main>
    <div v-if="cheated" class="cheated">
      <h1>{{ t("flagQuiz.cheatedTitle") }}</h1>
      <p class="intro">{{ t("flagQuiz.cheatedText") }}</p>
      <button @click="resetQuiz">{{ t("flagQuiz.cheatedAgain") }}</button>
    </div>

    <div v-else-if="!started && !finished" class="setup">
      <h1>{{ t("flagQuiz.title") }}</h1>

      <p class="intro">
        {{ t("flagQuiz.intro") }}
      </p>

      <div class="form">
        <label for="name">{{ t("flagQuiz.name") }}</label>
        <input
          id="name"
          v-model="playerName"
          type="text"
          maxlength="30"
          :placeholder="t('flagQuiz.namePlaceholder')"
          @change="persistName"
          @keyup.enter="startQuiz"
        />

        <label for="mode">{{ t("flagQuiz.mode") }}</label>
        <select id="mode" v-model="quizMode">
          <option
            v-for="mode in quizModes"
            :key="mode.value"
            :value="mode.value"
          >
            {{ t(mode.label) }} ({{ poolCounts[mode.value] || 0 }})
          </option>
        </select>

        <label for="region">{{ t("flagQuiz.region") }}</label>
        <select id="region" v-model="quizRegion">
          <option value="">{{ t("flagQuiz.regions.any") }}</option>
          <option
            v-for="region in regionOptions"
            :key="region.value"
            :value="region.value"
            :disabled="!regionPoolCounts[region.value]"
          >
            {{ t(region.label) }} ({{ regionPoolCounts[region.value] || 0 }})
          </option>
        </select>

        <label for="timer">{{ t("flagQuiz.timer") }}</label>
        <select id="timer" v-model.number="timerSeconds">
          <option
            v-for="option in timerChoices"
            :key="option.value"
            :value="option.value"
          >
            {{ t(option.label) }}
          </option>
        </select>

        <label for="amount">{{ t("flagQuiz.amount") }}</label>
        <select id="amount" v-model.number="flagCount">
          <option
            v-for="amount in amountOptions"
            :key="amount"
            :value="amount"
          >
            {{ amount }} {{ t("flagQuiz.flags") }}
          </option>
        </select>

        <label class="skip-toggle">
          <input v-model="skipSeen" type="checkbox" />
          <span>
            {{ t("flagQuiz.skipSeen") }}
            <small v-if="seenCount">
              ({{ seenCount }} {{ t("flagQuiz.seenCount") }})
            </small>
          </span>
        </label>

        <button type="button" class="ghost" :disabled="!ready" @click="copyChallenge">
          {{ challengeCopied ? t("flagQuiz.challengeCopied") : t("flagQuiz.challenge") }}
        </button>
        <button :disabled="starting || !ready" @click="startQuiz">
          {{
            !ready
              ? t("flagQuiz.loading")
              : starting
                ? t("flagQuiz.loading")
                : t("flagQuiz.start")
          }}
        </button>
      </div>
    </div>

    <div v-else-if="started" class="quiz">
      <div class="quiz-top">
        <p class="progress">
          {{ currentIndex + 1 }} / {{ questions.length }}
        </p>
        <p v-if="timed" class="clock" :class="{ urgent: remaining <= 10 }">
          {{ timerText }}
        </p>
      </div>

      <img
        v-if="currentQuestion"
        class="flag"
        :src="currentQuestion.image"
        :alt="t('flagQuiz.flagAlt')"
        draggable="false"
        @error="handleFlagError"
        @contextmenu.prevent
      />
      <p v-if="flagError" class="flag-error">
        {{ t("flagQuiz.unavailable") }}
      </p>

      <div class="answer-row">
        <input
          ref="answerInput"
          v-model="answer"
          type="text"
          :placeholder="t('flagQuiz.countryPlaceholder')"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          @keyup.enter="submitAnswer"
        />
        <button @click="submitAnswer">{{ t("flagQuiz.enter") }}</button>
      </div>

      <p class="score">{{ t("flagQuiz.score") }}: {{ score }}</p>
    </div>

    <div v-else class="results">
      <h1>{{ t("flagQuiz.complete") }}</h1>
      <p class="result-message">{{ resultMessage }}</p>
      <p v-if="endedByTime" class="flag-error">{{ t("flagQuiz.timeUp") }}</p>
      <p class="score-final">
        {{ score }} / {{ questions.length }} ({{ percentage }}%)
      </p>
      <p v-if="timed" class="run-note">
        {{ t("flagQuiz.timedRunNote") }} · {{ timerLabel(timerSeconds) }}
      </p>

      <button class="ghost" @click="analysisOpen = !analysisOpen">
        {{ analysisOpen ? t("flagQuiz.hideAnalysis") : t("flagQuiz.analysis") }}
      </button>

      <section
        v-if="analysisOpen"
        class="analysis"
        :aria-label="t('flagQuiz.analysis')"
      >
        <p v-if="!wrongAnswers.length">{{ t("flagQuiz.allCorrect") }}</p>
        <div
          v-for="(question, index) in wrongAnswers"
          :key="`${question.name}-${index}`"
          class="miss"
        >
          <img
            :src="question.image"
            :alt="t('flagQuiz.flagAlt') + ' ' + question.name"
          />
          <div>
            <p>
              {{ t("flagQuiz.yourAnswer") }}:
              <strong>{{ question.answer || t("flagQuiz.noAnswer") }}</strong>
            </p>
            <p>
              {{ t("flagQuiz.correctAnswer") }}:
              <strong>{{ question.name }}</strong>
            </p>
          </div>
        </div>
      </section>

      <section class="leaderboard-block">
        <h2>{{ t("flagQuiz.leaderboard") }}</h2>
        <div
          class="leaderboard-boards"
          role="tablist"
          :aria-label="t('flagQuiz.leaderboard')"
        >
          <button
            v-for="board in leaderboardBoards"
            :key="board.value"
            type="button"
            :class="{ active: leaderboardTimed === board.value }"
            @click="selectBoard(board.value)"
          >
            {{ t(board.label) }}
          </button>
        </div>
        <div
          class="leaderboard-modes"
          role="tablist"
          :aria-label="t('flagQuiz.leaderboard')"
        >
          <button
            v-for="mode in quizModes"
            :key="mode.value"
            type="button"
            :class="{ active: leaderboardMode === mode.value }"
            @click="selectLeaderboard(mode.value)"
          >
            {{ t(mode.label) }}
          </button>
        </div>

        <p v-if="leaderboardLoading">{{ t("flagQuiz.loadingLeaderboard") }}</p>
        <p v-else-if="leaderboardError" class="error">{{ leaderboardError }}</p>
        <ol v-else-if="leaderboard.length" class="leaderboard">
          <li
            v-for="(row, index) in leaderboard"
            :key="row.id || `${row.name}-${index}`"
            :class="{ highlight: row.id && row.id === submittedScoreId }"
          >
            <span>#{{ index + 1 }}</span>
            <strong>{{ row.name }}</strong>
            <span>{{ row.score }}/{{ row.total }} ({{ row.percentage }}%)</span>
          </li>
        </ol>
        <p v-else>{{ t("flagQuiz.noScores") }}</p>
        <p v-if="playerPosition">
          {{ t("flagQuiz.position") }} <strong>#{{ playerPosition }}</strong>
        </p>
      </section>

      <button class="restart" @click="resetQuiz">
        {{ t("flagQuiz.playAgain") }}
      </button>
    </div>
  </main>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { createDevtoolsGuard } from "@/flagquiz/devtoolsGuard.js";
import { flagKey, markSeen, readSeenWeek } from "@/flagquiz/seenFlags.js";
import { isExpired, remainingMs, timerLabel, TIMER_OPTIONS } from "@/flagquiz/quizTimer.js";
import {
  filterFlagsByMode,
  isCorrectFlagAnswer,
  loadFlags,
  QUIZ_MODE_VALUES,
  shortName,
  shuffle,
} from "@/flags/flags.js";
import { filterFlagsByRegion, REGION_VALUES } from "@/flags/flagRegions.js";
import { utcWeekKey } from "@/flags/flagOfTheWeek.js";
import {
  cachedFlagImageUrl,
  prefetchFlagImages,
} from "@/shared/flagImageCache.js";
import { getPlayerName, setPlayerName } from "@/shared/profile.js";
import { ensureGameDb } from "@/shared/gameDb.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const route = useRoute();
const challengeCopied = ref(false);

// answers live outside vue state so you can't just read them off the devtools panel
const answerVault = new Map();

const flags = ref([]);
const ready = ref(false);
const playerName = ref(getPlayerName());
const flagCount = ref(10);
const quizMode = ref("countries");
const quizRegion = ref("");
const timerSeconds = ref(0);
const skipSeen = ref(false);
const seenWeek = ref(new Set());
const starting = ref(false);
const started = ref(false);
const finished = ref(false);
const cheated = ref(false);
const questions = ref([]);
const currentIndex = ref(0);
const answer = ref("");
const score = ref(0);
const answerInput = ref(null);
const leaderboard = ref([]);
const playerPosition = ref(null);
const leaderboardLoading = ref(false);
const leaderboardError = ref("");
const scoreSubmitted = ref(false);
const submittedScoreId = ref(null);
const leaderboardMode = ref("countries");
const leaderboardTimed = ref(false);
const wrongAnswers = ref([]);
const analysisOpen = ref(false);
const flagError = ref(false);
const endedByTime = ref(false);
const endsAt = ref(0);
const now = ref(0);
let ticker = null;

const quizModes = [
  { value: "countries", label: "flagQuiz.modes.countries" },
  { value: "territorial", label: "flagQuiz.modes.territorial" },
  { value: "historical", label: "flagQuiz.modes.historical" },
  { value: "subdivisions", label: "flagQuiz.modes.subdivisions" },
  { value: "organizations", label: "flagQuiz.modes.organizations" },
  { value: "all", label: "flagQuiz.modes.all" },
];

const regionChoices = [
  { value: "europe", label: "flagQuiz.regions.europe" },
  { value: "africa", label: "flagQuiz.regions.africa" },
  { value: "asia", label: "flagQuiz.regions.asia" },
  { value: "north-america", label: "flagQuiz.regions.northAmerica" },
  { value: "south-america", label: "flagQuiz.regions.southAmerica" },
  { value: "oceania", label: "flagQuiz.regions.oceania" },
];

const timerChoices = [
  { value: 0, label: "flagQuiz.timers.none" },
  { value: 60, label: "flagQuiz.timers.oneMinute" },
  { value: 120, label: "flagQuiz.timers.twoMinutes" },
  { value: 180, label: "flagQuiz.timers.threeMinutes" },
  { value: 300, label: "flagQuiz.timers.fiveMinutes" },
  { value: 600, label: "flagQuiz.timers.tenMinutes" },
];

const leaderboardBoards = [
  { value: false, label: "flagQuiz.untimedBoard" },
  { value: true, label: "flagQuiz.timedBoard" },
];

const poolCounts = computed(() =>
  Object.fromEntries(
    QUIZ_MODE_VALUES.map((mode) => [
      mode,
      filterFlagsByMode(flags.value, mode).length,
    ]),
  ),
);

const regionOptions = computed(() => {
  const pool = filterFlagsByMode(flags.value, quizMode.value);
  return regionChoices.filter(
    (region) => filterFlagsByRegion(pool, region.value).length > 0,
  );
});

const regionPoolCounts = computed(() => {
  const pool = filterFlagsByMode(flags.value, quizMode.value);
  return Object.fromEntries(
    REGION_VALUES.map((region) => [
      region,
      filterFlagsByRegion(pool, region).length,
    ]),
  );
});

// The pool a run will draw from: mode, then region, then the week's skip list.
const basePool = computed(() => {
  const pool = filterFlagsByMode(flags.value, quizMode.value);
  return quizRegion.value ? filterFlagsByRegion(pool, quizRegion.value) : pool;
});

const seenCount = computed(() => {
  const keys = new Set(basePool.value.map(flagKey));
  return [...seenWeek.value].filter((key) => keys.has(key)).length;
});

const runPool = computed(() => {
  if (!skipSeen.value || !seenWeek.value.size) return basePool.value;
  const unseen = basePool.value.filter((flag) => !seenWeek.value.has(flagKey(flag)));
  // if the whole pool has been seen this week, the run falls back to all of it
  return unseen.length ? unseen : basePool.value;
});

const amountOptions = computed(() => {
  const max = Math.max(1, runPool.value.length);
  const options = [5, 10, 20, 30, 50, 100].filter((amount) => amount <= max);
  return options.length ? options : [max];
});

const timed = computed(() => timerSeconds.value > 0);

const remaining = computed(() => Math.ceil(remainingMs(endsAt.value, now.value) / 1000));

const timerText = computed(() => timerLabel(remaining.value));

const currentQuestion = computed(() => questions.value[currentIndex.value]);

const percentage = computed(() => {
  if (!questions.value.length) return 0;
  return Math.round((score.value / questions.value.length) * 100);
});

const resultMessage = computed(() => {
  if (percentage.value === 100) return t("flagQuiz.perfect");
  if (percentage.value >= 80) return t("flagQuiz.good");
  if (percentage.value >= 50) return t("flagQuiz.okay");
  return t("flagQuiz.defeated");
});

const guard = createDevtoolsGuard(() => {
  if (!started.value || cheated.value) return;
  voidRun();
});

onMounted(async () => {
  ensureGameDb();
  flags.value = await loadFlags();
  seenWeek.value = readSeenWeek(window.localStorage);
  const mode = route.query.mode;
  if (typeof mode === "string" && QUIZ_MODE_VALUES.includes(mode)) quizMode.value = mode;
  const region = route.query.region;
  if (typeof region === "string" && REGION_VALUES.includes(region)) quizRegion.value = region;
  const timer = Number(route.query.timer);
  if (TIMER_OPTIONS.includes(timer)) timerSeconds.value = timer;
  if (route.query.skip === "1") skipSeen.value = true;
  ready.value = true;
  const count = Number(route.query.n);
  if (amountOptions.value.includes(count)) flagCount.value = count;
  if (route.query.go === "1") await startQuiz();
});

onUnmounted(() => {
  guard.disarm();
  stopClock();
  answerVault.clear();
});

watch(quizMode, () => {
  if (quizRegion.value && !regionPoolCounts.value[quizRegion.value]) {
    quizRegion.value = "";
  }
  clampCount();
});

watch(quizRegion, clampCount);
watch(runPool, clampCount);

function clampCount() {
  const options = amountOptions.value;
  if (!options.includes(flagCount.value)) {
    flagCount.value = options[options.length - 1] || 5;
  }
}

function stopClock() {
  if (ticker) {
    window.clearInterval(ticker);
    ticker = null;
  }
}

function startClock() {
  stopClock();
  if (!timed.value) return;
  endsAt.value = Date.now() + timerSeconds.value * 1000;
  now.value = Date.now();
  ticker = window.setInterval(() => {
    now.value = Date.now();
    if (isExpired(endsAt.value, now.value)) finishQuiz();
  }, 250);
}

async function copyChallenge() {
  const url = new URL(window.location.href);
  url.searchParams.set("mode", quizMode.value);
  url.searchParams.set("n", String(flagCount.value));
  if (quizRegion.value) url.searchParams.set("region", quizRegion.value);
  else url.searchParams.delete("region");
  if (timed.value) url.searchParams.set("timer", String(timerSeconds.value));
  else url.searchParams.delete("timer");
  if (skipSeen.value) url.searchParams.set("skip", "1");
  else url.searchParams.delete("skip");
  try {
    await navigator.clipboard.writeText(url.toString());
    challengeCopied.value = true;
    window.setTimeout(() => {
      challengeCopied.value = false;
    }, 1400);
  } catch {
    window.prompt("copy this", url.toString());
  }
}

function persistName() {
  playerName.value = setPlayerName(playerName.value);
}

function mintId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `q-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function startQuiz() {
  if (starting.value || !ready.value) return;
  persistName();
  starting.value = true;
  cheated.value = false;

  try {
    answerVault.clear();
    seenWeek.value = readSeenWeek(window.localStorage);
    const pool = runPool.value;
    const selected = shuffle(pool).slice(0, flagCount.value);
    await prefetchFlagImages(selected.map((flag) => flag.svgUrl));

    const built = [];
    for (const flag of selected) {
      const id = mintId();
      const image = await cachedFlagImageUrl(flag.svgUrl);
      answerVault.set(id, {
        name: shortName(flag),
        record: flag,
        image,
      });
      built.push({ id, image });
    }

    questions.value = built;
    currentIndex.value = 0;
    score.value = 0;
    answer.value = "";
    wrongAnswers.value = [];
    analysisOpen.value = false;
    leaderboardMode.value = quizMode.value;
    leaderboardTimed.value = timed.value;
    flagError.value = false;
    finished.value = false;
    started.value = true;
    startClock();
    guard.arm();
    nextTick(() => answerInput.value?.focus());
  } finally {
    starting.value = false;
  }
}

function handleFlagError() {
  flagError.value = true;
}

function submitAnswer() {
  if (cheated.value || guard.tripped) {
    voidRun();
    return;
  }

  // a timed run stops taking answers once the clock hits zero
  if (timed.value && isExpired(endsAt.value, Date.now())) {
    finishQuiz();
    return;
  }

  const question = currentQuestion.value;
  if (!question) return;
  const secret = answerVault.get(question.id);
  if (!secret) {
    voidRun();
    return;
  }

  const guess = answer.value.trim();
  if (!guess) return;

  const correct = isCorrectFlagAnswer(guess, secret.record);
  if (correct) {
    score.value += 1;
    // only a correct answer this week can be skipped later
    seenWeek.value = markSeen([flagKey(secret.record)], window.localStorage, utcWeekKey());
  } else {
    wrongAnswers.value.push({
      name: secret.name,
      image: secret.image,
      answer: guess,
    });
  }

  answer.value = "";
  flagError.value = false;

  if (currentIndex.value >= questions.value.length - 1) {
    finishQuiz();
    return;
  }

  currentIndex.value += 1;
  nextTick(() => answerInput.value?.focus());
}

function voidRun() {
  guard.disarm();
  stopClock();
  answerVault.clear();
  questions.value = [];
  wrongAnswers.value = [];
  started.value = false;
  finished.value = false;
  cheated.value = true;
  score.value = 0;
  answer.value = "";
  scoreSubmitted.value = false;
  submittedScoreId.value = null;
  leaderboard.value = [];
  playerPosition.value = null;
}

async function finishQuiz() {
  if (!started.value && finished.value) return;
  // a clock that hit zero ends the run, and the results say so
  endedByTime.value = timed.value && isExpired(endsAt.value, Date.now());
  guard.disarm();
  stopClock();
  started.value = false;
  finished.value = true;
  await submitScoreToLeaderboard();
  answerVault.clear();
}

async function submitScoreToLeaderboard() {
  if (cheated.value || guard.tripped) return;

  leaderboardLoading.value = true;
  leaderboardError.value = "";
  scoreSubmitted.value = false;
  try {
    if (!window.db?.ready()) {
      leaderboardError.value =
        "supabase is not configured. set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.";
      return;
    }
    const submitResult = await window.db.submitFlagQuizScore(
      {
        name: playerName.value,
        score: score.value,
        mode: quizMode.value,
        timed: timed.value,
      },
      questions.value.length,
    );
    if (!submitResult.ok) {
      leaderboardError.value = submitResult.error || "could not submit score.";
      return;
    }
    scoreSubmitted.value = true;
    submittedScoreId.value = submitResult.row?.id || null;
    await loadLeaderboard(quizMode.value, leaderboardTimed.value);
  } catch (error) {
    leaderboardError.value = "something went wrong with the leaderboard.";
    console.warn("flag quiz leaderboard error:", error);
  } finally {
    leaderboardLoading.value = false;
  }
}

async function selectLeaderboard(mode) {
  leaderboardMode.value = mode;
  await loadLeaderboard(mode, leaderboardTimed.value);
}

async function selectBoard(board) {
  leaderboardTimed.value = board;
  await loadLeaderboard(leaderboardMode.value, board);
}

async function loadLeaderboard(mode, timedBoard = leaderboardTimed.value) {
  leaderboardLoading.value = true;
  leaderboardError.value = "";
  try {
    if (!window.db?.ready()) {
      leaderboardError.value =
        "supabase is not configured. set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.";
      return;
    }
    const leaderboardResult = await window.db.getFlagQuizLeaderboard(50, mode, timedBoard);
    if (!leaderboardResult.ok) {
      leaderboardError.value = "could not load leaderboard.";
      return;
    }
    leaderboard.value = leaderboardResult.rows;
    playerPosition.value = null;
    if (
      mode === quizMode.value &&
      timedBoard === leaderboardTimed.value &&
      submittedScoreId.value
    ) {
      const index = leaderboard.value.findIndex(
        (row) => row.id === submittedScoreId.value,
      );
      if (index !== -1) playerPosition.value = index + 1;
    }
  } catch (error) {
    leaderboardError.value = "something went wrong with the leaderboard.";
    console.warn("flag quiz leaderboard error:", error);
  } finally {
    leaderboardLoading.value = false;
  }
}

function resetQuiz() {
  guard.disarm();
  stopClock();
  answerVault.clear();
  cheated.value = false;
  started.value = false;
  finished.value = false;
  questions.value = [];
  currentIndex.value = 0;
  answer.value = "";
  score.value = 0;
  wrongAnswers.value = [];
  analysisOpen.value = false;
  leaderboard.value = [];
  playerPosition.value = null;
  submittedScoreId.value = null;
  flagError.value = false;
  seenWeek.value = readSeenWeek(window.localStorage);
}
</script>

<style scoped>
main {
  flex: 1;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 80px 30px;
}

h1 {
  font-size: clamp(42px, 8vw, 80px);
  line-height: 0.95;
  margin: 0 0 20px;
  letter-spacing: -4px;
}

.intro,
.result-message {
  color: #888;
  font-size: 18px;
  line-height: 1.6;
  max-width: 650px;
  margin-bottom: 28px;
}

.form {
  width: 100%;
  max-width: 500px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form label {
  color: #aaa;
  font-size: 14px;
  margin-top: 8px;
}

input,
select,
button {
  font-family: inherit;
}

input,
select {
  width: 100%;
  padding: 13px 14px;
  background: #000;
  border: 1px solid #333;
  color: #fff;
}

button {
  padding: 13px 16px;
  border: 1px solid #fff;
  background: #fff;
  color: #000;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ghost {
  background: transparent;
  color: #fff;
  margin-bottom: 18px;
}

.quiz {
  display: flex;
  flex-direction: column;
  gap: 18px;
  align-items: stretch;
}

.progress,
.score,
.score-final,
.run-note {
  color: #aaa;
}

.quiz-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.clock {
  color: #aaa;
  font-variant-numeric: tabular-nums;
  font-size: 20px;
  letter-spacing: 1px;
}

.clock.urgent {
  color: #f5cf3d;
}

.skip-toggle {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #aaa;
  font-size: 14px;
  margin-top: 8px;
  cursor: pointer;
}

.skip-toggle input {
  width: auto;
  margin-top: 2px;
  accent-color: #fff;
}

.skip-toggle small {
  color: #666;
}

.leaderboard-boards {
  display: flex;
  gap: 8px;
  margin: 12px 0 8px;
}

.leaderboard-boards button {
  background: transparent;
  color: #aaa;
  border-color: #333;
}

.leaderboard-boards button.active {
  color: #fff;
  border-color: #fff;
}

.flag {
  width: min(100%, 520px);
  max-height: 320px;
  object-fit: contain;
  background: #111;
  border: 1px solid #222;
  align-self: center;
  user-select: none;
  -webkit-user-drag: none;
}

.flag-error,
.error {
  color: #f5a5a5;
}

.answer-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.answer-row input {
  flex: 1 1 220px;
}

.analysis,
.leaderboard-block {
  margin: 24px 0;
}

.miss {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 14px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid #222;
}

.miss img {
  width: 96px;
  height: 64px;
  object-fit: contain;
  background: #111;
}

.leaderboard-modes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0 18px;
}

.leaderboard-modes button {
  background: transparent;
  color: #aaa;
  border-color: #333;
}

.leaderboard-modes button.active {
  color: #fff;
  border-color: #fff;
}

.leaderboard {
  list-style: none;
  margin: 0;
  padding: 0;
}

.leaderboard li {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #1a1a1a;
}

.leaderboard li.highlight {
  color: #f5cf3d;
}

.restart {
  margin-top: 12px;
}

.cheated {
  max-width: 640px;
}

@media (max-width: 700px) {
  main {
    padding: 48px 18px;
  }

  .miss {
    grid-template-columns: 1fr;
  }

  .leaderboard li {
    grid-template-columns: 40px 1fr;
  }

  .leaderboard li span:last-child {
    grid-column: 2;
  }
}
</style>
