import { describe, expect, it, vi } from "vitest";
import { enquiryOptions } from "../src/content/options";
import { products } from "../src/content/products";
import { buildEmail, handleContact, sendToPulse, type Env } from "./index";

// Whatever this client offers: the first project and, if it asks for one, a budget from src/content/options.ts.
const project = enquiryOptions.projects[0]!;
const budget = enquiryOptions.budgets.at(-1) ?? "";

const timing = enquiryOptions.timings[0]!;

// PULSE_SITE_KEY "" = a site that does not use Pulse: the form is emailed, as it was before Pulse existed.
const env: Env = { ASSETS: { fetch: async () => new Response("asset") }, RESEND_API_KEY: "re_test", CONTACT_TO: "owner@example.com", PULSE_SITE_KEY: "" };
// Every question answered, so the tests pass whichever ones this client made compulsory (options.ts `required`).
/** The business's own questions asked about that project (pulse-app D69), and a first answer to each compulsory one. */
const questions = enquiryOptions.questions.filter((q) => !q.projects?.length || q.projects.includes(project.value));
const mustAnswer = Object.fromEntries(questions.filter((q) => q.required).map((q) => [`q_${q.id}`, q.options[0]!]));
const mustAnswers = Object.fromEntries(questions.filter((q) => q.required).map((q) => [q.id, q.options[0]!]));
const valid = { project: project.value, name: "Pat Lee", email: "pat@example.com", phone: "0400 000 000", consent: "yes", suburb: "Sampleton", budget, timing, ...mustAnswer };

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
    expect(res.headers.get("location")).toBe("/get-a-quote/thanks/");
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
    expect(await res.json()).toEqual({ ok: true, redirect: "/get-a-quote/thanks/" });
  });

  it("rejects missing fields with per-field errors and sends nothing", async () => {
    const f = okResend();
    const res = await handleContact(post({ project: "boat", email: "nope" }, { accept: "application/json" }), env, f);
    expect(res.status).toBe(422);
    const body = (await res.json()) as { errors: Record<string, string> };
    // With no project chosen only the questions asked about every project can be missing.
    const always = enquiryOptions.questions.filter((q) => q.required && !q.projects?.length).map((q) => `q_${q.id}`);
    expect(Object.keys(body.errors).sort()).toEqual(["consent", "email", "name", "project", ...enquiryOptions.required, ...always].sort());
    expect(f).not.toHaveBeenCalled();
  });

  it("refuses an enquiry that skips a question this client made compulsory", async () => {
    for (const field of enquiryOptions.required) {
      const f = okResend();
      const res = await handleContact(post({ ...valid, [field]: "" }, { accept: "application/json" }), env, f);
      expect(res.status, field).toBe(422);
      expect(Object.keys(((await res.json()) as { errors: Record<string, string> }).errors), field).toEqual([field]);
      expect(f).not.toHaveBeenCalled();
    }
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

describe("POST /api/contact on a site that uses Pulse", () => {
  // Pulse and Resend are both mocks: nothing is stored and nothing is emailed.
  const pulseEnv: Env = { ...env, PULSE_SITE_KEY: "pk_test_site_0001", PULSE_API_BASE: "https://pulse.test/" };
  const PULSE = "https://pulse.test/v1/enquiries";
  const fetcher = (pulse: () => Response | Promise<Response>) =>
    vi.fn(async (url: string | URL | Request) => (String(url) === PULSE ? pulse() : Response.json({ id: "email_123" })));
  const urls = (f: ReturnType<typeof fetcher>) => f.mock.calls.map((c) => String(c[0]));

  it("puts the enquiry into the enquiry tracker and sends no email", async () => {
    const f = fetcher(() => Response.json({ id: "00000000-0000-4000-8000-000000000001", estimate: null }, { status: 201 }));
    const res = await handleContact(post({ ...valid, page: "/" }), pulseEnv, f);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/get-a-quote/thanks/");
    expect(urls(f)).toEqual([PULSE]);
    const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1];
    // Pulse only accepts a site key from that site's own address.
    expect((init.headers as Record<string, string>).origin).toBe("https://site.test");
    expect(JSON.parse(String(init.body))).toEqual({
      siteKey: "pk_test_site_0001",
      project: project.value,
      // Left out entirely for a client that does not ask for a budget.
      budget: budget || undefined,
      timing,
      // Only for a client with a compulsory question of its own.
      ...(Object.keys(mustAnswers).length ? { answers: mustAnswers } : {}),
      suburb: "Sampleton",
      name: "Pat Lee",
      email: "pat@example.com",
      phone: "0400 000 000",
      consent: true,
      page: "/",
      // Tells Pulse this came from the back-up form, so a compulsory answer it never asked for is not a refusal (pulse-app D71).
      fallback: true,
    });
  });

  it("emails the business instead when Pulse is down, slow or will not take it, so the enquiry is not lost", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const pulse of [() => new Response("down", { status: 500 }), () => Promise.reject(new TypeError("fetch failed")), () => Response.json({ error: "validation" }, { status: 422 })]) {
      const f = fetcher(pulse);
      const res = await handleContact(post(valid), pulseEnv, f);
      expect(res.status).toBe(303);
      expect(urls(f)).toEqual([PULSE, "https://api.resend.com/emails"]);
    }
    vi.restoreAllMocks();
  });

  it("asks the visitor to try again when Pulse says the site is being flooded, and emails nothing", async () => {
    const f = fetcher(() => Response.json({ error: "rate_limited" }, { status: 429 }));
    const res = await handleContact(post(valid, { accept: "application/json" }), pulseEnv, f);
    expect(res.status).toBe(429);
    expect(((await res.json()) as { error: string }).error).toMatch(/try again in a minute/);
    expect(urls(f)).toEqual([PULSE]);
  });

  it("never reaches Pulse for a filled honeypot, a bad form or another site's post", async () => {
    const f = fetcher(() => new Response(null, { status: 201 }));
    await handleContact(post({ ...valid, company_website: "spam.example" }), pulseEnv, f);
    await handleContact(post({ ...valid, email: "nope" }), pulseEnv, f);
    await handleContact(post(valid, { origin: "https://evil.example" }), pulseEnv, f);
    expect(f).not.toHaveBeenCalled();
  });

  it("a site with no Pulse key does not call Pulse", async () => {
    const f = fetcher(() => new Response(null, { status: 201 }));
    expect(await sendToPulse({ kind: "quote", item: "", project: project.value, budget, timing, suburb: "", name: "Pat", email: "pat@example.com", phone: "", message: "", consent: true, page: "/", answers: {} }, "https://site.test", { PULSE_SITE_KEY: "" }, f as unknown as typeof fetch)).toBe("unavailable");
    expect(f).not.toHaveBeenCalled();
  });
});

