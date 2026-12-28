// One analysis board, shared by hex chess and eirchess.
//
// Both engines happen to expose the same four verbs, which is what lets this
// file stay engine-blind:
//
//   engine.start()                          the initial position
//   engine.legal(pos)                       every legal move in a position
//   engine.apply(pos, move)                 the position after a move
//   engine.notation(before, move, after)    the move as the engine writes it
//
// A line is a replay from the start of the game up to a chosen ply, plus any
// moves played after it. Nothing here ever writes back into the real game: a
// line holds its own positions, so a variation can be explored and thrown away
// and the game it came from is still standing where it was.

// the same move, ignoring whatever extra fields a view decorated it with
export function sameMove(a, b) {
  if (!a || !b) return false;
  return (
    a.from === b.from &&
    a.to === b.to &&
    (a.promotion || null) === (b.promotion || null)
  );
}

// replay the first `ply` moves of a game into a fresh line. a stored move the
// engine no longer agrees with ends the replay rather than inventing a
// position, so a line is always something the engine could actually reach.
export function buildLine(engine, moves, ply = moves?.length || 0) {
  const list = Array.isArray(moves) ? moves : [];
  const total = Math.max(0, Math.min(Math.floor(Number(ply) || 0), list.length));
  const positions = [engine.start()];
  const history = [];
  for (let index = 0; index < total; index += 1) {
    const before = positions[positions.length - 1];
    const legal = engine.legal(before).find((move) => sameMove(move, list[index]));
    if (!legal) break;
    const after = engine.apply(before, legal);
    positions.push(after);
    history.push({ move: legal, text: engine.notation(before, legal, after) });
  }
  return { positions, history, truncated: history.length < total };
}

export function linePosition(line) {
  return line.positions[line.positions.length - 1];
}

// every legal move from one square to another. a promotion comes back as
// several candidates, which is the caller's cue to ask which piece.
export function candidateMoves(engine, line, from, to) {
  const pos = linePosition(line);
  return engine.legal(pos).filter((move) => move.from === from && move.to === to);
}

// a new line with one more move on the end. the input line is not touched, so
// a caller holding the old one can still step back to it. `at` is the ply the
// move is played from, which lets a variation branch in the middle of the line
// it grew out of: everything after that ply is dropped, exactly like a real
// board being rewound and played on.
export function appendMove(engine, line, move, at = line.history.length) {
  const ply = Math.max(0, Math.min(Math.floor(Number(at) || 0), line.history.length));
  const before = line.positions[ply];
  const legal = engine.legal(before).find((candidate) => sameMove(candidate, move));
  if (!legal) return null;
  const after = engine.apply(before, legal);
  return {
    positions: [...line.positions.slice(0, ply + 1), after],
    history: [...line.history.slice(0, ply), { move: legal, text: engine.notation(before, legal, after) }],
    truncated: false,
  };
}

// one move back. the start of the line is the floor, never an error.
export function dropMove(line) {
  if (line.history.length <= 0) return line;
  return {
    positions: line.positions.slice(0, -1),
    history: line.history.slice(0, -1),
    truncated: false,
  };
}

// how many moves a line carries past the point it was branched from
export function variationLength(line, basePly = 0) {
  return Math.max(0, line.history.length - basePly);
}

// ---------------------------------------------------------------------------
// counting moves the way a player does

// A move number counts a pair of plies, never a single one: white's first move
// and black's reply are both move 1, so the board can say "move 3" and mean
// 3. e4 e5, not the third single move. `ply` is how many single moves have been
// played, so the move on screen is the one that ply was played in.
export function moveNumber(ply) {
  return Math.max(0, Math.ceil((Number(ply) || 0) / 2));
}

// the move list as a score sheet reads it: one row per move number, white's
// move beside black's reply, so "1. e4 e5" is one row and not two rows
// numbered 1 and 2. a line that starts on black's move has a row with no white
// move in it, which is exactly how a continuation is written. an entry with no
// notation at all is left out rather than shown as an empty button.
export function moveRows(history, { startPly = 0 } = {}) {
  const list = Array.isArray(history) ? history : [];
  const from = Math.max(0, Math.floor(Number(startPly) || 0));
  const rows = [];
  for (let index = from; index < list.length; index += 1) {
    const ply = index + 1;
    const number = moveNumber(ply);
    let row = rows[rows.length - 1];
    if (!row || row.n !== number) {
      row = { n: number, w: null, b: null };
      rows.push(row);
    }
    const text = list[index]?.text || "";
    const entry = text ? { ply, text } : null;
    if (index % 2 === 0) row.w = entry;
    else row.b = entry;
  }
  return rows;
}

// ---------------------------------------------------------------------------
// writing a game out

const SITE = "eireq.github.io";

function pad(value) {
  return String(value).padStart(2, "0");
}

// pgn wants a full date, and a date it cannot read is better left out than
// guessed at
export function pgnDate(at) {
  const date = new Date(Number(at) || 0);
  if (Number.isNaN(date.getTime()) || !Number(at)) return "????.??.??";
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

// 1-0, 0-1, 1/2-1/2, or * for a game that has not ended
export function pgnResult(result) {
  if (!result || !result.type) return "*";
  if (result.type === "draw" || result.type === "repetition") return "1/2-1/2";
  if (result.winner === "w") return "1-0";
  if (result.winner === "b") return "0-1";
  return "*";
}

function escapeTag(value) {
  return String(value ?? "").replace(/[\\"]/g, (char) => `\\${char}`);
}

// the seven tags every pgn reader expects, plus the variant, which is the only
// thing that says the moves are not ordinary chess
export function pgnTags({ event = "casual game", white = "white", black = "black", at = 0, result = null, variant = "" } = {}) {
  const tags = [
    ["Event", event],
    ["Site", SITE],
    ["Date", pgnDate(at)],
    ["White", white],
    ["Black", black],
    ["Result", pgnResult(result)],
  ];
  if (variant) tags.push(["Variant", variant]);
  return tags.map(([name, value]) => `[${name} "${escapeTag(value)}"]`);
}

// the moves numbered in pairs, with a black move that is missing simply left
// out rather than padded with a placeholder. this is pgn's own shape: "1. e4
// e5 2. Nf3", where the reply shares its move number instead of taking a new
// one, and a continuation that starts on black's move writes "1... e5".
export function pgnMoves(history, { startPly = 0 } = {}) {
  const parts = [];
  for (const row of moveRows(history, { startPly })) {
    if (!row.w?.text && !row.b?.text) continue;
    if (row.w?.text) parts.push(`${row.n}. ${row.w.text}`);
    else parts.push(`${row.n}...`);
    if (row.b?.text) parts.push(row.b.text);
  }
  return parts.join(" ");
}

// a whole game as pgn. the body is wrapped the way a pgn file is, because a
// single line of two hundred moves is unreadable in every editor.
export function pgnText({ tags = [], history = [], result = null, width = 80 } = {}) {
  const body = pgnMoves(history);
  const ending = pgnResult(result);
  const words = `${body}${body ? " " : ""}${ending}`.trim();
  const lines = [];
  let current = "";
  for (const word of words.split(/\s+/).filter(Boolean)) {
    if (!current) current = word;
    else if (current.length + 1 + word.length > width) {
      lines.push(current);
      current = word;
    } else current = `${current} ${word}`;
  }
  if (current) lines.push(current);
  return [...tags, "", ...lines].join("\n");
}
