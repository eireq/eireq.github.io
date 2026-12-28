import { boardOf, scoreSStar } from "../src/connect/logic.js";

const board = boardOf("sstar", 6);
const perim = board.perimeter;
const stones = Array(board.cells.length).fill(0);
for (const index of [0, 1, 6, 7]) stones[perim[index]] = 1;
for (const index of [10, 11, 16, 17, 22, 23, 28, 29]) stones[perim[index]] = 2;
const scores = scoreSStar(board, stones);
console.log(JSON.stringify(scores.stars), JSON.stringify(scores.penalty), scores.red, scores.blue);
console.log("perim", perim.length);
for (const i of [0, 1, 6, 7, 10, 11, 16, 17, 22, 23, 28, 29]) {
  const cell = board.cells[perim[i]];
  console.log(i, cell.q, cell.r, cell.corner ? "corner" : "");
}
