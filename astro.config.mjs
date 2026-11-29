// @ts-check
import { defineConfig } from "astro/config";

// D13: static output on Cloudflare Workers static assets. /api/contact (D6) arrives in Phase 4.
export default defineConfig({
  output: "static",
  site: "https://dummy.example.com",
});
