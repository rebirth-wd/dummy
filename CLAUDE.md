# dummy

Demo site for a fictional premium kitchen and bathroom renovator in Brisbane. It is the sales demo, Pulse tenant #1, and the template for every client rebuild. Cross-repo rules (budget, workflow, compliance, phases) are in the project instructions; this file covers this repo only. Decisions are in rebirth-wd/rebirth-pulse DECISIONS.md (site: D6, D8, D13, D14).

> Status: built in Phase 4. Until then the structure and commands below are the target.

## Stack

- Astro 7, static output, hosted on Cloudflare Workers static assets (not Pages).
- One small on-demand endpoint, `/api/contact`, for the no-JS fallback form (D6). It sends via Resend direct to the business so it works if the Pulse API is down.
- Consumes `@rebirth-wd/design-system` and `@rebirth-wd/pulse-widget` from public npm (pinned `^0.x`). Never copy their code in.
- Design direction: Subtropic (D14). Use design-system tokens; no hard-coded colours, fonts or spacing in pages.

## Commands

```
npm install          # or the package manager the scaffold picks; keep one lockfile
npm run dev          # Astro dev server, localhost:4321
npm run build && npm run preview
npm run lint && npm run typecheck && npm test
npx wrangler dev     # Worker locally, for /api/contact
```

## Clone-and-swap template

A new client site is a clone of this repo plus edits to these files only:
1. `src/content/` : all copy, services, projects, FAQs, suburbs, reviews, images (content collections).
2. `src/styles/tokens.css` (or the tokens file the scaffold creates): brand overrides of design-system tokens.
3. `src/site.config.ts`: business name, ABN, phone, email, address, socials, and the **Pulse site key** (public, not a secret).
4. `wrangler.jsonc`: Worker name and routes.
If a client change needs edits outside these files, the template is missing a setting: add the setting here, do not fork the code.

## V1 pages

Brief allows 5 to 7 pages. Proposed (confirm with Alex): Home, Services (kitchens and bathrooms), Projects (filterable by room and style), About, FAQ, Get a price (enquiry flow, also the contact page). Plus required utility pages that don't count toward the 7: Privacy policy, 404.

## Quality bars

- WCAG 2.2 AA: visible focus, 24px targets, labels on every field, contrast checked against tokens, skip link, landmarks.
- Reduced motion: every transition and animation is off under `prefers-reduced-motion: reduce`. View transitions too.
- Lighthouse mobile 95+ in all four categories. Images via `astro:assets`, fonts self-hosted and preloaded, no third-party scripts except the Pulse widget.
- Forms: Privacy Act consent wording and a link to the privacy policy.

## Testing

- Playwright against `astro preview` or `wrangler dev` on localhost: pages render, nav and enquiry flow work with and without JS, axe has no violations, reduced-motion is honoured.
- Mock the Pulse API and Resend in tests. Turnstile test keys only.
