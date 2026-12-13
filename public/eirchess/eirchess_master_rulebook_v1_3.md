# EIRCHESS — OFFICIAL MASTER RULEBOOK (v1.3)
**A 12×10 Grand Fairy Chess Variant Featuring the Prince, Infinite-Hop Catapult, Coupon Squares & Unified S.P.L.A.T. v0.3**

---

## Chapter 1: Board Setup & Army Composition (12×10 Grid)

Eirchess is played on a **120-square board** spanning 12 files (`a–l`) and 10 ranks (`1–10`). Each player commands an army of **24 pieces**. White sets up on Ranks 1–3; Black mirrors symmetrically on Ranks 8–10. Two central **Coupon Squares (`O`)** sit at `f5` and `g6`.

### Starting Board (S.P.L.A.T. v0.3)

```text
== eirchess : splat v0.3 ==
10 :: r n i a * q k o c g b s ::
09 :: # w . . l . . z . . f # ::
08 :: p p p p p p p p p p p p ::
07 :: . . . . . . . . . . . . ::
06 :: . . . . . . O . . . . . ::
05 :: . . . . . O . . . . . . ::
04 :: . . . . . . . . . . . . ::
03 :: P P P P P P P P P P P P ::
02 :: # W . . L . . Z . . F # ::
01 :: R ~ ! % * Q K @ & ^ B $ ::
     a b c d e f g h i j k l
== w2m KQkq z0 i0 c:f5ng6n ==
```

### Rank-by-Rank Deployment
* **Rank 3 / Rank 8 (Front Line):** 12 Pawns (`P` / `p`) across every file (`a–l`).
* **Rank 2 / Rank 9 (Vanguard):** Neutral Dummy pillars (`#`) on the corners (`a, l`), Wazir (`W`/`w` on `b`), Camel (`L`/`l` on `e`), Zebra (`Z`/`z` on `h`), and Ferz (`F`/`f` on `k`). Squares `c, d, f, g, i, j` remain empty as open launch lanes for heavy back-rank pieces.
* **Rank 1 / Rank 10 (Royal Rank):** Rook (`R`/`r` on `a`), Nightrider (`~`/`n` on `b`), Catapult (`!`/`i` on `c`), Archbishop (`%`/`a` on `d`), Immobilizer (`*`/`+` on `e`), Queen (`Q`/`q` on `f`), King (`K`/`k` on `g`), Prince (`@`/`o` on `h`), Chancellor (`&`/`c` on `i`), Grasshopper (`^`/`g` on `j`), Bishop (`B`/`b` on `k`), and Amazon (`$`/`s` on `l`).
* **Central Coupon Squares (`O`):** Two neutral Relic/Coupon tiles sit at `f5` and `g6`.

---

## Chapter 2: Special Rules, Coupon Squares & Win Conditions

### 1. Pawn Advance & Zoom (En Passant)
* Pawns move **1 square** straight forward, or **2 or 3 squares forward** on their first move from their starting rank (Rank 3 for White, Rank 8 for Black).
* **Zoom En Passant:** Whenever a Pawn zooms 2 or 3 squares past an enemy Pawn's diagonal capture square, the enemy Pawn may capture it *en passant* on the very next turn on any skipped square (e.g., if White plays `d3→d6`, a Black Pawn on `e5` or `e4` may capture onto `d5` or `d4` respectively).

### 2. Back-Rank Pawn Promotion
* Upon reaching the farthest rank (Rank 10 for White, Rank 1 for Black), a Pawn promotes immediately to any non-royal piece in Eirchess (including Amazon, Prince, Chancellor, Immobilizer, Catapult, Knight, etc.), except a King or Dummy.

