<template>
  <div class="awf">
    <aside class="panel">
      <header class="top">
        <div>
          <h1>actuallyworstfish</h1>
          <p class="sub">a chess bot with a talent for spectacularly throwing.</p>
        </div>
        <router-link class="back" to="/games">go back to games</router-link>
      </header>

      <div class="mode-switch" aria-label="game mode">
        <button type="button" :aria-pressed="mode === 'play'" @click="setMode('play')">play awf</button>
        <button type="button" :aria-pressed="mode === 'watch'" @click="setMode('watch')">awf vs awf</button>
      </div>

      <p class="status" :class="{ over: gameOver }" aria-live="polite">{{ statusText }}</p>

      <div class="players">
        <div class="player" :class="{ live: game.turn() === 'w' && !gameOver }">
          <span class="piece white">♔</span>
          <span>white<small>{{ playerLabel('w') }}</small></span>
        </div>
        <div class="player" :class="{ live: game.turn() === 'b' && !gameOver }">
          <span class="piece black">♚</span>
          <span>black<small>{{ playerLabel('b') }}</small></span>
        </div>
      </div>

      <div v-if="mode === 'play'" class="setting-row">
        <span>play as</span>
        <div class="choice">
          <button type="button" :aria-pressed="humanColor === 'w'" @click="setHumanColor('w')">white</button>
          <button type="button" :aria-pressed="humanColor === 'b'" @click="setHumanColor('b')">black</button>
        </div>
      </div>

      <div v-if="mode === 'watch'" class="watch-controls">
        <button type="button" :disabled="gameOver" @click="togglePause">
          {{ paused ? 'resume' : 'pause' }}
        </button>
        <label>
          pace
          <select v-model.number="pace">
            <option :value="1400">slow</option>
            <option :value="800">steady</option>
            <option :value="300">fast</option>
          </select>
        </label>
      </div>

      <div class="actions">
        <button type="button" @click="newGame">new game</button>
        <button type="button" :disabled="!canUndo" @click="undo">undo</button>
        <button type="button" @click="flipped = !flipped">flip board</button>
      </div>

      <div v-if="pendingPromotion" class="promote" aria-label="choose a promotion piece">
        <span>promote to</span>
        <button v-for="kind in ['q', 'r', 'b', 'n']" :key="kind" type="button" @click="promote(kind)">
          {{ promotionGlyph(kind) }}
        </button>
      </div>

      <div class="moves-head">
        <span>moves</span>
        <span class="move-count">{{ history.length }} ply</span>
      </div>
      <ol v-if="moveRows.length" class="moves">
        <li v-for="row in moveRows" :key="row.number">
          <span class="number">{{ row.number }}.</span>
          <span>{{ row.white }}</span>
          <span>{{ row.black }}</span>
        </li>
        <li v-if="gameOver" class="result">{{ resultText }}</li>
      </ol>
      <p v-else class="empty">no moves yet. the board is suspiciously tidy.</p>
    </aside>

    <main class="board-area">
      <div class="board-frame">
        <div class="board" role="grid" aria-label="chess board">
          <button
            v-for="square in squares"
            :key="square.name"
            type="button"
            role="gridcell"
            class="square"
            :class="squareClasses(square)"
            :aria-label="squareLabel(square)"
            @click="clickSquare(square.name)"
          >
            <span v-if="showRank(square)" class="coordinate rank">{{ square.rank }}</span>
            <span v-if="showFile(square)" class="coordinate file">{{ square.file }}</span>
            <span v-if="square.piece" class="piece" :class="square.piece.color">
              {{ pieceGlyph(square.piece) }}
            </span>
          </button>
        </div>
      </div>
      <p class="board-note">
        {{ thinking ? 'awf is calculating a bad idea…' : mode === 'watch' && paused ? 'game paused (for a tiny break)' : 'click a piece, then a square. what could go wrong.' }}
      </p>
    </main>
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref } from "vue";
import { Chess } from "chess.js";
import { getWorstMove } from "../../funnyjs.js";

