// The draw book. Every way an eirchess game can be drawn that is not a
// resignation lives here, because they all read the same thing: the position
// history that replayLog builds. Keeping them together means the board, the
// room and the result card can never disagree about why a game ended.
//
// the four draws:
//   threefold repetition  the same position three times, claimed by a player
//   fivefold repetition   the same position five times, automatic
//   fifty-move rule       one hundred plies with no capture and no pawn move
//   insufficient material only kings are left, so nobody can ever mate
//
// "position" means the board, the side to move, the castling rights and an en
// passant capture that can actually be played, exactly as in ordinary chess: a
// pawn that may no longer be taken on the way past does not make a position
// different.

import { legalMoves } from "./logic.js";

export const THREEFOLD = 3;
export const FIVEFOLD = 5;
// fifty moves each: one hundred plies without a capture or a pawn move
export const FIFTY_MOVE_PLIES = 100;

// positions are plain objects replaced on every move, so a key is built once
const keyCache = new WeakMap();

function enPassantKey(pos) {
  if (!pos.epTargets?.length) return "-";
  // an en passant square only counts while a capture onto it is legal
  const squares = new Set();
  for (const move of legalMoves(pos, pos.turn)) {
    if (move.enPassant) squares.add(move.to);
  }
  if (!squares.size) return "-";
  return [...squares].sort().join(",");
}

export function positionKey(pos) {
  const cached = keyCache.get(pos);
  if (cached) return cached;

  const board = Object.keys(pos.board)
    .sort()
    .map((square) => `${square}${pos.board[square].side}${pos.board[square].kind}`)
    .join(",");
  const castle = ["w", "b"]
    .map((side) => {
      const rights = pos.castle?.[side];
      return `${side}${rights?.queen ? "q" : ""}${rights?.king ? "k" : ""}`;
    })
    .join("");
  const key = `${pos.turn}|${castle}|${enPassantKey(pos)}|${board}`;
  keyCache.set(pos, key);
  return key;
}

// how many times the position at `index` has already stood on the board
export function repetitionCount(positions, index = positions.length - 1) {
  const target = positions[index];
  if (!target) return 0;
  const key = positionKey(target);
  let count = 0;
  for (let earlier = 0; earlier <= index; earlier += 1) {
    if (positionKey(positions[earlier]) === key) count += 1;
  }
  return count;
}

// only kings are left, so no series of legal moves can ever deliver mate.
// anything else stays playable on purpose: a lone Traffic Warden cannot capture
// but can still give check, so it is not a dead position.
export function insufficientMaterial(pos) {
  const pieces = Object.values(pos.board || {});
  const kings = pieces.filter((piece) => piece.kind === "king").length;
  return pieces.length <= kings;
}

// the draws that end a game without anybody asking for them, in the order the
// rulebook lists them
export function automaticDraw(positions) {
  const last = positions?.at(-1);
  if (!last) return null;
  if (insufficientMaterial(last)) {
    return { type: "material", count: 0 };
  }
  if ((last.halfmove || 0) >= FIFTY_MOVE_PLIES) {
    return { type: "fifty", count: last.halfmove };
  }
  const repetitions = repetitionCount(positions);
  if (repetitions >= FIVEFOLD) {
    return { type: "fivefold", count: repetitions };
  }
  return null;
}

// threefold is the one a player has to ask for, and only while it stands
export function claimableRepetition(positions) {
  const count = repetitionCount(positions);
  if (count < THREEFOLD) return 0;
  // five in a row already ended the game on its own
  return count >= FIVEFOLD ? 0 : count;
}
