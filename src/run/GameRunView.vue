<template>
  <div class="run-game" :data-kind="kind">
    <main>
      <section class="screen menu" :class="{ active: screen === 'menu' }">
        <div class="cabinet">
          <h1>{{ meta.title }}</h1>
          <p class="tagline">{{ tagline }}</p>
          <div class="mode-row">
            <button
              v-for="mode in modes"
              :key="mode.id"
              type="button"
              :class="{ active: selectedMode === mode.id }"
              @click="pickMode(mode.id)"
            >
              {{ mode.label }}
            </button>
          </div>
          <div class="menu-buttons">
            <button class="primary" type="button" @click="start">{{ t("run.start") }}</button>
            <button type="button" @click="openBoard('global')">{{ t("run.leaderboard") }}</button>
            <button type="button" @click="openCompare('global')">{{ t("run.compare") }}</button>
            <button v-if="kind === 'kerf'" type="button" @click="openAchievements">
              {{ t("run.achievements") }}
            </button>
            <button type="button" @click="openName">{{ t("run.setName") }}</button>
          </div>
          <p class="hint">{{ meta.hint }}</p>
          <p class="saved-name">{{ t("run.player") }}: {{ playerName }}</p>
          <p v-if="menuBest" class="saved-name">{{ t("run.best") }}: {{ format(menuBest) }}</p>
          <p v-if="pendingList.length" class="pending-line">
            {{ pendingSummary }}
            <button type="button" @click="openPending">{{ t("run.sendNow") }}</button>
          </p>
          <p class="hint">
            <router-link to="/games">{{ t("run.backGames") }}</router-link>
            ·
            <router-link :to="meta.other.to">{{ meta.other.label }}</router-link>
          </p>
        </div>
      </section>

      <section class="screen play" :class="{ active: screen === 'play' }">
        <div class="stage">
          <canvas
            ref="canvas"
            width="480"
            height="720"
            :aria-label="meta.aria"
          ></canvas>
          <div class="hud">
            <div><span>{{ t("run.score") }}</span><strong>{{ format(hud.score) }}</strong></div>
            <div><span>{{ meta.extra }}</span><strong>{{ format(hud.extra) }}</strong></div>
          </div>
          <button class="quit-btn" type="button" @click="goMenu">{{ t("run.menu") }}</button>
          <div class="pause-hint">{{ t("run.pauseHint") }}</div>
          <div v-if="paused" class="paused">{{ t("run.paused") }}</div>
          <div v-else-if="waiting" class="paused wait-hint">{{ t("run.hold") }}</div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'over' }">
        <div v-if="result" class="panel">
          <h2>{{ result.title }}</h2>
          <div class="results">
            <div><span>{{ t("run.score") }}</span><strong>{{ format(result.score) }}</strong></div>
            <div><span>{{ t("run.time") }}</span><strong>{{ result.time.toFixed(1) }}s</strong></div>
            <div v-if="kind === 'roof'">
              <span>{{ t("run.jumps") }}</span><strong>{{ result.jumps }}</strong>
            </div>
          </div>
          <p v-if="bestNote" class="best-note">{{ bestNote }}</p>
          <ul v-if="freshAchievements.length" class="fresh-list">
            <li v-for="item in freshAchievements" :key="item.id">{{ item.name }} — {{ item.text }}</li>
          </ul>
          <div v-if="askName" class="name-prompt">
            <label for="run-name">{{ t("run.enterName") }}</label>
            <input
              id="run-name"
              ref="nameInput"
              v-model="nameDraft"
              maxlength="16"
              autocomplete="nickname"
              :placeholder="t('run.namePlaceholder')"
              @keydown.enter.prevent="saveScore"
            />
            <button class="primary" type="button" @click="saveScore">{{ t("run.saveScore") }}</button>
          </div>
          <p v-if="submitLine" class="submit-state" :data-state="submitState.state">
            {{ submitLine }}
          </p>
          <div class="menu-buttons">
            <button class="primary" type="button" @click="retry">{{ t("run.retry") }}</button>
            <button type="button" @click="goMenu">{{ t("run.menu") }}</button>
            <button type="button" @click="openBoard('global')">{{ t("run.leaderboard") }}</button>
            <button type="button" @click="openCompare('global')">{{ t("run.compare") }}</button>
            <button v-if="kind === 'kerf'" type="button" @click="openAchievements">
              {{ t("run.achievements") }}
            </button>
            <button v-if="pendingList.length" type="button" @click="openPending">
              {{ t("run.pending") }} ({{ pendingList.length }})
            </button>
          </div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'board' }">
        <div class="panel">
          <div class="leaderboard-head">
            <h2>{{ boardTitle }}</h2>
            <button type="button" @click="closeBoard">x</button>
          </div>
          <div class="tabs">
            <button
              type="button"
              :class="{ active: period === 'global' }"
              @click="openBoard('global')"
            >
              {{ t("run.global") }}
            </button>
            <button
              type="button"
              :class="{ active: period === 'weekly' }"
              @click="openBoard('weekly')"
            >
              {{ t("run.weekly") }}
            </button>
            <button type="button" @click="openCompare(period)">{{ t("run.compare") }}</button>
          </div>
          <p class="status">{{ boardStatus }}</p>
          <ol class="scores">
            <li v-for="row in rows" :key="row.id">
              <span class="score-name">{{ row.name || t("run.namePlaceholder") }}</span>
              <span class="score-number">{{ format(row.score) }}</span>
            </li>
          </ol>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'compare' }">
        <div class="panel compare-panel">
          <div class="leaderboard-head">
            <h2>{{ compareTitle }}</h2>
            <button type="button" @click="closeCompare">x</button>
          </div>
          <div class="tabs">
            <button
              type="button"
              :class="{ active: period === 'global' }"
              @click="openCompare('global')"
            >
              {{ t("run.global") }}
            </button>
            <button
              type="button"
              :class="{ active: period === 'weekly' }"
              @click="openCompare('weekly')"
            >
              {{ t("run.weekly") }}
            </button>
          </div>
          <p class="status">{{ compareStatus }}</p>
          <div class="compare-grid">
            <section v-for="col in compareCols" :key="col.id" class="compare-col">
              <h3>{{ col.label }}</h3>
              <p class="you-line">{{ t("run.you") }} {{ col.you ? format(col.you) : "—" }}</p>
              <ol class="scores">
                <li v-for="row in col.rows" :key="row.id" :class="{ you: row.you }">
                  <span class="score-name">{{ row.name || t("run.namePlaceholder") }}</span>
                  <span class="score-number">{{ format(row.score) }}</span>
                </li>
              </ol>
              <p v-if="!col.rows.length" class="status">{{ t("run.noneYet") }}</p>
            </section>
          </div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'achievements' }">
        <div class="panel">
          <div class="leaderboard-head">
            <h2>{{ t("run.achievements") }}</h2>
            <button type="button" @click="closeAchievements">x</button>
          </div>
          <p class="status">{{ achievementCount }} {{ t("run.of") }} {{ achievementList.length }}</p>
          <ul class="achieve-list">
            <li v-for="item in achievementList" :key="item.id" :class="{ got: item.got }">
              <strong>{{ item.name }}</strong>
              <span>{{ item.text }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'pending' }">
        <div class="panel">
          <div class="leaderboard-head">
            <h2>{{ t("run.pendingTitle") }}</h2>
            <button type="button" @click="closePending">x</button>
          </div>
          <p class="status">{{ pendingStatus }}</p>
          <ul v-if="pendingList.length" class="pending-list">
            <li v-for="item in pendingList" :key="item.id" :data-state="item.status">
              <span class="pending-mode">{{ modeLabel(item.game) }}</span>
              <span class="pending-score">{{ format(item.score) }}</span>
              <span class="pending-state">{{ pendingState(item) }}</span>
              <small v-if="item.lastError" class="pending-error">
                {{ t("run.lastError") }} {{ item.lastError }}
              </small>
              <div v-if="item.status === 'rejected'" class="pending-actions">
                <button type="button" @click="retryRejected(item.id)">
                  {{ t("run.sendNow") }}
                </button>
                <button type="button" @click="dropPending(item.id)">
                  {{ t("run.dismiss") }}
                </button>
              </div>
            </li>
          </ul>
          <div class="menu-buttons">
            <button class="primary" type="button" @click="retryPending">
              {{ t("run.sendNow") }}
            </button>
            <button type="button" @click="closePending">{{ t("run.menu") }}</button>
          </div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'name' }">
        <div class="panel small-panel">
          <h2>{{ t("run.namePrompt") }}</h2>
          <input
            ref="menuNameInput"
            v-model="nameDraft"
            maxlength="16"
            autocomplete="nickname"
            :placeholder="t('run.namePlaceholder')"
            @keydown.enter.prevent="saveMenuName"
          />
          <div class="menu-buttons">
            <button class="primary" type="button" @click="saveMenuName">{{ t("run.save") }}</button>
            <button type="button" @click="screen = 'menu'">{{ t("run.cancel") }}</button>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { racingPlayerName, setPlayerName } from "@/shared/profile.js";
