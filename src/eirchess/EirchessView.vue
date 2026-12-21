<template>
  <div ref="shell" class="eir-game" :class="{ screen: full.active }">
    <aside class="panel">
      <header class="top">
        <div>
          <h1>eirchess</h1>
          <p class="sub">12 × 10 grand fairy chess</p>
        </div>
        <router-link class="back" to="/games">go back to games</router-link>
      </header>

      <p class="readout" :class="{ dim: !selected }">{{ selected || "—" }}</p>
      <p class="status" :class="{ over }" aria-live="polite">{{ statusText }}</p>

      <div class="plates">
        <div
          v-for="side in ['w', 'b']"
          :key="side"
          class="plate"
          :class="{ live: canPlay && position.turn === side }"
        >
          <EirchessPiece kind="king" name="king" :side="side === 'w' ? 'white' : 'black'" />
          <span>
            {{ sideName(side) }}
            <small>{{ playerLabel(side) }}</small>
          </span>
        </div>
      </div>

      <div class="actions">
        <button type="button" @click="showSetup = true">new game</button>
        <button type="button" :disabled="!canUndo" @click="undo">undo</button>
        <button type="button" @click="flipped = !flipped">flip board</button>
        <button type="button" :aria-pressed="showLabels" @click="showLabels = !showLabels">
          {{ showLabels ? "hide names" : "piece names" }}
        </button>
        <button type="button" @click="showRules = !showRules">
          {{ showRules ? "hide rules" : "rules" }}
        </button>
        <button type="button" :disabled="!canPlay" @click="resign">give up</button>
        <FullscreenButton :active="full.active" @toggle="full.toggle" />
      </div>

      <div v-if="showRules" class="rules">
        <p><strong>pawns</strong> move 1 forward, or zoom 2–3 from their starting rank. they capture diagonally forward, can be zoomed past (en passant), and promote on the far rank.</p>
        <p><strong>coupons</strong> at f5 and g6 can turn a pawn into a cicada, fake horse, duplantis, crab, or shorty. accepting burns the coupon for good; declining leaves it open.</p>
        <p><strong>traffic warden</strong> slides like a queen but cannot capture. every neighbouring enemy is frozen: it cannot move, capture, attack, or give check, and it cannot serve as a hopper hurdle. a frozen warden freezes nothing, though two of them still hold each other. oi mate, you can't park here, bruv.</p>
        <p><strong>hoppers:</strong> the frog jumps the first hurdle and lands right behind it. the klezmer guy hops one diagonal hurdle, then slides on that diagonal.</p>
        <p><strong>castling:</strong> the king can escort left with the rook (<b>C-Q</b>) or right with andrés “n” (<b>C-K</b>), as long as the route is clear and safe and both pieces are unfrozen.</p>
        <p><strong>dummies</strong> are neutral stone bollards marked X on a2, l2, a9, l9. nothing moves or captures them, and either side's hoppers can jump them.</p>
        <p><strong>winning:</strong> checkmate wins, and so does leaving the opponent with no legal move at all (<b>‡</b> immobilization victory). draws are by agreement only.</p>
        <div class="rulebook-links">
          <button type="button" @click="setRulebook('md')">read the rulebook</button>
          <button type="button" @click="setRulebook('pdf')">open the pdf</button>
        </div>
      </div>

      <div v-if="pendingPromotion" class="promote" aria-label="choose a promotion piece">
        <span>{{ pendingPromotion.coupon ? "pick a coupon buddy" : "promote to" }}</span>
        <button
          v-for="kind in pendingPromotion.choices"
          :key="kind"
          type="button"
          :aria-label="pieceLabel(kind)"
          :title="pieceLabel(kind)"
          @click="choosePromotion(kind)"
        >
          <EirchessPiece :kind="kind" :name="pieceName(kind)" :side="position.turn === 'w' ? 'white' : 'black'" />
        </button>
        <button v-if="pendingPromotion.coupon" type="button" class="keep-pawn" @click="choosePromotion(null)">
          keep pawn
        </button>
        <button type="button" class="cancel-promotion" @click="pendingPromotion = null">cancel</button>
      </div>

      <div class="moves-head">
        <span>moves</span>
        <span class="steps">
          <button type="button" :disabled="cursor === 0" @click="step(-1)">‹</button>
          <button type="button" :disabled="atEnd" @click="step(1)">›</button>
          <button v-if="!atEnd" type="button" @click="jumpEnd">latest</button>
        </span>
      </div>
      <ol v-if="history.length" ref="listEl" class="moves">
        <li
          v-for="(record, index) in history"
          :key="index"
          :class="{ current: cursor === index + 1 }"
        >
          <span class="num">{{ index + 1 }}.</span>
          <button type="button" :class="{ on: cursor === index + 1 }" @click="viewMove(index + 1)">
            {{ record.text }}
          </button>
        </li>
        <li v-if="over" class="result">{{ statusText }}</li>
      </ol>
      <p v-else class="empty">no moves yet. pick a piece and start causing trouble.</p>

      <p class="notation-note">
        pieces use s.p.l.a.t. notation. basically fancy move stickers.
        <button type="button" @click="setRulebook('md')">read all the rules</button>
      </p>
    </aside>

    <main class="board-area">
      <div class="board-frame">
        <div class="board" role="grid" aria-label="eirchess board">
          <button
            v-for="square in squares"
            :key="square.name"
            type="button"
            role="gridcell"
            class="square"
            :class="squareClasses(square)"
            :aria-label="squareLabel(square)"
            :disabled="!canPlay"
            @click="clickSquare(square.name)"
          >
            <span v-if="showRank(square)" class="coordinate rank">{{ square.rank }}</span>
            <span v-if="showFile(square)" class="coordinate file">{{ square.file }}</span>
            <span v-if="square.coupon" class="coupon">O</span>
            <span v-if="square.piece" class="piece">
              <EirchessPiece
                :kind="square.piece.kind"
                :name="pieceName(square.piece.kind)"
                :side="square.piece.side === 'n' ? 'stone' : square.piece.side === 'w' ? 'white' : 'black'"
              />
              <span v-if="showLabels" class="piece-tag">
                <b>{{ pieceName(square.piece.kind) }}</b>
                <small>{{ pieceBlurb(square.piece.kind) }}</small>
              </span>
            </span>
            <span v-if="square.target && !square.piece" class="target-dot"></span>
          </button>
        </div>
      </div>
      <p class="board-note">
        {{ thinking ? "the practice rival is cooking a move…" : !atEnd ? "peeking at an earlier position." : over ? statusText : `${sideName(position.turn)} to move · click a piece, then a square, easy.` }}
      </p>
    </main>

    <Teleport v-if="shell" :to="shell">
      <div v-if="showSetup" class="setup-shade" @click.self="closeSetup">
        <form class="setup-pop" @submit.prevent="startGame">
          <div class="pop-bar">
            <span>new game</span>
            <button type="button" @click="closeSetup">close</button>
          </div>
          <p class="kicker">players</p>
          <div class="choice">
            <button type="button" :aria-pressed="draft.mode === 'hotseat'" @click="draft.mode = 'hotseat'">
              two players
            </button>
            <button type="button" :aria-pressed="draft.mode === 'practice'" @click="draft.mode = 'practice'">
              practice rival
            </button>
          </div>
          <template v-if="draft.mode === 'practice'">
            <p class="kicker">play as</p>
            <div class="choice">
              <button type="button" :aria-pressed="draft.human === 'w'" @click="draft.human = 'w'">white</button>
              <button type="button" :aria-pressed="draft.human === 'b'" @click="draft.human = 'b'">black</button>
            </div>
            <p class="hint">a silly little rival that hunts captures and checks.</p>
          </template>
          <button type="submit" class="start">start the chaos</button>
        </form>
      </div>
    </Teleport>

    <Teleport v-if="shell" :to="shell">
      <EirchessRulebook
        v-if="rulebook"
        :format="rulebook"
        @close="setRulebook(null)"
        @format="setRulebook"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onUnmounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import EirchessPiece from "./EirchessPiece.vue";