const PIECES = {
  wp: "♙", wn: "♘", wb: "♗", wr: "♖", wq: "♕", wk: "♔",
  bp: "♟", bn: "♞", bb: "♝", br: "♜", bq: "♛", bk: "♚",
};
const PROMOTIONS = { q: "♛", r: "♜", b: "♝", n: "♞" };

let game = new Chess();
let botTimer;
const revision = ref(0);
const mode = ref("play");
const humanColor = ref("w");
const flipped = ref(false);
const selected = ref(null);
const pendingPromotion = ref(null);
const thinking = ref(false);
const paused = ref(false);
const pace = ref(800);

const history = computed(() => {
  revision.value;
  return game.history({ verbose: true });
});
const gameOver = computed(() => {
  revision.value;
  return game.isGameOver();
});
const squares = computed(() => {
  revision.value;
  const files = flipped.value ? "hgfedcba" : "abcdefgh";
  const ranks = flipped.value ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  return ranks.flatMap((rank) => [...files].map((file) => {
    const name = `${file}${rank}`;
    return { name, file, rank, piece: game.get(name) };
  }));
});
const legalFromSelected = computed(() => {
  revision.value;
  return selected.value ? game.moves({ square: selected.value, verbose: true }) : [];
});
const moveRows = computed(() => {
  const rows = [];
  for (let index = 0; index < history.value.length; index += 2) {
    rows.push({
      number: index / 2 + 1,
      white: history.value[index]?.san ?? "",
      black: history.value[index + 1]?.san ?? "",
    });
  }
  return rows;
});
const lastMove = computed(() => history.value.at(-1));
const isHumanTurn = computed(() => mode.value === "play" && game.turn() === humanColor.value && !thinking.value && !gameOver.value);
const canUndo = computed(() => mode.value === "play" && history.value.length > 0);
const statusText = computed(() => {
  if (gameOver.value) return resultText.value;
  if (thinking.value) return "awf is choosing its worst move…";
  if (mode.value === "watch") return paused.value ? "awf vs awf · taking a breather" : `awf vs awf · ${game.turn() === "w" ? "white" : "black"} to make a dodgy move`;
  return isHumanTurn.value ? "your turn — be a menace" : "awf is up next";
});
const resultText = computed(() => {
  if (game.isCheckmate()) return `${game.turn() === "w" ? "black" : "white"} wins by checkmate, gg`;
  if (game.isStalemate()) return "draw by stalemate — nobody has the move juice";
  if (game.isThreefoldRepetition()) return "draw by repetition — groundhog day but chess";
  if (game.isInsufficientMaterial()) return "draw, because neither side brought enough stuff";
  if (game.isDraw()) return "draw";
  return "game over";
});

function playerLabel(color) {
  if (mode.value === "watch") return "awf";
  return humanColor.value === color ? "you" : "awf";
}

function pieceGlyph(piece) {
  return PIECES[`${piece.color}${piece.type}`];
}

function promotionGlyph(kind) {
  return PROMOTIONS[kind];
}

function squareClasses(square) {
  const targetMove = legalFromSelected.value.find((move) => move.to === square.name);
  const last = lastMove.value;
  return {
    light: ("abcdefgh".indexOf(square.file) + square.rank) % 2 === 0,
    selected: selected.value === square.name,
    target: Boolean(targetMove),
    capture: Boolean(targetMove?.captured),
    recent: last?.from === square.name || last?.to === square.name,
    check: game.isCheck() && square.piece?.type === "k" && square.piece.color === game.turn(),
  };
}

function squareLabel(square) {
  const piece = square.piece ? `${square.piece.color === "w" ? "white" : "black"} ${square.piece.type}` : "empty square";
  return `${square.name}, ${piece}`;
}

function showRank(square) {
  return square.file === (flipped.value ? "h" : "a");
}

function showFile(square) {
  return square.rank === (flipped.value ? 8 : 1);
}

function cancelBot() {
  window.clearTimeout(botTimer);
  botTimer = undefined;
  thinking.value = false;
}

