import { getCollection, type CollectionEntry } from 'astro:content';
import areasJson from '../data/areas.json';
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

export async function projects(): Promise<Project[]> {
  const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order || b.data.year - a.data.year);
}

export type Cat = { key: string; name: string; area: 'grafico' | 'industrial'; count: number };
// Categorías (las que no tienen proyectos también aparecen, con cuenta 0)
export async function categories(): Promise<Cat[]> {
  const [cats, all] = await Promise.all([getCollection('categories'), projects()]);
  return cats
    .map((c) => ({ key: c.id, name: c.data.name, area: c.data.area, order: c.data.order ?? 100, count: all.filter((p) => p.data.categories.includes(c.id)).length }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
}

export async function catMap() {
  return new Map((await categories()).map((c) => [c.key, c]));
}
export async function catName(key: string) {
  return (await catMap()).get(key)?.name ?? key;
}

// Áreas: PANCHO lleva a diseño gráfico y CABRERA a diseño industrial.
// Un proyecto pertenece a un área si alguna de sus categorías es de esa área.
export const AREA_PATH: Record<string, string> = { grafico: '/diseno-grafico/', industrial: '/diseno-industrial/' };
export async function areas() {
  const [cats, all] = await Promise.all([categories(), projects()]);
  return Promise.all(
    areasJson.areas.map(async (a) => {
      const keys = new Set(cats.filter((c) => c.area === a.key).map((c) => c.key));
      const items = all.filter((p) => p.data.categories.some((k) => keys.has(k)));
      // Destacados: los marcados en el panel; si ninguno lo está, se muestran todos los del área
      const marked = items.filter((p) => p.data.featured);
      const featured = marked.length ? marked : items;
      const first = featured[0]?.data;
      const fallback = first?.homeCover || first?.cover || '';
      // Foto o video elegido en el panel para el hover de la portada; si no hay, la portada del primer destacado
      const hover = String((a as any).hover || '').trim();
      const video = /\.(mp4|webm|mov)$/i.test(hover) ? hover : '';
      const cover = (!video && hover) || fallback;
      return {
        ...a,
        href: AREA_PATH[a.key],
        cats: cats.filter((c) => c.area === a.key),
        items,
        featured,
        anyMarked: marked.length > 0,
        cover,
        video,
        tone: await toneOf(cover),
      };
    }),
  );
}
