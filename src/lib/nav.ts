import { pages } from "../content/pages";
import { products } from "../content/products";

/** The page with the enquiry form on it ("get a quote"), and where a sent form lands. */
export const quotePath = "/get-a-quote/";
export const thanksPath = "/get-a-quote/thanks/";
/** The supply-only price list. No page, and no links to it, for a business with no products (products.ts). */
export const supplyPath = products.length ? `/${pages.supply.slug}/` : null;

/** Primary navigation. Order here is the order in the nav, menu sheet and footer. */
export const primaryNav: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/services/", label: "Services" },
  ...(supplyPath ? [{ href: supplyPath, label: pages.supply.navLabel }] : []),
  { href: "/projects/", label: "Projects" },
  { href: "/about/", label: "About" },
  { href: "/faq/", label: "FAQ" },
];
export const ctaNav = { href: quotePath, label: pages.cta.primary } as const;

/** True when `path` is the current page or a child of it. */
export const isCurrent = (current: string, href: string) => (href === "/" ? current === "/" : current.startsWith(href));
