// Plays a full star game in the engine, then opens it on the real page and
// reports what the result panel and rules panel actually render.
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
  if (result.exceptionDetails) {
    throw new Error(
      result.exceptionDetails.text +
        " " +
        JSON.stringify(result.exceptionDetails.exception?.description || ""),
    );
  }
  return result.result.value;
}

async function open(url) {
  await send("Page.navigate", { url });
  await new Promise((resolve) => setTimeout(resolve, 3200));
}

const base = process.argv[2] || "http://localhost:5211/games/connect";

// build a finished star 3 game
await open(base + "?g=star&n=3");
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
  return { m: encodeMoves(moves), result: state.result };
})()`);

const link = `${base}?g=star&n=3&pie=0&mode=hotseat&m=${encodeURIComponent(played.m)}`;
await open(link);

const panel = await evaluate(`(() => {
  const q = (sel) => document.querySelector(sel);
  const text = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const breakdown = q(".breakdown");
  return {
    status: text(q(".status")),
    hasBreakdown: Boolean(breakdown),
    breakdownHead: text(breakdown?.querySelector("h2")),
    sides: [...(breakdown?.querySelectorAll(".side") ?? [])].map((side) => ({
      who: text(side.querySelector(".who")),
      rows: [...side.querySelectorAll(".math li")].map(text),
    })),
    why: text(q(".breakdown .why")),
    borderCells: document.querySelectorAll(".cell.border-cell").length,
    rulesLink: q(".rules-link")?.getAttribute("href"),
  };
})()`);
console.log("RESULT PANEL", JSON.stringify(panel, null, 1));

// open the rules panel and check the worked positions render
await evaluate(`(() => {
  const btn = [...document.querySelectorAll(".actions button")].find((b) => /rules/i.test(b.textContent));
  btn?.click();
})()`);
await new Promise((resolve) => setTimeout(resolve, 900));

const rules = await evaluate(`(() => {
  const pop = document.querySelector(".setup-pop");
  const text = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  return {
    open: Boolean(pop),
    head: text(pop?.querySelector(".pop-bar span")),
    lines: [...(pop?.querySelectorAll(".rules > p") ?? [])].length,
    workedHead: text(pop?.querySelector(".worked-head")),
    examples: [...(pop?.querySelectorAll(".example") ?? [])].map((figure) => ({
      note: text(figure.querySelector(".note"))?.slice(0, 60),
      figures: text(figure.querySelector(".figures")),
      stones: figure.querySelectorAll(".mini-stone").length,
    })),
    more: pop?.querySelector(".more")?.getAttribute("href"),
  };
})()`);
console.log("RULES PANEL", JSON.stringify(rules, null, 1));

socket.close();