import EirchessRulebook from "./Rulebook.vue";
import FullscreenButton from "@/shared/FullscreenButton.vue";
import { useFullscreen } from "@/shared/fullscreen.js";
import { rulebookFormat } from "./rulebook.js";
import {
  analyze,
  applyMove,
  chooseBotMove,
  coordinates,
  FILES,
  frozenAt,
  movesFrom,
  notation,
  opposite,
  PROMOTION_KINDS,
  COUPON_KINDS,
  startPosition,
} from "./logic.js";

const route = useRoute();
const router = useRouter();
const shell = ref(null);
const full = useFullscreen(shell);
const positionList = ref([startPosition()]);
const history = ref([]);
const cursor = ref(0);
const selected = ref(null);
const flipped = ref(false);
const showSetup = ref(false);
const showRules = ref(false);
const rulebook = ref(rulebookFormat(route.query.rules));

watch(
  () => route.query.rules,
  (value) => {
    const format = rulebookFormat(value);
    rulebook.value = format;
    if (format) showSetup.value = false;
  },
);

function setRulebook(format) {
  const next = rulebookFormat(format);
  const current = rulebookFormat(route.query.rules);
  rulebook.value = next;
  if (next) showSetup.value = false;
  if (current === next) return;
  const query = { ...route.query };
  if (next) query.rules = next;
  else delete query.rules;
  router.replace({ query });
}
const showLabels = ref(false);
const pendingPromotion = ref(null);
const resigned = ref(null);
const thinking = ref(false);
const listEl = ref(null);
const mode = ref("hotseat");
const human = ref("w");
const draft = reactive({ mode: "hotseat", human: "w" });
const botGeneration = ref(0);
let botTimer;

