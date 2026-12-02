#!/usr/bin/env node
/**
 * Keeps the site in step with what the owner changes in the Pulse dashboard (pulse-app D67), with no hand edits.
 *
 *   node scripts/fetch-pulse-data.mjs             read GET <api>/v1/site-data?key=<site key> (and the enquiry form's settings from
 *                                                 GET <api>/v1/widget/config) and rewrite src/content/pulse-data.json
 *   node scripts/fetch-pulse-data.mjs --check     print "changed" or "same": does the API differ from the live site's /pulse-data.json?
 *   node scripts/fetch-pulse-data.mjs --announce  after a deploy: ask Pulse to read this site's /pulse.config.json again
 *
 * Run by the deploy workflow only. If the API cannot be read, the write falls back to what the live site already
 * shows, and failing that leaves the committed (empty) file alone: a deploy never fails, and never drops the
 * owner's content, because the API was down for a minute. A site with no Pulse site key does nothing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The parts of src/site.config.ts this script needs. */
export function readSite(source) {
  const pick = (name) => new RegExp(`^\\s*${name}:\\s*"([^"]*)"`, "m").exec(source)?.[1] ?? "";
  return { siteUrl: pick("url").replace(/\/+$/, ""), siteKey: pick("pulseSiteKey"), apiUrl: pick("pulseApiBase").replace(/\/+$/, "") };
}

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/** { slots, collections: { key: [{ values }] } } from the API's answer or the live snapshot, or null if it is not that. */
export function readData(body) {
  if (!isObject(body) || !isObject(body.slots) || !isObject(body.collections)) return null;
  const collections = {};
  for (const [key, list] of Object.entries(body.collections)) {
    if (!Array.isArray(list) || !list.every((e) => isObject(e) && isObject(e.values))) return null;
    // Only the values: publish times would make every comparison a change for no visible difference.
    collections[key] = list.map((e) => ({ values: e.values }));
  }
  const form = readForm(body);
  return { slots: body.slots, collections, ...(form ? { form } : {}) };
}

/**
 * The enquiry form's settings from the Pulse dashboard (pulse-app D69, D71), from the form config the Pulse form
 * itself reads (or from this site's own snapshot): which questions are compulsory and the business's own questions.
 * The plain form is built from these, so it asks what the dashboard says without a hand edit. null if unreadable.
 */
export function readForm(body) {
  const form = isObject(body) ? body.form : null;
  if (!isObject(form)) return null;
  const text = (v, max) => (typeof v === "string" && v.trim() && v.trim().length <= max ? v.trim() : null);
  const required = (Array.isArray(form.required) ? form.required : []).filter((f) => ["budget", "timing", "suburb", "phone"].includes(f));
  const questions = [];
  for (const q of Array.isArray(form.questions) ? form.questions : []) {
    if (!isObject(q) || typeof q.id !== "string" || !/^[A-Za-z0-9_-]{1,30}$/.test(q.id) || questions.some((x) => x.id === q.id)) continue;
    const label = text(q.label, 200);
    const options = Array.isArray(q.options) ? q.options.map((o) => text(o, 60)).filter(Boolean) : [];
    if (!label || options.length < 2) continue;
    const projects = Array.isArray(q.projects) ? q.projects.filter((v) => typeof v === "string" && v) : [];
    questions.push({ id: q.id, label, options, ...(q.required === true ? { required: true } : {}), ...(projects.length ? { projects } : {}) });
  }
  return { required, questions };
}

