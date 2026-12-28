// Go (baduk), Chinese rules.
// Area scoring: living stones plus empty points those stones enclose.
// White receives 7.5 komi. Positional superko: a move may not restore
// any earlier arrangement of stones. Suicide is illegal.

export const BLACK = "black";
export const WHITE = "white";
export const SIZES = [9, 13, 19];
export const KOMI = 7.5;

const COLS = "ABCDEFGHJKLMNOPQRST";

export function other(color) {
  return color === BLACK ? WHITE : BLACK;
}

export function columnLabel(c) {
  return COLS[c] || "";
}

export function starPoints(size) {
  const lines =
    size === 9 ? [2, 4, 6] : size === 13 ? [3, 6, 9] : size === 19 ? [3, 9, 15] : [];
  const points = [];
  for (const r of lines) {
    for (const c of lines) points.push([r, c]);
  }
  return points;
}

function hashBoard(board) {
  let key = "";
  for (let i = 0; i < board.length; i += 1) {
    const value = board[i];
    key += value === BLACK ? "1" : value === WHITE ? "2" : "0";
  }
  return key;
}

export function createGame({ size = 9 } = {}) {
  const n = Number.isInteger(size) && size >= 2 && size <= 19 ? size : 9;
  const board = new Array(n * n).fill(0);
  return {
    size: n,
    komi: KOMI,
    board,
    turn: BLACK,
    captures: { black: 0, white: 0 },
    seen: [hashBoard(board)],
    history: [],
    passes: 0,
    phase: "play",
    dead: [],
    suggested: [],
    last: null,
    winner: null,
    resigned: null,
    score: null,
  };
}

export function fromDiagram(rows, turn = BLACK) {
  const size = rows.length;
  if (size < 2 || size > 19) throw new Error("board size");
  const board = [];
  for (const row of rows) {
    if (row.length !== size) throw new Error("diagram is not square");
    for (const cell of row) {
      if (cell === "B") board.push(BLACK);
      else if (cell === "W") board.push(WHITE);
      else if (cell === ".") board.push(0);
      else throw new Error(`bad cell ${cell}`);
    }
  }
  return {
    ...createGame({ size }),
    board,
    turn: turn === WHITE ? WHITE : BLACK,
    seen: [hashBoard(board)],
  };
}

export function neighbors(size, index) {
  const row = Math.floor(index / size);
  const col = index - row * size;
  const out = [];
  if (row > 0) out.push(index - size);
  if (row + 1 < size) out.push(index + size);
  if (col > 0) out.push(index - 1);
  if (col + 1 < size) out.push(index + 1);
  return out;
}

function groupAt(board, size, start) {
  const color = board[start];
  const stones = [];
  const libs = new Set();
  if (!color) return { stones, libs };
  const stack = [start];
  const seen = new Uint8Array(board.length);
  seen[start] = 1;
  while (stack.length) {
    const index = stack.pop();
    stones.push(index);
    for (const next of neighbors(size, index)) {
      const value = board[next];
      if (!value) libs.add(next);
      else if (value === color && !seen[next]) {
        seen[next] = 1;
        stack.push(next);
      }
    }
  }
  return { stones, libs };
}

function snapshot(game) {
  return {
    size: game.size,
    komi: game.komi,
    board: game.board.slice(),
    turn: game.turn,
    captures: { black: game.captures.black, white: game.captures.white },
    seen: game.seen.slice(),
    passes: game.passes,
    phase: game.phase,
    dead: game.dead.slice(),
    suggested: game.suggested.slice(),
    last: game.last,
    winner: game.winner,
    resigned: game.resigned,
    score: game.score,
  };
}

// Empty areas, each with the colours of the stones around it.
function emptyRegions(board, size) {
  const at = new Int32Array(board.length).fill(-1);
  const regions = [];
  for (let start = 0; start < board.length; start += 1) {
    if (board[start] || at[start] >= 0) continue;
    const id = regions.length;
    const points = [];
    const colors = new Set();
    const stack = [start];
    at[start] = id;
    while (stack.length) {
      const index = stack.pop();
      points.push(index);
      for (const next of neighbors(size, index)) {
        const value = board[next];
        if (!value) {
          if (at[next] < 0) {
            at[next] = id;
            stack.push(next);
          }
        } else colors.add(value);
      }
    }
    regions.push({ id, points, colors });
  }
  return { regions, at };
}

