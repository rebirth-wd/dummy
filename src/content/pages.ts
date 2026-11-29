/** Page copy that is not a repeating item (services, projects, FAQs, reviews live in their own files). */
export const pages = {
  home: {
    title: "Kitchen and bathroom renovations in Brisbane",
    description: "Calder + Vale designs and builds kitchens, bathrooms, ensuites and laundries across Brisbane's inner suburbs. One crew, fixed prices, 6-year warranty.",
    eyebrow: "Kitchens + bathrooms · Brisbane",
    heading: ["Love cooking in it.", "Love soaking in it."],
    lead: "Bright, practical rooms designed for Queensland living, built by one crew from demolition to the last grout line.",
    quickStart: { heading: "What's the project?", hint: "Pick one to get a ballpark price in about a minute." },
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
        { title: "Ballpark price", text: "Answer a few questions online and see a price range from similar jobs. Takes about a minute." },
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
  },
  projects: {
    title: "Projects",
    description: "Kitchen and bathroom renovations we have completed across Brisbane. Filter by room and style.",
    eyebrow: "Projects",
    heading: "Recent renovations",
    lead: "A selection of kitchens, bathrooms, ensuites and laundries from the past two years. Filter by room or style.",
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
    credentials: { heading: "Licences and insurance" },
  },
  faq: {
    title: "Questions and answers",
    description: "Costs, timeframes, design, licences and warranties for kitchen and bathroom renovations in Brisbane.",
    eyebrow: "FAQ",
    heading: "Questions and answers",
    lead: "Straight answers about cost, timing and what to expect. Can't find yours? Call us or ask in the enquiry form.",
  },
  getAPrice: {
    title: "Get a price range",
    description: "Tell us about your kitchen or bathroom project and get a ballpark price range from Calder + Vale. No obligation.",
    eyebrow: "Get a price",
    heading: "Get a price range",
    lead: "Tell us a little about the project. We reply within one business day with a ballpark range from similar jobs, and book a free consult if you would like one.",
    aside: {
      heading: "Prefer to talk?",
      text: "Call us during business hours. We are on the tools, so if we miss you we call back the same day.",
    },
    consent:
      "By sending this form you agree that Calder + Vale may use these details, and a record of the pages you viewed on this site before sending, to reply to your enquiry and prepare a quote, as set out in our privacy policy. We do not sell or share your details for marketing.",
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
  cta: {
    heading: "Ready when you are",
    text: "Get a ballpark price in about a minute. No obligation, no sales calls.",
    primary: "Get a price range",
  },
} as const;
