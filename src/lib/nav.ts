import { pages } from "../content/pages";
import { products } from "../content/products";
import { pulseGallery, pulsePosts } from "./pulse-data";

/** The page with the enquiry form on it ("get a quote"), and where a sent form lands. */
export const quotePath = "/get-a-quote/";
export const thanksPath = "/get-a-quote/thanks/";
/** The supply-only price list. No page, and no links to it, for a business with no products (products.ts). */
export const supplyPath = products.length ? `/${pages.supply.slug}/` : null;

/** The blog and the gallery: no page, and no links, until the owner has published something in Pulse. */
export const blogPath = pulsePosts().length ? `/${pages.blog.slug}/` : null;
export const galleryPath = pulseGallery().length ? `/${pages.gallery.slug}/` : null;

/** Primary navigation. Order here is the order in the nav, menu sheet and footer. */
export const primaryNav: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/services/", label: "Services" },
  ...(supplyPath ? [{ href: supplyPath, label: pages.supply.navLabel }] : []),
  { href: "/projects/", label: "Projects" },
  ...(galleryPath ? [{ href: galleryPath, label: pages.gallery.navLabel }] : []),
  ...(blogPath ? [{ href: blogPath, label: pages.blog.navLabel }] : []),
  { href: "/about/", label: "About" },
  { href: "/faq/", label: "FAQ" },
];
export const ctaNav = { href: quotePath, label: pages.cta.primary } as const;

/** True when `path` is the current page or a child of it. */
export const isCurrent = (current: string, href: string) => (href === "/" ? current === "/" : current.startsWith(href));
