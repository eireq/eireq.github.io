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
- Extensions are tried in this order and the first one that exists wins:
  `png`, `jpg`, `jpeg`, `webp`. So `wking.png` beats `wking.jpg` if you somehow
  have both.

Anything missing keeps its drawn svg piece, so you can add art a few pieces at a
time and the board never breaks. A line under the board names exactly which
pieces are still drawn.

## The full list (v2.0 roster, 30 slots)

| piece | white | black |
| --- | --- | --- |
| king | `wking` | `bking` |
| queen | `wqueen` | `bqueen` |
| rook | `wrook` | `brook` |
| bishop | `wbishop` | `bbishop` |
| knight | `wknight` | `bknight` |
| pawn | `wpawn` | `bpawn` |
| tax collector | `wtaxcollector` | `btaxcollector` |
| sumo guy | `wsumoguy` | `bsumoguy` |
| traffic warden | `wtrafficwarden` | `btrafficwarden` |
| ninja | `wninja` | `bninja` |
| klezmer guy | `wklezmerguy` | `bklezmerguy` |
| frog | `wfrog` | `bfrog` |
| fake horse | `wfakehorse` | `bfakehorse` |
| duplantis | `wduplantis` | `bduplantis` |

The dummy is gone in v2.0. If a piece is added back to the engine later,
`tests/eirchess/pieceImages.test.js` fails until it gets a slot here.

## Art tips

Square is best: the board draws each piece into a slightly taller cell and fits
the picture inside it with `object-fit: contain`, so a non-square file is
letterboxed rather than stretched.

**Use png with a transparent background.** A jpg has no transparency, so its
background fills the whole cell as a coloured square on the board. Several
pieces here are jpgs and show as blocks because of it.

Watch the file extension: `btrafficwarden.png` is actually a **webp** file
(`RIFF....WEBP`), so browsers refuse it. The extension must match the real
format — or just rename it to `.webp`, which the resolver already tries.

Keep the files small. A few of these are 1–2 MB, and the board asks for every
piece at once.
