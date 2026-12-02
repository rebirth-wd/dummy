/** schema.org JSON-LD builders. Everything comes from site.config.ts and content, never hard-coded. */
import { getCollection } from "astro:content";
import { email, phone, socials, specialHours, structuredHours } from "./contact";
import { site } from "../site.config";
import { pages } from "../content/pages";
import { fill } from "./format";

type Thing = Record<string, unknown>;
export const businessId = `${site.url}/#business`;

export async function localBusiness(image: string): Promise<Thing> {
  const suburbs = await getCollection("suburbs");
  const services = await getCollection("services");
  return {
    "@type": site.schemaType,
    "@id": businessId,
    name: site.businessName,
    legalName: site.legalName,
    description: `${site.tagline}. ${site.description}`,
    url: `${site.url}/`,
    telephone: phone.tel,
    email,
    priceRange: site.priceRange,
    image,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      postalCode: site.address.postcode,
      addressCountry: site.address.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.latitude, longitude: site.geo.longitude },
    openingHoursSpecification: structuredHours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    ...(specialHours.length ? { specialOpeningHoursSpecification: specialHours.map((h) => ({ "@type": "OpeningHoursSpecification", validFrom: h.date, validThrough: h.date, opens: h.opens, closes: h.closes })) } : {}),
    areaServed: suburbs.map((s) => ({ "@type": "Place", name: `${s.data.name}, ${site.region.areaSuffix}` })),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: pages.services.catalogName,
      itemListElement: services
        .sort((a, b) => a.data.order - b.data.order)
        .map((s) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: fill(pages.services.schemaName, { title: s.data.title }), url: `${site.url}/services/${s.id}/` },
          priceSpecification: { "@type": "PriceSpecification", minPrice: s.data.priceFrom, maxPrice: s.data.priceTo, priceCurrency: "AUD" },
        })),
    },
    ...(Object.keys(socials).length ? { sameAs: Object.values(socials) } : {}),
  };
}

export const breadcrumbs = (items: Array<[name: string, path: string]>): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as [string, string], ...items].map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: new URL(path, site.url).toString(),
  })),
});

export const faqPage = (faqs: Array<{ question: string; answer: string }>): Thing => ({
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
});

/** One JSON-LD script with an @graph. `<` is escaped so content can never close the script tag. */
export const graph = (things: Thing[]) => JSON.stringify({ "@context": "https://schema.org", "@graph": things }).replace(/</g, "\\u003c");
