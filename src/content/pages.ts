/**
 * Page copy that is not a repeating item (services, projects, FAQs, reviews live in their own files).
 * Words in {braces} are filled in by the page: keep the braces, change the words around them.
 */
import { withOwnerWords } from "../lib/pulse-data";
import { site } from "../site.config";

const copy = {
  home: {
    title: "Kitchen and bathroom renovations in Brisbane",
    description: "Calder + Vale designs and builds kitchens, bathrooms, ensuites and laundries across Brisbane's inner suburbs. One crew, fixed prices, 6-year warranty.",
    eyebrow: "Kitchens + bathrooms · Brisbane",
    heading: ["Love cooking in it.", "Love soaking in it."],
    lead: "Bright, practical rooms designed for Queensland living, built by one crew from demolition to the last grout line.",
    quickStart: { heading: "What's the project?", hint: "Pick one and answer a few quick questions. We come back with a fixed quote." },
    /** The enquiry form at the foot of the home page. The same form is on Get a quote; there is no other contact form. */
    enquiry: {
      eyebrow: "Get a quote",
      heading: "Tell us about your project",
      lead: "A few quick questions about the job, then your details. We reply within one business day to book a look at the space.",
    },
    trust: [
      { strong: "4.9★", text: "from 212 Google reviews (sample)" },
      { strong: "6 yr", text: "workmanship warranty" },
      { strong: "QBCC", text: "licensed and insured" },
    ],
    services: { eyebrow: "What we do", heading: "Four rooms, done properly", lead: "We only do wet areas and kitchens, so every crew member has done your kind of job hundreds of times." },
    projects: { eyebrow: "Recent work", heading: "Real rooms in real Brisbane homes", cta: "See all projects" },
    process: {
      eyebrow: "How it works",
      heading: "From first chat to handover",
      steps: [
        { title: "Tell us the job", text: "Answer a few quick questions online. We call within one business day to book a time to see the space." },
        { title: "Design consult", text: "Mia visits, measures and talks through how you use the room. Then 3D renders and samples." },
        { title: "Fixed quote", text: "A line-by-line, fixed-price contract. Joinery and stone are made before we start." },
        { title: "Build and handover", text: "One site lead, Friday photo updates, a spotless site, and a 6-year warranty." },
      ],
    },
    reviews: { eyebrow: "Reviews", heading: "What our clients say" },
    faq: { eyebrow: "Questions", heading: "Good to know", cta: "All questions" },
  },
  services: {
    title: "Services",
    description: "Kitchen, bathroom, ensuite and laundry renovations in Brisbane. Price ranges, timeframes and what is included.",
    eyebrow: "Services",
    heading: "Kitchens, bathrooms, ensuites and laundries",
    lead: "Design, trades and project management under one roof. Every price below is a typical range for our recent Brisbane jobs, including GST.",
    included: "What's included",
    /** One service's page. {title} is the service title, e.g. "Kitchens". */
    detailTitle: "{title} renovations in Brisbane",
    detailHeading: "{title} renovations",
    related: "Recent {title}",
    /** Names used in search-engine data (schema.org). */
    schemaName: "{title} renovation",
    catalogName: "Renovation services",
  },
  projects: {
    title: "Projects",
    description: "Kitchen and bathroom renovations we have completed across Brisbane. Filter by room and style.",
    eyebrow: "Projects",
    heading: "Recent renovations",
    lead: "A selection of kitchens, bathrooms, ensuites and laundries from the past two years. Filter by room or style.",
    /** Labels for the two project filters and the matching facts on a project page. */
    categoryLabel: "Room",
    styleLabel: "Style",
  },
  about: {
    title: "About us",
    description: "A Brisbane kitchen and bathroom renovator run by a builder and a designer. Meet the team and see where we work.",
    eyebrow: "About",
    heading: "A builder and a designer, one crew",
    lead: "Calder + Vale started in 2014 when a builder who was tired of designers' drawings that could not be built met a designer who was tired of builders who ignored hers.",
    story: [
      "Sam had spent fifteen years running kitchen and bathroom jobs for other companies. Mia had designed hundreds of rooms and watched too many of them get value-engineered on site. They started Calder + Vale to do both halves properly.",
      "Today we are a team of twelve, with our own plumbers, tilers and a cabinetmaker who builds every cabinet in Brisbane. We take on about forty jobs a year so the founders can still see every one.",
    ],
    values: {
      heading: "How we work",
      items: [
        { title: "One crew", text: "Our own trades, one site lead, one phone number. Nobody passes the buck." },
        { title: "Prices in writing", text: "Fixed, line-by-line quotes. Hidden problems are photographed and priced before we touch them." },
        { title: "Clean sites", text: "Dust barriers, floor protection and a clean-up every afternoon, because most clients live at home during the job." },
        { title: "Built for Brisbane", text: "Moisture-resistant boards, sealed edges and ducted exhaust, so rooms handle summer humidity." },
      ],
    },
    team: { heading: "The team" },
    areas: { heading: "Where we work", lead: "Brisbane's inner suburbs. Further out? Ask anyway." },
    credentials: {
      heading: "Licences and insurance",
      items: [
        { label: "Builder's licence", value: site.licence },
        { label: "ABN", value: site.abn },
        { label: "Workmanship warranty", value: "6 years" },
        { label: "Home warranty", value: "QBCC Home Warranty Scheme" },
      ],
    },
    /** Photo beside the story: an id from photos.yaml. */
    photo: "about-workshop",
  },
  faq: {
    title: "Questions and answers",
    description: "Costs, timeframes, design, licences and warranties for kitchen and bathroom renovations in Brisbane.",
    eyebrow: "FAQ",
    heading: "Questions and answers",
    lead: "Straight answers about cost, timing and what to expect. Can't find yours? Call us or ask in the enquiry form.",
  },
  /** The two ways to work with the business, shown on the home page and on Get a quote. Hidden with no products. */
  paths: {
    eyebrow: "Two ways to work with us",
    heading: "We fit it, or you do",
    quote: {
      title: "Design and install",
      text: "We measure, design, build and fit the room. You get a fixed, line-by-line quote once we have seen the space.",
      cta: "Get a quote",
    },
    supply: {
      title: "Supply only",
      text: "Buy our cabinets and vanities at the listed price and fit them yourself, or with your own trades.",
      cta: "See the price list",
    },
  },
  /**
   * The blog (posts the owner writes in Pulse). `slug` is the page's address, `navLabel` its name in the menu.
   * No page and no link until the owner has published a post.
   */
  blog: {
    slug: "news",
    navLabel: "News",
    title: "News and ideas",
    description: "News, finished rooms and renovation ideas from Calder + Vale.",
    eyebrow: "News",
    heading: "News and ideas",
    lead: "What we have been building, and what we have learned doing it.",
    all: "All posts",
    read: "Read the post",
    /** {date} is the day the post was published. */
    published: "Published {date}",
  },
  /** The gallery (photos the owner adds in Pulse). No page and no link until the owner has published a photo. */
  gallery: {
    slug: "gallery",
    navLabel: "Gallery",
    title: "Gallery",
    description: "Recent kitchens and bathrooms by Calder + Vale, with before and after photos.",
    eyebrow: "Gallery",
    heading: "Recent work",
    lead: "Photos from recent jobs. Where we have one, the same room is shown before we started.",
    before: "Before",
    after: "After",
  },
  /** The supply-only price list (products.ts). `slug` is the page's address, `navLabel` its name in the menu. */
  supply: {
    slug: "supply-only",
    navLabel: "Supply only",
    title: "Supply-only cabinets and vanities at fixed prices",
    description: "Flat-pack kitchens, laundry cabinets and assembled vanities from Calder + Vale at fixed prices. Order online and fit them yourself.",
    eyebrow: "Supply only",
    heading: "Fixed prices, fitted by you",
    lead: "The same cabinets and vanities we fit ourselves, at one listed price each. Order here, then install them yourself or with your own trades.",
    /** Under the list: what the prices cover. Say plainly if the prices are examples. */
    note: "Prices include GST. Delivery and installation are not included. Demo prices for a fictional business.",
    includes: "What you get",
    /** {name} is the product's name. */
    order: "Order this",
    form: {
      heading: "Send an order request",
      lead: "Pick what you want and tell us where it is going. Nothing is charged now: we confirm stock, delivery and payment with you first.",
      item: "What would you like to order?",
      messageHint: "Optional. How many, colour, delivery or pick-up.",
      submit: "Send my order request",
    },
    /** Sends the visitor the other way. */
    quote: { heading: "Rather have it fitted?", text: "We design, build and install too, with a fixed quote once we have seen the space.", cta: "Get a quote" },
  },
  quote: {
    title: "Get a quote",
    description: "Tell Calder + Vale about your kitchen or bathroom project and get a fixed, line-by-line quote. No obligation.",
    eyebrow: "Get a quote",
    heading: "Get a quote",
    lead: "Answer a few quick questions about the job. We reply within one business day to book a time to see the space, then send a fixed, line-by-line quote.",
    aside: {
      heading: "Prefer to talk?",
      text: "Call us during business hours. We are on the tools, so if we miss you we call back the same day.",
    },
    consent:
      "By sending this form you agree that Calder + Vale may use these details, and a record of the pages you viewed on this site before sending, to reply to your enquiry and prepare a quote, as set out in our privacy policy. We do not sell or share your details for marketing.",
    form: {
      project: "What's the project?",
      messageHint: "Optional. Size of the room, what you want to change, links to ideas.",
    },
    submit: "Send my enquiry",
    success: { heading: "Thanks, we have your enquiry", text: "We reply within one business day, usually sooner. If it is urgent, give us a call." },
    error: "Sorry, your enquiry did not send. Please try again, or call us.",
  },
  thanks: {
    title: "Thanks for your enquiry",
    description: "Your enquiry has been sent to Calder + Vale.",
  },
  privacy: {
    title: "Privacy policy",
    description: "How Calder + Vale collects, uses and protects your personal information under the Australian Privacy Principles.",
  },
  notFound: {
    title: "Page not found",
    heading: "That page has moved or never existed",
    lead: "Try one of these instead, or search the site.",
  },
  search: {
    label: "Search rooms, suburbs and prices",
    button: "Rooms, suburbs, prices",
    placeholder: "Try “ensuite”, “Bulimba” or “cost”",
  },
  footer: {
    blurb: "Design and build, one crew, fixed prices.",
    /** Small print under the legal line. Empty string to leave it out. */
    note: "Demo site for a fictional business, built by Rebirth Web Design.",
  },
  cta: {
    heading: "Ready when you are",
    text: "Tell us about the job in about a minute. No obligation, no sales calls.",
    primary: "Get a quote",
    /** The button fixed to the corner of every page that opens the enquiry form. Empty string for no button. */
    launcher: "Get a quote",
  },
} as const;

/**
 * The copy the pages show. The owner may replace a page's title, description, heading and lead in the Pulse
 * dashboard (the pages listed under `ownerPages` in pulse.config.ts); everything else is as written above.
 */
export const pages = withOwnerWords(copy);
