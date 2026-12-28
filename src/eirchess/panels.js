// The two player panels above the board: who is playing, what they have taken
// and who is ahead on material. Everything is read off the position history the
// board already keeps, so a hotseat game, a practice game, a live online game
// and a game being stepped through in review all show the same strips.
//
// The strips are read from the move list rather than by comparing the board to
// the starting lineup, because a promotion empties a pawn slot and fills a
// queen slot without anybody having captured anything: a roster diff would
// invent a captured pawn every time a pawn promoted.

import { MATERIAL } from "./logic.js";

export const SIDES = ["w", "b"];

export function pieceValue(kind) {
  return MATERIAL[kind] || 0;
}

// what each side has taken, most valuable piece first. `ply` lets a game in
// review show the haul as it stood at the move on screen, not the final one.
export function sideCaptures(positions, moves, ply = moves?.length || 0) {
  const haul = { w: [], b: [] };
  const total = Math.max(0, Math.min(Math.floor(Number(ply) || 0), moves?.length || 0));
  for (let index = 0; index < total; index += 1) {
    const before = positions?.[index];
    const move = moves?.[index]?.move;
    if (!before || !move) break;
    const mover = before.board?.[move.from];
    // an en passant capture takes a piece that is not standing on the target
    const victim = before.board?.[move.enPassant || move.to];
    if (!mover || !victim) continue;
    if (victim.side === "n" || victim.side === mover.side) continue;
    if (!haul[mover.side]) continue;
    haul[mover.side].push({ kind: victim.kind, side: victim.side });
  }
  for (const side of SIDES) {
    haul[side].sort((a, b) => pieceValue(b.kind) - pieceValue(a.kind));
  }
  return haul;
}

function total(haul) {
  return haul.reduce((sum, piece) => sum + pieceValue(piece.kind), 0);
}

// the material each side has taken, and the difference: positive is white ahead
export function materialBalance(haul = {}) {
  const w = total(haul.w || []);
  const b = total(haul.b || []);
  return { w, b, diff: w - b };
}

// the lead one panel shows, which is zero for the side that is behind or level
export function materialEdge(haul, side) {
  const { diff } = materialBalance(haul);
  const mine = side === "b" ? -diff : diff;
  return mine > 0 ? mine : 0;
}

// piece values are not all whole numbers, so trim the trailing zeros a toFixed
// would leave behind: 3, 2.5, 4.75
export function formatMaterial(value) {
  const points = Math.round((Number(value) || 0) * 100) / 100;
  if (Number.isInteger(points)) return String(points);
  return points.toFixed(2).replace(/0+$/, "");
}