/** JSON with object keys in order, so two equal answers always compare equal. */
export function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (isObject(value))
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`)
      .join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

async function getJson(url, fetchImpl, headers = {}) {
  try {
    const res = await fetchImpl(url, { headers: { accept: "application/json", ...headers }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** `fresh` skips Pulse's five-minute cache: a build must use what was published a moment ago ("Publish now", pulse-app D70). */
const dataUrl = ({ apiUrl, siteKey }, fresh = false) => `${apiUrl}/v1/site-data?key=${encodeURIComponent(siteKey)}${fresh ? "&fresh=1" : ""}`;

/** The form config is public but only answers a site Pulse knows, so the request says which site is asking. */
const formNow = async ({ apiUrl, siteUrl, siteKey }, fetchImpl) => readForm(await getJson(`${apiUrl}/v1/widget/config?key=${encodeURIComponent(siteKey)}`, fetchImpl, { origin: siteUrl }));

/** With the form's settings: Pulse's as they are now, or else the ones the live site was built with. */
const withForm = (data, form, live) => {
  const use = form ?? live?.form;
  return use ? { ...data, form: use } : { slots: data.slots, collections: data.collections };
};

/** Where the answer came from: "api", "live" (the site as deployed now), "kept" (file left alone) or "off" (no site key). */
export async function refresh({ apiUrl, siteUrl, siteKey, file, fetchImpl = fetch }) {
  if (!siteKey || !apiUrl) return { source: "off", data: null };
  let data = readData(await getJson(dataUrl({ apiUrl, siteKey }, true), fetchImpl));
  let source = "api";
  const form = await formNow({ apiUrl, siteUrl, siteKey }, fetchImpl);
  const live = data && form ? null : readData(await getJson(`${siteUrl}/pulse-data.json`, fetchImpl));
  if (!data) {
    data = live;
    source = "live";
  }
  if (!data) return { source: "kept", data: null };
  data = withForm(data, form, live);
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  return { source, data };
}

/** "changed" when the API can be read and differs from what the live site was built with. Anything unreadable is "same". */
export async function check({ apiUrl, siteUrl, siteKey, fetchImpl = fetch }) {
  if (!siteKey || !apiUrl) return "same";
  const data = readData(await getJson(dataUrl({ apiUrl, siteKey }), fetchImpl));
  if (!data) return "same";
  const live = readData(await getJson(`${siteUrl}/pulse-data.json`, fetchImpl));
  // Form settings that cannot be read now count as the ones the live site has: never a change by themselves.
  const now = withForm(data, await formNow({ apiUrl, siteUrl, siteKey }, fetchImpl), live);
  // A live site with no snapshot yet was built without Pulse data: that is the empty answer.
  return stable(now) === stable(live ?? { slots: {}, collections: {} }) ? "same" : "changed";
}

/** How many collections and slots the config this deploy built has, or null when there is no such file. */
export function builtCounts(file) {
  try {
    const built = JSON.parse(readFileSync(file, "utf8"));
    return { collections: (built.collections ?? []).length, slots: (built.slots ?? []).length };
  } catch {
    return null;
  }
}

/**
 * Tells Pulse the site's config may have changed. Pulse fetches /pulse.config.json from the site itself, so this
 * carries no data and needs no secret. `ok: false` only when Pulse read the file and found a mistake in it.
 * `expected` is how many collections and slots the config just built has: an answer with other numbers means
 * Pulse was served the file from before this deploy, so it is asked again.
 * @param {{ apiUrl: string, siteKey: string, fetchImpl?: typeof fetch, tries?: number, waitMs?: number, expected?: { collections: number, slots: number } | null }} options
 */
export async function announce({ apiUrl, siteKey, fetchImpl = fetch, tries = 4, waitMs = 10_000, expected = null }) {
  if (!siteKey || !apiUrl) return { ok: true, message: "No Pulse site key: nothing to tell Pulse." };
  let message = "";
  // A file deployed seconds ago is not always served everywhere yet, so "not found" and "unreachable" are asked again.
  for (let n = 1; n <= tries; n++) {
    if (n > 1) await new Promise((r) => setTimeout(r, waitMs));
    try {
      const res = await fetchImpl(`${apiUrl}/v1/site-config/refresh?key=${encodeURIComponent(siteKey)}`, { method: "POST", headers: { accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
      const body = await res.json().catch(() => ({}));
      const read = `${body.collections} collection(s), ${body.slots} slot(s)`;
      if (res.ok && expected && (body.collections !== expected.collections || body.slots !== expected.slots)) {
        message = `Pulse read an older copy of the site's config (${read}; this deploy has ${expected.collections} and ${expected.slots}). An admin can press "Check the website again" in the dashboard; the next deploy asks again.`;
        continue;
      }
      if (res.ok) return { ok: true, message: `Pulse read the site's config: ${read}, features ${(body.features ?? []).join(", ") || "none"}.` };
      if (body.error === "config_invalid") return { ok: false, message: `Pulse found a mistake in pulse.config.json and kept the config from before. ${body.message ?? ""} ${stable(body.problems ?? {})}` };
      message = `Pulse could not read the site's config this time (${res.status} ${body.error ?? ""}). It keeps the config from before; the next deploy asks again.`;
    } catch (e) {
      message = `Pulse could not be reached (${e?.name ?? "error"}). It keeps the config from before; the next deploy asks again.`;
    }
  }
  return { ok: true, message };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const site = readSite(readFileSync(new URL("../src/site.config.ts", import.meta.url), "utf8"));
  if (process.argv.includes("--check")) {
    console.log(await check(site));
  } else if (process.argv.includes("--announce")) {
    // What this deploy built, to tell a fresh read from a stale one. No file (no site key) means no comparison.
    const r = await announce({ ...site, expected: builtCounts(new URL("../dist/pulse.config.json", import.meta.url)) });
    console.log(r.message);
    if (!r.ok) process.exit(1);
  } else {
    const r = await refresh({ ...site, file: fileURLToPath(new URL("../src/content/pulse-data.json", import.meta.url)) });
    console.log(`Pulse data: ${r.source}`);
  }
}
