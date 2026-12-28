<template>
  <div ref="shell" class="eir-game" :class="{ screen: full.active }">
    <!-- one live region for every layout: the phone bar and the panel each show
         the status visually, but only this announces it -->
    <p class="sr-status" aria-live="polite">{{ statusText }}</p>

    <!-- phone strip: the one line of status a small screen has room for -->
    <div class="phone-bar">
      <button
        v-if="!onlineMode || reviewing"
        type="button"
        class="phone-step"
        aria-label="previous move"
        :disabled="cursor === 0"
        @click="step(-1)"
      >
        ‹
      </button>
      <span class="phone-status" aria-hidden="true">{{ statusText }}</span>
      <span v-if="onlineMode && clockRunning" class="phone-clocks">
        <b :class="{ low: online.state.times.w < 20000 }">
          <i aria-hidden="true">w</i>{{ plateClock('w') }}
        </b>
        <b :class="{ low: online.state.times.b < 20000 }">
          <i aria-hidden="true">b</i>{{ plateClock('b') }}
        </b>
      </span>
      <span v-if="materialEdge(captures, 'w') || materialEdge(captures, 'b')" class="phone-material">
        <b v-if="materialEdge(captures, 'w')"><i aria-hidden="true">w</i>+{{ formatMaterial(materialEdge(captures, 'w')) }}</b>
        <b v-if="materialEdge(captures, 'b')"><i aria-hidden="true">b</i>+{{ formatMaterial(materialEdge(captures, 'b')) }}</b>
      </span>
      <button
        v-if="!onlineMode || reviewing"
        type="button"
        class="phone-step"
        aria-label="next move"
        :disabled="atEnd"
        @click="step(1)"
      >
        ›
      </button>
      <button
        type="button"
        class="phone-menu"
        :aria-expanded="sheetOpen"
        aria-controls="eir-panel"
        @click="sheetOpen = !sheetOpen"
      >
        {{ sheetOpen ? "close" : "menu" }}
      </button>
    </div>

    <button
      type="button"
      class="sheet-scrim"
      :class="{ show: sheetOpen }"
      aria-label="close the game menu"
      tabindex="-1"
      @click="sheetOpen = false"
    ></button>

    <aside id="eir-panel" class="panel" :class="{ open: sheetOpen }">
      <header class="top">
        <div>
          <h1>eirchess</h1>
          <p class="sub">12 × 10 grand fairy chess</p>
        </div>
        <router-link class="back" to="/games">go back to games</router-link>
      </header>

      <p class="readout" :class="{ dim: !selected }">{{ selected || "—" }}</p>
      <p class="status" :class="{ over }" aria-hidden="true">{{ statusText }}</p>

      <div class="plates">
        <PlayerPlate
          v-for="side in SIDES"
          :key="side"
          :side="side"
          :label="playerLabel(side)"
          :clock="plateClock(side)"
          :live="!over && position.turn === side"
          :check="inCheck(side)"
          :low="lowOnTime(side)"
          :presence="onlineMode && Boolean(online.state.seats[side])"
          :present="sideHere(side)"
          :captures="captures[side]"
          :edge="materialEdge(captures, side)"
        />
      </div>

      <div v-if="onlineMode" class="room-bar">
        <span class="room-code">{{ online.state.code }}</span>
        <button type="button" @click="copyRoomLink">{{ copied ? "copied" : "copy invite link" }}</button>
        <button type="button" @click="copyWatchLink">{{ watched ? "copied" : "spectator link" }}</button>
        <button type="button" @click="leaveRoom">leave room</button>
      </div>
      <p v-if="onlineMode && online.state.watchers" class="watchers">
        {{ online.state.watchers === 1 ? "1 person is watching" : `${online.state.watchers} people are watching` }}
      </p>

      <div class="actions">
        <button type="button" @click="beginSetup">new game</button>
        <button type="button" class="history-open" @click="openHistory">
          recent games{{ historyCount ? ` (${historyCount})` : "" }}
        </button>
        <button type="button" :disabled="!history.length" @click="copyPgn">
          {{ pgnCopied ? "pgn copied" : "copy pgn" }}
        </button>
        <button v-if="!variation" type="button" @click="openAnalysis">analyse</button>
        <button v-else type="button" class="analysis-back" @click="closeAnalysis">
          back to the game
        </button>
        <button type="button" :aria-pressed="showLabels" @click="showLabels = !showLabels">
          {{ showLabels ? "hide names" : "piece names" }}
        </button>
        <button type="button" class="image-toggle" :aria-pressed="imageMode" @click="toggleImageMode">
          {{ imageMode ? "drawn pieces" : "image pieces (beta)" }}
        </button>
        <FullscreenButton :active="full.active" @toggle="full.toggle" />
      </div>

      <div v-if="variation" class="analysis-bar">
        <p class="analysis-title">analysis board</p>
        <p class="analysis-note">a line of its own · the game is untouched</p>
        <p v-if="variation.truncated" class="analysis-note warn">
          the move list could not be fully replayed, so the line starts at the last position the engine agrees with
        </p>
        <p v-if="lineText()" class="analysis-line">{{ lineText() }}</p>
      </div>

      <div v-if="showRules" class="rules">
        <p><strong>pawns</strong> move 1 forward, or 2 from their starting rank. they capture diagonally forward, may be captured en passant, and promote only on the back rank.</p>
        <p><strong>traffic warden</strong> slides like a queen but cannot capture. every neighbouring enemy is frozen: it cannot move, capture, attack, or give check, and it cannot serve as a hopper hurdle. a frozen warden freezes nothing, though two of them still hold each other. oi mate, you can't park here, bruv.</p>
        <p><strong>hoppers:</strong> the frog jumps the first hurdle and lands right behind it. the klezmer guy hops one diagonal hurdle, then slides on that diagonal.</p>
        <p><strong>castling:</strong> the king can castle left with the a-file rook (<b>C-Q</b>) or right with the l-file rook (<b>C-K</b>), as long as the route is clear and safe and both pieces are unfrozen.</p>
        <p><strong>winning:</strong> checkmate wins, and so does leaving the opponent with no legal move at all (<b>‡</b> immobilization victory).</p>
        <p><strong>draws:</strong> by agreement, or by <b>threefold repetition</b> — the same position three times, claimed with the claim button. the <b>fifty-move rule</b> (100 plies with no capture and no pawn move), <b>fivefold repetition</b> and bare kings are automatic draws. a flag fall with only kings left is a draw too, not a loss.</p>
        <div class="rulebook-links">
          <button type="button" @click="setLearn('1')">learn the pieces step by step</button>
          <button type="button" @click="setRulebook('md')">read the rulebook</button>
          <button type="button" @click="setRulebook('pdf')">open the pdf</button>
        </div>
      </div>

      <div v-if="pendingPromotion" class="promote" aria-label="choose a promotion piece">
        <span>promote to</span>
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
        <button type="button" class="cancel-promotion" @click="pendingPromotion = null">cancel</button>
      </div>

      <div class="moves-head">
        <span>moves</span>
        <span class="steps">
          <button type="button" :disabled="shownPly === 0" @click="step(-1)">‹</button>
          <button type="button" :disabled="atEnd" @click="step(1)">›</button>
          <button v-if="!atEnd" type="button" @click="jumpEnd">latest</button>
        </span>
      </div>
      <ol v-if="history.length" ref="listEl" class="moves">
        <li v-for="row in moveRows" :key="row.n" :class="{ current: inRow(row) }">
          <span class="num">{{ row.n }}.</span>
          <button
            v-if="row.w"
            type="button"
            :class="{ on: shownPly === row.w.ply }"
            @click="viewMove(row.w.ply)"
          >
            {{ row.w.text }}
          </button>
          <button
            v-if="row.b"
            type="button"
            class="reply"
            :class="{ on: shownPly === row.b.ply }"
            @click="viewMove(row.b.ply)"
          >
            {{ row.b.text }}
          </button>
        </li>
      </ol>
      <p v-else class="empty">no moves yet. pick a piece and start causing trouble.</p>

      <!-- the panel's own copy of the ending, for the wide layout -->
      <div v-if="resultCard" class="panel-result" :class="resultCard.verdict || 'neutral'">
        <p class="panel-result-title">{{ resultCard.title }}</p>
        <p class="panel-result-line">{{ resultCard.reason }} · {{ resultCard.score }} · {{ resultCard.meta }}</p>
        <div class="panel-result-actions">
          <button type="button" :aria-pressed="reviewing" @click="reviewing ? stopReview() : startReview()">
            {{ reviewing ? "stop reviewing" : "review game" }}
          </button>
          <button type="button" @click="cardOpen = true">show card</button>
        </div>
      </div>

      <div v-if="onlineMode" class="chat">
        <div class="chat-head">
          <span>room chat</span>
          <button type="button" @click="chatOpen = !chatOpen">{{ chatOpen ? "hide" : "show" }}</button>
        </div>
        <template v-if="chatOpen">
          <ol v-if="online.chat.value.length" ref="chatEl" class="chat-log">
            <li v-for="(line, index) in online.chat.value" :key="index" :class="{ mine: line.mine }">
              <b>{{ line.mine ? "you" : line.name }}</b>
              <span>{{ line.text }}</span>
            </li>
          </ol>
          <p v-else class="chat-empty">say something. it goes to the room, watchers included.</p>
          <form class="chat-send" @submit.prevent="submitChat">
            <input
              v-model="chatDraft"
              maxlength="240"
              placeholder="say something"
              aria-label="chat message"
            />
            <button type="submit" :disabled="!chatDraft.trim()">send</button>
          </form>
        </template>
      </div>

      <p class="notation-note">
        pieces use s.p.l.a.t. notation. basically fancy move stickers.
        <button type="button" @click="setRulebook('md')">read all the rules</button>
      </p>
    </aside>

    <main class="board-area">
      <!-- phone strip: both players, their clocks and their hauls, on one line
           each. in portrait the board is capped by the width, so the strip is
           free; sideways the board is capped by the height, so the strip is
           replaced by a readout in the bar above and the full plates stay one
           tap away in the panel sheet. -->
      <div class="player-strip">
        <PlayerPlate
          v-for="side in SIDES"
          :key="side"
          compact
          :side="side"
          :label="playerLabel(side)"
          :clock="plateClock(side)"
          :live="!over && position.turn === side"
          :check="inCheck(side)"
          :low="lowOnTime(side)"
          :presence="onlineMode && Boolean(online.state.seats[side])"
          :present="sideHere(side)"
          :captures="captures[side]"
          :edge="materialEdge(captures, side)"
        />
      </div>

      <div class="board-stage">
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
              :disabled="!canPlay && !premoveReady"
              @click="clickSquare(square.name)"
              @pointerdown="startDrag($event, square.name)"
              @pointerup="endDrag($event, square.name)"
              @pointercancel="cancelDrag"
              @pointerenter="overDrag(square.name)"
            >
              <span v-if="showRank(square)" class="coordinate rank">{{ square.rank }}</span>
              <span v-if="showFile(square)" class="coordinate file">{{ square.file }}</span>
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

        <!-- the result card: one clear ending, with the next moves on it -->
        <div v-if="resultCard && cardOpen" class="result-shade" @click.self="cardOpen = false">
          <section
            class="result-card"
            :class="resultCard.verdict || 'neutral'"
            role="dialog"
            aria-labelledby="eir-result-title"
          >
            <button type="button" class="result-close" aria-label="close the result card" @click="cardOpen = false">
              ×
            </button>
            <p class="result-kicker">{{ onlineMode ? `room ${online.state.code}` : mode === "practice" ? "practice game" : "two-player game" }}</p>
            <h2 id="eir-result-title" class="result-title">{{ resultCard.title }}</h2>
            <p class="result-score">
              <span>{{ sideName("w") }}</span>
              <b>{{ resultCard.score }}</b>
              <span>{{ sideName("b") }}</span>
            </p>
            <p class="result-reason">{{ resultCard.reason }}</p>
            <p class="result-detail">{{ resultCard.detail }}</p>
            <p class="result-meta">{{ resultCard.meta }}</p>
            <p v-if="spectatorNote" class="result-spectator">{{ spectatorNote }}</p>

            <div class="result-actions">
              <template v-if="onlineMode && online.state.seat">
                <template v-if="rematchOfferedByThem">
                  <button type="button" class="accept" @click="acceptRematch">accept rematch</button>
                  <button type="button" @click="declineRematch">no rematch</button>
                </template>
                <button
                  v-else
                  type="button"
                  class="rematch"
                  :disabled="online.state.rematchOffer === online.state.seat"
                  @click="rematch"
                >
                  {{ online.state.rematchOffer === online.state.seat ? "rematch offered…" : "rematch" }}
                </button>
              </template>
              <button type="button" @click="beginSetup">new game</button>
              <button type="button" :aria-pressed="reviewing" @click="startReview">review game</button>
              <button type="button" @click="openAnalysis">analyse</button>
              <button type="button" @click="openHistory">saved games</button>
              <button type="button" @click="copyResult">{{ resultCopied ? "copied" : "copy result" }}</button>
              <button type="button" @click="copyPgn">{{ pgnCopied ? "pgn copied" : "copy pgn" }}</button>
              <button v-if="onlineMode" type="button" @click="copyRoomLink">
                {{ copied ? "link copied" : "copy invite link" }}
              </button>
            </div>
            <p v-if="onlineMode && !online.state.seat" class="result-spectator">
              rematch and new game are for the two players · you can still review and copy the result
            </p>
          </section>
        </div>
      </div>

      <!-- action tray: everything a game needs, reachable with a thumb -->
      <div class="tray" role="toolbar" aria-label="game actions">
        <button v-if="!onlineMode" type="button" :disabled="!canUndo" @click="undo">
          <span aria-hidden="true">↶</span> undo
        </button>
        <button type="button" :aria-pressed="flipped" @click="flipped = !flipped">
          <span aria-hidden="true">⇅</span> flip
        </button>
        <button type="button" :aria-pressed="showRules" @click="toggleRules">
          <span aria-hidden="true">?</span> rules
        </button>
        <button type="button" @click="setLearn('1')">
          <span aria-hidden="true">◈</span> learn
        </button>
        <button type="button" @click="openHistory">
          <span aria-hidden="true">▤</span> games
        </button>
        <button v-if="premove?.to" type="button" class="premove-cancel" @click="clearPremove">
          <span aria-hidden="true">×</span> premove {{ premove.from }}→{{ premove.to }}
        </button>
        <template v-if="!over && (onlineMode ? online.state.seat : canAgreeDraw)">
          <button
            v-if="!drawOfferedByThem"
            type="button"
            :disabled="onlineMode && online.state.drawOffer === online.state.seat"
            @click="offerDraw"
          >
            <span aria-hidden="true">½</span>
            {{ onlineMode && online.state.drawOffer === online.state.seat ? "offered…" : "draw" }}
          </button>
          <template v-else>
            <button type="button" class="accept" @click="acceptDraw">accept draw</button>
            <button type="button" @click="declineDraw">no draw</button>
          </template>
        </template>
        <button v-if="canClaimDraw" type="button" class="claim" @click="claimDraw">
          <span aria-hidden="true">∞</span> claim draw
        </button>
        <template v-if="onlineMode && over">
          <template v-if="rematchOfferedByThem">
            <button type="button" class="accept" @click="acceptRematch">accept rematch</button>
            <button type="button" @click="declineRematch">no rematch</button>
          </template>
          <button
            v-else
            type="button"
            class="rematch"
            :disabled="online.state.rematchOffer === online.state.seat"
            @click="rematch"
          >
            {{ online.state.rematchOffer === online.state.seat ? "offered…" : "rematch" }}
          </button>
        </template>
        <button v-if="over" type="button" class="result-open" @click="cardOpen = true">
          <span aria-hidden="true">◉</span> result
        </button>
        <button type="button" class="give-up" :disabled="!canResign" @click="resign">
          <span aria-hidden="true">⚑</span> resign
        </button>
      </div>

      <!-- phone move strip: the history, without folding the board away. one
           button per move, numbered in pairs, so the strip reads like a score
           sheet: 1. e4  e5 -->
      <ol v-if="history.length" ref="stripEl" class="move-strip" aria-label="moves">
        <li v-for="row in moveRows" :key="row.n">
          <button
            v-if="row.w"
            type="button"
            :class="{ on: shownPly === row.w.ply }"
            :aria-label="`move ${row.n}, white, ${row.w.text}`"
            @click="viewMove(row.w.ply)"
          >
            <span class="num">{{ row.n }}.</span>{{ row.w.text }}
          </button>
          <button
            v-if="row.b"
            type="button"
            :class="{ on: shownPly === row.b.ply }"
            :aria-label="`move ${row.n}, black, ${row.b.text}`"
            @click="viewMove(row.b.ply)"
          >
            <span class="num">{{ row.w ? "" : `${row.n}…` }}</span>{{ row.b.text }}
          </button>
        </li>
      </ol>

      <div class="board-notes">
        <p class="board-note">
          {{ boardNote }}
        </p>
        <p v-if="fiftyMoveNote" class="board-note fifty-note">{{ fiftyMoveNote }}</p>
        <p v-if="imageMode" class="board-note image-note">
          {{ imageNote }}
          <button type="button" @click="refreshPieceImages">check the folder again</button>
          <button type="button" @click="toggleImageMode">back to drawn pieces</button>
        </p>
      </div>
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
            <button type="button" :aria-pressed="draft.mode === 'online'" @click="draft.mode = 'online'">
              play online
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

          <p class="kicker">clock</p>
          <div class="choice wrap">
            <button
              v-for="id in TIME_CONTROL_IDS"
              :key="id"
              type="button"
              :aria-pressed="draft.preset === id"
              @click="pickPreset(id)"
            >
              {{ id === "custom" ? "custom" : TIME_CONTROLS[id].label }}
            </button>
          </div>
          <div v-if="draft.preset === 'custom'" class="clock-custom">
            <label>
              <span>minutes</span>
              <input
                v-model.number="draft.minutes"
                type="number"
                min="1"
                :max="MAX_MINUTES"
                step="1"
                aria-label="minutes each"
              />
            </label>
            <label>
              <span>increment, seconds</span>
              <input
                v-model.number="draft.increment"
                type="number"
                min="0"
                :max="MAX_INCREMENT"
                step="1"
                aria-label="increment in seconds"
              />
            </label>
          </div>
          <p v-if="draft.preset !== 'none'" class="hint">{{ draftClockNote }}</p>

          <template v-if="draft.mode === 'online'">
            <p class="kicker">your name</p>
            <input v-model="playerName" class="name-field" maxlength="24" aria-label="your name" />

            <p class="kicker">open a room</p>
            <button type="button" class="start host-start" @click="hostRoom">
              {{ online.lobbyUp.value ? "host a game" : "connecting to the room list…" }}
            </button>

            <p class="kicker">join with a code</p>
            <form class="join-row" @submit.prevent="joinRoom(joinCode)">
              <input
                v-model="joinCode"
                class="name-field code-field"
                maxlength="24"
                placeholder="five-letter code"
                aria-label="room code"
              />
              <button type="submit">join</button>
            </form>
            <p v-if="joinError" class="hint bad">{{ joinError }}</p>

            <p class="kicker">open challenges</p>
            <div class="challenge-list">
              <p v-if="!online.lobbyUp.value" class="hint">looking for open rooms…</p>
              <p v-else-if="!online.challenges.value.length" class="hint">
                nothing open right now. host one and it shows up here.
              </p>
              <button
                v-for="challenge in online.challenges.value"
                :key="challenge.code"
                type="button"
                class="challenge"
                @click="joinRoom(challenge.code)"
              >
                <span class="challenge-host">{{ challenge.host }}</span>
                <span class="challenge-meta">
                  {{ tcLabel(challenge.tc) }} · {{ challenge.code }}
                </span>
              </button>
            </div>
            <p class="hint">
              rooms live on a public broker, so anyone with the code can walk in. keep it casual.
            </p>
          </template>

          <button v-if="draft.mode !== 'online'" type="submit" class="start">start the chaos</button>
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

    <Teleport v-if="shell" :to="shell">
      <EirchessLearn
        v-if="learn"
        :start="learnLesson"
        @close="setLearn(null)"
        @select="setLearn"
      />
    </Teleport>

    <Teleport v-if="shell" :to="shell">
      <EirchessHistory
        v-if="historyOpen"
        @close="historyOpen = false"
        @changed="historyCount = readGames().length"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onUnmounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import EirchessPiece from "./EirchessPiece.vue";
