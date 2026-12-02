import { getCollection, type CollectionEntry } from 'astro:content';
import cats from '../data/categories.json';
import letters from '../data/letters.json';
import lettersV from '../data/letters-v.json';
import { toneOf } from './tone';

export type Project = CollectionEntry<'projects'>;
export const LETTERS = letters;
// Versión vertical del lettering, para pantallas en formato retrato
export const LETTERS_V = lettersV;
const lettersV_ = lettersV;
export const STAGE_H = { w: 1320, h: 910 };
export const STAGE_V = { w: 814, h: 1335 };

export function label(letterIdx: number[], set: { ch: string }[] = letters) {
  return letterIdx.map((i, k) => (k === 0 ? set[i].ch : set[i].ch.toLowerCase())).join('');
}

export async function projects(): Promise<Project[]> {
  const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || b.data.year - a.data.year);
}

export async function categories() {
  const all = await projects();
  return Promise.all(
    cats.categories.map(async (c, i) => {
      const items = all.filter((p) => p.data.categories.includes(c.key));
      const first = items[0]?.data;
      const cover = first?.homeCover || first?.cover || '';
      const lettersV = (c as any).lettersV ?? c.letters;
      return {
        ...c,
        lettersV,
        n: String(i + 1).padStart(2, '0'),
        label: label(c.letters),
        labelV: label(lettersV, lettersV_ as any),
        items,
        cover,
        tone: await toneOf(cover, first?.homeTone),
      };
    }),
  );
}

export function catName(key: string) {
  return cats.categories.find((c) => c.key === key)?.name ?? key;
}