// A supply-only order: one listed item at its fixed price, instead of a quote for a job (pulse-app D66).
describe.skipIf(products.length === 0)("POST /api/contact with a supply-only order", () => {
  const product = products[0]!;
  const order = { kind: "supply", item: product?.id ?? "", name: "Pat Lee", email: "pat@example.com", phone: "0400 000 000", consent: "yes", suburb: "Sampleton" };
  const pulseEnv: Env = { ...env, PULSE_SITE_KEY: "pk_test_site_0001", PULSE_API_BASE: "https://pulse.test/" };

  it("goes into the enquiry tracker as an order, with the item's name and listed price and no project, budget or timing", async () => {
    const f = vi.fn(async () => Response.json({ id: "00000000-0000-4000-8000-000000000001", estimate: null }, { status: 201 }));
    const res = await handleContact(post({ ...order, page: "/supply/" }), pulseEnv, f as unknown as typeof fetch);
    expect(res.status).toBe(303);
    const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(String(init.body))).toEqual({
      siteKey: "pk_test_site_0001",
      kind: "supply",
      project: "supply-only",
      item: product.name,
      itemPrice: product.price,
      suburb: "Sampleton",
      name: "Pat Lee",
      email: "pat@example.com",
      phone: "0400 000 000",
      consent: true,
      page: "/supply/",
      fallback: true,
    });
  });

  it("is emailed as an order request with the listed price when Pulse is not used", async () => {
    const f = okResend();
    expect((await handleContact(post(order), env, f)).status).toBe(303);
    const sent = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.subject).toBe(`New supply-only order request: ${product.name} in Sampleton (Pat Lee)`);
    expect(sent.text).toContain(`Order (supply only): ${product.name}`);
    expect(sent.text).toContain(`Listed price: $${product.price.toLocaleString("en-AU")}`);
    expect(sent.text).not.toContain("Budget");
  });

  it("refuses an order for something that is not on the price list, and the price cannot be sent in", async () => {
    const f = okResend();
    const res = await handleContact(post({ ...order, item: "free-kitchen", itemPrice: "1" }, { accept: "application/json" }), env, f);
    expect(res.status).toBe(422);
    expect(((await res.json()) as { errors: Record<string, string> }).errors).toEqual({ item: "Choose what you would like to order." });
    expect(f).not.toHaveBeenCalled();
  });
});

