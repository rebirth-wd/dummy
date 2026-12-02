/**
 * What the owner changed in the Pulse dashboard (pulse-app D67), as the site was built with it. The data is a
 * file, src/content/pulse-data.json: the deploy workflow rewrites it from the Pulse API just before building
 * (scripts/fetch-pulse-data.mjs), and the committed copy is empty, so local builds and tests never need the API
 * and always show the site's own content files. Pages never call Pulse.
 */
import data from "../content/pulse-data.json" with { type: "json" };
import { readHours, type OwnerHours } from "./hours";
import { richTextToHtml, richTextToPlain } from "./rich-text";

/**
 * A build may be given another data file (`PULSE_DATA_FILE`, astro.config.mjs): the browser tests build a second
 * copy of the site with tests/fixtures/pulse-data.json to check the pages an owner's content creates.
 */
declare const __PULSE_DATA__: PulseData | undefined;

export interface PulseData {
  slots: Record<string, unknown>;
  collections: Record<string, Array<{ values: Record<string, unknown>; publishedAt?: string | null }>>;
  form?: PulseFormSettings;
}
export interface PulseFormSettings {
  required: Array<"budget" | "timing" | "suburb" | "phone">;
  questions: Array<{ id: string; label: string; options: string[]; required?: boolean; projects?: string[] }>;
}
export const pulseData: PulseData = typeof __PULSE_DATA__ !== "undefined" && __PULSE_DATA__ ? __PULSE_DATA__ : (data as PulseData);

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
 * Opening hours the owner set in Pulse (the `hours` slot, a week of times plus public-holiday dates), or null when
 * they have set none and the site's own hours in site.config.ts apply. `today` is YYYY-MM-DD in the business's
 * time zone: special dates before it are left out.
 */
export const ownerHours = (today: string, d: PulseData = pulseData): OwnerHours | null => readHours(d.slots?.hours, today);

/** The email address to show: the owner's when they have saved a usable one, otherwise the fallback. */
export function emailAddress(fallback: string, d: PulseData = pulseData): string {
  const own = text(d.slots?.email, 200);
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(own) ? own : fallback;
}

/**
 * Social profile links: the site's own, with any the owner saved in Pulse (slots named `social_<network>`) added
 * or replacing them. Only https addresses are kept.
 */
export function socialLinks(fallback: Record<string, string>, d: PulseData = pulseData): Record<string, string> {
  const out: Record<string, string> = { ...fallback };
  for (const [key, value] of Object.entries(d.slots ?? {})) {
    const own = text(value, 600);
    if (key.startsWith("social_") && /^https:\/\/[^\s"'<>]+$/.test(own)) out[key.slice("social_".length)] = own;
  }
  return out;
}

/** The words of a page an owner may replace in Pulse: slots named `<page>_<field>`, such as `home_lead`. */
export const OWNER_WORDS = ["title", "description", "heading", "lead"] as const;

/**
 * The site's page copy with the owner's words in place of the built-in ones wherever they have saved some. Only a
 * field that is one line of text in the copy can be replaced; everything else is returned as it was.
 */
export function withOwnerWords<T extends Record<string, object>>(copy: T, d: PulseData = pulseData): T {
  const out: Record<string, object> = { ...copy };
  for (const [page, block] of Object.entries(copy)) {
    for (const field of OWNER_WORDS) {
      const own = text(d.slots?.[`${page}_${field}`], 400);
      if (own && typeof (block as Record<string, unknown>)[field] === "string") out[page] = { ...out[page], [field]: own };
    }
  }
  return out as T;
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

export interface PulseTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  order: number;
}
/**
 * The owner's team, in their order, in the shape of team.yaml. A person with no name or no role is left out.
 * Empty means: use team.yaml.
 */
export function pulseTeam(d: PulseData = pulseData): PulseTeamMember[] {
  const out: PulseTeamMember[] = [];
  for (const e of d.collections?.team ?? []) {
    const name = text(e.values?.name, 80);
    const role = text(e.values?.role, 80);
    if (!name || !role) continue;
    out.push({ id: `member-${out.length + 1}`, name, role, bio: text(e.values?.bio, 600), order: out.length + 1 });
  }
  return out;
}

export interface PulseReview {
  name: string;
  suburb: string;
  project: string;
  rating: number;
  quote: string;
}
/**
 * The owner's customer reviews, in their order, in the shape of testimonials.yaml. One with no name or no words is
 * left out; a rating that is not 1 to 5 counts as 5. Empty means: use testimonials.yaml.
 */
export function pulseReviews(d: PulseData = pulseData): PulseReview[] {
  const out: PulseReview[] = [];
  for (const e of d.collections?.testimonials ?? []) {
    const name = text(e.values?.name, 80);
    const quote = text(e.values?.quote, 600);
    if (!name || !quote) continue;
    const rating = Number(e.values?.rating);
    out.push({ name, quote, suburb: text(e.values?.suburb, 60), project: text(e.values?.project, 80), rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : 5 });
  }
  return out;
}

export interface PulseImage {
  url: string;
  alt: string;
}
/** An image the owner added: a full https address and a description. Anything else is no image. */
function image(v: unknown): PulseImage | null {
  const i = v as { url?: unknown; alt?: unknown } | null;
  if (!i || typeof i.url !== "string" || typeof i.alt !== "string") return null;
  const url = i.url.trim();
  return /^https:\/\/[^\s"'<>]+$/.test(url) && url.length <= 600 ? { url, alt: i.alt.trim().slice(0, 200) } : null;
}
const slugOf = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

export interface PulsePost {
  /** The last part of the post's address. Unique among the posts. */
  slug: string;
  title: string;
  /** When it was published, or null if Pulse did not say. */
  date: Date | null;
  /** A sentence or two for lists and search engines: the owner's, or the start of the post. */
  summary: string;
  cover: PulseImage | null;
  /** The post as HTML, already escaped (src/lib/rich-text.ts). */
  html: string;
}

/**
 * The owner's blog posts (pulse-app D73), newest first as Pulse sends them. A post with no title or no words is
 * left out. Two posts with the same address get "-2", "-3": Pulse does not check that addresses are unique.
 */
export function pulsePosts(d: PulseData = pulseData): PulsePost[] {
  const seen = new Set<string>();
  const out: PulsePost[] = [];
  for (const e of d.collections?.blog ?? []) {
    const title = text(e.values?.title, 200);
    const html = richTextToHtml(e.values?.body);
    if (!title || !html) continue;
    const base = slugOf(text(e.values?.slug, 80)) || slugOf(title) || "post";
    let slug = base;
    for (let n = 2; seen.has(slug); n++) slug = `${base}-${n}`;
    seen.add(slug);
    const when = typeof e.publishedAt === "string" ? new Date(e.publishedAt) : null;
    out.push({ slug, title, date: when && !Number.isNaN(when.getTime()) ? when : null, summary: text(e.values?.summary, 400) || richTextToPlain(e.values?.body, 180), cover: image(e.values?.cover), html });
  }
  return out;
}

export interface PulseGalleryPhoto {
  caption: string;
  photo: PulseImage;
  /** The same place before the work, when the owner added one. */
  before: PulseImage | null;
}

/** The owner's gallery (pulse-app D73), in their order. An entry with no photo is left out. */
export function pulseGallery(d: PulseData = pulseData): PulseGalleryPhoto[] {
  const out: PulseGalleryPhoto[] = [];
  for (const e of d.collections?.gallery ?? []) {
    const photo = image(e.values?.after);
    if (photo) out.push({ caption: text(e.values?.caption, 200), photo, before: image(e.values?.before) });
  }
  return out;
}
