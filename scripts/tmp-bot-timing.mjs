import { initialState, apply } from "../src/connect/logic.js";
import { chooseMove } from "../src/connect/bot.js";

function play(game, size, moves) {
  let state = initialState({ game, size, pie: false, mode: "practice", human: "red" });
  const start = process.hrtime.bigint();
  let worst = 0;
  for (let i = 0; i < moves && !state.result; i += 1) {
    const t0 = process.hrtime.bigint();
    const move = chooseMove(state);
    const dt = Number(process.hrtime.bigint() - t0) / 1e6;
    worst = Math.max(worst, dt);
    if (!move) break;
    const next = apply(state, move);
    if (!next.ok) {
      console.log("bad move", move, next.reason);
      break;
    }
    state = next.state;
  }
  const total = Number(process.hrtime.bigint() - start) / 1e6;
  console.log(game, size, "moves", state.moveCount, "worst", worst.toFixed(1), "ms", "total", total.toFixed(0), "ms", "result", JSON.stringify(state.result));
}

play("star", 4, 200);
play("sstar", 6, 200);
play("star", 5, 200);
play("sstar", 8, 40);