import {
  CAVE_MODES,
  ROOF_MODES,
  kerfMode as normalizeKerfMode,
  kerfScoreGame,
  kerfWalls,
  roofMode as normalizeRoofMode,
  roofScoreGame,
} from "@/run/logic.js";
import {
  CAVE_ACHIEVEMENTS,
  emptyCaveAchievements,
  grantCaveAchievements,
  loadCaveAchievements,
  rankOnBoard,
  saveCaveAchievements,
} from "@/run/achievements.js";
import { createRunLoop } from "@/run/loop.js";
import {
  isExpired,
  queueScore,
  readPending,
  scoreEntry,
  writePending,
} from "@/run/pendingScores.js";
import {
  dismissRejected,
  flushPending,
  requeueRejected,
  renameQueued,
  summarize,
} from "@/run/scoreSync.js";
import { ensureGameDb } from "@/shared/gameDb.js";
import { useI18n } from "@/i18n.js";
import "@/run/style.css";

const props = defineProps({
  game: { type: String, required: true },
});

const { t } = useI18n();
const route = useRoute();

const kind = computed(() => (props.game === "roof" ? "roof" : "kerf"));
const meta = computed(() => {
  const key = kind.value === "roof" ? "roof" : "kerf";
  return {
    title: t(`run.${key}.title`),
    tagline: t(`run.${key}.tagline`),
    hint: t(`run.${key}.hint`),
    aria: t(`run.${key}.aria`),
    extra: kind.value === "roof" ? t("run.jumps") : t("run.gap"),
    other: {
      to: kind.value === "roof" ? "/games/kerf" : "/games/roof",
      label: t(`run.${key}.other`),
    },
  };
});
const kerfMode = ref("normal");
const roofMode = ref("endurance");
const modes = computed(() => {
  const list = kind.value === "roof" ? ROOF_MODES : CAVE_MODES;
  return list.map((mode) => ({
    ...mode,
    label: t(`run.modes.${mode.id}`),
  }));
});
const selectedMode = computed(() => (kind.value === "roof" ? roofMode.value : kerfMode.value));
const tagline = computed(() => {
  if (kind.value === "roof") {
    if (roofMode.value === "short") return t("run.tags.short");
    return meta.value.tagline;
  }
  if (kerfMode.value === "slow") return t("run.tags.slow");
  if (kerfMode.value === "glide") return t("run.tags.glide");
  if (kerfMode.value === "flip") return t("run.tags.flip");
  if (kerfMode.value === "narrow") return t("run.tags.narrow");
  if (kerfMode.value === "random") return t("run.tags.random");
  return meta.value.tagline;
});
const compareTitle = computed(() =>
  kind.value === "roof" ? t("run.both") : t("run.allSix"),
);
const boardTitle = computed(() => {
  const list = kind.value === "roof" ? ROOF_MODES : CAVE_MODES;
  const score = kind.value === "roof" ? roofScoreGame : kerfScoreGame;
  const mode = list.find((item) => score(item.id) === boardGame());
  if (!mode) return t("run.leaderboard");
  return `${t(`run.modes.${mode.id}`)} ${t("run.leaderboardFor")}`;
});
function achCopy(id, field, fallback) {
  const value = t(`run.ach.${id}.${field}`);
  return value === `run.ach.${id}.${field}` ? fallback : value;
}
const achievementList = computed(() =>
  CAVE_ACHIEVEMENTS.map((item) => ({
    ...item,
    name: achCopy(item.id, "name", item.name),
    text: achCopy(item.id, "text", item.text),
    got: achievementSave.value.ids.includes(item.id),
  })),
);
const achievementCount = computed(() => achievementList.value.filter((item) => item.got).length);

