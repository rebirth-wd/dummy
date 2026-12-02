/**
 * The site's own enquiry form (D6, pulse-app D63): what a visitor gets without JavaScript or when Pulse cannot be
 * reached. Shared by the form and the /api/contact Worker so both validate the same way. With a site key set,
 * the Pulse widget takes the form's place and the Worker posts what this form collects into Pulse.
 */
import { enquiryOptions } from "../content/options";
import { products } from "../content/products";
import { pulseForm } from "./pulse-data";

/** The choices are content (src/content/options.ts). */
export const projectOptions = enquiryOptions.projects;
export const budgetOptions = enquiryOptions.budgets;
export const timingOptions = enquiryOptions.timings;
/**
 * What the business set in the Pulse dashboard, as this build read it (pulse-app D71): the deploy fetches it, so the
 * plain form asks what the Pulse form asks. Without it (local build, tests, no site key) options.ts applies.
 */
const fromPulse = pulseForm();
const requiredFields: ReadonlyArray<"budget" | "timing" | "suburb" | "phone"> = fromPulse?.required ?? enquiryOptions.required;
/** Whether a customer must answer this question (Pulse's Settings, or options.ts `required`). A list with no choices cannot be asked. */
export const isRequired = (field: "budget" | "timing" | "suburb" | "phone") =>
  requiredFields.includes(field) && (field === "budget" ? budgetOptions.length > 0 : field === "timing" ? timingOptions.length > 0 : true);

/** The business's own questions (pulse-app D69): Pulse's when the build read them, otherwise options.ts `questions`. */
export const questionOptions: ReadonlyArray<{ id: string; label: string; options: readonly string[]; required?: boolean; projects?: readonly string[] }> = fromPulse?.questions ?? enquiryOptions.questions;
/** A question's field name in the plain form. */
export const questionField = (id: string) => `q_${id}`;
/** Whether a question is asked about this project. */
export const asksQuestion = (q: (typeof questionOptions)[number], project: string) => !q.projects?.length || q.projects.includes(project);

/** $6,900 */
export const dollars = (n: number) => "$" + n.toLocaleString("en-AU");
/** The price list as the Pulse form takes it (`items` on <pulse-enquiry>): what a lead records for an order. */
export const supplyItems = products.map((p) => ({ value: p.id, label: p.name, price: p.price }));
export const findProduct = (id: string) => products.find((p) => p.id === id);

export interface Enquiry {
  /** Which way in: a quote for a job, or an order for a listed item at its fixed price (pulse-app D66). */
  kind: "quote" | "supply";
  /** A product id (products.ts) when `kind` is "supply". */
  item: string;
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
  /** Answers to the business's own questions, by question id (pulse-app D69). */
  answers: Record<string, string>;
}

/** By field name: an Enquiry field, or `q_<id>` for one of the business's own questions. */
export type FieldErrors = Partial<Record<string, string>>;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates raw form values. Returns either clean data or field errors (messages are shown to the visitor). */
export function validateEnquiry(raw: Record<string, unknown>): { ok: true; data: Enquiry } | { ok: false; errors: FieldErrors } {
  const supply = raw.kind === "supply" && products.length > 0;
  const data: Enquiry = {
    kind: supply ? "supply" : "quote",
    item: supply ? str(raw.item, 60) : "",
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
    answers: {},
  };
  const errors: FieldErrors = {};
  if (supply) {
    // An order is for one listed item. It is not asked what the project is, what it might cost or when it starts.
    if (!findProduct(data.item)) errors.item = "Choose what you would like to order.";
    data.project = data.budget = data.timing = "";
  } else {
    if (!projectOptions.some((o) => o.value === data.project)) errors.project = "Choose the type of project.";
    if (data.budget ? !budgetOptions.includes(data.budget) : isRequired("budget")) errors.budget = data.budget ? "Choose a budget from the list." : "Choose a budget.";
    if (data.timing ? !timingOptions.includes(data.timing) : isRequired("timing")) errors.timing = data.timing ? "Choose a timeframe from the list." : "Choose when you would like to start.";
    // The business's own questions: only those asked about this project, and only answers on their lists.
    for (const q of questionOptions.filter((q) => asksQuestion(q, data.project))) {
      const answer = str(raw[questionField(q.id)], 60);
      if (answer && q.options.includes(answer)) data.answers[q.id] = answer;
      else if (answer) errors[questionField(q.id)] = "Choose an answer from the list.";
      else if (q.required) errors[questionField(q.id)] = "Choose an answer.";
    }
  }
  if (!data.suburb && isRequired("suburb")) errors.suburb = "Enter the suburb.";
  if (!data.name) errors.name = "Enter your name.";
  if (!EMAIL.test(data.email)) errors.email = "Enter an email address like name@example.com.";
  if (!data.phone && isRequired("phone")) errors.phone = "Enter a phone number.";
  else if (data.phone && !/^[+\d][\d\s()-]{7,}$/.test(data.phone)) errors.phone = isRequired("phone") ? "Enter a phone number like 0400 000 000." : "Enter a phone number, or leave it blank.";
  if (!data.consent) errors.consent = "Tick the box so we can use your details to reply.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

export const projectLabel = (v: string) => projectOptions.find((o) => o.value === v)?.label ?? v;
