# EIRCHESS - OFFICIAL RULEBOOK

**Version 2.1**
*The 12 x 10 grand fairy-chess ruleset.*

## 1. Game and board

Eirchess is a two-player, turn-based chess variant played on a 12-file by 10-rank board. Files are labelled **a through l** from the White player's left. Ranks are numbered **1 through 10**. White moves from Rank 1 toward Rank 10. Black moves from Rank 10 toward Rank 1.

Each side begins with **28 army pieces**:

- 12 Pawns
- 12 pieces on the royal rank
- 4 Vanguard pieces

The board is clear of neutral pieces and special square types. The rulebook's diagram conventions use `.` for an empty square and each side's S.P.L.A.T. glyph for a piece.

## 2. Starting position

The White royal rank is placed on Rank 1, and Black's corresponding royal rank is placed on Rank 10:

| File | a | b | c | d | e | f | g | h | i | j | k | l |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| White Rank 1 | R | ~ | ! | B | * | Q | K | @ | T | ^ | B | R |
| Black Rank 10 | r | n | e | b | + | q | k | o | t | g | b | r |

The Vanguard is placed on Ranks 2 and 9:

| File | a | b | c | d | e | f | g | h | i | j | k | l |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| White Rank 2 | . | . | H | . | . | D | . | M | . | H | . | . |
| Black Rank 9 | . | . | h | . | . | d | . | m | . | h | . | . |

The Pawns occupy Rank 3 for White and Rank 8 for Black.

### Starting S.P.L.A.T.

```text
== eirchess : splat v1.5 ==
10 :: r n e b + q k o t g b r ::
09 :: . . h . . d . m . h . . ::
08 :: p p p p p p p p p p p p ::
07 :: . . . . . . . . . . . . ::
06 :: . . . . . . . . . . . . ::
05 :: . . . . . . . . . . . . ::
04 :: . . . . . . . . . . . . ::
03 :: P P P P P P P P P P P P ::
02 :: . . H . . D . M . H . . ::
01 :: R ~ ! B * Q K @ T ^ B R ::
    a b c d e f g h i j k l
== w2m KQkq z0 i0 ==
```

White always moves first.

## 3. Piece glyphs

The glyph table is used in S.P.L.A.T., board notation, and move notation.

| Piece | White | Black | Primary movement |
|---|---|---|---|
| King | K | k | One square in any direction |
| Queen | Q | q | Any distance orthogonally or diagonally |
| Rook | R | r | Any distance orthogonally |
| Bishop | B | b | Any distance diagonally |
| Knight | H | h | Two by one leap |
| Ninja | ~ | n | Repeated Knight vector |
| Fake Horse | M | m | Three by one leap |
| Duplantis | D | d | Three by two leap |
| Sumo Guy | @ | o | One step to any square within 2 files and 2 ranks |
| Frog | ^ | g | First hurdle, then one square beyond it |
| Klezmer Guy | ! | e | One diagonal hurdle, then a diagonal slide |
| Traffic Warden | * | + | Queen-line slide; does not capture |
| Tax Collector | T | t | Queen-line slide plus Knight leap |
| Pawn | P | p | Forward; diagonal capture |

## 4. Movement foundations

A move is legal only if the moving piece belongs to the side to move, the destination is inside the board, the moving piece is not Frozen, and the move does not leave or expose that side's King to attack.

### Sliding

A Rook, Bishop, Queen, Tax Collector, Klezmer Guy, Frog, or Traffic Warden stops at an occupied square.

- A sliding piece may move through empty squares.
- It may not pass through a piece of either side.
- It may capture the first enemy square it reaches unless the piece's own rules prohibit capture.
- It may not move onto a friendly piece.

### Leaping

A Knight, Ninja, Fake Horse, Duplantis, Sumo Guy, and King ignore intervening pieces. A leap can capture only its destination; it does not displace pieces along the route.

### Capturing