const screen = ref("menu");
const paused = ref(false);
const waiting = ref(false);
const playerName = ref("a guy");
const menuBest = ref(0);
const bestNote = ref("");
const askName = ref(false);
const nameDraft = ref("");
const result = ref(null);
const rows = ref([]);
const boardStatus = ref(t("run.loading"));
const period = ref("global");
const boardFrom = ref("menu");
const compareFrom = ref("menu");
const compareStatus = ref(t("run.loading"));
const compareCols = ref([]);
const achievementSave = ref(emptyCaveAchievements());
const achievementFrom = ref("menu");
const freshAchievements = ref([]);
const pendingList = ref([]);
const pendingFrom = ref("menu");
const pendingStatus = ref("");
const submitState = ref({ state: "", error: "" });
const online = ref(true);
const canvas = ref(null);
const nameInput = ref(null);
const menuNameInput = ref(null);
const hud = reactive({ score: 0, extra: 0 });

let loop = null;
let boardTicket = 0;
let sent = false;
let syncing = false;
let currentEntryId = "";
let pointerHeld = false;
const heldKeys = new Set();

const pendingCount = computed(
  () => pendingList.value.filter((item) => item.status !== "rejected").length,
);

const pendingSummary = computed(() => {
  const waiting = pendingCount.value;
  const rejected = pendingList.value.length - waiting;
  if (waiting && rejected) {
    return `${waiting} ${t("run.pending")}, ${rejected} ${t("run.stateRejected")}`;
  }
  if (waiting) return `${waiting} ${t("run.pending")}`;
  return `${rejected} ${t("run.stateRejected")}`;
});