import PlayerPlate from "./PlayerPlate.vue";
import EirchessRulebook from "./Rulebook.vue";
import EirchessLearn from "./Learn.vue";
import EirchessHistory from "./History.vue";
import FullscreenButton from "@/shared/FullscreenButton.vue";
import { useFullscreen } from "@/shared/fullscreen.js";
import { rulebookFormat } from "./rulebook.js";
import { learnFromQuery } from "./lessons.js";
import {
  PIECE_IMAGE_DIR,
  PIECE_IMAGE_KINDS,
  PIECE_IMAGE_LABELS,
  imageMode,
  imageStats,
  imageStatus,
  pieceImageSides,
  pieceImageStem,
  probeAllPieceImages,
  refreshPieceImages,
  setImageMode,
} from "./pieceImages.js";
import { useEirchessOnline } from "./online.js";
import { clockActive, flagIfExpired, liveTimes, recordMove, startClock, truncateClock } from "./clock.js";
import { describeResult } from "./result.js";
import { formatMaterial, materialEdge, SIDES, sideCaptures } from "./panels.js";
import { getPlayerName, setPlayerName } from "@/shared/profile.js";
import {
  MAX_INCREMENT,
  MAX_MINUTES,
  TIME_CONTROL_IDS,
  TIME_CONTROLS,
  formatClockPrecise,
  isRoomCode,
  logResult,
  parseTc,
  specFrom,
  tcLabel,
} from "./room.js";
import { claimableRepetition, FIFTY_MOVE_PLIES, FIVEFOLD } from "./draw.js";
import { newGameId, readGames, saveGame } from "./history.js";
import { appendMove, buildLine, dropMove, moveNumber, moveRows as rowsFor, pgnMoves } from "@/shared/variation.js";
import { eirEngine, eirPgn } from "./engine.js";
import {
  analyze,
  applyMove,
  chooseBotMove,
  coordinates,
  FILES,
  frozenAt,
  movesFrom,
  notation,
  PROMOTION_KINDS,
  startPosition,
} from "./logic.js";
import { canQueuePremove, makePremove, premoveSquares, prunePremove, resolvePremove } from "./premove.js";

