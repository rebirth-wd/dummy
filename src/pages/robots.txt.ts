import type { APIRoute } from "astro";
import { site } from "../site.config";

export const GET: APIRoute = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`, { headers: { "content-type": "text/plain" } });
