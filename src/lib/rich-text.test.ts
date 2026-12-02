import { describe, expect, it } from "vitest";
import { richTextToHtml, richTextToPlain } from "./rich-text";

const p = (...content: unknown[]) => ({ type: "paragraph", content });
const t = (text: string, marks?: unknown[]) => ({ type: "text", text, ...(marks ? { marks } : {}) });
const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("rich text from Pulse", () => {
  it("writes the parts it knows, with every character escaped", () => {
    const d = doc(
      { type: "heading", attrs: { level: 3 }, content: [t(`<b>"Tom & Jerry's"</b>`)] },
      p(t("a", [{ type: "bold" }, { type: "italic" }]), { type: "hardBreak" }, t("b", [{ type: "link", attrs: { href: "https://example.com/?a=1&b=2" } }]), t("c", [{ type: "link", attrs: { href: "/about/" } }])),
      { type: "bulletList", content: [{ type: "listItem", content: [p(t("one"))] }] },
      { type: "blockquote", content: [p(t("said"))] },
      { type: "image", attrs: { src: "https://img.example/a.jpg", alt: `"quoted"` } },
      { type: "horizontalRule" },
    );
    expect(richTextToHtml(d)).toBe(
      `<h3>&lt;b&gt;&quot;Tom &amp; Jerry&#39;s&quot;&lt;/b&gt;</h3><p><em><strong>a</strong></em><br><a href="https://example.com/?a=1&amp;b=2" rel="noopener">b</a><a href="/about/">c</a></p><ul><li><p>one</p></li></ul><blockquote><p>said</p></blockquote><img src="https://img.example/a.jpg" alt="&quot;quoted&quot;" loading="lazy" decoding="async"><hr>`,
    );
  });
  it("leaves out what it does not know and any unsafe address", () => {
    const d = doc(
      { type: "script", content: [t("alert(1)")] },
      { type: "html", attrs: { html: "<script>alert(1)</script>" } },
      p(t("x", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]), t("y", [{ type: "link", attrs: { href: "//evil.example" } }])),
      { type: "image", attrs: { src: "javascript:alert(1)", alt: "x" } },
      { type: "image", attrs: { src: "http://img.example/a.jpg", alt: "x" } },
      { type: "heading", attrs: { level: "1 onclick=x" }, content: [t("h")] },
    );
    expect(richTextToHtml(d)).toBe("<p>xy</p><h2>h</h2>");
  });
  it("is empty for anything that is not a document", () => {
    for (const v of [null, undefined, "<p>hi</p>", 3, {}, { type: "doc" }, { type: "doc", content: "x" }]) expect(richTextToHtml(v)).toBe("");
    expect(richTextToPlain("<p>hi</p>")).toBe("");
  });
  it("gives the words alone, cut at a word", () => {
    const d = doc({ type: "heading", attrs: { level: 2 }, content: [t("Our new showroom")] }, p(t("Opens in March."), { type: "hardBreak" }, t("Come and see.")));
    expect(richTextToPlain(d)).toBe("Our new showroom Opens in March. Come and see.");
    expect(richTextToPlain(d, 24)).toBe("Our new showroom Opens…");
  });
});
