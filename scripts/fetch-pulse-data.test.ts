import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { announce, check, readData, readForm, readSite, refresh, stable } from "./fetch-pulse-data.mjs";

const site = { apiUrl: "https://api.example", siteUrl: "https://site.example", siteKey: "pk_test_site_0001" };
const DATA_URL = "https://api.example/v1/site-data?key=pk_test_site_0001";
/** A build reads past Pulse's cache (pulse-app D70); the three-hourly check reads the cached answer. */
const FRESH_URL = `${DATA_URL}&fresh=1`;
const SNAPSHOT_URL = "https://site.example/pulse-data.json";
const api = { slots: { banner: "Closed Monday" }, collections: { faqs: [{ values: { question: "Q", answer: "A" }, publishedAt: "2026-12-01T00:00:00.000Z" }] } };
const built = { slots: { banner: "Closed Monday" }, collections: { faqs: [{ values: { question: "Q", answer: "A" } }] } };

/** A fetch that answers from a map of address to body (or a status number). Anything else is a network error. */
function web(answers: Record<string, unknown>) {
  const calls: Array<{ url: string; method: string }> = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push({ url, method: init?.method ?? "GET" });
    if (!(url in answers)) throw new TypeError("network");
    const a = answers[url];
    if (typeof a === "number") return new Response("{}", { status: a });
    if (a instanceof Response) return a;
    return Response.json(a);
  }) as typeof fetch;
  return { calls, impl };
}
const tmp = () => {
  const file = join(mkdtempSync(join(tmpdir(), "pulse-data-")), "pulse-data.json");
  writeFileSync(file, '{ "slots": {}, "collections": {} }\n');
  return file;
};

