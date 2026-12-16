<template>
  <main class="hexle">
    <section v-if="screen === 'ready'" class="ready">
      <h1>hexle.</h1>
      <p class="intro">
        wordle, except the word is a four-digit hexadecimal number. every hex number is a
        legal guess, so there is nothing to memorise.
      </p>

      <div class="how">
        <h2>how a guess is scored</h2>
        <ul>
          <li>
            <span class="chip exact">f</span> right digit, right place.
          </li>
          <li>
            <span class="chip near">f</span> right digit, wrong place. a digit counts as
            yellow only as often as the number contains it.
          </li>
          <li>
            <span class="chip miss">f</span> the digit is not in the number at all.
          </li>
          <li>
            each row also gets an arrow: <strong class="arrow">↑</strong> the number is
            bigger than your guess, <strong class="arrow">↓</strong> it is smaller. that
            comparison is what makes a digit puzzle playable.
          </li>
          <li>one daily number per utc day, or practice all you like. eight guesses.</li>
        </ul>
      </div>

      <p class="meta">
        {{ dateKey }} · streak: <strong>{{ streak }}</strong>
      </p>

      <div v-if="daily.done" class="daily-done">
        <p class="eyebrow">today's daily</p>
        <p class="verdict" :class="{ won: daily.won }">
          {{ daily.won ? `solved in ${daily.guesses.length}` : "missed" }}
        </p>
        <p class="answer-line">
          the number was <strong class="mono">{{ daySecret }}</strong>
        </p>
        <div v-if="finishedGame" class="mini">
          <div v-for="(row, index) in finishedGame.rows" :key="index" class="mini-row">
            <span
              v-for="(mark, at) in row.marks"
              :key="at"
              class="chip"
              :class="mark"
            >{{ row.guess[at] }}</span>
            <span class="arrow">{{ arrowFor(row.direction) }}</span>
          </div>
        </div>
      </div>

      <div class="actions">
        <button v-if="!daily.done" type="button" @click="startDaily">
          {{ daily.guesses.length ? "continue daily" : "play daily" }}
        </button>
        <button type="button" :class="{ ghost: !daily.done }" @click="startPractice">
          practice
        </button>
        <button
          v-if="daily.done"
          type="button"
          class="ghost"
          @click="shareDaily"
        >
          {{ shareNote || "copy result" }}
        </button>
      </div>

      <p class="hint">
        the daily locks when it ends, win or lose. practice numbers are always different
        from today's number.
      </p>
      <p class="back"><router-link to="/games">← games</router-link></p>
    </section>

    <section v-else-if="screen === 'play' && game" class="play">
      <header class="play-top">
        <p class="eyebrow">
          {{ mode === "daily" ? `daily · ${dateKey}` : "practice" }}
        </p>
        <p class="left">
          <strong>{{ guessesLeft(game) }}</strong>
          {{ guessesLeft(game) === 1 ? "guess" : "guesses" }} left
        </p>
      </header>

      <div class="board" role="grid" aria-label="hexle board">
        <div
          v-for="(row, index) in displayedRows"
          :key="index"
          class="row"
          :class="{ live: row.live }"
          role="row"
        >
          <span
            v-for="(cell, at) in row.cells"
            :key="at"
            class="cell"
            :class="[cell.mark, { filled: cell.digit, caret: cell.caret }]"
            role="gridcell"
          >{{ cell.digit }}</span>
          <span class="arrow" :class="{ hot: row.arrow === 'up' }">
            {{ arrowFor(row.arrow) }}
          </span>
        </div>
      </div>

      <p v-if="message" class="say">{{ message }}</p>

      <div class="keypad" role="group" aria-label="hex digits">
        <button
          v-for="digit in digits"
          :key="digit"
          type="button"
          :class="keyStates[digit] || ''"
          @click="press(digit)"
        >
          {{ digit }}
        </button>
      </div>
      <div class="keys">
        <button type="button" class="ghost" @click="back">delete</button>
        <button type="button" :disabled="game.draft.length < LENGTH" @click="guess">
          enter
        </button>
        <button type="button" class="ghost" @click="quit">quit</button>
      </div>
      <p class="hint">
        type with the keyboard too. enter submits, backspace deletes.
      </p>
    </section>

    <section v-else-if="screen === 'done' && game" class="done">
      <p class="eyebrow">{{ mode === "daily" ? `daily · ${dateKey}` : "practice" }}</p>
      <h1 class="verdict" :class="{ won: won }">{{ won ? "solved." : "out." }}</h1>
      <p class="answer-line">
        the number was <strong class="mono">{{ game.secret }}</strong>
        <span v-if="won">· {{ game.rows.length }}/{{ game.limit }}</span>
        <span v-else>· {{ valueOf(game.secret) }} in decimal</span>
      </p>

      <div class="board settled">
        <div v-for="(row, index) in game.rows" :key="index" class="row">
          <span
            v-for="(mark, at) in row.marks"
            :key="at"
            class="cell"
            :class="mark"
          >{{ row.guess[at] }}</span>
          <span class="arrow">{{ arrowFor(row.direction) }}</span>
        </div>
      </div>

      <p v-if="mode === 'daily'" class="hint">
        {{
          won
            ? "daily locked in. the streak lives another day."
            : "daily over. the streak resets, and a new number arrives at utc midnight."
        }}
        streak: <strong>{{ streak }}</strong>
      </p>

      <div class="actions">
        <button type="button" @click="share">{{ shareNote || "copy result" }}</button>
        <button type="button" class="ghost" @click="startPractice">practice</button>
        <button type="button" class="ghost" @click="toReady">← hexle</button>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { utcDateKey } from "../flags/flags.js";
