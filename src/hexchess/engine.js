// The hex chess half of the shared analysis board: its engine, described in
// the four verbs src/shared/variation.js asks for.

import { applyMove, legalMoves, notation, startPosition } from "./logic.js";
import { pgnTags, pgnText } from "../shared/variation.js";

export const hexEngine = {
  start: startPosition,
  legal: (pos) => legalMoves(pos),
  apply: (pos, move) => applyMove(pos, move),
  notation: (before, move, after) => notation(before, move, after),
};

export const HEX_VARIANT = "Gliński hexagonal chess";

// the game as pgn. hex chess has no standard pgn, so the moves are this
// engine's own notation (Glinski coordinates, a-l with j skipped, ranks 1-11)
// and the Variant tag is what tells a reader not to expect ordinary chess.
export function hexPgn({ history = [], at = Date.now(), result = null } = {}) {
  return pgnText({
    tags: pgnTags({
      event: "hex chess",
      white: "white",
      black: "black",
      at,
      result,
      variant: HEX_VARIANT,
    }),
    history,
    result,
  });
}

// the score as plain text, the way a player would paste it into a chat
export function hexScoreRows(history) {
  const rows = [];
  for (let index = 0; index < history.length; index += 2) {
    rows.push({
      n: rows.length + 1,
      w: history[index]?.text || "",
      b: history[index + 1]?.text || "",
    });
  }
  return rows;
}