const route = useRoute();
const router = useRouter();
const shell = ref(null);
const full = useFullscreen(shell);
const online = useEirchessOnline();
const localPositions = ref([startPosition()]);
const localHistory = ref([]);
const cursor = ref(0);
// a hotseat or practice game can have a clock too. it keeps one snapshot per
// ply, so undo and review see the clocks as they stood at the move on screen.
const localClock = ref(startClock("none"));
// what the local clock is charged against, and what re-renders it while it runs
const clockNow = ref(0);
let clockTicker = 0;
const clockStartedAt = () => performance.now();
function startClockTicker() {
  window.clearInterval(clockTicker);
  clockTicker = 0;
  if (!clockActive(localClock.value) || onlineMode.value) return;
  clockTicker = window.setInterval(() => {
    clockNow.value = performance.now();
    // running out of time ends the game where it happens, not on the next click
    if (localClock.value.flagged) return;
    const flagged = flagIfExpired(localClock.value, clockNow.value, cursor.value);
    if (flagged.flagged) {
      localClock.value = flagged;
      window.clearInterval(clockTicker);
      clockTicker = 0;
    }
  }, 200);
}
// a finished game can be stepped through without touching it: reviewing keeps
// the result card in the panel but lets the board show any earlier position
const reviewing = ref(false);
const cardOpen = ref(false);
// the analysis board: a line of its own, branched from wherever the player is
// looking. `null` means no variation is open and the real game is on screen.
const variation = ref(null);
// the ply the variation grew from, so "back to the game" knows what it branched
// off and the panel can say how many moves deep the line is
const variationBase = ref(0);
// which ply of the variation is on screen. playing from an earlier one truncates
// the line forward, exactly as an analysis board does.
const variationView = ref(0);
const pgnCopied = ref(false);
const selected = ref(null);
const flipped = ref(false);
const showSetup = ref(false);
const showRules = ref(false);
const rulebook = ref(rulebookFormat(route.query.rules));
const learnLesson = ref(learnFromQuery(route.query.learn));
const learn = ref(Boolean(learnLesson.value));

// the local game library: a finished game is written once, and the token is
// what says which game a saved record belongs to, so a rematch or an undo
// cannot save the same game twice or save a stale one
const historyOpen = ref(false);
const historyCount = ref(readGames().length);
const gameToken = ref(newGameId());
let savedToken = "";