import {
  GUESS_LIMIT,
  LENGTH,
  SYMBOLS,
  addChar,
  guessesLeft,
  isHexChar,
  isOver,
  isWon,
  keyStates as markKeys,
  removeChar,
  replay,
  shareText,
  startGame,
  submit,
  valueOf,
} from "./logic.js";
import {
  dailySecret,
  loadDaily,
  randomSecret,
  recordDaily,
  saveGuesses,
  visibleStreak,
} from "./daily.js";

const route = useRoute();

const digits = SYMBOLS.split("");
const screen = ref("ready");
const mode = ref("daily");
const dateKey = ref(utcDateKey());
const daily = ref(loadDaily(dateKey.value));
const game = ref(null);
const shareNote = ref("");
const message = ref("");

const won = computed(() => Boolean(game.value && isWon(game.value)));
const streak = computed(() => visibleStreak(daily.value, dateKey.value));
const daySecret = computed(() => dailySecret(dateKey.value));
const keyStates = computed(() => markKeys(game.value?.rows || []));

// the finished daily, rebuilt from stored guesses so it can be shown again
const finishedGame = computed(() => {
  if (!daily.value.done || !daily.value.guesses.length) return null;
  return replay(daySecret.value, daily.value.guesses, GUESS_LIMIT);
});

const displayedRows = computed(() => {
  const current = game.value;
  if (!current) return [];
  const rows = [];
  for (let index = 0; index < current.limit; index += 1) {
    const played = current.rows[index];
    if (played) {
      rows.push({
        cells: [...played.guess].map((digit, at) => ({
          digit,
          mark: played.marks[at],
        })),
        arrow: played.direction,
        live: false,
      });
      continue;
    }
    if (index === current.rows.length && !isOver(current)) {
      rows.push({
        cells: Array.from({ length: LENGTH }, (_, at) => ({
          digit: current.draft[at] || "",
          caret: at === current.draft.length,
          mark: "",
        })),
        arrow: "none",
        live: true,
      });
      continue;
    }
    rows.push({
      cells: Array.from({ length: LENGTH }, () => ({ digit: "", mark: "" })),
      arrow: "none",
      live: false,
    });
  }
  return rows;
});

function arrowFor(direction) {
  if (direction === "up") return "↑";
  if (direction === "down") return "↓";
  if (direction === "hit") return "✓";
  return "";
}

function syncDay() {
  const next = utcDateKey();
  if (next === dateKey.value && daily.value.dateKey === next) return;
  dateKey.value = next;
  daily.value = loadDaily(next);
}

function startDaily() {
  syncDay();
  if (daily.value.done) return;
  mode.value = "daily";
  message.value = "";
  shareNote.value = "";
  // resume a daily that was started and then left, rather than losing the day
  game.value = replay(daySecret.value, daily.value.guesses, GUESS_LIMIT);
  screen.value = "play";
}

