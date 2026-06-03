/**
 * GSAP Init — registers plugins, sets defaults, exposes shared helpers.
 *
 * Patterns used (see gsap-core, gsap-timeline, gsap-scrolltrigger skills):
 *   - gsap.defaults()  for project-wide tween config
 *   - gsap.matchMedia() for responsive & prefers-reduced-motion
 *   - gsap.timeline()   for sequenced animations
 *   - transform aliases (x, y, autoAlpha) for performance
 */
const GsapAnim = (() => {
  /* ---- register plugins ---- */
  if (typeof gsap !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---- project defaults ---- */
  gsap.defaults({
    duration: 0.45,
    ease: 'power2.out',
  });

  /* ====== Shared animation helpers ====== */

  /** Animate a card into view with a fade + slide-up. Accepts a selector or element. */
  function fadeIn(el, delay = 0) {
    return gsap.fromTo(
      el,
      { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 0.4, delay, clearProps: 'transform' }
    );
  }

  /** Staggered entrance for a list of items. */
  function staggerIn(els, stagger = 0.06) {
    return gsap.fromTo(
      els,
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, stagger, clearProps: 'transform' }
    );
  }

  /** Animate page/module transition. */
  function pageEnter(container) {
    const tl = gsap.timeline();
    tl.fromTo(container, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, clearProps: 'transform' });
    tl.fromTo(
      container.querySelectorAll('.card'),
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.3 },
      '-=0.1'
    );
    return tl;
  }

  /** Fish swimming animation (gentle loop). */
  function fishSwim(fishEl) {
    const xRange = 30 + Math.random() * 40;
    const dur = 3 + Math.random() * 2;
    const delay = Math.random() * 2;
    gsap.to(fishEl, {
      x: `+=${xRange}`,
      duration: dur * 0.4,
      delay,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      onReverseComplete() {
        gsap.set(fishEl, { scaleX: -1 });
      },
      onRepeat() {
        gsap.set(fishEl, { scaleX: fishEl._dir === 1 ? -1 : 1 });
        fishEl._dir = fishEl._dir === 1 ? -1 : 1;
      },
    });
  }

  /* ---- accessibility / responsive ---- */
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: reduce)', () => {
    gsap.defaults({ duration: 0 });
    return () => gsap.defaults({ duration: 0.45, ease: 'power2.out' });
  });

  /* ---- public API ---- */
  return { fadeIn, staggerIn, pageEnter, fishSwim, mm };
})();