const submitLine = computed(() => {
  const current = submitState.value;
  if (!current.state) return "";
  if (current.state === "sending") return t("run.sending");
  if (current.state === "synced") return t("run.submitted");
  if (current.state === "rejected") return `${t("run.rejected")} ${current.error}`.trim();
  if (current.state === "queued") {
    const status = online.value ? t("run.queuedPending") : t("run.queuedOffline");
    const pending = pendingList.value.find((item) => item.id === currentEntryId);
    return `${status}${pending?.lastError ? ` ${t("run.lastError")} ${pending.lastError}` : ""}`;
  }
  return "";
});

// the queue holds both games, so a queued roof run shows its own mode name
// even when it is listed from kerf
function modeLabel(game) {
  for (const list of [
    { modes: CAVE_MODES, score: kerfScoreGame },
    { modes: ROOF_MODES, score: roofScoreGame },
  ]) {
    const mode = list.modes.find((item) => list.score(item.id) === game);
    if (mode) return t(`run.modes.${mode.id}`);
  }
  return game;
}

function pendingState(item) {
  if (item.status === "rejected") return t("run.stateRejected");
  if (item.status === "syncing") return t("run.stateSyncing");
  return t("run.statePending");
}

function format(value) {
  return Math.floor(Number(value) || 0).toLocaleString();
}

