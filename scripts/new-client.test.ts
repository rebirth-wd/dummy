import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyClient, FILES } from "./new-client.mjs";

// Runs against this repo's real files (in memory, nothing is written), so the test fails the day a file
// changes shape and the script would stop finding a value.
const files = Object.fromEntries(FILES.map((f) => [f, readFileSync(f, "utf8")]));
const run = (opts: { name?: string; slug?: string; url?: string }) => applyClient(files, opts);

describe("new-client script", () => {
  const out = run({ name: 'Smith "Rapid" Plumbing', slug: "smith-plumbing", url: "https://www.smithplumbing.example" });

  it("renames the package and the Worker", () => {
    expect(JSON.parse(out["package.json"]!).name).toBe("smith-plumbing");
    const lock = JSON.parse(out["package-lock.json"]!);
    expect([lock.name, lock.packages[""].name]).toEqual(["smith-plumbing", "smith-plumbing"]);
    expect(out["wrangler.jsonc"]).toContain('"name": "smith-plumbing"');
    expect(out["wrangler.jsonc"]).toContain(String.raw`"CONTACT_FROM": "Smith \"Rapid\" Plumbing website <onboarding@resend.dev>"`);
  });

  it("sets the business name and address, and switches Pulse off until the client has a site key", () => {
    const s = out["src/site.config.ts"]!;
    expect(s).toContain(String.raw`businessName: "Smith \"Rapid\" Plumbing"`);
    expect(s).toContain(String.raw`logo: { before: "Smith \"Rapid\" Plumbing", accent: "", after: "" }`);
    expect(s).toContain('url: "https://www.smithplumbing.example"');
    expect(s).toContain('pulseSiteKey: ""');
    expect(s).toContain("pulseConsentBanner: false");
    expect(s).toContain('unsplashAppName: "smith_plumbing"');
  });

  it("changes nothing else", () => {
    // Every line that differs is one of the settings the script owns.
    const changed = (f: string) => out[f]!.split("\n").filter((line, i) => line !== files[f]!.split("\n")[i]);
    for (const line of changed("src/site.config.ts")) expect(line).toMatch(/^\s*(url|businessName|logo|pulseSiteKey|pulseConsentBanner|unsplashAppName):/);
    for (const line of changed("wrangler.jsonc")) expect(line).toMatch(/"name":|"CONTACT_FROM":/);
    for (const f of ["src/site.config.ts", "wrangler.jsonc", "package.json"]) expect(out[f]!.split("\n")).toHaveLength(files[f]!.split("\n").length);
  });

  it("leaves the address alone when no --url is given", () => {
    const before = files["src/site.config.ts"]!.match(/^\s*url: .*$/m)![0];
    expect(run({ name: "A", slug: "a" })["src/site.config.ts"]).toContain(before);
  });

  it.each([
    [{ name: "", slug: "a" }, "--name and --slug are required"],
    [{ name: "A", slug: "Not A Slug" }, "--slug must be"],
    [{ name: "A", slug: "a", url: "http://a.example/" }, "--url must look like"],
  ])("rejects %j", (opts, msg) => {
    expect(() => run(opts)).toThrow(msg);
  });
});
