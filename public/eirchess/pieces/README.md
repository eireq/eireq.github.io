# eirchess piece images (beta)

Optional. The board draws its pieces with svg by default; a visitor has to press
**image pieces (beta)** in the actions bar to see anything from this folder, and
the choice is remembered in `localStorage` under `eireEirchessImages`.

## Naming

One side letter plus the lowercased piece id. **The extension is free** — pngs,
jpgs, jpegs and webps all work, and you can mix them freely:

```
wking.png     bking.jpg      wpawn.png      bpawn.jpeg
bfakehorse.jpg    wtaxcollector.png    bsumoguy.webp
```

- `w` = white, `b` = black.
- The neutral dummy is stone and answers to **`ndummy`** or **`sdummy`**.
- Extensions are tried in this order and the first one that exists wins:
  `png`, `jpg`, `jpeg`, `webp`. So `wking.png` beats `wking.jpg` if you somehow
  have both.

Anything missing keeps its drawn svg piece, so you can add art a few pieces at a
time and the board never breaks.

## The full list

| piece | white | black |
| --- | --- | --- |
| king | `wking` | `bking` |
| queen | `wqueen` | `bqueen` |
| rook | `wrook` | `brook` |
| bishop | `wbishop` | `bbishop` |
| knight | `wknight` | `bknight` |
| pawn | `wpawn` | `bpawn` |
| tax collector | `wtaxcollector` | `btaxcollector` |
| andrés “n” | `wandres` | `bandres` |
| sumo guy | `wsumoguy` | `bsumoguy` |
| leo xiv | `wleoxiv` | `bleoxiv` |
| traffic warden | `wtrafficwarden` | `btrafficwarden` |
| ninja | `wninja` | `bninja` |
| klezmer guy | `wklezmerguy` | `bklezmerguy` |
| frog | `wfrog` | `bfrog` |
| cicada | `wcicada` | `bcicada` |
| fake horse | `wfakehorse` | `bfakehorse` |
| duplantis | `wduplantis` | `bduplantis` |
| crab | `wcrab` | `bcrab` |
| dummy (stone) | `ndummy` or `sdummy` | — |
| shorty (retired in v1.9) | `wshorty` | `bshorty` |

Square is best: the board draws each piece into a slightly taller cell and fits
the picture inside it with `object-fit: contain`, so a non-square file is
letterboxed rather than stretched. Transparent backgrounds look best on both
board colours — a jpg has no transparency, so its background square will show.

The names come from `src/eirchess/pieceImages.js`; `tests/eirchess/pieceImages.test.js`
fails if a piece is added to the engine without a slot here.
