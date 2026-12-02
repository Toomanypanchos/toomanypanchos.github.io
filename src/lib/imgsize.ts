// Lee el tamaño real de una imagen al compilar, para darle su proporción exacta en la página
// (sin saltos al cargar) y elegir el diseño según cuántas imágenes hay y qué formato tienen.
import sharp from 'sharp';
import path from 'node:path';

export type Img = { src: string; w: number; h: number; a: number };
const cache = new Map<string, Img>();

export async function sized(src: string): Promise<Img> {
  if (cache.has(src)) return cache.get(src)!;
  let w = 1600, h = 1000;
  try {
    const m = await sharp(path.join(process.cwd(), 'public', src.replace(/^\//, ''))).metadata();
    if (m.width && m.height) {
      // fotos de celular giradas: la orientación EXIF intercambia ancho y alto
      const rot = (m.orientation ?? 1) >= 5;
      w = rot ? m.height : m.width;
      h = rot ? m.width : m.height;
    }
  } catch {}
  const r = { src, w, h, a: w / h };
  cache.set(src, r);
  return r;
}
export const sizedAll = (list: string[]) => Promise.all(list.map(sized));
