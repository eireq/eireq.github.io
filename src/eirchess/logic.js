export const FILES = "abcdefghijkl";

// v1.7 renamed twelve fairy pieces. v1.9 brings the Knight back as a starting
// piece and hands the 1-square diagonal step to the Cicada, retiring the Shorty.
// v2.0 turns the Klezmer Guy into the infinite bishop: it flies down its
// diagonals over any number of pieces.
export const PROMOTION_KINDS = [
  "taxCollector",
  "queen",
  "andres",
  "sumoGuy",
  "leoXiv",
  "trafficWarden",
  "rook",
  "ninja",
  "klezmerGuy",
  "frog",
  "bishop",
  "cicada",
  "fakeHorse",
  "duplantis",
  "crab",
  "knight",
];
export const COUPON_KINDS = ["knight", "fakeHorse", "duplantis", "crab", "cicada"];

// the collision-free glyph table of section 3, white then black. the Dummy is
// neutral and the Pawn carries no move prefix, so only the uppercase form is
// ever printed in notation.
export const PIECE_GLYPHS = {
  king: ["K", "k"],
  taxCollector: ["T", "t"],
  queen: ["Q", "q"],
  andres: ["&", "a"],
  sumoGuy: ["@", "o"],
  leoXiv: ["%", "v"],
  trafficWarden: ["*", "+"],
  rook: ["R", "r"],
  ninja: ["~", "n"],
  klezmerGuy: ["!", "e"],
  frog: ["^", "g"],
  bishop: ["B", "b"],
  cicada: ["I", "i"],
  fakeHorse: ["M", "m"],
  duplantis: ["D", "d"],
  crab: ["C", "c"],
  knight: ["H", "h"],
  pawn: ["P", "p"],
  dummy: ["X", "X"],
};

export const PIECE_GLYPH = Object.fromEntries(
  Object.entries(PIECE_GLYPHS).map(([kind, [white]]) => [kind, white]),
);

export function glyphFor(kind, side) {
  const pair = PIECE_GLYPHS[kind];
  if (!pair) return "";
  return side === "b" ? pair[1] : pair[0];
}

const KING_STEPS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT_STEPS = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
];
const CAMEL_STEPS = [
  [1, 3], [3, 1], [-1, 3], [-3, 1],
  [1, -3], [3, -1], [-1, -3], [-3, -1],
];
const ZEBRA_STEPS = [
  [2, 3], [3, 2], [-2, 3], [-3, 2],
  [2, -3], [3, -2], [-2, -3], [-3, -2],
];
const MATERIAL = {
  pawn: 1,
  crab: 1.5,
  cicada: 1.5,
  duplantis: 2,
  fakeHorse: 2.5,
  bishop: 3,
  knight: 3,
  frog: 4,
  klezmerGuy: 5,
  rook: 5,
  ninja: 5,
  trafficWarden: 6.5,
  leoXiv: 6.75,
  sumoGuy: 7.75,
  andres: 8.75,
  queen: 9,
  taxCollector: 12.5,
  king: 100,
  dummy: 0,
};

export function opposite(side) {
  return side === "w" ? "b" : "w";
}

export function squareAt(file, rank) {
  if (file < 0 || file >= FILES.length || rank < 1 || rank > 10) return null;
  return `${FILES[file]}${rank}`;
}

export function coordinates(square) {
  const match = /^([a-l])(10|[1-9])$/.exec(square || "");
  if (!match) return null;
  return { file: FILES.indexOf(match[1]), rank: Number(match[2]) };
}

function step(square, dx, dy) {
  const point = coordinates(square);
  return point ? squareAt(point.file + dx, point.rank + dy) : null;
}

function place(board, square, kind, side, moved = false) {
  board[square] = { kind, side, moved };
}

// v1.7 royal rank, files a to l: Rook, Ninja, Klezmer Guy, Leo XIV, Traffic
// Warden, Queen, King, Sumo Guy, Andres "N", Frog, Bishop, Tax Collector
const ROYAL_RANK = [
  "rook",
  "ninja",
  "klezmerGuy",
  "leoXiv",
  "trafficWarden",
  "queen",
  "king",
  "sumoGuy",
  "andres",
  "frog",
  "bishop",
  "taxCollector",
];

