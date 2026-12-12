import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

// Proyectos que solo enlazan a otro sitio (ej. Taller Loica): no van al sitemap
const externos = readdirSync('src/content/projects')
  .filter((f) => f.endsWith('.md') && /^link:\s*['"]?https?:/m.test(readFileSync(`src/content/projects/${f}`, 'utf8')))
  .map((f) => `/proyectos/${f.replace(/\.md$/, '')}/`);

// Sitio de usuario de GitHub Pages: se publica en la raíz del dominio.
export default defineConfig({
  site: 'https://toomanypanchos.github.io',
  integrations: [sitemap({ filter: (page) => !/\/categoria\/|\/404/.test(page) && !externos.some((p) => page.endsWith(p)) })],
});