Capturing removes the enemy piece on the destination square. A capturing move is recorded with `x` in move notation. The King is never captured; instead, the game ends with checkmate or immobilization.

### Frozen pieces

An opposing Traffic Warden freezes every enemy army piece in one of its eight neighbouring squares. Frozen pieces cannot move, capture, attack, give check, or serve as an active hopper hurdle. They remain on the board and still block movement and occupied-square routes.

If two Traffic Wardens oppose each other in adjacent squares, both are Frozen and neither freezes any other piece. A Frozen Traffic Warden is a rival or blocker, but it is not an active freezing piece.

The frozen test is applied to:

- ordinary moves
- attacks used to determine check
- castling
- hopper hurdles

## 5. Pawns

White Pawns move toward increasing ranks. Black Pawns move toward decreasing ranks.

### Pawn moves

- A Pawn may move one square straight forward if that square is empty.
- On its first move from Rank 3 for White or Rank 8 for Black, a Pawn may move two squares straight forward. Both squares must be empty.
- The Pawn cannot move two squares from any later position, and cannot jump over a piece on the skipped square.
- A Pawn captures one square diagonally forward onto an enemy piece. It does not capture by moving straight forward.
- Pawns cannot move or capture onto an enemy King.

### En passant

After a Pawn advances two squares, the opponent may capture it *en passant* if that opponent has an adjacent Pawn on the fourth rank from the advancing side. The capture is made diagonally forward onto the square the advancing Pawn skipped. En passant is available only on the immediately following turn.

### Promotion

A Pawn promotes when it reaches the back rank: Rank 10 for White and Rank 1 for Black. At the destination, the player replaces it with one of the following pieces:

**Tax Collector, Queen, Sumo Guy, Traffic Warden, Rook, Ninja, Klezmer Guy, Frog, Bishop, Fake Horse, Duplantis, or Knight.**

Promotion cannot create a second King or a Pawn. A player may have multiple pieces of one promoted kind.

## 6. Individual pieces

### King

The King moves one square in any direction. It may capture an enemy piece normally but may never move onto or through an attacked square.

The King is not captured. A side is in check when an enemy piece attacks the King. A move that leaves or exposes the player's own King to attack is illegal.

### Queen

The Queen slides any distance horizontally, vertically, or diagonally. It cannot pass through occupied squares.

### Rook

The Rook slides any distance horizontally or vertically. It cannot pass through occupied squares.

### Bishop

The Bishop slides any distance diagonally. It cannot pass through occupied squares.

### Knight

The Knight leaps **two files and one rank**, or **one file and two ranks**. Its destination may be empty or contain an enemy piece. Intervening pieces do not affect it.

### Ninja

The Ninja uses the Knight vector in a chosen direction, but may repeat that vector in a straight line. Each repeated landing square must be empty. It may capture an enemy only on the first occupied destination reached in that direction.

For example, a Ninja can repeatedly leap Knight-shaped while continuing along the same vector. It cannot turn to another vector during the move.

### Fake Horse

The Fake Horse leaps **three files and one rank** in a Camel-shaped move. It ignores intervening pieces and may capture on the destination.

### Duplantis

The Duplantis leaps **three files and two ranks** in a Zebra-shaped move. It ignores intervening pieces and may capture on the destination.

### Sumo Guy

The Sumo Guy may move to any square within **five files by five ranks**, excluding its origin. This includes a two-file, two-rank area around it. It ignores intervening pieces. It may not move onto a friendly piece and may capture an enemy on the destination.

### Frog

The Frog moves in any Rook or Bishop direction. It seeks the nearest occupied square in that direction and jumps over that square. The only landing square is the square immediately beyond the hurdle.

- There must be a hurdle.
- The hurdle may belong to either side.
- A Frozen piece cannot be an active hurdle.
- The landing square must be empty or contain an enemy piece.
- The Frog never lands farther than one square beyond the first hurdle.

### Klezmer Guy

