import { renderMarkdown } from "../markdown.js";

export const RULEBOOK_MD = "/eirchess/eirchess_master_rulebook_v2_1.md";
export const RULEBOOK_PDF = "/eirchess/eirchess_master_rulebook_v2_1.pdf";
export const RULEBOOK_NAME = "eirchess_master_rulebook_v2_1";
export const RULEBOOK_VERSION = "2.1";

// the rulebook is plain markdown; the renderer itself lives in src/markdown.js
// so pumpernickel and the other docs can use it without reaching into eirchess
export const renderRulebook = renderMarkdown;

export function rulebookSections(markdown) {
  const sections = [];
  for (const line of String(markdown).split(/\r?\n/)) {
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const inner = match[2];
    const id = inner
      .replace(/<[^>]*>/g, "")
      .replace(/&[a-z]+;|&#\d+;/gi, " ")
      .toLowerCase()
      .replace(/[^a-z0-9 _-]/g, "")
      .trim()
      .replace(/\s+/g, "-");
    if (!id) continue;
    sections.push({
      id,
      level: match[1].length,
      title: inner.replace(/[*_`]/g, ""),
    });
  }
  return sections;
}

export function rulebookFormat(value) {
  const format = Array.isArray(value) ? value[0] : value;
  if (format === "pdf") return "pdf";
  if (format === "md" || format === "markdown") return "md";
  return null;
}
