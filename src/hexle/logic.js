// hexle: wordle, but the word is a hexadecimal number.
//
// Every four-digit hex string is a legal guess, so there is no word list.
// Each guess is scored twice:
//   * per digit: exact / near / miss, with the usual two-pass duplicate rule
//   * as a whole number: up (aim higher), down (aim lower), or hit
// The number comparison is what makes a digit puzzle playable: four hex digits
// is 65,536 values, and colour marks alone leave you guessing.

export const SYMBOLS = "0123456789abcdef";
export const LENGTH = 4;
// Eight, not six: four hex digits is 65,536 values, and a plain "halve the
// range" player only solves ~71% of them in seven (see tests/hexle/difficulty).
export const GUESS_LIMIT = 8;

const HEX = new Set(SYMBOLS.split(""));

export function isHexChar(char) {
  return typeof char === "string" && char.length === 1 && HEX.has(char);
}

/** Keep hex digits only, lowercase, clipped to a full guess. */
export function sanitize(text) {
  let out = "";
  for (const char of String(text ?? "").toLowerCase()) {
    if (!HEX.has(char)) continue;
    out += char;
    if (out.length === LENGTH) break;
  }
  return out;
}

export function isFullGuess(text) {
  return typeof text === "string" && text.length === LENGTH && [...text].every(isHexChar);
}

export function valueOf(guess) {
  return parseInt(guess, 16);
}

/**
 * exact = right digit, right place
 * near  = right digit, wrong place (only as many times as the secret has it)
 * miss  = digit is not left over in the secret
 */
export function marksFor(guess, secret) {
  const marks = new Array(LENGTH).fill("miss");
  const left = new Map();
  for (let i = 0; i < LENGTH; i += 1) {
    if (guess[i] === secret[i]) marks[i] = "exact";
    else left.set(secret[i], (left.get(secret[i]) || 0) + 1);
  }
  for (let i = 0; i < LENGTH; i += 1) {
    if (marks[i] === "exact") continue;
    const count = left.get(guess[i]) || 0;
    if (count > 0) {
      marks[i] = "near";
      left.set(guess[i], count - 1);
    }
  }
  return marks;
}

/**
 * Which way the secret is from the guess, from the player's side:
 * "up" means the secret is bigger, so the next guess should go higher.
 */
export function directionOf(guess, secret) {
  const mine = valueOf(guess);
  const theirs = valueOf(secret);
  if (mine === theirs) return "hit";
  return theirs > mine ? "up" : "down";
}

export function rowFor(guess, secret) {
  return {
    guess,
    marks: marksFor(guess, secret),
    direction: directionOf(guess, secret),
  };
}

export function startGame(secret, limit = GUESS_LIMIT) {
  return { secret, limit, rows: [], draft: "" };
}

/** Rebuild a game from the guesses already shown, e.g. after a page reload. */
export function replay(secret, guesses, limit = GUESS_LIMIT) {
  const rows = [];
  for (const guess of guesses || []) {
    // stored guesses are exact; anything else is junk and is skipped rather
    // than repaired into a different number
    if (!isFullGuess(guess)) continue;
    if (rows.some((row) => row.guess === guess)) continue;
    rows.push(rowFor(guess, secret));
    const last = rows[rows.length - 1];
    if (last.direction === "hit" || rows.length >= limit) break;
  }
  return { secret, limit, rows, draft: "" };
}

export function isWon(game) {
  return game.rows.some((row) => row.direction === "hit");
}

export function isOver(game) {
  return isWon(game) || game.rows.length >= game.limit;
}

export function guessesLeft(game) {
  return Math.max(0, game.limit - game.rows.length);
}

export function addChar(game, char) {
  if (isOver(game) || !isHexChar(char) || game.draft.length >= LENGTH) return game;
  return { ...game, draft: game.draft + char };
}

export function removeChar(game) {
  if (isOver(game) || !game.draft) return game;
  return { ...game, draft: game.draft.slice(0, -1) };
}

export function submit(game) {
  if (isOver(game)) return { game, error: "over" };
  if (!isFullGuess(game.draft)) return { game, error: "short" };
  if (game.rows.some((row) => row.guess === game.draft)) return { game, error: "repeat" };
  const row = rowFor(game.draft, game.secret);
  return { game: { ...game, rows: [...game.rows, row], draft: "" }, error: "" };
}

const KEY_RANK = { miss: 0, near: 1, exact: 2 };

/** Best mark each digit has earned, for colouring the on-screen keypad. */
export function keyStates(rows) {
  const best = {};
  for (const row of rows || []) {
    row.marks.forEach((mark, index) => {
      const digit = row.guess[index];
      if (!(digit in best) || KEY_RANK[mark] > KEY_RANK[best[digit]]) best[digit] = mark;
    });
  }
  return best;
}

const BLOCKS = { exact: "🟩", near: "🟨", miss: "⬛" };
const ARROWS = { up: "⬆️", down: "⬇️", hit: "🎯" };

export function shareText({ dateKey, rows, won, limit, secret }) {
  const lines = [`eire hexle ${dateKey}`];
  lines.push(
    won ? `solved in ${rows.length}/${limit}` : `missed · the number was ${secret}`,
  );
  for (const row of rows) {
    lines.push(`${row.marks.map((mark) => BLOCKS[mark]).join("")} ${ARROWS[row.direction]}`);
  }
  lines.push("https://eireq.github.io/games/hexle");
  return lines.join("\n");
}