The Klezmer Guy moves along a diagonal. It seeks one occupied diagonal square and jumps over that square. From the square beyond it, it may continue sliding in the same diagonal direction for any distance.

The hurdle may belong to either side. A Frozen piece cannot be an active hurdle. The Klezmer Guy may capture the first enemy encountered during the slide.

### Traffic Warden

The Traffic Warden slides like a Queen, horizontally, vertically, or diagonally, but **cannot capture**.

In addition, it freezes every opposing army piece in one of the eight squares adjacent to it. The Frozen effect is directional: only enemy pieces are frozen. The Warden's own side is unaffected.

A frozen piece is not removed and still occupies a blocker. It cannot serve as an active Frog or Klezmer Guy hurdle.

### Tax Collector

The Tax Collector combines Queen-line movement with Knight leaps. It slides in every Rook and Bishop direction and also makes the eight two-by-one Knight leaps. It can capture in both forms.

## 7. Castling

Castling is a special King move written **C-K** or **C-Q**.

The King begins on g1 or g10 and each side's castling partners are the Rooks on a1/l1 or a10/l10.

| Castling | King move | Rook move |
|---|---|---|
| C-Q, White | g1 to d1 | a1 to e1 |
| C-K, White | g1 to j1 | l1 to i1 |
| C-Q, Black | g10 to d10 | a10 to e10 |
| C-K, Black | g10 to j10 | l10 to i10 |

Castling is allowed only when all of the following are true:

- The King and the chosen Rook have never moved.
- The King is not currently in check.
- The King is unfrozen.
- The chosen Rook is unfrozen.
- The King cannot transit through or land on a square attacked by the opponent.
- Every square the King crosses and every square needed for the partner placement is clear.
- The chosen Rook is still on its original corner square.

Queenside castling pairs the King with the a-file Rook. Kingside castling pairs the King with the l-file Rook.

## 8. Checks and King safety

The King is in check if an enemy piece attacks its square under that piece's actual movement rules. Frozen pieces do not attack. A Traffic Warden never gives check by freezing.

A player in check must make a move that removes the attack. The following are illegal:

- Moving to a square attacked by the opponent
- Leaving the King exposed to a sliding line
- Capturing or blocking a piece in a way that does not remove check
- Castling through or out of a check

Two Kings may never occupy adjacent squares.

## 9. Ending the game

### Checkmate

A player is checkmated when the King is in check and the player has no legal move. The other side wins. Checkmate move notation ends with `#`.

### Immobilization

Immobilization occurs when a player has no legal move but is **not** in check. The other side wins. This is a win, not a draw. Immobilization move notation ends with `‡`.

### Draw

A game is drawn in four ways.

**By agreement.** Either player may offer a draw and the other may accept or decline. If accepted, the game is recorded as a draw. In a game played on one screen, the offer and the acceptance are the same button. Giving up is a resignation and is not a draw.

**By threefold repetition.** The same position may not be played a third time without a way out. When a position has stood on the board three times, either player may claim a draw with the claim button. The claim is checked against the board: a claim on a position that has not really repeated three times is ignored. A position is the same when the pieces stand on the same squares, the same side is to move, the castling rights are the same, and the same en passant capture is available. An en passant square counts only while the capture can actually be played, and the move counter is not part of a position.

**By fivefold repetition.** The same position standing on the board five times ends the game at once, as a draw, with no claim needed.

**By the fifty-move rule.** Fifty moves by each side — one hundred plies — with no capture and no pawn move ends the game at once, as a draw. Any capture or any pawn move restarts the count, including a capture that promotes.

**By insufficient material.** When only the two Kings are left, no series of legal moves can deliver mate, so the game is a draw at once. Any other piece on the board keeps the game alive, even a Traffic Warden, which cannot capture but can still give check.

In online play a flag fall is a loss for the side whose clock ran out, except when only the two Kings are left: then the game is a draw. In a game played on one screen there is no clock.

## 10. Algebraic move notation