### 3. Coupon Squares (`O` on `f5` & `g6`)
* Two neutral Coupon tiles sit at `f5` and `g6`. Whenever a Pawn ends its move on an unclaimed Coupon square, it **may optionally** promote immediately into a minor fairy piece: **Knight (`H`), Camel (`L`), Zebra (`Z`), Wazir (`W`), or Ferz (`F`)**.
  * **Accepted:** The Pawn transforms on the spot and the Coupon is permanently consumed (`x`).
  * **Declined:** The Pawn remains a Pawn and the Coupon stays open (`n`) for future turns.

### 4. Dual-System Castling
Once per game, if neither piece has moved, all squares between them are empty, and the King is not in check and does not pass through or land in check:
* **Queenside Castling (with Rook):** King moves 3 squares left (`g1→d1` / `g10→d10`) and Rook jumps over to `e1` / `e10`.
* **Kingside Royal Escort Castling (with Chancellor):** King moves 2 squares right (`g1→i1` / `g10→i10`) and Chancellor jumps over to `h1` / `h10`.

### 5. Immobilizer Freeze Rule
* The Immobilizer moves like a Queen but **cannot capture**.
* Any enemy piece orthogonally or diagonally adjacent to an Immobilizer (including an enemy King) is frozen and cannot move, capture, or give check until the Immobilizer moves away or is captured. Two adjacent Immobilizers freeze each other.
* Leapers and hoppers (Prince, Knight, Grasshopper, Catapult) may jump over an Immobilizer freely and only freeze if they land on one of the 8 squares surrounding it.

### 6. Neutral Pillars (Dummies)
* The 4 Dummies (`#` on `a2, l2, a9, l9`) are indestructible stone obstacles that cannot move and cannot be captured. Either player's Catapult or Grasshopper may use them as hurdles to hop over.

### 7. Victory Conditions
* Win immediately by **Checkmate** or by **Stalemate-Freeze** (leaving the opponent with zero legal moves, including when their King is frozen adjacent to an Immobilizer and no friendly piece can capture or freeze that Immobilizer).

---

## Chapter 3: Complete 19-Piece Roster, Unified Glyphs & Material Values

Eirchess uses **one unified 1-character glyph system** across both the S.P.L.A.T. board and move notation. On the board, **UPPERCASE / Primary Symbols** represent White and **lowercase / Secondary Symbols** represent Black. In move notation, always write the **UPPERCASE / Primary Symbol**.

| Board (W / B) | Move Prefix | Piece Name | Category | Value | Movement & Special Abilities |
| :---: | :---: | :--- | :--- | :---: | :--- |
| `K` / `k` | `K` | **King** | Royal | Royal | 1 square any direction; castles with Rook (`a1/a10`) or Chancellor (`i1/i10`). |
| `$` / `s` | `$` | **Amazon** | Compound | 12–13 | Combines Queen + Knight (slides orthogonally/diagonally or leaps in a 2×1 L-shape). |
| `Q` / `q` | `Q` | **Queen** | Standard | 9 | Slides any number of unobstructed squares orthogonally or diagonally. |
| `&` / `c` | `&` | **Chancellor** | Compound | 8.5–9 | Combines Rook + Knight; castles kingside with King (`g1→i1`). |
| `@` / `o` | `@` | **Prince** | Custom | 7.5–8 | Leaps to any of the 24 squares within a 5×5 grid centered on itself, ignoring blockers. |
| `%` / `a` | `%` | **Archbishop** | Compound | 6.5–7 | Combines Bishop + Knight (slides diagonally or leaps in a 2×1 L-shape). |
| `*` / `+` | `*` | **Immobilizer** | Special | 6–7 | Moves like a Queen; cannot capture; freezes all enemy pieces in the 8 adjacent squares. |
| `R` / `r` | `R` | **Rook** | Standard | 5 | Slides any distance orthogonally; castles queenside with King (`g1→d1`). |
| `~` / `n` | `~` | **Nightrider** | Fairy Rider | 5 | Slides along straight lines of consecutive Knight leaps in one direction until blocked/capturing. |
| `!` / `i` | `!` | **Catapult** | Custom | 4.5–5 | Infinite diagonal hopper: hops over 1 piece diagonally, then slides any distance on that diagonal. |
| `^` / `g` | `^` | **Grasshopper** | Hopper | 4 | Hops over 1 piece along any Queen line and lands immediately on the square right behind it. |
| `B` / `b` | `B` | **Bishop** | Standard | 3 | Slides any number of unobstructed squares diagonally. |
| `H` / `h` | `H` | **Knight** | Standard | 3 | Leaps in a 2×1 L-shape ("Horse"; available via Coupon or back-rank promotion). |
| `L` / `l` | `L` | **Camel** | Leaper | 2.5 | Leaps in a 3×1 extended L-shape; always stays on the same square color. |
| `Z` / `z` | `Z` | **Zebra** | Leaper | 2 | Leaps in a 3×2 wide L-shape. |
| `W` / `w` | `W` | **Wazir** | Leaper | 1.5 | Moves 1 square orthogonally (up, down, left, or right). |
| `F` / `f` | `F` | **Ferz** | Leaper | 1.5 | Moves 1 square diagonally. |
| `P` / `p` | *(none)* | **Pawn** | Standard | 1 | 1–3 steps forward on start rank; captures 1 square diagonally forward; promotes on Rank 10/1 or Coupon. |
| `#` | *(none)* | **Dummy** | Obstacle | 0 | Immovable, uncapturable neutral stone pillar on `a2, l2, a9, l9`; hurdle for Catapult/Grasshopper. |
| `O` / `.` | *(none)* | **Terrain** | Tiles | — | `O` = Unclaimed Coupon Square (`f5, g6`) \| `.` = Empty Square (dust bunny). |

