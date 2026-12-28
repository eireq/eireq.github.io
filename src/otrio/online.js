// One live Otrio room over the shared MQTT link. Unlike Eirchess there is no
// referee: both browsers hold the same board and each publishes the whole game
// after every change, so a message that goes missing is repaired by the next
// one, and a retained snapshot means a joiner sees the board before it asks.
//
// A message carries an epoch (a new game bumps it) and a version (a counter that
// rises with every publish), and a browser only takes a snapshot newer than its
// own. Counting messages rather than moves means undo travels too. A browser
// that has just taken a snapshot holds it, so two boards at the same version
// stop swapping with each other.

import { reactive } from "vue";
import { randomId, sharedLink } from "@/shared/mqtt.js";
import { packState, isNewer, parseNote, readRoom, roomTopic, writeRoom } from "./room.js";

const HEARTBEAT_MS = 5000;
const PEER_TTL_MS = 15000;
const PRUNE_MS = 3000;

export function useOtrioOnline() {
  const link = sharedLink();
  const id = randomId(16);

  const state = reactive({
    code: "",
    seat: null,
    active: false,
    linkUp: false,
    epoch: 1,
    version: 0,
    held: false,
    peers: {},
    players: 2,
  });

  let unsub = null;
  let unsubStatus = null;
  let heartbeat = 0;
  let pruner = 0;
  let onRemote = null;
  let latest = null;

  function peerFor(seat) {
    const now = Date.now();
    for (const peer of Object.values(state.peers)) {
      if (peer.seat !== seat) continue;
      if (now - peer.at < PEER_TTL_MS) return peer;
    }
    return null;
  }

  function countWatchers() {
    const now = Date.now();
    return Object.values(state.peers).filter(
      (peer) => peer.seat == null && now - peer.at < PEER_TTL_MS,
    ).length;
  }

  function hello() {
    if (!state.active || !state.linkUp) return;
    link.publish(roomTopic(state.code), JSON.stringify({
      kind: "hi",
      id,
      seat: state.seat,
      at: Date.now(),
      epoch: state.epoch,
      version: state.version,
      state: null,
    }));
  }

  function send(game) {
    link.publish(
      roomTopic(state.code),
      JSON.stringify({
        kind: "go",
        id,
        seat: state.seat,
        at: Date.now(),
        epoch: state.epoch,
        version: state.version,
        state: packState(game),
      }),
      { retain: true },
    );
    writeRoom(state.code, game, state.version, state.epoch);
  }

  // a move or an undo: this browser is now the authority on the board
  function announce(game) {
    if (!state.active || !game) return;
    latest = game;
    state.version += 1;
    state.held = true;
    send(game);
  }

  function take(note) {
    const game = note.state?.game;
    if (!game) return false;
    state.epoch = note.epoch || state.epoch;
    state.version = note.version;
    state.held = true;
    state.players = game.players;
    latest = game;
    writeRoom(state.code, game, note.version, state.epoch);
    if (onRemote) onRemote(game);
    return true;
  }

  function receive(text) {
    let note = null;
    try {
      note = parseNote(JSON.parse(text));
    } catch {
      return;
    }
    if (!note || note.id === id) return;
    state.peers[note.id] = { seat: note.seat, at: note.at };
    if (note.kind === "hi") {
      // a fresh browser wants the board: answer only when ours is ahead, so a
      // heartbeat does not turn into a snapshot storm. a joiner with nothing yet
      // builds the empty board from the setup in the link by itself.
      const behind =
        note.epoch < state.epoch ||
        (note.epoch === state.epoch && note.version < state.version);
      if (latest && behind) send(latest);
      return;
    }
    if (isNewer(note, state.epoch, state.version)) {
      take(note);
      return;
    }
    // same version and nothing settled here yet: this is the retained snapshot
    // of a room someone else opened, so take it rather than sitting on an empty
    // board of our own making
    if (note.epoch === state.epoch && note.version === state.version && !state.held) take(note);
  }

  function attach(code, seat, remote) {
    detach();
    state.code = code;
    state.seat = seat;
    state.active = true;
    state.version = 0;
    state.held = false;
    state.peers = {};
    onRemote = remote;
    const saved = readRoom(code);
    if (saved) {
      state.version = saved.version;
      state.epoch = Math.max(1, saved.epoch || 1);
      state.players = saved.players;
      state.held = true;
      latest = saved.game;
      if (onRemote) onRemote(saved.game);
    }
    unsub = link.subscribe(roomTopic(code), (topic, text) => receive(text));
    unsubStatus = link.onStatus((up) => {
      state.linkUp = up;
      if (up) hello();
    });
    heartbeat = window.setInterval(hello, HEARTBEAT_MS);
    pruner = window.setInterval(() => {
      const now = Date.now();
      for (const [key, peer] of Object.entries(state.peers)) {
        if (now - peer.at > PEER_TTL_MS) delete state.peers[key];
      }
    }, PRUNE_MS);
  }

  function detach() {
    if (unsub) unsub();
    if (unsubStatus) unsubStatus();
    unsub = null;
    unsubStatus = null;
    window.clearInterval(heartbeat);
    window.clearInterval(pruner);
    heartbeat = 0;
    pruner = 0;
    state.active = false;
    state.linkUp = false;
    state.peers = {};
    state.held = false;
    onRemote = null;
    latest = null;
  }

  // a new game on the same link: bump the epoch so the other browser replaces
  // its board instead of comparing versions with an older game
  function restart() {
    state.epoch += 1;
    state.version = 0;
    state.held = false;
  }

  return {
    state,
    peerFor,
    countWatchers,
    attach,
    detach,
    announce,
    restart,
  };
}
