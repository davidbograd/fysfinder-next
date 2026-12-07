// Plain-text FAQ answers for FAQPage JSON-LD. Markdown syntax is stripped so
// the schema text matches what a reader sees, without link URLs or markers.

export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^#{1,6}[ \t]+/gm, "")
    .replace(/^\s*[-*+][ \t]+/gm, "")
    .replace(/^\s*\d+[.)][ \t]+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