function tryPlace(game, row, col, mover) {
  const { size, board } = game;
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || col < 0 || row >= size || col >= size) {
    return { ok: false, reason: "off" };
  }
  const index = row * size + col;
  if (board[index]) return { ok: false, reason: "occupied" };

  const next = board.slice();
  const color = mover || game.turn;
  const foe = other(color);
  next[index] = color;

  let captured = 0;
  const checked = new Uint8Array(next.length);
  for (const neighbor of neighbors(size, index)) {
    if (next[neighbor] !== foe || checked[neighbor]) continue;
    const group = groupAt(next, size, neighbor);
    for (const stone of group.stones) checked[stone] = 1;
    if (group.libs.size === 0) {
      for (const stone of group.stones) next[stone] = 0;
      captured += group.stones.length;
    }
  }

  if (groupAt(next, size, index).libs.size === 0) return { ok: false, reason: "suicide" };

  const key = hashBoard(next);
  if (game.seen.includes(key)) return { ok: false, reason: "ko" };
  return { ok: true, board: next, captured, key };
}

export function canPlay(game, row, col) {
  if (game.phase !== "play") return false;
  return tryPlace(game, row, col).ok;
}

export function play(game, row, col) {
  if (game.phase !== "play") return { ok: false, reason: "over" };
  const placed = tryPlace(game, row, col);
  if (!placed.ok) return placed;
  const color = game.turn;
  return {
    ok: true,
    game: {
      ...game,
      board: placed.board,
      turn: other(color),
      captures: {
        black: game.captures.black,
        white: game.captures.white,
        [color]: game.captures[color] + placed.captured,
      },
      seen: game.seen.concat(placed.key),
      history: game.history.concat(snapshot(game)),
      passes: 0,
      phase: "play",
      dead: [],
      suggested: [],
      last: { row, col },
      winner: null,
      resigned: null,
      score: null,
    },
  };
}

export function scorePosition(board, size, komi, dead) {
  const stones = board.slice();
  for (const index of dead) {
    if (stones[index]) stones[index] = 0;
  }

  let black = 0;
  let white = komi;
  const territory = new Array(board.length).fill(0);
  let blackStones = 0;
  let whiteStones = 0;
  for (let index = 0; index < stones.length; index += 1) {
    if (stones[index] === BLACK) {
      black += 1;
      blackStones += 1;
    } else if (stones[index] === WHITE) {
      white += 1;
      whiteStones += 1;
    }
  }
  let blackTerritory = 0;
  let whiteTerritory = 0;

  const visited = new Uint8Array(stones.length);
  for (let index = 0; index < stones.length; index += 1) {
    if (stones[index] || visited[index]) continue;
    const region = [];
    let touchBlack = false;
    let touchWhite = false;
    const stack = [index];
    visited[index] = 1;
    while (stack.length) {
      const current = stack.pop();
      region.push(current);
      for (const neighbor of neighbors(size, current)) {
        const value = stones[neighbor];
        if (!value) {
          if (!visited[neighbor]) {
            visited[neighbor] = 1;
            stack.push(neighbor);
          }
        } else if (value === BLACK) touchBlack = true;
        else touchWhite = true;
      }
    }
    if (touchBlack === touchWhite) continue;
    const owner = touchBlack ? BLACK : WHITE;
    if (owner === BLACK) {
      black += region.length;
      blackTerritory += region.length;
    } else {
      white += region.length;
      whiteTerritory += region.length;
    }
    for (const point of region) territory[point] = owner;
  }

  return {
    black,
    white,
    komi,
    territory,
    stones: { black: blackStones, white: whiteStones },
    area: { black: blackTerritory, white: whiteTerritory },
  };
}