function startPractice() {
  syncDay();
  mode.value = "practice";
  message.value = "";
  shareNote.value = "";
  game.value = startGame(randomSecret(Math.random, daySecret.value), GUESS_LIMIT);
  screen.value = "play";
}

function toReady() {
  syncDay();
  game.value = null;
  screen.value = "ready";
}

/** Remember an unfinished daily so leaving the page does not waste the day. */
function keepDaily() {
  if (mode.value !== "daily" || !game.value || screen.value !== "play") return;
  if (isOver(game.value)) return;
  daily.value = saveGuesses({
    dateKey: dateKey.value,
    guesses: game.value.rows.map((row) => row.guess),
  });
}

function quit() {
  if (mode.value === "daily") {
    keepDaily();
    toReady();
    return;
  }
  toReady();
}

function press(digit) {
  const current = game.value;
  if (!current || screen.value !== "play") return;
  if (isOver(current)) return;
  message.value = "";
  game.value = addChar(current, digit);
}

function back() {
  const current = game.value;
  if (!current || screen.value !== "play") return;
  message.value = "";
  game.value = removeChar(current);
}

function guess() {
  const current = game.value;
  if (!current || screen.value !== "play") return;
  const result = submit(current);
  if (result.error === "short") {
    message.value = `a guess is ${LENGTH} digits.`;
    return;
  }
  if (result.error === "repeat") {
    message.value = "you already guessed that one.";
    return;
  }
  game.value = result.game;
  message.value = "";
  if (isOver(result.game)) finish();
  else keepDaily();
}

function finish() {
  const current = game.value;
  if (!current) return;
  const guesses = current.rows.map((row) => row.guess);
  if (mode.value === "daily") {
    daily.value = recordDaily({
      dateKey: dateKey.value,
      guesses,
      won: isWon(current),
    });
  }
  screen.value = "done";
}

async function copyShare(text) {
  try {
    await navigator.clipboard.writeText(text);
    shareNote.value = "copied";
  } catch {
    shareNote.value = "not copied";
  }
  window.setTimeout(() => {
    shareNote.value = "";
  }, 1800);
}

function share() {
  const current = game.value;
  if (!current) return;
  copyShare(
    shareText({
      dateKey: mode.value === "daily" ? dateKey.value : "practice",
      rows: current.rows,
      won: isWon(current),
      limit: current.limit,
      secret: current.secret,
    }),
  );
}

function shareDaily() {
  syncDay();
  const board = finishedGame.value;
  if (!board) return;
  copyShare(
    shareText({
      dateKey: dateKey.value,
      rows: board.rows,
      won: isWon(board),
      limit: board.limit,
      secret: board.secret,
    }),
  );
}

function onKeyDown(event) {
  if (screen.value !== "play") return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key;
  if (key === "Enter") {
    event.preventDefault();
    guess();
    return;
  }
  if (key === "Backspace") {
    event.preventDefault();
    back();
    return;
  }
  if (key === "Escape") {
    event.preventDefault();
    quit();
    return;
  }
  if (key.length !== 1) return;
  const lower = key.toLowerCase();
  if (!isHexChar(lower)) return;
  event.preventDefault();
  press(lower);
}

function onVisible() {
  if (document.visibilityState === "visible") syncDay();
}

onMounted(() => {
  syncDay();
  window.addEventListener("keydown", onKeyDown);
  document.addEventListener("visibilitychange", onVisible);
  if (route.query.go === "1") startPractice();
});

onBeforeUnmount(() => {
  keepDaily();
  window.removeEventListener("keydown", onKeyDown);
  document.removeEventListener("visibilitychange", onVisible);
});
</script>

<style scoped>
.hexle {
  align-items: stretch;
  justify-content: flex-start;
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 64px 24px 90px;
}

h1 {
  font-size: clamp(56px, 10vw, 92px);
  line-height: 0.92;
  letter-spacing: -4px;
  margin: 0 0 18px;
}

.intro {
  max-width: 620px;
  margin: 0 0 24px;
  color: #ccc;
  font-size: 18px;
  line-height: 1.6;
}

.how {
  max-width: 620px;
  margin: 0 0 24px;
  padding: 18px 0 0;
  border-top: 1px solid #222;
}

