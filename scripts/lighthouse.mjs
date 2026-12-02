// Lighthouse mobile audit of the built site (astro preview must be running, or pass BASE_URL).
// Uses the Playwright Chromium (cloud: /opt/pw-browsers). Fails if any category on any page scores below MIN.
// One Lighthouse run is noisy (a shared CI runner can cost several points), so a page with a score under MIN is
// measured LH_RUNS times in all and judged on the median of each category (D43). A page that is really under MIN
// still fails; the threshold itself is unchanged.
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:4321";
const MIN = Number(process.env.LH_MIN ?? 95);
// One service page and one project page, whichever this client has (first by file name).
const first = (dir) => readdirSync(`src/content/${dir}`).filter((f) => f.endsWith(".md")).sort().slice(0, 1).map((f) => `/${dir}/${f.replace(/\.md$/, "")}/`);
// The supply-only price list, when this client has products (src/content/products.ts) and so has the page.
const supplySlug = /\n {2}supply:\s*\{\s*slug:\s*"([^"]+)"/.exec(readFileSync("src/content/pages.ts", "utf8"))?.[1];
const supply = supplySlug && /^\s*id:\s*"/m.test(readFileSync("src/content/products.ts", "utf8")) ? [`/${supplySlug}/`] : [];
const pages = (process.env.LH_PAGES ?? ["/", "/services/", ...first("services"), "/projects/", ...first("projects"), "/about/", "/faq/", "/get-a-quote/", ...supply].join(",")).split(",");
const chrome = await launch({ chromePath: process.env.CHROME_PATH ?? chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
mkdirSync("lighthouse", { recursive: true });
const rows = [];
let failed = false;
const RUNS = Math.max(1, Number(process.env.LH_RUNS ?? 3));
const audit = async (path) => (await lighthouse(BASE + path, { port: chrome.port, output: "json", logLevel: "error" }, undefined)).lhr;
const scores = (lhr) => Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, Math.round((c.score ?? 0) * 100)]));
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const path of pages) {
  let lhr = await audit(path);
  let s = scores(lhr);
  let runs = 1;
  if (Object.values(s).some((v) => v < MIN) && RUNS > 1) {
    const all = [lhr];
    while (all.length < RUNS) all.push(await audit(path));
    runs = all.length;
    console.log(`  ${path} first run ${JSON.stringify(s)}; all ${runs} runs: ${all.map((l) => JSON.stringify(scores(l))).join(" ")}`);
    s = Object.fromEntries(Object.keys(s).map((k) => [k, median(all.map((l) => scores(l)[k]))]));
    // Report the run whose performance score is the median one, so the saved JSON matches the verdict.
    lhr = all.find((l) => scores(l).performance === s.performance) ?? lhr;
  }
  rows.push({ path, ...s, runs, lcp: lhr.audits["largest-contentful-paint"].displayValue, cls: lhr.audits["cumulative-layout-shift"].displayValue });
  writeFileSync(`lighthouse/${path.replace(/\W+/g, "_") || "home"}.json`, JSON.stringify(lhr));
  for (const [k, v] of Object.entries(s)) if (v < MIN) {
    failed = true;
    const bad = Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 1 && lhr.categories[k].auditRefs.some((r) => r.id === a.id && r.weight > 0));
    console.log(`  ${path} ${k}=${v} (median of ${runs}): ${bad.map((a) => a.id).join(", ")}`);
  }
}
await chrome.kill();
console.table(rows);
if (failed) {
  console.error(`Some scores are below ${MIN}.`);
  process.exit(1);
}
