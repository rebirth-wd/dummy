# pulse-site

The demo website for Calder + Vale, a fictional kitchen and bathroom renovator in Brisbane. It does two jobs:

1. It is the sales demo for Rebirth Pulse. The enquiry form on the home page and on "Get a quote" is the Pulse widget; there is no separate contact form (pulse-app D63). People selling to the business get their own door on the form and are kept out of the leads.
2. It is the template every client website starts from.

Built with Astro (plain web pages, no server), hosted free on Cloudflare Workers. Rules for people and AI threads working in this repo are in [CLAUDE.md](./CLAUDE.md). Approved decisions are in pulse-app's DECISIONS.md.

## New client site

A client site is a copy of this repo with the content swapped. No page, component or test needs editing: if one does, the template is missing a setting and the fix belongs here, not in the copy.

1. **Copy the repo** into a new repository for the client (needs Alex: creating the GitHub repository).
2. **Run the set-up script.** It sets the names and switches the Pulse extras off until the client has them.
   ```
   npm ci && npm run new-client -- --name "Smith Plumbing" --slug smith-plumbing --url https://www.smithplumbing.com.au
   ```
3. **Business details:** `src/site.config.ts` (phone, email, address, ABN, licence, hours, city and time zone, business type for search engines, social links).
4. **What they do:** `src/content/options.ts` (the kinds of work, optional styles, service-area groups, FAQ topics, and the choices on the enquiry form). Do this before the rest of the content, because the other files may only use what is listed here.
5. **Words and pictures:** everything else in `src/content/`.
   | File | What it holds |
   | --- | --- |
   | `pages.ts` | Headings and paragraphs for each page. Keep words in `{braces}` as they are. |
   | `services/*.md` | One file per service: price range, time, what is included. The file name is the web address. |
   | `projects/*.md` | One file per past job. |
   | `products.ts` | The supply-only price list: things sold at a fixed price for the customer to install. Leave the list empty and the supply-only page, its menu link and the "two ways" choice all disappear. |
   | `faqs.yaml`, `testimonials.yaml`, `team.yaml`, `suburbs.yaml` | Lists. |
   | `photos.yaml` | The photo library. Put the client's own photos in `src/assets/photos/` and list them with `file:`. |
   | `legal/privacy.md` | Privacy policy (needs Alex: legal review per client). |
   | `redirects.yaml` | Old website addresses and where they go now. Empty for a new business. |
6. **Brand:** `src/styles/tokens.css` (colours and fonts) and the logo in `src/site.config.ts`.
7. **Check it:** `npm test` then `npm run build && npm run preview -- --ignore-lock` in one terminal and `npm run lighthouse` in another. The build stops with a plain message if content uses a value that is not in `options.ts`, or a photo that is not in `photos.yaml`.
8. **Go live (needs Alex):** add the repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `RESEND_API_KEY` and `CONTACT_TO`, then put the client's domain in `wrangler.jsonc` under `routes`. Every merge to `main` deploys.
9. **Connect Pulse:** create the business in Pulse, then put its site key in `pulseSiteKey` in `src/site.config.ts`. Set `pulseConsentBanner` to `true` only if the privacy banner is switched on for that business in the operator console. Then list what the owner may edit in the dashboard in `src/content/pulse.config.ts` (lists such as FAQs, single values such as a banner line, and which Pulse tools the site uses); the next deploy tells Pulse, and what the owner publishes reaches the site within about three hours. Questions the business adds in the dashboard (Settings, "Your own questions"), and which questions it makes compulsory, reach the plain form by themselves at the next deploy, or within about three hours.

Until step 9 the site's own form emails enquiries straight to the business, so a site can go live before Pulse is connected.

## Commands

```
npm ci                 # install (npm only; Node 22.23.4 or newer)
npm run dev            # work on the site at localhost:4321
npm run lint && npm run typecheck
npm test               # unit tests, then browser tests (builds the site first)
npm run lighthouse     # speed and accessibility scores, against a running preview; fails under 95
npm run new-client -- --name "..." --slug ...
```
