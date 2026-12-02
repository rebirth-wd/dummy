/**
 * Opening hours the owner set in the Pulse dashboard (an `hours` slot, pulse-app D73): a week of opening and
 * closing times plus dated exceptions such as a public holiday. This turns them into lines to show and into the
 * structured hours search engines read. Anything that is not in the expected shape is ignored, so a bad value
 * can never break a build: the site's own hours in site.config.ts are shown instead.
 */
const DAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Span = { open: string; close: string };
export interface SpecialDate {
  /** YYYY-MM-DD */
  date: string;
  label: string;
  /** Missing when the business is closed that day. */
  opens?: string;
  closes?: string;
}
export interface OwnerHours {
  /** "Monday to Friday: 7 am to 5 pm" */
  lines: string[];
  structured: Array<{ days: string[]; opens: string; closes: string }>;
  /** Dated exceptions from `today` on, soonest first. */
  special: SpecialDate[];
}

const span = (v: unknown): Span | null => {
  const s = v as { open?: unknown; close?: unknown } | null;
  return s && typeof s.open === "string" && typeof s.close === "string" && TIME.test(s.open) && TIME.test(s.close) && s.close > s.open ? { open: s.open, close: s.close } : null;
};

/** "08:30" as "8:30 am", "17:00" as "5 pm". */
export function clockTime(time: string): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

/** "Friday 25 December" for a YYYY-MM-DD date. Built from its parts, so every runtime writes it the same way. */
export function dayAndMonth(date: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).formatToParts(new Date(`${date}T00:00:00Z`));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
}

/** One special date as a line: "Friday 25 December: closed (Christmas Day)". */
export const specialLine = (s: SpecialDate) => `${dayAndMonth(s.date)}: ${s.opens && s.closes ? `${clockTime(s.opens)} to ${clockTime(s.closes)}` : "closed"}${s.label ? ` (${s.label})` : ""}`;

/**
 * Reads an `hours` slot. `today` (YYYY-MM-DD in the business's time zone) drops special dates that have passed.
 * null when there is nothing usable: no day open and no special date still to come.
 */
export function readHours(raw: unknown, today: string): OwnerHours | null {
  const v = raw as { week?: unknown; exceptions?: unknown } | null;
  if (typeof v !== "object" || v === null || typeof v.week !== "object" || v.week === null) return null;
  const week = DAYS.map(([key, name]) => ({ name, span: span((v.week as Record<string, unknown>)[key]) }));
  if (!week.some((d) => d.span)) return null;

  const lines: string[] = [];
  const structured: OwnerHours["structured"] = [];
  const same = (a: Span | null, b: Span | null) => (a === null || b === null ? a === b : a.open === b.open && a.close === b.close);
  let start = 0;
  for (let i = 1; i <= week.length; i++) {
    const first = week[start]!;
    if (i < week.length && same(first.span, week[i]!.span)) continue;
    const run = week.slice(start, i);
    const days = run.length === 1 ? first.name : `${first.name} ${run.length === 2 ? "and" : "to"} ${run[run.length - 1]!.name}`;
    lines.push(`${days}: ${first.span ? `${clockTime(first.span.open)} to ${clockTime(first.span.close)}` : "closed"}`);
    if (first.span) structured.push({ days: run.map((d) => d.name), opens: first.span.open, closes: first.span.close });
    start = i;
  }

  const special: SpecialDate[] = [];
  for (const e of (Array.isArray(v.exceptions) ? v.exceptions : []) as Array<{ date?: unknown; label?: unknown; open?: unknown; close?: unknown }>) {
    if (typeof e?.date !== "string" || !DATE.test(e.date) || Number.isNaN(Date.parse(`${e.date}T00:00:00Z`)) || e.date < today) continue;
    const s = span(e);
    special.push({ date: e.date, label: typeof e.label === "string" ? e.label.trim().slice(0, 60) : "", ...(s ? { opens: s.open, closes: s.close } : {}) });
  }
  special.sort((a, b) => (a.date < b.date ? -1 : 1));
  return { lines, structured, special: special.slice(0, 12) };
}
