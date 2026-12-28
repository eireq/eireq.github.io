<template>
  <div class="shade" @click.self="close" @keydown.escape.stop="close" @keydown.stop>
    <section class="library" role="dialog" aria-modal="true" aria-labelledby="history-title">
      <header class="bar">
        <div>
          <h2 id="history-title">{{ view === "replay" ? "replay" : "recent games" }}</h2>
          <p v-if="view === 'replay' && replay">{{ replay.game.date }} · {{ replay.game.modeLabel }}</p>
          <p v-else>{{ statsLine }}</p>
        </div>
        <div class="bar-actions">
          <button v-if="view === 'replay'" type="button" @click="backToList">← all games</button>
          <button type="button" @click="close">close</button>
        </div>
      </header>

      <!-- the list -->
      <div v-if="view === 'list'" class="body list-body">
        <div class="filters">
          <p class="kicker">who played</p>
          <div class="chips">
            <button
              v-for="mode in modeChoices"
              :key="mode.id"
              type="button"
              :aria-pressed="filterMode === mode.id"
              @click="filterMode = mode.id"
            >
              {{ mode.label }}
            </button>
          </div>
          <p class="kicker">how it ended</p>
          <div class="chips">
            <button
              v-for="outcome in outcomeChoices"
              :key="outcome.id"
              type="button"
              :aria-pressed="filterOutcome === outcome.id"
              @click="filterOutcome = outcome.id"
            >
              {{ outcome.label }}
            </button>
          </div>
          <p v-if="games.length" class="filter-count">
            {{ visible.length }} of {{ games.length }} {{ games.length === 1 ? "game" : "games" }}
          </p>
        </div>

        <div class="games">
          <p v-if="!games.length" class="state">
            no finished games yet. play one out and it lands here, ready to replay.
          </p>
          <p v-else-if="!visible.length" class="state">
            no game matches those filters.
            <button type="button" class="inline" @click="resetFilters">show all</button>
          </p>
          <ol v-else class="game-list">
            <li v-for="game in visible" :key="game.id" class="game">
              <div class="game-head">
                <p class="game-date">{{ game.date }}</p>
                <p class="game-score" :class="{ drawn: !game.result?.winner }">{{ game.score }}</p>
              </div>
              <p class="game-title">
                {{ game.names.w }} <span>white</span> vs {{ game.names.b }} <span>black</span>
              </p>
              <p class="game-result">{{ game.summary }}</p>
              <p class="game-meta">
                {{ game.modeLabel }} · {{ game.timeControl }} · {{ game.meta || "no moves" }}
                <template v-if="game.code"> · room {{ game.code }}</template>
              </p>
              <div class="game-actions">
                <button type="button" class="replay-open" @click="openReplay(game.id)">replay</button>
                <button type="button" @click="copyLog(game)">{{ copiedId === game.id ? "copied" : "copy moves" }}</button>
                <button type="button" @click="downloadGame(game)">save file</button>
                <button
                  type="button"
                  class="danger"
                  :aria-pressed="confirmDelete === game.id"
                  @click="askDelete(game.id)"
                >
                  {{ confirmDelete === game.id ? "really delete?" : "delete" }}
                </button>
              </div>
            </li>
          </ol>

          <div v-if="games.length" class="clear">
            <p>
              clearing removes every saved game from this browser. lesson progress, piece
              settings and the rest of the site's saves are left alone.
            </p>
            <button type="button" class="danger" :aria-pressed="confirmClear" @click="askClear">
              {{ confirmClear ? "yes, clear every saved game" : "clear all saved games" }}
            </button>
          </div>
        </div>
      </div>

      <!-- one game, stepped through -->
      <div v-else class="body replay-body">
        <div class="board-frame">
          <div class="board" role="grid" aria-label="replay board">
            <button
              v-for="square in squares"
              :key="square.name"
              type="button"
              role="gridcell"
              class="square"
              :class="squareClasses(square)"
              :aria-label="squareLabel(square)"
              tabindex="-1"
            >
              <span v-if="square.piece" class="piece">
                <EirchessPiece
                  :kind="square.piece.kind"
                  :name="square.piece.kind"
                  :side="square.piece.side === 'n' ? 'stone' : square.piece.side === 'w' ? 'white' : 'black'"
                />
              </span>
            </button>
          </div>
          <div class="replay-controls">
            <button type="button" :disabled="ply === 0" aria-label="previous move" @click="step(-1)">‹</button>
            <button type="button" :disabled="ply === 0" @click="ply = 0">start</button>
            <button type="button" :disabled="ply === lastPly" aria-label="next move" @click="step(1)">›</button>
            <button type="button" :disabled="ply === lastPly" @click="ply = lastPly">end</button>
          </div>
          <p class="replay-status">{{ statusLine }}</p>
        </div>

        <aside class="coach">
          <p class="kicker">result</p>
          <p class="replay-result" :class="replay.game.result?.verdict || 'neutral'">{{ replay.game.summary }}</p>
          <p class="replay-meta">{{ replay.game.names.w }} (white) vs {{ replay.game.names.b }} (black)</p>
          <p class="replay-meta">{{ replay.game.modeLabel }} · {{ replay.game.timeControl }}</p>
          <p v-if="replay.game.code" class="replay-meta">played in room {{ replay.game.code }}</p>
          <p v-if="replay.truncated" class="replay-warn">
            the stored log stops at move {{ moveNumber(replay.history.length) }}: the engine would not accept the next one.
          </p>

          <p class="kicker">moves</p>
          <ol v-if="replay.history.length" ref="listEl" class="move-list">
            <li v-for="row in moveRows" :key="row.n">
              <span class="num">{{ row.n }}.</span>
              <button
                v-if="row.w"
                type="button"
                :class="{ on: ply === row.w.ply }"
                @click="ply = row.w.ply"
              >
                {{ row.w.text }}
              </button>
              <button
                v-if="row.b"
                type="button"
                class="reply"
                :class="{ on: ply === row.b.ply }"
                @click="ply = row.b.ply"
              >
                {{ row.b.text }}
              </button>
            </li>
          </ol>
          <p v-else class="state">this game has no moves.</p>

          <div class="coach-actions">
            <button type="button" @click="copyLog(replay.game)">
              {{ copiedId === replay.game.id ? "copied" : "copy moves" }}
            </button>
            <button type="button" @click="downloadGame(replay.game)">save file</button>
            <button
              type="button"
              class="danger"
              :aria-pressed="confirmDelete === replay.game.id"
              @click="askDelete(replay.game.id)"
            >
              {{ confirmDelete === replay.game.id ? "really delete?" : "delete game" }}
            </button>
          </div>
          <p class="foot">
            this is a copy rebuilt from the stored move list, so stepping through it never
            changes the saved game.
          </p>
        </aside>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from "vue";