Write each move using the moving piece's uppercase primary glyph, regardless of colour, followed by its destination square. Files are lowercase and ranks are `1`–`10`. Pawns omit a piece prefix.

Examples:

- `Qf4` — Queen to f4.
- `@h6` — Sumo Guy to h6.
- `~c8` — Ninja to c8.
- `Hj5` — Knight to j5.
- `d6` — Pawn to d6.

### Captures

Use `x` before the destination:

- `Qxf5`
- `Hxe6`
- `exd5` — Pawn from file e captures on d5.

### Disambiguation

If two identical pieces can reach the same destination, add the origin file, origin rank or full origin square immediately after the piece glyph. Use the shortest form that uniquely identifies the mover.

- `Hbf4` — Knight from file b to f4.
- `H2f4` — Knight from Rank 2 to f4.
- `Hb2f4` — Knight from b2 to f4.

### En passant

Use ordinary pawn-capture notation followed by `e.p.`:

- `exd5 e.p.`
- `exd4 e.p.`

### Promotion

Use `=` followed by the promoted piece glyph:

- `f10=T` — Pawn promotes to Tax Collector.
- `e1=H` — Pawn promotes to Knight.

### Castling

- `C-K` — kingside castling.
- `C-Q` — queenside castling.

### Check and wins

| Suffix | Meaning |
|---|---|
| `+` | Check |
| `#` | Checkmate |
| `‡` | Immobilization victory |

Examples: `Qf7+`, `Rxf10#`, `*f9‡`.

## 11. S.P.L.A.T. v1.5 board-state format

S.P.L.A.T. means **Sovereign Pictorial Ledger of Absurd Tactics**. It records the board and the state needed to resume a game.

### Board glyphs

Use the colour-specific glyphs in Section 3. `.` represents an empty square. `#` and `‡` are move suffixes only; they are not board glyphs.

### Multi-line format

A multi-line position has a header, ten rank rows, a file-coordinate line and a footer. Ranks are listed from 10 down to 1. Each row has exactly twelve cells.

```text
== eirchess : splat v1.5 ==
10 :: [12 cells] ::
09 :: [12 cells] ::
08 :: [12 cells] ::
07 :: [12 cells] ::
06 :: [12 cells] ::
05 :: [12 cells] ::
04 :: [12 cells] ::
03 :: [12 cells] ::
02 :: [12 cells] ::
01 :: [12 cells] ::
    a b c d e f g h i j k l
== [turn] [castling] [en-passant] [ice] ==
```

### Compact format

The compact format contains ten slash-separated rank strings, each exactly twelve glyphs long, followed by the four-field footer:

```text
== eirchess : splat v1.5 == rneb+qkotgbr/..h..d.m.h../pppppppppppp/............/............/............/............/PPPPPPPPPPPP/..H..D.M.H../R~!B*QK@T^BR == w2m KQkq z0 i0 ==
```

Do not insert spaces inside a rank string. The ten rank strings are separated by `/`.

### Footer fields

The footer has four fields in a fixed order:

`[turn] [castling] [en-passant] [ice]`

**Turn**

- `w2m` — White to move.
- `b2m` — Black to move.

**Castling**

- `KQkq` — all four rights remain.
- `-` — no rights remain.
- Any remaining subset is written in the standard `KQkq` order.

**En passant**

- `z0` — no en-passant target.
- `z:d4` — one target square.

The target is available only on the immediately following opposing turn and must match the preceding two-square Pawn advance.

**Ice**

- `i0` — no frozen pieces.
- `i:He5,pf6` — the White Knight on e5 and Black Pawn on f6 are frozen.

List each frozen piece using its colour-specific glyph and square, separated by commas. Recalculate this field whenever a move or capture changes Traffic Warden adjacency.

This format contains no move counter. A position has ten ranks of twelve cells each; the starting position has 28 pieces per side, castling rights `KQkq`, no en-passant target and no frozen pieces.
