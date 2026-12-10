// A small, dependency-free HTML -> readable text converter for sokko.ai pages.
//
// It is a single-pass tag scanner, not a DOM. It tracks nesting depth for the
// elements it drops (scripts, styles, navigation, buttons, ...), so a nested
// <header> inside a <header> is removed in full. Headings, paragraphs, lists,
// tables and code blocks keep a markdown-like shape so the model can quote
// them. Everything else collapses to plain text.

const DROP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "canvas",
  "iframe",
  "object",
  "embed",
  "nav",
  "aside",
  "header",
  "footer",
  "button",
  "dialog",
  "select",
  "form",
  "input",
  "textarea",
  "head",
]);

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

// Elements that start and end a line.
const BLOCK_TAGS = new Set([
  "p",
  "div",
  "section",
  "article",
  "main",
  "blockquote",
  "figure",
  "figcaption",
  "dl",
  "dt",
  "dd",
  "details",
  "summary",
  "address",
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rarr: "→",
  larr: "←",
  copy: "©",
  trade: "™",
  laquo: "«",
  raquo: "»",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  middot: "·",
  bull: "•",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const isHex = entity[1] === "x" || entity[1] === "X";
      const code = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    const named = NAMED_ENTITIES[entity.toLowerCase()];
    return named ?? match;
  });
}

/** The document `<title>`, decoded, or null when there is none. */
export function extractTitle(html: string): string | null {
  const match = /<title[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html);
  if (!match) return null;
  const title = decodeEntities(match[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return title.length > 0 ? title : null;
}

/**
 * Pick the part of the document that carries the page content: the first
 * `<article>`, else `<main>`, else `<body>`, else the whole string.
 */
export function selectContentRoot(html: string): string {
  for (const tag of ["article", "main", "body"]) {
    const open = new RegExp(`<${tag}(?:\\s[^>]*)?>`, "i").exec(html);
    if (!open) continue;
    const start = open.index;
    const closeIndex = findMatchingClose(html, tag, start + open[0].length);
    return closeIndex === -1 ? html.slice(start) : html.slice(start, closeIndex);
  }
  return html;
}

function findMatchingClose(html: string, tag: string, from: number): number {
  const re = new RegExp(`<(/?)${tag}(?:\\s[^>]*)?>`, "gi");
  re.lastIndex = from;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    if (match[1] === "/") {
      depth -= 1;
      if (depth === 0) return match.index;
    } else if (!match[0].endsWith("/>")) {
      depth += 1;
    }
  }
  return -1;
}

const TOKEN_RE = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<\/?([a-zA-Z][a-zA-Z0-9:-]*)\b([^>]*)>/g;

interface ListFrame {
  ordered: boolean;
  count: number;
}

/** Convert HTML to readable text. Scripts, styles, chrome and buttons are dropped. */
export function htmlToText(html: string): string {
  const source = selectContentRoot(html);
  const out: string[] = [];
  const lists: ListFrame[] = [];
  let dropDepth = 0;
  let preDepth = 0;
  let cellIndex = 0;
  let lastIndex = 0;

  const emitText = (raw: string) => {
    if (dropDepth > 0 || raw.length === 0) return;
    const decoded = decodeEntities(raw);
    if (preDepth > 0) {
      out.push(decoded);
      return;
    }
    const collapsed = decoded.replace(/\s+/g, " ");
    if (collapsed.length === 0) return;
    out.push(collapsed);
  };

  const newline = (count = 1) => {
    if (dropDepth > 0) return;
    out.push("\n".repeat(count));
  };

  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(source)) !== null) {
    emitText(source.slice(lastIndex, match.index));
    lastIndex = match.index + match[0].length;

    const name = match[1]?.toLowerCase();
    if (!name) continue; // comment, CDATA, doctype
    const isClose = match[0].startsWith("</");
    const attrs = match[2] ?? "";
    const selfClosing = attrs.trimEnd().endsWith("/") || VOID_TAGS.has(name);

    if (DROP_TAGS.has(name)) {
      if (selfClosing) continue;
      if (isClose) dropDepth = Math.max(0, dropDepth - 1);
      else dropDepth += 1;
      continue;
    }
    if (dropDepth > 0) continue;

    if (name === "pre") {
      if (isClose) {
        preDepth = Math.max(0, preDepth - 1);
        out.push("\n```\n\n");
      } else {
        preDepth += 1;
        out.push("\n\n```\n");
      }
      continue;
    }
    if (preDepth > 0) continue; // keep code blocks verbatim; ignore inner tags

    const heading = /^h([1-6])$/.exec(name);
    if (heading) {
      const level = Number(heading[1]);
      if (isClose) newline(2);
      else out.push("\n\n" + "#".repeat(level) + " ");
      continue;
    }

    switch (name) {
      case "br":
        newline();
        break;
      case "hr":
        out.push("\n\n---\n\n");
        break;
      case "ul":
      case "ol":
        if (isClose) {
          lists.pop();
          if (lists.length === 0) newline();
        } else {
          lists.push({ ordered: name === "ol", count: 0 });
        }
        break;
      case "table":
        newline(2);
        break;
      case "li": {
        if (isClose) break;
        const frame = lists[lists.length - 1];
        const indent = "  ".repeat(Math.max(0, lists.length - 1));
        if (frame?.ordered) {
          frame.count += 1;
          out.push(`\n${indent}${frame.count}. `);
        } else {
          out.push(`\n${indent}- `);
        }
        break;
      }
      case "tr":
        if (isClose) break;
        newline();
        cellIndex = 0;
        break;
      case "th":
      case "td":
        if (isClose) break;
        if (cellIndex > 0) out.push(" | ");
        cellIndex += 1;
        break;
      case "code":
        out.push("`");
        break;
      default:
        if (BLOCK_TAGS.has(name)) newline(isClose ? 2 : 1);
    }
  }
  emitText(source.slice(lastIndex));

  return tidy(out.join(""));
}

/** Trim line ends, collapse blank runs, and drop empty bullets. */
function tidy(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, "").replace(/^[ \t]+(?=[^ \t-])/g, (m) => m))
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+(?=\n)/g, "\n")
    .replace(/^(?:[ \t]*-[ \t]*)$/gm, "")
    .replace(/(?<!`)``(?!`)/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface Truncated {
  text: string;
  truncated: boolean;
  totalChars: number;
}

/** Cap text at `maxChars`, breaking at a line end when one is close. */
export function truncateText(text: string, maxChars: number): Truncated {
  const totalChars = text.length;
  if (totalChars <= maxChars) return { text, truncated: false, totalChars };
  let cut = text.lastIndexOf("\n", maxChars);
  if (cut < maxChars * 0.8) cut = maxChars;
  const head = text.slice(0, cut).trimEnd();
  return {
    text: `${head}\n\n[Truncated: the page has ${totalChars} characters of text; this is the first ${head.length}.]`,
    truncated: true,
    totalChars,
  };
}
