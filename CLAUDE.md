# dummy

Demo site for a fictional premium kitchen and bathroom renovator in Brisbane. It is the sales demo, Pulse tenant #1, and the template for every client rebuild. Cross-repo rules (budget, workflow, compliance, phases) are in the project instructions; this file covers this repo only. Decisions are in rebirth-wd/rebirth-pulse DECISIONS.md (site: D6, D8, D13, D14).

> Status: scaffolded in Phase 3 (one placeholder home page, 404, CI). Pages, content collections and `/api/contact` are built in Phase 4.

## Stack

- Astro 7, static output, hosted on Cloudflare Workers static assets (not Pages).
- One small on-demand endpoint, `/api/contact`, for the no-JS fallback form (D6). It sends via Resend direct to the business so it works if the Pulse API is down.
- Consumes `@rebirth-wd/design-system` and `@rebirth-wd/pulse-widget` from public npm (pinned `^0.x`). Never copy their code in.
- Until the first npm publish, `@rebirth-wd/design-system` installs from `vendor/rebirth-wd-design-system-0.1.0.tgz` (an `npm pack` of the rebirth-pulse package, unmodified). Once it is on npm: `npm i @rebirth-wd/design-system@^0.1.0` and delete `vendor/`.
- Styles: `src/layouts/Base.astro` imports `@rebirth-wd/design-system/styles.css` then `src/styles/tokens.css`. Brand overrides go in `@layer ds.brand` on `:root`, `--ds-*` variables only.
- Design direction: Subtropic (D14). Use design-system tokens; no hard-coded colours, fonts or spacing in pages.

## Commands

```
npm ci               # npm only, one lockfile. Node 22.23.4+ (Astro 7.4), CI uses 24
npm run dev          # Astro dev server, localhost:4321
npm run build && npm run preview -- --ignore-lock
npm run lint         # eslint (+ eslint-plugin-astro)
npm run typecheck    # astro check
npm test             # Playwright: builds, serves astro preview on :4321, runs tests/
npx wrangler dev     # Worker locally (static assets now; /api/contact from Phase 4)
```

Astro 7 auto-backgrounds `astro preview` when it detects an agent; `--ignore-lock` keeps it in the foreground (Playwright's webServer relies on this). Stop a stray one with `npx astro preview stop`.

Playwright is pinned to `1.63.0` (with an `overrides` entry for `playwright-core`) to match the Chromium preinstalled in cloud threads (D15). CI runs `npx playwright install --with-deps chromium` itself; never run that in a cloud thread.

## Clone-and-swap template

A new client site is a clone of this repo plus edits to these files only:
1. `src/content/` : all copy, services, projects, FAQs, suburbs, reviews, images (content collections).
2. `src/styles/tokens.css`: brand overrides of design-system tokens.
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
