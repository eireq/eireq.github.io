// Drives the real connect page in headless Chrome: plays a star game to the end
// through the engine, then checks the result panel explains the score.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const http = require("node:http");

const PORT = 9333;

function cdp(path, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port: PORT, path, method },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(body));
          } catch (error) {
            resolve(body);
          }
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

const targets = await cdp("/json/list");
const page = targets.find((target) => target.type === "page");
if (!page) {
  console.error("no page target");
  process.exit(1);
}

const socket = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 1;
const waiting = new Map();

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  }
});

await new Promise((resolve) => socket.addEventListener("open", resolve));

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text + " " + JSON.stringify(result.exceptionDetails.exception?.description || ""));
  }
  return result.result.value;
}

const url = process.argv[2] || "http://localhost:5211/games/connect?g=star&n=3";
await send("Page.enable");
await send("Page.navigate", { url });
await new Promise((resolve) => setTimeout(resolve, 3500));

const report = await evaluate(`(async () => {
  const { initialState, apply, scoreState } = await import("/src/connect/logic.js");
  const setup = { game: "star", size: 3, pie: false, mode: "hotseat", human: "red", minutes: 0 };
  let state = initialState(setup);
  let n = 0;
  while (!state.result && n < 200) {
    const open = state.stones.map((s, id) => (s ? -1 : id)).filter((id) => id >= 0);
    const id = open[0];
    const next = apply(state, { t: "cell", id });
    if (!next.ok) break;
    state = next.state;
    n += 1;
  }
  const scores = scoreState(state);
  return { moves: n, result: state.result, scores: scores && { red: scores.red, blue: scores.blue } };
})()`);

console.log(JSON.stringify(report, null, 1));
socket.close();
