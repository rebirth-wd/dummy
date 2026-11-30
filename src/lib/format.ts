import { site } from "../site.config";

/** $45,000 -> "$45k" for compact ranges. */
export const k = (n: number) => `$${Math.round(n / 1000)}k`;
export const priceRange = (from: number, to: number) => `${k(from)} to ${k(to)}`;
export const monthYear = (d: Date) => d.toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: site.region.timeZone });
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 2)
    .toUpperCase();
export const titleCase = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
/** Fills `{name}` placeholders in a line of copy from src/content/pages.ts. An unknown name is a build error. */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!(key in values)) throw new Error(`Unknown placeholder {${key}} in "${template}"`);
    return values[key]!;
  });
