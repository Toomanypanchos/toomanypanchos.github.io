// Campo de burbujas de categorías con física simple: gravedad hacia un destino, choques entre burbujas
// y resortes entre las categorías que comparten proyectos. Las conexiones se dibujan como líneas rojas
// (más gruesas cuantos más proyectos en común) con el número de proyectos al medio.
import gsap from 'gsap';

type State = 'idle' | 'sel' | 'rel' | 'off';
type Node = {
  el: HTMLElement; inner: HTMLElement; key: string; count: number; i: number;
  r: number; x: number; y: number; vx: number; vy: number; tx: number; ty: number;
  s: number; sT: number; goal: number; born: boolean; hov: number; state: State; drag: boolean; pin: boolean; shape: string[];
};
type Edge = { a: Node; b: Node; w: number; p: number; pT: number; g: SVGGElement; under: SVGLineElement; line: SVGLineElement; badge: SVGGElement; num: SVGTextElement };

const NS = 'http://www.w3.org/2000/svg';
const G = { idleX: 9, idleY: 26, sel: 70, rel: 12, off: 34, link: 46, damp: 6.5 };

// Formas de burbuja imperfectas y distintas para cada categoría (siempre las mismas para la misma categoría):
// [reposo, al pasar el cursor, marcada]
function blobs(key: string) {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const one = (amp: number) => {
    const v = Array.from({ length: 8 }, () => Math.round(50 + (rnd() - 0.5) * 2 * amp));
    return `${v[0]}% ${100 - v[0]}% ${v[1]}% ${100 - v[1]}% / ${v[2]}% ${v[3]}% ${100 - v[3]}% ${100 - v[2]}%`;
  };
  return [one(16), one(21), one(13)];
}

