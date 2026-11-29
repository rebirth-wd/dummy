/**
 * Clone-and-swap file 3 of 4: per-client business details and settings.
 * Everything a client rebuild changes that is not copy, images or brand tokens lives here.
 * Demo values are fictional: 07 5550 xxxx is ACMA's reserved range for fiction, `.example` is a reserved domain.
 */
export const site = {
  /** Canonical origin, no trailing slash. Used for canonical URLs, sitemap, Open Graph and schema.org. */
  url: "https://rebirth-dummy.alexharris0079.workers.dev",
  businessName: "Calder + Vale",
  /** Brand mark: text before and after the accent character. */
  logo: { before: "calder", accent: "+", after: "vale" },
  legalName: "Calder & Vale Renovations Pty Ltd (fictional)",
  tagline: "Kitchens and bathrooms, Brisbane",
  abn: "00 000 000 000 (sample)",
  licence: "QBCC 0000000 (sample)",
  phone: { display: "07 5550 1234", tel: "+61755501234" },
  email: "hello@calderandvale.example",
  address: {
    street: "Unit 4, 18 Sample Street",
    locality: "Newstead",
    region: "QLD",
    postcode: "4006",
    country: "AU",
  },
  geo: { latitude: -27.4475, longitude: 153.0447 },
  hours: [
    { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "07:00", closes: "17:00", label: "Mon to Fri, 7am to 5pm" },
    { days: ["Saturday"], opens: "08:00", closes: "12:00", label: "Sat, 8am to 12pm (showroom by appointment)" },
  ],
  priceRange: "$$$",
  /** Social profile URLs, e.g. { instagram: "https://www.instagram.com/handle" }. Empty for the fictional demo. */
  socials: {} as Record<string, string>,
  /** Default social share image (src/assets path, resolved at build). */
  ogImage: "og-default",
  /** Public Pulse site key (not a secret). Empty = widget off, the fallback form handles enquiries. */
  pulseSiteKey: "pk_calder_vale_demo",
  /** Pulse API origin the widget talks to. */
  pulseApiBase: "https://rebirth-pulse-api.alexharris0079.workers.dev",
  /** Where the no-JS fallback form posts (D6). */
  contactEndpoint: "/api/contact",
} as const;

export type Site = typeof site;