// v1.9 vanguard: two Knights plus one each of Crab, Duplantis, Cicada and Fake
// Horse, mirrored across the d/e seam. six pieces per side.
const VANGUARD = [
  ["c", "knight"],
  ["e", "crab"],
  ["f", "duplantis"],
  ["g", "cicada"],
  ["h", "fakeHorse"],
  ["j", "knight"],
];

export const DUMMY_SQUARES = ["a2", "l2", "a9", "l9"];

export function startPosition() {
  const board = {};

  for (let file = 0; file < FILES.length; file += 1) {
    const kind = ROYAL_RANK[file];
    place(board, `${FILES[file]}1`, kind, "w");
    place(board, `${FILES[file]}10`, kind, "b");
    place(board, `${FILES[file]}3`, "pawn", "w");
    place(board, `${FILES[file]}8`, "pawn", "b");
  }

  for (const [file, kind] of VANGUARD) {
    place(board, `${file}2`, kind, "w");
    place(board, `${file}9`, kind, "b");
  }
  for (const square of DUMMY_SQUARES) {
    place(board, square, "dummy", "n");
  }

  return {
    board,
    turn: "w",
    epTargets: [],
    coupons: { f5: true, g6: true },
    castle: {
      w: { queen: true, king: true },
      b: { queen: true, king: true },
    },
  };
}

export function makePosition(pieces, turn = "w", extra = {}) {
  const board = {};
  for (const [square, side, kind] of pieces) {
    if (!coordinates(square)) throw new Error(`Unknown Eirchess square: ${square}`);
    place(board, square, kind, side);
  }
  return {
    board,
    turn,
    epTargets: extra.epTargets || [],
    coupons: extra.coupons || { f5: true, g6: true },
    castle: extra.castle || {
      w: { queen: false, king: false },
      b: { queen: false, king: false },
    },
  };
}

export function frozenAt(pos, square, side = pos.board[square]?.side) {
  if (!side || side === "n") return false;
  const state = freezeState(pos);
  const point = coordinates(square);
  for (const [dx, dy] of KING_STEPS) {
    const neighbor = squareAt(point.file + dx, point.rank + dy);
    const piece = neighbor && pos.board[neighbor];
    if (piece?.kind !== "trafficWarden" || piece.side === side) continue;
    // traffic wardens freeze each other even when one of them is frozen, but a
    // frozen warden holds nothing else
    if (pos.board[square].kind === "trafficWarden" || state.unfrozen.has(neighbor)) return true;
  }
  return false;
}

// v1.6 rule, carried into v1.7: "a Traffic Warden that is frozen does not
// freeze other pieces". a warden is frozen when an opposing one sits next to
// it, so the only wardens that freeze anything beyond their own rival are the
// unfrozen ones. positions are plain objects that are replaced on every move,
// so the answer is cached per position.
const freezeCache = new WeakMap();

function freezeState(pos) {
  const cached = freezeCache.get(pos);
  if (cached) return cached;

  const wardens = Object.keys(pos.board).filter(
    (square) => pos.board[square].kind === "trafficWarden",
  );
  const unfrozen = new Set();
  for (const square of wardens) {
    const point = coordinates(square);
    const held = KING_STEPS.some(([dx, dy]) => {
      const neighbor = squareAt(point.file + dx, point.rank + dy);
      const piece = neighbor && pos.board[neighbor];
      return piece?.kind === "trafficWarden" && piece.side !== pos.board[square].side;
    });
    if (!held) unfrozen.add(square);
  }

  const state = { unfrozen };
  freezeCache.set(pos, state);
  return state;
}

function canLand(pos, side, to, attacking, cannotCapture) {
  const target = pos.board[to];
  if (!target) return true;
  if (target.side === side || target.side === "n") return false;
  if (cannotCapture) return false;
  return attacking || target.kind !== "king";
}

function makeMove(from, to, piece, extra = {}) {
  return {
    from,
    to,
    kind: piece.kind,
    capture: false,
    enPassant: null,
    castle: null,
    promotion: null,
    coupon: Boolean(piece.kind === "pawn" && (to === "f5" || to === "g6")),
    ...extra,
  };
}