const atEnd = computed(() => cursor.value === history.value.length);
const position = computed(() => positionList.value[cursor.value] || positionList.value.at(-1));
const analysis = computed(() => analyze(position.value));
const kingSquare = computed(() =>
  Object.keys(position.value.board).find(
    (square) =>
      position.value.board[square].side === position.value.turn &&
      position.value.board[square].kind === "king",
  ),
);
const over = computed(() => atEnd.value && (Boolean(resigned.value) || analysis.value.type !== "play"));
const canPlay = computed(
  () =>
    atEnd.value &&
    !over.value &&
    !showSetup.value &&
    !pendingPromotion.value &&
    !thinking.value &&
    (mode.value === "hotseat" || position.value.turn === human.value),
);
const legalFromSelected = computed(() =>
  selected.value ? movesFrom(position.value, selected.value) : [],
);
const targetMoves = computed(() => {
  const targets = new Map();
  for (const move of legalFromSelected.value) {
    const current = targets.get(move.to) || { capture: false };
    current.capture ||= move.capture;
    targets.set(move.to, current);
  }
  return targets;
});
const squares = computed(() => {
  const files = [...FILES];
  const ranks = Array.from({ length: 10 }, (_, index) => 10 - index);
  if (flipped.value) {
    files.reverse();
    ranks.reverse();
  }
  return ranks.flatMap((rank) =>
    files.map((file) => {
      const name = `${file}${rank}`;
      const point = coordinates(name);
      return {
        name,
        file,
        rank,
        piece: position.value.board[name] || null,
        coupon: position.value.coupons[name] === true,
        target: targetMoves.value.has(name),
        capture: targetMoves.value.get(name)?.capture || false,
        light: (point.file + rank) % 2 === 0,
      };
    }),
  );
});
const lastMove = computed(() => (cursor.value ? history.value[cursor.value - 1]?.move : null));
const statusText = computed(() => {
  if (atEnd.value && resigned.value) {
    return `${sideName(opposite(resigned.value))} wins because they gave up`;
  }
  if (analysis.value.type === "mate") return `${sideName(analysis.value.winner)} wins — checkmate, gg`;
  if (analysis.value.type === "stalemate") {
    return `${sideName(position.value.turn)} has no legal move · ${sideName(analysis.value.winner)} wins by immobilization`;
  }
  if (thinking.value) return "practice rival is having a think…";
  if (pendingPromotion.value) return pendingPromotion.value.coupon ? "pick a coupon piece" : "pick a promotion";
  if (!atEnd.value) return `after ${history.value[cursor.value - 1]?.text || "the opening"}`;
  if (analysis.value.check) return `${sideName(position.value.turn)} to move · cheeky check`;
  if (kingSquare.value && frozenAt(position.value, kingSquare.value)) {
    return `${sideName(position.value.turn)} to move · king is absolutely frozen`;
  }
  return `${sideName(position.value.turn)} to move`;
});
const canUndo = computed(
  () => atEnd.value && (history.value.length > 0 || Boolean(resigned.value)),
);

