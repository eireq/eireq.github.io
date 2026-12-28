// Draws a small read-only board for a worked position in the rules panel.
// Positions come from src/connect/examples.js, so the diagram and the numbers
// beside it are always the same position.

import { boardOf, scoreSStar, scoreStar } from "./logic.js";
import { examplesFor, noteKey } from "./examples.js";

export function boardFor(game, size) {
  return boardOf(game, size);
}

export function stonesOf(board, example) {
  const stones = Array(board.cells.length).fill(0);
  if (example.edge) {
    for (const [index, color] of example.edge) {
      const id = board.perimeter[index];
      if (id != null) stones[id] = color === "red" ? 1 : 2;
    }
    return stones;
  }
  for (const [key, color] of example.cells) {
    const [q, r] = key.split(",").map(Number);
    const id = board.at.get(`${q},${r}`);
    if (id != null) stones[id] = color === "red" ? 1 : 2;
  }
  return stones;
}

export function shapeOf(game, size, example) {
  const board = boardFor(game, size);
  const stones = stonesOf(board, example);
  const scores =
    game === "sstar" ? scoreSStar(board, stones) : scoreStar(board, stones);
  const cells = board.cells.map((cell) => ({
    id: cell.id,
    points: cell.points,
    x: cell.x,
    y: cell.y,
    border: Boolean(cell.border),
    color: stones[cell.id],
    owned: scores.owned?.get(cell.id) || 0,
    corner: Boolean(cell.corner),
  }));
  const partials = (board.partials || []).map((partial) => {
    let touch = 0;
    if (scores.touch) {
      if (scores.touch[0].includes(partial.id)) touch = 1;
      if (scores.touch[1].includes(partial.id)) touch = touch === 1 ? 3 : 2;
    }
    return { id: partial.id, points: partial.points, touch };
  });
  return {
    cells,
    partials,
    scale: board.scale,
    bounds: board.bounds,
    stones,
    scores,
    red: scores.red,
    blue: scores.blue,
    viewBox: `${board.bounds.x} ${board.bounds.y} ${board.bounds.w} ${board.bounds.h}`,
  };
}

export function examples(game) {
  return examplesFor(game).map((example) => ({
    id: example.id,
    size: example.size,
    note: noteKey(game, example.id),
    ...shapeOf(game, example.size, example),
  }));
}
