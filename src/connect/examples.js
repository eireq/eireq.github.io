// Worked positions used by the rules panel and the permanent rules page.
//
// Each example is a real position on a real board, and the panel prints the
// numbers the engine returns for it, so the explanation can never drift from
// the rules. tests/connect/examples.test.js pins the positions and checks that
// every example still teaches the point its note claims.
//
// cells are axial coordinates ("q,r") on that board, so an example stays
// readable here and does not depend on cell ids.

export const STAR_EXAMPLES = [
  {
    id: "one",
    size: 3,
    cells: [["-3,-1", "red"]],
  },
  {
    id: "row",
    size: 3,
    cells: [
      ["-3,0", "red"],
      ["-3,1", "red"],
      ["-3,2", "red"],
    ],
  },
  {
    id: "points",
    size: 3,
    cells: [
      ["-3,-1", "red"],
      ["-2,-2", "red"],
      ["-1,-3", "red"],
    ],
  },
  {
    id: "split",
    size: 3,
    cells: [
      ["-3,0", "red"],
      ["-3,1", "red"],
      ["4,-2", "red"],
      ["4,-1", "red"],
    ],
  },
];

// *Star examples name perimeter cells by their index around the edge, which is
// how the scorer walks them. index 0 is a corner on the size 4 board.
export const SSTAR_EXAMPLES = [
  {
    id: "even",
    size: 4,
    edge: [
      [0, "red"],
      [1, "red"],
      [2, "red"],
      [3, "red"],
      [10, "blue"],
      [11, "blue"],
      [12, "blue"],
    ],
  },
  {
    id: "corners",
    size: 4,
    edge: [
      [0, "red"],
      [1, "red"],
      [2, "red"],
      [3, "red"],
      [4, "red"],
      [5, "red"],
      [6, "red"],
      [7, "red"],
      [8, "red"],
      [10, "blue"],
      [11, "blue"],
      [12, "blue"],
    ],
  },
  {
    id: "fewer",
    size: 4,
    edge: [
      [1, "red"],
      [2, "red"],
      [3, "red"],
      [4, "red"],
      [5, "red"],
      [6, "red"],
      [7, "red"],
      [10, "blue"],
      [11, "blue"],
      [14, "blue"],
      [15, "blue"],
    ],
  },
];

export function examplesFor(game) {
  if (game === "star") return STAR_EXAMPLES;
  if (game === "sstar") return SSTAR_EXAMPLES;
  return [];
}

export function noteKey(game, id) {
  return `connect.exampleNotes.${game}.${id}`;
}
