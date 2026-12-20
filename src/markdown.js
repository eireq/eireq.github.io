import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const BREAK = "%%EIRBR%%";
const SLOT = "%%EIRSLOT%%";
const TAG = "%%EIRTAG";

// the docs use a few bare html tags for collapsible sections and inline
// emphasis. only these are allowed through, and never with attributes, so a
// doc can never inject a script or an event handler.
const RAW_TAGS = /<(\/?)(details|summary|strong|em|b|i|code)\s*>/gi;
const TAGGED_ATTR = /<(?:details|summary|strong|em|b|i|code)\s+[^<>]*>/i;
const BLOCK_TAGS = /^\s*<\/?(?:details|summary)\s*>/i;

// markdown-it has no tables or raw html. the eire docs use both, so those
// blocks are rendered separately and stitched back into the html.
export function renderMarkdown(markdown) {
  const tables = [];
  const tags = [];
  const lines = String(markdown).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let fence = null;

  // whitelisted tags become placeholders first, then any remaining angle
  // brackets are escaped so stray markup stays visible text. a line that
  // carries attributes on a whitelisted tag is left entirely as text.
  const protect = (line) => {
    if (TAGGED_ATTR.test(line)) return escapeHtml(line);
    return line
      .replace(RAW_TAGS, (match, closing, tag) => {
        const id = tags.push(`<${closing}${tag.toLowerCase()}>`) - 1;
        return `${TAG}${id}%%`;
      })
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const opener = line.match(/^(`{3,}|~{3,})/);
    if (opener) {
      const mark = opener[1][0];
      fence = fence === mark ? null : fence || mark;
      out.push(line);
      continue;
    }
    if (fence) {
      out.push(line);
      continue;
    }
    if (looksLikeTable(lines, i)) {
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
    if (BLOCK_TAGS.test(line)) {
      out.push("", `${SLOT}${tables.push(protect(line.trim())) - 1}`, "");
      continue;
    }
    out.push(protect(line));
  }

  return md
    .render(out.join("\n"))
    .replace(/<p>%%EIRSLOT%%(\d+)<\/p>/g, (_, id) => tables[Number(id)] || "")
    .replace(/<p>(%%EIRTAG\d+%%)<\/p>/g, "$1")
    .replace(/%%EIRTAG(\d+)%%/g, (_, id) => tags[Number(id)] || "")
    .replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (match, level, inner) => {
      const slug = headingSlug(inner);
      return slug ? `<h${level} id="${slug}">${inner}</h${level}>` : match;
    });
}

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

function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
