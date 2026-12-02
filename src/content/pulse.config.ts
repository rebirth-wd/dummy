/**
 * Clone-and-swap content: what this website tells Pulse about itself (pulse-app D67). The build publishes it at
 * /pulse.config.json; Pulse reads it from there and draws the owner's dashboard to match. A new client is a new
 * list here, never new dashboard code.
 *
 * - `features`: the Pulse tools this site uses. A tool left out is hidden from the owner's dashboard.
 * - `collections`: lists the owner edits (each entry has the fields named here).
 * - `slots`: single values the owner edits.
 *
 * Only declare what the pages really show: `faqs` is read by content.config.ts, `banner` by Base.astro, `phone`
 * and `hours` by src/lib/contact.ts, `blog` by the pages under src/pages/[blog]/ and `gallery` by
 * src/pages/[gallery].astro (all through src/lib/pulse-data.ts). Remove `blog` or `gallery` for a client without one. Declaring something no page reads gives the owner a box that changes nothing.
 * The shape is `SiteConfig` in @rebirth-wd/shared; Pulse checks it when the site is deployed.
 */
import { faqTopics } from "./options";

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
  ],
  slots: [
    { key: "banner", label: "Banner message", type: "text", max: 120, help: "A short line across the top of every page, like holiday closing dates. Leave empty for no banner." },
    { key: "phone", label: "Phone number", type: "phone", help: "Shown on every page and dialled by the Call buttons. Leave empty to keep the number the website was built with." },
    { key: "hours", label: "Opening hours", type: "longtext", max: 600, help: "One line per day or range, like: Mon to Fri, 7am to 5pm. Leave empty to keep the hours the website was built with." },
  ],
};