// The business's own questions (pulse-app D69): the plain form asks what the Pulse form asks.
describe.skipIf(questions.length === 0)("POST /api/contact with the business's own questions", () => {
  const q = questions[0]!;
  const answer = q.options.at(-1)!;
  const pulseEnv: Env = { ...env, PULSE_SITE_KEY: "pk_test_site_0001", PULSE_API_BASE: "https://pulse.test/" };

  it("passes an answer from the list on to Pulse by question id", async () => {
    const f = vi.fn(async () => Response.json({ id: "00000000-0000-4000-8000-000000000001", estimate: null }, { status: 201 }));
    expect((await handleContact(post({ ...valid, [`q_${q.id}`]: answer }), pulseEnv, f as unknown as typeof fetch)).status).toBe(303);
    const sent = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.answers).toEqual({ ...mustAnswers, [q.id]: answer });
  });

  it("puts the question and the answer in the email when Pulse is not used", async () => {
    const f = okResend();
    expect((await handleContact(post({ ...valid, [`q_${q.id}`]: answer }), env, f)).status).toBe(303);
    const sent = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.text).toContain(`${q.label}: ${answer}`);
  });

  it("refuses an answer that is not on the list", async () => {
    const f = okResend();
    const res = await handleContact(post({ ...valid, [`q_${q.id}`]: "Anything I like" }, { accept: "application/json" }), env, f);
    expect(res.status).toBe(422);
    expect(((await res.json()) as { errors: Record<string, string> }).errors).toEqual({ [`q_${q.id}`]: "Choose an answer from the list." });
    expect(f).not.toHaveBeenCalled();
  });

  it("sends no answers field when none were given and none are compulsory", async () => {
    const f = vi.fn(async () => Response.json({ id: "00000000-0000-4000-8000-000000000001", estimate: null }, { status: 201 }));
    await handleContact(post(valid), pulseEnv, f as unknown as typeof fetch);
    const sent = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.answers).toEqual(Object.keys(mustAnswers).length ? mustAnswers : undefined);
  });
});

describe("buildEmail", () => {
  it("escapes HTML and strips newlines from the subject", () => {
    const e = buildEmail(
      { kind: "quote", item: "", project: project.value, budget: "", timing: "", suburb: "A\nB", name: "<script>x</script>", email: "a@b.co", phone: "", message: "<b>hi</b>", consent: true, page: "/", answers: {} },
      { CONTACT_TO: "t@example.com" },
    );
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&#60;b&#62;hi&#60;/b&#62;");
    expect(e.subject).not.toMatch(/[\r\n]/);
  });
});
