// One live Eirchess room. The host is the referee: it owns the seat table and
// answers every "ask" with a full snapshot, so a player who missed a message
// catches up instead of guessing. Everything else is peer-to-peer broadcast.
//
// The host is whoever opened the room. A joiner claims no seat up front: it
// says hello, the referee hands out a free seat, and the snapshot that follows
// is how the joiner learns which colour it holds. A third browser that finds
// both seats taken simply watches.

import { computed, reactive, ref } from "vue";
import { randomId, sharedLink } from "@/shared/mqtt.js";
import {
  CHALLENGE_STALE_MS,
  addIncrement,
  afterMoveTimes,
  encodeMessage,
  freshTimes,
  incrementMs,
  liveChallenges,
  logResult,
  LOBBY_PATTERN,
  lobbyTopic,
  MAX_CHAT,
  newRoomCode,
  parseChallenge,
  parseMessage,
  parseTc,
  replayLog,
  roomTopic,
  syncPayload,
} from "./room.js";
import { applyMove, notation, opposite } from "./logic.js";
import { claimableRepetition, automaticDraw } from "./draw.js";

const HEARTBEAT_MS = 4000;
const PEER_TTL_MS = 12000;
const TICK_MS = 200;
const CHALLENGE_REFRESH_MS = 15000;
const CHAT_HISTORY = 80;
const EMPTY_POSITIONS = () => replayLog({ moves: [] }).positions;