.how h2 {
  margin: 0 0 12px;
  color: #8d8d8d;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.how ul {
  margin: 0;
  padding: 0 0 0 1.1em;
  color: #bbb;
  font-size: 15px;
  line-height: 1.6;
}

.how li + li {
  margin-top: 9px;
}

.chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin-right: 6px;
  border: 1px solid #333;
  font-family: ui-monospace, Consolas, "Courier New", monospace;
  font-size: 15px;
  color: #fff;
  vertical-align: middle;
}

.exact {
  background: #2f6f4f;
  border-color: #2f6f4f;
  color: #fff;
}

.near {
  background: #7a6420;
  border-color: #7a6420;
  color: #fff;
}

.miss {
  background: #151515;
  border-color: #2a2a2a;
  color: #8d8d8d;
}

.arrow {
  color: #f5cf3d;
  font-size: 18px;
  line-height: 1;
  width: 1.2em;
  text-align: center;
}

.arrow.hot {
  color: #f5cf3d;
}

.meta {
  margin: 0 0 18px;
  color: #888;
  font-size: 15px;
}

.meta strong {
  color: #fff;
}

.daily-done {
  margin: 0 0 22px;
  padding: 18px 0;
  border-top: 1px solid #222;
  border-bottom: 1px solid #222;
}

.eyebrow {
  margin: 0 0 10px;
  color: #8d8d8d;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.verdict {
  margin: 0 0 8px;
  color: #fff;
  font-size: clamp(40px, 8vw, 64px);
  font-weight: 900;
  letter-spacing: -2px;
  line-height: 0.95;
}

.verdict.won {
  color: #7fd8a3;
}

.answer-line {
  margin: 0 0 16px;
  color: #888;
  font-size: 16px;
}

.mono {
  color: #fff;
  font-family: ui-monospace, Consolas, "Courier New", monospace;
  letter-spacing: 1px;
}

.mini-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.mini-row .chip {
  margin-right: 0;
}

.actions,
.keys {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

button {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid #fff;
  background: #fff;
  color: #000;
  font: inherit;
  font-size: 15px;
  cursor: pointer;
}

.ghost {
  background: transparent;
  color: #fff;
}

button:disabled {
  opacity: 0.35;
  cursor: default;
}

.hint {
  margin-top: 18px;
  color: #888;
  font-size: 15px;
  line-height: 1.55;
}

.hint strong {
  color: #fff;
}

.back {
  margin-top: 22px;
  font-size: 15px;
}

.back a {
  color: #fff;
}

.play-top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 18px;
}

.play-top .eyebrow {
  margin: 0;
}

.left {
  margin: 0;
  color: #888;
  font-size: 15px;
}

.left strong {
  color: #fff;
}

.board {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0 0 8px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  border: 1px solid #2a2a2a;
  color: #fff;
  font-family: ui-monospace, Consolas, "Courier New", monospace;
  font-size: 30px;
  text-transform: lowercase;
}

.row.live .cell.filled {
  border-color: #666;
}

.row.live .cell.caret {
  border-color: #fff;
}

.row.live .cell {
  color: #fff;
}

.board.settled {
  margin: 18px 0;
}

.say {
  margin: 0;
  color: #f5cf3d;
  font-size: 15px;
}

.keypad {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 6px;
  margin-top: 22px;
}

.keypad button {
  min-height: 52px;
  padding: 0;
  border: 1px solid #333;
  background: #000;
  color: #fff;
  font-family: ui-monospace, Consolas, "Courier New", monospace;
  font-size: 20px;
}

.keypad button.exact {
  background: #2f6f4f;
  border-color: #2f6f4f;
}

.keypad button.near {
  background: #7a6420;
  border-color: #7a6420;
}

.keypad button.miss {
  background: #151515;
  border-color: #222;
  color: #4d4d4d;
}

.done .answer-line {
  margin-bottom: 8px;
}

@media (max-width: 640px) {
  .hexle {
    padding: 48px 18px 80px;
  }

  h1 {
    letter-spacing: -2px;
  }

  .cell {
    width: 52px;
    height: 52px;
    font-size: 25px;
  }

  .keypad {
    grid-template-columns: repeat(6, 1fr);
  }

  .keypad button {
    min-height: 48px;
    font-size: 18px;
  }
}
</style>
