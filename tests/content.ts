/**
 * The site's own content, read from the clone-and-swap files, so the tests check whatever client this is.
 * Nothing here names a business, trade or suburb: a client rebuild changes content and these tests follow.
 */
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { enquiryOptions } from "../src/content/options";
import { pages } from "../src/content/pages";
import { fill, priceRange, titleCase } from "../src/lib/format";
import { products } from "../src/content/products";
import { dollars } from "../src/lib/enquiry";
import { ctaNav, primaryNav, quotePath, supplyPath, thanksPath } from "../src/lib/nav";
import { site } from "../src/site.config";

export { ctaNav, dollars, enquiryOptions, fill, pages, priceRange, primaryNav, products, quotePath, site, supplyPath, thanksPath, titleCase };

const read = (file: string) => readFileSync(`src/content/${file}`, "utf8");
const list = <T>(file: string) => parse(read(file)) as T[];
/** Markdown collections: the file name is the id (and the URL), the front matter is the data. */
const collection = <T>(dir: string) =>
  readdirSync(`src/content/${dir}`)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => ({ id: f.replace(/\.md$/, ""), ...(parse(read(`${dir}/${f}`).split(/^---$/m)[1]!) as T) }));

export interface Service { id: string; title: string; category: string; order: number; priceFrom: number; priceTo: number }
export interface Project { id: string; title: string; suburb: string; category: string; style?: string; cover: string; completed: string }

export const services = collection<Omit<Service, "id">>("services").sort((a, b) => a.order - b.order);
export const projects = collection<Omit<Project, "id">>("projects");
export const faqs = list<{ id: string; question: string }>("faqs.yaml");
export const suburbs = list<{ id: string; name: string }>("suburbs.yaml");
export const photos = list<{ id: string; unsplash?: { author: string } }>("photos.yaml");

export const servicePath = (s: { id: string }) => `/services/${s.id}/`;
export const projectPath = (p: { id: string }) => `/projects/${p.id}/`;
/** Escapes text for use inside a RegExp. */
export const rx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The enquiry-form option for a project value, e.g. a service's category. */
export const projectOption = (value: string) => enquiryOptions.projects.find((o) => o.value === value);