export function useEirchessOnline() {
  const link = sharedLink();
  const id = randomId(16);

  const state = reactive({
    active: false,
    code: "",
    seat: null,
    hostId: "",
    tc: "none",
    linkUp: false,
    seats: { w: null, b: null },
    peers: {},
    times: { w: 0, b: 0 },
    running: false,
    resigned: null,
    flagged: null,
    rematchOffer: null,
    drawOffer: null,
    agreedDraw: false,
    claimedDraw: null,
    autoDraw: null,
    watching: false,
    spectating: false,
    watchers: 0,
    epoch: 1,
  });

  const moves = ref([]);
  const positions = ref(EMPTY_POSITIONS());
  const history = ref([]);
  const chat = ref([]);

  const challenges = ref([]);
  const lobbyOpen = ref(false);
  const lobbyUp = ref(false);

  let unsubRoom = null;
  let unsubLobby = null;
  let unsubRoomStatus = null;
  let unsubLobbyStatus = null;
  let heartbeat = 0;
  let ticker = 0;
  let refresh = 0;
  let pruner = 0;
  let announceTimer = 0;
  let myName = "a guy";
  let lastTick = 0;
  let lobbyEntries = new Map();

  const isHost = computed(() => Boolean(state.hostId) && state.hostId === id);
  const opponentSeat = computed(() => (state.seat ? opposite(state.seat) : null));
  const opponent = computed(() => (opponentSeat.value ? state.seats[opponentSeat.value] : null));
  const opponentHere = computed(() => {
    const other = opponent.value;
    if (!other) return false;
    const peer = state.peers[other.id];
    return Boolean(peer) && Date.now() - peer.at < PEER_TTL_MS;
  });
  const turn = computed(() => positions.value.at(-1)?.turn || "w");
  const result = computed(() => {
    // one position is enough: a draw or a resignation can end a game before a
    // single move is played. mate and immobilization need a position anyway.
    if (!state.active || !positions.value.length) return null;
    return logResult(
      {
        resigned: state.resigned,
        flagged: state.flagged,
        agreedDraw: state.agreedDraw,
        claimedDraw: state.claimedDraw,
        autoDraw: state.autoDraw,
      },
      positions.value,
    );
  });
  const over = computed(() => Boolean(result.value));
  const clocked = computed(() => parseTc(state.tc).minutes > 0);
  const increment = computed(() => incrementMs(state.tc));
  const started = computed(() => Boolean(state.seats.w) && Boolean(state.seats.b));
  const myTurn = computed(
    () => state.active && !over.value && Boolean(state.seat) && state.seat === turn.value,
  );
  // a watcher never holds a seat, so it can never move
  const canWatch = computed(() => state.active && !state.seat && Boolean(state.seats.w || state.seats.b));
  // a threefold repetition that is standing on the board right now, so the
  // panel can offer the claim; zero when there is nothing to claim
  const claimable = computed(() =>
    state.active && !over.value ? claimableRepetition(positions.value) : 0,
  );

  // -------------------------------------------------------------------------
  // building the position list

  function resetLog(log) {
    if (log.epoch) state.epoch = log.epoch;
    moves.value = (log.moves || []).map((entry) => ({ ...entry }));
    const replayed = replayLog({ moves: moves.value });
    positions.value = replayed.positions;
    history.value = replayed.history;
    state.resigned = log.resigned || null;
    state.flagged = log.flagged || null;
    state.agreedDraw = Boolean(log.agreedDraw);
    state.claimedDraw = log.claimedDraw || null;
    state.autoDraw = log.autoDraw || null;
    state.tc = parseTc(log.tc).id;
    state.times = log.times
      ? { ...log.times }
      : freshTimes(state.tc);
    state.running = clocked.value && moves.value.length > 0 && !over.value;
  }

  function append(entry) {
    const before = positions.value.at(-1);
    if (!before) return null;
    const coupon = entry.coupon || null;
    const after = applyMove(before, entry.move, { couponPromotion: coupon });
    const text = notation(before, entry.move, after, { couponPromotion: coupon });
    const full = { move: entry.move, coupon, text };
    moves.value = [...moves.value, full];
    positions.value = [...positions.value, after];
    history.value = [...history.value, full];
    return after;
  }

  // a move can end the game without anybody asking: fivefold repetition, the
  // fifty-move rule, or a position with nothing left to mate with. the referee
  // records it in the snapshot so both sides agree on why.
  function settleDraws() {
    if (over.value) return;
    const automatic = automaticDraw(positions.value);
    if (!automatic) return;
    state.autoDraw = state.seat || turn.value;
    state.running = false;
    if (isHost.value) broadcastSync();
  }

  // -------------------------------------------------------------------------
  // talking

  function say(message) {
    return link.publish(
      roomTopic(state.code),
      encodeMessage({ ...message, from: id, at: Date.now(), epoch: state.epoch }),
    );
  }

  function hello() {
    say({ kind: "hi", seat: state.seat || null, name: myName, watch: state.spectating });
  }

  function broadcastSync() {
    if (!isHost.value) return;
    const log = {
      epoch: state.epoch,
      moves: moves.value,
      times: state.times,
      resigned: state.resigned,
      flagged: state.flagged,
      agreedDraw: state.agreedDraw,
      claimedDraw: state.claimedDraw,
      autoDraw: state.autoDraw,
      tc: state.tc,
    };
    say({ kind: "sync", ...syncPayload(log, state.seats) });
  }

  function adoptSeats(seats) {
    if (!seats) return;
    const next = { w: seats.w || null, b: seats.b || null };
    state.seats = next;
    if (next.w?.id === id) state.seat = "w";
    else if (next.b?.id === id) state.seat = "b";
    else state.seat = null;
    state.watching = !state.seat && Boolean(next.w || next.b);
  }

  function adoptSync(message) {
    const epoch = message.epoch || 1;
    // a new epoch is a rematch, so the log is allowed to start over
    if (epoch > state.epoch) state.epoch = epoch;
    else if (epoch < state.epoch) return false;
    // within one epoch, never rewind a game that is already further along
    else if (message.moves.length < moves.value.length) return false;
    if (!state.hostId || message.from === state.hostId) state.hostId = message.from;
    adoptSeats(message.seats);
    resetLog(message);
    state.rematchOffer = null;
    state.drawOffer = null;
    return true;
  }

  // everyone in the room who is not in a seat is watching
  function countWatchers() {
    const now = Date.now();
    const seated = new Set(
      [state.seats.w?.id, state.seats.b?.id].filter(Boolean),
    );
    let count = 0;
    for (const [peerId, peer] of Object.entries(state.peers)) {
      if (seated.has(peerId)) continue;
      if (now - peer.at > PEER_TTL_MS) continue;
      count += 1;
    }
    state.watchers = count;
  }

  // the referee hands out seats: the claimed one if it is free, else the first
  // empty one. a browser that arrives when both are taken just watches.
  function seatPeer(peerId, name, claimed) {
    const free = (seat) => !state.seats[seat];
    let seat = null;
    if (claimed && free(claimed)) seat = claimed;
    else if (free("b")) seat = "b";
    else if (free("w")) seat = "w";
    if (!seat) return false;
    state.seats[seat] = { id: peerId, name };
    return true;
  }

  // the link hands every subscriber the topic first, so the payload is second
  function onRoomMessage(_topic, text) {
    const message = parseMessage(text);
    if (!message) return;
    if (message.from === id) return;

    state.peers[message.from] = {
      at: message.at || Date.now(),
      name: message.kind === "hi" ? message.name : state.peers[message.from]?.name || "",
      seat: message.kind === "hi" ? message.seat : state.peers[message.from]?.seat || null,
    };

    if (message.kind === "hi") {
      // a browser that asked to watch, or that arrived to a full room, is a
      // spectator. it is never given a seat.
      const wantsWatch = message.watch || state.watching;
      if (isHost.value) {
        let touched = false;
        // the host always holds a seat of its own
        if (!state.seats[state.seat || "w"]) {
          state.seats[state.seat || "w"] = { id, name: myName };
          touched = true;
        }
        const room = !state.seats.w || !state.seats.b;
        if (room && !wantsWatch) {
          if (seatPeer(message.from, message.name, message.seat)) touched = true;
        }
        if (touched) {
          adoptSeats(state.seats);
          if (started.value) clearAnnouncement(state.code);
          broadcastSync();
        }
      }
      countWatchers();
      if (!state.hostId && message.seat === "w") state.hostId = message.from;
      return;
    }

    if (message.kind === "ask") {
      broadcastSync();
      return;
    }

    if (message.kind === "sync") {
      adoptSync(message);
      return;
    }

    if (message.kind === "move") {
      if (message.epoch !== state.epoch) return;
      if (message.ply > moves.value.length) {
        say({ kind: "ask" });
        return;
      }
      const applied = append({ move: message.move, coupon: message.coupon });
      if (!applied) return;
      if (message.times && clocked.value) {
        // the mover's report already includes their increment. the side now
        // to move is credited back the time the message spent in transit, so
        // a slow connection is not charged to their clock.
        state.times = afterMoveTimes(
          message.times,
          applied.turn,
          Date.now() - (message.at || Date.now()),
        );
      }
      settleDraws();
      state.running = clocked.value && !over.value;
      return;
    }

    if (message.kind === "resign") {
      if (state.resigned) return;
      state.resigned = message.seat;
      state.running = false;
      return;
    }

    if (message.kind === "flag") {
      if (state.flagged) return;
      state.flagged = message.seat;
      state.times = { ...state.times, [message.seat]: 0 };
      state.running = false;
      return;
    }

    if (message.kind === "rematch") {
      state.rematchOffer = message.seat;
      return;
    }

    if (message.kind === "rematch-accept") {
      // the referee restarts the game, so the reset reaches everyone at once
      if (isHost.value) startRematch();
      return;
    }

    if (message.kind === "rematch-decline") {
      state.rematchOffer = null;
      return;
    }

    if (message.kind === "draw") {
      state.drawOffer = message.seat;
      return;
    }

    if (message.kind === "draw-accept") {
      // a draw is agreed the moment both sides have said yes, and either side
      // recording it is enough because the snapshot settles the rest
      state.agreedDraw = true;
      state.drawOffer = null;
      state.running = false;
      if (isHost.value) broadcastSync();
      return;
    }

    if (message.kind === "draw-decline") {
      state.drawOffer = null;
      return;
    }

    if (message.kind === "claim-draw") {
      // a repetition claim is only honoured when the board backs it up, so a
      // stale or dishonest claim is simply ignored
      if (over.value || !claimableRepetition(positions.value)) return;
      state.claimedDraw = message.seat;
      state.drawOffer = null;
      state.running = false;
      if (isHost.value) broadcastSync();
      return;
    }

    if (message.kind === "chat") {
      chat.value = [
        ...chat.value,
        {
          from: message.from,
          seat: message.seat,
          name: message.name,
          text: message.text,
          at: message.at || Date.now(),
          mine: false,
        },
      ].slice(-CHAT_HISTORY);
      return;
    }
  }

  // -------------------------------------------------------------------------
  // the clock

  function tick() {
    const now = performance.now();
    const delta = lastTick ? now - lastTick : 0;
    lastTick = now;
    if (!state.active || !state.running || !clocked.value || over.value) return;
    const side = turn.value;
    const next = Math.max(0, state.times[side] - delta);
    state.times = { ...state.times, [side]: next };
    if (next > 0) return;
    state.running = false;
    state.flagged = side;
    say({ kind: "flag", seat: side });
  }

  // -------------------------------------------------------------------------
  // lifecycle

  function clearTimers() {
    window.clearInterval(heartbeat);
    window.clearInterval(ticker);
    window.clearInterval(pruner);
    stopAnnouncing();
    heartbeat = 0;
    ticker = 0;
    pruner = 0;
  }

  function teardown() {
    clearTimers();
    unsubRoom?.();
    unsubRoomStatus?.();
    unsubRoom = null;
    unsubRoomStatus = null;
  }

  function attach(code, seat, tc, name, options = {}) {
    teardown();
    myName = name || "a guy";
    state.active = true;
    state.code = code;
    state.seat = seat;
    state.tc = parseTc(tc).id;
    state.hostId = seat === "w" ? id : "";
    state.peers = {};
    state.rematchOffer = null;
    state.drawOffer = null;
    state.agreedDraw = false;
    state.claimedDraw = null;
    state.autoDraw = null;
    state.watching = false;
    // this has to be set before the status handler fires, or the first hello
    // would claim a seat the spectator never wanted
    state.spectating = Boolean(options.spectate);
    state.watchers = 0;
    state.seats = { w: null, b: null };
    state.epoch = 1;
    chat.value = [];
    if (seat) state.seats[seat] = { id, name: myName };
    resetLog({ moves: [], times: null, resigned: null, flagged: null, tc: state.tc });

    unsubRoom = link.subscribe(roomTopic(code), onRoomMessage);
    unsubRoomStatus = link.onStatus((up) => {
      state.linkUp = up;
      if (!up) return;
      hello();
      if (isHost.value) broadcastSync();
      else say({ kind: "ask" });
    });

    lastTick = performance.now();
    heartbeat = window.setInterval(() => {
      hello();
      if (isHost.value) broadcastSync();
    }, HEARTBEAT_MS);
    ticker = window.setInterval(tick, TICK_MS);
    pruner = window.setInterval(() => {
      const now = Date.now();
      for (const [peerId, peer] of Object.entries(state.peers)) {
        if (now - peer.at > PEER_TTL_MS) delete state.peers[peerId];
      }
      countWatchers();
    }, PEER_TTL_MS);
  }

  function host(name, tc) {
    const code = newRoomCode();
    attach(code, "w", tc, name);
    startAnnouncing();
    return code;
  }

  function join(code, name) {
    attach(code, null, "none", name);
    return code;
  }

  // a spectator link: same room, but the browser says up front that it is only
  // here to watch, so it is never handed a free seat
  function spectate(code, name) {
    attach(code, null, "none", name, { spectate: true });
    return code;
  }

  function leave() {
    if (state.active && isHost.value) clearAnnouncement(state.code);
    teardown();
    state.active = false;
    state.code = "";
    state.seat = null;
    state.hostId = "";
    state.linkUp = false;
    state.seats = { w: null, b: null };
    state.peers = {};
    state.running = false;
    state.resigned = null;
    state.flagged = null;
    state.rematchOffer = null;
    state.drawOffer = null;
    state.agreedDraw = false;
    state.claimedDraw = null;
    state.autoDraw = null;
    state.watching = false;
    state.spectating = false;
    state.watchers = 0;
    state.epoch = 1;
    moves.value = [];
    history.value = [];
    positions.value = EMPTY_POSITIONS();
    chat.value = [];
  }

  // -------------------------------------------------------------------------
  // playing

  function play(move, coupon = null) {
    if (!state.active || state.seat !== turn.value || over.value) return null;
    const after = append({ move, coupon });
    if (!after) return null;

    // the mover stops their own clock, is given their increment, and reports
    // the exact remainder. the clock stops before the increment lands, so a
    // flag fall on the move itself still counts as a flag fall.
    //
    // the increment is earned by every move, including the first: a clocked
    // room only starts charging once somebody has moved, and the mover has
    // still made a move by the rules the control describes.
    if (clocked.value) {
      if (state.running) {
        tick();
        if (state.flagged) {
          settleDraws();
          state.running = false;
          return after;
        }
      }
      state.times = addIncrement(state.times, state.seat, increment.value);
    }
    say({
      kind: "move",
      ply: moves.value.length - 1,
      move,
      coupon: coupon || null,
      times: clocked.value ? { ...state.times } : null,
    });
    settleDraws();
    state.running = clocked.value && !over.value;
    lastTick = performance.now();
    return after;
  }

  function resign() {
    if (!state.active || !state.seat || over.value) return;
    state.resigned = state.seat;
    state.running = false;
    say({ kind: "resign", seat: state.seat });
  }

  function offerRematch() {
    if (!state.active || !state.seat || !over.value) return;
    if (state.rematchOffer === state.seat) return;
    state.rematchOffer = state.seat;
    say({ kind: "rematch", seat: state.seat });
  }

  function acceptRematch() {
    if (!state.active || !state.seat || !over.value) return;
    if (!state.rematchOffer || state.rematchOffer === state.seat) return;
    state.rematchOffer = null;
    say({ kind: "rematch-accept", seat: state.seat });
    // the referee is the one that actually resets, so wait for its snapshot
    if (isHost.value) startRematch();
  }

  function declineRematch() {
    if (!state.active || !state.seat) return;
    if (!state.rematchOffer || state.rematchOffer === state.seat) return;
    state.rematchOffer = null;
    say({ kind: "rematch-decline", seat: state.seat });
  }

  function offerDraw() {
    if (!state.active || !state.seat || over.value) return;
    if (state.drawOffer === state.seat) return;
    state.drawOffer = state.seat;
    say({ kind: "draw", seat: state.seat });
  }

  function acceptDraw() {
    if (!state.active || !state.seat || over.value) return;
    if (!state.drawOffer || state.drawOffer === state.seat) return;
    state.drawOffer = null;
    state.agreedDraw = true;
    state.running = false;
    say({ kind: "draw-accept", seat: state.seat });
    if (isHost.value) broadcastSync();
  }

  function declineDraw() {
    if (!state.active || !state.seat) return;
    if (!state.drawOffer || state.drawOffer === state.seat) return;
    state.drawOffer = null;
    say({ kind: "draw-decline", seat: state.seat });
  }

  // threefold repetition is the one draw a player asks for. the referee only
  // records it when the board really has repeated three times.
  function claimDraw() {
    if (!state.active || !state.seat || over.value) return;
    if (!claimableRepetition(positions.value)) return;
    state.claimedDraw = state.seat;
    state.drawOffer = null;
    state.running = false;
    say({ kind: "claim-draw", seat: state.seat });
    if (isHost.value) broadcastSync();
  }

  // chat is open to watchers too, which is the point of having it in the room
  function sendChat(text) {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_CHAT);
    if (!state.active || !clean) return false;
    chat.value = [
      ...chat.value,
      {
        from: id,
        seat: state.seat,
        name: myName,
        text: clean,
        at: Date.now(),
        mine: true,
      },
    ].slice(-CHAT_HISTORY);
    say({ kind: "chat", text: clean, seat: state.seat, name: myName });
    return true;
  }

  // colours swap, the board resets, and the seat table tells both players
  // which colour they now hold
  function startRematch() {
    if (!state.seats.w || !state.seats.b) return;
    const seats = { w: state.seats.b, b: state.seats.w };
    state.seats = seats;
    state.resigned = null;
    state.flagged = null;
    state.rematchOffer = null;
    state.drawOffer = null;
    state.agreedDraw = false;
    state.claimedDraw = null;
    state.autoDraw = null;
    state.epoch += 1;
    resetLog({ moves: [], times: null, resigned: null, flagged: null, tc: state.tc });
    if (seats.w.id === id) state.seat = "w";
    else if (seats.b.id === id) state.seat = "b";
    state.hostId = id;
    lastTick = performance.now();
    broadcastSync();
  }

  // -------------------------------------------------------------------------
  // the open-challenge list

  function announce(code, tc) {
    link.publish(
      lobbyTopic(code),
      encodeMessage({
        kind: "challenge",
        from: id,
        at: Date.now(),
        host: myName,
        seat: "w",
        tc,
        id,
      }),
      { retain: true },
    );
  }

  function clearAnnouncement(code) {
    link.publish(lobbyTopic(code), "", { retain: true });
  }

  function refreshAnnouncement() {
    if (!state.active || !isHost.value) return;
    if (started.value) clearAnnouncement(state.code);
    else announce(state.code, state.tc);
  }

  // a waiting room keeps itself listed; a started one takes itself down
  function startAnnouncing() {
    window.clearInterval(announceTimer);
    refreshAnnouncement();
    announceTimer = window.setInterval(refreshAnnouncement, CHALLENGE_REFRESH_MS);
  }

  function stopAnnouncing() {
    window.clearInterval(announceTimer);
    announceTimer = 0;
  }

  function openLobby() {
    if (lobbyOpen.value) return;
    lobbyOpen.value = true;
    lobbyEntries = new Map();
    unsubLobby = link.subscribe(LOBBY_PATTERN, (topic, text) => {
      const parsed = parseChallenge(topic, text);
      if (!parsed) return;
      if (parsed.kind === "challenge-gone") lobbyEntries.delete(parsed.code);
      else lobbyEntries.set(parsed.code, parsed);
      challenges.value = liveChallenges([...lobbyEntries.values()]);
    });
    unsubLobbyStatus ??= link.onStatus((up) => {
      lobbyUp.value = up;
    });
    lobbyUp.value = link.isUp();
    refresh = window.setInterval(() => {
      challenges.value = liveChallenges([...lobbyEntries.values()]);
    }, CHALLENGE_REFRESH_MS);
  }

  function closeLobby() {
    lobbyOpen.value = false;
    unsubLobby?.();
    unsubLobby = null;
    window.clearInterval(refresh);
    refresh = 0;
  }

  return {
    id,
    state,
    moves,
    positions,
    history,
    chat,
    challenges,
    lobbyOpen,
    lobbyUp,
    isHost,
    opponent,
    opponentHere,
    turn,
    result,
    over,
    myTurn,
    canWatch,
    claimable,
    clocked,
    increment,
    started,
    host,
    join,
    spectate,
    leave,
    play,
    resign,
    offerRematch,
    acceptRematch,
    declineRematch,
    offerDraw,
    acceptDraw,
    declineDraw,
    claimDraw,
    sendChat,
    openLobby,
    closeLobby,
    challengeStaleMs: CHALLENGE_STALE_MS,
  };
}
