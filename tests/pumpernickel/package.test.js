import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderRulebook } from "../../src/games/eirchess/rulebook.js";
import {
  EIRE_MIME,
  crc32,
  readEire,
  unzipStore,
  writeEire,
  zipStore,
} from "../../src/pumpernickel/package.js";

const enc = new TextEncoder();
const dec = new TextDecoder();
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const examplePath = join(root, "public/pumpernickel/untitled-document.eire");

test("crc32 matches the standard check value", () => {
  assert.equal(crc32(enc.encode("123456789")), 0xcbf43926);
});

test("the sample .eire file opens", async () => {
  const bytes = new Uint8Array(readFileSync(examplePath));
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  const nameLength = view.getUint16(26, true);
  assert.equal(dec.decode(bytes.subarray(30, 30 + nameLength)), "mimetype");

  const { manifest, doc, assets } = await readEire(bytes);
  assert.equal(manifest.format, "eire");
  assert.equal(manifest.format_version, "1.0");
  assert.equal(doc.title, "untitled document");
  assert.equal(doc.layout, "flow");
  assert.equal(doc.theme.background, "#c6c671");
  assert.equal(doc.pages.length, 2);
  assert.equal(doc.pages[1].elements[0].text, "whoops");
  assert.equal(doc.pages[0].elements.find((el) => el.type === "button").url, "https://eire.foo.ng/");

  const video = "assets/video/1-s.mp4";
  const audio = doc.pages[0].elements.find((el) => el.type === "audio").asset;
  assert.equal(assets[video].size, 2828358);
  assert.equal(assets[video].type, "video/mp4");
  assert.equal(assets[audio].type, "audio/mpeg");
  assert.ok(assets[audio].size > 1000);
});

test("a saved package round-trips and keeps mimetype first", async () => {
  const doc = {
    id: "doc",
    title: "round trip",
    layout: "canvas",
    theme: { background: "#ffffff", foreground: "#000000" },
    created: "2026-12-14T00:00:00.000Z",
    modified: "2026-12-14T00:00:00.000Z",
    pages: [{ id: "p", name: "page 1", elements: [{ id: "e", type: "heading", text: "hi" }] }],
    extra: { keep: true },
  };
  const assets = { "assets/other/note.txt": new Blob([enc.encode("bread")]) };
  const zip = await writeEire(doc, assets);
  const nameLength = new DataView(zip.buffer).getUint16(26, true);
  assert.equal(dec.decode(zip.subarray(30, 30 + nameLength)), "mimetype");

  const again = await readEire(zip);
  assert.equal(again.doc.title, "round trip");
  assert.equal(again.doc.layout, "canvas");
  assert.equal(again.doc.extra.keep, true);
  assert.equal(again.doc.pages[0].elements[0].text, "hi");
  assert.equal(dec.decode(new Uint8Array(await again.assets["assets/other/note.txt"].arrayBuffer())), "bread");
  assert.equal(again.manifest.generator_version, "0.1.1");
});

test("deflate entries open when the browser can inflate them", async () => {
  const payload = enc.encode("inflated loaf");
  const compressed = deflateRawSync(payload);
  const zip = storedOrDeflate("assets/other/note.txt", payload, compressed);
  const entries = await unzipStore(zip);
  assert.equal(dec.decode(entries["assets/other/note.txt"]), "inflated loaf");
});

test("bad packages are rejected", async () => {
  await assert.rejects(
    readEire(zipStore([{ name: "document.json", data: enc.encode("{}") }])),
    /mimetype/,
  );

  const future = zipStore([
    { name: "mimetype", data: enc.encode(EIRE_MIME) },
    {
      name: "manifest.json",
      data: enc.encode(JSON.stringify({ format: "eire", format_version: "2.0", document: "document.json" })),
    },
    {
      name: "document.json",
      data: enc.encode(JSON.stringify({ title: "x", layout: "flow", pages: [{ elements: [] }] })),
    },
  ]);
  await assert.rejects(readEire(future), /version/);
  assert.throws(() => zipStore([{ name: "../secret", data: enc.encode("no") }]), /unsafe/);
  await assert.rejects(unzipStore(storedOrDeflate("../secret", enc.encode("no"))), /unsafe/);
});

test("the format spec renders", () => {
  const markdown = readFileSync(join(root, "src/pumpernickel/EIRE_SPEC_1.0.md"), "utf8");
  const html = renderRulebook(markdown);
  assert.match(html, /EIRE file format specification/);
  assert.match(html, /application\/vnd\.eire/);
  assert.match(html, /<table>/);
});

function storedOrDeflate(name, payload, compressed = payload) {
  const method = compressed === payload ? 0 : 8;
  const nameBytes = enc.encode(name);
  const crc = crc32(payload);
  const local = new Uint8Array(30 + nameBytes.length + compressed.length);
  const view = new DataView(local.buffer);
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0x0800, true);
  view.setUint16(8, method, true);
  view.setUint32(14, crc, true);
  view.setUint32(18, compressed.length, true);
  view.setUint32(22, payload.length, true);
  view.setUint16(26, nameBytes.length, true);
  local.set(nameBytes, 30);
  local.set(compressed, 30 + nameBytes.length);

  const central = new Uint8Array(46 + nameBytes.length);
  const centralView = new DataView(central.buffer);
  centralView.setUint32(0, 0x02014b50, true);
  centralView.setUint16(4, 20, true);
  centralView.setUint16(6, 20, true);
  centralView.setUint16(8, 0x0800, true);
  centralView.setUint16(10, method, true);
  centralView.setUint32(16, crc, true);
  centralView.setUint32(20, compressed.length, true);
  centralView.setUint32(24, payload.length, true);
  centralView.setUint16(28, nameBytes.length, true);
  central.set(nameBytes, 46);

  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, 1, true);
  endView.setUint16(10, 1, true);
  endView.setUint32(12, central.length, true);
  endView.setUint32(16, local.length, true);
  const out = new Uint8Array(local.length + central.length + end.length);
  out.set(local, 0);
  out.set(central, local.length);
  out.set(end, local.length + central.length);
  return out;
}
