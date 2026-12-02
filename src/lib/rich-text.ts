/**
 * Writes rich text from Pulse (a blog post's body, pulse-app D72) as HTML. Pulse stores it as a tree of plain
 * parts, never as HTML, and this turns only the parts it knows into tags, with every character of the owner's
 * text escaped. Anything else in the tree is left out, so a post can never put markup or script on a page.
 * The same rules as `richTextToHtml` in @rebirth-wd/shared; kept here until the site takes that package.
 */
type Node = { type?: unknown; text?: unknown; attrs?: Record<string, unknown>; marks?: unknown; content?: unknown };

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => ESCAPES[ch]!);

/** A link an owner may add: a web page, an email address, a phone number, or a page of this site. */
export const isSafeHref = (href: unknown): href is string =>
  typeof href === "string" && href.length <= 600 && (/^https:\/\/[^\s]+$/.test(href) || /^mailto:[^\s]+@[^\s]+$/.test(href) || /^tel:[0-9+() -]+$/.test(href) || /^\/(?!\/)[^\s]*$/.test(href));
const isImageSrc = (src: unknown): src is string => typeof src === "string" && src.length <= 600 && /^https:\/\/[^\s]+$/.test(src);

const TAGS: Record<string, string> = { paragraph: "p", blockquote: "blockquote", bulletList: "ul", orderedList: "ol", listItem: "li" };
const children = (n: Node, depth: number) => (Array.isArray(n.content) ? (n.content as Node[]).map((c) => nodeHtml(c, depth + 1)).join("") : "");

function nodeHtml(n: Node, depth: number): string {
  if (typeof n !== "object" || n === null || depth > 12) return "";
  switch (n.type) {
    case "text": {
      if (typeof n.text !== "string") return "";
      let out = escapeHtml(n.text);
      for (const m of (Array.isArray(n.marks) ? n.marks : []) as Node[]) {
        if (m?.type === "bold") out = `<strong>${out}</strong>`;
        else if (m?.type === "italic") out = `<em>${out}</em>`;
        else if (m?.type === "link" && isSafeHref(m.attrs?.href)) out = `<a href="${escapeHtml(m.attrs.href)}"${m.attrs.href.startsWith("https://") ? ' rel="noopener"' : ""}>${out}</a>`;
      }
      return out;
    }
    case "hardBreak":
      return "<br>";
    case "horizontalRule":
      return "<hr>";
    case "image": {
      const src = n.attrs?.src;
      const alt = n.attrs?.alt;
      return isImageSrc(src) && typeof alt === "string" ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async">` : "";
    }
    case "heading": {
      const tag = n.attrs?.level === 3 ? "h3" : "h2";
      return `<${tag}>${children(n, depth)}</${tag}>`;
    }
    default: {
      const tag = typeof n.type === "string" ? TAGS[n.type] : undefined;
      return tag ? `<${tag}>${children(n, depth)}</${tag}>` : "";
    }
  }
}

const isDoc = (v: unknown): v is { content: Node[] } => typeof v === "object" && v !== null && (v as Node).type === "doc" && Array.isArray((v as Node).content);

/** The document as HTML, or "" when it is not one. */
export const richTextToHtml = (doc: unknown): string => (isDoc(doc) ? doc.content.map((n) => nodeHtml(n, 1)).join("") : "");

function nodeText(n: Node, depth: number): string {
  if (typeof n !== "object" || n === null || depth > 12) return "";
  if (n.type === "text") return typeof n.text === "string" ? n.text : "";
  if (n.type === "hardBreak") return " ";
  return Array.isArray(n.content) ? `${(n.content as Node[]).map((c) => nodeText(c, depth + 1)).join("")} ` : "";
}

/** The words alone, for a summary. `max` cuts at a word and adds "…". */
export function richTextToPlain(doc: unknown, max?: number): string {
  const text = (isDoc(doc) ? doc.content.map((n) => nodeText(n, 1)).join("") : "").replace(/\s+/g, " ").trim();
  if (!max || text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), Math.floor(max / 2))).trimEnd()}…`;
}
