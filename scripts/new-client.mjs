// Turns a fresh copy of this template into a new client's site: sets the names a clone must change and
// switches the Pulse extras off until that client has them. It edits four files and prints what is left to do.
//
//   node scripts/new-client.mjs --name "Smith Plumbing" --slug smith-plumbing --url https://www.smithplumbing.com.au
//
// --name  business name as customers see it
// --slug  lower-case name for the Cloudflare Worker and the package (letters, digits, hyphens)
// --url   the site's address, no trailing slash (optional: can be set later in src/site.config.ts)
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const FILES = ["package.json", "package-lock.json", "wrangler.jsonc", "src/site.config.ts"];

/**
 * @param {string} text @param {RegExp} pattern @param {string} replacement @param {string} what
 * Replaces exactly one match, or throws: a silent miss would leave the demo's value in a client's site.
 */
function swap(text, pattern, replacement, what) {
  const hits = text.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g"));
  if (hits?.length !== 1) throw new Error(`new-client: expected one "${what}", found ${hits?.length ?? 0}. The template changed: update scripts/new-client.mjs.`);
  return text.replace(pattern, replacement);
}

/**
 * Pure: takes the four files' text, returns the edited text.
 * @param {Record<string, string>} files
 * @param {{ name?: string, slug?: string, url?: string }} options
 * @returns {Record<string, string>}
 */
export function applyClient(files, { name, slug, url }) {
  if (!name?.trim() || !slug) throw new Error("new-client: --name and --slug are required");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error("new-client: --slug must be lower-case letters, digits and hyphens");
  if (url !== undefined && !/^https:\/\/[^/\s]+$/.test(url)) throw new Error("new-client: --url must look like https://www.example.com.au (no trailing slash)");
  const q = JSON.stringify(name.trim());
  const out = { ...files };

  const pkg = JSON.parse(files["package.json"]);
  pkg.name = slug;
  out["package.json"] = JSON.stringify(pkg, null, 2) + "\n";

  const lock = JSON.parse(files["package-lock.json"]);
  lock.name = slug;
  lock.packages[""].name = slug;
  out["package-lock.json"] = JSON.stringify(lock, null, 2) + "\n";

  let w = files["wrangler.jsonc"];
  w = swap(w, /^(\s*"name":\s*)"[^"]*"/m, `$1"${slug}"`, "Worker name");
  w = swap(w, /("CONTACT_FROM":\s*)"[^"]*"/, `$1${JSON.stringify(`${name.trim()} website <onboarding@resend.dev>`)}`, "CONTACT_FROM");
  out["wrangler.jsonc"] = w;

  let s = files["src/site.config.ts"];
  s = swap(s, /^(\s*businessName:\s*)"[^"]*"/m, `$1${q}`, "businessName");
  // The logo is the plain name until the brand work gives it an accent (it must match the business name for screen readers).
  s = swap(s, /^(\s*logo:\s*)\{[^}]*\}/m, `$1{ before: ${q}, accent: "", after: "" }`, "logo");
  if (url) s = swap(s, /^(\s*url:\s*)"[^"]*"/m, `$1"${url}"`, "url");
  s = swap(s, /^(\s*pulseSiteKey:\s*)"[^"]*"/m, `$1""`, "pulseSiteKey");
  s = swap(s, /^(\s*pulseConsentBanner:\s*)(true|false)/m, `$1false`, "pulseConsentBanner");
  s = swap(s, /^(\s*unsplashAppName:\s*)"[^"]*"/m, `$1"${slug.replace(/-/g, "_")}"`, "unsplashAppName");
  out["src/site.config.ts"] = s;
  return out;
}

export const NEXT_STEPS = `
Done. Still to do for this client (README.md, "New client site", has the detail):
  1. src/site.config.ts   the rest of the business details (phone, address, ABN, hours, region, logo accent).
  2. src/content/         options.ts first (what they do), then pages.ts, services, projects, FAQs,
                          suburbs, team, testimonials, photos.yaml, legal/privacy.md, redirects.yaml.
  3. src/styles/tokens.css  brand colours and fonts.
  4. npm test             everything should pass with the new content before the first deploy.
  5. Needs Alex: a GitHub repo for the client with secrets CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID,
     RESEND_API_KEY and CONTACT_TO; then the client's domain in wrangler.jsonc "routes".
  6. Pulse: once the business exists in Pulse, put its site key in pulseSiteKey. Leave pulseConsentBanner
     false unless the privacy banner is switched on for them in the operator console.
`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = Object.fromEntries(process.argv.slice(2).flatMap((a, i, all) => (a.startsWith("--") ? [[a.slice(2), all[i + 1]]] : [])));
  try {
    const edited = applyClient(Object.fromEntries(FILES.map((f) => [f, readFileSync(f, "utf8")])), args);
    for (const f of FILES) writeFileSync(f, edited[f]);
    console.log(`Set up "${args.name}" as ${args.slug}. Edited: ${FILES.join(", ")}.`);
    console.log(NEXT_STEPS);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
