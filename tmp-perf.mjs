import { startPosition, legalMoves, analyze, notation } from "./src/eirchess/logic.js";
const pos = startPosition();
let t = performance.now();
for (let i = 0; i < 10; i += 1) legalMoves(pos);
console.log("legalMoves avg ms", ((performance.now() - t) / 10).toFixed(2));
t = performance.now();
for (let i = 0; i < 10; i += 1) analyze(pos);
console.log("analyze avg ms", ((performance.now() - t) / 10).toFixed(2));
console.log("moves", legalMoves(pos).length);