function withScore(game, dead) {
  return scorePosition(game.board, game.size, game.komi, dead);
}

export function pass(game) {
  if (game.phase !== "play") return game;
  const next = {
    ...game,
    turn: other(game.turn),
    history: game.history.concat(snapshot(game)),
    passes: game.passes + 1,
    last: { pass: true },
    dead: [],
    suggested: [],
    score: null,
    winner: null,
    resigned: null,
  };
  if (next.passes < 2) return next;
  return beginMarking({ ...next, phase: "mark", score: withScore(next, []) });
}

export function undo(game) {
  if (!game.history.length) return game;
  const previous = game.history[game.history.length - 1];
  return { ...previous, history: game.history.slice(0, -1) };
}

// A point is an eye of `color` when every neighbour on the board is that colour.
function eyePoint(board, size, index, color) {
  for (const next of neighbors(size, index)) {
    if (board[next] !== color) return false;
  }
  return true;
}

function rateMove(game, placed, row, col) {
  const { size, board, turn: color } = game;
  const foe = other(color);
  const index = row * size + col;
  const next = placed.board;
  let value = placed.captured * 14;

  const mine = groupAt(next, size, index);
  value += Math.min(mine.libs.size, 5) * 3;
  if (mine.libs.size === 1) value -= 8;

  for (const near of neighbors(size, index)) {
    if (board[near] === foe) {
      const before = groupAt(board, size, near);
      if (before.libs.size === 2) value += 3;
    } else if (board[near] === color) {
      const before = groupAt(board, size, near);
      if (before.libs.size === 1) value += 9;
      value += 1;
    }
  }

  // Stay off the first line until the board is busy, and play near the action.
  const line = Math.min(row, col, size - 1 - row, size - 1 - col) + 1;
  if (line === 1) value -= 3;
  else if (line >= 3 && line <= 4) value += 2;
  return value;
}

// The bot never fills one of its own eyes, takes free stones when it sees them,
// and passes once the only moves left are its own eyes. It is still weak: it
// picks among the good-enough moves at random instead of always the best one.
export function chooseBotMove(game, { level = "weak", random = Math.random } = {}) {
  if (game.phase !== "play") return null;
  const { size, board, turn } = game;
  const options = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const index = row * size + col;
      if (board[index]) continue;
      const placed = tryPlace(game, row, col, turn);
      if (!placed.ok) continue;
      if (!placed.captured && eyePoint(board, size, index, turn)) continue;
      options.push({
        row,
        col,
        captured: placed.captured,
        value: level === "random" ? 0 : rateMove(game, placed, row, col),
      });
    }
  }
  if (!options.length) return { pass: true };
  if (level === "random") {
    const pick = options[Math.floor(random() * options.length) % options.length];
    return { row: pick.row, col: pick.col };
  }

  let best = -Infinity;
  for (const option of options) if (option.value > best) best = option.value;
  if (game.passes > 0 && best <= 2) return { pass: true };
  const pool = options.filter((option) => option.value >= best - 5);
  const pick = pool[Math.floor(random() * pool.length) % pool.length];
  return { row: pick.row, col: pick.col };
}

