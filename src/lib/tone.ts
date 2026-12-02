// Analiza una imagen al compilar el sitio y devuelve un fondo oscuro teñido con su tono dominante.
// Se usa en la portada mientras un grupo está activo y en la página de esa categoría.
import sharp from 'sharp';
import path from 'node:path';

const cache = new Map<string, Tone>();
export type Tone = { bg: string; dark: boolean };
const INK: Tone = { bg: '#1b1820', dark: true };

function hsl(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export async function toneOf(src: string): Promise<Tone> {
  if (!src) return INK;
  const key = src;
  if (cache.has(key)) return cache.get(key)!;
  let tone = INK;
  try {
    const file = path.join(process.cwd(), 'public', src.replace(/^\//, ''));
    const { data } = await sharp(file).removeAlpha().resize(64, 40, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
    let sx = 0, sy = 0, wt = 0;
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
      if (c > 0) {
        let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
        h = (h * Math.PI) / 3;
        sx += Math.cos(h) * c; sy += Math.sin(h) * c; wt += c;
      }
    }
    const hue = ((Math.atan2(sy, sx) / (2 * Math.PI)) + 1) % 1;
    tone = wt > 0 ? { bg: hsl(hue, 0.22, 0.12), dark: true } : INK;
  } catch {
    tone = INK;
  }
  cache.set(key, tone);
  return tone;
}
