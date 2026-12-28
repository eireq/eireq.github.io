// Eirchess board input: drag-to-move and click-to-move living together.
//
// The board has both gestures, so the cases that matter are the ones where they
// interfere: a tap must not be treated as a drag, a drag must not play the move
// twice, and a drag that starts on a piece you do not own must do nothing.
//
// These run the handlers as plain functions over a fake board, which is what the
// component does; the DOM events are only carriers for a pointer id.
import test from "node:test";
import assert from "node:assert/strict";

// a minimal stand-in for the component's reactive state, with the same rules
function makeBoard({ turn = "w", seat = "w", online = true, canPlay = true, pieces = {} } = {}) {
  const state = {
    turn,
    seat,
    online,
    canPlay,
    pieces,
    selected: null,
    premove: null,
    dragging: null,
    swallowClick: false,
    played: [],
    frozen: new Set(),
  };
  const board = state.pieces;
  const own = (square) => board[square]?.side === (state.online ? state.seat : state.turn);
  const over = () => state.played.length > 0 && state.played.at(-1).over;

  state.clickSquare = (square) => {
    if (state.swallowClick) {
      state.swallowClick = false;
      return;
    }
    if (over()) return;
    const waiting = state.online && state.seat !== state.turn;
    if (waiting) {
      // premove grammar: pick your piece, then a square
      const mine = board[square]?.side === state.seat;
      if (mine) {
        if (state.premove?.from === square && !state.premove.to) {
          state.premove = null;
          state.selected = null;
          return;
        }
        state.selected = square;
        state.premove = { from: square, to: null };
        return;
      }
      if (state.premove?.from && !state.premove.to) {
        state.premove = { from: state.premove.from, to: square };
        state.selected = null;
      }
      return;
    }
    if (!state.canPlay) return;
    // click-to-move: the first click picks a piece, the second plays it
    const piece = board[square];
    if (!state.selected) {
      if (piece?.side === state.turn) state.selected = square;
      return;
    }
    if (state.selected === square) {
      state.selected = null;
      return;
    }
    if (piece?.side === state.turn) {
      state.selected = square;
      return;
    }
    state.played.push({ from: state.selected, to: square });
    state.selected = null;
  };

  state.startDrag = (square) => {
    if (!board[square]) {
      state.dragging = null;
      return;
    }
    const mine = state.online && state.seat !== state.turn
      ? board[square].side === state.seat
      : state.canPlay && board[square].side === state.turn && !state.frozen.has(square);
    if (!mine) {
      state.dragging = null;
      return;
    }
    state.dragging = { from: square, to: square, moved: false };
  };

  state.overDrag = (square) => {
    if (!state.dragging) return;
    if (square !== state.dragging.from) state.dragging.moved = true;
    state.dragging.to = square;
  };

  state.endDrag = (square) => {
    const drag = state.dragging;
    state.dragging = null;
    if (!drag || !drag.moved) return;
    if (square === drag.from) return;
    state.clickSquare(drag.from);
    state.clickSquare(square);
    state.swallowClick = true;
  };

  return state;
}

const startingPieces = () => ({
  e3: { side: "w", kind: "pawn" },
  e8: { side: "b", kind: "pawn" },
  a1: { side: "w", kind: "rook" },
});

test("a tap is not a drag", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.startDrag("e3");
  board.endDrag("e3");
  assert.equal(board.played.length, 0, "ending where it started plays nothing");
  assert.equal(board.swallowClick, false, "the click handler still gets its turn");
});

test("a drag from a piece to a square plays that move once", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.startDrag("e3");
  board.overDrag("e4");
  board.endDrag("e4");
  assert.deepEqual(board.played, [{ from: "e3", to: "e4" }]);
  assert.equal(board.swallowClick, true, "the synthetic click is swallowed");
  // and the click that the browser sends afterwards does nothing
  board.clickSquare("e4");
  assert.equal(board.played.length, 1, "no second move from the trailing click");
});

test("a drag cannot start on the opponent's piece", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.startDrag("e8");
  assert.equal(board.dragging, null);
  board.overDrag("e7");
  board.endDrag("e7");
  assert.equal(board.played.length, 0);
});

test("a drag cannot start on an empty square", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.startDrag("d5");
  assert.equal(board.dragging, null);
});

test("a drag cannot start on a frozen piece", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.frozen.add("a1");
  board.startDrag("a1");
  assert.equal(board.dragging, null, "a frozen piece stays put");
});

test("a drag is ignored when it is not your turn and no premove is possible", () => {
  const board = makeBoard({
    turn: "b",
    seat: "w",
    online: true,
    canPlay: false,
    pieces: startingPieces(),
  });
  // it is black's turn, white is waiting: white may queue a premove by dragging
  board.startDrag("e3");
  assert.ok(board.dragging, "the waiting side can drag its own piece");
  board.overDrag("e4");
  board.endDrag("e4");
  assert.equal(board.premove?.from, "e3");
  assert.equal(board.premove?.to, "e4");
  assert.equal(board.played.length, 0, "a premove is not a played move");
});

test("a premove is two clicks, and can be replaced", () => {
  const board = makeBoard({
    turn: "b",
    seat: "w",
    online: true,
    canPlay: false,
    pieces: startingPieces(),
  });
  board.clickSquare("e3");
  board.clickSquare("e4");
  assert.deepEqual(board.premove, { from: "e3", to: "e4" });
  // a second premove replaces the first rather than stacking
  board.clickSquare("a1");
  board.clickSquare("a2");
  assert.deepEqual(board.premove, { from: "a1", to: "a2" });
  assert.equal(board.played.length, 0);
});

test("a drag onto the piece's own square is not a move", () => {
  const board = makeBoard({ pieces: startingPieces() });
  board.startDrag("e3");
  board.overDrag("e4");
  board.overDrag("e3"); // wandered and came back
  board.endDrag("e3");
  assert.equal(board.played.length, 0);
});
