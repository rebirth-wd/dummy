/**
 * Fallback enquiry form fields (D6). Shared by the form page and the /api/contact Worker so both validate
 * the same way. The Pulse widget (Phase 5) replaces the form when a site key is set.
 */
export const projectOptions = [
  { value: "kitchen", label: "Kitchen" },
  { value: "bathroom", label: "Bathroom" },
  { value: "ensuite", label: "Ensuite" },
  { value: "laundry", label: "Laundry" },
  { value: "kitchen-bathroom", label: "Kitchen + bathroom" },
  { value: "other", label: "Something else" },
] as const;

export const budgetOptions = ["Under $30k", "$30k to $50k", "$50k to $80k", "$80k to $120k", "Over $120k", "Not sure yet"] as const;
export const timingOptions = ["As soon as possible", "In 1 to 3 months", "In 3 to 6 months", "Just planning"] as const;

export interface Enquiry {
  project: string;
  budget: string;
  timing: string;
  suburb: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  consent: boolean;
  page: string;
}

export type FieldErrors = Partial<Record<keyof Enquiry, string>>;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates raw form values. Returns either clean data or field errors (messages are shown to the visitor). */
export function validateEnquiry(raw: Record<string, unknown>): { ok: true; data: Enquiry } | { ok: false; errors: FieldErrors } {
  const data: Enquiry = {
    project: str(raw.project, 40),
    budget: str(raw.budget, 40),
    timing: str(raw.timing, 40),
    suburb: str(raw.suburb, 80),
    name: str(raw.name, 100),
    email: str(raw.email, 200),
    phone: str(raw.phone, 30),
    message: str(raw.message, 3000),
    consent: raw.consent === "yes" || raw.consent === "on" || raw.consent === true,
    page: str(raw.page, 200),
  };
  const errors: FieldErrors = {};
  if (!projectOptions.some((o) => o.value === data.project)) errors.project = "Choose the type of project.";
  if (data.budget && !(budgetOptions as readonly string[]).includes(data.budget)) errors.budget = "Choose a budget from the list.";
  if (data.timing && !(timingOptions as readonly string[]).includes(data.timing)) errors.timing = "Choose a timeframe from the list.";
  if (!data.name) errors.name = "Enter your name.";
  if (!EMAIL.test(data.email)) errors.email = "Enter an email address like name@example.com.";
  if (data.phone && !/^[+\d][\d\s()-]{7,}$/.test(data.phone)) errors.phone = "Enter a phone number, or leave it blank.";
  if (!data.consent) errors.consent = "Tick the box so we can use your details to reply.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

export const projectLabel = (v: string) => projectOptions.find((o) => o.value === v)?.label ?? v;