// the rules text lives in the panel. in the phone landscape layout that panel
// is a closed sheet, so opening the rules has to open it too, and in portrait
// the panel sits below the board, so the rules need scrolling into view.
function toggleRules() {
  const next = !showRules.value;
  showRules.value = next;
  if (!next) return;
  const panel = document.getElementById("eir-panel");
  if (window.matchMedia?.("(max-height: 560px) and (orientation: landscape)").matches) {
    sheetOpen.value = true;
  } else if (window.matchMedia?.("(max-width: 760px)").matches) {
    nextTick(() => panel?.querySelector(".rules")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }
}

// the open-challenge list is only worth a subscription while it is on screen
watch(showSetup, (open) => {
  if (open) online.openLobby();
  else online.closeLobby();
});

// on a phone the panel is a sheet: close it as soon as it opens one of the
// full-screen views, and let Escape drop it like any other overlay
watch([showSetup, learn, rulebook, historyOpen], ([setup, lesson, book, games]) => {
  if (setup || lesson || book || games) sheetOpen.value = false;
});

// rotating the phone from portrait to landscape turns the docked panel into a
// sheet, and back again: never leave the sheet open behind a wide layout
const sheetQuery = window.matchMedia?.("(max-height: 560px) and (orientation: landscape)");
function closeSheetWhenDocked(event) {
  if (!event.matches) sheetOpen.value = false;
}
sheetQuery?.addEventListener?.("change", closeSheetWhenDocked);

watch(
  () => route.query.rules,
  (value) => {
    const format = rulebookFormat(value);
    rulebook.value = format;
    if (format) showSetup.value = false;
  },
);

watch(
  () => route.query.learn,
  (value) => {
    const id = learnFromQuery(value);
    learnLesson.value = id;
    learn.value = Boolean(id);
  },
);

function setLearn(value) {
  const id = value ? learnFromQuery(value) || "pawn" : null;
  learnLesson.value = id;
  learn.value = Boolean(id);
  if (id) showSetup.value = false;
  const current = learnFromQuery(route.query.learn);
  if (current === id) return;
  const query = { ...route.query };
  if (id) query.learn = id;
  else delete query.learn;
  router.replace({ query });
}

function setRulebook(format) {
  const next = rulebookFormat(format);
  const current = rulebookFormat(route.query.rules);
  rulebook.value = next;
  if (next) showSetup.value = false;
  if (next) learn.value = false;
  if (current === next) return;
  const query = { ...route.query };
  if (next) query.rules = next;
  else delete query.rules;
  router.replace({ query });
}
const showLabels = ref(false);

// the phone layout shows the board first and keeps everything else in a
// sheet behind a menu button, so the board never gets squeezed off screen
const sheetOpen = ref(false);

// image pieces (beta): off until the visitor asks for it, then remembered
function toggleImageMode() {
  setImageMode(!imageMode.value);
}

// a returning visitor who left it on should see the pngs straight away
if (imageMode.value) probeAllPieceImages();

// a short honest line about what the folder actually holds
const imageNote = computed(() => {
  const stats = imageStats.value;
  const folder = PIECE_IMAGE_DIR.replace(/\/$/, "");
  if (!stats.settled) return `looking for piece pictures in ${folder}…`;
  if (!stats.found) {
    return `no piece pictures found in ${folder}, so everything is still drawn. drop files like ${pieceImageStem("king", "white")}.png or ${pieceImageStem("fakeHorse", "black")}.jpg there and check again.`;
  }
  const label = stats.found === 1 ? "picture" : "pictures";
  const missing = missingPieceImages.value;
  if (!missing.length) {
    return `showing all ${stats.total} piece ${label} from ${folder}.`;
  }
  const shown = missing.slice(0, 5).join(", ");
  const rest = missing.length > 5 ? `, and ${missing.length - 5} more` : "";
  return `showing ${stats.found} of ${stats.total} piece ${label} from ${folder}. still drawn: ${shown}${rest}.`;
});

// the pieces with no picture, named so it is obvious which files to add
const missingPieceImages = computed(() => {
  if (!imageStats.value.settled) return [];
  const out = [];
  for (const kind of PIECE_IMAGE_KINDS) {
    for (const side of pieceImageSides(kind)) {
      if (imageStatus(kind, side) !== "missing") continue;
      const name = PIECE_IMAGE_LABELS[kind] || kind;
      out.push(side === "stone" ? name : `${side} ${name}`);
    }
  }
  return out;
});
const pendingPromotion = ref(null);
// a premove queued while the opponent is thinking. it is not a move yet: it is
// checked against the position that actually arrives, and dropped if the reply
// made it illegal.
const premove = ref(null);
const resigned = ref(null);
// local games get the same draws as a room: an agreed draw and a threefold
// claim. the automatic ones (fifty moves, fivefold, bare kings) are read
// straight off the position history, so an undo takes them back with it.
const localAgreedDraw = ref(false);
const localClaimedDraw = ref(false);
const resultCopied = ref(false);
const thinking = ref(false);
const listEl = ref(null);
const stripEl = ref(null);
const mode = ref("hotseat");
const human = ref("w");
const draft = reactive({
  mode: "hotseat",
  human: "w",
  // the clock the setup box is building: a preset id, or "custom" plus numbers
  preset: "none",
  minutes: TIME_CONTROLS.blitz.minutes,
  increment: TIME_CONTROLS.blitz.increment,
});
const playerName = ref(getPlayerName());
const joinCode = ref("");
const joinError = ref("");
const challengeListOpen = ref(true);
const copied = ref(false);
const watched = ref(false);
const chatOpen = ref(false);
const chatDraft = ref("");
const chatEl = ref(null);
const botGeneration = ref(0);
let botTimer;

const onlineMode = computed(() => online.state.active);
// a room only has a clock when its spec says so, and the plates only show one
// when it does
const clockRunning = computed(() => parseTc(online.state.tc).minutes > 0);
// the local game's clock, as it stands at the move on screen
const localClocked = computed(() => clockActive(localClock.value));
const localTimes = computed(() => liveTimes(localClock.value, clockNow.value, cursor.value));
// the clock the setup box would open a room with
const draftSpec = computed(() =>
  draft.preset === "custom" ? specFrom(draft.minutes, draft.increment) : parseTc(draft.preset).id,
);
const draftClockNote = computed(() => {
  const control = parseTc(draftSpec.value);
  if (!control.minutes) return "";
  const inc = control.increment
    ? `${control.increment} seconds added to your clock every move`
    : "no increment: when the clock runs out the game is over";
  return `${tcLabel(control.id)} · ${control.minutes} minutes each, ${inc}`;
});
// picking a preset fills the custom numbers, so the form shows what it means
function pickPreset(id) {
  draft.preset = id;
  const control = TIME_CONTROLS[id];
  if (id !== "custom" && control) {
    draft.minutes = control.minutes;
    draft.increment = control.increment;
  }
}
// in an online game the live ply is always the end of the log; reviewing moves
// a separate index so the live board is never mistaken for the one on screen
const livePly = computed(() => online.positions.value.length - 1);
const shownPly = computed(() => {
  if (variation.value) return variationView.value;
  if (!onlineMode.value) return cursor.value;
  if (!reviewing.value) return livePly.value;
  return Math.min(cursor.value, livePly.value);
});
const atEnd = computed(() => {
  if (variation.value) return variationView.value === variation.value.history.length;
  return onlineMode.value ? shownPly.value >= livePly.value : cursor.value === localHistory.value.length;
});
const position = computed(() => {
  if (variation.value) {
    return (
      variation.value.positions[variationView.value] ||
      variation.value.positions[variation.value.positions.length - 1]
    );
  }
  if (onlineMode.value) return online.positions.value[shownPly.value] || startPosition();
  return localPositions.value[cursor.value] || localPositions.value.at(-1);
});
// the move list is shared by both modes so the panel renders one way. in a
// variation the list is the line's, so the panel shows what is on the board.
const history = computed(() => {
  if (variation.value) return variation.value.history;
  return onlineMode.value ? online.history.value : localHistory.value;
});
// the score sheet: one row per move number, white's move beside black's reply,
// so a move number counts a pair of plies and never a single one. clicking a
// move still steps to that ply, because the board has to show one position.
const moveRows = computed(() => rowsFor(history.value));
// a row is the one being looked at when either of its moves is on the board
function inRow(row) {
  return row.w?.ply === shownPly.value || row.b?.ply === shownPly.value;
}
const analysis = computed(() => analyze(position.value));
const kingSquare = computed(() =>
  Object.keys(position.value.board).find(
    (square) =>
      position.value.board[square].side === position.value.turn &&
      position.value.board[square].kind === "king",
  ),
);
// the game's own verdict comes from the final position, never from whichever
// earlier position a review happens to be showing
const finalPosition = computed(() => {
  if (onlineMode.value) return online.positions.value.at(-1) || startPosition();
  return localPositions.value.at(-1) || startPosition();
});
const gameResult = computed(() => {
  if (onlineMode.value) return online.result.value;
  return logResult(
    {
      resigned: resigned.value,
      flagged: localClock.value.flagged,
      agreedDraw: localAgreedDraw.value,
      claimedDraw: localClaimedDraw.value,
      autoDraw: null,
    },
    localPositions.value,
  );
});
// the game has ended, wherever the board is looking
const over = computed(() => !variation.value && Boolean(gameResult.value));
const mySide = computed(() => {
  if (onlineMode.value) return online.state.seat;
  if (mode.value === "practice") return human.value;
  return null;
});
const playerNames = computed(() => {
  if (!onlineMode.value) return null;
  const names = {};
  for (const side of ["w", "b"]) {
    const seat = online.state.seats[side];
    if (seat) names[side] = seat.id === online.id ? "you" : seat.name;
  }
  return names;
});
// the one description of the finished game that every surface reads from
const resultCard = computed(() =>
  describeResult(gameResult.value, {
    perspective: mySide.value,
    names: playerNames.value,
    moves: history.value.length,
  }),
);
// a spectator has no side, so the card says who won instead of "you"
const spectatorNote = computed(() => {
  if (!onlineMode.value) return "";
  if (!online.state.seat) {
    return online.state.watching || online.canWatch.value
      ? "you are watching this game · the result card is read-only for you"
      : "";
  }
  if (over.value && !online.opponentHere.value) return "your opponent has left the room";
  return "";
});
const canPlay = computed(() => {
  // a variation is a board of its own: no clock, no opponent, no resigning, so
  // the only rule is that the game is not already decided there
  if (variation.value) {
    return (
      !showSetup.value &&
      !pendingPromotion.value &&
      !learn.value &&
      !rulebook.value &&
      analysis.value.type === "play"
    );
  }
  if (onlineMode.value) {
    return (
      online.myTurn.value &&
      !reviewing.value &&
      !showSetup.value &&
      !pendingPromotion.value &&
      !learn.value &&
      !rulebook.value
    );
  }
  return (
    atEnd.value &&
    !over.value &&
    !showSetup.value &&
    !pendingPromotion.value &&
    !thinking.value &&
    !learn.value &&
    (mode.value === "hotseat" || position.value.turn === human.value)
  );
});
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
        target: targetMoves.value.has(name),
        capture: targetMoves.value.get(name)?.capture || false,
        light: (point.file + rank) % 2 === 0,
      };
    }),
  );
});
const lastMove = computed(() => {
  if (shownPly.value <= 0) return null;
  return history.value[shownPly.value - 1]?.move || null;
});
// what each player has taken, read from the moves up to the one on screen so a
// review shows the material as it stood then, not as it ended
const captures = computed(() => {
  if (variation.value) return sideCaptures(variation.value.positions, variation.value.history, shownPly.value);
  const positions = onlineMode.value ? online.positions.value : localPositions.value;
  const moves = onlineMode.value ? online.moves.value : localHistory.value;
  return sideCaptures(positions, moves, shownPly.value);
});
// only the side to move can be in check, so the other plate stays quiet
function inCheck(side) {
  return analysis.value.check && position.value.turn === side;
}
// a clock under twenty seconds is the one the player needs to see
function lowOnTime(side) {
  if (onlineMode.value) return clockRunning.value && online.state.times[side] < 20000;
  return localClocked.value && localTimes.value[side] < 20000;
}
const statusText = computed(() => {
  if (variation.value) {
    // a variation is not the game, so it says so plainly and then reports the
    // position it has reached, never a result of its own. the depth counts move
    // numbers, so a two-ply line is one move deep rather than two.
    const depth = moveNumber(variation.value.history.length - variationBase.value);
    const base = `analysis board · ${depth} ${depth === 1 ? "move" : "moves"} deep`;
    if (analysis.value.type === "mate") return `${base} · ${sideName(analysis.value.winner)} has mate`;
    if (analysis.value.type === "stalemate") {
      return `${base} · ${sideName(analysis.value.winner)} is immobilized`;
    }
    if (analysis.value.check) return `${base} · ${sideName(position.value.turn)} to move · cheeky check`;
    return `${base} · ${sideName(position.value.turn)} to move`;
  }
  if (onlineMode.value) return onlineStatus.value;
  // the card in the panel carries the result; the status line keeps the board
  // readable, so while reviewing it says which move is on screen
  if (reviewing.value && !atEnd.value) {
    return `reviewing move ${moveNumber(cursor.value)} of ${moveNumber(localHistory.value.length)}`;
  }
  // one wording for the ending, the same one the result card prints
  if (resultCard.value && atEnd.value) return resultCard.value.summary;
  if (thinking.value) return "practice rival is having a think…";
  if (pendingPromotion.value) return "pick a promotion";
  if (!atEnd.value) return `after ${history.value[cursor.value - 1]?.text || "the opening"}`;
  if (analysis.value.check) return `${sideName(position.value.turn)} to move · cheeky check`;
  if (kingSquare.value && frozenAt(position.value, kingSquare.value)) {
    return `${sideName(position.value.turn)} to move · king is absolutely frozen`;
  }
  return `${sideName(position.value.turn)} to move`;
});
const onlineStatus = computed(() => {
  // a finished game keeps its result on screen, whichever move is being reviewed
  if (resultCard.value) return resultCard.value.summary;
  if (!online.state.linkUp) return "reconnecting to the room…";
  if (!online.started.value) return "waiting for an opponent to join";
  if (!online.state.seat) return "both seats are taken · you are watching";
  if (drawOfferedByThem.value) return "they offer a draw";
  if (online.state.drawOffer === online.state.seat) return "draw offered · waiting on them";
  const mine = online.state.seat;
  if (online.turn.value === mine) {
    return analysis.value.check ? "your move · cheeky check" : "your move";
  }
  if (!online.opponentHere.value) return `${sideName(online.turn.value)} is away`;
  return `${sideName(online.turn.value)} is thinking`;
});
// an offer is only actionable when it came from the other side
const drawOfferedByThem = computed(
  () =>
    Boolean(online.state.drawOffer) &&
    online.state.drawOffer !== online.state.seat &&
    !online.over.value,
);
// in a local game both players share the screen, so an agreed draw is one
// button. it is only worth offering while the game is still going.
const canAgreeDraw = computed(
  () => !onlineMode.value && !over.value && atEnd.value && !thinking.value,
);
// the threefold a player may claim, in whichever mode is being played
const repetitionClaimable = computed(() =>
  onlineMode.value ? online.claimable.value : claimableRepetition(localPositions.value),
);
const canClaimDraw = computed(() =>
  onlineMode.value
    ? Boolean(online.state.seat) && !online.over.value && repetitionClaimable.value > 0
    : !over.value && atEnd.value && repetitionClaimable.value > 0,
);
// a quiet note about the fifty-move clock, so the ending is never a surprise
const fiftyMoveNote = computed(() => {
  if (over.value) return "";
  const halfmove = finalPosition.value.halfmove || 0;
  if (halfmove < FIFTY_MOVE_PLIES - 20) return "";
  const left = Math.max(0, Math.ceil((FIFTY_MOVE_PLIES - halfmove) / 2));
  return left === 0
    ? "fifty moves without a capture or a pawn move · this is a draw"
    : `${left} ${left === 1 ? "move" : "moves"} each left before the fifty-move draw`;
});
const rematchOfferedByThem = computed(
  () =>
    Boolean(online.state.rematchOffer) &&
    online.state.rematchOffer !== online.state.seat &&
    online.over.value,
);
// presence is per seat: your own seat is always "here", theirs depends on a
// recent hello from that browser
function sideHere(side) {
  const seat = online.state.seats[side];
  if (!seat) return false;
  if (seat.id === online.id) return true;
  const peer = online.state.peers[seat.id];
  return Boolean(peer) && Date.now() - peer.at < 12000;
}
const canUndo = computed(() =>
  onlineMode.value ? false : atEnd.value && (localHistory.value.length > 0 || Boolean(resigned.value)),
);
// you may give up at any point in an online game, not only on your own turn
const canResign = computed(() =>
  onlineMode.value ? Boolean(online.state.seat) && !online.over.value : canPlay.value,
);
const boardNote = computed(() => {
  if (variation.value) {
    return "analysis board · this line is yours alone · the real game is untouched";
  }
  if (onlineMode.value) {
    if (!online.state.linkUp) return "reconnecting to the room…";
    if (!online.started.value) return "waiting for someone to join · share the room code";
    if (!online.state.seat) return "you are watching · this board is read-only";
    if (over.value) {
      if (reviewing.value && !atEnd.value) {
        return `reviewing move ${moveNumber(shownPly.value)} of ${moveNumber(livePly.value)} · the game is already over`;
      }
      return spectatorNote.value || "the game is over · the result card has the details";
    }
    if (reviewing.value && !atEnd.value) {
      return `reviewing move ${moveNumber(shownPly.value)} of ${moveNumber(livePly.value)} · step to the latest to play on`;
    }
    if (!online.opponentHere.value) return "they are not connected right now · the clock is still running";
    return online.myTurn.value
      ? `you are ${sideName(online.state.seat)} · click a piece, then a square`
      : "waiting for their move…";
  }
  if (thinking.value) return "the practice rival is cooking a move…";
  if (!atEnd.value) {
    return reviewing.value
      ? `reviewing move ${moveNumber(cursor.value)} of ${moveNumber(localHistory.value.length)} · the result is still on the panel`
      : "peeking at an earlier position.";
  }
  if (over.value) return spectatorNote.value || "the game is over · the result card has the details";
  return `${sideName(position.value.turn)} to move · click a piece, then a square, easy.`;
});
function sideName(side) {
  return side === "w" ? "white" : "black";
}

function playerLabel(side) {
  if (onlineMode.value) {
    const seat = online.state.seats[side];
    if (!seat) return "waiting";
    const who = seat.id === online.id ? "you" : seat.name;
    if (online.over.value) return who;
    return side === online.turn.value ? `${who} · to move` : who;
  }
  if (mode.value === "practice") return side === human.value ? "you" : "practice rival";
  return side === position.value.turn && !over.value ? "to move" : "player";
}

// a clock is only worth showing when the room picked one
function plateClock(side) {
  if (onlineMode.value) {
    if (!clockRunning.value) return "";
    return formatClockPrecise(online.state.times[side]);
  }
  if (!localClocked.value) return "";
  return formatClockPrecise(localTimes.value[side]);
}