describe("fetch-pulse-data", () => {
  it("reads this repo's site config", () => {
    const s = readSite(readFileSync("src/site.config.ts", "utf8"));
    expect(s.siteUrl).toMatch(/^https:\/\/[^/]+$/);
    expect(s.apiUrl === "" || /^https:\/\/[^/]+$/.test(s.apiUrl)).toBe(true);
    expect(readSite('  url: "https://a.example/",\n  pulseSiteKey: "",\n  pulseApiBase: "https://api.example",')).toEqual({ siteUrl: "https://a.example", siteKey: "", apiUrl: "https://api.example" });
  });
  it("keeps only the values, and refuses anything that is not site data", () => {
    expect(readData(api)).toEqual(built);
    for (const bad of [null, [], { error: "no_site_config" }, { slots: {}, collections: { faqs: "x" } }, { slots: {}, collections: { faqs: [{ title: "x" }] } }, { slots: [], collections: {} }]) expect(readData(bad)).toBeNull();
  });
  it("compares answers whatever order their keys come in", () => {
    expect(stable({ b: 1, a: { d: [2, { z: 1, y: 2 }], c: null } })).toBe(stable({ a: { c: null, d: [2, { y: 2, z: 1 }] }, b: 1 }));
    expect(stable({ a: 1 })).not.toBe(stable({ a: 2 }));
  });
  it("writes the API's answer before a build", async () => {
    const file = tmp();
    expect((await refresh({ ...site, file, fetchImpl: web({ [FRESH_URL]: api }).impl })).source).toBe("api");
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(built);
  });
  it("falls back to what the live site shows, then to the file as it is", async () => {
    const file = tmp();
    expect((await refresh({ ...site, file, fetchImpl: web({ [FRESH_URL]: 503, [SNAPSHOT_URL]: built }).impl })).source).toBe("live");
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(built);
    const untouched = tmp();
    expect((await refresh({ ...site, file: untouched, fetchImpl: web({ [FRESH_URL]: 404 }).impl })).source).toBe("kept");
    expect(JSON.parse(readFileSync(untouched, "utf8"))).toEqual({ slots: {}, collections: {} });
  });
  it("does nothing for a site with no Pulse key", async () => {
    const w = web({});
    expect((await refresh({ ...site, siteKey: "", file: tmp(), fetchImpl: w.impl })).source).toBe("off");
    expect(await check({ ...site, siteKey: "", fetchImpl: w.impl })).toBe("same");
    expect((await announce({ ...site, siteKey: "", fetchImpl: w.impl })).ok).toBe(true);
    expect(w.calls).toEqual([]);
  });
  it("says changed only when the API can be read and differs from the live site", async () => {
    expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [SNAPSHOT_URL]: built }).impl })).toBe("same");
    expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: { ...api, slots: { banner: "Open again" } }, [SNAPSHOT_URL]: built }).impl })).toBe("changed");
    // No snapshot on the live site yet: it was built with nothing from Pulse.
    expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [SNAPSHOT_URL]: 404 }).impl })).toBe("changed");
    expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: { slots: {}, collections: {} }, [SNAPSHOT_URL]: 404 }).impl })).toBe("same");
    expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: 503, [SNAPSHOT_URL]: built }).impl })).toBe("same");
    expect(await check({ ...site, fetchImpl: web({}).impl })).toBe("same");
  });
  describe("the enquiry form's settings (pulse-app D71)", () => {
    const FORM_URL = "https://api.example/v1/widget/config?key=pk_test_site_0001";
    const config = {
      siteName: "Test",
      form: {
        projects: [{ value: "a", label: "A" }],
        required: ["timing", "phone", "name"],
        questions: [
          { id: "layout", label: " Is the layout changing? ", type: "buttons", options: ["Yes", "No"], required: true },
          { id: "home", label: "What kind of home?", type: "dropdown", options: ["House", "Unit"], projects: ["a"] },
          // Not askable: one answer, a repeated id, no wording.
          { id: "one", label: "Only one", options: ["Yes"] },
          { id: "layout", label: "Again", options: ["Yes", "No"] },
          { id: "blank", label: " ", options: ["Yes", "No"] },
        ],
      },
    };
    const form = {
      required: ["timing", "phone"],
      questions: [
        { id: "layout", label: "Is the layout changing?", options: ["Yes", "No"], required: true },
        { id: "home", label: "What kind of home?", options: ["House", "Unit"], projects: ["a"] },
      ],
    };

    it("keeps the compulsory questions and the askable own questions", () => {
      expect(readForm(config)).toEqual(form);
      expect(readForm({ form: {} })).toEqual({ required: [], questions: [] });
      for (const bad of [null, [], { error: "origin_not_allowed" }, { form: "x" }]) expect(readForm(bad)).toBeNull();
    });
    it("a build writes them beside the owner's content, asking as this site", async () => {
      const file = tmp();
      const w = web({ [FRESH_URL]: api, [FORM_URL]: config });
      const seen: Array<Record<string, string>> = [];
      const impl = ((input: string | URL | Request, init?: RequestInit) => (seen.push(init?.headers as Record<string, string>), w.impl(input, init))) as typeof fetch;
      expect((await refresh({ ...site, file, fetchImpl: impl })).source).toBe("api");
      expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ ...built, form });
      expect(seen[w.calls.findIndex((c) => c.url === FORM_URL)]!.origin).toBe("https://site.example");
    });
    it("when Pulse's form settings cannot be read, a build keeps the ones the live site has", async () => {
      const file = tmp();
      expect((await refresh({ ...site, file, fetchImpl: web({ [FRESH_URL]: api, [FORM_URL]: 503, [SNAPSHOT_URL]: { ...built, form } }).impl })).source).toBe("api");
      expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ ...built, form });
    });
    it("a change to them is a change; not being able to read them is not", async () => {
      const live = { ...built, form };
      expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [FORM_URL]: config, [SNAPSHOT_URL]: live }).impl })).toBe("same");
      const edited = { ...config, form: { ...config.form, required: ["timing"] } };
      expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [FORM_URL]: edited, [SNAPSHOT_URL]: live }).impl })).toBe("changed");
      // The live site was built before it read form settings.
      expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [FORM_URL]: config, [SNAPSHOT_URL]: built }).impl })).toBe("changed");
      expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [FORM_URL]: 503, [SNAPSHOT_URL]: live }).impl })).toBe("same");
      expect(await check({ ...site, fetchImpl: web({ [DATA_URL]: api, [SNAPSHOT_URL]: live }).impl })).toBe("same");
    });
  });
  it("after a deploy asks Pulse to read the config, and fails only on a mistake in the file", async () => {
    const REFRESH = "https://api.example/v1/site-config/refresh?key=pk_test_site_0001";
    const ok = web({ [REFRESH]: { status: "synced", version: 1, collections: 1, slots: 1, features: ["enquiries"] } });
    expect(await announce({ ...site, fetchImpl: ok.impl })).toEqual({ ok: true, message: "Pulse read the site's config: 1 collection(s), 1 slot(s), features enquiries." });
    expect(ok.calls).toEqual([{ url: REFRESH, method: "POST" }]);
    const bad = await announce({ ...site, fetchImpl: web({ [REFRESH]: Response.json({ error: "config_invalid", message: "at slots.0.options", problems: { "slots.0.options": "A select field needs its choices." } }, { status: 422 }) }).impl });
    expect(bad.ok).toBe(false);
    expect(bad.message).toContain("slots.0.options");
    // waitMs 0: these now ask more than once (see the next test); the wait between tries is skipped, the outcome is the same.
    expect((await announce({ ...site, waitMs: 0, fetchImpl: web({ [REFRESH]: 502 }).impl })).ok).toBe(true);
    expect((await announce({ ...site, waitMs: 0, fetchImpl: web({}).impl })).ok).toBe(true);
  });
  it("asks again when the file deployed a moment ago is not served yet, and stops at the first answer", async () => {
    const REFRESH = "https://api.example/v1/site-config/refresh?key=pk_test_site_0001";
    let n = 0;
    const impl = (async () => (++n < 3 ? Response.json({ error: "config_not_found" }, { status: 404 }) : Response.json({ status: "synced", version: 1, collections: 2, slots: 0, features: [] }))) as typeof fetch;
    expect(await announce({ ...site, waitMs: 0, fetchImpl: impl })).toEqual({ ok: true, message: "Pulse read the site's config: 2 collection(s), 0 slot(s), features none." });
    expect(n).toBe(3);
    const never = web({ [REFRESH]: 404 });
    const out = await announce({ ...site, waitMs: 0, tries: 4, fetchImpl: never.impl });
    expect(out.ok).toBe(true);
    expect(out.message).toContain("could not read");
    expect(never.calls).toHaveLength(4);
  });
  it("asks again when Pulse was served the config from before this deploy", async () => {
    let n = 0;
    const stale = { status: "synced", version: 1, collections: 1, slots: 3, features: [] };
    const impl = (async () => Response.json(++n < 3 ? stale : { ...stale, collections: 3 })) as typeof fetch;
    expect(await announce({ ...site, waitMs: 0, expected: { collections: 3, slots: 3 }, fetchImpl: impl })).toEqual({ ok: true, message: "Pulse read the site's config: 3 collection(s), 3 slot(s), features none." });
    expect(n).toBe(3);
    // Still the old copy after every try: the deploy does not fail, and the message says what to do.
    n = -100;
    const out = await announce({ ...site, waitMs: 0, tries: 2, expected: { collections: 3, slots: 3 }, fetchImpl: impl });
    expect(out.ok).toBe(true);
    expect(out.message).toContain("older copy");
  });
});
