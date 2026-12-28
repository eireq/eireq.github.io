// Screenshots of the result panel, rules panel, and rules page.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const http = require("node:http");

const PORT = 9333;

function cdp(path, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: PORT, path, method }, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(body);
        }
      });
    });
    req.on("error", reject);
    req.end();
  });
}

const targets = await cdp("/json/list");
const page = targets.find((target) => target.type === "page");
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
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}

async function shot(name, width, height) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await new Promise((resolve) => setTimeout(resolve, 700));
  const out = await send("Page.captureScreenshot", { format: "png" });
  const { writeFileSync } = await import("node:fs");
  writeFileSync(`scripts/${name}.png`, Buffer.from(out.data, "base64"));
  console.log("wrote", name, width, height);
}

const base = process.argv[2] || "http://localhost:5211/games/connect";

await send("Page.navigate", { url: base + "?g=star&n=3" });
await new Promise((resolve) => setTimeout(resolve, 3000));

const played = await evaluate(`(async () => {
  const { initialState, apply, encodeMoves } = await import("/src/connect/logic.js");
  let state = initialState({ game: "star", size: 3, pie: false, mode: "hotseat", human: "red", minutes: 0 });
  const moves = [];
  while (!state.result) {
    const open = state.stones.map((s, id) => (s ? -1 : id)).filter((id) => id >= 0);
    const next = apply(state, { t: "cell", id: open[0] });
    if (!next.ok) break;
    state = next.state;
    moves.push({ t: "cell", id: open[0] });
  }
  return encodeMoves(moves);
})()`);

await send("Page.navigate", {
  url: `${base}?g=star&n=3&pie=0&mode=hotseat&m=${encodeURIComponent(played)}`,
});
await new Promise((resolve) => setTimeout(resolve, 3200));
await shot("tmp-shot-star-result", 1280, 860);

await evaluate(`(() => {
  const btn = [...document.querySelectorAll(".actions button")].find((b) => /rules/i.test(b.textContent));
  btn?.click();
})()`);
await new Promise((resolve) => setTimeout(resolve, 900));
await shot("tmp-shot-star-rules", 1280, 860);

await send("Page.navigate", { url: "http://localhost:5211/games/connect/rules" });
await new Promise((resolve) => setTimeout(resolve, 3200));
await shot("tmp-shot-rules-page", 1280, 1200);
await send("Emulation.clearDeviceMetricsOverride");

socket.close();
