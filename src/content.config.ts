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
    client: z.string().nullish(),
    role: z.string().transform((s) => s.trim()),
    summary: z.string(),
    categories: z.array(z.enum(keys)).min(1),
    cover: z.string(),
    homeCover: z.string().nullish(),
    preview: z.string().nullish(),
    video: z.string().nullish(),
    lottie: z.string().nullish(),
    // El panel permite dejar campos vacíos: aquí se aceptan y las entradas incompletas se descartan
    process: z
      .array(
        z.object({
          label: z.string().nullish(),
          images: z.union([z.string(), z.array(z.string().nullish())]).nullish(),
          image: z.string().nullish(), // forma antigua: una sola imagen
          note: z.string().nullish(),
        }),
      )
      .default([])
      .transform((a) =>
        a
          .map((s) => {
            const list = Array.isArray(s.images) ? s.images : s.images ? [s.images] : [];
            const images = [...list, s.image].filter((x): x is string => !!x);
            return { label: s.label, note: s.note, images };
          })
          .filter((s) => s.label || s.images.length),
      ),
    gallery: z
      .array(z.string().nullish())
      .default([])
      .transform((a) => a.filter((s): s is string => !!s)),
    credits: z
      .array(z.object({ role: z.string().nullish(), name: z.string().nullish() }))
      .default([])
      .transform((a) => a.filter((c) => c.role && c.name)),
    order: z.coerce.number().default(100),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
