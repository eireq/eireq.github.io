// EIRE 1.0 is a ZIP. The first entry is the stored mimetype marker.
// Pumpernickel Studio writes stored entries. It can still read deflate.

export const STUDIO_VERSION = "0.1.1";
export const EIRE_MIME = "application/vnd.eire";
export const EXAMPLE_EIRE_URL = "/pumpernickel/untitled-document.eire";

const enc = new TextEncoder();
const dec = new TextDecoder();

const PACKAGE_LIMIT = 250 * 1024 * 1024;
const ENTRY_LIMIT = 100 * 1024 * 1024;
const ENTRY_COUNT_LIMIT = 1000;

export function assertSafePath(name) {
  if (
    typeof name !== "string" ||
    !name ||
    name.length > 1024 ||
    name.startsWith("/") ||
    name.includes("\\") ||
    name.includes("//") ||
    name.includes("\0") ||
    /^[a-zA-Z]:/.test(name)
  ) {
    throw new Error(`unsafe package path: ${name}`);
  }

  const parts = name.split("/");
  if (name.endsWith("/")) parts.pop();
  if (parts.some((part) => !part || part === "." || part === "..")) {
    throw new Error(`unsafe package path: ${name}`);
  }
}

export function crc32(bytes) {
  let c = -1;
  for (let i = 0; i < bytes.length; i += 1) {
    c ^= bytes[i];
    for (let j = 0; j < 8; j += 1) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
  }
  return (c ^ -1) >>> 0;
}

function asBytes(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteOffset === 0 && bytes.buffer.byteLength === bytes.byteLength) return bytes;
  return new Uint8Array(bytes);
}

function concat(parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function fileList(files) {
  if (Array.isArray(files)) return files;
  return Object.entries(files).map(([name, data]) => ({ name, data }));
}

export function zipStore(files) {
  const list = fileList(files);
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of list) {
    assertSafePath(entry.name);
    const nameBytes = enc.encode(entry.name);
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true);
    view.setUint16(8, 0, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, data.length, true);
    view.setUint32(22, data.length, true);
    view.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    locals.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, data.length, true);
    centralView.setUint32(24, data.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centrals.push(central);
    offset += local.length;
  }

  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, list.length, true);
  endView.setUint16(10, list.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  return concat([...locals, ...centrals, end]);
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("this browser cannot decompress this ZIP entry");
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function unzipStore(input) {
  const bytes = asBytes(input);
  if (bytes.length > PACKAGE_LIMIT) throw new Error("EIRE package exceeds the 250 MiB limit");

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("ZIP directory not found");

  const count = view.getUint16(eocd + 10, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  if (count > ENTRY_COUNT_LIMIT) throw new Error("too many entries in EIRE package");

  let cursor = centralOffset;
  let total = 0;
  const out = {};

  for (let i = 0; i < count; i += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error("invalid ZIP directory");
    }
    const method = view.getUint16(cursor + 10, true);
    const crc = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = dec.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    assertSafePath(name);

    if (size > ENTRY_LIMIT) throw new Error(`package entry exceeds the 100 MiB limit: ${name}`);
    total += size;
    if (total > PACKAGE_LIMIT) throw new Error("expanded package exceeds the 250 MiB limit");
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) {
      throw new Error("invalid ZIP entry");
    }

    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    if (start + compressedSize > bytes.length) throw new Error(`ZIP entry truncated: ${name}`);

    let data = bytes.subarray(start, start + compressedSize);
    if (method === 8) data = await inflateRaw(data);
    else if (method !== 0) throw new Error(`unsupported ZIP compression method ${method}`);

    if (data.length !== size) throw new Error(`ZIP entry length mismatch: ${name}`);
    if (crc32(data) !== crc) throw new Error(`ZIP checksum mismatch: ${name}`);
    out[name] = data;
    cursor += 46 + nameLength + extraLength + commentLength;
  }

  return out;
}

function blobType(path) {
  const ext = path.split(".").pop()?.toLowerCase();
  return (
    {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
      mp4: "video/mp4",
      webm: "video/webm",
      mov: "video/quicktime",
      mp3: "audio/mpeg",
      wav: "audio/wav",
      ogg: "audio/ogg",
      m4a: "audio/mp4",
    }[ext] || ""
  );
}

export function assetBlob(path, bytes) {
  const type = blobType(path);
  return new Blob([bytes], type ? { type } : undefined);
}

export async function readEire(input) {
  const entries = await unzipStore(input);
  const mime = entries.mimetype ? dec.decode(entries.mimetype) : "";
  if (mime !== EIRE_MIME) throw new Error("missing or invalid EIRE mimetype marker");
  if (!entries["manifest.json"] || !entries["document.json"]) {
    throw new Error("required EIRE package entries are missing");
  }

  const manifest = JSON.parse(dec.decode(entries["manifest.json"]));
  if (manifest.format !== "eire") throw new Error("not an EIRE document");
  const major = String(manifest.format_version || "").split(".")[0];
  if (major !== "1") throw new Error("unsupported EIRE version");

  const doc = JSON.parse(dec.decode(entries["document.json"]));
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.pages) || doc.pages.length === 0) {
    throw new Error("document has no pages");
  }
  if (!["flow", "canvas", "slides"].includes(doc.layout)) throw new Error("unsupported layout");
  if (typeof doc.title !== "string") doc.title = "untitled document";
  if (!doc.theme || typeof doc.theme !== "object") {
    doc.theme = { background: "#f8f8f6", foreground: "#111111" };
  }
  for (const page of doc.pages) {
    if (!page || typeof page !== "object") throw new Error("invalid page");
    if (!Array.isArray(page.elements)) page.elements = [];
  }

  const assets = {};
  for (const [path, data] of Object.entries(entries)) {
    if (!path.startsWith("assets/") || path.endsWith("/")) continue;
    assets[path] = assetBlob(path, data);
  }
  return { manifest, doc, assets };
}

export async function writeEire(doc, assets) {
  const files = [
    { name: "mimetype", data: enc.encode(EIRE_MIME) },
    {
      name: "manifest.json",
      data: enc.encode(
        JSON.stringify(
          {
            format: "eire",
            format_version: "1.0",
            application: "Pumpernickel Studio",
            generator_version: STUDIO_VERSION,
            document: "document.json",
            created: doc.created,
            modified: doc.modified,
          },
          null,
          2,
        ),
      ),
    },
    { name: "document.json", data: enc.encode(JSON.stringify(doc, null, 2)) },
  ];

  for (const [path, blob] of Object.entries(assets)) {
    assertSafePath(path);
    if (!path.startsWith("assets/")) throw new Error(`unsafe package path: ${path}`);
    files.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  return zipStore(files);
}
