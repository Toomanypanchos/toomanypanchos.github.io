import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import cats from './data/categories.json';

// Las claves salen de src/data/categories.json (pa, n, ch, o, ca, br, er, a).
const keys = cats.categories.map((c) => c.key) as [string, ...string[]];

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    year: z.coerce.number(),
    client: z.string().optional(),
    role: z.string(),
    summary: z.string(),
    categories: z.array(z.enum(keys)).min(1),
    cover: z.string(),
    homeCover: z.string().optional(),
    homeTone: z.enum(['auto', 'claro', 'oscuro']).default('auto'),
    preview: z.string().optional(),
    video: z.string().optional(),
    lottie: z.string().optional(),
    process: z
      .array(z.object({ label: z.string(), image: z.string(), note: z.string().optional() }))
      .default([]),
    gallery: z.array(z.string()).default([]),
    credits: z.array(z.object({ role: z.string(), name: z.string() })).default([]),
    order: z.coerce.number().default(100),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
