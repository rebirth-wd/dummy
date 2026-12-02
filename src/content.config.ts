/**
 * Content model for the clone-and-swap template. Copy lives in src/content/ (file 1 of 4); this file only
 * defines and validates its shape. A client rebuild edits the content, never this schema.
 */
import { defineCollection, reference } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { areas, categories, faqTopics, styles } from "./content/options";
import { pulseFaqs, pulseTeam } from "./lib/pulse-data";

/** The lists themselves are content (src/content/options.ts). An empty styles list switches the style field off. */
const style = styles.length ? z.enum(styles as [string, ...string[]]) : z.never();

const services = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/services" }),
  schema: z.object({
      title: z.string(),
      category: z.enum(categories),
      order: z.number(),
      summary: z.string().max(160),
      description: z.string().max(160),
      priceFrom: z.number().int(),
      priceTo: z.number().int(),
      duration: z.string(),
      photo: reference("photos"),
      includes: z.array(z.string()).min(3),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: () =>
    z.object({
      title: z.string(),
      suburb: z.string(),
      category: z.enum(categories),
      style: style.optional(),
      budget: z.string(),
      duration: z.string(),
      completed: z.coerce.date(),
      featured: z.boolean().default(false),
      summary: z.string().max(160),
      cover: reference("photos"),
      gallery: z.array(reference("photos")).default([]),
      testimonial: reference("testimonials").optional(),
    }),
});

/**
 * Photo library. Each photo is either a local file (optimised by astro:assets) or an Unsplash photo
 * (hotlinked from images.unsplash.com with responsive sizes, as the Unsplash API terms require, and credited).
 */
const photos = defineCollection({
  loader: file("./src/content/photos.yaml"),
  schema: ({ image }) =>
    z
      .object({
        alt: z.string(),
        file: image().optional(),
        unsplash: z
          .object({
            url: z.url().startsWith("https://images.unsplash.com/"),
            width: z.number().int(),
            height: z.number().int(),
            author: z.string(),
            authorUrl: z.url(),
            page: z.url(),
            color: z.string().optional(),
          })
          .optional(),
      })
      .refine((p) => Boolean(p.file) !== Boolean(p.unsplash), "a photo needs exactly one of `file` or `unsplash`"),
});

const testimonials = defineCollection({
  loader: file("./src/content/testimonials.yaml"),
  schema: z.object({
    name: z.string(),
    suburb: z.string(),
    project: z.string(),
    rating: z.number().int().min(1).max(5),
    quote: z.string(),
    short: z.string().optional(),
  }),
});

/**
 * Questions and answers. Once the owner has published some in the Pulse dashboard (pulse-app D67) those are the
 * FAQ; until then, and in every local build, it is faqs.yaml.
 */
const ownerFaqs = pulseFaqs(faqTopics);
const faqs = defineCollection({
  loader: ownerFaqs.length ? () => ownerFaqs : file("./src/content/faqs.yaml"),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    topic: z.enum(faqTopics),
    order: z.number(),
    home: z.boolean().default(false),
  }),
});

const suburbs = defineCollection({
  loader: file("./src/content/suburbs.yaml"),
  schema: z.object({ name: z.string(), area: z.enum(areas) }),
});

/** The team. Once the owner has published people in the Pulse dashboard (pulse-app D73) those are the team; until then team.yaml. */
const ownerTeam = pulseTeam();
const team = defineCollection({
  loader: ownerTeam.length ? () => ownerTeam : file("./src/content/team.yaml"),
  schema: ({ image }) =>
    z.object({ name: z.string(), role: z.string(), bio: z.string(), order: z.number(), image: image().optional(), imageAlt: z.string().optional() }),
});

const legal = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/legal" }),
  schema: z.object({ title: z.string(), updated: z.coerce.date() }),
});

export const collections = { photos, services, projects, testimonials, faqs, suburbs, team, legal };
