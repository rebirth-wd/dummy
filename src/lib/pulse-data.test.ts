import { describe, expect, it } from "vitest";
import { bannerText, emailAddress, ownerHours, phoneNumber, pulseData, pulseFaqs, pulseReviews, pulseTeam, socialLinks, withOwnerWords } from "./pulse-data";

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
  // Opening hours were one box of free text; since pulse-app D73 they are a week of times with dated exceptions.
  it("reads the owner's opening hours, or none; free text saved before hours had their own editor is ignored", () => {
    expect(ownerHours("2026-12-01")).toBeNull();
    expect(ownerHours("2026-12-01", { slots: { hours: "Mon to Fri, 8am to 4pm" }, collections: {} })).toBeNull();
    const day = { open: "08:00", close: "16:00" };
    const hours = { week: { mon: day, tue: day, wed: day, thu: day, fri: day, sat: null, sun: null }, exceptions: [{ date: "2026-12-25", label: "Christmas Day" }] };
    expect(ownerHours("2026-12-01", { slots: { hours }, collections: {} })).toEqual({
      lines: ["Monday to Friday: 8 am to 4 pm", "Saturday and Sunday: closed"],
      structured: [{ days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "16:00" }],
      special: [{ date: "2026-12-25", label: "Christmas Day" }],
    });
  });
  it("uses the owner's email only when it is one", () => {
    expect(emailAddress("built@site.example")).toBe("built@site.example");
    expect(emailAddress("built@site.example", { slots: { email: " owner@shop.example " }, collections: {} })).toBe("owner@shop.example");
    expect(emailAddress("built@site.example", { slots: { email: "x\"><script>@a.b" }, collections: {} })).toBe("built@site.example");
    expect(emailAddress("built@site.example", { slots: { email: 7 }, collections: {} })).toBe("built@site.example");
  });
  it("adds the owner's social pages to the site's own, https only", () => {
    const built = { instagram: "https://www.instagram.com/built" };
    expect(socialLinks(built)).toEqual(built);
    expect(socialLinks(built, { slots: { social_facebook: "https://www.facebook.com/shop", social_instagram: "https://www.instagram.com/shop", social_x: "javascript:alert(1)", banner: "https://not-a-social.example" }, collections: {} })).toEqual({
      instagram: "https://www.instagram.com/shop",
      facebook: "https://www.facebook.com/shop",
    });
  });
  it("puts the owner's words over a page's own, one line of text at a time", () => {
    const copy = { home: { title: "Built title", heading: ["Two", "lines"], lead: "Built lead" }, about: { title: "About", heading: "Built heading", steps: [{ title: "One" }] } } as const;
    expect(withOwnerWords(copy)).toEqual(copy);
    const own = withOwnerWords(copy, { slots: { home_title: " Owner title ", home_heading: "Not used: the heading is two lines", about_heading: "Owner heading", about_lead: "No such line on this page", about_title: "", other_title: "No such page" }, collections: {} });
    expect(own).toEqual({ home: { title: "Owner title", heading: ["Two", "lines"], lead: "Built lead" }, about: { title: "About", heading: "Owner heading", steps: [{ title: "One" }] } });
    // The copy itself is never changed.
    expect(copy.home.title).toBe("Built title");
  });
});

describe("blog posts and gallery photos from Pulse (pulse-app D73)", () => {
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

describe("team and reviews from Pulse (pulse-app D73)", () => {
  it("has none in the committed data, so team.yaml and testimonials.yaml are shown", () => {
    expect(pulseTeam()).toEqual([]);
    expect(pulseReviews()).toEqual([]);
  });
  it("reads the team in the owner's order and leaves out a person with no name or role", () => {
    const team = pulseTeam({ slots: {}, collections: { team: [{ values: { name: " Sam ", role: "Lead", bio: "Twenty years." } }, { values: { name: "No role" } }, { values: { name: "Kim", role: "Designer", bio: 7 } }] } });
    expect(team).toEqual([
      { id: "member-1", name: "Sam", role: "Lead", bio: "Twenty years.", order: 1 },
      { id: "member-2", name: "Kim", role: "Designer", bio: "", order: 2 },
    ]);
  });
  it("reads reviews, counts a rating that is not 1 to 5 as 5, and leaves out one with no name or words", () => {
    const reviews = pulseReviews({
      slots: {},
      collections: { testimonials: [{ values: { name: "A", quote: "Great.", rating: "4", project: "Job", suburb: "Town" } }, { values: { name: "B", quote: "" } }, { values: { name: "C", quote: "Fine.", rating: "11" } }, { values: { quote: "No name" } }] },
    });
    expect(reviews).toEqual([
      { name: "A", quote: "Great.", rating: 4, project: "Job", suburb: "Town" },
      { name: "C", quote: "Fine.", rating: 5, project: "", suburb: "" },
    ]);
  });
});
