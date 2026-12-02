import { getCollection, type CollectionEntry } from 'astro:content';
import cats from '../data/categories.json';
import letters from '../data/letters.json';
import lettersV from '../data/letters-v.json';

export type Project = CollectionEntry<'projects'>;
export const LETTERS = letters;
// Versión vertical del lettering, para pantallas en formato retrato
export const LETTERS_V = lettersV;
export const STAGE_H = { w: 1320, h: 910 };
export const STAGE_V = { w: 814, h: 1335 };

export function label(letterIdx: number[]) {
  return letterIdx.map((i, k) => (k === 0 ? LETTERS[i].ch : LETTERS[i].ch.toLowerCase())).join('');
}

export async function projects(): Promise<Project[]> {
  const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || b.data.year - a.data.year);
}

export async function categories() {
  const all = await projects();
  return cats.categories.map((c, i) => {
    const items = all.filter((p) => p.data.categories.includes(c.key));
    return { ...c, n: String(i + 1).padStart(2, '0'), label: label(c.letters), items, cover: items[0]?.data.homeCover || items[0]?.data.cover || '' };
  });
}

export function catName(key: string) {
  return cats.categories.find((c) => c.key === key)?.name ?? key;
}
