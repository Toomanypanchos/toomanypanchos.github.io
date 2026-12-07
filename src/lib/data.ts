import { getCollection, type CollectionEntry } from 'astro:content';
import cats from '../data/categories.json';
import letters from '../data/letters.json';
import lettersV from '../data/letters-v.json';
import { toneOf } from './tone';
import extrasJson from '../data/extras.json';

export type Project = CollectionEntry<'projects'>;
export const LETTERS = letters;
// Versión vertical del lettering, para pantallas en formato retrato
export const LETTERS_V = lettersV;
const lettersV_ = lettersV;
// Enlaces extra junto al nombre (por ahora, el showroom de muebles). Viven en src/data/extras.json,
// separados de las categorías: cambiar las categorías no los afecta.
type Box = { x: number; y: number; w: number; h: number };
const LINKS = extrasJson.links as { key: string; name: string; label: string; url: string; cover: string; h: Box; v: Box }[];
// Cada enlace es un bloque irregular con cortes como las letras; se comporta como un grupo más
function pieceCell(b: Box, label: string) {
  const { x, y, w, h } = b;
  const pts = [[0, h * 0.1], [w * 0.97, 0], [w, h * 0.88], [w * 0.03, h]];
  const d = 'M' + pts.map(([a, c]) => `${a.toFixed(1)} ${c.toFixed(1)}`).join(' L') + ' Z';
  return { ch: '', label, x, y, w, h, d, ox: w / 2, oy: h / 2, cx: x + w / 2, cy: y + h / 2, r: Math.sqrt(w * h) / 2, px: w / 2, py: h / 2, pr: Math.min(w, h) / 2 - 8 };
}
export const EXTRA_CELLS_H = LINKS.map((e) => pieceCell(e.h, e.label));
export const EXTRA_CELLS_V = LINKS.map((e) => pieceCell(e.v, e.label));
// El escenario crece lo justo para que quepan los enlaces
export const STAGE_H = { w: Math.max(1320, ...LINKS.map((e) => e.h.x + e.h.w + 44)), h: Math.max(910, ...LINKS.map((e) => e.h.y + e.h.h + 34)) };
export const STAGE_V = { w: Math.max(814, ...LINKS.map((e) => e.v.x + e.v.w + 28)), h: Math.max(1335, ...LINKS.map((e) => e.v.y + e.v.h + 34)) };
export async function extras() {
  return Promise.all(LINKS.map(async (e) => ({ ...e, tone: await toneOf(e.cover) })));
}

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
        tone: await toneOf(cover),
      };
    }),
  );
}

export function catName(key: string) {
  return cats.categories.find((c) => c.key === key)?.name ?? key;
}