import EirchessPiece from "./EirchessPiece.vue";
import { coordinates, FILES } from "./logic.js";
import { moveNumber, moveRows as rowsFor } from "@/shared/variation.js";
import {
  MODES,
  MODE_LABELS,
  OUTCOMES,
  OUTCOME_LABELS,
  clearGames,
  deleteGame,
  describeGame,
  filterGames,
  gameFilename,
  gameText,
  historyStats,
  moveLogText,
  readGames,
  replayGame,
} from "./history.js";

const emit = defineEmits(["close", "changed"]);

const games = ref(readGames());
const filterMode = ref("all");
const filterOutcome = ref("all");
const copiedId = ref("");
const confirmDelete = ref("");
const confirmClear = ref(false);
const view = ref("list");
const openId = ref("");
const ply = ref(0);
const listEl = ref(null);

const modeChoices = [
  { id: "all", label: "every game" },
  ...MODES.map((id) => ({ id, label: MODE_LABELS[id] })),
];
const outcomeChoices = OUTCOMES.map((id) => ({ id, label: OUTCOME_LABELS[id] }));

// every record is described by the library module, so the list, the replay
// pane and the copied text all word a game the same way
const visible = computed(() =>
  filterGames(games.value, { mode: filterMode.value, outcome: filterOutcome.value }).map((record) =>
    describeGame(record),
  ),
);

const statsLine = computed(() => {
  const stats = historyStats(games.value);
  if (!stats.count) return "nothing saved yet · games you finish show up here";
  // the total is counted in move numbers, so a game's length reads the way its
  // score sheet does: 1. e4 e5 is one move, not two. each game is rounded up on
  // its own, because a game that ends on white's move really did reach that
  // move number.
  const moves = games.value.reduce((sum, game) => sum + Math.ceil((game.moves?.length || 0) / 2), 0);
  const count = moves === 1 ? "1 move" : `${moves} moves`;
  return `${stats.count} ${stats.count === 1 ? "game" : "games"} · ${count} in total`;
});

const replay = computed(() => {
  const record = games.value.find((game) => game.id === openId.value);
  if (!record) return null;
  return { ...replayGame(record), record, game: describeGame(record) };
});
const lastPly = computed(() => (replay.value ? replay.value.positions.length - 1 : 0));
const position = computed(() => replay.value?.positions[ply.value] || replay.value?.positions[0] || null);
// the score sheet: one row per move number, so a move number counts a pair of
// plies and never a single one. clicking a move steps to that ply, because the
// board can only show one position.
const moveRows = computed(() => rowsFor(replay.value?.history || []));

