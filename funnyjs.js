import { Chess } from 'chess.js';

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

// Note: chess.js board() array goes from Rank 8 (row 0) down to Rank 1 (row 7).
// Tables below are oriented from White's perspective (Rank 8 at top, Rank 1 at bottom).
const PAWN_BAD_PST = [
  [ 0, 0, 0, 0, 0, 0, 0, 0], // Rank 8
  [10, 5, 0, -10, -10, 0, 5, 10], // Rank 7 (Avoid promotion!)
  [25, 10, -5, -25, -25, -5, 10, 25], // Rank 6
  [30, 15, -10, -30, -30, -10, 15, 30], // Rank 5
  [30, 15, -10, -30, -30, -10, 15, 30], // Rank 4 (Hate controlling center)
  [25, 10, -5, -25, -25, -5, 10, 25], // Rank 3
  [20, 10, 0, -20, -20, 0, 10, 20], // Rank 2 (Keep center pawns home)
  [ 0, 0, 0, 0, 0, 0, 0, 0] // Rank 1
];

const KNIGHT_BAD_PST = [,
 ,
  [30, 0, -15, -20, -20, -15, 0, 30],
  [30, 0, -20, -30, -30, -20, 0, 30],
  [30, 0, -20, -30, -30, -20, 0, 30],
  [30, 0, -15, -20, -20, -15, 0, 30],
,
  [50, 40, 30, 30, 30, 30, 40, 50]
];

const BISHOP_BAD_PST = [,
 ,
  [20, 0, -10, -15, -15, -10, 0, 20],
  [20, 0, -15, -20, -20, -15, 0, 20],
  [20, 0, -15, -20, -20, -15, 0, 20],
  [20, 0, -10, -15, -15, -10, 0, 20],
,
  [30, 20, 20, 20, 20, 20, 20, 30]
];

const ROOK_BAD_PST = [
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [-15, -20, -20, -20, -20, -20, -20, -15],
  [ 10, 5, 0, 0, 0, 0, 5, 10],
  [ 5, 0, 0, 0, 0, 0, 0, 5],
  [ 5, 0, 0, 0, 0, 0, 0, 5],
  [ 10, 5, 0, 0, 0, 0, 5, 10],
  [ 15, 10, 5, 0, 0, 5, 10, 15],
  [ 20, 15, 10, -10, -10, 10, 15, 20]
];

const QUEEN_BAD_PST = [,
 ,
  [20, 5, -10, -10, -10, -10, 5, 20],
  [20, 5, -10, -20, -20, -10, 5, 20],
  [20, 5, -10, -20, -20, -10, 5, 20],
  [20, 5, -10, -10, -10, -10, 5, 20],
,
  [30, 20, 20, 25, 20, 20, 20, 30]
];

const KING_CENTER_PST = [
  [ 0, 0, 0, 0, 0, 0, 0, 0],
,
 ,
 , // Rank 5 (Center sprint), // Rank 4 (Center sprint),
 ,
  [ 0, 0, 0, 0, 0, 0, 0, 0]
];

const PSTS = {
  p: PAWN_BAD_PST,
  n: KNIGHT_BAD_PST,
  b: BISHOP_BAD_PST,
  r: ROOK_BAD_PST,
  q: QUEEN_BAD_PST,
  k: KING_CENTER_PST
};

export function evaluateInverted(game, botColor = 'b') {
  if (game.isCheckmate()) {
    // If it's the bot's turn, the bot got checkmated -> HUGE positive score!
    return game.turn() === botColor ? 99999 : -99999;
  }
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition()) {
    return -500;
  }

  let score = 0;
  const board = game.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const val = PIECE_VALUES[piece.type];
      // Mirror row for Black so rank 8 maps to White's rank 1 perspective
      const pstRow = piece.color === 'w' ? r : 7 - r;
      const pstVal = PSTS[piece.type]?.[pstRow]?.[c] ?? 0;

      if (piece.color === botColor) {
        score -= val;
        score += pstVal;
      } else {
        score += val;
        score -= pstVal;
      }
    }
  }
  return score;
}

function minimax(game, depth, alpha, beta, isBotTurn, botColor) {
  if (depth === 0 || game.isGameOver()) {
    return evaluateInverted(game, botColor);
  }

  const moves = game.moves();

  if (isBotTurn) {
    let maxEval = -Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, false, botColor);
      game.undo();
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, true, botColor);
      game.undo();
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getWorstMove(fen, depth = 3) {
  const game = new Chess(fen);
  const botColor = game.turn();
  const moves = game.moves();
  if (moves.length === 0) return null;

  let bestMove = moves[0];
  let maxEval = -Infinity;
  let alpha = -Infinity;
  let beta = Infinity;

  for (const move of moves) {
    game.move(move);
    const ev = minimax(game, depth - 1, alpha, beta, false, botColor);
    game.undo();
    if (ev > maxEval) {
      maxEval = ev;
      bestMove = move;
    }
    alpha = Math.max(alpha, ev);
  }

  return bestMove;
}