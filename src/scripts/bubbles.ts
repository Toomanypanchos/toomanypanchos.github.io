// Campo de burbujas de categorías con física simple: gravedad hacia un destino, choques entre burbujas
// y resortes entre las categorías que comparten proyectos. Las conexiones se dibujan como líneas rojas
// (más gruesas cuantos más proyectos en común) con el número de proyectos al medio.
import gsap from 'gsap';

type State = 'idle' | 'sel' | 'rel' | 'off';
type Node = {
  el: HTMLElement; inner: HTMLElement; key: string; count: number; i: number;
  r: number; x: number; y: number; vx: number; vy: number; tx: number; ty: number;
  s: number; sT: number; goal: number; born: boolean; hov: number; state: State; drag: boolean; pin: boolean; shape: string[]; poly: SVGPolygonElement[];
};
type Edge = { a: Node; b: Node; w: number; p: number; pT: number; g: SVGGElement; under: SVGLineElement; line: SVGLineElement; badge: SVGGElement; num: SVGTextElement };

const NS = 'http://www.w3.org/2000/svg';
const G = { idleX: 9, idleY: 26, sel: 70, ring: 30, damp: 6.5 };

// Figura geométrica de cada categoría (siempre la misma): un polígono de 4 a 8 lados, de bordes rectos,
// con los vértices levemente desplazados para que no sea perfecto. Devuelve [reposo, cursor, marcada].
function polys(key: string) {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const sides = 4 + Math.floor(rnd() * 5);
  // Los cuadriláteros quedan casi derechos (en rombo el nombre no cabe)
  const rot = sides === 4 ? Math.PI / 4 + (rnd() - 0.5) * 0.35 : rnd() * Math.PI * 2;
  const jit = Array.from({ length: sides }, () => [rnd(), rnd()]);
  const make = (turn: number, amp: number) => {
    const pts: string[] = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + turn + (i / sides) * Math.PI * 2 + (jit[i][0] - 0.5) * (Math.PI / sides) * 0.5;
      const r = 48 * (1 - jit[i][1] * amp);
      pts.push((50 + Math.cos(a) * r).toFixed(1) + ',' + (50 + Math.sin(a) * r).toFixed(1));
    }
    return pts.join(' ');
  };
  const k = sides === 4 ? 0.4 : 1; // en los cuadriláteros los vértices se mueven menos, para no achicar el espacio del nombre
  return { sides, shapes: [make(0, 0.1 * k), make(0.12, 0.16 * k), make(-0.18 * k, 0.06 * k)] };
}