function scheduleBot() {
  cancelBot();
  if (game.isGameOver() || paused.value) return;
  const botTurn = mode.value === "watch" || game.turn() !== humanColor.value;
  if (!botTurn) return;

  thinking.value = true;
  botTimer = window.setTimeout(() => {
    const move = getWorstMove(game.fen(), 3);
    if (move) game.move(move);
    thinking.value = false;
    revision.value += 1;
    if (mode.value === "watch" && !game.isGameOver() && !paused.value) scheduleBot();
  }, mode.value === "watch" ? pace.value : 180);
}

function newGame() {
  cancelBot();
  game = new Chess();
  selected.value = null;
  pendingPromotion.value = null;
  paused.value = false;
  revision.value += 1;
  scheduleBot();
}

function setMode(nextMode) {
  if (mode.value === nextMode) return;
  mode.value = nextMode;
  newGame();
}

function setHumanColor(color) {
  if (humanColor.value === color) return;
  humanColor.value = color;
  flipped.value = color === "b";
  newGame();
}

function clickSquare(name) {
  if (!isHumanTurn.value || pendingPromotion.value) return;
  const candidate = legalFromSelected.value.find((move) => move.to === name);
  if (candidate) {
    if (candidate.promotion) {
      pendingPromotion.value = { from: candidate.from, to: candidate.to };
      return;
    }
    makeMove(candidate.from, candidate.to);
    return;
  }

  const piece = game.get(name);
  selected.value = piece?.color === game.turn() ? name : null;
}

function makeMove(from, to, promotion) {
  game.move({ from, to, ...(promotion ? { promotion } : {}) });
  selected.value = null;
  pendingPromotion.value = null;
  revision.value += 1;
  scheduleBot();
}

function promote(kind) {
  if (!pendingPromotion.value) return;
  makeMove(pendingPromotion.value.from, pendingPromotion.value.to, kind);
}

function undo() {
  if (!canUndo.value) return;
  cancelBot();
  game.undo();
  if (game.turn() !== humanColor.value) game.undo();
  selected.value = null;
  pendingPromotion.value = null;
  revision.value += 1;
  scheduleBot();
}

function togglePause() {
  paused.value = !paused.value;
  if (paused.value) cancelBot();
  else scheduleBot();
}

onUnmounted(cancelBot);
</script>

<style scoped>
.awf {
  height: 100dvh;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  background: #000;
  color: #fff;
  font-family: Arial, sans-serif;
  overflow: hidden;
}

.panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 18px 16px calc(14px + env(safe-area-inset-bottom));
  border-right: 1px solid #222;
}