function storedBest(key) {
  const current = Number(localStorage.getItem(key) || 0);
  if (current) return current;
  const older = key.replace("eireRunBest:kerf", "eireRunBest:cave");
  if (older === key) return 0;
  return Number(localStorage.getItem(older) || 0);
}

function refreshName() {
  playerName.value = racingPlayerName();
  menuBest.value = storedBest(bestKey());
}

function bestKey() {
  if (kind.value === "roof") {
    return roofMode.value === "endurance" ? "eireRunBest:roof" : `eireRunBest:roof:${roofMode.value}`;
  }
  if (kerfMode.value === "normal") return "eireRunBest:kerf";
  return `eireRunBest:kerf:${kerfMode.value}`;
}

function pickMode(mode) {
  if (kind.value === "roof") roofMode.value = mode;
  else kerfMode.value = mode;
  refreshName();
}

function boardGame() {
  if (boardFrom.value === "over" && result.value?.game) return result.value.game;
  return kind.value === "roof" ? roofScoreGame(roofMode.value) : kerfScoreGame(kerfMode.value);
}

function playerKey(name) {
  return String(name || "a guy").trim().toLowerCase();
}

function localBest(modeId) {
  if (kind.value === "roof") {
    const key = modeId === "endurance" ? "eireRunBest:roof" : `eireRunBest:roof:${modeId}`;
    return Number(localStorage.getItem(key) || 0);
  }
  const key = modeId === "normal" ? "eireRunBest:kerf" : `eireRunBest:kerf:${modeId}`;
  return storedBest(key);
}

function markYourBest(list) {
  const you = playerKey(playerName.value);
  let marked = false;
  return (list || []).map((row) => {
    const yours = playerKey(row.name) === you && !marked;
    if (yours) marked = true;
    return { ...row, you: yours };
  });
}

function hasStoredName() {
  return Boolean(localStorage.getItem("eirePlayerName") || localStorage.getItem("laneRunnerName"));
}

function bind() {
  loop?.destroy();
  if (!canvas.value) return;
  loop = createRunLoop(canvas.value, kind.value, {
    onFrame(state) {
      waiting.value = Boolean(state.waiting);
      hud.score = state.score;
      hud.extra =
        kind.value === "roof" ? state.jumps : Math.round(kerfWalls(state.distance, state).gap);
    },
    onEnd(run) {
      finish(run);
    },
  });
}

function start() {
  if (!loop) bind();
  sent = false;
  paused.value = false;
  waiting.value = kind.value === "kerf";
  hud.score = 0;
  hud.extra = 0;
  screen.value = "play";
  loop.start(selectedMode.value);
  syncHold();
}

function retry() {
  start();
}

function goMenu() {
  loop?.abandon();
  paused.value = false;
  screen.value = "menu";
  refreshName();
}

function finish(run) {
  paused.value = false;
  const previous = storedBest(bestKey());
  if (run.score > previous) {
    localStorage.setItem(bestKey(), String(run.score));
    bestNote.value = previous > 0 ? t("run.newBest") : "";
  } else {
    bestNote.value = "";
  }
  const death =
    kind.value === "roof"
      ? run.reason === "wall"
        ? t("run.roof.deathWall")
        : t("run.roof.deathMiss")
      : t("run.kerf.death");
  result.value = { ...run, title: death };
  noteAchievements(run);
  askName.value = !hasStoredName();
  screen.value = "over";
  refreshName();
  submitState.value = { state: "", error: "" };
  // the run is written down before anything is sent, so a reload on the result
  // screen keeps it, and an offline finish is queued instead of lost
  currentEntryId = enqueue(run);
  if (!askName.value) submit();
  else nextTick(() => nameInput.value?.focus());
}