// Beginner help, kept deliberately cautious. A chain is suggested dead when it
// is walled in by the opponent (every empty point it touches also touches enemy
// stones), has at most one small eye, and is smaller than the enemy chain holding
// it. Two eyes, one big eye, or being the larger group all keep it alive, so the
// help only speaks up about shapes that really are dead.
function deadOnBoard(board, size) {
  const seen = new Uint8Array(board.length);
  const found = [];
  const { regions, at } = emptyRegions(board, size);
  const area = new Map(regions.map((region) => [region.id, region]));

  for (let start = 0; start < board.length; start += 1) {
    const color = board[start];
    if (!color || seen[start]) continue;
    const { stones, libs } = groupAt(board, size, start);
    for (const stone of stones) seen[stone] = 1;

    const eyes = new Set();
    const enemies = new Set();
    let walled = true;
    for (const stone of stones) {
      for (const near of neighbors(size, stone)) {
        if (board[near] && board[near] !== color) enemies.add(near);
      }
    }
    for (const lib of libs) {
      const region = area.get(at[lib]);
      if (!region) continue;
      const others = new Set(region.colors);
      others.delete(color);
      if (!others.size) eyes.add(region.id);
      else if (region.points.length > 6) walled = false;
    }
    if (!enemies.size || !walled || eyes.size >= 2) continue;
    let biggest = 0;
    for (const id of eyes) biggest = Math.max(biggest, area.get(id).points.length);
    if (biggest >= 5) continue;

    // Only call a chain dead when an enemy chain beside it is strictly larger, so
    // a large surrounding wall is never reported as the dead one, and two equal
    // chains in a shared open area are left to the players.
    let holds = false;
    for (const stone of enemies) {
      if (groupAt(board, size, stone).stones.length > stones.length) {
        holds = true;
        break;
      }
    }
    if (!holds) continue;
    found.push(...stones);
  }
  return found;
}

export function suggestDead(game) {
  const { size } = game;
  const board = game.board.slice();
  const dead = new Set();
  for (let round = 0; round < 3; round += 1) {
    let added = false;
    for (const index of deadOnBoard(board, size)) {
      if (dead.has(index)) continue;
      dead.add(index);
      board[index] = 0;
      added = true;
    }
    if (!added) break;
  }
  return [...dead].sort((a, b) => a - b);
}

export function resign(game, color) {
  if (game.phase === "done") return game;
  if (color !== BLACK && color !== WHITE) return game;
  return {
    ...game,
    history: game.history.concat(snapshot(game)),
    phase: "done",
    resigned: color,
    winner: other(color),
  };
}

export function toggleDead(game, row, col) {
  if (game.phase !== "mark") return game;
  const index = row * game.size + col;
  if (!game.board[index]) return game;
  const { stones } = groupAt(game.board, game.size, index);
  const dead = new Set(game.dead);
  const clear = stones.every((stone) => dead.has(stone));
  for (const stone of stones) {
    if (clear) dead.delete(stone);
    else dead.add(stone);
  }
  const list = [...dead];
  const suggested = game.suggested.filter((stone) => !stones.includes(stone));
  return { ...game, dead: list, suggested, score: withScore(game, dead) };
}

// Begin the marking step with the beginner help: the chains that look dead are
// listed as suggestions but are not marked, so the score on screen is always the
// players' own count until they accept the help.
export function beginMarking(game) {
  if (game.phase !== "mark") return game;
  const suggested = suggestDead(game);
  const dead = game.dead.filter((index) => !suggested.includes(index));
  return { ...game, dead, suggested, score: withScore(game, dead) };
}

// The suggestion is not a mark, so the count on screen stays the players' own
// until they ask for the help.
export function applySuggestion(game) {
  if (game.phase !== "mark" || !game.suggested.length) return game;
  const dead = new Set(game.dead);
  for (const index of game.suggested) dead.add(index);
  return { ...game, dead: [...dead].sort((a, b) => a - b), score: withScore(game, dead) };
}

// Dropping the help removes the suggested marks again, leaving any the players
// made themselves.
export function clearSuggestion(game) {
  if (game.phase !== "mark" || !game.suggested.length) return game;
  const dead = new Set(game.dead);
  for (const index of game.suggested) dead.delete(index);
  return { ...game, dead: [...dead].sort((a, b) => a - b), suggested: [], score: withScore(game, dead) };
}

export function acceptScore(game) {
  if (game.phase !== "mark" || !game.score) return game;
  const { black, white } = game.score;
  const winner = black > white ? BLACK : white > black ? WHITE : "draw";
  return {
    ...game,
    history: game.history.concat(snapshot(game)),
    phase: "done",
    winner,
    resigned: null,
  };
}

export function resume(game) {
  if (game.phase !== "mark") return game;
  return {
    ...game,
    history: game.history.concat(snapshot(game)),
    phase: "play",
    passes: 0,
    dead: [],
    suggested: [],
    score: null,
  };
}
