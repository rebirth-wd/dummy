/**
 * Redirect map support. Reads src/content/redirects.yaml (clone-and-swap content) and writes dist/_redirects,
 * which Workers static assets applies before serving files. Use it for a client's old URLs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { AstroIntegration } from "astro";
import { parse } from "yaml";

export interface Redirect {
  from: string;
  to: string;
  status?: 301 | 302 | 303 | 307 | 308;
}

export function parseRedirects(source: string): Redirect[] {
  const list = (parse(source) ?? []) as Redirect[];
  if (!Array.isArray(list)) throw new Error("redirects.yaml must be a list");
  const seen = new Set<string>();
  for (const r of list) {
    if (typeof r.from !== "string" || !r.from.startsWith("/")) throw new Error(`redirect "from" must start with /: ${JSON.stringify(r)}`);
    if (typeof r.to !== "string" || !(r.to.startsWith("/") || /^https:\/\//.test(r.to))) throw new Error(`redirect "to" must be a path or https URL: ${JSON.stringify(r)}`);
    if (r.status !== undefined && ![301, 302, 303, 307, 308].includes(r.status)) throw new Error(`bad status: ${JSON.stringify(r)}`);
    if (/\s/.test(r.from + r.to)) throw new Error(`no spaces allowed: ${JSON.stringify(r)}`);
    if (seen.has(r.from)) throw new Error(`duplicate redirect from ${r.from}`);
    seen.add(r.from);
  }
  return list;
}

export const toRedirectsFile = (list: Redirect[]) => list.map((r) => `${r.from} ${r.to} ${r.status ?? 301}`).join("\n") + "\n";

export default function redirects(file = "src/content/redirects.yaml"): AstroIntegration {
  return {
    name: "site-redirects",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const list = parseRedirects(readFileSync(file, "utf8"));
        writeFileSync(new URL("_redirects", dir), toRedirectsFile(list));
        logger.info(`wrote _redirects (${list.length} rules)`);
      },
    },
  };
}
