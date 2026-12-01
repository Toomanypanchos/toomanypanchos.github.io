// Núcleo compartido (sitio y lienzo): geometría real de cada letra.
// solve() garantiza que ninguna letra entre en el perímetro de otra, incluso al crecer.
// maskPath() entrega el contorno de una letra agrandado alrededor de su punto más grueso, para el zoom de salida.
function makeLetterCore(L, M) {
  M = M || 14; // separación mínima entre letras, en píxeles del dibujo (1320×910)
  const parse = (d) => {
    const out = [];
    d.replace(/([MLZ])([^MLZ]*)/g, (_, c, n) => {
      if (c === 'M') out.push([]);
      if (c !== 'Z') {
        const v = n.trim().split(/[\s,]+/).map(Number);
        for (let i = 0; i + 1 < v.length; i += 2) out[out.length - 1].push([v[i], v[i + 1]]);
      }
      return '';
    });
    return out;
  };
  const base = L.map((l) => parse(l.d).map((r) => r.map(([a, b]) => [a + l.x, b + l.y])));
  const xf = (i, t) => {
    const l = L[i];
    return base[i].map((r) => r.map(([a, b]) => [l.cx + (a - l.cx) * t.s + t.x, l.cy + (b - l.cy) * t.s + t.y]));
  };
  const box = (R) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    R.forEach((r) => r.forEach(([a, b]) => { if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }));
    return [x0, y0, x1, y1];
  };
  const inside = (p, R) => {
    let c = false;
    R.forEach((r) => {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j];
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
      }
    });
    return c;
  };
  const pd = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const segD = (a, b, c, d) => {
    const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
    if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
    return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b));
  };
  // Distancia mínima entre dos letras; 0 si se tocan o una está dentro de la otra
  const gap = (A, B) => {
    for (const r of A) for (const p of r) if (inside(p, B)) return 0;
    for (const r of B) for (const p of r) if (inside(p, A)) return 0;
    let m = 1e9;
    for (const ra of A) for (let i = 0; i < ra.length; i++) {
      const a = ra[i], b = ra[(i + 1) % ra.length];
      for (const rb of B) for (let j = 0; j < rb.length; j++) {
        const v = segD(a, b, rb[j], rb[(j + 1) % rb.length]);
        if (v < m) { m = v; if (m === 0) return 0; }
      }
    }
    return m;
  };
  // Separación de cada par en reposo: si en tu lettering ya están más juntas que M, se respeta esa distancia
  const ID = { x: 0, y: 0, s: 1 };
  const rest = L.map((_, i) => L.map((__, j) => (i < j ? Math.min(M, gap(xf(i, ID), xf(j, ID))) : 0)));

  function solve(T, active) {
    const P = T.map((t, i) => xf(i, t)), Bx = P.map(box);
    const upd = (i) => { P[i] = xf(i, T[i]); Bx[i] = box(P[i]); };
    for (let it = 0; it < 200; it++) {
      let moved = false;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        if (active.includes(i) && active.includes(j)) continue; // el grupo activo crece como una sola pieza
        const need = rest[i][j], a = Bx[i], b = Bx[j];
        if (a[2] + need < b[0] || b[2] + need < a[0] || a[3] + need < b[1] || b[3] + need < a[1]) continue;
        const g = gap(P[i], P[j]);
        if (g >= need - 0.5) continue;
        let dx = L[j].cx + T[j].x - (L[i].cx + T[i].x), dy = L[j].cy + T[j].y - (L[i].cy + T[i].y);
        const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const step = g === 0 ? 20 : need - g + 2;
        const ai = active.includes(i), aj = active.includes(j);
        const wi = ai && !aj ? 0 : aj && !ai ? 1 : 0.5;
        T[i].x -= dx * step * wi; T[i].y -= dy * step * wi;
        T[j].x += dx * step * (1 - wi); T[j].y += dy * step * (1 - wi);
        upd(i); upd(j); moved = true;
      }
      if (!moved) break;
    }
    return T;
  }

  // Contorno de la letra i en coordenadas de pantalla, ampliado Z veces alrededor de su punto más grueso.
  // t: estado actual de la letra; k: escala del dibujo; ox, oy: esquina del escenario en pantalla.
  function maskPath(i, t, k, ox, oy, Z) {
    const l = L[i], R = xf(i, t);
    const f = [ox + k * (l.cx + (l.x + l.px - l.cx) * t.s + t.x), oy + k * (l.cy + (l.y + l.py - l.cy) * t.s + t.y)];
    let s = '';
    R.forEach((r) => {
      r.forEach(([a, b], n) => {
        const X = f[0] + (ox + a * k - f[0]) * Z, Y = f[1] + (oy + b * k - f[1]) * Z;
        s += (n ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1);
      });
      s += 'Z';
    });
    return { d: s, fx: f[0], fy: f[1] };
  }
  // Ampliación necesaria para que la letra cubra toda la pantalla
  function zoomMax(i, t, k, fx, fy, w, h) {
    const far = Math.max(Math.hypot(fx, fy), Math.hypot(w - fx, fy), Math.hypot(fx, h - fy), Math.hypot(w - fx, h - fy));
    return (far / (L[i].pr * t.s * k)) * 1.08;
  }
  return { solve, maskPath, zoomMax };
}
export { makeLetterCore };
