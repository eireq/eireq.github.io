export const FILES = "abcdefghijkl";
export const PROMOTION_KINDS = [
  "amazon",
  "queen",
  "chancellor",
  "prince",
  "archbishop",
  "immobilizer",
  "rook",
  "nightrider",
  "catapult",
  "grasshopper",
  "bishop",
  "knight",
  "camel",
  "zebra",
  "wazir",
  "ferz",
];
export const COUPON_KINDS = ["knight", "camel", "zebra", "wazir", "ferz"];
export const PIECE_GLYPH = {
  amazon: "$",
  queen: "Q",
  chancellor: "&",
  prince: "@",
  archbishop: "%",
  immobilizer: "*",
  rook: "R",
  nightrider: "~",
  catapult: "!",
  grasshopper: "^",
  bishop: "B",
  knight: "H",
  camel: "L",
  zebra: "Z",
  wazir: "W",
  ferz: "F",
  pawn: "",
  king: "K",
  dummy: "D",
};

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
  ferz: 1.5,
  wazir: 1.5,
  zebra: 2,
  camel: 2.5,
  knight: 3,
  bishop: 3,
  grasshopper: 4,
  catapult: 4.75,
  rook: 5,
  nightrider: 5,
  immobilizer: 6.5,
  archbishop: 6.75,
  prince: 7.75,
  chancellor: 8.75,
  queen: 9,
  amazon: 12.5,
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

export function startPosition() {
  const board = {};
  const back = [
    ["rook", "R", "r"],
    ["nightrider", "~", "n"],
    ["catapult", "!", "i"],
    ["archbishop", "%", "a"],
    ["immobilizer", "*", "+"],
    ["queen", "Q", "q"],
    ["king", "K", "k"],
    ["prince", "@", "o"],
    ["chancellor", "&", "c"],
    ["grasshopper", "^", "g"],
    ["bishop", "B", "b"],
    ["amazon", "$", "s"],
  ];

  for (let file = 0; file < FILES.length; file += 1) {
    const [kind] = back[file];
    place(board, `${FILES[file]}1`, kind, "w");
    place(board, `${FILES[file]}10`, kind, "b");
    place(board, `${FILES[file]}3`, "pawn", "w");
    place(board, `${FILES[file]}8`, "pawn", "b");
  }

  for (const [file, kind] of [
    ["b", "wazir"],
    ["e", "camel"],
    ["h", "zebra"],
    ["k", "ferz"],
  ]) {
    place(board, `${file}2`, kind, "w");
    place(board, `${file}9`, kind, "b");
  }
  for (const square of ["a2", "l2", "a9", "l9"]) {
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
    if (piece?.kind !== "immobilizer" || piece.side === side) continue;
    // immobilizers freeze each other even when one of them is frozen, but a
    // frozen immobilizer holds nothing else
    if (pos.board[square].kind === "immobilizer" || state.unfrozen.has(neighbor)) return true;
  }
  return false;
}

// v1.6: "an Immobilizer that is frozen does not freeze other pieces". an
// Immobilizer is frozen when an opposing one sits next to it, so the only
// Immobilizers that freeze anything beyond their own rival are the unfrozen
// ones. positions are plain objects that are replaced on every move, so the
// answer is cached per position.
const freezeCache = new WeakMap();

function freezeState(pos) {
  const cached = freezeCache.get(pos);
  if (cached) return cached;

  const immobilizers = Object.keys(pos.board).filter(
    (square) => pos.board[square].kind === "immobilizer",
  );
  const unfrozen = new Set();
  for (const square of immobilizers) {
    const point = coordinates(square);
    const held = KING_STEPS.some(([dx, dy]) => {
      const neighbor = squareAt(point.file + dx, point.rank + dy);
      const piece = neighbor && pos.board[neighbor];
      return piece?.kind === "immobilizer" && piece.side !== pos.board[square].side;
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

function addNightrider(pos, from, piece, moves, attacking) {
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

function addHoppers(pos, from, piece, directions, moves, attacking, infinite) {
  for (const [dx, dy] of directions) {
    let hurdle = step(from, dx, dy);
    while (hurdle && !pos.board[hurdle]) hurdle = step(hurdle, dx, dy);
    if (!hurdle) continue;
    // a frozen piece is still an obstacle but cannot serve as an active hurdle
    if (frozenAt(pos, hurdle)) continue;

    let to = step(hurdle, dx, dy);
    if (!infinite) {
      if (to && canLand(pos, piece.side, to, attacking, false)) {
        moves.push(makeMove(from, to, piece, { capture: Boolean(pos.board[to]) }));
      }
      continue;
    }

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
    if (piece.side !== bySide || piece.kind === "immobilizer" || frozenAt(pos, from, bySide)) {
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
      partnerKind: "chancellor",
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
  if (piece.kind === "camel") {
    addLeaps(pos, from, piece, CAMEL_STEPS, moves, attacking);
    return moves;
  }
  if (piece.kind === "zebra") {
    addLeaps(pos, from, piece, ZEBRA_STEPS, moves, attacking);
    return moves;
  }
  if (piece.kind === "wazir") {
    addLeaps(pos, from, piece, ROOK_DIRS, moves, attacking);
    return moves;
  }
  if (piece.kind === "ferz") {
    addLeaps(pos, from, piece, BISHOP_DIRS, moves, attacking);
    return moves;
  }
  if (piece.kind === "prince") {
    const offsets = [];
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dy = -2; dy <= 2; dy += 1) {
        if (dx || dy) offsets.push([dx, dy]);
      }
    }
    addLeaps(pos, from, piece, offsets, moves, attacking);
    return moves;
  }
  if (piece.kind === "nightrider") {
    addNightrider(pos, from, piece, moves, attacking);
    return moves;
  }
  if (piece.kind === "grasshopper") {
    addHoppers(pos, from, piece, [...ROOK_DIRS, ...BISHOP_DIRS], moves, attacking, false);
    return moves;
  }
  if (piece.kind === "catapult") {
    addHoppers(pos, from, piece, BISHOP_DIRS, moves, attacking, true);
    return moves;
  }
  if (piece.kind === "rook" || piece.kind === "chancellor") {
    addSlides(pos, from, piece, ROOK_DIRS, moves, attacking, piece.kind === "immobilizer");
  }
  if (piece.kind === "bishop" || piece.kind === "archbishop") {
    addSlides(pos, from, piece, BISHOP_DIRS, moves, attacking, piece.kind === "immobilizer");
  }
  if (piece.kind === "queen" || piece.kind === "amazon" || piece.kind === "immobilizer") {
    const cannotCapture = piece.kind === "immobilizer";
    addSlides(pos, from, piece, ROOK_DIRS, moves, attacking, cannotCapture);
    addSlides(pos, from, piece, BISHOP_DIRS, moves, attacking, cannotCapture);
  }
  if (piece.kind === "chancellor" || piece.kind === "archbishop" || piece.kind === "amazon") {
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
  if (piece.kind === "chancellor" && move.from === `i${rankFor(piece.side)}`) {
    castle[piece.side].king = false;
  }
  if (captured?.kind === "rook" && capturedAt === `a${rankFor(captured.side)}`) {
    castle[captured.side].queen = false;
  }
  if (
    captured?.kind === "chancellor" &&
    capturedAt === `i${rankFor(captured.side)}`
  ) {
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
