import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRedirects, toRedirectsFile } from "./redirects";

describe("redirect map", () => {
  it("parses the site's redirects.yaml", () => {
    const list = parseRedirects(readFileSync("src/content/redirects.yaml", "utf8"));
    expect(list.length).toBeGreaterThan(0);
    expect(toRedirectsFile(list)).toContain("/contact /get-a-price/ 301\n");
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
