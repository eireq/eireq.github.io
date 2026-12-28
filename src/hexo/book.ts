// HeXO opening book.
//
// The first few stones are the only ones a human reliably recognises, so they
// are the only ones worth fixing. Entries are cube offsets from the centre,
// which is why one book serves base 8 (h8) and base 13 (m13): nothing here
// names a letter or a number.
//
// These are a small fixed repertoire, not opening theory. They exist so the
// first stones are the same every game instead of whatever the scorer happens
// to like, and so a player can learn what to expect. A line is a flat list of
// stones in play order: X opens with one, then O places two, then X two.
//
// Anything that does not match a line exactly gets no book move, and the bot
// falls back to its own scoring. The book never invents a cell either: every
// offset is resolved through boardFor(), so an offset that lands off the board
// simply produces no move.

import { boardFor, keyOf, type BoardSize, type Coord } from "./logic.ts";

type Offset = [number, number];

// stone order: [X opening, O, O, X, X]
const LINES: Offset[][] = [
  // the centre, then O answers along one axis and X continues that line
  [
    [0, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [-1, 2],
  ],
  // the same idea on the other axis, so a game does not always look identical
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 2],
    [2, 0],
  ],
];

export const BOOK_LENGTH = Math.max(...LINES.map((line) => line.length));

function resolve(offset: Offset, size: BoardSize): Coord | null {
  const board = boardFor(size);
  const centre = board.byKey[board.center];
  if (!centre) return null;
  const [dq, dr] = offset;
  const cell = board.cells.find((c) => c.q === centre.q + dq && c.r === centre.r + dr);
  if (!cell) return null;
  return { letter: cell.letter, number: cell.number };
}

// the stones of one line, resolved for this board. null if any offset is off
// the board, which can only happen on a board smaller than the offsets.
export function lineCells(line: number, size: BoardSize = 8): Coord[] | null {
  const offsets = LINES[line];
  if (!offsets) return null;
  const cells: Coord[] = [];
  for (const offset of offsets) {
    const cell = resolve(offset, size);
    if (!cell) return null;
    cells.push(cell);
  }
  return cells;
}

// the next stone this position should play, if it is still on a book line.
// `moves` is the move list so far, oldest first; the return is one cell.
export function bookMove(
  moves: Coord[],
  size: BoardSize = 8,
  pick: (options: number) => number = () => 0,
): Coord | null {
  if (moves.length >= BOOK_LENGTH) return null;
  const played = moves.map((move) => keyOf(move.letter, move.number));

  // a line is usable when every stone already played matches it
  const usable: Coord[][] = [];
  for (let index = 0; index < LINES.length; index += 1) {
    const cells = lineCells(index, size);
    if (!cells) continue;
    let matches = true;
    for (let step = 0; step < played.length; step += 1) {
      if (keyOf(cells[step].letter, cells[step].number) !== played[step]) {
        matches = false;
        break;
      }
    }
    if (matches) usable.push(cells);
  }
  if (!usable.length) return null;

  const choice = usable[Math.abs(Math.floor(pick(usable.length))) % usable.length];
  const next = choice[played.length];
  if (!next) return null;
  if (played.includes(keyOf(next.letter, next.number))) return null;
  return { letter: next.letter, number: next.number };
}

// every cell any line can name, for tests
export function bookCells(size: BoardSize = 8): Coord[] {
  const seen = new Map<string, Coord>();
  for (let index = 0; index < LINES.length; index += 1) {
    for (const cell of lineCells(index, size) ?? []) {
      seen.set(keyOf(cell.letter, cell.number), cell);
    }
  }
  return [...seen.values()];
}

export const BOOK_LINE_COUNT = LINES.length;
