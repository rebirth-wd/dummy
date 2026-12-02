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
