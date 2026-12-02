/** Static search index for the command palette (fetched on first open). */
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { pages } from "../content/pages";
import { products } from "../content/products";
import { priceRange } from "../lib/format";
import { blogPath, galleryPath, quotePath, supplyPath } from "../lib/nav";
import { pulsePosts } from "../lib/pulse-data";

export const GET: APIRoute = async () => {
  const items: Array<{ title: string; url: string; kind: string; text: string }> = [
    { title: "Services", url: "/services/", kind: "Page", text: pages.services.description },
    { title: "Projects", url: "/projects/", kind: "Page", text: pages.projects.description },
    { title: "About us", url: "/about/", kind: "Page", text: pages.about.description },
    { title: "Questions and answers", url: "/faq/", kind: "Page", text: pages.faq.description },
    { title: pages.quote.title, url: quotePath, kind: "Page", text: "quote cost price contact enquiry" },
    ...(supplyPath ? [{ title: pages.supply.navLabel, url: supplyPath, kind: "Page", text: `price list fixed prices order ${products.map((p) => p.name).join(" ")}` }] : []),
    ...(galleryPath ? [{ title: pages.gallery.navLabel, url: galleryPath, kind: "Page", text: pages.gallery.description }] : []),
    ...(blogPath ? [{ title: pages.blog.navLabel, url: blogPath, kind: "Page", text: pages.blog.description }] : []),
  ];
  if (blogPath) for (const post of pulsePosts()) items.push({ title: post.title, url: `${blogPath}${post.slug}/`, kind: "Post", text: post.summary });
  for (const s of await getCollection("services"))
    items.push({ title: `${s.data.title}: ${priceRange(s.data.priceFrom, s.data.priceTo)}`, url: `/services/${s.id}/`, kind: "Service", text: `${s.data.summary} price cost ${s.data.category}` });
  for (const p of await getCollection("projects"))
    items.push({ title: p.data.title, url: `/projects/${p.id}/`, kind: "Project", text: `${p.data.suburb} ${p.data.category} ${p.data.style ?? ""} ${p.data.summary}` });
  for (const f of await getCollection("faqs")) items.push({ title: f.data.question, url: `/faq/#${f.id}`, kind: "Question", text: `${f.data.topic} ${f.data.answer}` });
  for (const s of await getCollection("suburbs"))
    items.push({ title: `${s.data.name}: we work here`, url: "/about/#where-we-work", kind: "Suburb", text: `${s.data.area} suburb area` });
  return new Response(JSON.stringify(items), { headers: { "content-type": "application/json" } });
};
