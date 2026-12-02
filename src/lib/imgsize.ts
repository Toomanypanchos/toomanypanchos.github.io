// Lee el tamaño real de una imagen al compilar, para darle su proporción exacta en la página
// (sin saltos al cargar) y elegir el diseño según cuántas imágenes hay y qué formato tienen.
// También acepta videos (MP4/WebM): toman la proporción de su poster si existe
// (mismo nombre terminado en -poster.jpg/.webp/.png) y, si no, 16:9.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

export type Img = { src: string; w: number; h: number; a: number; video?: boolean; poster?: string; webm?: string };
const cache = new Map<string, Img>();
const pub = (src: string) => path.join(process.cwd(), 'public', src.replace(/^\//, ''));
export const isVideo = (src: string) => /\.(mp4|webm|mov)$/i.test(src);

async function dims(file: string, w: number, h: number) {
  try {
    const m = await sharp(file).metadata();
    if (m.width && m.height) {
      // fotos de celular giradas: la orientación EXIF intercambia ancho y alto
      const rot = (m.orientation ?? 1) >= 5;
      return rot ? [m.height, m.width] : [m.width, m.height];
    }
  } catch {}
  return [w, h];
}

export async function sized(src: string): Promise<Img> {
  if (cache.has(src)) return cache.get(src)!;
  let r: Img;
  if (isVideo(src)) {
    const base = src.replace(/\.[^.]+$/, '');
    const poster = ['-poster.jpg', '-poster.webp', '-poster.png'].map((s) => base + s).find((p) => fs.existsSync(pub(p)));
    const webm = !/\.webm$/i.test(src) && fs.existsSync(pub(base + '.webm')) ? base + '.webm' : undefined;
    const [w, h] = poster ? await dims(pub(poster), 1600, 900) : [1600, 900];
    r = { src, w, h, a: w / h, video: true, poster, webm };
  } else {
    const [w, h] = await dims(pub(src), 1600, 1000);
    r = { src, w, h, a: w / h };
  }
  cache.set(src, r);
  return r;
}
export const sizedAll = (list: string[]) => Promise.all(list.map(sized));
