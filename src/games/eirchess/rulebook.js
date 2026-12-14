import MarkdownIt from "markdown-it";

export const RULEBOOK_MD = "/eirchess/eirchess_master_rulebook_v1_3.md";
export const RULEBOOK_PDF = "/eirchess/eirchess_master_rulebook_v1_3.pdf";

const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
const BREAK = "%%EIRBR%%";

// markdown-it has no tables. the rulebook uses them, so those blocks are
// rendered separately and stitched back into the html.
export function renderRulebook(markdown) {
  const tables = [];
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
      out.push("", `EIRTABLESLOT${id}`, "");
      continue;
    }
    out.push(line);
  }

  return md.render(out.join("\n")).replace(/<p>EIRTABLESLOT(\d+)<\/p>/g, (_, id) => tables[Number(id)] || "");
}

export function rulebookFormat(value) {
  const format = Array.isArray(value) ? value[0] : value;
  if (format === "pdf") return "pdf";
  if (format === "md" || format === "markdown") return "md";
  return null;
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
