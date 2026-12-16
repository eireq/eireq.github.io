import { pickChaoticDestination } from "./chaoticDestinations.js";
import { utcDateKey } from "../flags/flags.js";
import { GAMES } from "../connect/logic.js";
import { whatsNew } from "../whatsnew/whatsNew.js";

function rngFromSeed(seed) {
  let x = 2166136261;
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) {
    x ^= text.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  x >>>= 0;
  if (x === 0) x = 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
}

/** Even utc days highlight the daily flag. Odd days highlight daily pi. */
export function pickTodayDaily(dateKey = utcDateKey()) {
  const day = Number(String(dateKey).slice(-2));
  return day % 2 === 0 ? "flag" : "pi";
}

/** One playable game for the utc day. The daily flag has its own card. */
export function pickTodayGame(dateKey = utcDateKey()) {
  return pickChaoticDestination(rngFromSeed(`today-game:${dateKey}`), {
    includeDaily: false,
  });
}

const TITLE_KEYS = {
  "/games/onion": "games.onion",
  "/games/hexle": "games.hexle",
  "/games/racing": "games.racing",
  "/games/go": "games.go",
  "/games/otrio": "games.otrio",
  "/games/hexchess": "games.hexchess",
  "/games/kerf": "games.kerf",
  "/games/roof": "games.roof",
  "/games/flagquiz": "games.flagQuiz",
  "/games/hexo": "games.hexo",
  "/games/closest": "games.closest",
};

export function describeTodayGame(dest) {
  if (!dest?.path) return { title: "", detail: "" };
  if (dest.path === "/games/connect") {
    const game = GAMES.find((item) => item.id === dest.query?.g);
    return {
      title: game?.name || "connect",
      detail: dest.query?.mode === "practice" ? "practice" : "hotseat",
    };
  }
  const titleKey = TITLE_KEYS[dest.path];
  let detail = "";
  if (dest.path === "/games/hexo") {
    const board = dest.query?.b ? `base ${dest.query.b}` : "";
    detail = [board, dest.query?.alt].filter(Boolean).join(" · ");
  } else if (dest.path === "/games/kerf" || dest.path === "/games/roof") {
    detail = dest.query?.mode || "";
  } else if (dest.path === "/games/flagquiz") {
    detail = [dest.query?.mode, dest.query?.n].filter(Boolean).join(" · ");
  }
  return { titleKey, title: titleKey ? "" : dest.path, detail };
}

export function latestWhatsNew(entries = whatsNew) {
  const entry = entries[0];
  const item = entry?.items?.[0];
  if (!item) return null;
  return {
    date: entry.date,
    label: item.label,
    text: item.text,
    to: item.to,
  };
}
