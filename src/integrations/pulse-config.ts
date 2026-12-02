/**
 * Publishes what this site tells Pulse about itself (pulse-app D67): writes dist/pulse.config.json from
 * src/content/pulse.config.ts, and dist/pulse-data.json, the Pulse data this build used, so the deploy workflow
 * can tell when the owner has changed something since. Neither is written for a site without a Pulse site key.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { AstroIntegration } from "astro";

const KEY = /^[a-z][a-z0-9_-]{0,39}$/;

/** The mistakes worth catching before a deploy. Pulse checks the whole shape when it reads the file. */
export function configProblems(config: unknown): string[] {
  const c = config as { version?: unknown; features?: unknown; collections?: unknown; slots?: unknown; groups?: unknown };
  const out: string[] = [];
  if (c?.version !== 1) out.push("version must be 1");
  const fields = (list: unknown, where: string) => {
    if (!Array.isArray(list)) return void out.push(`${where} must be a list`);
    const seen = new Set<string>();
    for (const f of list as Array<{ key?: unknown; label?: unknown; type?: unknown; options?: unknown }>) {
      if (typeof f.key !== "string" || !KEY.test(f.key)) out.push(`${where}: "${String(f.key)}" is not a valid key`);
      else if (seen.has(f.key)) out.push(`${where}: two fields are called "${f.key}"`);
      seen.add(String(f.key));
      if (f.type === "select" && !(Array.isArray(f.options) && f.options.length)) out.push(`${where}.${String(f.key)}: a select field needs its choices`);
    }
  };
  fields(c?.slots ?? [], "slots");
  // A slot's group must be one of the config's groups.
  const groups = new Set((Array.isArray(c?.groups) ? c.groups : []).map((g: { key?: unknown }) => g?.key));
  for (const f of (Array.isArray(c?.slots) ? c.slots : []) as Array<{ key?: unknown; group?: unknown }>) {
    if (f.group !== undefined && !groups.has(f.group)) out.push(`slots.${String(f.key)}: there is no group called "${String(f.group)}"`);
  }
  if (Array.isArray(c?.slots) && c.slots.length > 120) out.push("slots: Pulse takes 120 at most");
  const names = new Set<string>();
  for (const col of (Array.isArray(c?.collections) ? c.collections : []) as Array<{ key?: unknown; fields?: unknown }>) {
    if (typeof col.key !== "string" || !KEY.test(col.key)) out.push(`collections: "${String(col.key)}" is not a valid key`);
    else if (names.has(col.key)) out.push(`collections: two collections are called "${col.key}"`);
    names.add(String(col.key));
    fields(col.fields, `collections.${String(col.key)}.fields`);
  }
  return out;
}

export default function pulseConfigFile(opts: { siteKey: string; config: unknown; dataFile?: string }): AstroIntegration {
  return {
    name: "pulse-config",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        if (!opts.siteKey) return logger.info("no Pulse site key: pulse.config.json not written");
        const problems = configProblems(opts.config);
        if (problems.length) throw new Error(`src/content/pulse.config.ts: ${problems.join("; ")}`);
        writeFileSync(new URL("pulse.config.json", dir), JSON.stringify(opts.config));
        writeFileSync(new URL("pulse-data.json", dir), JSON.stringify(JSON.parse(readFileSync(opts.dataFile ?? "src/content/pulse-data.json", "utf8"))));
        logger.info("wrote pulse.config.json and pulse-data.json");
      },
    },
  };
}