const squares = computed(() => {
  const pos = position.value;
  if (!pos) return [];
  const ranks = Array.from({ length: 10 }, (_, offset) => 10 - offset);
  return ranks.flatMap((rank) =>
    [...FILES].map((file) => {
      const name = `${file}${rank}`;
      const point = coordinates(name);
      return {
        name,
        file,
        rank,
        piece: pos.board[name] || null,
        light: (point.file + rank) % 2 === 0,
      };
    }),
  );
});

const lastMove = computed(() => {
  if (!replay.value || !ply.value) return null;
  return replay.value.history[ply.value - 1]?.move || null;
});

const statusLine = computed(() => {
  if (!replay.value) return "";
  if (!ply.value) return "the opening position · step forward to follow the game";
  if (ply.value >= lastPly.value) return "the final position";
  return `after move ${moveNumber(ply.value)} of ${moveNumber(lastPly.value)}`;
});

function squareClasses(square) {
  const last = lastMove.value;
  return {
    light: square.light,
    dark: !square.light,
    recent: last?.from === square.name || last?.to === square.name,
  };
}

function squareLabel(square) {
  if (square.piece) {
    const side = square.piece.side === "n" ? "neutral" : square.piece.side === "w" ? "white" : "black";
    return `${square.name}, ${side} ${square.piece.kind}`;
  }
  return `${square.name}, empty square`;
}

function step(delta) {
  ply.value = Math.max(0, Math.min(lastPly.value, ply.value + delta));
}

function openReplay(id) {
  openId.value = id;
  ply.value = 0;
  confirmDelete.value = "";
  view.value = "replay";
}

function backToList() {
  view.value = "list";
  openId.value = "";
  confirmDelete.value = "";
  ply.value = 0;
  games.value = readGames();
}

function resetFilters() {
  filterMode.value = "all";
  filterOutcome.value = "all";
}

function refresh() {
  games.value = readGames();
  emit("changed");
}

async function copyText(text, id) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copiedId.value = id;
    window.setTimeout(() => {
      if (copiedId.value === id) copiedId.value = "";
    }, 1600);
  } catch {
    // no clipboard permission: put the log where a player can select it
    window.prompt("copy the move log", text);
  }
}

function copyLog(game) {
  const record = games.value.find((entry) => entry.id === game.id);
  if (!record) return;
  copyText(moveLogText(record), game.id);
}

function downloadGame(game) {
  const record = games.value.find((entry) => entry.id === game.id);
  if (!record) return;
  const text = gameText(record);
  if (!text) return;
  const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = gameFilename(record);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// two taps: the first arms the button, the second does the damage
function askDelete(id) {
  if (confirmDelete.value !== id) {
    confirmDelete.value = id;
    confirmClear.value = false;
    return;
  }
  confirmDelete.value = "";
  deleteGame(id);
  if (openId.value === id) {
    backToList();
    return;
  }
  refresh();
}

function askClear() {
  if (!confirmClear.value) {
    confirmClear.value = true;
    confirmDelete.value = "";
    return;
  }
  confirmClear.value = false;
  clearGames();
  backToList();
  refresh();
}

function close() {
  emit("close");
}

// keep the move list following the board while stepping
watch(ply, () => {
  nextTick(() => {
    listEl.value?.querySelector(".on")?.scrollIntoView({ block: "nearest" });
  });
});
</script>

<style scoped>
.shade {
  position: fixed;
  z-index: 30;
  inset: 0;
  display: grid;
  padding: 14px;
  background: #000c;
}

.library {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid #555;
  background: #080808;
  box-shadow: 0 18px 80px #000;
  font-family: Arial, sans-serif;
  color: #ddd;
}

.bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid #222;
}

.bar h2 {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.8px;
  line-height: 1;
}

.bar p {
  margin: 6px 0 0;
  color: #888;
  font-size: 12px;
}

.bar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

button {
  min-height: 32px;
  padding: 6px 10px;
  border: 1px solid #333;
  border-radius: 0;
  background: #050505;
  color: #ddd;
  font: inherit;
  font-size: 12px;
  line-height: 1.2;
  cursor: pointer;
}

button:hover,
button[aria-pressed="true"] {
  border-color: #ddd;
  color: #fff;
}

button:focus-visible {
  outline: 1px solid #fff;
  outline-offset: 2px;
}

button:disabled {
  color: #555;
  border-color: #222;
  cursor: default;
}

button.danger {
  color: #d99;
}

