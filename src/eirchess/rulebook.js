import { renderMarkdown } from "../markdown.js";

export const RULEBOOK_MD = "/eirchess/eirchess_master_rulebook_v1_3.md";
export const RULEBOOK_PDF = "/eirchess/eirchess_master_rulebook_v1_3.pdf";

// the rulebook is plain markdown; the renderer itself lives in src/markdown.js
// so pumpernickel and the other docs can use it without reaching into eirchess
export const renderRulebook = renderMarkdown;

export function rulebookFormat(value) {
  const format = Array.isArray(value) ? value[0] : value;
  if (format === "pdf") return "pdf";
  if (format === "md" || format === "markdown") return "md";
  return null;
}