function addLandMoves(pos, from, piece, targets, moves, attacking, cannotCapture = false) {
  for (const to of targets) {
    if (!to || !canLand(pos, piece.side, to, attacking, cannotCapture)) continue;
    const capture = Boolean(pos.board[to]);
    moves.push(makeMove(from, to, piece, { capture }));
  }
}

function addSlides(pos, from, piece, directions, moves, attacking, cannotCapture = false) {
  for (const [dx, dy] of directions) {
    let to = step(from, dx, dy);
    while (to) {
      const target = pos.board[to];
      if (!target) {
        moves.push(makeMove(from, to, piece));
        to = step(to, dx, dy);
        continue;
      }
      if (canLand(pos, piece.side, to, attacking, cannotCapture)) {
        moves.push(makeMove(from, to, piece, { capture: true }));
      }
      break;
    }
  }
}

function addLeaps(pos, from, piece, offsets, moves, attacking) {
  addLandMoves(
    pos,
    from,
    piece,
    offsets.map(([dx, dy]) => step(from, dx, dy)),
    moves,
    attacking,
  );
}

function addRepeatedLeaps(pos, from, piece, moves, attacking) {
  for (const [dx, dy] of KNIGHT_STEPS) {
    let to = step(from, dx, dy);
    while (to) {
      const target = pos.board[to];
      if (!target) {
        moves.push(makeMove(from, to, piece));
        to = step(to, dx, dy);
        continue;
      }
      if (canLand(pos, piece.side, to, attacking, false)) {
        moves.push(makeMove(from, to, piece, { capture: true }));
      }
      break;
    }
  }
}

// v2.0: the Klezmer Guy flies. every square on a diagonal is a destination,
// no matter how many pieces stand between it and the mover — friendly, enemy
// or bollard. it simply passes over all of them, and only the landing square
// matters. a friendly piece or Dummy there is still off limits.
function addFlyingSlides(pos, from, piece, directions, moves, attacking) {
  for (const [dx, dy] of directions) {
    let to = step(from, dx, dy);
    while (to) {
      const target = pos.board[to];
      if (!target) moves.push(makeMove(from, to, piece));
      else if (canLand(pos, piece.side, to, attacking, false)) {
        moves.push(makeMove(from, to, piece, { capture: true }));
      }
      to = step(to, dx, dy);
    }
  }
}

// the frog is the only remaining hopper: it clears the first occupied square on
// its line and lands on the square immediately behind it, no further.
function addHoppers(pos, from, piece, directions, moves, attacking) {
  for (const [dx, dy] of directions) {
    let hurdle = step(from, dx, dy);
    while (hurdle && !pos.board[hurdle]) hurdle = step(hurdle, dx, dy);
    if (!hurdle) continue;
    // a frozen piece is still an obstacle but cannot serve as an active hurdle
    if (frozenAt(pos, hurdle)) continue;

    const to = step(hurdle, dx, dy);
    if (to && canLand(pos, piece.side, to, attacking, false)) {
      moves.push(makeMove(from, to, piece, { capture: Boolean(pos.board[to]) }));
    }
  }
}

function promotionMoves(move) {
  return PROMOTION_KINDS.map((promotion) => ({ ...move, promotion }));
}