---

## Chapter 4: Unified Move Notation (S.P.L.A.T. Move Syntax)

Because Eirchess uses **unified 1-character glyphs** (`@`, `!`, `$`, `&`, `%`, `*`, `~`, `^`, `H`, `L`, `Z`, `W`, `F`, `K`, `Q`, `R`, `B`), what you see on the S.P.L.A.T. board is the exact symbol you write in your move log!

### Core Syntax Rules
* **Uppercase / Primary Glyphs vs. Lowercase Squares:** Always write the piece's primary glyph (`@`, `!`, `$`, `H`, `L`, `K`, `Q`, `R`, `B`, etc.) followed by the lowercase target square (`a1–l10`). Pawns omit a prefix (`d6`).
* **Double-Digit Ranks (`10`):** Write `10` directly after the file letter (e.g., `Qf10`, `$l10`, `f10=$`).
* **Disambiguation:** If two identical pieces can reach the same square, insert the origin file, rank, or full coordinate between the glyph and destination (e.g., `@df3`, `!c1e3`).

### Complete Move & Event Symbol Table

| Action / Event | Symbol / Format | Example & Explanation |
| :--- | :--- | :--- |
| **Quiet Move** | `[Glyph][sq]` | `~c3` (Nightrider to c3), `@f3` (Prince to f3), `d6` (Pawn zooms 3 squares to d6) |
| **Capture** | `x` | `!xe5` (Catapult hops a hurdle and captures on e5), `Pxf4` (Pawn captures on f4) |
| **Zoom En Passant** | `x[sq] e.p.` | `exd5 e.p.` (Captures a Pawn that zoomed 2 or 3 squares past d5 on the previous turn) |
| **Kingside Escort Castle** | `0-0` | King moves `g1→i1` (or `g10→i10`); Chancellor (`&`) jumps over to `h1` (`h10`) |
| **Queenside Castle** | `0-0-0` | King moves `g1→d1` (or `g10→d10`); Rook (`R`) jumps over to `e1` (`e10`) |
| **Back-Rank Promotion** | `=[Glyph]` | `f10=$` (Pawn promotes to Amazon on Rank 10; any piece except `K` or `#`) |
| **Coupon Promotion** | `f5(=[Minor])` | `f5(=L)` (Pawn lands on Coupon `f5` and accepts optional promotion to Camel) |
| **Immobilizer Freeze** | `z` or `(freeze)` *(opt.)* | `*e5` (Immobilizer lands on e5; note that `*` is the Immobilizer's own glyph!) |
| **Check** | `+` | `&i8+` (Chancellor delivers check to the enemy King) |
| **Checkmate** | `#` | `$g9#` (Checkmate; immediate victory) |
| **Stalemate-Freeze Win** | `‡` (or `##`) | `*f9‡` (Enemy has zero legal moves—including a frozen King with no rescue) |

> **Sample Opening Sequence in Unified Notation:**  
> `1. f5(=L) d5   2. @f3 ~c8   3. !d3 *e8   4. 0-0`  
> *White opens by zooming the f-pawn onto Coupon `f5` and redeeming it for a Camel (`L`), followed by developing the Prince (`@`), Catapult (`!`), and executing Kingside Royal Escort Castling.*

---

## Chapter 5: S.P.L.A.T. v0.3 — Board-State Specification

**S.P.L.A.T.** (*Sovereign Pictorial Ledger of Absurd Tactics*) is Eirchess's official 1-glyph-per-square board format. It works identically in **multi-line** or **single-line** form.

### Starting Position — Multi-Line Scroll

```text
== eirchess : splat v0.3 ==
10 :: r n i a * q k o c g b s ::
09 :: # w . . l . . z . . f # ::
08 :: p p p p p p p p p p p p ::
07 :: . . . . . . . . . . . . ::
06 :: . . . . . . O . . . . . ::
05 :: . . . . . O . . . . . . ::
04 :: . . . . . . . . . . . . ::
03 :: P P P P P P P P P P P P ::
02 :: # W . . L . . Z . . F # ::
01 :: R ~ ! % * Q K @ & ^ B $ ::
     a b c d e f g h i j k l
== w2m KQkq z0 i0 c:f5ng6n ==
```

### Starting Position — Single-Line Compact Scroll

```text
== eirchess : splat v0.3 == rnia*qkocgbs/#w..l..z..f#/pppppppppppp/............/......O...../.....O....../............/PPPPPPPPPPPP/#W..L..Z..F#/R~!%*QK@&^B$ == w2m KQkq z0 i0 c:f5ng6n ==
```

### Footer Reference (`== [turn] [castle] [zoom] [ice] [coupons] ==`)

| Footer Tag | Syntax | Meaning & Examples |
| :--- | :--- | :--- |
| **1. Turn** | `w2m` / `b2m` | **W**hite **to** **m**ove (`w2m`) or **B**lack **to** **m**ove (`b2m`). |
| **2. Castle** | `KQkq` / `-` | Remaining castling rights: `K`/`k` (Kingside Chancellor Escort), `Q`/`q` (Queenside Rook). Use `-` if none remain. |
| **3. Zoom (E.P.)** | `z0` or `z:[sq(s)]` | Tracks Pawns that just zoomed 2 or 3 squares from Rank 3/8 for En Passant on the next turn.<br>*Examples:* `z0` (none) • `z:d4` (2-step zoom) • `z:d4d5` (3-step zoom). |
| **4. Ice (Freeze)** | `i0` or `i:[list]` | Lists pieces currently frozen adjacent to an enemy Immobilizer (`*`/`+`).<br>*Examples:* `i0` (none) • `i:He5,pf6` (White Knight on e5 and Black Pawn on f6 frozen). |
| **5. Coupons** | `c:f5[s]g6[s]` | Status of each Coupon square: `n` = neutral/unclaimed, `x` = consumed.<br>*Examples:* `c:f5ng6n` (both open) • `c:f5xg6n` (f5 claimed, g6 still open). |

> **Annotated Coupon Example:** If White plays `1. f5(=L)` (zooming the f-pawn 2 squares onto Coupon `f5` and promoting to a Camel `L`), Rank 05 updates to `05 :: . . . . . L . . . . . . ::` and the footer becomes `== b2m KQkq z:f4 i0 c:f5xg6n ==`.
