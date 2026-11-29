// Lighthouse mobile audit of the built site (astro preview must be running, or pass BASE_URL).
// Uses the Playwright Chromium (cloud: /opt/pw-browsers). Fails if any category on any page scores below MIN.
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:4321";
const MIN = Number(process.env.LH_MIN ?? 95);
const pages = (process.env.LH_PAGES ?? "/,/services/,/services/kitchens/,/projects/,/projects/bulimba-kitchen/,/about/,/faq/,/get-a-price/").split(",");
const chrome = await launch({ chromePath: process.env.CHROME_PATH ?? chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
mkdirSync("lighthouse", { recursive: true });
const rows = [];
let failed = false;
for (const path of pages) {
  const { lhr } = await lighthouse(BASE + path, { port: chrome.port, output: "json", logLevel: "error" }, undefined);
  const s = Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, Math.round((c.score ?? 0) * 100)]));
  rows.push({ path, ...s, lcp: lhr.audits["largest-contentful-paint"].displayValue, cls: lhr.audits["cumulative-layout-shift"].displayValue });
  writeFileSync(`lighthouse/${path.replace(/\W+/g, "_") || "home"}.json`, JSON.stringify(lhr));
  for (const [k, v] of Object.entries(s)) if (v < MIN) {
    failed = true;
    const bad = Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 1 && lhr.categories[k].auditRefs.some((r) => r.id === a.id && r.weight > 0));
    console.log(`  ${path} ${k}=${v}: ${bad.map((a) => a.id).join(", ")}`);
  }
}
await chrome.kill();
console.table(rows);
if (failed) {
  console.error(`Some scores are below ${MIN}.`);
  process.exit(1);
}
