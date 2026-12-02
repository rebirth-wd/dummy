import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRedirects, toRedirectsFile } from "./redirects";

describe("redirect map", () => {
  it("parses the site's redirects.yaml", () => {
    const list = parseRedirects(readFileSync("src/content/redirects.yaml", "utf8"));
    // An empty list is fine (a brand-new business has no old URLs); every rule becomes one line.
    expect(toRedirectsFile(list).split("\n").filter(Boolean)).toHaveLength(list.length);
    expect(toRedirectsFile(parseRedirects("- { from: /contact, to: /get-a-quote/ }"))).toBe("/contact /get-a-quote/ 301\n");
  });
  it("keeps explicit status codes", () => {
    expect(toRedirectsFile(parseRedirects("- { from: /a, to: /b/, status: 302 }"))).toBe("/a /b/ 302\n");
  });
  it.each([
    ["- { from: a, to: /b/ }", "must start with /"],
    ["- { from: /a, to: javascript:alert(1) }", "path or https"],
    ["- { from: /a, to: /b/, status: 200 }", "bad status"],
    ["- { from: /a, to: /b/ }\n- { from: /a, to: /c/ }", "duplicate"],
  ])("rejects %s", (src, msg) => {
    expect(() => parseRedirects(src)).toThrow(msg);
  });
});
