# EIRCHESS - OFFICIAL MASTER RULEBOOK

**Version 1.9**
*A streamlined 12x10 fairy-chess variant.*

## 1. Board and starting position

Eirchess is played on 12 files, labelled a-l, and 10 ranks, labelled 1-10. White begins at Rank 1 and moves toward Rank 10. Black begins at Rank 10 and moves toward Rank 1.

Each player begins with **28 army pieces**: 12 pawns, 12 royal-rank pieces, and 4 vanguard pieces.

The royal rank is, from a through l:

| White Rank 1 | R | ~ | ! | B | * | Q | K | @ | T | ^ | B | R |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Piece | Rook | Ninja | Klezmer Guy | Bishop | Traffic Warden | Queen | King | Sumo Guy | Tax Collector | Frog | Bishop | Rook |

Black mirrors the rank on Rank 10.

The vanguard contains two Knights, one Duplantis and one Fake Horse per side:

| Rank | a | b | c | d | e | f | g | h | i | j | k | l |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| White Rank 2 | . | . | H | . | . | D | . | M | . | H | . | . |
| Black Rank 9 | . | . | h | . | . | d | . | m | . | h | . | . |

White pawns occupy Rank 3 and Black pawns occupy Rank 8. There are no neutral Dummies, Coupon Squares, Crab, Cicada, Andres "N", or Leo XIV pieces.

## 2. Starting S.P.L.A.T.

```text
rneb+qkotgbr/..h..d.m.h../pppppppppppp/............/............/............/............/PPPPPPPPPPPP/..H..D.M.H../R~!B*QK@T^BR
w2m KQkq z0 i0
```

## 3. Pawn movement

White pawns move toward increasing ranks. Black pawns move toward decreasing ranks.

- A pawn moves one square straight forward into an empty square.
- A pawn may move two squares straight forward only from its starting rank, and only if every square on the route is empty.
- Pawns cannot move three squares on their initial move.
- A pawn captures one square diagonally forward onto an enemy piece.
- En passant applies to a two-square pawn advance: the opponent may capture the advancing pawn onto the skipped square on the immediately following turn.
- Pawns promote only when they reach the back rank: White on Rank 10 and Black on Rank 1.

A pawn may promote to every remaining non-royal army piece: Tax Collector, Queen, Sumo Guy, Traffic Warden, Rook, Ninja, Klezmer Guy, Frog, Bishop, Fake Horse, Duplantis, or Knight. A player may also have multiple copies of promoted pieces.

## 4. Castling

Castling is written C-K or C-Q. Castling is allowed only if the King and chosen rook have not moved, the King is not in check, every transit square is safe, and every square needed for castling is clear.

Queenside castling pairs the King with the a-file rook:

- White: King g1 to d1; rook a1 to e1.
- Black: King g10 to d10; rook a10 to e10.

Kingside castling pairs the King with the l-file rook:

- White: King g1 to j1; rook l1 to i1.
- Black: King g10 to j10; rook l10 to i10.

Both the King and its rook must be unfrozen.

## 5. General movement

Sliding pieces cannot pass through occupied squares. Leapers ignore intervening pieces. Hoppers jump hurdles as described by their individual rules.

The following pieces remain in the streamlined ruleset:

| Piece | Glyph | Movement |
|---|---|---|
| King | K/k | One square in any direction |
| Queen | Q/q | Any distance orthogonally or diagonally |
| Rook | R/r | Any distance orthogonally |
| Bishop | B/b | Any distance diagonally |
| Knight | H/h | 2x1 leap |
| Ninja | ~ / n | Repeated Knight vector until blocked |
| Fake Horse | M/m | 3x1 leap |
| Duplantis | D/d | 3x2 leap |
| Sumo Guy | @ / o | Any square within five-by-five excluding its origin |
| Frog | ^ / g | Hops over the first hurdle and lands beyond it |
| Klezmer Guy | ! / e | Hops one diagonal hurdle, then slides |
| Traffic Warden | * / + | Queen-line movement, cannot capture |
| Tax Collector | T/t | Queen movement and Knight leaps |
| Pawn | P/p | Forward movement and diagonal capture |

The King is never captured. A move that leaves or exposes its own King to attack is illegal.

## 6. Traffic Warden

The Traffic Warden slides like a queen but cannot capture. It freezes every opposing army piece in its eight neighboring squares. A frozen piece cannot move, capture, attack, or give check, but remains on the board and blocks sliding movement.

If a frozen Traffic Warden is adjacent to an opposing Traffic Warden, it freezes nothing beyond holding the opposing Warden. Frozen pieces cannot serve as active hopper hurdles.

## 7. Victory

Checkmate wins. A side with no legal moves while not in check also loses by immobilization. Draws are by agreement only.
