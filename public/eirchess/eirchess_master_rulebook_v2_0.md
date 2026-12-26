# EIRCHESS - OFFICIAL MASTER RULEBOOK

<<<<<<< HEAD:public/eirchess/eirchess_master_rulebook_v2_0.md
**Version 2.0**  
*A 12×10 grand fairy-chess variant featuring the Sumo Guy, Klezmer Guy, Coupon Squares, Traffic Warden and S.P.L.A.T. notation.*

<details>
<summary><strong>table of contents</strong> — click to expand or collapse</summary>

1. [Board and starting position](#1-board-and-starting-position)
   - [The board](#11-the-board)
   - [Army composition](#12-army-composition)
   - [Deployment](#13-deployment)
   - [Starting position in S.P.L.A.T.](#14-starting-position-in-splat)
   - [General movement rules](#15-general-movement-rules)
   - [Kings and attacked squares](#16-kings-and-attacked-squares)
2. [Pawns, promotions and Coupons](#2-pawns-promotions-and-coupons)
   - [Pawn movement](#21-pawn-movement)
   - [En passant (Zoom capture)](#22-en-passant-zoom-capture)
   - [Back-rank promotion](#23-back-rank-promotion)
   - [Coupon Squares](#24-coupon-squares)
3. [Traffic Warden and victory](#3-traffic-warden-and-victory)
   - [Traffic Warden freezing](#31-traffic-warden-freezing)
   - [Check](#32-check)
   - [Checkmate](#33-checkmate)
   - [Immobilization victory](#34-immobilization-victory)
   - [Draws and resignation](#35-draws-and-resignation)
4. [Piece roster and movement](#4-piece-roster-and-movement)
   - [Movement terms](#41-movement-terms)
   - [Individual pieces](#43-tax-collector) (Tax Collector through Dummy, Sections 4.3–4.20)
5. [Castling](#5-castling)
   - [General conditions](#51-general-conditions)
   - [Queenside castling](#52-queenside-castling)
   - [Kingside Royal Escort](#53-kingside-royal-escort)
   - [Castling notation and rights](#54-castling-notation-and-rights)
6. [Move notation](#6-move-notation)
   - [Basic moves](#61-basic-moves)
   - [Captures](#62-captures)
   - [Disambiguation](#63-disambiguation)
   - [En passant](#64-en-passant)
   - [Promotion](#65-promotion)
   - [Check and wins](#66-check-and-wins)
7. [S.P.L.A.T. v1.5 board-state format](#7-splat-v15-board-state-format)
   - [Board glyphs](#71-board-glyphs)
   - [Multi-line format](#72-multi-line-format)
   - [Compact format](#73-compact-format)
   - [Footer fields](#74-footer-fields)
   - [Starting-position validation](#75-starting-position-validation)
8. [Worked examples](#8-worked-examples)
   - [Coupon promotion](#81-coupon-promotion)
   - [En passant](#82-en-passant)
   - [Castling](#83-castling)
   - [Traffic Warden example](#84-traffic-warden-example)
   - [Klezmer Guy example](#85-klezmer-guy-example)
9. [Material values and balance](#9-material-values-and-balance)

</details>

---
=======
**Version 1.9**
*A streamlined 12x10 fairy-chess variant.*
>>>>>>> dfd84b0943774ee6524a2cf31b432f3dc75f9d93:public/eirchess/eirchess_master_rulebook_v1_9.md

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

<<<<<<< HEAD:public/eirchess/eirchess_master_rulebook_v2_0.md
1. A piece cannot land on a square occupied by a friendly piece or a Dummy.
2. A piece captures an enemy piece by landing on its square. The captured piece is removed.
3. A piece may not make a move that leaves its own King in check.
4. Sliding pieces cannot pass through occupied squares. A flyer ignores this rule and passes over anything.
5. Leapers ignore intervening pieces.
6. Hoppers follow their individual hurdle and landing rules.
7. Frozen pieces remain on the board and continue to block sliding paths. They may be captured by an enemy piece in the normal way, unless the capturing piece is itself frozen.
=======
- A pawn moves one square straight forward into an empty square.
- A pawn may move two squares straight forward only from its starting rank, and only if every square on the route is empty.
- Pawns cannot move three squares on their initial move.
- A pawn captures one square diagonally forward onto an enemy piece.
- En passant applies to a two-square pawn advance: the opponent may capture the advancing pawn onto the skipped square on the immediately following turn.
- Pawns promote only when they reach the back rank: White on Rank 10 and Black on Rank 1.
>>>>>>> dfd84b0943774ee6524a2cf31b432f3dc75f9d93:public/eirchess/eirchess_master_rulebook_v1_9.md

A pawn may promote to every remaining non-royal army piece: Tax Collector, Queen, Sumo Guy, Traffic Warden, Rook, Ninja, Klezmer Guy, Frog, Bishop, Fake Horse, Duplantis, or Knight. A player may also have multiple copies of promoted pieces.

## 4. Castling

Castling is written C-K or C-Q. Castling is allowed only if the King and chosen rook have not moved, the King is not in check, every transit square is safe, and every square needed for castling is clear.

Queenside castling pairs the King with the a-file rook:

- White: King g1 to d1; rook a1 to e1.
- Black: King g10 to d10; rook a10 to e10.

<<<<<<< HEAD:public/eirchess/eirchess_master_rulebook_v2_0.md
A flyer attacks every square on its lines that it could legally land on, ignoring whatever stands between. A Klezmer Guy attacks straight through a wall of pieces.

---
=======
Kingside castling pairs the King with the l-file rook:
>>>>>>> dfd84b0943774ee6524a2cf31b432f3dc75f9d93:public/eirchess/eirchess_master_rulebook_v1_9.md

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

<<<<<<< HEAD:public/eirchess/eirchess_master_rulebook_v2_0.md
A White pawn reaching Rank 10 or a Black pawn reaching Rank 1 must promote as part of that move. It may become any army piece except a King or Dummy:

Tax Collector, Queen, Andrés “N”, Sumo Guy, Leo XIV, Traffic Warden, Rook, Ninja, Klezmer Guy, Frog, Bishop, Knight, Cicada, Fake Horse, Duplantis or Crab.

A player may have multiple promoted copies of a piece. Promotion is not limited by the number of pieces in the initial setup; a suitable marker or substitute piece may be used if a physical set lacks the required piece.

### 2.4 Coupon Squares

The two Coupons are located at **f5** and **g6**.

When a pawn ends its move on an unclaimed Coupon, its player may either:

- Accept the Coupon and immediately promote the pawn to a Knight (H), Fake Horse (M), Duplantis (D), Crab (C) or Cicada (I); or
- Decline it, leaving the pawn on the square and the Coupon unclaimed.

When accepted, the pawn is replaced by the chosen piece and that Coupon is permanently consumed. A consumed Coupon can never be claimed again, even if the promoted piece later moves or is captured.

Coupon terrain remains underneath a piece occupying its square. The board displays the occupying piece; the footer records whether the Coupon beneath it is unclaimed or consumed.

A pawn cannot reach a far-rank Coupon in the standard layout: both Coupons are on Ranks 5 and 6. If a variant or altered setup ever makes both promotion conditions possible on one move, back-rank promotion takes priority.

Promoted pieces immediately receive all normal movement and special abilities of their new type.

---

## 3. Traffic Warden and victory

### 3.1 Traffic Warden freezing

The Traffic Warden moves like a Queen but cannot capture.

A Traffic Warden freezes every opposing army piece in its **King's range**: the eight squares one step horizontally, vertically or diagonally from it. This includes the opposing King and another opposing Traffic Warden.

A frozen piece:

- Cannot move or capture.
- Cannot give check or attack squares.
- Remains on its square.
- Continues to block sliding movement.
- Does not block a flyer, which passes over it.
- Can be captured normally by an unfrozen enemy piece.
- Cannot be used as an active hopper hurdle.

A Traffic Warden that is frozen does not freeze other pieces.

A piece remains frozen while at least one opposing, unfrozen Traffic Warden is adjacent to it. If one Traffic Warden moves or is captured, the affected pieces immediately thaw unless another active opposing Traffic Warden still freezes them. Freeze status is recalculated immediately after every move and capture.

### 3.2 Check

A King is in check when it is attacked by an opposing, unfrozen piece under the attack rules in Section 1.6.

A player in check must make a legal move that removes the check. This can be done by:

- Moving the King to a square that is not attacked.
- Capturing the checking piece.
- Blocking a sliding attack.
- Freezing the checking piece with a Traffic Warden, provided the Traffic Warden's move is legal and the checking piece becomes frozen.

A frozen checking piece no longer gives check. A player may not answer check with a move that leaves the King attacked by another piece.

### 3.3 Checkmate

Checkmate occurs when a player's King is in check and that player has no legal move that removes the check. Checkmate immediately wins the game.

### 3.4 Immobilization victory

A player wins by **Immobilization Victory** when the opponent has no legal move with any of their pieces, whether or not the opponent's King is in check. This replaces the potentially confusing term “Stalemate-Freeze”. Having no legal moves while not in check is a win for the opponent, not a draw.

### 3.5 Draws and resignation

Eirchess has no automatic repetition, move-count or insufficient-material draw rule. Players may agree to a draw or a player may resign. Time controls may be agreed before play; a player who runs out of time loses.

---

## 4. Piece roster and movement

### 4.1 Movement terms

- **Slider:** travels along a straight line or diagonal until it stops or captures.
- **Flyer:** travels along a line and ignores every piece on it, as though the squares in between were empty.
- **Leaper:** moves directly to a destination, ignoring intervening squares.
- **Hopper:** must cross an occupied hurdle according to its own rule.
- **Compound piece:** combines two or more movement patterns.

Material values are approximate guide values, not guaranteed measures of balance.

| Piece | White / Black glyph | Move prefix | Movement | Approx. value |
|---|---|---|---|---:|
| King | K / k | `K` | One square in any direction; may castle | Royal |
| Tax Collector | T / t | `T` | Queen + Knight | 12–13 |
| Queen | Q / q | `Q` | Any distance orthogonally or diagonally | 9 |
| Andrés “N” | & / a | `&` | Rook + Knight | 8.5–9 |
| Sumo Guy | @ / o | `@` | Any of 24 offsets within 2 files and 2 ranks | 7.5–8 |
| Leo XIV | % / v | `%` | Bishop + Knight | 6.5–7 |
| Traffic Warden | * / + | `*` | Queen movement; cannot capture; freezes adjacent enemies | 6–7 |
| Rook | R / r | `R` | Any distance orthogonally | 5 |
| Ninja | ~ / n | `~` | Repeated Knight leaps along one fixed vector | 5 |
| Klezmer Guy | ! / e | `!` | Diagonal flyer; passes over any number of pieces | 5–5.5 |
| Frog | ^ / g | `^` | Queen-line hopper; lands immediately beyond hurdle | 4 |
| Bishop | B / b | `B` | Any distance diagonally | 3 |
| Cicada | I / i | `I` | One square diagonally | 1.5 |
| Fake Horse | M / m | `M` | One 3×1 leap | 2.5 |
| Duplantis | D / d | `D` | One 3×2 leap | 2 |
| Crab | C / c | `C` | One square orthogonally | 1.5 |
| Knight | H / h | `H` | One 2×1 Knight leap | 3 |
| Pawn | P / p | — | Forward movement and diagonal capture | 1 |
| Dummy | X | — | Immovable neutral obstacle | 0 |

Each side starts with two Knights on its vanguard rank, and a Knight is also available on back-rank and Coupon promotions.

### 4.2 King

The King moves one square in any direction, subject to the attacked-square rules. It cannot land on a friendly piece or Dummy and cannot be captured.

### 4.3 Tax Collector

The Tax Collector combines Queen and Knight movement. Its Queen component slides horizontally, vertically and diagonally. Its Knight component leaps in a 2×1 pattern and ignores intervening pieces.

It wears a tall top hat and carries a bold dollar sign cut into its body, which is a fair warning.

### 4.4 Queen

The Queen slides any unobstructed distance horizontally, vertically or diagonally.

### 4.5 Andrés “N”

Andrés “N” combines Rook and Knight movement. Its Rook component slides orthogonally; its Knight component leaps in a 2×1 pattern and ignores intervening pieces.

The scare quotes around the N are load-bearing. He is not a Knight.

### 4.6 Sumo Guy

The Sumo Guy may leap to any destination with offsets:

`(Δfile, Δrank)`, where each offset is one of `−2, −1, 0, 1, 2`, except `(0, 0)`.

This gives 24 possible offsets before board-edge restrictions. The Sumo Guy ignores all intervening pieces and captures only on its destination square. He is noticeably wider than every other piece, and he does not move out of the way.

### 4.7 Leo XIV

Leo XIV combines Bishop and Knight movement. Its Bishop component slides diagonally; its Knight component leaps in a 2×1 pattern and ignores intervening pieces.

### 4.8 Traffic Warden

The Traffic Warden slides like a Queen but cannot capture. Its freezing effect is defined in Section 3.1. It cannot land on a friendly piece or Dummy.

Oi mate! You can't park here, bruv!

### 4.9 Rook

The Rook slides any unobstructed distance horizontally or vertically.

### 4.10 Ninja

The Ninja makes repeated Knight-shaped leaps along one fixed vector. It cannot turn between leaps. Each intermediate landing square must be empty. It may capture an enemy piece on a later landing square, ending its move there. A friendly piece or Dummy on an intermediate landing square stops it.

### 4.11 Klezmer Guy

The Klezmer Guy is the **infinite bishop**. It travels any distance along any diagonal and ignores everything standing in the way: it may pass over any number of pieces, friendly or enemy, Dummies included. Nothing on the diagonal stops it or shortens its reach.

It may land on any empty square on that diagonal, and it may capture any enemy piece on that diagonal — including one standing directly in line behind other pieces. It cannot land on a friendly piece or a Dummy, and it cannot capture a King. Capturing does not end its reach for later moves; each move simply picks one square on a diagonal.

The Klezmer Guy is the only piece in the game for which a wall of bodies is not a wall. Only the board edge limits it.

*Changed in v2.0: the Klezmer Guy used to be a hopper — it needed a hurdle and had to stop at the first occupied square beyond it. It now flies the whole diagonal.*

### 4.12 Frog

The Frog moves along any Queen line. It must hop over the first occupied square on that line and lands on the immediately following square. Any army piece or Dummy may serve as the hurdle. If the landing square is empty, the move is quiet; if it contains an enemy piece, that piece is captured. It cannot land on a friendly piece or Dummy. The Frog cannot move without a hurdle.

### 4.13 Bishop

The Bishop slides any unobstructed distance diagonally.

### 4.14 Knight

The Knight leaps in a 2×1 L-shape, ignoring intervening pieces. Two Knights start on each side's vanguard rank, and a Knight is also available on back-rank and Coupon promotions.

### 4.15 Fake Horse

The Fake Horse leaps in a 3×1 pattern, ignoring intervening pieces. It always lands on the same square colour from which it started. It is a straight stick with a cardboard head, and it is doing its best.

### 4.16 Duplantis

The Duplantis leaps in a 3×2 pattern, ignoring intervening pieces.

### 4.17 Crab

The Crab moves one square horizontally or vertically.

### 4.18 Cicada

The Cicada moves one square diagonally. It is the roster's only single-step diagonal mover, and it starts on the g-file of each vanguard rank.

### 4.19 Pawn

Pawn movement, captures, promotion and en passant are defined in Section 2.

### 4.20 Dummy

A Dummy is a neutral, immovable and uncapturable obstacle. The four starting Dummies are on a2, l2, a9 and l9. They do not attack, cannot be frozen and cannot move. They may be used as hurdles by the Frog, and the Klezmer Guy flies over them like any other piece. Each one is a low slate bollard with an X carved into the front.

---

## 5. Castling

### 5.1 General conditions

Each player has two castling options, each available at most once:

- **Kingside Royal Escort:** King with Andrés “N”.
- **Queenside Castling:** King with Rook.

The King and relevant partner must not have moved previously. The King and partner must both be unfrozen. The King may not start in check, cross an attacked square or finish on an attacked square. The required path and destination squares must be clear, except for the participating partner where specified.

Castling rights are permanently lost when the King moves, the relevant partner moves, or the relevant partner is captured. Returning a piece to its starting square never restores a lost right.

### 5.2 Queenside castling

White: King g1 to d1; Rook a1 to e1.  
Black: King g10 to d10; Rook a10 to e10.

The King travels through f, e and d on its rank. Squares b, c, d, e and f must be empty before castling; the King and Rook are the only exceptions to the general occupancy check. The King may not cross or finish on an attacked square.

### 5.3 Kingside Royal Escort

White: King g1 to i1; Andrés “N” i1 to h1.  
Black: King g10 to i10; Andrés “N” i10 to h10.

The King travels through h and i. Andrés “N” initially occupies the King's destination square and moves to h as part of the same atomic castling move. The Sumo Guy's square h must be empty before castling; Andrés “N”'s starting square i is the sole partner-piece exception. The King may not start in check, cross an attacked square or finish on an attacked square.

No intermediate board position is evaluated: the King and partner move as one combined action. Both must be unfrozen before castling.

### 5.4 Castling notation and rights

Use the following notation:

- `C-K` — Kingside Royal Escort with Andrés “N”.
- `C-Q` — Queenside castling with the Rook.

The footer castling field uses:

- `K` — White Kingside right.
- `Q` — White Queenside right.
- `k` — Black Kingside right.
- `q` — Black Queenside right.
- `-` — no castling rights remain.

The standard order is `KQkq`.

---

## 6. Move notation

### 6.1 Basic moves

Use the uppercase primary glyph for every piece, regardless of colour, followed by the destination square. Files are lowercase; ranks are `1`–`10`. Pawns omit a piece prefix.

Examples:

- `Qf4` — Queen to f4.
- `@h6` — Sumo Guy to h6.
- `~c8` — Ninja to c8.
- `Hj5` — Knight to j5.
- `Ij5` — Cicada to j5.
- `d6` — Pawn to d6.

### 6.2 Captures

Use `x` before the destination:

- `Qxf5`
- `Ixe6`
- `exd5` — Pawn from file e captures on d5.

### 6.3 Disambiguation

If two identical pieces can reach the same destination, add the origin file, origin rank or full origin square immediately after the piece glyph. Use the shortest form that uniquely identifies the mover.

- `Hbf4` — Knight from file b to f4.
- `H2f4` — Knight from Rank 2 to f4.
- `Hb2f4` — Knight from b2 to f4.

### 6.4 En passant

Use ordinary pawn-capture notation followed by `e.p.`:

- `exd5 e.p.`
- `exd4 e.p.`

### 6.5 Promotion

Use `=` followed by the promoted piece glyph:

- `f10=T` — Pawn promotes to Tax Collector.
- `e1=H` — Pawn promotes to Knight.

Coupon promotion records the destination and selected piece:

- `f5(=D)`
- `g6(=H)`

A declined Coupon promotion is recorded as an ordinary pawn move.

### 6.6 Check and wins

- `+` — check.
- `#` — checkmate.
- `‡` — Immobilization Victory.

Examples: `Qf7+`, `Rxf10#`, `*f9‡`.

The board glyph for a Dummy is `X`; `#` is never used for a board square.

---

## 7. S.P.L.A.T. v1.5 board-state format

S.P.L.A.T. means **Sovereign Pictorial Ledger of Absurd Tactics**. It records the board and the additional state needed to resume a game.

### 7.1 Board glyphs

| Symbol | Meaning |
|---|---|
| Uppercase piece glyph | White piece |
| Lowercase piece glyph | Black piece |
| `X` | Neutral Dummy |
| `O` | Unclaimed Coupon on an otherwise empty square |
| `.` | Empty square |
| `#` | Checkmate marker in move notation only |
| `‡` | Immobilization Victory marker in move notation only |

When a piece occupies a Coupon square, its piece glyph appears on the board. The Coupon state is retained in the footer.

### 7.2 Multi-line format

A multi-line position contains a header, ten rank rows, a file-coordinate line and a footer. Ranks are listed from 10 down to 1. Each row has exactly twelve cells.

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
== [turn] [castling] [en-passant] [ice] [coupons] ==
```

### 7.3 Compact format

The compact format contains ten slash-separated rank strings, each exactly twelve symbols long, followed by the footer.

```text
== eirchess : splat v1.5 == rnev+qkoagbt/X.h.cdim.h.X/pppppppppppp/............/......O...../.....O....../............/PPPPPPPPPPPP/X.H.CDIM.H.X/R~!%*QK@&^BT == w2m KQkq z0 i0 c:f5ng6n ==
```

Do not insert spaces inside a rank string. The ten rank strings are separated by `/`. (The illustrative spaces above are not part of the encoding.)

### 7.4 Footer fields

The footer has five fields in a fixed order:

`[turn] [castling] [en-passant] [ice] [coupons]`

**Turn**

- `w2m` — White to move.
- `b2m` — Black to move.

**Castling**

- `KQkq` — all four rights remain.
- `-` — no rights remain.
- Any remaining subset is written in the standard `KQkq` order.

**En passant**

- `z0` — no en-passant target.
- `z:d4` — one target.
- `z:d4,d5` — two targets.

Targets exist only for the immediately following opposing turn and must match the preceding two- or three-square pawn advance.

**Ice**

- `i0` — no frozen pieces.
- `i:Ie5,pe6` — Cicada on e5 and Pawn on e6 are frozen.

List every frozen piece by its colour-specific board glyph and square, separated by commas. Recalculate this field after every move or capture that changes Traffic Warden adjacency.

**Coupons**

- `c:f5ng6n` — both Coupons unclaimed.
- `c:f5xg6n` — f5 consumed; g6 unclaimed.
- `c:f5ng6x` — f5 unclaimed; g6 consumed.
- `c:f5xg6x` — both consumed.

Here `n` means unclaimed and `x` means consumed. Footer fields are positional and separated by spaces, so the tags `z`, `i` and `c` cannot be confused with board pieces.

### 7.5 Starting-position validation

A valid starting position has:

- 10 ranks and 12 files per rank.
- 120 board cells.
- 30 White army pieces.
- 30 Black army pieces.
- Four Dummies.
- Two unclaimed Coupons.
- Castling rights `KQkq`.
- No en-passant targets.
- No frozen pieces.

---

## 8. Worked examples

### 8.1 Coupon promotion

White advances a pawn from f3 to f5. If f5 is unclaimed, White may accept the Coupon and promote to a Duplantis:

`f5(=D)`

The footer changes from `c:f5ng6n` to `c:f5xg6n`. If White declines, the pawn remains on f5 and the footer remains unchanged.

### 8.2 En passant

After White plays `d3–d6`, the targets are d4 and d5. A Black pawn on e6 can play `exd5 e.p.`; a Black pawn on e5 can play `exd4 e.p.`. The White pawn on d6 is removed.

### 8.3 Castling

- `C-Q` moves the King from g-file to d-file and the Rook from a-file to e-file.
- `C-K` moves the King from g-file to i-file and Andrés “N” from i-file to h-file.

The relevant path, safety and castling-right conditions in Section 5 must all be satisfied.

### 8.4 Traffic Warden example

If a White Traffic Warden is on e5, it freezes enemy pieces on d4, e4, f4, d5, f5, d6, e6 and f6. It does not freeze White pieces. If the Traffic Warden is frozen by an opposing Traffic Warden, its freezing effect is inactive.

### 8.5 Klezmer Guy example

A White Klezmer Guy on c1 looks up the long diagonal. Suppose e3 holds a White Crab, f4 a Black Knight, g5 a Dummy and h6 a Black Pawn. All four stand on that diagonal, and none of them slows it down:

- `!e3` is illegal — it is White's own Crab.
- `!f4` captures the Knight.
- `!g5` is illegal — the Dummy is neutral and can never be captured or occupied.
- `!h6` captures the Pawn, flying over the Crab, the Knight and the Dummy to get there.
- `!i7`, `!j8`, `!k9` and `!l10` are all quiet moves, past all four pieces.

The same four pieces would stop a Bishop dead at f4.

---

## 9. Material values and balance

Material values in the roster are approximate reference values. They are not guarantees of competitive balance. Eirchess combines unusual movement and special rules, so practical value depends on the position.

For balance testing, record the number of games, player colours, game length, result, victory type, player feedback and notable tactical issues. Treat proposed value or movement changes as experiments until playtesting supports them.
=======
Checkmate wins. A side with no legal moves while not in check also loses by immobilization. Draws are by agreement only.
>>>>>>> dfd84b0943774ee6524a2cf31b432f3dc75f9d93:public/eirchess/eirchess_master_rulebook_v1_9.md
