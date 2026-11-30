import { describe, expect, it, vi } from "vitest";
import { enquiryOptions } from "../src/content/options";
import { buildEmail, handleContact, type Env } from "./index";

// Whatever this client offers: the first project and a budget from src/content/options.ts.
const project = enquiryOptions.projects[0]!;
const budget = enquiryOptions.budgets[2]!;

const env: Env = { ASSETS: { fetch: async () => new Response("asset") }, RESEND_API_KEY: "re_test", CONTACT_TO: "owner@example.com" };
const valid = { project: project.value, name: "Pat Lee", email: "pat@example.com", consent: "yes", suburb: "Sampleton", budget };

const post = (fields: Record<string, string>, headers: Record<string, string> = {}) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return new Request("https://site.test/api/contact", { method: "POST", body, headers });
};
// Resend is never called for real: every test passes a mock fetcher.
const okResend = () => vi.fn(async () => Response.json({ id: "email_123" }));

describe("POST /api/contact", () => {
  it("sends one email via Resend and redirects (no JS)", async () => {
    const f = okResend();
    const res = await handleContact(post(valid), env, f);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/get-a-price/thanks/");
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test");
    const sent = JSON.parse(String(init.body));
    expect(sent.to).toEqual(["owner@example.com"]);
    expect(sent.reply_to).toBe("pat@example.com");
    expect(sent.subject).toBe(`New enquiry: ${project.label} in Sampleton (Pat Lee)`);
  });

  it("returns JSON when asked", async () => {
    const res = await handleContact(post(valid, { accept: "application/json" }), env, okResend());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, redirect: "/get-a-price/thanks/" });
  });

  it("rejects missing fields with per-field errors and sends nothing", async () => {
    const f = okResend();
    const res = await handleContact(post({ project: "boat", email: "nope" }, { accept: "application/json" }), env, f);
    expect(res.status).toBe(422);
    const body = (await res.json()) as { errors: Record<string, string> };
    expect(Object.keys(body.errors).sort()).toEqual(["consent", "email", "name", "project"]);
    expect(f).not.toHaveBeenCalled();
  });

  it("shows an HTML error page without JS", async () => {
    const res = await handleContact(post({ project: project.value }), env, okResend());
    expect(res.status).toBe(422);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await res.text()).toContain("Enter your name.");
  });

  it("silently drops honeypot submissions", async () => {
    const f = okResend();
    const res = await handleContact(post({ ...valid, company_website: "spam.example" }), env, f);
    expect(res.status).toBe(303);
    expect(f).not.toHaveBeenCalled();
  });

  it("blocks cross-origin posts", async () => {
    const f = okResend();
    const res = await handleContact(post(valid, { origin: "https://evil.example" }), env, f);
    expect(res.status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });

  it("answers 503 when secrets are missing, without calling Resend", async () => {
    const f = okResend();
    const res = await handleContact(post(valid, { accept: "application/json" }), { ...env, CONTACT_TO: undefined }, f);
    expect(res.status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });

  it("answers 502 when Resend fails", async () => {
    const res = await handleContact(post(valid, { accept: "application/json" }), env, vi.fn(async () => new Response("down", { status: 500 })));
    expect(res.status).toBe(502);
  });

  it("only accepts POST", async () => {
    const res = await handleContact(new Request("https://site.test/api/contact"), env, okResend());
    expect(res.status).toBe(405);
  });
});

describe("buildEmail", () => {
  it("escapes HTML and strips newlines from the subject", () => {
    const e = buildEmail(
      { project: project.value, budget: "", timing: "", suburb: "A\nB", name: "<script>x</script>", email: "a@b.co", phone: "", message: "<b>hi</b>", consent: true, page: "/" },
      { CONTACT_TO: "t@example.com" },
    );
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&#60;b&#62;hi&#60;/b&#62;");
    expect(e.subject).not.toMatch(/[\r\n]/);
  });
});
