import test from "node:test";
import assert from "node:assert/strict";

// a fake localStorage so the mode flag can be exercised without a browser
function memory() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    key: (index) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  };
}

globalThis.localStorage = memory();

const {
  IMAGE_MODE_KEY,
  PIECE_IMAGE_DIR,
  PIECE_IMAGE_EXTENSIONS,
  PIECE_IMAGE_KINDS,
  PIECE_IMAGE_LABELS,
  imageMode,
  imageStats,
  imageStatus,
  pieceImage,
  pieceImageCandidates,
  pieceImageSideLetters,
  pieceImageSides,
  pieceImageStem,
  refreshPieceImages,
  setImageMode,
} = await import("../../src/eirchess/pieceImages.js");
const { PIECE_GLYPHS } = await import("../../src/eirchess/logic.js");

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// a fake Image that only loads the urls in `have`
function fakeImages(have) {
  const asked = [];
  globalThis.Image = class {
    constructor() {
      this.naturalWidth = 0;
    }
    set src(value) {
      asked.push(value);
      const bare = value.split("?")[0];
      queueMicrotask(() => {
        if (have.includes(bare)) {
          this.naturalWidth = 128;
          this.onload?.();
        } else {
          this.onerror?.();
        }
      });
    }
  };
  return asked;
}

test("every piece the engine can draw has an image slot", () => {
  for (const kind of Object.keys(PIECE_GLYPHS)) {
    assert.ok(PIECE_IMAGE_KINDS.includes(kind), `${kind} has no image slot`);
    assert.equal(typeof PIECE_IMAGE_LABELS[kind], "string", `${kind} has no label`);
  }
  // retired in v1.9 but still drawable from an old position
  assert.ok(PIECE_IMAGE_KINDS.includes("shorty"));
});

test("names are a side letter plus the lowercased piece id", () => {
  assert.equal(pieceImageStem("king", "white"), "wking");
  assert.equal(pieceImageStem("king", "black"), "bking");
  // the user's own examples
  assert.equal(pieceImageStem("fakeHorse", "black"), "bfakehorse");
  assert.equal(pieceImageStem("taxCollector", "white"), "wtaxcollector");
  assert.equal(pieceImageStem("sumoGuy", "black"), "bsumoguy");
});

test("white is w, black is b, and the stone dummy takes n or s", () => {
  assert.deepEqual(pieceImageSideLetters("white"), ["w"]);
  assert.deepEqual(pieceImageSideLetters("black"), ["b"]);
  assert.deepEqual(pieceImageSideLetters("stone"), ["n", "s"]);
  assert.deepEqual(pieceImageSides("dummy"), ["stone"]);
  assert.deepEqual(pieceImageSides("king"), ["white", "black"]);
});

test("every extension is tried, so a jpg is as good as a png", () => {
  const urls = pieceImageCandidates("fakeHorse", "black");
  assert.equal(urls.length, PIECE_IMAGE_EXTENSIONS.length);
  assert.equal(urls[0], `${PIECE_IMAGE_DIR}bfakehorse.png`);
  assert.ok(urls.includes(`${PIECE_IMAGE_DIR}bfakehorse.jpg`));
  assert.ok(urls.includes(`${PIECE_IMAGE_DIR}bfakehorse.jpeg`));
  assert.ok(urls.includes(`${PIECE_IMAGE_DIR}bfakehorse.webp`));
  assert.match(PIECE_IMAGE_DIR, /eirchess\/pieces\/$/);
});

test("the dummy answers to ndummy and sdummy", () => {
  const urls = pieceImageCandidates("dummy", "stone");
  assert.ok(urls.includes(`${PIECE_IMAGE_DIR}ndummy.png`));
  assert.ok(urls.includes(`${PIECE_IMAGE_DIR}sdummy.jpg`));
});

test("image mode starts off and no picture is used until it is on", () => {
  assert.equal(imageMode.value, false);
  assert.equal(pieceImage("king", "white"), null);
});

test("turning it on is remembered and can be turned off again", () => {
  setImageMode(true);
  assert.equal(imageMode.value, true);
  assert.equal(globalThis.localStorage.getItem(IMAGE_MODE_KEY), "1");

  setImageMode(false);
  assert.equal(imageMode.value, false);
  assert.equal(globalThis.localStorage.getItem(IMAGE_MODE_KEY), "0");
  assert.equal(pieceImage("king", "white"), null);
});

test("a png that loads is drawn, a piece with no file falls back", async () => {
  fakeImages([`${PIECE_IMAGE_DIR}wking.png`, `${PIECE_IMAGE_DIR}bfakehorse.jpg`]);

  setImageMode(true);
  refreshPieceImages();
  await settle();
  await settle();

  assert.equal(imageStatus("king", "white"), "found");
  assert.equal(imageStatus("king", "black"), "missing");
  assert.match(pieceImage("king", "white"), /wking\.png/);
  assert.equal(pieceImage("king", "black"), null);

  const stats = imageStats.value;
  assert.equal(stats.found, 2);
  assert.equal(stats.settled, true);
  assert.equal(
    stats.total,
    PIECE_IMAGE_KINDS.reduce((sum, kind) => sum + pieceImageSides(kind).length, 0),
  );

  setImageMode(false);
  delete globalThis.Image;
});

test("a jpg is found even though png is tried first", async () => {
  fakeImages([`${PIECE_IMAGE_DIR}bfakehorse.jpg`]);
  setImageMode(true);
  refreshPieceImages();
  await settle();
  await settle();

  assert.equal(imageStatus("fakeHorse", "black"), "found");
  assert.match(pieceImage("fakeHorse", "black"), /bfakehorse\.jpg/);
  // and the png was genuinely tried before it gave up
  assert.equal(imageStatus("fakeHorse", "white"), "missing");

  setImageMode(false);
  delete globalThis.Image;
});

test("a png wins over a jpg when both are there", async () => {
  fakeImages([`${PIECE_IMAGE_DIR}wking.png`, `${PIECE_IMAGE_DIR}wking.jpg`]);
  setImageMode(true);
  refreshPieceImages();
  await settle();
  await settle();

  assert.match(pieceImage("king", "white"), /wking\.png/);

  setImageMode(false);
  delete globalThis.Image;
});

test("re-checking the folder asks for the files again instead of trusting a cached miss", async () => {
  const asked = fakeImages([]);

  setImageMode(true);
  refreshPieceImages();
  await settle();
  await settle();
  const first = asked.length;
  assert.ok(first > 0);

  refreshPieceImages();
  await settle();
  await settle();
  const second = asked.slice(first);
  assert.equal(second.length, first);
  assert.ok(second.every((url) => url.includes("?v=")), "a re-check must not reuse the cached 404");

  setImageMode(false);
  delete globalThis.Image;
});