button.danger[aria-pressed="true"] {
  border-color: #d99;
  color: #fff;
}

button.inline {
  min-height: 0;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.body {
  display: grid;
  min-height: 0;
  flex: 1;
}

.list-body {
  grid-template-columns: 210px minmax(0, 1fr);
}

.replay-body {
  grid-template-columns: minmax(0, 1fr) 300px;
}

.filters {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  padding: 14px 12px;
  overflow: auto;
  border-right: 1px solid #222;
  scrollbar-color: #333 #000;
}

.kicker {
  margin: 6px 0 0;
  color: #666;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.filter-count {
  margin: 10px 0 0;
  color: #777;
  font-size: 11px;
}

.games {
  min-height: 0;
  padding: 14px 16px 26px;
  overflow: auto;
  scrollbar-color: #333 #000;
}

.state {
  margin: 0;
  color: #999;
  font-size: 14px;
  line-height: 1.5;
}

.game-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.game {
  padding: 10px 12px;
  border: 1px solid #222;
  background: #050505;
}

.game-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.game-date {
  margin: 0;
  color: #777;
  font-size: 11px;
}

.game-score {
  margin: 0;
  color: #8fbd83;
  font-size: 13px;
  font-weight: 700;
}

.game-score.drawn {
  color: #b0a86a;
}

.game-title {
  margin: 5px 0 0;
  color: #fff;
  font-size: 14px;
}

.game-title span {
  color: #666;
  font-size: 11px;
}

.game-result {
  margin: 4px 0 0;
  color: #ccc;
  font-size: 13px;
}

.game-meta {
  margin: 4px 0 0;
  color: #777;
  font-size: 11px;
}

.game-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}

.clear {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #222;
}

.clear p {
  margin: 0 0 8px;
  color: #777;
  font-size: 11px;
  line-height: 1.5;
}

.board-frame {
  display: grid;
  align-content: center;
  gap: 10px;
  min-width: 0;
  min-height: 0;
  padding: 14px;
}

.board {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: repeat(10, minmax(0, 1fr));
  width: min(100%, calc((100dvh - 220px) * 1.2), 900px);
  aspect-ratio: 1.2;
  border: 1px solid #555;
}

.square {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0;
  background: #343434;
  cursor: default;
}

.square.light {
  background: #c9c9c9;
}

.square.recent {
  box-shadow: inset 0 0 0 3px #8fbd83;
}

.piece {
  position: relative;
  z-index: 1;
  display: grid;
  width: 82%;
  height: 84%;
  place-items: center;
  pointer-events: none;
}

.piece :deep(.eir-piece) {
  width: 100%;
  height: 100%;
}

.replay-controls {
  display: flex;
  justify-content: center;
  gap: 6px;
}

.replay-status {
  margin: 0;
  color: #888;
  font-size: 12px;
  text-align: center;
}

.coach {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  padding: 14px;
  overflow: auto;
  border-left: 1px solid #222;
  scrollbar-color: #333 #000;
}

.replay-result {
  margin: 0;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
}

.replay-result.win {
  color: #8fbd83;
}

.replay-result.loss {
  color: #d99;
}

.replay-meta {
  margin: 0;
  color: #888;
  font-size: 12px;
}

.replay-warn {
  margin: 0;
  color: #d9b26a;
  font-size: 12px;
}

.move-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* one row per move number, so white's move and black's reply sit together */
.move-list li {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.move-list button {
  width: auto;
  flex: 1 1 0;
  min-width: 0;
  border-color: transparent;
  background: transparent;
  color: #aaa;
  text-align: left;
}

.move-list button.reply {
  color: #777;
}

.move-list button:hover {
  border-color: #333;
  color: #fff;
}

.move-list button.on {
  border-color: #ddd;
  background: #111;
  color: #fff;
}

.move-list .num {
  flex: none;
  min-width: 22px;
  color: #666;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.coach-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.foot {
  margin: 4px 0 0;
  color: #666;
  font-size: 11px;
  line-height: 1.5;
}

@media (max-width: 900px) {
  .list-body,
  .replay-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .filters {
    border-right: 0;
    border-bottom: 1px solid #222;
    max-height: 40dvh;
  }
  .coach {
    border-left: 0;
    border-top: 1px solid #222;
  }
  .board {
    width: min(100%, calc((100dvh - 260px) * 1.2));
  }
}

@media (max-width: 760px) {
  .shade { padding: 0; }
  .library { border: 0; }
  .bar {
    flex-direction: column;
    gap: 10px;
    padding-top: calc(12px + env(safe-area-inset-top));
  }
  .games { padding-bottom: calc(26px + env(safe-area-inset-bottom)); }
}
</style>
