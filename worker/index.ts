/**
 * Worker entry (D6, D13). Static assets serve every page; this only handles POST /api/contact, the no-JS
 * fallback enquiry form. It emails the business via Resend so enquiries still arrive if the Pulse API is down.
 * Secrets: RESEND_API_KEY, CONTACT_TO (business inbox). Var: CONTACT_FROM (verified sender).
 */
import { projectLabel, validateEnquiry, type Enquiry } from "../src/lib/enquiry";

export interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  /** Overridable in tests only; defaults to Resend's API. */
  RESEND_API_URL?: string;
}

const THANKS = "/get-a-price/thanks/";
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

export function buildEmail(e: Enquiry, env: Pick<Env, "CONTACT_TO" | "CONTACT_FROM">) {
  const rows: Array<[string, string]> = [
    ["Project", projectLabel(e.project)],
    ["Budget", e.budget || "Not given"],
    ["Start", e.timing || "Not given"],
    ["Suburb", e.suburb || "Not given"],
    ["Name", e.name],
    ["Email", e.email],
    ["Phone", e.phone || "Not given"],
    ["Message", e.message || "None"],
    ["Sent from", e.page || "/get-a-price/"],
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
    subject: `New enquiry: ${projectLabel(e.project)}${e.suburb ? ` in ${e.suburb}` : ""} (${e.name})`.replace(/[\r\n]/g, " "),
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
<p><a href="/get-a-price/">Go back to the form</a></p></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}
