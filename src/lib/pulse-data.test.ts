import { describe, expect, it } from "vitest";
import { bannerText, ownerHours, phoneNumber, pulseData, pulseFaqs } from "./pulse-data";

const topics = ["Cost", "Process"];
const faq = (values: Record<string, unknown>) => ({ values });

describe("what the owner changed in Pulse", () => {
  it("the committed data is empty, so a local build shows the site's own content", () => {
    expect(pulseData).toEqual({ slots: {}, collections: {} });
    expect(bannerText()).toBe("");
    expect(pulseFaqs(topics)).toEqual([]);
  });
  it("reads the banner as plain text", () => {
    expect(bannerText({ slots: { banner: "  Closed 24 Dec to 5 Jan  " }, collections: {} })).toBe("Closed 24 Dec to 5 Jan");
    expect(bannerText({ slots: { banner: null }, collections: {} })).toBe("");
    expect(bannerText({ slots: { banner: { html: "<b>x</b>" } }, collections: {} })).toBe("");
  });
  it("turns the owner's questions into the site's FAQ shape, in their order, with ids for links", () => {
    const d = {
      slots: {},
      collections: {
        faqs: [
          faq({ question: "How long does it take?", answer: "About six weeks.", topic: "Process", home: true }),
          faq({ question: "How long does it take?", answer: "Asked twice.", topic: "Process" }),
          faq({ question: "What does it cost?", answer: "It depends.", topic: "Cost", home: false }),
        ],
      },
    };
    expect(pulseFaqs(topics, d)).toEqual([
      { id: "how-long-does-it-take", question: "How long does it take?", answer: "About six weeks.", topic: "Process", order: 1, home: true },
      { id: "how-long-does-it-take-2", question: "How long does it take?", answer: "Asked twice.", topic: "Process", order: 2, home: false },
      { id: "what-does-it-cost", question: "What does it cost?", answer: "It depends.", topic: "Cost", order: 3, home: false },
    ]);
  });
  it("leaves out entries that are incomplete or in a section the site does not have", () => {
    const d = { slots: {}, collections: { faqs: [faq({ question: "No answer", topic: "Cost" }), faq({ question: "Q", answer: "A", topic: "Warranty" }), faq({ question: 7, answer: "A", topic: "Cost" })] } };
    expect(pulseFaqs(topics, d)).toEqual([]);
  });
  it("uses the owner's phone number when there is one, and the site's own otherwise", () => {
    const built = { display: "01 2345 6789", tel: "+99123456789" };
    expect(phoneNumber(built)).toEqual(built);
    expect(phoneNumber(built, { slots: { phone: null }, collections: {} })).toEqual(built);
    expect(phoneNumber(built, { slots: { phone: "call us" }, collections: {} })).toEqual(built);
    expect(phoneNumber(built, { slots: { phone: " (02) 5550 1234 " }, collections: {} })).toEqual({ display: "(02) 5550 1234", tel: "0255501234" });
    expect(phoneNumber(built, { slots: { phone: "+99 2 5550-1234" }, collections: {} })).toEqual({ display: "+99 2 5550-1234", tel: "+99255501234" });
  });
  it("reads the owner's opening hours one line at a time, or none", () => {
    expect(ownerHours()).toBeNull();
    expect(ownerHours({ slots: { hours: "  \n " }, collections: {} })).toBeNull();
    expect(ownerHours({ slots: { hours: ["Mon"] }, collections: {} })).toBeNull();
    expect(ownerHours({ slots: { hours: "Mon to Fri, 8am to 4pm\r\n\n  Sat by appointment " }, collections: {} })).toEqual(["Mon to Fri, 8am to 4pm", "Sat by appointment"]);
  });
});

describe("blog posts and gallery photos from Pulse (pulse-app D72)", () => {
  const body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello <b> there, this is the post." }] }] };
  const post = (values: Record<string, unknown>, publishedAt: string | null = "2026-11-20T02:00:00.000Z") => ({ values, publishedAt });
  it("has none in the committed data, so a local build has no blog or gallery", async () => {
    const { pulseGallery, pulsePosts } = await import("./pulse-data");
    expect(pulsePosts()).toEqual([]);
    expect(pulseGallery()).toEqual([]);
  });
  it("shapes posts: escaped text, a summary, a date, and an address of its own", async () => {
    const { pulsePosts } = await import("./pulse-data");
    const d = {
      slots: {},
      collections: {
        blog: [
          post({ title: " Our New Showroom! ", slug: "showroom", body, cover: { url: "https://img.example/a.jpg", alt: "The showroom" } }),
          post({ title: "Same address", slug: "showroom", summary: "The owner's summary.", body }, null),
          post({ title: "No address given", body, cover: { url: "javascript:alert(1)", alt: "x" } }, "not a date"),
          post({ title: "", body }),
          post({ title: "No words", body: { type: "doc", content: [] } }),
          post({ title: "Old HTML", body: "<p>hi</p>" }),
        ],
      },
    };
    const out = pulsePosts(d);
    expect(out.map((p) => p.slug)).toEqual(["showroom", "showroom-2", "no-address-given"]);
    expect(out[0]).toMatchObject({ title: "Our New Showroom!", html: "<p>Hello &lt;b&gt; there, this is the post.</p>", summary: "Hello <b> there, this is the post.", cover: { url: "https://img.example/a.jpg", alt: "The showroom" } });
    expect(out[0]!.date?.toISOString()).toBe("2026-11-20T02:00:00.000Z");
    expect(out[1]).toMatchObject({ summary: "The owner's summary.", date: null, cover: null });
    expect(out[2]).toMatchObject({ date: null, cover: null });
  });
  it("shapes gallery photos and leaves out an entry with no usable photo", async () => {
    const { pulseGallery } = await import("./pulse-data");
    const img = (name: string) => ({ url: `https://img.example/${name}.jpg`, alt: name });
    const d = {
      slots: {},
      collections: {
        gallery: [
          { values: { caption: "Kitchen", after: img("after"), before: img("before") } },
          { values: { caption: "Bathroom", after: img("solo"), before: null } },
          { values: { caption: "Nothing", after: null } },
          { values: { caption: "Bad address", after: { url: "http://img.example/a.jpg", alt: "x" } } },
          { values: { caption: "Markup in address", after: { url: 'https://img.example/a.jpg"><script>', alt: "x" } } },
        ],
      },
    };
    expect(pulseGallery(d)).toEqual([
      { caption: "Kitchen", photo: img("after"), before: img("before") },
      { caption: "Bathroom", photo: img("solo"), before: null },
    ]);
  });
});