function addPawnMoves(pos, from, piece, moves, attacking) {
  const point = coordinates(from);
  const direction = piece.side === "w" ? 1 : -1;
  const forward = step(from, 0, direction);

  if (attacking) {
    addLandMoves(
      pos,
      from,
      piece,
      [-1, 1].map((dx) => step(from, dx, direction)),
      moves,
      true,
    );
    return;
  }

  if (forward && !pos.board[forward]) {
    const move = makeMove(from, forward, piece);
    const backRank = piece.side === "w" ? 10 : 1;
    if (coordinates(forward).rank === backRank) moves.push(...promotionMoves(move));
    else moves.push(move);

    const startRank = piece.side === "w" ? 3 : 8;
    if (!piece.moved && point.rank === startRank) {
      let next = forward;
      for (let distance = 2; distance <= 3; distance += 1) {
        next = step(next, 0, direction);
        if (!next || pos.board[next]) break;
        const zoomMove = makeMove(from, next, piece);
        if (coordinates(next).rank === backRank) moves.push(...promotionMoves(zoomMove));
        else moves.push(zoomMove);
      }
    }
  }

  for (const dx of [-1, 1]) {
    const to = step(from, dx, direction);
    if (!to) continue;
    const target = pos.board[to];
    if (target && target.side !== piece.side && target.side !== "n" && target.kind !== "king") {
      const move = makeMove(from, to, piece, { capture: true });
      if (coordinates(to).rank === (piece.side === "w" ? 10 : 1)) {
        moves.push(...promotionMoves(move));
      } else {
        moves.push(move);
      }
      continue;
    }
    if (!target && piece.side === pos.turn) {
      const ep = pos.epTargets.find((targetSquare) => targetSquare.square === to);
      if (ep) {
        moves.push(makeMove(from, to, piece, { capture: true, enPassant: ep.victim }));
      }
    }
  }
}

function isCheckFor(pos, side) {
  const kingSquare = Object.keys(pos.board).find(
    (square) => pos.board[square].side === side && pos.board[square].kind === "king",
  );
  if (!kingSquare) return true;
  return isSquareAttacked(pos, kingSquare, opposite(side));
}

function isSquareAttacked(pos, square, bySide) {
  for (const [from, piece] of Object.entries(pos.board)) {
    if (piece.side !== bySide || piece.kind === "trafficWarden" || frozenAt(pos, from, bySide)) {
      continue;
    }
    const moves = pseudoMoves(pos, from, true);
    if (moves.some((move) => move.to === square)) return true;
  }
  return false;
}

function castleMoves(pos, from, piece, moves) {
  if (piece.kind !== "king" || frozenAt(pos, from, piece.side)) return;
  const rank = piece.side === "w" ? 1 : 10;
  if (from !== `g${rank}` || isCheckFor(pos, piece.side)) return;

  const options = [
    {
      side: "queen",
      partnerSquare: `a${rank}`,
      partnerKind: "rook",
      to: `d${rank}`,
      partnerTo: `e${rank}`,
      between: ["b", "c", "d", "e", "f"].map((file) => `${file}${rank}`),
      transit: ["f", "e", "d"].map((file) => `${file}${rank}`),
    },
    {
      side: "king",
      partnerSquare: `i${rank}`,
      partnerKind: "andres",
      to: `i${rank}`,
      partnerTo: `h${rank}`,
      between: [`h${rank}`],
      transit: [`h${rank}`, `i${rank}`],
    },
  ];

  for (const option of options) {
    if (!pos.castle[piece.side][option.side]) continue;
    const partner = pos.board[option.partnerSquare];
    if (partner?.kind !== option.partnerKind || partner.side !== piece.side) continue;
    // both the King and the partner must be unfrozen before castling
    if (frozenAt(pos, option.partnerSquare)) continue;
    if (option.between.some((square) => pos.board[square])) continue;
    if (option.transit.some((square) => isSquareAttacked(pos, square, opposite(piece.side)))) {
      continue;
    }
    moves.push(
      makeMove(from, option.to, piece, {
        castle: option.side,
        partnerFrom: option.partnerSquare,
        partnerTo: option.partnerTo,
      }),
    );
  }
}

