/** Clone-and-swap file 3 of 4: per-client business details. Placeholders until Phase 4. */
export const site = {
  businessName: "Dummy Kitchens & Bathrooms",
  abn: "00 000 000 000",
  phone: "07 0000 0000",
  email: "hello@example.com",
  address: "Brisbane QLD",
  socials: {} as Record<string, string>,
  /** Public Pulse site key (not a secret). Set when the tenant exists in Phase 5. */
  pulseSiteKey: "",
} as const;
