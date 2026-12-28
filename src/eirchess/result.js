// The post-game card. Every way an eirchess game can end is described here
// once, so the board, the panel and a copied summary all say the same thing.
//
// `result` is the shape room.js's logResult returns:
//   { type: "mate" | "immobilized" | "resign" | "flag" | "draw" | "repetition",
//     winner, loser, draw? }
// where `draw` carries the engine's own reason for an automatic draw:
//   { type: "material" | "fifty" | "fivefold", count }

const SIDE_NAME = { w: "white", b: "black" };

// the reason a card prints under the headline, keyed by logResult's type
export const RESULT_REASONS = {
  mate: "checkmate",
  immobilized: "immobilization",
  resign: "resignation",
  flag: "flag fall",
  draw: "agreement",
  repetition: "threefold repetition",
};

// the automatic draws all read as "draw", so the reason comes from the
// engine's own note instead
export const DRAW_REASONS = {
  material: "insufficient material",
  fifty: "fifty-move rule",
  fivefold: "fivefold repetition",
};

export function sideName(side) {
  return SIDE_NAME[side] || "";
}

// A game's length is counted in move numbers, not in plies: "1. e4 e5" is one
// move, so a game of thirty plies is fifteen moves and a game of thirty-one is
// sixteen, because the last white move opened move sixteen.
function moveNumber(plies) {
  return Math.max(0, Math.ceil((Number(plies) || 0) / 2));
}

function countMoves(plies) {
  const moves = moveNumber(plies);
  return moves === 1 ? "1 move" : `${moves} moves`;
}

// options:
//   perspective  the side the reader is playing, or null for a neutral view
//   names        { w, b } labels to use instead of the colour names
//   moves        how many plies were played, counted back into move numbers
export function describeResult(result, options = {}) {
  if (!result || !RESULT_REASONS[result.type]) return null;
  const { perspective = null, names = null, moves = 0 } = options;
  const kind = result.type;
  const drawn = kind === "draw" || kind === "repetition";
  const winner = drawn ? null : result.winner || null;
  const loser = drawn ? null : result.loser || null;
  // the one reason that is not simply the result's type
  const reason =
    kind === "draw" && result.draw?.type
      ? DRAW_REASONS[result.draw.type] || RESULT_REASONS.draw
      : RESULT_REASONS[kind];

  // "you" only ever appears when the reader is one of the two sides
  const who = (side) => {
    if (!side) return "nobody";
    if (perspective && side === perspective) return "you";
    return (names && names[side]) || sideName(side);
  };
  // second person needs a different verb, or the card reads "you is checkmated"
  const isYou = (side) => Boolean(side) && side === perspective;
  const verb = (side, second, third) => (isYou(side) ? second : third);
  // the neutral label, for a summary someone else will read
  const label = (side) => (side ? (names && names[side]) || sideName(side) : "nobody");

  let title;
  let verdict = null;
  if (drawn) {
    title = "draw";
    verdict = "draw";
  } else if (perspective && winner === perspective) {
    title = "you win";
    verdict = "win";
  } else if (perspective && loser === perspective) {
    title = "you lose";
    verdict = "loss";
  } else {
    title = `${label(winner)} wins`;
  }

  let detail;
  if (kind === "mate") {
    detail = `${who(loser)} ${verb(loser, "are", "is")} checkmated: the king is in check with no legal move`;
  } else if (kind === "immobilized") {
    detail = `${who(loser)} ${verb(loser, "have", "has")} no legal move at all`;
  } else if (kind === "resign") {
    detail = `${who(loser)} resigned`;
  } else if (kind === "flag") {
    detail = `${who(loser)} ran out of time`;
  } else if (kind === "repetition") {
    detail = "the same position has stood on the board three times, and a player claimed it";
  } else if (result.draw?.type === "material") {
    detail = "only the kings are left, so there is no way to mate";
  } else if (result.draw?.type === "fifty") {
    detail = "fifty moves each without a capture or a pawn move";
  } else if (result.draw?.type === "fivefold") {
    detail = "the same position stood on the board five times";
  } else {
    detail = "both players agreed to a draw";
  }

  const score = drawn ? "½–½" : winner === "w" ? "1–0" : "0–1";
  const neutralTitle = drawn ? "draw" : `${label(winner)} wins`;
  // the game's length is a count of move numbers, never of plies: 1. e4 e5 is
  // one move, so thirty plies is fifteen moves and thirty-one is sixteen
  const count = moveNumber(moves);

  return {
    kind,
    winner,
    loser,
    verdict,
    title,
    neutralTitle,
    score,
    reason,
    detail,
    moves: count,
    meta: moves === 0 ? "no moves were played" : countMoves(moves),
    summary: `${neutralTitle} — ${reason}${moves === 0 ? "" : ` after ${countMoves(moves)}`}`,
  };
}
