// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import redirects from "./src/integrations/redirects.ts";
import pulseConfigFile from "./src/integrations/pulse-config.ts";
import { pulseConfig } from "./src/content/pulse.config.ts";
import { site } from "./src/site.config.ts";

// D13: static output on Cloudflare Workers static assets. /api/contact (D6) is a tiny Worker in worker/.
export default defineConfig({
  output: "static",
  site: site.url,
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  integrations: [sitemap({ filter: (page) => !/\/(get-a-quote\/thanks|404)\/?$/.test(page) }), redirects(), pulseConfigFile({ siteKey: site.pulseSiteKey, config: pulseConfig })],
});