function noteAchievements(run) {
  if (kind.value !== "kerf") {
    freshAchievements.value = [];
    return;
  }
  const granted = grantCaveAchievements(achievementSave.value, run);
  achievementSave.value = granted.save;
  saveCaveAchievements(granted.save);
  freshAchievements.value = granted.fresh.map((item) => ({
    ...item,
    name: achCopy(item.id, "name", item.name),
    text: achCopy(item.id, "text", item.text),
  }));
}

function openAchievements() {
  if (kind.value !== "kerf") return;
  if (screen.value !== "achievements") {
    achievementFrom.value = screen.value === "board" || screen.value === "compare" ? boardFrom.value : screen.value;
  }
  screen.value = "achievements";
}

function closeAchievements() {
  screen.value = achievementFrom.value === "achievements" ? "menu" : achievementFrom.value;
}

async function submit() {
  if (sent) return;
  sent = true;
  submitState.value = { state: "sending", error: "" };
  await sendQueue();
}

// the queue is the only path to the board: a run is written down first, then
// flushed. if the flush fails the entry stays, so a reload does not lose it
async function sendQueue() {
  if (syncing) return;
  // a known-offline browser is not asked to try: the entry waits for the
  // online event instead of sitting on a request that will time out
  if (!online.value) {
    if (result.value) submitState.value = { state: "queued", error: "" };
    return;
  }
  syncing = true;
  try {
    const report = await flushPending({ list: pendingList.value });
    pendingList.value = report.pending;
    if (!result.value) return;
    if (report.blocked) {
      // no database at all: nothing was tried, so nothing is charged against
      // the entry. the leaderboard panel explains the missing config
      submitState.value = { state: "queued", error: "" };
      return;
    }

    const id = currentEntryId;
    if (!id) return;
    const dead = report.rejected.find((item) => item.id === id);
    const landed = report.submitted.find((item) => item.id === id);
    if (dead) {
      submitState.value = { state: "rejected", error: dead.lastError };
    } else if (landed) {
      submitState.value = { state: "synced", error: "" };
      await noteRank(landed);
    } else if (pendingList.value.some((item) => item.id === id)) {
      submitState.value = { state: "queued", error: "" };
    }
  } finally {
    syncing = false;
  }
}

async function noteRank(entry) {
  if (kind.value !== "kerf") return;
  const board = await ensureGameDb().getRunScores(entry.game, "global");
  if (!board.ok) return;
  const rank = rankOnBoard(board.rows, entry.score);
  if (!rank) return;
  const granted = grantCaveAchievements(achievementSave.value, { ranked: true, rank });
  achievementSave.value = granted.save;
  saveCaveAchievements(granted.save);
  if (granted.fresh.length) {
    const localized = granted.fresh.map((item) => ({
      ...item,
      name: achCopy(item.id, "name", item.name),
      text: achCopy(item.id, "text", item.text),
    }));
    freshAchievements.value = [...freshAchievements.value, ...localized];
  }
}

function enqueue(run) {
  const game =
    run.game || (kind.value === "roof" ? roofScoreGame(roofMode.value) : kerfScoreGame(kerfMode.value));
  const entry = scoreEntry({ ...run, game, name: racingPlayerName() });
  if (!entry) return "";
  pendingList.value = writePending(queueScore(pendingList.value, entry));
  return entry.id;
}

function dropPending(id) {
  pendingList.value = dismissRejected(pendingList.value, id);
  if (currentEntryId === id) submitState.value = { state: "", error: "" };
}

function retryRejected(id) {
  pendingList.value = requeueRejected(pendingList.value, id);
  retryPending();
}

function retryPending() {
  pendingStatus.value = t("run.sending");
  sendQueue().then(() => {
    pendingStatus.value = pendingList.value.length ? t("run.stillQueued") : t("run.allSent");
  });
}

