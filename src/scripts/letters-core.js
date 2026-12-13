// Núcleo compartido (sitio y lienzo): geometría real de cada letra.
// solve() garantiza que ninguna letra entre en el perímetro de otra, incluso al crecer.
// maskPath() entrega el contorno de una letra agrandado alrededor de su punto más grueso, para el zoom de salida.
function makeLetterCore(L, M, groups) {
  M = M || 14;
  const gOf = [];
  groups.forEach((G, gi) => G.forEach((i) => (gOf[i] = gi))); // separación mínima entre letras, en píxeles del dibujo (1320×910)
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
  const rest = L.map((_, i) => L.map((__, j) => (i < j && gOf[i] !== gOf[j] ? Math.min(M, gap(xf(i, ID), xf(j, ID))) : 0)));

  // Cada grupo es un cuerpo rígido: si choca, se mueve entero. El grupo activo (ag) no se mueve.
  function solve(T, ag) {
    const P = T.map((t, i) => xf(i, t)), Bx = P.map(box);
    const moveG = (g, dx, dy) => groups[g].forEach((l) => { T[l].x += dx; T[l].y += dy; P[l] = xf(l, T[l]); Bx[l] = box(P[l]); });
    for (let it = 0; it < 200; it++) {
      let moved = false;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const gi = gOf[i], gj = gOf[j];
        if (gi === gj) continue;
        const need = rest[i][j], a = Bx[i], b = Bx[j];
        if (a[2] + need < b[0] || b[2] + need < a[0] || a[3] + need < b[1] || b[3] + need < a[1]) continue;
        const g = gap(P[i], P[j]);
        if (g >= need - 0.5) continue;
        let dx = L[j].cx + T[j].x - (L[i].cx + T[i].x), dy = L[j].cy + T[j].y - (L[i].cy + T[i].y);
        const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const step = g === 0 ? 20 : need - g + 2;
        const wi = gi === ag ? 0 : gj === ag ? 1 : 0.5;
        if (wi > 0) moveG(gi, -dx * step * wi, -dy * step * wi);
        if (wi < 1) moveG(gj, dx * step * (1 - wi), dy * step * (1 - wi));
        moved = true;
      }
      if (!moved) break;
    }
    return T;
  }

  // Contorno exterior (envolvente convexa) de cada grupo: incluye agujeros y huecos entre letras
  const hullOf = (pts) => {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  const hulls = groups.map((G) => hullOf(G.flatMap((i) => base[i].flatMap((r) => r.map((p) => [p[0], p[1], i])))));
  const hullArea = hulls.map((h) => Math.abs(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2);
  const at = (i, t, a, b) => [L[i].cx + (a - L[i].cx) * t.s + t.x, L[i].cy + (b - L[i].cy) * t.s + t.y];
  // ¿Qué grupo está bajo el punto (coordenadas del dibujo)? Primero el relleno de una letra, luego el contorno del grupo.
  function pick(px, py, T) {
    for (let i = 0; i < L.length; i++) {
      const t = T[i], q = [L[i].cx + (px - L[i].cx - t.x) / t.s, L[i].cy + (py - L[i].cy - t.y) / t.s];
      if (inside(q, base[i])) return gOf[i];
    }
    let best = -1, area = Infinity;
    hulls.forEach((h, g) => {
      const H = h.map(([a, b, i]) => at(i, T[i], a, b));
      if (hullArea[g] < area && inside([px, py], [H])) { best = g; area = hullArea[g]; }
    });
    return best;
  }

  // Contorno del grupo g en pantalla, ampliado Z veces alrededor del punto más grueso de su letra focal.
  // El punto focal es el punto interior más cercano al centro del grupo donde la letra tiene al menos la mitad
  // del grosor máximo: así el zoom avanza hacia el centro de la pantalla y no se desliza hacia un lado.
  // k: escala del dibujo; ox, oy: esquina del escenario en pantalla.
  const focal = groups.map((G) => {
    const maxPr = Math.max(...G.map((i) => L[i].pr));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    G.forEach((i) => { const [a0, b0, a1, b1] = box(base[i]); x0 = Math.min(x0, a0); y0 = Math.min(y0, b0); x1 = Math.max(x1, a1); y1 = Math.max(y1, b1); });
    const gx = (x0 + x1) / 2, gy = (y0 + y1) / 2;
    let best = null;
    G.forEach((i) => {
      const R = base[i], [a0, b0, a1, b1] = box(R), step = 5;
      for (let x = a0; x <= a1; x += step) for (let y = b0; y <= b1; y += step) {
        if (!inside([x, y], R)) continue;
        let d = 1e9;
        R.forEach((r) => { for (let n = 0; n < r.length; n++) d = Math.min(d, pd([x, y], r[n], r[(n + 1) % r.length])); });
        if (d < maxPr * 0.35) continue;
        const c = Math.hypot(x - gx, y - gy);
        if (!best || c < best.c) best = { i, x, y, pr: d, c };
      }
    });
    // Respaldo: el punto más grueso de la letra más gruesa
    if (!best) { const i = G.reduce((b2, j) => (L[j].pr > L[b2].pr ? j : b2), G[0]); best = { i, x: L[i].x + L[i].px, y: L[i].y + L[i].py, pr: L[i].pr }; }
    return best;
  });
  // mx, my: hacia dónde se desplaza el punto focal (para llevar el grupo al centro de la pantalla).
  function maskPath(g, T, k, ox, oy, Z, mx, my) {
    const F = focal[g], fi = F.i, p0 = at(fi, T[fi], F.x, F.y);
    const f = [ox + k * p0[0], oy + k * p0[1]];
    const sx = (mx ?? f[0]) - f[0], sy = (my ?? f[1]) - f[1];
    let s = '';
    groups[g].forEach((i) => xf(i, T[i]).forEach((r) => {
      r.forEach(([a, b], n) => {
        const X = f[0] + sx + (ox + a * k - f[0]) * Z, Y = f[1] + sy + (oy + b * k - f[1]) * Z;
        s += (n ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1);
      });
      s += 'Z';
    }));
    return { d: s, fx: f[0], fy: f[1] };
  }
  function zoomMax(g, T, k, fx, fy, w, h) {
    const F = focal[g], fi = F.i;
    const far = Math.max(Math.hypot(fx, fy), Math.hypot(w - fx, fy), Math.hypot(fx, h - fy), Math.hypot(w - fx, h - fy));
    return (far / (F.pr * T[fi].s * k)) * 1.08;
  }
  // Distancia mínima entre el grupo ag y los demás (para verificar holguras)
  function minGap(T, ag) {
    let m = Infinity;
    for (const i of groups[ag]) for (let j = 0; j < L.length; j++) if (gOf[j] !== ag) m = Math.min(m, gap(xf(i, T[i]), xf(j, T[j])));
    return m;
  }
  return { solve, pick, maskPath, zoomMax, minGap };
}
export { makeLetterCore };