function sideName(side) {
  return side === "w" ? "white" : "black";
}

function playerLabel(side) {
  if (mode.value === "practice") return side === human.value ? "you" : "practice rival";
  return side === position.value.turn && !over.value ? "to move" : "player";
}

const PIECE_INFO = {
  taxCollector: ["tax collector", "queen+knight"],
  queen: ["queen", "rook+bishop"],
  andres: ["andrés “n”", "rook+knight"],
  sumoGuy: ["sumo guy", "5×5 leap"],
  leoXiv: ["leo xiv", "bishop+knight"],
  trafficWarden: ["traffic warden", "queen, freeze"],
  rook: ["rook", "straight"],
  ninja: ["ninja", "knight rider"],
  klezmerGuy: ["klezmer guy", "hop+slide"],
  frog: ["frog", "hop over"],
  bishop: ["bishop", "diagonal"],
  cicada: ["cicada", "2×1 leap"],
  fakeHorse: ["fake horse", "3×1 leap"],
  duplantis: ["duplantis", "3×2 leap"],
  crab: ["crab", "1 straight"],
  shorty: ["shorty", "1 diagonal"],
  pawn: ["pawn", "zoom+nab"],
  king: ["king", "any 1"],
  dummy: ["dummy", "stone pillar"],
};

function pieceName(kind) {
  return PIECE_INFO[kind]?.[0] || "piece";
}

function pieceBlurb(kind) {
  return PIECE_INFO[kind]?.[1] || "";
}

function pieceLabel(kind) {
  const name = pieceName(kind);
  return showLabels.value ? `${name} — ${pieceBlurb(kind)}` : name;
}

function squareClasses(square) {
  const piece = square.piece;
  const last = lastMove.value;
  return {
    light: square.light,
    dark: !square.light,
    selected: selected.value === square.name,
    target: square.target,
    capture: square.target && square.capture,
    recent: last?.from === square.name || last?.to === square.name,
    "coupon-square": square.coupon,
    check:
      analysis.value.check &&
      piece?.kind === "king" &&
      piece.side === position.value.turn,
    frozen: piece && piece.side !== "n" && frozenAt(position.value, square.name, piece.side),
  };
}

function squareLabel(square) {
  if (square.piece) {
    const side = square.piece.side === "n" ? "neutral" : sideName(square.piece.side);
    return `${square.name}, ${side} ${pieceLabel(square.piece.kind)}`;
  }
  return square.coupon ? `${square.name}, unclaimed coupon` : `${square.name}, empty square`;
}

function showRank(square) {
  return square.file === (flipped.value ? "l" : "a");
}

function showFile(square) {
  return square.rank === (flipped.value ? 10 : 1);
}

function clickSquare(square) {
  if (!canPlay.value) return;
  const chosen = targetMoves.value.has(square)
    ? legalFromSelected.value.filter((move) => move.to === square)
    : [];
  if (chosen.length) {
    if (chosen.some((move) => move.promotion)) {
      pendingPromotion.value = {
        from: chosen[0].from,
        to: chosen[0].to,
        choices: PROMOTION_KINDS,
        coupon: false,
      };
      return;
    }
    if (chosen[0].coupon && position.value.coupons[square]) {
      pendingPromotion.value = {
        from: chosen[0].from,
        to: chosen[0].to,
        choices: COUPON_KINDS,
        coupon: true,
      };
      return;
    }
    commitMove(chosen[0]);
    return;
  }

  const piece = position.value.board[square];
  selected.value =
    piece?.side === position.value.turn && !frozenAt(position.value, square)
      ? square
      : null;
}