function pseudoMoves(pos, from, attacking = false) {
  const piece = pos.board[from];
  if (!piece || piece.side === "n") return [];
  const moves = [];

  if (piece.kind === "pawn") {
    addPawnMoves(pos, from, piece, moves, attacking);
    return moves;
  }
  if (piece.kind === "king") {
    addLeaps(pos, from, piece, KING_STEPS, moves, attacking);
    if (!attacking) castleMoves(pos, from, piece, moves);
    return moves;
  }
  if (piece.kind === "knight") {
    addLeaps(pos, from, piece, KNIGHT_STEPS, moves, attacking);
    return moves;
  }
  if (piece.kind === "fakeHorse") {
    addLeaps(pos, from, piece, CAMEL_STEPS, moves, attacking);
    return moves;
  }
  if (piece.kind === "duplantis") {
    addLeaps(pos, from, piece, ZEBRA_STEPS, moves, attacking);
    return moves;
  }
  if (piece.kind === "crab") {
    addLeaps(pos, from, piece, ROOK_DIRS, moves, attacking);
    return moves;
  }
  if (piece.kind === "cicada") {
    addLeaps(pos, from, piece, BISHOP_DIRS, moves, attacking);
    return moves;
  }
  if (piece.kind === "sumoGuy") {
    const offsets = [];
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dy = -2; dy <= 2; dy += 1) {
        if (dx || dy) offsets.push([dx, dy]);
      }
    }
    addLeaps(pos, from, piece, offsets, moves, attacking);
    return moves;
  }
  if (piece.kind === "ninja") {
    addRepeatedLeaps(pos, from, piece, moves, attacking);
    return moves;
  }
  if (piece.kind === "frog") {
    addHoppers(pos, from, piece, [...ROOK_DIRS, ...BISHOP_DIRS], moves, attacking);
    return moves;
  }
  if (piece.kind === "klezmerGuy") {
    addFlyingSlides(pos, from, piece, BISHOP_DIRS, moves, attacking);
    return moves;
  }
  if (piece.kind === "rook" || piece.kind === "andres") {
    addSlides(pos, from, piece, ROOK_DIRS, moves, attacking);
  }
  if (piece.kind === "bishop" || piece.kind === "leoXiv") {
    addSlides(pos, from, piece, BISHOP_DIRS, moves, attacking);
  }
  if (piece.kind === "queen" || piece.kind === "taxCollector" || piece.kind === "trafficWarden") {
    const cannotCapture = piece.kind === "trafficWarden";
    addSlides(pos, from, piece, ROOK_DIRS, moves, attacking, cannotCapture);
    addSlides(pos, from, piece, BISHOP_DIRS, moves, attacking, cannotCapture);
  }
  if (piece.kind === "andres" || piece.kind === "leoXiv" || piece.kind === "taxCollector") {
    addLeaps(pos, from, piece, KNIGHT_STEPS, moves, attacking);
  }
  return moves;
}

export function isCheck(pos, side = pos.turn) {
  return isCheckFor(pos, side);
}

export function applyMove(pos, move, options = {}) {
  const board = Object.fromEntries(
    Object.entries(pos.board).map(([square, piece]) => [square, { ...piece }]),
  );
  const piece = board[move.from];
  const capturedAt = move.enPassant || move.to;
  const captured = board[capturedAt];
  const couponPromotion =
    move.coupon &&
    pos.coupons[move.to] &&
    COUPON_KINDS.includes(options.couponPromotion)
      ? options.couponPromotion
      : null;
  delete board[move.from];
  if (move.enPassant) delete board[move.enPassant];

  const nextPiece = { ...piece, moved: true };
  if (move.promotion) nextPiece.kind = move.promotion;
  else if (couponPromotion) nextPiece.kind = couponPromotion;

  if (move.castle) {
    const partner = board[move.partnerFrom];
    delete board[move.partnerFrom];
    board[move.partnerTo] = { ...partner, moved: true };
  }
  board[move.to] = nextPiece;

  const castle = {
    w: { ...pos.castle.w },
    b: { ...pos.castle.b },
  };
  if (piece.kind === "king") {
    castle[piece.side].queen = false;
    castle[piece.side].king = false;
  }
  const rankFor = (side) => (side === "w" ? 1 : 10);
  if (piece.kind === "rook" && move.from === `a${rankFor(piece.side)}`) {
    castle[piece.side].queen = false;
  }
  if (piece.kind === "andres" && move.from === `i${rankFor(piece.side)}`) {
    castle[piece.side].king = false;
  }
  if (captured?.kind === "rook" && capturedAt === `a${rankFor(captured.side)}`) {
    castle[captured.side].queen = false;
  }
  if (captured?.kind === "andres" && capturedAt === `i${rankFor(captured.side)}`) {
    castle[captured.side].king = false;
  }

  const coupons = { ...pos.coupons };
  if (couponPromotion) coupons[move.to] = false;
  const pointFrom = coordinates(move.from);
  const pointTo = coordinates(move.to);
  const direction = piece.side === "w" ? 1 : -1;
  const epTargets = [];
  if (piece.kind === "pawn" && Math.abs(pointTo.rank - pointFrom.rank) > 1) {
    for (let rank = pointFrom.rank + direction; rank !== pointTo.rank; rank += direction) {
      epTargets.push({ square: `${FILES[pointFrom.file]}${rank}`, victim: move.to });
    }
  }

  return {
    board,
    turn: opposite(piece.side),
    epTargets,
    coupons,
    castle,
  };
}

