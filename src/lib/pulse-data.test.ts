import { describe, expect, it } from "vitest";
import { bannerText, pulseData, pulseFaqs } from "./pulse-data";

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
});