function commitMove(move, couponPromotion = null) {
  const before = position.value;
  const after = applyMove(before, move, { couponPromotion });
  const text = notation(before, move, after, { couponPromotion });
  const nextHistory = [
    ...history.value.slice(0, cursor.value),
    { move, text },
  ];
  history.value = nextHistory;
  positionList.value = [
    ...positionList.value.slice(0, cursor.value + 1),
    after,
  ];
  cursor.value += 1;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  queueBot();
  nextTick(() => {
    if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
  });
}

function choosePromotion(kind) {
  if (!pendingPromotion.value) return;
  const { from, to, coupon } = pendingPromotion.value;
  const move = legalFromSelected.value.find(
    (candidate) => candidate.from === from && candidate.to === to,
  );
  if (!move) return;
  if (coupon) commitMove(move, kind);
  else {
    const promotionMove = legalFromSelected.value.find(
      (candidate) =>
        candidate.from === from &&
        candidate.to === to &&
        candidate.promotion === kind,
    );
    if (promotionMove) commitMove(promotionMove);
  }
}

function cancelBot() {
  botGeneration.value += 1;
  if (botTimer) window.clearTimeout(botTimer);
  botTimer = undefined;
  thinking.value = false;
}

function queueBot() {
  cancelBot();
  if (
    mode.value !== "practice" ||
    position.value.turn === human.value ||
    analyze(position.value).type !== "play" ||
    !atEnd.value
  ) {
    return;
  }
  const generation = botGeneration.value;
  thinking.value = true;
  botTimer = window.setTimeout(() => {
    if (generation !== botGeneration.value) return;
    const move = chooseBotMove(position.value);
    thinking.value = false;
    if (move) commitMove(move);
  }, 220);
}

function undo() {
  if (!canUndo.value) return;
  cancelBot();
  if (resigned.value) {
    resigned.value = null;
    return;
  }
  let length = history.value.length - 1;
  if (mode.value === "practice" && length > 0 && positionList.value[length].turn !== human.value) {
    length -= 1;
  }
  history.value = history.value.slice(0, length);
  positionList.value = positionList.value.slice(0, length + 1);
  cursor.value = length;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
}

function step(delta) {
  cursor.value = Math.max(0, Math.min(history.value.length, cursor.value + delta));
  selected.value = null;
  pendingPromotion.value = null;
}

function viewMove(ply) {
  cursor.value = ply;
  selected.value = null;
  pendingPromotion.value = null;
}

function jumpEnd() {
  cursor.value = history.value.length;
  selected.value = null;
  pendingPromotion.value = null;
}

function resign() {
  if (!canPlay.value) return;
  resigned.value = position.value.turn;
  selected.value = null;
}

function startGame() {
  cancelBot();
  mode.value = draft.mode;
  human.value = draft.human;
  positionList.value = [startPosition()];
  history.value = [];
  cursor.value = 0;
  resigned.value = null;
  selected.value = null;
  pendingPromotion.value = null;
  flipped.value = draft.mode === "practice" && draft.human === "b";
  showRules.value = false;
  showSetup.value = false;
  setRulebook(null);
  queueBot();
}

function beginSetup() {
  cancelBot();
  draft.mode = mode.value;
  draft.human = human.value;
  setRulebook(null);
  showSetup.value = true;
}

function closeSetup() {
  showSetup.value = false;
  queueBot();
}

function onKey(event) {
  if (rulebook.value) {
    if (event.key === "Escape") setRulebook(null);
    return;
  }
  if (event.target?.tagName === "INPUT" || event.target?.tagName === "TEXTAREA") return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    step(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    step(1);
  } else if (event.key === "Escape") {
    pendingPromotion.value = null;
    closeSetup();
  }
}

window.addEventListener("keydown", onKey);
onUnmounted(() => {
  window.removeEventListener("keydown", onKey);
  cancelBot();
});
</script>

