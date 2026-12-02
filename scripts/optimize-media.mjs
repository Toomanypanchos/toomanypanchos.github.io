// Optimiza las imágenes pesadas después de compilar el sitio.
// Las imágenes de public/media que pesan más de 400 KB o miden más de 2000 px se convierten a WebP
// (máximo 2000 px de ancho) y todas las páginas generadas pasan a usar esa versión.
// Los originales del repositorio no se tocan: solo cambia lo que se publica.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const DIST = 'dist';
const MEDIA = path.join(DIST, 'media');
const MAX_W = 2000, MAX_BYTES = 400 * 1024;

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const renames = new Map();
let saved = 0;
for (const file of await walk(MEDIA).catch(() => [])) {
  if (!/\.(png|jpe?g)$/i.test(file)) continue;
  const { size } = await fs.stat(file);
  const meta = await sharp(file).metadata();
  if (size <= MAX_BYTES && (meta.width ?? 0) <= MAX_W) continue;
  const out = file.replace(/\.(png|jpe?g)$/i, '.webp');
  await sharp(file).rotate().resize({ width: MAX_W, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  const after = (await fs.stat(out)).size;
  saved += size - after;
  renames.set('/' + path.relative(DIST, file).split(path.sep).join('/'), '/' + path.relative(DIST, out).split(path.sep).join('/'));
  console.log(`optimizada ${path.basename(file)}: ${(size / 1e6).toFixed(1)} MB → ${(after / 1e3).toFixed(0)} KB`);
}

if (renames.size) {
  for (const f of await walk(DIST)) {
    if (!/\.(html|css|js|json|xml)$/i.test(f)) continue;
    let s = await fs.readFile(f, 'utf8'), changed = false;
    for (const [a, b] of renames) if (s.includes(a)) { s = s.split(a).join(b); changed = true; }
    if (changed) await fs.writeFile(f, s);
  }
}
console.log(`imágenes optimizadas: ${renames.size}, ahorro ${(saved / 1e6).toFixed(1)} MB`);
