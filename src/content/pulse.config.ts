/**
 * Clone-and-swap content: what this website tells Pulse about itself (pulse-app D67). The build publishes it at
 * /pulse.config.json; Pulse reads it from there and draws the owner's dashboard to match. A new client is a new
 * list here, never new dashboard code.
 *
 * - `features`: the Pulse tools this site uses. A tool left out is hidden from the owner's dashboard.
 * - `collections`: lists the owner edits (each entry has the fields named here).
 * - `slots`: single values the owner edits, gathered under the headings in `groups`.
 *
 * Only declare what the pages really show: `faqs` is read by content.config.ts, `banner` by Base.astro, `phone`,
 * `email`, `hours` and the social links by src/lib/contact.ts, the page headings and search-engine words by
 * `withOwnerWords` at the foot of pages.ts, `team` by content.config.ts, `testimonials` by the home page, `blog` by the pages under src/pages/[blog]/ and `gallery` by
 * src/pages/[gallery].astro (all through src/lib/pulse-data.ts). Remove `blog` or `gallery` for a client without one. Declaring something no page reads gives the owner a box that changes nothing.
 * The shape is `SiteConfig` in @rebirth-wd/shared; Pulse checks it when the site is deployed.
 */
import { faqTopics } from "./options";

/**
 * The pages whose heading, opening line and search-engine title and description the owner may replace. `key` is
 * the page's name in pages.ts. Only a page whose heading and lead are each one line of text there belongs here.
 */
const ownerPages: Array<{ key: string; label: string; heading?: false }> = [
  // The home page's heading is two lines set by the design, so only its opening line can be replaced.
  { key: "home", label: "Home page", heading: false },
  { key: "services", label: "Services" },
  { key: "projects", label: "Projects" },
  { key: "about", label: "About" },
  { key: "faq", label: "Questions" },
  { key: "quote", label: "Get a quote" },
];
/** Social networks the owner may link to. Each shows in the footer and is told to search engines. */
const ownerSocials = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
];

export const pulseConfig = {
  version: 1,
  features: ["enquiries", "analytics"],
  collections: [
    {
      key: "faqs",
      label: { one: "Question", many: "Questions and answers" },
      order: "manual",
      max: 60,
      fields: [
        { key: "question", label: "Question", type: "text", required: true, max: 160 },
        { key: "answer", label: "Answer", type: "longtext", required: true, max: 1200 },
        { key: "topic", label: "Section", type: "select", required: true, options: faqTopics.map((t) => ({ value: t, label: t })) },
        { key: "home", label: "Also show on the home page", type: "boolean" },
      ],
    },
    {
      key: "blog",
      label: { one: "Blog post", many: "Blog" },
      order: "newest",
      max: 100,
      fields: [
        { key: "title", label: "Title", type: "text", required: true, max: 120 },
        { key: "slug", label: "Page address", type: "slug" },
        { key: "summary", label: "Summary", type: "longtext", max: 300, help: "One or two sentences for the list of posts and for search engines. Leave empty to use the start of the post." },
        { key: "cover", label: "Cover picture", type: "image" },
        { key: "body", label: "Post", type: "richtext", required: true },
      ],
    },
    {
      key: "gallery",
      label: { one: "Photo", many: "Gallery" },
      order: "manual",
      max: 60,
      fields: [
        { key: "caption", label: "Caption", type: "text", required: true, max: 120 },
        { key: "after", label: "Photo", type: "image", required: true },
        { key: "before", label: "Before photo", type: "image", help: "Add one to show the same place before and after." },
      ],
    },
    {
      key: "team",
      label: { one: "Team member", many: "Team" },
      order: "manual",
      max: 30,
      fields: [
        { key: "name", label: "Name", type: "text", required: true, max: 80 },
        { key: "role", label: "Role", type: "text", required: true, max: 80, help: "Their job, like Site lead or Designer." },
        { key: "bio", label: "About them", type: "longtext", max: 600 },
      ],
    },
    {
      key: "testimonials",
      label: { one: "Review", many: "Reviews" },
      order: "manual",
      max: 60,
      fields: [
        { key: "name", label: "Customer's name", type: "text", required: true, max: 80, help: "Use a name the customer is happy to see on the website, like Sarah T." },
        { key: "quote", label: "What they said", type: "longtext", required: true, max: 600 },
        { key: "rating", label: "Stars", type: "select", required: true, options: ["5", "4", "3", "2", "1"].map((n) => ({ value: n, label: n === "1" ? "1 star" : `${n} stars` })) },
        { key: "project", label: "What you did for them", type: "text", max: 80 },
        { key: "suburb", label: "Suburb or town", type: "text", max: 60 },
      ],
    },
  ],
  groups: [
    { key: "business", label: "Business details", help: "Shown in the footer, beside the enquiry form and to search engines." },
    { key: "words", label: "Page headings", help: "The heading and opening line of each main page. Leave one empty to keep the words the website was built with." },
    { key: "search", label: "Search engines", help: "What Google shows for each page: the blue title and the two lines under it. Leave one empty to keep what the website was built with." },
  ],
  slots: [
    { key: "banner", label: "Banner message", type: "text", max: 120, help: "A short line across the top of every page, like holiday closing dates. Leave empty for no banner." },
    { key: "phone", label: "Phone number", type: "phone", group: "business", help: "Shown on every page and dialled by the Call buttons. Leave empty to keep the number the website was built with." },
    { key: "email", label: "Email address", type: "email", group: "business", help: "Shown in the footer and beside the enquiry form. Leave empty to keep the address the website was built with." },
    { key: "hours", label: "Opening hours", type: "hours", group: "business", help: "Tick the days you are open and set the times. Add public holidays and other one-off dates underneath. Leave every day unticked to keep the hours the website was built with." },
    ...ownerSocials.map((n) => ({ key: `social_${n.key}`, label: `${n.label} page`, type: "url", group: "business", help: "The full address of your page, starting with https://" })),
    ...ownerPages.flatMap((p) => [
      ...(p.heading === false ? [] : [{ key: `${p.key}_heading`, label: `${p.label}: heading`, type: "text", max: 90, group: "words" }]),
      { key: `${p.key}_lead`, label: `${p.label}: opening line`, type: "longtext", max: 300, group: "words" },
    ]),
    ...ownerPages.flatMap((p) => [
      { key: `${p.key}_title`, label: `${p.label}: title`, type: "text", max: 70, group: "search" },
      { key: `${p.key}_description`, label: `${p.label}: description`, type: "longtext", max: 200, group: "search" },
    ]),
  ],
};