<style scoped>
.eir-game {
  position: relative;
  height: 100dvh;
  display: grid;
  grid-template-columns: 310px minmax(0, 1fr);
  overflow: hidden;
  background: #000;
  color: #fff;
  font-family: Arial, sans-serif;
}

.eir-game.screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  width: auto;
  height: auto;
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
h1 { margin: 0; font-size: 34px; line-height: .95; letter-spacing: -1.5px; }
.sub { margin: 6px 0 0; color: #888; font-size: 13px; }
.back { padding-top: 6px; color: #888; font-size: 14px; text-decoration: none; }
.back:hover { color: #fff; }

.readout { min-height: 32px; margin: 16px 0 0; font-size: 28px; letter-spacing: -1px; line-height: 1; }
.readout.dim { color: #333; }
.status { min-height: 40px; margin: 8px 0 12px; color: #ccc; font-size: 15px; }
.status.over { color: #fff; font-size: 18px; }

.plates { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
.plate { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 7px; border: 1px solid #222; color: #777; font-size: 14px; }
.plate.live { border-color: #ddd; color: #fff; }
.plate :deep(.eir-piece) { flex: 0 0 24px; width: 24px; height: 30px; }
.plate small { display: block; margin-top: 3px; color: #666; font-size: 10px; }
.plate.live small { color: #aaa; }

.actions, .steps, .promote, .choice { display: flex; flex-wrap: wrap; gap: 6px; }
.actions { margin-bottom: 13px; }
button, select { min-height: 35px; border: 1px solid #333; border-radius: 0; background: #050505; color: #ddd; font: inherit; }
button { padding: 7px 10px; cursor: pointer; }
button:hover:not(:disabled), button[aria-pressed="true"] { border-color: #ddd; color: #fff; }
button:disabled { opacity: .35; cursor: default; }
button:focus-visible { outline: 1px solid #fff; outline-offset: 2px; }
.actions button { flex: 1; padding-inline: 5px; font-size: 12px; }

.rules { display: grid; gap: 8px; max-height: 38vh; margin-bottom: 12px; overflow: auto; color: #aaa; font-size: 12px; line-height: 1.5; }
.rules p { margin: 0; }
.rules strong { color: #eee; }
.rulebook-links { display: flex; flex-wrap: wrap; gap: 14px; padding-top: 4px; }
.rulebook-links button, .notation-note button {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: #aaa;
  font-size: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.rulebook-links button:hover, .notation-note button:hover { border: 0; color: #fff; }

.promote { align-items: center; max-height: 150px; margin: -2px 0 12px; padding: 7px; overflow: auto; border: 1px solid #777; }
.promote > span { width: 100%; color: #aaa; font-size: 12px; }
.promote button { width: 40px; height: 44px; padding: 4px; }
.promote :deep(.eir-piece) { width: 28px; height: 34px; margin: 0 auto; }
.promote .keep-pawn, .promote .cancel-promotion { width: auto; font-size: 11px; }

.moves-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px solid #222; border-bottom: 1px solid #222; color: #888; font-size: 13px; }
.steps button { min-height: 28px; padding: 3px 8px; font-size: 12px; }
.moves { min-height: 0; flex: 1; overflow: auto; margin: 0; padding: 0; list-style: none; }
.moves li { display: flex; align-items: baseline; gap: 8px; padding: 7px 2px; border-bottom: 1px solid #171717; color: #777; }
.moves li.current { color: #fff; }
.moves .num { width: 24px; flex: none; color: #555; font-size: 11px; font-variant-numeric: tabular-nums; }
.moves button { min-height: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; }
.moves button.on, .moves button:hover:not(:disabled) { color: #fff; }
.moves .result { color: #fff; }
.empty { margin: 10px 0; color: #777; font-size: 13px; }
.notation-note { margin: 12px 0 0; color: #666; font-size: 11px; line-height: 1.6; }

.board-area { display: grid; place-content: center; justify-items: center; min-width: 0; min-height: 0; padding: 18px; }
.board-frame { width: min(100%, calc((100dvh - 52px) * 1.2), 1040px); aspect-ratio: 1.2; }
.board { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); width: 100%; height: 100%; border: 1px solid #555; }
.square { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; padding: 0; border: 0; background: #343434; color: #fff; }
.square.light { background: #c9c9c9; color: #111; }
.square:hover:not(:disabled) { box-shadow: inset 0 0 0 2px #8fbd83; }
.square.selected { box-shadow: inset 0 0 0 3px #a5cb83; }
.square.recent { background-image: linear-gradient(#c0b94c55, #c0b94c55); }
.square.target::after { position: absolute; width: 22%; aspect-ratio: 1; border-radius: 50%; background: #1117; content: ""; }
.square.target.capture::after { width: 76%; background: transparent; border: 3px solid #1118; }
.square.check { background: #b94141; }
.square.frozen { box-shadow: inset 0 0 0 2px #7591a1; }
.square.coupon-square { background-color: #aea171; }
.coupon { position: absolute; color: #514927; font-size: clamp(11px, 2vmin, 20px); font-weight: 700; opacity: .8; }
.piece { position: relative; z-index: 1; display: grid; width: 82%; height: 84%; place-items: center; pointer-events: none; }
.piece :deep(.eir-piece) { width: 100%; height: 100%; }
.piece-tag {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 50%;
  display: grid;
  justify-items: center;
  width: max-content;
  max-width: 122%;
  padding: 1px 2px;
  background: #fff;
  color: #111;
  line-height: 1.02;
  text-align: center;
  pointer-events: none;
  translate: -50% 0;
  box-shadow: 0 0 0 1px #111;
}
.piece-tag b,
.piece-tag small {
  display: block;
  max-width: 100%;
  overflow: hidden;
  font-weight: 700;
  letter-spacing: -0.04em;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.piece-tag b { font-size: clamp(5px, 1.15vmin, 10px); }
.piece-tag small { color: #333; font-size: clamp(4.5px, 0.95vmin, 8px); }
.coordinate { position: absolute; z-index: 2; font-size: clamp(7px, 1.1vmin, 12px); font-weight: 700; line-height: 1; opacity: .72; pointer-events: none; }
.coordinate.rank { top: 3px; left: 4px; }
.coordinate.file { right: 4px; bottom: 3px; }
.square:not(.light) .coordinate { color: #eee; }
.square.light .coordinate { color: #222; }
.board-note { margin: 11px 0 0; color: #777; font-size: 12px; }

.setup-shade { position: absolute; z-index: 20; inset: 0; display: grid; place-items: center; padding: 18px; background: #000b; }
.setup-pop { width: min(100%, 430px); padding: 16px; border: 1px solid #555; background: #080808; box-shadow: 0 18px 80px #000; }
.pop-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; font-size: 18px; }
.pop-bar button { min-height: 30px; }
.kicker { margin: 16px 0 8px; color: #888; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
.choice button { flex: 1; }
.hint { color: #888; font-size: 12px; }
.start { width: 100%; margin-top: 20px; background: #eee; color: #111; }

@media (max-width: 760px) {
  .eir-game { height: auto; min-height: 100dvh; grid-template-columns: 1fr; overflow: visible; }
  .board-area { grid-row: 1; padding: 13px 3px 8px; }
  .board-frame { width: min(98vw, calc((100dvh - 370px) * 1.2), 960px); min-width: min(98vw, 280px); }
  .board-note { margin-top: 7px; font-size: 11px; }
  .panel { grid-row: 2; border-top: 1px solid #222; border-right: 0; padding: 14px 14px calc(16px + env(safe-area-inset-bottom)); }
  .moves { max-height: 190px; }
  .rules { max-height: none; }
  .coordinate.rank { top: 2px; left: 2px; }
  .coordinate.file { right: 2px; bottom: 2px; }
}

@media (max-width: 370px) {
  .board-frame { width: 98vw; min-width: 0; }
  h1 { font-size: 29px; }
  .actions { gap: 4px; }
  .actions button { font-size: 11px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
</style>