const PIECE_INFO = {
  taxCollector: ["tax collector", "queen+knight"],
  queen: ["queen", "rook+bishop"],
  sumoGuy: ["sumo guy", "5×5 leap"],
  trafficWarden: ["traffic warden", "queen, freeze"],
  rook: ["rook", "straight"],
  ninja: ["ninja", "knight rider"],
  klezmerGuy: ["klezmer guy", "hop+slide"],
  frog: ["frog", "hop over"],
  bishop: ["bishop", "diagonal"],
  fakeHorse: ["fake horse", "3×1 leap"],
  duplantis: ["duplantis", "3×2 leap"],
  knight: ["knight", "2×1 leap"],
  pawn: ["pawn", "zoom+nab"],
  king: ["king", "any 1"],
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
  const queued = premoveSquares(premove.value);
  return {
    light: square.light,
    dark: !square.light,
    selected: selected.value === square.name,
    target: square.target,
    capture: square.target && square.capture,
    recent: last?.from === square.name || last?.to === square.name,
    // a queued premove shows on both squares, dimmer than a played move, so it
    // never reads as something that already happened
    premove: queued.includes(square.name),
    premoveFrom: premove.value?.from === square.name,
    premoveTo: premove.value?.to === square.name,
    dragging: dragging.value?.from === square.name,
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
  return `${square.name}, empty square`;
}

function showRank(square) {
  return square.file === (flipped.value ? "l" : "a");
}

function showFile(square) {
  return square.rank === (flipped.value ? 10 : 1);
}

// premoves are queued against the board as it stands, but only the shape of the
// move is kept. whether it is legal is decided when the opponent's reply lands.
const premoveReady = computed(() =>
  canQueuePremove({
    online: onlineMode.value,
    myTurn: online.myTurn.value,
    reviewing: reviewing.value,
    over: over.value,
    seat: online.state.seat,
  }),
);

// drag-to-move. pointer events cover mouse, pen, and touch in one path, and the
// board's touch-action: none stops the browser turning the drag into a scroll.
// a drag that ends on the square it started on is not a drag at all, so the
// click handler still runs and click-to-move keeps working exactly as before.
const dragging = ref(null);
// a completed drag is followed by a synthetic click on the same square. without
// this the move would be attempted twice, so the first click after a drag is
// swallowed.
let swallowClick = false;

function startDrag(event, square) {
  // only the primary button drags; a right-click is not a move
  if (event.button != null && event.button !== 0) return;
  const piece = position.value.board[square];
  if (!piece) {
    dragging.value = null;
    return;
  }
  const mine = premoveReady.value
    ? piece.side === online.state.seat
    : canPlay.value && piece.side === position.value.turn && !frozenAt(position.value, square);
  if (!mine) {
    dragging.value = null;
    return;
  }
  dragging.value = { from: square, to: square, moved: false };
  // keep receiving pointermove even when the finger leaves the button
  try {
    event.currentTarget?.setPointerCapture?.(event.pointerId);
  } catch {
    // a browser that will not capture still gets pointerenter on each square
  }
}

function overDrag(square) {
  if (!dragging.value) return;
  if (square !== dragging.value.from) dragging.value.moved = true;
  dragging.value.to = square;
}

function endDrag(event, square) {
  const drag = dragging.value;
  dragging.value = null;
  if (!drag || !drag.moved) return; // a plain tap: let the click handler decide
  if (square === drag.from) return;
  // a drag is a completed move gesture, so it plays immediately
  event.preventDefault();
  clickSquare(drag.from);
  clickSquare(square);
  // the browser sends a click on the drop square after pointerup. it must not be
  // read as a second move, so the next one is swallowed. this is set after the
  // two calls above, which are the drag itself.
  swallowClick = true;
}

function cancelDrag() {
  dragging.value = null;
}

function clickSquare(square) {
  if (swallowClick) {
    swallowClick = false;
    return;
  }
  if (premoveReady.value) {
    queuePremove(square);
    return;
  }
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

// the same two-click grammar as a real move: pick a piece of yours, then a
// square. nothing here is validated beyond "is this my piece", because the
// position it will be played from does not exist yet.
function queuePremove(square) {
  const piece = position.value.board[square];
  const mine = piece?.side === online.state.seat;

  // picking up a piece of yours always starts a new premove, which is what makes
  // a second premove replace the first instead of extending it. clicking the same
  // piece again while it is still only picked up clears the gesture.
  if (mine) {
    if (premove.value?.from === square && !premove.value.to) {
      premove.value = null;
      selected.value = null;
      return;
    }
    selected.value = square;
    premove.value = { from: square, to: null };
    return;
  }

  // otherwise this is the target half of the gesture
  if (premove.value?.from && !premove.value.to) {
    premove.value = makePremove(premove.value.from, square);
    selected.value = null;
  }
}

function clearPremove() {
  premove.value = null;
}

// called when a fresh position arrives from the opponent. a premove that still
// resolves is played at once; one that does not is thrown away, so the board
// never plays a move the player did not intend here.
function firePremove() {
  const queued = premove.value;
  if (!queued?.to) {
    // half entered: nothing to fire, but do not leave it hanging either
    premove.value = null;
    return false;
  }
  const next = online.positions.value[online.positions.value.length - 1];
  const move = resolvePremove(next, queued);
  premove.value = null;
  if (!move) return false;
  online.play(move);
  return true;
}

// both history views (the panel list and the phone strip) follow the game
function keepHistoryVisible() {
  nextTick(() => {
    if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
    if (stripEl.value) stripEl.value.scrollLeft = stripEl.value.scrollWidth;
  });
}

function commitMove(move) {
  // in a variation the move goes into the line, never into the game: the real
  // game keeps its own history, which is the whole point of the analysis board
  if (variation.value) {
    const next = appendMove(eirEngine, variation.value, move, variationView.value);
    if (!next) return;
    variation.value = next;
    variationView.value = next.history.length;
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  if (onlineMode.value) {
    online.play(move);
    selected.value = null;
    pendingPromotion.value = null;
    keepHistoryVisible();
    return;
  }
  const before = position.value;
  const after = applyMove(before, move);
  const text = notation(before, move, after);
  // the local clock charges the mover for the time since this ply began, then
  // adds their increment. a move made after the flag fell flags instead.
  const now = clockStartedAt();
  if (localClocked.value) {
    localClock.value = recordMove(
      localClock.value,
      before.turn,
      now - (localClock.value.since || 0),
      now,
    );
  }
  const nextHistory = [
    ...localHistory.value.slice(0, cursor.value),
    { move, text },
  ];
  localHistory.value = nextHistory;
  localPositions.value = [
    ...localPositions.value.slice(0, cursor.value + 1),
    after,
  ];
  // a new move after an undo drops the ply that was ahead of it, so the clocks
  // stay one snapshot per position
  if (localClock.value.perPly.length > nextHistory.length + 1) {
    localClock.value = truncateClock(localClock.value, nextHistory.length, now);
  }
  clockNow.value = now;
  startClockTicker();
  cursor.value += 1;
  reviewing.value = false;
  cardOpen.value = false;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  queueBot();
  keepHistoryVisible();
}

function choosePromotion(kind) {
  if (!pendingPromotion.value) return;
  const { from, to } = pendingPromotion.value;
  const move = legalFromSelected.value.find(
    (candidate) => candidate.from === from && candidate.to === to,
  );
  if (!move) return;
  const promotionMove = legalFromSelected.value.find(
    (candidate) =>
      candidate.from === from &&
      candidate.to === to &&
      candidate.promotion === kind,
  );
  if (promotionMove) commitMove(promotionMove);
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
  if (variation.value) {
    // stepping back inside a variation stops at the move it branched from, so
    // the line can never be shortened past the real game's last move
    if (variation.value.history.length <= variationBase.value) return;
    variation.value = dropMove(variation.value);
    variationView.value = Math.min(variationView.value, variation.value.history.length);
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  if (!canUndo.value) return;
  cancelBot();
  if (resigned.value) {
    resigned.value = null;
    return;
  }
  // undoing takes back a claimed or agreed draw as well, so the game can go on
  localAgreedDraw.value = false;
  localClaimedDraw.value = false;
  let length = localHistory.value.length - 1;
  if (mode.value === "practice" && length > 0 && localPositions.value[length].turn !== human.value) {
    length -= 1;
  }
  localHistory.value = localHistory.value.slice(0, length);
  localPositions.value = localPositions.value.slice(0, length + 1);
  // the plies' time goes back with the plies, so an undo never rewinds a
  // running clock or leaves a flag fall behind
  localClock.value = truncateClock(localClock.value, length, clockStartedAt());
  clockNow.value = performance.now();
  startClockTicker();
  cursor.value = length;
  reviewing.value = false;
  cardOpen.value = false;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  // taking the ending back means the game is not over after all, so the same
  // record may be written again when it really does finish
  savedToken = "";
}

// stepping is available in both modes: an online game may only be stepped
// through once it is over, and the board is read-only while you do it
function step(delta) {
  if (variation.value) {
    variationView.value = Math.min(
      variation.value.history.length,
      Math.max(0, variationView.value + delta),
    );
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  if (onlineMode.value) {
    if (!over.value) return;
    const next = Math.max(0, Math.min(livePly.value, shownPly.value + delta));
    reviewing.value = next < livePly.value;
    cursor.value = next;
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  cursor.value = Math.max(0, Math.min(localHistory.value.length, cursor.value + delta));
  reviewing.value = cursor.value < localHistory.value.length;
  selected.value = null;
  pendingPromotion.value = null;
}

function viewMove(ply) {
  if (variation.value) {
    variationView.value = Math.max(0, Math.min(variation.value.history.length, ply));
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  if (onlineMode.value) {
    if (!over.value) return;
    cursor.value = Math.max(0, Math.min(livePly.value, ply));
    reviewing.value = cursor.value < livePly.value;
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  cursor.value = ply;
  reviewing.value = cursor.value < localHistory.value.length;
  selected.value = null;
  pendingPromotion.value = null;
}

function jumpEnd() {
  if (variation.value) {
    variationView.value = variation.value.history.length;
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  if (onlineMode.value) {
    cursor.value = livePly.value;
    reviewing.value = false;
    selected.value = null;
    pendingPromotion.value = null;
    return;
  }
  cursor.value = localHistory.value.length;
  reviewing.value = false;
  selected.value = null;
  pendingPromotion.value = null;
}

// the card's own actions
function startReview() {
  reviewing.value = true;
  cursor.value = 0;
  // the card covers the board, and the point of a review is to see the board
  cardOpen.value = false;
  selected.value = null;
  pendingPromotion.value = null;
}

function stopReview() {
  jumpEnd();
  reviewing.value = false;
}

// opening the analysis board branches a line off the move on screen, so a
// player can try a different move from any position the game has reached
function openAnalysis() {
  if (variation.value) return;
  cancelBot();
  const moves = onlineMode.value
    ? online.moves.value.map((entry) => entry.move)
    : localHistory.value.map((record) => record.move);
  const line = buildLine(eirEngine, moves, shownPly.value);
  variation.value = line;
  variationBase.value = line.history.length;
  variationView.value = line.history.length;
  cardOpen.value = false;
  selected.value = null;
  pendingPromotion.value = null;
}

function closeAnalysis() {
  variation.value = null;
  variationBase.value = 0;
  variationView.value = 0;
  selected.value = null;
  pendingPromotion.value = null;
  // the game is exactly where it was left, so the move on screen is still the
  // one the player was looking at before the board was borrowed
  if (!onlineMode.value) queueBot();
}

// the variation's own moves, as text, for pasting into a chat. the numbering
// comes from the shared pgn writer, so a move number is a pair of plies here
// exactly as it is in an exported game.
function lineText() {
  return pgnMoves(history.value, { startPly: variationBase.value });
}

// the whole game as pgn, tags and all, for pasting into an analysis tool
function pgnPlain() {
  return eirPgn({
    history: onlineMode.value ? online.history.value : localHistory.value,
    result: gameResult.value,
    names: historyNames(),
  });
}

async function copyPgn() {
  const text = pgnPlain();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    pgnCopied.value = true;
    window.setTimeout(() => {
      pgnCopied.value = false;
    }, 1600);
  } catch {
    // no clipboard permission: put the game where a player can select it
    window.prompt("copy the pgn", text);
  }
}

function resign() {
  if (onlineMode.value) {
    if (!online.state.seat || online.over.value) return;
    online.resign();
    selected.value = null;
    return;
  }
  if (!canPlay.value) return;
  resigned.value = position.value.turn;
  selected.value = null;
}

function startGame() {
  cancelBot();
  online.leave();
  // a new game closes any variation: the line belonged to the game it branched
  // from, and carrying it over would be a board with no game behind it
  variation.value = null;
  variationBase.value = 0;
  variationView.value = 0;
  mode.value = draft.mode;
  human.value = draft.human;
  localPositions.value = [startPosition()];
  localHistory.value = [];
  cursor.value = 0;
  resigned.value = null;
  localAgreedDraw.value = false;
  localClaimedDraw.value = false;
  selected.value = null;
  pendingPromotion.value = null;
  reviewing.value = false;
  cardOpen.value = false;
  resultCopied.value = false;
  flipped.value = draft.mode === "practice" && draft.human === "b";
  showRules.value = false;
  showSetup.value = false;
  // a local game gets the clock the form was building; a practice game only
  // starts ticking once the human's first move is made
  localClock.value = startClock(draftSpec.value, clockStartedAt());
  clockNow.value = performance.now();
  startClockTicker();
  setRulebook(null);
  startNewGameRecord();
  queueBot();
}

// ---------------------------------------------------------------------------
// multiplayer

function rememberName() {
  const name = setPlayerName(playerName.value);
  playerName.value = name;
  return name;
}

function hostRoom() {
  cancelBot();
  learn.value = false;
  setRulebook(null);
  online.openLobby();
  const name = rememberName();
  const code = online.host(name, draftSpec.value);
  mode.value = "online";
  human.value = "w";
  flipped.value = false;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  reviewing.value = false;
  cardOpen.value = false;
  resultCopied.value = false;
  cursor.value = 0;
  showSetup.value = false;
  startNewGameRecord();
  syncRoomQuery(code);
}

function joinRoom(code) {
  const clean = String(code || "").trim().toLowerCase();
  if (!isRoomCode(clean)) {
    joinError.value = "that code does not look right";
    return false;
  }
  cancelBot();
  learn.value = false;
  setRulebook(null);
  const name = rememberName();
  online.join(clean, name);
  mode.value = "online";
  human.value = "b";
  flipped.value = true;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  reviewing.value = false;
  cardOpen.value = false;
  resultCopied.value = false;
  cursor.value = 0;
  joinError.value = "";
  joinCode.value = clean;
  showSetup.value = false;
  startNewGameRecord();
  syncRoomQuery(clean);
  return true;
}

// arriving on a spectator link: same room, but the browser never takes a seat
function watchRoom(code) {
  const clean = String(code || "").trim().toLowerCase();
  if (!isRoomCode(clean)) {
    joinError.value = "that code does not look right";
    return false;
  }
  cancelBot();
  learn.value = false;
  setRulebook(null);
  const name = rememberName();
  online.spectate(clean, name);
  mode.value = "online";
  human.value = "w";
  flipped.value = false;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  reviewing.value = false;
  cardOpen.value = false;
  resultCopied.value = false;
  cursor.value = 0;
  joinError.value = "";
  joinCode.value = clean;
  showSetup.value = false;
  startNewGameRecord();
  syncRoomQuery(clean, true);
  return true;
}

function leaveRoom() {
  online.leave();
  mode.value = "hotseat";
  localPositions.value = [startPosition()];
  localHistory.value = [];
  localClock.value = startClock("none", clockStartedAt());
  window.clearInterval(clockTicker);
  clockTicker = 0;
  cursor.value = 0;
  selected.value = null;
  pendingPromotion.value = null;
  resigned.value = null;
  localAgreedDraw.value = false;
  localClaimedDraw.value = false;
  reviewing.value = false;
  cardOpen.value = false;
  resultCopied.value = false;
  flipped.value = false;
  startNewGameRecord();
  if (route.query.room || route.query.watch) {
    const query = { ...route.query };
    delete query.room;
    delete query.watch;
    router.replace({ query });
  }
}

// the room code lives in the address bar, so a link is an invitation
function syncRoomQuery(code, watch = false) {
  const query = { ...route.query, room: code };
  if (watch) query.watch = "1";
  else delete query.watch;
  if (route.query.room === code && Boolean(route.query.watch) === watch) return;
  router.replace({ query });
}

function rematch() {
  online.offerRematch();
}

function acceptRematch() {
  online.acceptRematch();
}

function declineRematch() {
  online.declineRematch();
}

function offerDraw() {
  if (onlineMode.value) {
    online.offerDraw();
    return;
  }
  // a local game is one shared board, so an agreed draw needs no offer
  if (!canAgreeDraw.value) return;
  localAgreedDraw.value = true;
  selected.value = null;
}

function acceptDraw() {
  online.acceptDraw();
}

function declineDraw() {
  online.declineDraw();
}

// threefold repetition, claimed by a player in either mode
function claimDraw() {
  if (!canClaimDraw.value) return;
  if (onlineMode.value) {
    online.claimDraw();
  } else {
    localClaimedDraw.value = true;
  }
  selected.value = null;
  pendingPromotion.value = null;
}

function submitChat() {
  if (!online.sendChat(chatDraft.value)) return;
  chatDraft.value = "";
  nextTick(() => {
    if (chatEl.value) chatEl.value.scrollTop = chatEl.value.scrollHeight;
  });
}

async function copyLink(url, flag) {
  try {
    await navigator.clipboard.writeText(url);
    flag.value = true;
    window.setTimeout(() => {
      flag.value = false;
    }, 1600);
  } catch {
    // no clipboard permission: put the code in the box instead of failing
    joinCode.value = online.state.code;
  }
}

async function copyRoomLink() {
  await copyLink(`${window.location.origin}/eirchess?room=${online.state.code}`, copied);
}

// a plain-text summary of the finished game, for pasting into a chat
function resultText() {
  const card = resultCard.value;
  if (!card) return "";
  const names = playerNames.value;
  const white = (names && names.w) || "white";
  const black = (names && names.b) || "black";
  const lines = [
    `eirchess · ${white} (white) vs ${black} (black)`,
    `${card.neutralTitle} — ${card.reason} · ${card.score}`,
    card.meta,
  ];
  if (history.value.length) {
    const moves = history.value.map((record) => record.text);
    for (let index = 0; index < moves.length; index += 2) {
      lines.push(`${index / 2 + 1}. ${moves[index]} ${moves[index + 1] || ""}`.trim());
    }
  }
  if (onlineMode.value) lines.push(`${window.location.origin}/eirchess?room=${online.state.code}`);
  return lines.join("\n");
}

async function copyResult() {
  const text = resultText();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    resultCopied.value = true;
    window.setTimeout(() => {
      resultCopied.value = false;
    }, 1600);
  } catch {
    // no clipboard permission: put the summary where a player can select it
    joinCode.value = online.state.code;
  }
}

// the card opens by itself the moment a game ends, and closes when a new one
// starts. a review or a dismissal is remembered per game so it does not pop
// back up on every re-render.
watch(
  () => Boolean(resultCard.value),
  (finished) => {
    if (finished) {
      cardOpen.value = true;
      reviewing.value = false;
      cursor.value = onlineMode.value ? livePly.value : localHistory.value.length;
      saveFinishedGame();
      return;
    }
    cardOpen.value = false;
    reviewing.value = false;
    resultCopied.value = false;
  },
);

// ---------------------------------------------------------------------------
// the local game library

// who played, in the words the history list uses. an online game names both
// seats, a practice game names the rival, and a hotseat game is just two
// people on one board.
function historyNames() {
  const fallback = getPlayerName();
  if (onlineMode.value) {
    const names = { w: "white", b: "black" };
    for (const side of ["w", "b"]) {
      const seat = online.state.seats[side];
      names[side] = seat ? seat.name : sideName(side);
    }
    return names;
  }
  if (mode.value === "practice") {
    return human.value === "w"
      ? { w: fallback, b: "practice rival" }
      : { w: "practice rival", b: fallback };
  }
  return { w: "white", b: "black" };
}

// a finished game is written to the library once. the token is what stops a
// watcher, a spectator, or a re-render from saving the same game twice.
function saveFinishedGame() {
  const result = gameResult.value;
  if (!result || !gameToken.value) return;
  // a watcher never played this game, so it is not theirs to keep
  if (onlineMode.value && !online.state.seat) return;
  if (savedToken === gameToken.value) return;
  const moves = onlineMode.value
    ? online.moves.value.map((entry) => entry.move)
    : localHistory.value.map((record) => record.move);
  const saved = saveGame({
    id: gameToken.value,
    at: Date.now(),
    mode: onlineMode.value ? "online" : mode.value,
    tc: onlineMode.value ? online.state.tc : localClock.value.tc,
    names: historyNames(),
    human: mode.value === "practice" && !onlineMode.value ? human.value : null,
    code: onlineMode.value ? online.state.code : null,
    result,
    moves,
  });
  // a browser that refuses storage still gets the game on screen, so a failed
  // save is never allowed to break the result card
  if (!saved.ok) return;
  savedToken = gameToken.value;
  historyCount.value = saved.games.length;
}

// a new game is a new record: the token changes, so the last one cannot be
// saved again under the new game's id
function startNewGameRecord() {
  gameToken.value = newGameId();
  savedToken = "";
  historyCount.value = readGames().length;
}

function openHistory() {
  setRulebook(null);
  setLearn(null);
  showSetup.value = false;
  historyOpen.value = true;
}

// a rematch bumps the room's epoch, which is a brand new game: give it a fresh
// record so the previous game's save cannot swallow the new one
watch(
  () => online.state.epoch,
  () => {
    if (onlineMode.value) startNewGameRecord();
    premove.value = null;
  },
);

// the opponent's reply has landed, so it is our turn again: play the queued
// premove if it still fits, or drop it. waiting a tick lets the positions settle
// before the move is checked against them.
watch(
  () => [online.positions.value.length, online.myTurn.value],
  () => {
    if (!onlineMode.value) {
      premove.value = null;
      return;
    }
    if (!online.myTurn.value) {
      // a fresh reply arrived and it is not our turn: nothing to fire yet, but a
      // premove that the reply invalidated must not sit there looking legal. a
      // half-entered premove is left alone, since it has no target to check.
      if (premove.value?.to) {
        premove.value = prunePremove(
          online.positions.value[online.positions.value.length - 1],
          premove.value,
        );
      }
      return;
    }
    firePremove();
  },
);

// a spectator link opens the same room in watch-only mode
async function copyWatchLink() {
  await copyLink(`${window.location.origin}/eirchess?room=${online.state.code}&watch=1`, watched);
}

// a link with ?room=code joins on arrival
const invited = route.query.room ? String(route.query.room).toLowerCase() : "";
const watchOnly = ["1", "true", "yes"].includes(String(route.query.watch || "").toLowerCase());
if (isRoomCode(invited)) {
  joinCode.value = invited;
  if (watchOnly) watchRoom(invited);
  else joinRoom(invited);
}

function beginSetup() {
  cancelBot();
  draft.mode = mode.value === "online" ? "hotseat" : mode.value;
  draft.human = human.value;
  // the box opens on the clock the current room is playing, if it has one
  const current = parseTc(online.state.tc);
  if (onlineMode.value && current.minutes) {
    const preset = TIME_CONTROL_IDS.find(
      (id) => id !== "custom" && id !== "none" && TIME_CONTROLS[id].spec === current.id,
    );
    draft.preset = preset || "custom";
    draft.minutes = current.minutes;
    draft.increment = current.increment;
  }
  setRulebook(null);
  showSetup.value = true;
}

function closeSetup() {
  showSetup.value = false;
  queueBot();
}

function onKey(event) {
  if (learn.value) {
    if (event.key === "Escape") setLearn(null);
    return;
  }
  if (rulebook.value) {
    if (event.key === "Escape") setRulebook(null);
    return;
  }
  if (historyOpen.value) {
    if (event.key === "Escape") historyOpen.value = false;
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
    if (cardOpen.value && resultCard.value) {
      cardOpen.value = false;
      return;
    }
    if (sheetOpen.value) {
      sheetOpen.value = false;
      return;
    }
    closeSetup();
  }
}

// a drag on the board must never turn into a page scroll or a pull-to-refresh,
// which is what used to eat the first half of a touch move. css does the work
// (touch-action on .board) because cancelling touchstart also cancels the tap
// that picks a piece up.
window.addEventListener("keydown", onKey);
onUnmounted(() => {
  window.removeEventListener("keydown", onKey);
  sheetQuery?.removeEventListener?.("change", closeSheetWhenDocked);
  window.clearInterval(clockTicker);
  clockTicker = 0;
  cancelBot();
  online.closeLobby();
  online.leave();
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
.watchers { margin: -4px 0 8px; color: #777; font-size: 11px; }

.room-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  padding: 7px;
  border: 1px solid #777;
}
.room-code {
  flex: 1;
  min-width: 0;
  font-size: 17px;
  letter-spacing: 2px;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}
.room-bar button { flex: none; min-height: 28px; padding: 4px 8px; font-size: 11px; }
.actions .rematch, .actions .accept { border-color: #ddd; color: #fff; }

.chat { display: grid; gap: 6px; margin-top: 12px; padding-top: 8px; border-top: 1px solid #222; }
.chat-head { display: flex; align-items: center; justify-content: space-between; color: #888; font-size: 12px; }
.chat-head button { min-height: 0; padding: 0; border: 0; background: transparent; color: #888; font-size: 11px; text-decoration: underline; text-underline-offset: 3px; }
.chat-head button:hover { border: 0; color: #fff; }
.chat-log { max-height: 132px; margin: 0; padding: 0; overflow: auto; list-style: none; font-size: 12px; line-height: 1.45; }
.chat-log li { display: flex; gap: 6px; padding: 2px 0; color: #bbb; }
.chat-log li b { flex: none; max-width: 40%; overflow: hidden; color: #777; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.chat-log li span { min-width: 0; overflow-wrap: anywhere; }
.chat-log li.mine b { color: #9c9; }
.chat-empty { margin: 0; color: #666; font-size: 11px; }
.chat-send { display: flex; gap: 6px; }
.chat-send input {
  flex: 1;
  min-width: 0;
  min-height: 30px;
  padding: 5px 8px;
  border: 1px solid #333;
  border-radius: 0;
  background: #050505;
  color: #ddd;
  font: inherit;
  font-size: 12px;
}
.chat-send input:focus-visible { outline: 1px solid #fff; outline-offset: 1px; }
.chat-send button { flex: none; min-height: 30px; padding: 4px 10px; font-size: 12px; }

.actions, .steps, .promote, .choice { display: flex; flex-wrap: wrap; gap: 6px; }
.actions { margin-bottom: 13px; }

/* the analysis board announces itself: a borrowed board must never be mistaken
   for the game, so the strip is bordered and the note says the game is safe */
.analysis-bar {
  display: grid;
  gap: 4px;
  margin-bottom: 13px;
  padding: 8px 10px;
  border: 1px solid #fff;
  background: #0b0b0b;
}

.analysis-bar p { margin: 0; }

.analysis-title {
  font-size: 12px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #fff;
}

.analysis-note { color: #aaa; font-size: 12px; line-height: 1.4; }

.analysis-note.warn { color: #ffb4b4; }

.analysis-line {
  color: #ddd;
  font-size: 13px;
  line-height: 1.45;
  word-break: break-word;
}

.analysis-back { background: #fff; color: #000; border-color: #fff; }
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
/* one row per move number: white's move beside black's reply, so the list reads
   like a score sheet and a move number never stands for a single ply. the row
   being looked at brightens its number, but only the move actually on the board
   goes white, so a reply is never mistaken for the move being shown. */
.moves { min-height: 0; flex: 1; overflow: auto; margin: 0; padding: 0; list-style: none; }
.moves li { display: flex; align-items: baseline; gap: 8px; padding: 7px 2px; border-bottom: 1px solid #171717; color: #777; }
.moves li.current { border-bottom-color: #2a2a2a; }
.moves .num { width: 24px; flex: none; color: #555; font-size: 11px; font-variant-numeric: tabular-nums; }
.moves li.current .num { color: #999; }
.moves button { min-height: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; }
.moves button.reply { color: #666; }
.moves button.on, .moves button:hover:not(:disabled) { color: #fff; }
.moves button.on { font-weight: 700; }
.moves .result { color: #fff; }
.empty { margin: 10px 0; color: #777; font-size: 13px; }
.notation-note { margin: 12px 0 0; color: #666; font-size: 11px; line-height: 1.6; }

.board-area {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto auto;
  justify-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 0;
  padding: 16px 18px 14px;
  overflow: hidden;
}
/* the stage is the only thing allowed to grow: the notes under the board keep
   their own row, so a long note shrinks the board instead of hiding it */
.board-stage {
  display: grid;
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  place-items: center;
  container-type: size;
}
.board-frame {
  /* fallback for browsers without container units: guess the note height */
  width: min(100%, calc((100dvh - 96px) * 1.2), 1040px);
  width: min(100cqw, calc(100cqh * 1.2), 1040px);
  aspect-ratio: 1.2;
}

.player-strip {
  display: none;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  width: 100%;
  max-width: 1040px;
}
.board { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); width: 100%; height: 100%; border: 1px solid #555; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }

/* the result card is a centred dialog over a scrim: the board stays visible
   behind it, but the ending is the one thing on screen that reads first */
.result-shade {
  position: absolute;
  z-index: 12;
  inset: 0;
  display: grid;
  padding: 14px;
  place-items: center;
  background: #000000a8;
}
.result-card {
  position: relative;
  width: min(340px, 100%);
  max-height: 100%;
  padding: 15px 16px 14px;
  overflow: auto;
  border: 1px solid #777;
  background: #080808;
  box-shadow: 0 16px 60px #000c;
}
.result-card.win { border-color: #9c9; }
.result-card.loss { border-color: #c99; }
.result-card.draw { border-color: #99c; }
.result-close {
  position: absolute;
  top: 6px;
  right: 6px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #888;
  font-size: 18px;
  line-height: 1;
}
.result-close:hover { color: #fff; }
.result-kicker { margin: 0 22px 6px 0; color: #777; font-size: 10px; text-transform: uppercase; letter-spacing: .1em; }
.result-title { margin: 0; font-size: 27px; line-height: 1.05; letter-spacing: -1px; }
.result-card.win .result-title { color: #b8e0a8; }
.result-card.loss .result-title { color: #e8b0b0; }
.result-score { display: flex; align-items: center; gap: 8px; margin: 8px 0 0; color: #888; font-size: 12px; }
.result-score b { padding: 1px 7px; border: 1px solid #444; color: #fff; font-size: 14px; font-variant-numeric: tabular-nums; }
.result-reason { margin: 10px 0 0; color: #ddd; font-size: 13px; text-transform: lowercase; }
.result-detail { margin: 4px 0 0; color: #999; font-size: 12px; line-height: 1.45; }
.result-meta { margin: 6px 0 0; color: #666; font-size: 11px; }
.result-spectator { margin: 8px 0 0; color: #9ab; font-size: 11px; line-height: 1.45; }
.result-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 12px; }
.result-actions button { flex: 1 1 44%; min-height: 34px; padding: 5px 8px; font-size: 12px; }
.result-actions .rematch, .result-actions .accept { border-color: #ddd; color: #fff; }

.panel-result { margin-top: 10px; padding: 9px; border: 1px solid #555; }
.panel-result.win { border-color: #6a8f60; }
.panel-result.loss { border-color: #8f6060; }
.panel-result.draw { border-color: #606a8f; }
.panel-result-title { margin: 0; font-size: 16px; letter-spacing: -.5px; }
.panel-result-line { margin: 3px 0 0; color: #888; font-size: 11px; }
.panel-result-actions { display: flex; gap: 5px; margin-top: 7px; }
.panel-result-actions button { flex: 1; min-height: 30px; padding: 3px 6px; font-size: 11px; }
.tray .result-open { color: #cdd; }
.square { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; padding: 0; border: 0; background: #343434; color: #fff; }
.square.light { background: #c9c9c9; color: #111; }
.square:hover:not(:disabled) { box-shadow: inset 0 0 0 2px #8fbd83; }
.square.selected { box-shadow: inset 0 0 0 3px #a5cb83; }
.square.recent { background-image: linear-gradient(#c0b94c55, #c0b94c55); }
/* a queued premove is drawn hollow and dashed so it reads as planned, not played */
.square.premove { background-image: linear-gradient(#7aa8d455, #7aa8d455); }
.square.premoveFrom::before,
.square.premoveTo::before {
  position: absolute;
  inset: 8%;
  border: 3px dashed #2f5f92cc;
  border-radius: 6px;
  content: "";
  pointer-events: none;
}
.square.premoveTo::before { border-style: solid; }
.premove-cancel { border-color: #2f5f92 !important; }
/* the piece being dragged lifts off the board and follows the pointer */
.square { cursor: grab; }
.square.dragging { cursor: grabbing; z-index: 2; }
.square.dragging .piece { transform: scale(1.12) translateY(-2px); filter: drop-shadow(0 6px 6px #0006); }
.square.target::after { position: absolute; width: 22%; aspect-ratio: 1; border-radius: 50%; background: #1117; content: ""; }
.square.target.capture::after { width: 76%; background: transparent; border: 3px solid #1118; }
.square.check { background: #b94141; }
.square.frozen { box-shadow: inset 0 0 0 2px #7591a1; }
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
.board-notes { width: 100%; max-width: 1040px; min-width: 0; max-height: 22dvh; overflow: auto; text-align: center; }
.board-note { margin: 0; color: #777; font-size: 12px; line-height: 1.4; }
.board-note + .board-note { margin-top: 4px; }
/* the fifty-move warning is a quiet heads-up, not an alarm */
.fifty-note { color: #9a9; }
.image-note { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 10px; max-width: 100%; margin-inline: auto; text-align: center; }
.image-note button {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: #9ab;
  font-size: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.image-note button:hover { border: 0; color: #fff; }

/* action tray: sits under the board on every screen size, so the moves a game
   actually needs are one thumb-reach from the pieces */
.tray {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  width: 100%;
  max-width: 1040px;
}
.tray button {
  flex: 0 1 auto;
  min-width: 92px;
  min-height: 40px;
  padding: 6px 14px;
  font-size: 12px;
  white-space: nowrap;
  touch-action: manipulation;
}
.tray button span { color: #888; }
.tray button[aria-pressed="true"] span { color: #fff; }
.tray .give-up { color: #c99; }
.tray .accept { border-color: #ddd; color: #fff; }
/* a claim only exists while the repetition stands, so it reads as an offer */
.tray .claim { border-color: #9ab; color: #cde; }

/* the horizontal move strip is phone-only: on a wide screen the panel list
   already shows the history beside the board */
.move-strip { display: none; }

/* the phone bar only exists in the phone layout */
.phone-bar { display: none; }
/* the scrim only exists while the phone sheet is open */
.sheet-scrim { display: none; }
/* the one announcement of game state, for screen readers on every layout */
.sr-status {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.setup-shade { position: absolute; z-index: 20; inset: 0; display: grid; place-items: center; padding: 18px; background: #000b; }
.setup-pop { width: min(100%, 430px); padding: 16px; border: 1px solid #555; background: #080808; box-shadow: 0 18px 80px #000; }
.pop-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; font-size: 18px; }
.pop-bar button { min-height: 30px; }
.kicker { margin: 16px 0 8px; color: #888; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
.choice button { flex: 1; }
.hint { color: #888; font-size: 12px; }
.hint.bad { color: #e88; }
.start { width: 100%; margin-top: 20px; background: #eee; color: #111; }

.setup-pop { max-height: 92dvh; overflow: auto; }
.choice.wrap { flex-wrap: wrap; }
.choice.wrap button { flex: 1 1 44%; }
.name-field {
  width: 100%;
  min-height: 35px;
  padding: 7px 10px;
  border: 1px solid #333;
  border-radius: 0;
  background: #050505;
  color: #ddd;
  font: inherit;
}
.name-field:focus-visible { outline: 1px solid #fff; outline-offset: 1px; }
.code-field { flex: 1; text-transform: uppercase; letter-spacing: 3px; }
/* the two numbers behind a custom clock: minutes and increment, side by side */
.clock-custom { display: flex; gap: 8px; margin-top: 8px; }
.clock-custom label { display: grid; flex: 1; gap: 4px; color: #888; font-size: 11px; }
.clock-custom input {
  width: 100%;
  min-height: 32px;
  padding: 5px 8px;
  border: 1px solid #333;
  border-radius: 0;
  background: #050505;
  color: #ddd;
  font: inherit;
  font-variant-numeric: tabular-nums;
}
.clock-custom input:focus-visible { outline: 1px solid #fff; outline-offset: 1px; }
.join-row { display: flex; gap: 6px; }
.join-row button { flex: none; padding-inline: 14px; }
.host-start { margin-top: 0; }
.host-start:disabled { background: #333; color: #999; }
.challenge-list { display: grid; gap: 5px; max-height: 168px; overflow: auto; }
.challenge {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 7px 9px;
  text-align: left;
}
.challenge-host { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #fff; }
.challenge-meta { flex: none; color: #888; font-size: 11px; }
.challenge:hover .challenge-meta { color: #bbb; }

@media (max-width: 760px), (max-width: 1040px) and (max-height: 560px) and (orientation: landscape) {
  /* the phone layout is board-first: one status strip, the board, a thumb
     tray, and the panel scrolling underneath. the page itself never scrolls,
     so a drag on the board can never turn into a page scroll. */
  .eir-game {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr);
    height: 100dvh;
    overflow: hidden;
    overscroll-behavior: none;
  }
  .phone-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 4px 6px 4px 10px;
    border-bottom: 1px solid #222;
    background: #050505;
  }
  .phone-status {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: #ccc;
    font-size: 12px;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .phone-clocks { display: flex; flex: none; gap: 6px; font-size: 12px; font-variant-numeric: tabular-nums; }
  .phone-clocks b { display: inline-flex; gap: 2px; font-weight: 700; }
  .phone-clocks i { color: #777; font-style: normal; font-size: 9px; text-transform: uppercase; }
  .phone-clocks b.low { color: #e66; }
  .phone-clocks b.low i { color: #a55; }
  /* the material readout is the sideways stand-in for the plate strip: the
     board is height-capped there, so the lead goes in the bar instead */
  .phone-material { display: flex; flex: none; gap: 6px; font-size: 11px; font-variant-numeric: tabular-nums; }
  .phone-material b { display: inline-flex; gap: 2px; color: #cfc; font-weight: 700; }
  .phone-material i { color: #7a7; font-style: normal; font-size: 9px; text-transform: uppercase; }
  .phone-step, .phone-menu {
    flex: none;
    min-width: 40px;
    min-height: 32px;
    padding: 2px 8px;
    font-size: 13px;
    touch-action: manipulation;
  }
  /* in portrait the panel is docked under the board, so nothing needs opening */
  .phone-menu { display: none; border-color: #666; color: #fff; }

  .board-area {
    grid-row: 2;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto auto auto auto;
    grid-template-areas: "players" "stage" "strip" "tray" "notes";
    gap: 6px;
    padding: 6px 4px 6px;
    overflow: hidden;
  }
  /* the two players get one line each above the board, so the clock and the
     haul belong to somebody without the panel being open */
  .player-strip { display: grid; grid-area: players; }
  .board-stage { grid-area: stage; height: auto; min-height: 0; container-type: normal; }
  .board-frame {
    width: min(100%, calc((100dvh - 264px) * 1.2));
    min-width: min(100%, 280px);
  }
  .board-notes { grid-area: notes; margin-top: 0; max-height: 3.2em; }
  .board-note { font-size: 11px; }

  /* one scrolling row of moves: the board keeps its full size and the current
     move is the only thing allowed to widen the strip */
  .move-strip {
    display: flex;
    grid-area: strip;
    gap: 4px;
    margin: 0;
    padding: 0 0 1px;
    overflow-x: auto;
    overflow-y: hidden;
    list-style: none;
    scrollbar-width: thin;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
  }
  .move-strip li { flex: none; scroll-snap-align: center; }
  .move-strip button {
    min-height: 32px;
    padding: 3px 8px;
    border: 1px solid #2a2a2a;
    color: #999;
    font-size: 11px;
    white-space: nowrap;
    touch-action: manipulation;
  }
  .move-strip button.on { border-color: #ddd; color: #fff; }
  .move-strip .num { margin-right: 4px; color: #555; font-size: 10px; }

  .tray {
    grid-area: tray;
    gap: 4px;
    max-width: none;
  }
  .tray button {
    flex: 1 1 0;
    min-width: 0;
    min-height: 44px;
    padding: 4px 2px;
    overflow: hidden;
    font-size: 11px;
    text-overflow: ellipsis;
  }

  /* the panel scrolls under the board instead of pushing it around */
  .panel {
    grid-row: 3;
    overflow: auto;
    padding: 12px 14px calc(18px + env(safe-area-inset-bottom));
    border-top: 1px solid #222;
    border-right: 0;
    overscroll-behavior: contain;
  }
  .moves { max-height: 200px; }
  /* the panel is a flex column in a fixed-height row, so a scrollable child
     shrinks to nothing unless it is told not to */
  .rules { flex: none; max-height: none; }
  .promote { flex: none; }
  .plates, .room-bar, .watchers, .actions, .moves-head, .chat, .notation-note { flex: none; }
  .coordinate.rank { top: 2px; left: 2px; }
  .coordinate.file { right: 2px; bottom: 2px; }

  /* on a phone the card takes the whole board rather than a corner: a corner
     card would be a postage stamp over pieces nobody can then see */
  .result-shade { padding: 8px; }
  .result-card {
    width: 100%;
    max-height: 100%;
    padding: 14px;
    border-width: 0;
  }
  .result-title { font-size: 30px; }
  .result-actions button { flex: 1 1 44%; min-height: 42px; font-size: 12px; }
  .panel-result-actions button { min-height: 36px; }
}

/* a phone held sideways has more height pressure than width: there the panel
   folds into a sheet and the tray moves beside the board */
@media (max-width: 1040px) and (max-height: 560px) and (orientation: landscape) {
  .eir-game { grid-template-rows: auto minmax(0, 1fr); }
  .board-area {
    grid-row: 2;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr) auto auto;
    grid-template-areas: "stage tray" "strip strip" "notes notes";
    padding-bottom: calc(6px + env(safe-area-inset-bottom));
  }
  .board-stage { grid-area: stage; height: 100%; container-type: size; }
  /* sideways the board is capped by the height, so two plate rows would cost
     it real size. the bar above already names the players and the clock, so
     the haul moves there and the full plates stay in the panel sheet. */
  .player-strip { display: none; }
  .board-frame { width: min(100cqw, calc(100cqh * 1.2)); min-width: 0; }
  .tray {
    flex-direction: column;
    flex-wrap: nowrap;
    align-self: center;
    width: 76px;
    max-width: 76px;
    gap: 4px;
  }
  .tray button { flex: 0 0 auto; width: 100%; min-height: 34px; padding: 3px 4px; }
  /* the status line already sits in the phone bar up top, so the note row under
     the board is just costing the board height here */
  .board-notes { display: none; }
  .move-strip { min-height: 28px; }
  .move-strip button { min-height: 26px; padding: 2px 7px; font-size: 10px; }
  .phone-bar { min-height: 32px; }
  .phone-status { font-size: 11px; }
  .phone-menu { display: block; }

  /* the panel is a bottom sheet here: hidden until the menu button asks */
  .panel {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 30;
    max-height: 82dvh;
    overflow: auto;
    padding: 14px 14px calc(18px + env(safe-area-inset-bottom));
    border-top: 1px solid #555;
    background: #080808;
    box-shadow: 0 -18px 60px #000c;
    visibility: hidden;
    transform: translateY(102%);
    transition: transform .18s ease, visibility .18s;
  }
  .panel.open { visibility: visible; transform: none; }
  .sheet-scrim {
    position: fixed;
    z-index: 25;
    inset: 0;
    display: none;
    min-height: 0;
    padding: 0;
    border: 0;
    background: #000a;
  }
  .sheet-scrim.show { display: block; }
  .setup-shade { position: fixed; z-index: 40; }
}

@media (max-width: 370px) {
  h1 { font-size: 29px; }
  .actions { gap: 4px; }
  .actions button { font-size: 11px; }
  .tray button { font-size: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
</style>
