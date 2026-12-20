import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const BREAK = "%%EIRBR%%";
const RAW = "%%EIRRAW%%";
const SLOT = "%%EIRSLOT%%";

// the docs use a few bare html tags for collapsible sections. only these are
// allowed through; everything else stays escaped text so a doc can never
// inject a script.
const RAW_TAGS = /<(\/?)(details|summary)\s*>/gi;

// markdown-it has no tables. the eire docs use them, so those blocks are
// rendered separately and stitched back into the html.
export function renderMarkdown(markdown) {
  const tables = [];
  const raw = [];
  const lines = String(markdown).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let fence = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const opener = line.match(/^(`{3,}|~{3,})/);
    if (opener) {
      const mark = opener[1][0];
      fence = fence === mark ? null : fence || mark;
      out.push(line);
      continue;
    }
    if (!fence && looksLikeTable(lines, i)) {
      const block = [];
      while (i < lines.length && lines[i].includes("|")) {
        block.push(lines[i]);
        i += 1;
      }
      i -= 1;
      const id = tables.push(tableHtml(block)) - 1;
      out.push("", `${SLOT}${id}`, "");
      continue;
    }
    out.push(fence ? line : stashRawTags(line, raw));
  }

  return md
    .render(out.join("\n"))
    .replace(/<p>%%EIRSLOT%%(\d+)<\/p>/g, (_, id) => tables[Number(id)] || "")
    .replace(/<p>(%%EIRRAW%%\d+%%EIRRAW%%)<\/p>/g, "$1")
    .replace(/%%EIRRAW%%(\d+)%%EIRRAW%%/g, (_, id) => raw[Number(id)] || "")
    .replace(/<h([1-6])>/g, (_, level) => `<h${level} data-eir-heading>`)
    .replace(/<h([1-6]) data-eir-heading>([\s\S]*?)<\/h\1>/g, (match, level, inner) => {
      const slug = headingSlug(inner);
      return slug
        ? `<h${level} id="${slug}">${inner}</h${level}>`
        : `<h${level}>${inner}</h${level}>`;
    });
}

function stashRawTags(line, raw) {
  return line.replace(RAW_TAGS, (match, closing, tag) => {
    const id = raw.push(`<${closing}${tag.toLowerCase()}>`) - 1;
    return `${RAW}${id}${RAW}`;
  });
}

// mirrors the github-style anchors the rulebook's table of contents links to:
// punctuation is dropped and spaces become dashes, so "### 1.1 The board"
// becomes "11-the-board" and "## 7. S.P.L.A.T. v1.4 ..." becomes
// "7-splat-v14-board-state-format"
function headingSlug(inner) {
  return String(inner)
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z]+;|&#\d+;/gi, " ")
    .toLowerCase()
    .replace(/[^a-z0-9 _-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function looksLikeTable(lines, index) {
  if (!lines[index]?.includes("|") || !lines[index + 1]) return false;
  const head = splitRow(lines[index]);
  const sep = splitRow(lines[index + 1]);
  return sep.length >= 2 && sep.length === head.length && sep.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function splitRow(line) {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|")) text = text.slice(0, -1);
  const cells = [];
  let current = "";
  let code = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "`") code = !code;
    if (!code && ch === "\\" && text[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (!code && ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function alignOf(cell) {
  if (cell.startsWith(":") && cell.endsWith(":")) return "center";
  if (cell.endsWith(":")) return "right";
  return "left";
}

function alignAttr(align) {
  return align && align !== "left" ? ` style="text-align:${align}"` : "";
}

function inline(text) {
  return md.renderInline(String(text).replace(/<br\s*\/?>/gi, BREAK)).replaceAll(BREAK, "<br>");
}

function tableHtml(block) {
  const header = splitRow(block[0]);
  const align = splitRow(block[1]).map(alignOf);
  const rows = block.slice(2).map((line) => {
    const cells = splitRow(line);
    return `<tr>${header
      .map((_, index) => `<td${alignAttr(align[index])}>${inline(cells[index] || "")}</td>`)
      .join("")}</tr>`;
  });
  const head = header
    .map((cell, index) => `<th${alignAttr(align[index])}>${inline(cell)}</th>`)
    .join("");
  return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}