export function legalMoves(pos, side = pos.turn) {
  const moves = [];
  for (const [from, piece] of Object.entries(pos.board)) {
    if (piece.side !== side || frozenAt(pos, from, side)) continue;
    for (const move of pseudoMoves(pos, from)) {
      const next = applyMove(pos, move);
      if (!isCheck(next, side)) moves.push(move);
    }
  }
  return moves;
}

export function movesFrom(pos, from) {
  const piece = pos.board[from];
  if (!piece || piece.side !== pos.turn || frozenAt(pos, from)) return [];
  return legalMoves(pos).filter((move) => move.from === from);
}

export function analyze(pos) {
  const moves = legalMoves(pos);
  const check = isCheck(pos);
  if (moves.length) return { type: "play", check, moves };
  return {
    type: check ? "mate" : "stalemate",
    check,
    moves,
    winner: opposite(pos.turn),
  };
}

export function notation(before, move, after, options = {}) {
  if (move.castle === "king") return withSuffix("C-K", after);
  if (move.castle === "queen") return withSuffix("C-Q", after);
  const piece = before.board[move.from];
  const glyph = PIECE_GLYPH[piece.kind];
  const prefix = piece.kind === "pawn" ? (move.capture ? move.from[0] : "") : `${glyph}${origin(before, move, piece)}`;
  const capture = move.capture ? "x" : "";
  const destination = `${move.to}${move.enPassant ? " e.p." : ""}`;
  const promotion = move.promotion
    ? `=${PIECE_GLYPH[move.promotion]}`
    : options.couponPromotion
      ? `(=${PIECE_GLYPH[options.couponPromotion]})`
      : "";
  return withSuffix(`${prefix}${capture}${destination}${promotion}`, after);
}

// a winning move is marked ‡ when the loser has no moves at all and # when the
// King is the reason, exactly as section 6.6 of the rulebook describes
function withSuffix(text, after) {
  const result = analyze(after);
  if (result.type === "mate") return `${text}#`;
  if (result.type === "stalemate") return `${text}‡`;
  return isCheck(after) ? `${text}+` : text;
}

// section 6.3: only identical pieces that can actually reach the same square
// need disambiguating, and the shortest unique form wins
function origin(before, move, piece) {
  const rivals = legalMoves(before).filter(
    (other) =>
      other.from !== move.from &&
      other.to === move.to &&
      before.board[other.from]?.kind === piece.kind &&
      before.board[other.from]?.side === piece.side,
  );
  if (!rivals.length) return "";

  const file = move.from[0];
  const rank = move.from.slice(1);
  if (!rivals.some((other) => other.from[0] === file)) return file;
  if (!rivals.some((other) => other.from.slice(1) === rank)) return rank;
  return move.from;
}

export function chooseBotMove(pos) {
  const moves = legalMoves(pos);
  if (!moves.length) return null;
  const ranked = moves.map((move) => {
    const captured = pos.board[move.enPassant || move.to];
    const next = applyMove(pos, move);
    const target = coordinates(move.to);
    const centerDistance = Math.abs(target.file - 5.5) + Math.abs(target.rank - 5.5);
    const score =
      (captured ? MATERIAL[captured.kind] * 2 : 0) +
      (move.promotion ? MATERIAL[move.promotion] - MATERIAL.pawn : 0) +
      (isCheck(next) ? 1.5 : 0) -
      centerDistance * 0.015 +
      Math.random() * 0.1;
    return { move, score };
  });
  ranked.sort((a, b) => b.score - a.score);
  const pool = ranked.slice(0, Math.min(4, ranked.length));
  return pool[Math.floor(Math.random() * pool.length)].move;
}
