// Movimiento compartido de todas las páginas: scroll suave (Lenis), titulares letra por letra
// (GSAP SplitText) y aparición con el scroll (GSAP ScrollTrigger). Todo se apaga con "reducir movimiento".
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!calm) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  document.documentElement.classList.add('js-motion');

  const lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  (window as any).__lenis = lenis;

  document.fonts.ready.then(() => {
    document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
      const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'w' });
      gsap.from(split.chars, {
        scale: 0,
        yPercent: 35,
        opacity: 0,
        transformOrigin: '50% 100%',
        duration: 0.9,
        stagger: 0.022,
        ease: 'elastic.out(1, 0.55)',
        delay: 0.15,
      });
    });
  });

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'expo.out', overwrite: true }),
  });
}
