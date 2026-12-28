// The eirchess half of the shared analysis board: its engine, described in the
// four verbs src/shared/variation.js asks for.

import { applyMove, legalMoves, notation, startPosition } from "./logic.js";
import { pgnTags, pgnText } from "../shared/variation.js";

export const eirEngine = {
  start: startPosition,
  legal: (pos) => legalMoves(pos),
  apply: (pos, move) => applyMove(pos, move),
  notation: (before, move, after) => notation(before, move, after),
};

export const EIR_VARIANT = "Eirchess";

export function eirPgn({ history = [], at = Date.now(), result = null, names = null } = {}) {
  return pgnText({
    tags: pgnTags({
      event: "eirchess",
      white: names?.w || "white",
      black: names?.b || "black",
      at,
      result,
      variant: EIR_VARIANT,
    }),
    history,
    result,
  });
}