function openPending() {
  if (screen.value !== "pending") pendingFrom.value = screen.value;
  screen.value = "pending";
  const { waiting, rejected, total } = summarize(pendingList.value);
  if (!total) pendingStatus.value = t("run.nothingQueued");
  else if (waiting) pendingStatus.value = `${waiting} ${t("run.waitingToSend")}`;
  else pendingStatus.value = `${rejected} ${t("run.stateRejected")}`;
}

function closePending() {
  screen.value = pendingFrom.value === "pending" ? "menu" : pendingFrom.value;
  if (screen.value === "menu") refreshName();
}

function saveScore() {
  setPlayerName(nameDraft.value);
  askName.value = false;
  refreshName();
  if (currentEntryId) pendingList.value = renameQueued(pendingList.value, currentEntryId, racingPlayerName());
  if (result.value) submit();
}

function openName() {
  nameDraft.value = localStorage.getItem("eirePlayerName") || localStorage.getItem("laneRunnerName") || "";
  screen.value = "name";
  nextTick(() => menuNameInput.value?.focus());
}

function saveMenuName() {
  setPlayerName(nameDraft.value);
  refreshName();
  screen.value = "menu";
}

async function openBoard(nextPeriod) {
  if (screen.value !== "board") {
    boardFrom.value = screen.value === "over" ? "over" : "menu";
  }
  period.value = nextPeriod;
  screen.value = "board";
  boardStatus.value = t("run.loading");
  rows.value = [];
  const ticket = ++boardTicket;
  const response = await ensureGameDb().getRunScores(boardGame(), nextPeriod);
  if (ticket !== boardTicket) return;

  if (!response.ok) {
    boardStatus.value = ensureGameDb().ready()
      ? boardError(response.error)
      : t("run.supabaseMissing");
    return;
  }

  rows.value = response.rows;
  const periodLabel = nextPeriod === "weekly" ? t("run.weekly") : t("run.global");
  boardStatus.value = response.rows.length
    ? `${periodLabel} ${t("run.top50")}`
    : t("run.noScores");
}

function boardError(error) {
  const text = String(error || t("run.dbError"));
  if (/run_scores|schema cache|relation|check constraint|kerf-slow|kerf-glide|kerf-flip|kerf-narrow|kerf-random|roof-short/i.test(text)) {
    return `${text}. ${t("run.schemaHint")}`;
  }
  return `${t("run.dbError")}: ${text}`;
}

function closeBoard() {
  screen.value = boardFrom.value;
  if (screen.value === "menu") refreshName();
}

async function openCompare(nextPeriod) {
  if (screen.value !== "compare") {
    compareFrom.value = screen.value === "board" ? boardFrom.value : screen.value;
  }
  period.value = nextPeriod;
  screen.value = "compare";
  compareStatus.value = t("run.loading");
  refreshName();
  const ticket = ++boardTicket;
  const list = kind.value === "roof" ? ROOF_MODES : CAVE_MODES;
  const scoreOf = kind.value === "roof" ? roofScoreGame : kerfScoreGame;
  const responses = await Promise.all(
    list.map((mode) => ensureGameDb().getRunScores(scoreOf(mode.id), nextPeriod)),
  );
  if (ticket !== boardTicket || screen.value !== "compare") return;

  const failed = responses.find((response) => !response.ok);
  const periodLabel = nextPeriod === "weekly" ? t("run.weekly") : t("run.global");
  if (failed) {
    compareStatus.value = ensureGameDb().ready()
      ? boardError(failed.error)
      : t("run.supabaseMissing");
  } else {
    compareStatus.value = `${periodLabel} ${t("run.top50")}.`;
  }

  compareCols.value = list.map((mode, index) => {
    const response = responses[index];
    const ranked = markYourBest(response.ok ? response.rows : []);
    const listed = ranked.find((row) => row.you);
    const saved = nextPeriod === "global" ? localBest(mode.id) : 0;
    return {
      id: mode.id,
      label: t(`run.modes.${mode.id}`),
      rows: ranked,
      you: Math.max(listed ? listed.score : 0, saved),
    };
  });
}

