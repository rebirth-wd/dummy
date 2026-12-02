/**
 * What the owner changed in the Pulse dashboard (pulse-app D67), as the site was built with it. The data is a
 * file, src/content/pulse-data.json: the deploy workflow rewrites it from the Pulse API just before building
 * (scripts/fetch-pulse-data.mjs), and the committed copy is empty, so local builds and tests never need the API
 * and always show the site's own content files. Pages never call Pulse.
 */
import data from "../content/pulse-data.json" with { type: "json" };

export interface PulseData {
  slots: Record<string, unknown>;
  collections: Record<string, Array<{ values: Record<string, unknown> }>>;
  form?: PulseFormSettings;
}
export interface PulseFormSettings {
  required: Array<"budget" | "timing" | "suburb" | "phone">;
  questions: Array<{ id: string; label: string; options: string[]; required?: boolean; projects?: string[] }>;
}
export const pulseData = data as PulseData;

/**
 * The enquiry form's settings from the Pulse dashboard, as this build read them (pulse-app D71): which of the
 * standard questions are compulsory, and the business's own questions. null when the build had none (a local
 * build, a test, a site with no Pulse site key): options.ts applies then.
 */
export function pulseForm(d: PulseData = pulseData): PulseFormSettings | null {
  const f = d.form;
  return f && Array.isArray(f.required) && Array.isArray(f.questions) ? f : null;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** The banner line for every page, or "" for none. */
export const bannerText = (d: PulseData = pulseData) => text(d.slots?.banner, 160);

/**
 * The phone number to show and to dial. The owner's, when they have saved one in Pulse; otherwise the fallback from
 * site.config.ts. The number to dial is the owner's text with everything but digits and a leading + removed.
 */
export function phoneNumber(fallback: { display: string; tel: string }, d: PulseData = pulseData): { display: string; tel: string } {
  const display = text(d.slots?.phone, 40);
  const tel = display.replace(/(?!^\+)\D/g, "");
  return tel.replace("+", "").length >= 6 ? { display, tel } : { display: fallback.display, tel: fallback.tel };
}

/**
 * Opening hours as lines to show: the owner's (one per line in Pulse), or null when they have saved none and the
 * site's own hours in site.config.ts apply. Owner's hours are free text, so they are shown but not sent to search
 * engines as structured hours.
 */
export function ownerHours(d: PulseData = pulseData): string[] | null {
  const raw = d.slots?.hours;
  if (typeof raw !== "string") return null;
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 10);
  return lines.length ? lines : null;
}

export interface PulseFaq {
  id: string;
  question: string;
  answer: string;
  topic: string;
  order: number;
  home: boolean;
}

/**
 * The owner's questions and answers, in their order, in the shape of faqs.yaml. Entries that are incomplete or
 * filed under a section this site does not have are left out. Empty means: use faqs.yaml.
 */
export function pulseFaqs(topics: readonly string[], d: PulseData = pulseData): PulseFaq[] {
  const seen = new Set<string>();
  const out: PulseFaq[] = [];
  for (const e of d.collections?.faqs ?? []) {
    const question = text(e.values?.question, 300);
    const answer = text(e.values?.answer, 4000);
    const topic = text(e.values?.topic, 80);
    if (!question || !answer || !topics.includes(topic)) continue;
    const base = question.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "question";
    let id = base;
    for (let n = 2; seen.has(id); n++) id = `${base}-${n}`;
    seen.add(id);
    out.push({ id, question, answer, topic, order: out.length + 1, home: e.values?.home === true });
  }
  return out;
}