.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
h1 { margin: 0; font-size: 32px; line-height: 0.98; font-weight: 700; }
.sub { margin: 7px 0 0; color: #888; font-size: 13px; }
.back { padding-top: 5px; color: #888; font-size: 14px; text-decoration: none; }
.back:hover { color: #fff; }

.mode-switch, .choice, .actions, .watch-controls { display: flex; gap: 7px; }
.mode-switch { margin-top: 20px; }
button, select {
  min-height: 36px;
  border: 1px solid #333;
  border-radius: 0;
  background: #090909;
  color: #ddd;
  font: inherit;
}
button { padding: 7px 10px; cursor: pointer; }
button:hover:not(:disabled), button[aria-pressed="true"] { border-color: #ddd; color: #fff; }
button:disabled { opacity: 0.35; cursor: default; }

.status { min-height: 40px; margin: 16px 0 12px; color: #ccc; font-size: 15px; }
.status.over { color: #fff; font-size: 18px; }
.players { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
.player { display: flex; align-items: center; gap: 8px; min-height: 54px; padding: 7px 9px; border: 1px solid #222; color: #777; font-size: 14px; }
.player.live { border-color: #aaa; color: #fff; }
.player small { display: block; margin-top: 3px; color: #777; font-size: 11px; }
.piece { display: inline-block; line-height: 1; }
.player .piece { font-size: 25px; }
.white { color: #f5f5f5; text-shadow: 0 1px 2px #111; }
.black { color: #888; text-shadow: 0 1px 1px #000; }

.setting-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; color: #999; font-size: 13px; }
.choice button { min-width: 68px; }
.watch-controls { align-items: center; justify-content: space-between; margin-bottom: 12px; }
.watch-controls label { display: flex; align-items: center; gap: 8px; color: #999; font-size: 13px; }
select { min-height: 34px; padding: 4px 8px; }
.actions { margin-bottom: 16px; }
.actions button { flex: 1; padding-inline: 5px; font-size: 12px; }
.promote { display: flex; align-items: center; gap: 6px; margin: -4px 0 12px; color: #aaa; font-size: 13px; }
.promote button { min-width: 40px; font-size: 23px; }

.moves-head { display: flex; justify-content: space-between; padding: 9px 0; border-top: 1px solid #222; border-bottom: 1px solid #222; font-size: 14px; }
.move-count, .empty { color: #777; }
.moves { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; overflow: auto; margin: 0; padding: 0; list-style: none; font-size: 13px; font-variant-numeric: tabular-nums; }
.moves li { display: grid; grid-template-columns: 30px 1fr 1fr; gap: 5px; padding: 7px 0; border-bottom: 1px solid #171717; }
.number { color: #666; }
.result { grid-column: 1 / -1; color: #aaa; }
.empty { margin: 12px 0; font-size: 13px; }

.board-area { display: grid; place-content: center; justify-items: center; min-width: 0; min-height: 0; padding: 24px; }
.board-frame { width: min(100%, calc(100dvh - 48px), 820px); aspect-ratio: 1; }
.board { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(8, minmax(0, 1fr)); width: 100%; height: 100%; border: 1px solid #555; }
.square { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; padding: 0; border: 0; background: #343434; color: #fff; }
.square.light { background: #c9c9c9; color: #111; }
.square:hover { box-shadow: inset 0 0 0 3px #8fbd83; }
.square.selected { box-shadow: inset 0 0 0 4px #a5cb83; }
.square.recent { background-image: linear-gradient(#c0b94c55, #c0b94c55); }
.square.target::after { position: absolute; width: 22%; aspect-ratio: 1; border-radius: 50%; background: #1115; content: ""; }
.square.capture::after { width: 76%; background: transparent; border: 5px solid #1115; }
.square.check { background: #b94141; }
.square .piece { z-index: 1; font-family: "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif; font-size: clamp(24px, 7.4vmin, 74px); line-height: 1; user-select: none; }
.square .piece.white { color: #fff; -webkit-text-stroke: 1px #222; text-shadow: 0 2px 3px #0008; }
.square .piece.black { color: #191919; -webkit-text-stroke: 0.3px #000; text-shadow: 0 1px 1px #fff8; }
.coordinate { position: absolute; z-index: 2; font-size: clamp(9px, 1.3vmin, 13px); font-weight: 700; line-height: 1; opacity: 0.72; }
.coordinate.rank { top: 4px; left: 5px; }
.coordinate.file { right: 5px; bottom: 4px; }
.square:not(.light) .coordinate { color: #eee; }
.square.light .coordinate { color: #222; }
.board-note { margin: 13px 0 0; color: #777; font-size: 12px; }

@media (max-width: 760px) {
  .awf { height: auto; min-height: 100dvh; grid-template-columns: 1fr; overflow: visible; }
  .board-area { grid-row: 1; padding: 16px 12px 8px; }
  .board-frame { width: min(94vw, calc(100dvh - 250px), 620px); min-width: min(94vw, 280px); }
  .board-note { margin-top: 8px; }
  .panel { grid-row: 2; border-top: 1px solid #222; border-right: 0; padding: 14px 14px calc(16px + env(safe-area-inset-bottom)); }
  .moves { max-height: 190px; }
  .square .piece { font-size: clamp(22px, 9.5vw, 58px); }
}

@media (max-width: 370px) {
  .board-frame { width: 94vw; min-width: 0; }
  h1 { font-size: 28px; }
  .actions { gap: 4px; }
  .actions button { font-size: 11px; }
}
</style>