export function bubbleField(root: HTMLElement, opts: { onToggle?: (key: string) => void } = {}) {
  const mode = root.dataset.mode || 'filter';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hover = matchMedia('(hover: hover)').matches;
  const projs: string[][] = JSON.parse(root.querySelector('.bub-data')?.textContent || '[]');
  const svg = root.querySelector<SVGSVGElement>('.bub-lines')!;
  const nodes: Node[] = Array.from(root.querySelectorAll<HTMLElement>('.bub')).map((el, i) => ({
    el, inner: el.querySelector<HTMLElement>('.bub-in')!, key: el.dataset.key!, count: Number(el.dataset.count || 0), i,
    r: 40, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 0, sT: 1, goal: 1, born: calm, hov: 1, state: 'idle', drag: false, pin: false, shape: blobs(el.dataset.key!),
  }));
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const edges = new Map<string, Edge>();
  // En las páginas de área no se reordenan: se deja aire entre burbujas para que las líneas se vean
  const pad = mode === 'link' ? 58 : 12;
  let W = 0, H = 0, sel = new Set<string>(), placed = false;

  // ---------- tamaño: según la cantidad de proyectos, y siempre con espacio para el nombre
  function measure() {
    W = root.clientWidth; H = root.clientHeight;
    const f = Math.max(0.62, Math.min(1.15, W / 1000)) * (root.classList.contains('bub-sm') ? 0.9 : 1);
    const maxC = Math.max(1, ...nodes.map((n) => n.count));
    nodes.forEach((n) => {
      let d = Math.round((80 + 74 * Math.sqrt(n.count / maxC)) * f);
      const t = n.el.querySelector<HTMLElement>('.bub-t')!, c = n.el.querySelector<HTMLElement>('.bub-n');
      // El tamaño de letra sale del tamaño inicial (si no, crecería junto con la burbuja)
      n.el.style.setProperty('--d', String(d));
      for (let k = 0; k < 40; k++) {
        n.el.style.width = n.el.style.height = d + 'px';
        // El nombre cabe si no se desborda a lo ancho y el bloque de texto no pasa del 62 % del diámetro
        if (t.scrollWidth <= t.clientWidth + 1 && t.offsetHeight + (c ? c.offsetHeight + 3 : 0) <= d * 0.62) break;
        d += 6;
      }
      n.r = d / 2;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!placed) {
      // Parten en fila y la física las junta en un racimo
      nodes.forEach((n, i) => { n.x = W * (i + 0.5) / nodes.length; n.y = H / 2 + (i % 2 ? 1 : -1) * H * 0.12; });
      placed = true;
    }
  }

  // ---------- qué está conectado con qué
  function pairs(keys: Set<string>) {
    const out = new Map<string, number>();
    projs.forEach((p) => {
      const hit = p.filter((k) => keys.has(k));
      hit.forEach((a) => p.forEach((b) => {
        if (a === b || (keys.has(b) && b < a)) return;
        const id = a + '|' + b;
        out.set(id, (out.get(id) || 0) + 1);
      }));
    });
    return out;
  }

  function plan() {
    const active = sel;
    const P = pairs(active);
    const rel = new Set<string>();
    P.forEach((_, id) => id.split('|').forEach((k) => rel.add(k)));
    const cx = W / 2, cy = H / 2;
    const S = nodes.filter((n) => sel.has(n.key));
    const ang = (n: Node) => (S[0] ? Math.atan2(n.y - S[0].y, n.x - S[0].x) : 0);
    const relOrder = S.length ? nodes.filter((n) => !sel.has(n.key) && rel.has(n.key)).sort((a, b) => ang(a) - ang(b)) : [];
    const relBase = relOrder.length ? ang(relOrder[0]) : 0;
    nodes.forEach((n) => {
      n.state = !active.size ? 'idle' : active.has(n.key) ? 'sel' : rel.has(n.key) ? 'rel' : 'off';
      if (n.el.dataset.state !== n.state) {
        n.el.dataset.state = n.state;
        const r = n.state === 'sel' ? n.shape[2] : n.shape[0];
        calm ? (n.inner.style.borderRadius = r) : gsap.to(n.inner, { borderRadius: r, duration: 0.9, ease: 'elastic.out(1, 0.5)' });
      }
      if (n.el.tagName === 'BUTTON') n.el.setAttribute('aria-pressed', String(sel.has(n.key)));
      n.goal = n.state === 'off' ? 0.74 : n.state === 'sel' && sel.size ? 1.1 : 1;
      n.sT = n.born ? n.goal : 0;
      if (!sel.size) { n.tx = cx; n.ty = cy; return; }
      if (n.state === 'sel') {
        const j = S.indexOf(n), gap = Math.min(W / (S.length + 0.6), 360);
        n.tx = cx + (j - (S.length - 1) / 2) * gap; n.ty = cy;
      } else if (n.state === 'off') {
        let a = Math.atan2(n.y - cy, n.x - cx);
        if (!isFinite(a) || (Math.abs(n.x - cx) < 1 && Math.abs(n.y - cy) < 1)) a = n.i * 2.4;
        n.tx = cx + Math.cos(a) * (W / 2 - n.r * 0.74 - 6);
        n.ty = cy + Math.sin(a) * (H / 2 - n.r * 0.74 - 6);
      } else {
        // Relacionadas: en anillo alrededor de la marcada, cada una en la dirección en que ya estaba
        const m = S[0]!, sx = cx, sy = cy;
        // Repartidas a la misma distancia angular, sin cambiar el orden en que ya estaban
        const R = relOrder.length, k = relOrder.indexOf(n);
        const a = relBase + (k * Math.PI * 2) / Math.max(1, R);
        const w = P.get(m.key + '|' + n.key) || 1;
        const D = m.r * 1.1 + n.r + Math.min(W, H) * 0.1 + 40 / w;
        n.tx = sx + Math.cos(a) * D * (W >= H ? 1.25 : 0.9); n.ty = sy + Math.sin(a) * D * (W >= H ? 0.8 : 1.1);
      }
    });
    // Líneas: nuevas aparecen dibujándose, las que sobran se recogen
    edges.forEach((e, id) => { if (!P.has(id)) e.pT = 0; });
    P.forEach((w, id) => {
      const [ka, kb] = id.split('|');
      const a = byKey.get(ka), b = byKey.get(kb);
      if (!a || !b) return;
      let e = edges.get(id);
      if (!e) {
        const g = document.createElementNS(NS, 'g');
        const under = document.createElementNS(NS, 'line'), line = document.createElementNS(NS, 'line');
        under.setAttribute('class', 'bl-under'); line.setAttribute('class', 'bl-line');
        const badge = document.createElementNS(NS, 'g'), c = document.createElementNS(NS, 'circle'), num = document.createElementNS(NS, 'text');
        badge.setAttribute('class', 'bl-badge'); c.setAttribute('r', '11'); num.setAttribute('text-anchor', 'middle'); num.setAttribute('dy', '0.36em');
        badge.append(c, num); g.append(under, line, badge); svg.append(g);
        e = { a, b, w, p: calm ? 1 : 0, pT: 1, g, under, line, badge, num };
        edges.set(id, e);
      }
      e.w = w; e.pT = 1;
      e.num.textContent = String(w);
      const sw = Math.min(12, 2.5 + (w - 1) * 2.6);
      e.line.setAttribute('stroke-width', String(sw));
      e.under.setAttribute('stroke-width', String(sw + 5));
    });
    kick();
  }

  // ---------- simulación
  let running = false, last = 0, still = 0;
  function kick() { still = 0; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function step(dt: number) {
    const cx = W / 2, cy = H / 2;
    nodes.forEach((n) => {
      if (n.drag || n.pin) return;
      // En reposo el racimo se estira hacia el lado largo del recuadro
      const wide = W >= H, gx = wide ? G.idleX : G.idleY, gy = wide ? G.idleY : G.idleX;
      const kx = n.state === 'idle' ? gx : n.state === 'sel' ? G.sel : n.state === 'off' ? G.off : G.rel;
      const ky = n.state === 'idle' ? gy : kx;
      n.vx += (n.tx - n.x) * kx * dt; n.vy += (n.ty - n.y) * ky * dt;
      if (!sel.size && n.state !== 'idle') { n.vx += (cx - n.x) * gx * dt; n.vy += (cy - n.y) * gy * dt; }
    });
    // Resortes entre categorías conectadas (solo cuando hay selección: reordenan el racimo)
    if (sel.size) edges.forEach((e) => {
      if (e.pT === 0) return;
      const { a, b } = e, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const rest = a.r * a.s + b.r * b.s + Math.min(W, H) * 0.08 + 40 + 64 / e.w;
      const f = (d - rest) * G.link * dt * Math.min(2, 0.6 + e.w * 0.4);
      const ux = dx / d, uy = dy / d;
      // La marcada queda anclada al centro: el resorte solo mueve a la otra
      const fa = a.drag || a.pin || sel.has(a.key), fb = b.drag || b.pin || sel.has(b.key);
      if (!fa) { a.vx += ux * f * (fb ? 1 : 0.5); a.vy += uy * f * (fb ? 1 : 0.5); }
      if (!fb) { b.vx -= ux * f * (fa ? 1 : 0.5); b.vy -= uy * f * (fa ? 1 : 0.5); }
    });
    const damp = Math.exp(-G.damp * dt);
    nodes.forEach((n) => {
      n.s += (n.sT * n.hov - n.s) * Math.min(1, dt * 11);
      if (n.drag || n.pin) { n.vx = n.vy = 0; return; }
      n.vx *= damp; n.vy *= damp;
      n.x += n.vx * dt; n.y += n.vy * dt;
    });
    // Choques: ninguna burbuja se monta sobre otra
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
        const min = a.r * a.s + b.r * b.s + (mode !== 'link' && (a.state === 'off' || b.state === 'off') ? 6 : pad);
        if (d >= min) continue;
        const o = (min - d) / 2, ux = dx / d, uy = dy / d;
        // La burbuja arrastrada o bajo el cursor no se mueve: empuja a las demás
        const fa = a.drag || a.pin || (sel.has(a.key) && !b.drag), fb = b.drag || b.pin || (sel.has(b.key) && !a.drag);
        const wa = fa ? 0 : fb ? 2 : 1, wb = fb ? 0 : fa ? 2 : 1;
        a.x -= ux * o * wa; a.y -= uy * o * wa; b.x += ux * o * wb; b.y += uy * o * wb;
      }
      nodes.forEach((n) => {
        const r = n.r * n.s + 4;
        if (n.x < r) { n.x = r; n.vx = Math.abs(n.vx) * 0.3; }
        if (n.x > W - r) { n.x = W - r; n.vx = -Math.abs(n.vx) * 0.3; }
        if (n.y < r) { n.y = r; n.vy = Math.abs(n.vy) * 0.3; }
        if (n.y > H - r) { n.y = H - r; n.vy = -Math.abs(n.vy) * 0.3; }
      });
    }
    edges.forEach((e, id) => {
      e.p += (e.pT - e.p) * Math.min(1, dt * (e.pT ? 5 : 9));
      if (e.pT === 0 && e.p < 0.02) { e.g.remove(); edges.delete(id); }
    });
  }
  function draw() {
    nodes.forEach((n) => { n.el.style.transform = `translate(${(n.x - n.r).toFixed(1)}px,${(n.y - n.r).toFixed(1)}px) scale(${n.s.toFixed(3)})`; });
    edges.forEach((e) => {
      // Sale del borde de la burbuja marcada y crece hacia la otra
      const { a, b } = e, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const from = sel.has(a.key) ? a : b, to = from === a ? b : a, sgn = from === a ? 1 : -1;
      const x1 = from.x + ux * sgn * from.r * from.s, y1 = from.y + uy * sgn * from.r * from.s;
      const x2e = to.x - ux * sgn * to.r * to.s, y2e = to.y - uy * sgn * to.r * to.s;
      const x2 = x1 + (x2e - x1) * e.p, y2 = y1 + (y2e - y1) * e.p;
      [e.under, e.line].forEach((l) => { l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1)); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1)); });
      const show = e.p > 0.55 && Math.hypot(x2e - x1, y2e - y1) > 30;
      e.badge.setAttribute('transform', `translate(${((x1 + x2e) / 2).toFixed(1)},${((y1 + y2e) / 2).toFixed(1)}) scale(${show ? Math.min(1, (e.p - 0.55) / 0.3) : 0})`);
    });
  }
  function frame(t: number) {
    const dt = Math.min(1 / 30, (t - last) / 1000 || 1 / 60); last = t;
    step(dt); draw();
    const e = nodes.reduce((m, n) => m + Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(n.sT * n.hov - n.s) * 400, 0)
      + [...edges.values()].reduce((m, x) => m + Math.abs(x.pT - x.p) * 400, 0);
    still = e < 4 ? still + 1 : 0;
    if (still < 20 || nodes.some((n) => n.drag)) requestAnimationFrame(frame); else running = false;
  }

  // ---------- interacción: arrastrar, pasar el cursor, presionar
  let suppress = false;
  nodes.forEach((n) => {
    let sx = 0, sy = 0, down = false, ox = 0, oy = 0;
    n.el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      down = true; sx = e.clientX; sy = e.clientY; suppress = false;
      const r = root.getBoundingClientRect(); ox = e.clientX - r.left - n.x; oy = e.clientY - r.top - n.y;
      if (!calm) gsap.fromTo(n.inner, { scale: 0.9 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.38)', overwrite: 'auto' });
    });
    n.el.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (!n.drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 7 && e.pointerType === 'mouse') {
        n.drag = true; suppress = true; n.el.setPointerCapture(e.pointerId); n.el.classList.add('dragging');
      }
      if (n.drag) {
        const r = root.getBoundingClientRect();
        n.x = Math.max(n.r, Math.min(W - n.r, e.clientX - r.left - ox)); n.y = Math.max(n.r, Math.min(H - n.r, e.clientY - r.top - oy));
        kick();
      }
    });
    const up = () => { down = false; if (n.drag) { n.drag = false; n.el.classList.remove('dragging'); kick(); } };
    n.el.addEventListener('pointerup', up);
    n.el.addEventListener('pointercancel', up);
    n.el.addEventListener('click', (e) => {
      if (suppress) { e.preventDefault(); suppress = false; return; }
      if (mode === 'filter') { n.pin = false; opts.onToggle?.(n.key); }
    });
    if (hover && !calm) {
      n.el.addEventListener('mouseenter', () => {
        n.hov = 1.07; n.pin = true; kick();
        gsap.to(n.inner, { borderRadius: n.state === 'sel' ? n.shape[2] : n.shape[1], duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
      });
      n.el.addEventListener('mouseleave', () => {
        n.hov = 1; n.pin = false; kick();
        gsap.to(n.inner, { borderRadius: n.state === 'sel' ? n.shape[2] : n.shape[0], duration: 0.9, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
      });
    }
  });

  // ---------- arranque
  nodes.forEach((n) => (n.inner.style.borderRadius = n.shape[0]));
  measure();
  plan();
  if (calm) { nodes.forEach((n) => (n.s = n.sT)); for (let i = 0; i < 400; i++) step(1 / 60); draw(); }
  else {
    nodes.forEach((n) => { n.s = 0; });
    draw();
    nodes.forEach((n, i) => setTimeout(() => { n.born = true; n.sT = n.goal; kick(); }, 120 + i * 55));
  }
  let rw = W, rh = H;
  new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - rw) < 2 && Math.abs(root.clientHeight - rh) < 2) return;
    rw = root.clientWidth; rh = root.clientHeight;
    measure(); plan(); if (calm) { for (let i = 0; i < 400; i++) step(1 / 60); draw(); }
  }).observe(root);

  return {
    set(keys: Iterable<string>) { sel = new Set(keys); plan(); if (calm) { for (let i = 0; i < 400; i++) step(1 / 60); draw(); } },
  };
}
