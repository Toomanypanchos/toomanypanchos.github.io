import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    year: z.coerce.number(),
    client: z.string().optional(),
    role: z.string(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    cover: z.string(),
    accent: z.string().default('#ff4d1f'),
    preview: z.string().optional(),
    video: z.string().optional(),
    process: z
      .array(z.object({ label: z.string(), image: z.string(), note: z.string().optional() }))
      .default([]),
    gallery: z.array(z.string()).default([]),
    credits: z.array(z.object({ role: z.string(), name: z.string() })).default([]),
    order: z.coerce.number().default(100),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