function closeCompare() {
  screen.value = compareFrom.value === "compare" ? "menu" : compareFrom.value;
  if (screen.value === "menu") refreshName();
}

function syncHold() {
  loop?.setHold(pointerHeld || heldKeys.size > 0);
}

function onKeyDown(event) {
  const tag = event.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (event.key === "Escape") {
    event.preventDefault();
    if (screen.value === "play") goMenu();
    else if (screen.value === "board") closeBoard();
    else if (screen.value === "compare") closeCompare();
    else if (screen.value === "achievements") closeAchievements();
    else if (screen.value === "pending") closePending();
    else if (screen.value === "name") screen.value = "menu";
    else if (screen.value === "over") goMenu();
    return;
  }

  if (
    screen.value === "menu" &&
    (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW")
  ) {
    event.preventDefault();
    if (event.repeat) return;
    if (kind.value === "kerf") heldKeys.add(event.code);
    start();
    return;
  }

  if (event.code === "Space" && screen.value === "over" && !askName.value) {
    event.preventDefault();
    if (!event.repeat) retry();
    return;
  }

  if (screen.value !== "play") return;

  if (event.key === "p" || event.key === "P") {
    event.preventDefault();
    paused.value = loop?.togglePause() || false;
    return;
  }

  const climb = event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW";
  if (!climb) return;
  event.preventDefault();
  if (kind.value === "roof") {
    if (!event.repeat) loop?.tap();
    return;
  }
  heldKeys.add(event.code);
  syncHold();
}

function onKeyUp(event) {
  if (event.code !== "Space" && event.code !== "ArrowUp" && event.code !== "KeyW") return;
  heldKeys.delete(event.code);
  syncHold();
}

function onPointerDown(event) {
  if (screen.value !== "play" || paused.value) return;
  if (event.target !== canvas.value) return;
  event.preventDefault();
  if (kind.value === "roof") {
    loop?.tap();
    return;
  }
  pointerHeld = true;
  syncHold();
}

function onPointerUp() {
  pointerHeld = false;
  syncHold();
}

function onBlur() {
  pointerHeld = false;
  heldKeys.clear();
  syncHold();
}

function onOnline() {
  online.value = true;
  // the connection came back: send what is waiting, and refresh a board that
  // was opened while offline
  if (pendingList.value.length) sendQueue();
  if (screen.value === "board") openBoard(period.value);
  if (screen.value === "compare") openCompare(period.value);
}

function onOffline() {
  online.value = false;
}

watch(kind, () => {
  loop?.abandon();
  paused.value = false;
  screen.value = "menu";
  refreshName();
  nextTick(() => {
    bind();
    applyLaunchQuery();
  });
});

function applyLaunchQuery() {
  const asked = typeof route.query.mode === "string" ? route.query.mode : "";
  if (kind.value === "roof") {
    if (asked) roofMode.value = normalizeRoofMode(asked);
  } else if (asked) {
    kerfMode.value = normalizeKerfMode(asked);
  }
  refreshName();
  if (route.query.go === "1") nextTick(start);
}

onMounted(() => {
  document.body.classList.add("run-page");
  achievementSave.value = loadCaveAchievements();
  online.value = typeof navigator === "undefined" ? true : navigator.onLine !== false;
  // a run too old to send is dropped here rather than offered on the panel
  pendingList.value = writePending(readPending().filter((entry) => !isExpired(entry)));
  refreshName();
  bind();
  applyLaunchQuery();
  // a queue left over from a previous visit goes out as soon as the page opens
  if (pendingList.value.length && online.value) sendQueue();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
});

onUnmounted(() => {
  loop?.destroy();
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
  window.removeEventListener("blur", onBlur);
  window.removeEventListener("online", onOnline);
  window.removeEventListener("offline", onOffline);
  document.body.classList.remove("run-page");
});
</script>
