// Analiza una imagen al compilar el sitio para decidir el fondo de la portada.
// Si la foto tiene más zonas casi blancas que casi negras, sus bordes se pierden en el crema:
// se usa un fondo oscuro teñido con el tono dominante de la foto. Si no, se mantiene el crema.
import sharp from 'sharp';
import path from 'node:path';

const cache = new Map<string, Tone>();
export type Tone = { bg: string; dark: boolean };
const CREAM: Tone = { bg: '#f4ece0', dark: false };

function hsl(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export async function toneOf(src: string, mode: 'auto' | 'claro' | 'oscuro' = 'auto'): Promise<Tone> {
  if (!src) return CREAM;
  const key = src + mode;
  if (cache.has(key)) return cache.get(key)!;
  let tone = CREAM;
  try {
    const file = path.join(process.cwd(), 'public', src.replace(/^\//, ''));
    const { data } = await sharp(file).removeAlpha().resize(64, 40, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
    let light = 0, darkN = 0, sx = 0, sy = 0, wt = 0;
    const n = data.length / 3;
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (L > 0.8) light++;
      if (L < 0.18) darkN++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
      if (c > 0) {
        let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
        h = (h * Math.PI) / 3;
        sx += Math.cos(h) * c; sy += Math.sin(h) * c; wt += c;
      }
    }
    const hue = ((Math.atan2(sy, sx) / (2 * Math.PI)) + 1) % 1;
    const goDark = mode === 'oscuro' || (mode === 'auto' && light / n > darkN / n);
    tone = goDark ? { bg: hsl(hue, 0.22, 0.13), dark: true } : CREAM;
  } catch {
    tone = mode === 'oscuro' ? { bg: '#1b1820', dark: true } : CREAM;
  }
  cache.set(key, tone);
  return tone;
}
