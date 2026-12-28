// Eirchess premoves.
//
// A premove is a move queued while the opponent is still thinking. It is not
// legal yet, because the position it will be played from does not exist. So the
// rules here are deliberately narrow:
//
//   - only the side that is waiting can queue one, and only in a live online game
//   - it is a from/to pair; promotion is decided when it fires
//   - it is checked against the position that actually arrives, and dropped if
//     it is not legal there
//
// Keeping this out of the view means "does it survive the opponent's move" is
// testable without a board.

import { legalMoves } from "./logic.js";

export function makePremove(from, to) {
  if (typeof from !== "string" || typeof to !== "string") return null;
  if (!from || !to || from === to) return null;
  return { from, to };
}

// Whether this premove can still be played from `position`. The caller passes
// the position after the opponent's move, so a premove that assumed the wrong
// reply is rejected rather than played.
export function premoveAllowed(position, premove) {
  if (!position || !premove) return false;
  return legalMoves(position).some(
    (move) => move.from === premove.from && move.to === premove.to,
  );
}

// The move a premove resolves to, including any promotion the position forces.
// The plain move wins when there is one, so a premove onto the last rank still
// works if the piece is not a pawn.
export function resolvePremove(position, premove) {
  if (!position || !premove) return null;
  const matches = legalMoves(position).filter(
    (move) => move.from === premove.from && move.to === premove.to,
  );
  if (!matches.length) return null;
  return matches.find((move) => !move.promotion) ?? matches[0];
}

// Premoves are for the side that is waiting, in a live game only. A hotseat or
// practice game has nobody to wait for, and a review is not a game.
export function canQueuePremove({ online, myTurn, reviewing, over, seat }) {
  if (!online || myTurn || reviewing || over) return false;
  return Boolean(seat);
}

// The premove to keep after the position changes. Anything that no longer
// resolves is dropped, so a stale queue never plays a move the player did not
// intend in this position.
export function prunePremove(position, premove) {
  if (!premove) return null;
  return premoveAllowed(position, premove) ? premove : null;
}

// Squares to highlight for a queued premove, so the board can show it waiting.
// A premove that is only half entered has no target yet, so only the piece's own
// square is highlighted.
export function premoveSquares(premove) {
  if (!premove) return [];
  return [premove.from, premove.to].filter(Boolean);
}
