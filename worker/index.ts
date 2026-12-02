/**
 * Worker entry (D6, D13, pulse-app D63). Static assets serve every page; this only handles POST /api/contact, the
 * site's own enquiry form (no JavaScript, or the Pulse widget could not load).
 * With a Pulse site key the enquiry goes into Pulse first, so it lands in the business's enquiry tracker like
 * any other. Only if Pulse cannot take it is it emailed to the business via Resend, so an enquiry is never lost.
 * Secrets: RESEND_API_KEY, CONTACT_TO (business inbox). Var: CONTACT_FROM (verified sender).
 */
import { dollars, findProduct, projectLabel, questionOptions, validateEnquiry, type Enquiry } from "../src/lib/enquiry";
import { quotePath, thanksPath } from "../src/lib/nav";
import { site } from "../src/site.config";

export interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  /** Overridable in tests only; defaults to Resend's API. */
  RESEND_API_URL?: string;
  /** Overridable in tests only; default to src/site.config.ts. An empty key means this site does not use Pulse. */
  PULSE_SITE_KEY?: string;
  PULSE_API_BASE?: string;
}

const THANKS = thanksPath;
const MAX_BODY = 20_000;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact" || url.pathname === "/api/contact/") return handleContact(request, env);
    return env.ASSETS.fetch(request);
  },
};

export async function handleContact(request: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST" } });
  const wantsJson = (request.headers.get("accept") ?? "").includes("application/json");

  // Same-origin posts only (browsers always send Origin on form POSTs).
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply(wantsJson, 403, { ok: false, error: "Forbidden" });

  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > MAX_BODY) return reply(wantsJson, 413, { ok: false, error: "Too large" });

  let raw: Record<string, unknown>;
  try {
    raw = Object.fromEntries(await request.formData());
  } catch {
    return reply(wantsJson, 400, { ok: false, error: "Send the form as form data." });
  }

  // Honeypot: pretend success so bots learn nothing.
  if (typeof raw.company_website === "string" && raw.company_website.trim() !== "") return success(wantsJson);

  const result = validateEnquiry(raw);
  if (!result.ok) return reply(wantsJson, 422, { ok: false, errors: result.errors });

  const pulse = await sendToPulse(result.data, new URL(request.url).origin, env, fetcher);
  if (pulse === "stored") return success(wantsJson);
  // Pulse is up and says this website is sending too many: emailing them instead would only move the flood.
  if (pulse === "busy") return reply(wantsJson, 429, { ok: false, error: "We are getting a lot of enquiries right now. Please try again in a minute, or call us." });

  if (!env.RESEND_API_KEY || !env.CONTACT_TO) {
    return reply(wantsJson, 503, { ok: false, error: "The enquiry form is not configured yet. Please call us." });
  }

  const res = await fetcher(env.RESEND_API_URL ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(buildEmail(result.data, env)),
  });
  if (!res.ok) return reply(wantsJson, 502, { ok: false, error: "Sorry, your enquiry did not send. Please try again, or call us." });
  return success(wantsJson);
}

/**
 * Posts the enquiry into Pulse as the widget would. "stored" = it is in the enquiry tracker; "busy" = Pulse's
 * flood limit; "unavailable" = no site key, Pulse down or slow, or Pulse would not take it (the caller emails it).
 * The Origin is this site's own address, which Pulse checks against the site's allowed origins.
 */
export async function sendToPulse(e: Enquiry, origin: string, env: Pick<Env, "PULSE_SITE_KEY" | "PULSE_API_BASE">, fetcher: typeof fetch = fetch): Promise<"stored" | "busy" | "unavailable"> {
  const siteKey = env.PULSE_SITE_KEY ?? site.pulseSiteKey;
  if (!siteKey) return "unavailable";
  // An order for a listed item goes in as the Pulse form sends it: the item's name and its listed price.
  const product = e.kind === "supply" ? findProduct(e.item) : undefined;
  const body = {
    siteKey,
    ...(product ? { kind: "supply", project: "supply-only", item: product.name, itemPrice: product.price } : { project: e.project, budget: e.budget || undefined, timing: e.timing || undefined, ...(Object.keys(e.answers).length ? { answers: e.answers } : {}) }),
    suburb: e.suburb || undefined,
    name: e.name,
    email: e.email,
    phone: e.phone || undefined,
    message: e.message || undefined,
    consent: true,
    page: e.page || undefined,
    // This is the site's back-up form, which can be behind the dashboard's settings: Pulse keeps the enquiry even
    // if a compulsory answer is missing and marks it on the lead (pulse-app D71).
    fallback: true,
  };
  try {
    const res = await fetcher(`${(env.PULSE_API_BASE ?? site.pulseApiBase).replace(/\/$/, "")}/v1/enquiries`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 201) return "stored";
    if (res.status === 429) return "busy";
    console.warn("[contact] Pulse did not take the enquiry, emailing it instead", res.status);
    return "unavailable";
  } catch (err) {
    console.warn("[contact] Pulse could not be reached, emailing the enquiry instead", err);
    return "unavailable";
  }
}

export function buildEmail(e: Enquiry, env: Pick<Env, "CONTACT_TO" | "CONTACT_FROM">) {
  const product = e.kind === "supply" ? findProduct(e.item) : undefined;
  const what = product ? product.name : projectLabel(e.project);
  const rows: Array<[string, string]> = [
    ...((product
      ? [
          ["Order (supply only)", product.name],
          ["Listed price", dollars(product.price)],
        ]
      : [
          ["Asked for", "A quote"],
          ["Project", what],
          // The business's own questions, in the order they are asked.
          ...questionOptions.filter((q) => e.answers[q.id]).map((q) => [q.label, e.answers[q.id]!]),
          ...(e.budget ? [["Budget", e.budget]] : []),
          ["Start", e.timing || "Not given"],
        ]) as Array<[string, string]>),
    ["Suburb", e.suburb || "Not given"],
    ["Name", e.name],
    ["Email", e.email],
    ["Phone", e.phone || "Not given"],
    ["Message", e.message || "None"],
    ["Sent from", e.page || quotePath],
    ["Consent", "Agreed to the privacy policy wording"],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = `<table cellpadding="6" style="font-family:sans-serif;font-size:15px">${rows
    .map(([k, v]) => `<tr><th align="left" valign="top">${esc(k)}</th><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table>`;
  return {
    from: env.CONTACT_FROM || "Website enquiries <onboarding@resend.dev>",
    to: [env.CONTACT_TO!],
    reply_to: e.email,
    subject: `${product ? "New supply-only order request" : "New enquiry"}: ${what}${e.suburb ? ` in ${e.suburb}` : ""} (${e.name})`.replace(/[\r\n]/g, " "),
    text,
    html,
  };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function success(wantsJson: boolean) {
  return wantsJson ? Response.json({ ok: true, redirect: THANKS }) : new Response(null, { status: 303, headers: { location: THANKS } });
}

function reply(wantsJson: boolean, status: number, body: { ok: false; error?: string; errors?: Record<string, string | undefined> }) {
  if (wantsJson) return Response.json(body, { status });
  const items = body.errors ? Object.values(body.errors).filter(Boolean) : [body.error ?? "Something went wrong."];
  const html = `<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Enquiry not sent</title><body style="font:17px/1.55 system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem">
<h1>Your enquiry was not sent</h1><ul>${items.map((i) => `<li>${esc(String(i))}</li>`).join("")}</ul>
<p><a href="${quotePath}">Go back to the form</a></p></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}