export function bubbleField(root: HTMLElement, opts: { onToggle?: (key: string) => void } = {}) {
  const mode = root.dataset.mode || 'filter';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hover = matchMedia('(hover: hover)').matches;
  const projs: string[][] = JSON.parse(root.querySelector('.bub-data')?.textContent || '[]');
  const svg = root.querySelector<SVGSVGElement>('.bub-lines')!;
  const nodes: Node[] = Array.from(root.querySelectorAll<HTMLElement>('.bub')).map((el, i) => ({
    el, inner: el.querySelector<HTMLElement>('.bub-in')!, key: el.dataset.key!, count: Number(el.dataset.count || 0), i,
    r: 40, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 0, sT: 1, goal: 1, born: calm, hov: 1, state: 'idle', drag: false, pin: false, shape: [], poly: [],
  }));
  nodes.forEach((n) => { const p = polys(n.key); n.shape = p.shapes; n.el.dataset.sides = String(p.sides); });
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  // Dibujo de cada figura: sombra dura desplazada + relleno con borde
  nodes.forEach((n) => {
    const svgS = document.createElementNS(NS, 'svg');
    svgS.setAttribute('class', 'bub-shape'); svgS.setAttribute('viewBox', '0 0 100 100'); svgS.setAttribute('preserveAspectRatio', 'none'); svgS.setAttribute('aria-hidden', 'true');
    const sh = document.createElementNS(NS, 'polygon'), fi = document.createElementNS(NS, 'polygon');
    sh.setAttribute('class', 'bs-shadow'); fi.setAttribute('class', 'bs-fill');
    sh.setAttribute('transform', 'translate(3.5 4.5)');
    sh.setAttribute('points', n.shape[0]); fi.setAttribute('points', n.shape[0]);
    svgS.append(sh, fi); n.inner.prepend(svgS);
    n.poly = [sh, fi];
  });
  const morph = (n: Node, k: number, dur = 0.8) => {
    if (calm) { n.poly.forEach((p) => p.setAttribute('points', n.shape[k])); return; }
    gsap.to(n.poly, { attr: { points: n.shape[k] }, duration: dur, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
  };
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
        // El nombre cabe si no se desborda a lo ancho y el bloque de texto no pasa del 56 % del diámetro (la figura va inscrita en el círculo)
        if (t.scrollWidth <= t.clientWidth + 1 && t.offsetHeight + (c ? c.offsetHeight + 3 : 0) <= d * 0.56) break;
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
    // Con una marcada: va al centro y todas las demás (conectadas o no) se reparten en un anillo amplio,
    // en el mismo orden en que estaban. Así siguen a mano y las líneas recorren más espacio.
    const ang = (n: Node) => Math.atan2(n.y - cy, n.x - cx);
    const ring = S.length ? nodes.filter((n) => !sel.has(n.key)).sort((a, b) => ang(a) - ang(b)) : [];
    const maxR = Math.max(...nodes.map((n) => n.r));
    const rx = Math.max(maxR * 1.6, W / 2 - maxR - 10), ry = Math.max(maxR * 1.4, H / 2 - maxR * 0.85 - 10);
    const base = ring.length ? ang(ring[0]) : 0;
    nodes.forEach((n) => {
      n.state = !active.size ? 'idle' : active.has(n.key) ? 'sel' : rel.has(n.key) ? 'rel' : 'off';
      if (n.el.dataset.state !== n.state) {
        n.el.dataset.state = n.state;
        morph(n, n.state === 'sel' ? 2 : 0, 0.9);
      }
      if (n.el.tagName === 'BUTTON') n.el.setAttribute('aria-pressed', String(sel.has(n.key)));
      n.goal = n.state === 'off' ? 0.9 : n.state === 'sel' ? 1.12 : 1;
      n.sT = n.born ? n.goal : 0;
      if (!sel.size) { n.tx = cx; n.ty = cy; return; }
      if (n.state === 'sel') { n.tx = cx; n.ty = cy; return; }
      const a = base + (ring.indexOf(n) * Math.PI * 2) / Math.max(1, ring.length);
      n.tx = cx + Math.cos(a) * rx; n.ty = cy + Math.sin(a) * ry;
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
      const kx = n.state === 'idle' ? gx : n.state === 'sel' ? G.sel : G.ring;
      const ky = n.state === 'idle' ? gy : kx;
      n.vx += (n.tx - n.x) * kx * dt; n.vy += (n.ty - n.y) * ky * dt;
      if (!sel.size && n.state !== 'idle') { n.vx += (cx - n.x) * gx * dt; n.vy += (cy - n.y) * gy * dt; }
    });
    const damp = Math.exp(-G.damp * dt);
    nodes.forEach((n) => {
      n.s += (n.sT * n.hov - n.s) * Math.min(1, dt * 11);
      if (n.drag || n.pin) { n.vx = n.vy = 0; return; }
      n.vx *= damp; n.vy *= damp;
      n.x += n.vx * dt; n.y += n.vy * dt;
    });
    // Choques: ninguna burbuja se monta sobre otra
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
        const min = a.r * a.s + b.r * b.s + pad;
        if (d >= min) continue;
        const o = (min - d) / 2, ux = dx / d, uy = dy / d;
        // La burbuja arrastrada o bajo el cursor no se mueve: empuja a las demás
        const fa = a.drag || a.pin || (sel.has(a.key) && !b.drag), fb = b.drag || b.pin || (sel.has(b.key) && !a.drag);
        const wa = fa ? 0 : fb ? 2 : 1, wb = fb ? 0 : fa ? 2 : 1;
        a.x -= ux * o * wa; a.y -= uy * o * wa; b.x += ux * o * wb; b.y += uy * o * wb;
      }
      // Las líneas también ocupan espacio: una figura que queda en el camino de una línea se corre hacia el lado
      edges.forEach((e) => {
        if (e.pT === 0 || e.p < 0.15) return;
        const { a, b } = e, ex = b.x - a.x, ey = b.y - a.y, L2 = ex * ex + ey * ey || 1;
        nodes.forEach((n) => {
          if (n === a || n === b || n.drag || n.pin) return;
          const t = Math.max(0, Math.min(1, ((n.x - a.x) * ex + (n.y - a.y) * ey) / L2));
          const qx = a.x + ex * t, qy = a.y + ey * t, dx = n.x - qx, dy = n.y - qy, d = Math.hypot(dx, dy);
          const min = n.r * n.s * 0.92 + 10;
          if (d >= min) return;
          // Si cae justo sobre la línea, se va hacia el lado de la normal
          const ux = d > 0.01 ? dx / d : -ey / Math.sqrt(L2), uy = d > 0.01 ? dy / d : ex / Math.sqrt(L2);
          const o = (min - d) * 0.9;
          // El destino también se corre, para que la gravedad no la devuelva a la línea
          n.x += ux * o; n.y += uy * o; n.tx += ux * o * 0.5; n.ty += uy * o * 0.5;
          // Y la línea cede hacia el otro lado: se mueve la figura de la punta (la marcada queda fija)
          const tip = sel.has(a.key) ? b : a;
          if (!tip.drag && !tip.pin && !sel.has(tip.key)) { const k2 = o * 0.5 * t; tip.x -= ux * k2; tip.y -= uy * k2; tip.tx -= ux * k2 * 0.5; tip.ty -= uy * k2 * 0.5; }
        });
      });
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
      const x1 = from.x + ux * sgn * from.r * from.s * 0.8, y1 = from.y + uy * sgn * from.r * from.s * 0.8;
      const x2e = to.x - ux * sgn * to.r * to.s * 0.8, y2e = to.y - uy * sgn * to.r * to.s * 0.8;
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
        morph(n, n.state === 'sel' ? 2 : 1);
      });
      n.el.addEventListener('mouseleave', () => {
        n.hov = 1; n.pin = false; kick();
        morph(n, n.state === 'sel' ? 2 : 0, 0.9);
      });
    }
  });

  // ---------- arranque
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
