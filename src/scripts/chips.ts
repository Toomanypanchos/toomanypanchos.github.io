// Botones con forma de lettering (categorías): el que está bajo el cursor crece con un rebote elástico,
// se endereza y empuja a sus vecinos, que reaccionan en cascada; el activo sigue levemente al cursor.
import gsap from 'gsap';

export const SHAPES = [
  'polygon(0 7%, 98% 0, 100% 91%, 3% 100%)',
  'polygon(3% 0, 100% 9%, 96% 100%, 0 92%)',
  'polygon(0 0, 95% 6%, 100% 100%, 5% 93%)',
  'polygon(2% 11%, 100% 0, 97% 95%, 0 100%)',
  'polygon(0 4%, 100% 0, 98% 100%, 4% 90%)',
];
export const TILT = [-1.6, 1.1, -0.7, 1.7, -1.2, 0.8, -1.9];

export function jellyChips(nav: HTMLElement) {
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const chips = Array.from(nav.querySelectorAll<HTMLElement>('.chip'));
  const tilt = chips.map((c) => Number(c.dataset.r || 0));
  chips.forEach((c, i) => gsap.set(c, { rotation: tilt[i] }));
  nav.classList.add('js-chips');
  let active = -1;
  chips.forEach((c, i) => {
    c.addEventListener('mouseenter', () => {
      active = i;
      gsap.to(c, { scale: 1.14, rotation: 0, duration: 0.8, ease: 'elastic.out(1, 0.42)', overwrite: 'auto' });
      const rc = c.getBoundingClientRect();
      chips.forEach((o, j) => {
        if (j === i) return;
        const ro = o.getBoundingClientRect();
        const dx = ro.left + ro.width / 2 - (rc.left + rc.width / 2), dy = ro.top + ro.height / 2 - (rc.top + rc.height / 2);
        const d = Math.hypot(dx, dy) || 1, f = Math.exp(-d / 260);
        gsap.to(o, { x: (dx / d) * 16 * f, y: (dy / d) * 10 * f, scale: 1 - 0.05 * f, rotation: tilt[j], duration: 0.9, delay: d / 2400, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
      });
    });
    c.addEventListener('mousemove', (e) => {
      if (active !== i) return;
      const r = c.getBoundingClientRect();
      gsap.to(c, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.5, ease: 'power3.out', overwrite: false });
    });
  });
  nav.addEventListener('mouseleave', () => {
    active = -1;
    chips.forEach((o, j) => gsap.to(o, { x: 0, y: 0, scale: 1, rotation: tilt[j], duration: 1, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }));
  });
}

// El loop de previsualización de una tarjeta se reproduce solo al pasar el cursor (y se carga en ese momento)
export function cardPreviews(root: ParentNode = document) {
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll<HTMLElement>('.pcard').forEach((card) => {
    const v = card.querySelector('video');
    if (!v) return;
    card.addEventListener('mouseenter', () => { v.play().catch(() => {}); card.classList.add('playing'); });
    card.addEventListener('mouseleave', () => { v.pause(); card.classList.remove('playing'); });
  });
}
