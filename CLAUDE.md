# pulse-site

Demo site for a fictional premium kitchen and bathroom renovator in Brisbane. It is the sales demo, Pulse tenant #1, and the template for every client rebuild. Cross-repo rules (budget, workflow, compliance, phases) are in the project instructions; this file covers this repo only. Phases start automatically once the previous phase's exit criteria are met; there is no confirmation gate. Decisions are in rebirth-wd/pulse-app DECISIONS.md (site: D6, D8, D13, D14).

> Status: Phase 5 built. All V1 pages, `/api/contact` fallback Worker, CI (tests + Lighthouse), deploy-on-main. Pulse tenant #1: `src/components/Pulse.astro` loads `@rebirth-wd/pulse-widget` from npm, which upgrades `<pulse-enquiry>` on the home page, Get a quote and the supply-only price list, and opens the same form in a floating window from every "Get a quote" link (D66); the plain form inside it is only the fallback. The template is content-only for any trade or city (D54): see "Clone-and-swap template" and README.md.

## Autonomy

Never stop to ask Alex, and never leave work waiting on a decision card. Make the call, pick the simplest reversible option, record it in pulse-app DECISIONS.md and keep building. Anything that needs Alex's hands (accounts, real secrets, payment, domain verification, legal review) is built pluggable behind config and mocks and goes in a "Needs Alex" list in the final report. Budget is $0: never spend money or call a paid service live; build it switched off. When one option needs Alex and another doesn't, build the one that doesn't now.

## Pull requests

