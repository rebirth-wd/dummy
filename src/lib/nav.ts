/** Primary navigation. Order here is the order in the nav, menu sheet and footer. */
export const primaryNav = [
  { href: "/services/", label: "Services" },
  { href: "/projects/", label: "Projects" },
  { href: "/about/", label: "About" },
  { href: "/faq/", label: "FAQ" },
] as const;
export const ctaNav = { href: "/get-a-price/", label: "Get a price range" } as const;

/** True when `path` is the current page or a child of it. */
export const isCurrent = (current: string, href: string) => (href === "/" ? current === "/" : current.startsWith(href));
