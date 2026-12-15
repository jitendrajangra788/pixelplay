/** Allow a small HTML subset for puzzle descriptions edited in the admin rich editor. */
export function sanitizeRichHtml(input: string) {
  const raw = input.trim();
  if (!raw) return "";

  // Server-safe: strip script/style and on* handlers without a DOM.
  return raw
    .replace(/<\/(?:script|style|iframe|object|embed)[^>]*>/gi, "")
    .replace(/<(?:script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/(?:script|style|iframe|object|embed)>/gi, "")
    .replace(/<(?:script|style|iframe|object|embed)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, ' $1="#"')
    .replace(/<\/?(?!\/?(?:p|br|strong|b|em|i|u|ul|ol|li|h2|h3|blockquote|a|img|table|thead|tbody|tr|th|td|hr)\b)[a-z][^>]*>/gi, "");
}

export function looksLikeHtml(value: string) {
  return /<[a-z][\s\S]*>/i.test(value.trim());
}
