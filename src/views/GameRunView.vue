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
            <button class="primary" type="button" @click="start">start</button>
            <button type="button" @click="openBoard('global')">leaderboard</button>
            <button type="button" @click="openCompare('global')">compare</button>
            <button v-if="kind === 'kerf'" type="button" @click="openAchievements">achievements</button>
            <button type="button" @click="openName">set name</button>
          </div>
          <p class="hint">{{ meta.hint }}</p>
          <p class="saved-name">player: {{ playerName }}</p>
          <p v-if="menuBest" class="saved-name">best: {{ format(menuBest) }}</p>
          <p class="hint">
            <router-link to="/games">← games</router-link>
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
            <div><span>score</span><strong>{{ format(hud.score) }}</strong></div>
            <div><span>{{ meta.extra }}</span><strong>{{ format(hud.extra) }}</strong></div>
          </div>
          <button class="quit-btn" type="button" @click="goMenu">menu</button>
          <div class="pause-hint">p = pause · esc = menu</div>
          <div v-if="paused" class="paused">paused</div>
          <div v-else-if="waiting" class="paused wait-hint">hold</div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'over' }">
        <div v-if="result" class="panel">
          <h2>{{ result.title }}</h2>
          <div class="results">
            <div><span>score</span><strong>{{ format(result.score) }}</strong></div>
            <div><span>time</span><strong>{{ result.time.toFixed(1) }}s</strong></div>
            <div v-if="kind === 'roof'">
              <span>jumps</span><strong>{{ result.jumps }}</strong>
            </div>
          </div>
          <p v-if="bestNote" class="best-note">{{ bestNote }}</p>
          <ul v-if="freshAchievements.length" class="fresh-list">
            <li v-for="item in freshAchievements" :key="item.id">{{ item.name }} — {{ item.text }}</li>
          </ul>
          <div v-if="askName" class="name-prompt">
            <label for="run-name">enter your name</label>
            <input
              id="run-name"
              ref="nameInput"
              v-model="nameDraft"
              maxlength="16"
              autocomplete="nickname"
              placeholder="a guy"
              @keydown.enter.prevent="saveScore"
            />
            <button class="primary" type="button" @click="saveScore">save score</button>
          </div>
          <div class="menu-buttons">
            <button class="primary" type="button" @click="retry">retry</button>
            <button type="button" @click="goMenu">menu</button>
            <button type="button" @click="openBoard('global')">leaderboard</button>
            <button type="button" @click="openCompare('global')">compare</button>
            <button v-if="kind === 'kerf'" type="button" @click="openAchievements">achievements</button>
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
              global
            </button>
            <button
              type="button"
              :class="{ active: period === 'weekly' }"
              @click="openBoard('weekly')"
            >
              weekly
            </button>
            <button type="button" @click="openCompare(period)">compare</button>
          </div>
          <p class="status">{{ boardStatus }}</p>
          <ol class="scores">
            <li v-for="row in rows" :key="row.id">
              <span class="score-name">{{ row.name || "a guy" }}</span>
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
              global
            </button>
            <button
              type="button"
              :class="{ active: period === 'weekly' }"
              @click="openCompare('weekly')"
            >
              weekly
            </button>
          </div>
          <p class="status">{{ compareStatus }}</p>
          <div class="compare-grid">
            <section v-for="col in compareCols" :key="col.id" class="compare-col">
              <h3>{{ col.label }}</h3>
              <p class="you-line">you {{ col.you ? format(col.you) : "—" }}</p>
              <ol class="scores">
                <li v-for="row in col.rows" :key="row.id" :class="{ you: row.you }">
                  <span class="score-name">{{ row.name || "a guy" }}</span>
                  <span class="score-number">{{ format(row.score) }}</span>
                </li>
              </ol>
              <p v-if="!col.rows.length" class="status">none yet</p>
            </section>
          </div>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'achievements' }">
        <div class="panel">
          <div class="leaderboard-head">
            <h2>achievements</h2>
            <button type="button" @click="closeAchievements">x</button>
          </div>
          <p class="status">{{ achievementCount }} of {{ achievementList.length }}</p>
          <ul class="achieve-list">
            <li v-for="item in achievementList" :key="item.id" :class="{ got: item.got }">
              <strong>{{ item.name }}</strong>
              <span>{{ item.text }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section class="screen overlay" :class="{ active: screen === 'name' }">
        <div class="panel small-panel">
          <h2>what should we call you?</h2>
          <input
            ref="menuNameInput"
            v-model="nameDraft"
            maxlength="16"
            autocomplete="nickname"
            placeholder="a guy"
            @keydown.enter.prevent="saveMenuName"
          />
          <div class="menu-buttons">
            <button class="primary" type="button" @click="saveMenuName">save</button>
            <button type="button" @click="screen = 'menu'">cancel</button>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { racingPlayerName, setPlayerName } from "@/data/profile.js";
import {
  CAVE_MODES,
  ROOF_MODES,
  kerfScoreGame,
  kerfWalls,
  deathTitle,
  roofScoreGame,
  runMeta,
} from "@/games/run/logic.js";
import {
  CAVE_ACHIEVEMENTS,
  emptyCaveAchievements,
  grantCaveAchievements,
  loadCaveAchievements,
  rankOnBoard,
  saveCaveAchievements,
} from "@/games/run/achievements.js";
import { createRunLoop } from "@/games/run/loop.js";
import { ensureGameDb } from "@/games/ensureDb.js";
import "@/games/run/style.css";

const props = defineProps({
  game: { type: String, required: true },
});

const kind = computed(() => (props.game === "roof" ? "roof" : "kerf"));
const meta = computed(() => runMeta(kind.value));
const kerfMode = ref("normal");
const roofMode = ref("endurance");
const modes = computed(() => (kind.value === "roof" ? ROOF_MODES : CAVE_MODES));
const selectedMode = computed(() => (kind.value === "roof" ? roofMode.value : kerfMode.value));
const tagline = computed(() => {
  if (kind.value === "roof") {
    if (roofMode.value === "short") return "the roofs get shorter. the gaps get wider.";
    return meta.value.tagline;
  }
  if (kerfMode.value === "slow") return "same kerf. the gap closes later.";
  if (kerfMode.value === "glide") return "the gap closes like normal. you fly slower.";
  if (kerfMode.value === "flip") return "hold to drop. let go to climb.";
  if (kerfMode.value === "narrow") return "the gap starts tight and stays there.";
  if (kerfMode.value === "random") return "a new kerf every run. the gap still closes.";
  return meta.value.tagline;
});
const compareTitle = computed(() => (kind.value === "roof" ? "both" : "all six"));
const boardTitle = computed(() => {
  const list = kind.value === "roof" ? ROOF_MODES : CAVE_MODES;
  const score = kind.value === "roof" ? roofScoreGame : kerfScoreGame;
  const label = list.find((mode) => score(mode.id) === boardGame())?.label;
  return label ? `${label} leaderboard` : "leaderboard";
});
const achievementList = computed(() =>
  CAVE_ACHIEVEMENTS.map((item) => ({
    ...item,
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
const boardStatus = ref("loading...");
const period = ref("global");
const boardFrom = ref("menu");
const compareFrom = ref("menu");
const compareStatus = ref("loading...");
const compareCols = ref([]);
const achievementSave = ref(emptyCaveAchievements());
const achievementFrom = ref("menu");
const freshAchievements = ref([]);
const canvas = ref(null);
const nameInput = ref(null);
const menuNameInput = ref(null);
const hud = reactive({ score: 0, extra: 0 });

let loop = null;
let boardTicket = 0;
let sent = false;
let pointerHeld = false;
const heldKeys = new Set();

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
    bestNote.value = previous > 0 ? "new best" : "";
  } else {
    bestNote.value = "";
  }
  result.value = { ...run, title: deathTitle(kind.value, run.reason) };
  noteAchievements(run);
  askName.value = !hasStoredName();
  screen.value = "over";
  refreshName();
  if (!askName.value) submit(run);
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
  freshAchievements.value = granted.fresh;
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

async function submit(run) {
  if (sent) return;
  sent = true;
  const game = run.game || (kind.value === "roof" ? roofScoreGame(roofMode.value) : kerfScoreGame(kerfMode.value));
  const name = racingPlayerName();
  const response = await ensureGameDb().submitRunScore({
    ...run,
    game,
    name,
  });
  if (!response.ok) {
    if (ensureGameDb().ready()) console.warn("score submission failed:", response.error);
    return;
  }
  if (kind.value !== "kerf") return;
  const board = await ensureGameDb().getRunScores(game, "global");
  if (!board.ok) return;
  const rank = rankOnBoard(board.rows, run.score);
  if (!rank) return;
  const granted = grantCaveAchievements(achievementSave.value, { ranked: true, rank });
  achievementSave.value = granted.save;
  saveCaveAchievements(granted.save);
  if (granted.fresh.length) freshAchievements.value = [...freshAchievements.value, ...granted.fresh];
}

function saveScore() {
  setPlayerName(nameDraft.value);
  askName.value = false;
  refreshName();
  if (result.value) submit(result.value);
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
  boardStatus.value = "loading...";
  rows.value = [];
  const ticket = ++boardTicket;
  const response = await ensureGameDb().getRunScores(boardGame(), nextPeriod);
  if (ticket !== boardTicket) return;

  if (!response.ok) {
    boardStatus.value = ensureGameDb().ready()
      ? boardError(response.error)
      : "supabase is not configured. set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.";
    return;
  }

  rows.value = response.rows;
  boardStatus.value = response.rows.length
    ? `${nextPeriod} top 50`
    : "no scores yet. civilization awaits.";
}

function boardError(error) {
  const text = String(error || "database error");
  if (/run_scores|schema cache|relation|check constraint|kerf-slow|kerf-glide|kerf-flip|kerf-narrow|kerf-random|roof-short/i.test(text)) {
    return `${text}. run src/games/run/supabase.sql again so each mode can save.`;
  }
  return `database error: ${text}`;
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
  compareStatus.value = "loading...";
  refreshName();
  const ticket = ++boardTicket;
  const list = kind.value === "roof" ? ROOF_MODES : CAVE_MODES;
  const scoreOf = kind.value === "roof" ? roofScoreGame : kerfScoreGame;
  const responses = await Promise.all(
    list.map((mode) => ensureGameDb().getRunScores(scoreOf(mode.id), nextPeriod)),
  );
  if (ticket !== boardTicket || screen.value !== "compare") return;

  const failed = responses.find((response) => !response.ok);
  if (failed) {
    compareStatus.value = ensureGameDb().ready()
      ? boardError(failed.error)
      : "supabase is not configured. set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.";
  } else {
    compareStatus.value = `${nextPeriod} top 50. your best is marked.`;
  }

  compareCols.value = list.map((mode, index) => {
    const response = responses[index];
    const list = markYourBest(response.ok ? response.rows : []);
    const listed = list.find((row) => row.you);
    const saved = nextPeriod === "global" ? localBest(mode.id) : 0;
    return {
      id: mode.id,
      label: mode.label,
      rows: list,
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

watch(kind, () => {
  loop?.abandon();
  paused.value = false;
  screen.value = "menu";
  refreshName();
  nextTick(bind);
});

onMounted(() => {
  document.body.classList.add("run-page");
  achievementSave.value = loadCaveAchievements();
  refreshName();
  bind();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("blur", onBlur);
});

onUnmounted(() => {
  loop?.destroy();
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
  window.removeEventListener("blur", onBlur);
  document.body.classList.remove("run-page");
});
</script>