Every change goes through a PR, and no PR waits for a person. Right after opening one, turn on auto-merge (squash; `gh pr merge --auto --squash` or the GitHub tool's auto-merge call). If GitHub refuses because `main` has no required checks for auto-merge to wait on, the thread that opened the PR stays on it and squash-merges it the moment CI is green. A red check is fixed in the same thread, then merged. Never leave a PR open for review and never ask Alex to merge. The only exception is a PR Alex names himself (none at present).

## Working alongside other threads

- Before opening a PR, and whenever it reports a conflict: `git fetch origin main && git merge origin/main`, resolve keeping both changes, re-run what the merge touched, push.
- `package-lock.json` conflict: take main's (`git checkout origin/main -- package-lock.json`), then `npm install` and commit. Never hand-edit it.
- A live URL is unreachable from the thread: read the deploy's GitHub Actions run and prove behaviour locally; say plainly that the live URL was not checked. A setting a thread cannot change, or a permission prompt, goes under "Needs Alex" with exact click steps while the rest of the work continues.

## Stack

- Astro 7, static output, hosted on Cloudflare Workers static assets (not Pages).
- One enquiry form, `src/components/EnquiryForm.astro`, on the home page, Get a quote and the supply-only page (there it takes an order for one listed item). No other contact form: never add one (pulse-app D63). Which questions are compulsory is set in the Pulse dashboard's Settings and read at each deploy (pulse-app D71); `enquiryOptions.required` in `options.ts` is the starting point.
- One small on-demand endpoint, `/api/contact`, for the fallback form (no JavaScript, or Pulse unreachable; D6). It posts the enquiry into Pulse first, so it reaches the enquiry tracker, and emails the business via Resend only if Pulse cannot take it. `global_fetch_strictly_public` in `wrangler.jsonc` is what lets one Worker call the other: keep it.
- Consumes `@rebirth-wd/design-system` and `@rebirth-wd/pulse-widget` from public npm (pinned `^0.x`). Never copy their code in.
- Styles: `src/layouts/Base.astro` imports `@rebirth-wd/design-system/styles.css` then `src/styles/tokens.css`. Brand overrides go in `@layer ds.brand` on `:root`, `--ds-*` variables only.
- Design direction: Rebirth (pulse-app D68, replaces Subtropic D14): the design-system defaults, dark Midnight page, glass cards, white buttons, uppercase Oxanium headings, DM Sans text. A client look is `--ds-*` overrides in `src/styles/tokens.css` only. Use design-system tokens; no hard-coded colours, fonts or spacing in pages.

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
1. `src/content/` : `pulse.config.ts` (what the owner can edit in the Pulse dashboard, see "Pulse site config"), `options.ts` (the trade's lists: categories, optional styles, service-area groups, FAQ topics, enquiry-form choices), all copy (`pages.ts`, where `{braces}` are filled in by the page), services, projects, `products.ts` (the supply-only price list; empty means no supply-only page), FAQs, suburbs, testimonials, team, legal, `photos.yaml` (image library) and `redirects.yaml` (old URL map, written to `dist/_redirects`).
2. `src/styles/tokens.css`: brand overrides of design-system tokens and the `@font-face` rules (fonts in `src/styles/fonts/`, OFL licences beside them).
3. `src/site.config.ts`: business name, ABN, phone, email, address, region (city, time zone), schema.org business type, socials, the **Pulse site key** (public, not a secret) and `pulseConsentBanner`.
4. `wrangler.jsonc`: Worker name and routes.
If a client change needs edits outside these files, the template is missing a setting: add the setting here, do not fork the code.

- Enquiry window (pulse-app D66): `Pulse.astro` puts one floating `<pulse-enquiry id="enquiry-window">` on every page. Any link with `data-pulse-open` (`"quote"` or `"supply"`, plus optional `data-pulse-project` / `data-pulse-item`) opens it; the link's own `href` is what works without JavaScript or when Pulse is down, so every opener must keep a real address. The form asks for no budget and shows no price range: `enquiryOptions.budgets` is empty by default.
- The business's own questions (pulse-app D69) are set in the Pulse dashboard (Settings, "Your own questions"); the Pulse form asks them. The plain form follows the dashboard by itself (pulse-app D71): before each build the deploy workflow reads the form's settings (compulsory questions, own questions) from the public `GET <pulseApiBase>/v1/widget/config` into `pulse-data.json` under `form`, `src/lib/enquiry.ts` uses them in place of `options.ts`, and the three-hourly check redeploys when they change. `enquiryOptions.required` and `.questions` in `options.ts` are what a local build, a test or a site with no site key uses. `/api/contact` sends `fallback: true`, so Pulse keeps an enquiry from the plain form even when a newer compulsory answer is missing, and marks it on the lead.
- Start a client with `npm run new-client -- --name "Business" --slug business-name [--url https://...]` (`scripts/new-client.mjs`): it sets the package, Worker and business names and switches Pulse off until the client has a site key. README.md has the full checklist.
- No trade, city or business name in `src/pages`, `src/components`, `src/lib`, `worker/` or `tests/`. Wording that depends on the trade goes in `src/content/pages.ts`; lists go in `options.ts`.
- Tests read what to expect from the content (`tests/content.ts`), never from literals, so a clone's checks stay green when content is swapped. A new test follows the same rule. Tests for something a client may not have (Pulse site key, banner, Unsplash photos, styles) skip with a reason.
- `pulseConsentBanner` is true only where the banner is switched on in Pulse: while true every visitor asks the Pulse API about it (and Lighthouse on localhost logs that call as a console error, which is the demo's 96 in best practices). The demo keeps it true so the banner can be shown from the operator console.
- The demo's Worker is named `pulse-site`, after the repo (pulse-app D60), and lives at `https://pulse-site.alexharris0079.workers.dev`. Renaming a live Worker changes its address: its new address must also be in the site's allowed origins in Pulse, or the enquiry form is refused.
- Client sites are separate copies for now. Sharing the template code between them (one repo, or a package) is deferred until client 2 or 3 (D55). The content-only rules above are D54.

## Pulse site config (pulse-app D67)

- `src/content/pulse.config.ts` is what this site tells Pulse about itself: `collections` (lists the owner edits, each with its fields), `slots` (single values such as a banner line) and `features` (the Pulse tools the site uses). The dashboard draws its screens from it. A new client site writes a new config, never new dashboard code.
- The build publishes it at `/pulse.config.json` (`src/integrations/pulse-config.ts`; nothing is written without a site key). After each deploy the workflow asks Pulse to read it again (`scripts/fetch-pulse-data.mjs --announce`). Pulse fetches the file from the site itself, so there is no secret.
- What the owner publishes comes back as a file: before building, the deploy workflow rewrites `src/content/pulse-data.json` from the public `GET <pulseApiBase>/v1/site-data` (with `fresh=1`, past Pulse's five-minute cache). The dashboard's "Publish now" (pulse-app D70) starts this same workflow by `workflow_dispatch` once Pulse has a token for it. The committed copy is empty: never edit it by hand. Every three hours the workflow compares the API with the live site's `/pulse-data.json` and redeploys only on a difference. If the API cannot be read, the deploy keeps what the live site shows. Pages never call Pulse.
- Pages read it through `src/lib/pulse-data.ts` only. Wired so far: the `faqs` collection replaces `faqs.yaml` once the owner has published at least one question, the `banner` slot shows a line above the header, and the `phone`, `email`, `hours` and `social_<network>` slots replace the ones in `site.config.ts` wherever they are shown (`src/lib/contact.ts`: every page reads phone, email, hours and social links from there, never from `site` directly). To let the owner edit something else, add the field to the config and read it in that file; with nothing published the site's own content files are shown.
- Opening hours (pulse-app D73): the `hours` slot is a week of times plus dated exceptions (public holidays), read by `src/lib/hours.ts`. The owner's hours go to search engines as structured hours, each special date with its own times; a date before the day of the build is left out, so one that has passed disappears at the next deploy.
- Page words (pulse-app D73): `pages` in `src/content/pages.ts` is the written copy passed through `withOwnerWords`, which puts the owner's `<page>_title`, `_description`, `_heading` and `_lead` slots over a page's own when they have saved one. Which pages offer this is the `ownerPages` list in `pulse.config.ts`; only a field that is one line of text in `pages.ts` can be replaced. Slots are gathered under the config's `groups` in the dashboard.
- Team and reviews (pulse-app D73): once the owner has published people in the `team` collection they are the team on the About page (in place of `team.yaml`), and once they have published one in `testimonials` the home page shows those reviews (in place of `testimonials.yaml`, which the project pages still quote from). The catalogue of every section a site can switch on, with a block to copy for each, is pulse-app `docs/SECTIONS.md`.
- Blog and gallery (pulse-app D73): the `blog` collection becomes `/<pages.blog.slug>/` and a page per post (`src/pages/[blog]/`), the `gallery` collection becomes `/<pages.gallery.slug>/` (`src/pages/[gallery].astro`), each photo with an optional before photo. Neither page exists, and nothing links to it, until the owner has published an entry; a client without one removes the collection from `pulse.config.ts`. A post's text arrives as a tree of plain parts and is written out by `src/lib/rich-text.ts`, which escapes every character and knows only headings, paragraphs, lists, quotes, bold, italic, safe links and https pictures: that is the only place `set:html` takes owner content, and a new kind of formatting is added there with a test. Owner pictures are shown by `PulseImage.astro`, cropped to a fixed shape so the page does not shift.
- `PULSE_DATA_FILE` names another data file for a build. The browser tests build a second copy of the site with `tests/fixtures/pulse-data.json` on port 4322 (`tests/owner-content.spec.ts`) to check the pages only an owner's content creates. The deploy never sets it.
- The config's types are not imported from `@rebirth-wd/shared` yet (the version with `defineSiteConfig` is not on npm); `configProblems()` catches the common mistakes at build, and Pulse checks the whole shape when it reads the file.

## V1 pages

Brief allows 5 to 7 pages. Built in Phase 4: Home, Services (kitchens and bathrooms), Projects (filterable by room and style), About, FAQ, Get a quote (enquiry flow, also the contact page), and the supply-only price list (only when `products.ts` lists something). Plus required utility pages that don't count toward the 7: Privacy policy, 404.

## Quality bars

- WCAG 2.2 AA: visible focus, 24px targets, labels on every field, contrast checked against tokens, skip link, landmarks.
- Reduced motion: every transition and animation is off under `prefers-reduced-motion: reduce`. View transitions too.
- Lighthouse mobile 95+ in all four categories (`npm run lighthouse` against a running preview; CI job `lighthouse` enforces it). Local images via `astro:assets`; Unsplash photos are hotlinked from images.unsplash.com with an imgix srcset, as the Unsplash API terms require, and credited on the project page and `/credits/`. Fonts self-hosted and preloaded, no third-party scripts except the Pulse widget.
- Forms: Privacy Act consent wording and a link to the privacy policy.

## Deploy

- `.github/workflows/deploy.yml` runs `wrangler deploy` on every push to `main`, on manual "Run workflow" (use it after changing a secret) and, only when the owner's Pulse content has changed, on its three-hourly check (secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
- Worker secrets `RESEND_API_KEY` and `CONTACT_TO` come from the GitHub secrets of the same names: the deploy workflow uploads them with `wrangler deploy --secrets-file`. Without them `/api/contact` returns 503 with a "please call us" page; the form still validates.

## Testing

- `npm run test:unit`: vitest for `worker/` (the contact endpoint, Pulse and Resend mocked), `src/integrations/` (redirects, the Pulse config file), `src/lib/pulse-data.ts` and `scripts/` (the new-client script, run in memory against this repo's files; the Pulse data script with a mocked fetch).

- Playwright against `astro preview` or `wrangler dev` on localhost: pages render, nav and enquiry flow work with and without JS, axe has no violations, reduced-motion is honoured.
- Mock the Pulse API and Resend in tests. Turnstile test keys only.

## Security checks

`.github/workflows/security.yml`: CodeQL on every change and weekly, plus an audit of shipped packages that opens an issue when the weekly run finds a high or critical vulnerability. `SECURITY.md` and `public/.well-known/security.txt` tell researchers where to report; `tests/security.spec.ts` fails when the file's `Expires` date is under 30 days away, so move the date forward then.
