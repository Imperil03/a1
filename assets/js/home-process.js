/* В компактной версии и в статике блокнот остаётся полноценным оглавлением. */
(() => {
  const section = document.querySelector('#process');
  if (!section || !('IntersectionObserver' in window)) return;
  const book = section.querySelector('.process-book');
  const eyes = book.querySelector('.studio-eyes');
  const links = [...book.querySelectorAll('a')];
  const steps = links.map(link => document.getElementById(link.hash.slice(1)));
  const illustrated = matchMedia('(min-width: 960px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  let visible = false;
  let frame = 0;
  let active = -1;

  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  function look(event) {
    if (!pointer.matches || event.pointerType === 'touch') return;
    const rect = book.getBoundingClientRect();
    const dx = event.clientX - rect.left - eyes.offsetLeft - eyes.offsetWidth / 2;
    const dy = event.clientY - rect.top - eyes.offsetTop - eyes.offsetHeight / 2;
    const distance = Math.max(rect.width * .4, Math.hypot(dx, dy));
    const limit = eyes.offsetHeight * .42;
    eyes.style.translate = `${dx * limit / distance}px ${dy * limit / distance}px`;
  }
  function rest() { eyes.style.removeProperty('translate'); }
  section.addEventListener('pointermove', look, { passive: true });
  section.addEventListener('pointerleave', rest);
  pointer.addEventListener('change', rest);

  function select(index) {
    if (active === index) return;
    links[active]?.removeAttribute('aria-current');
    steps[active]?.removeAttribute('data-current');
    active = index;
    if (index >= 0) {
      links[index].setAttribute('aria-current', 'step');
      steps[index].setAttribute('data-current', '');
    }
    book.toggleAttribute('data-reading', index >= 0);
  }

  function read() {
    frame = 0;
    // При переходе по якорю начало нужного пункта оказывается на этой же линии.
    const line = innerHeight * .42;
    const firstBelow = steps.findIndex(step => step.getBoundingClientRect().top > line);
    select(firstBelow < 0 ? steps.length - 1 : Math.max(0, firstBelow - 1));
  }

  function queue() {
    if (!frame && visible && illustrated.matches && !document.hidden) frame = requestAnimationFrame(read);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!illustrated.matches) select(-1);
    queue();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(section);
  illustrated.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', queue);
  window.addEventListener('resize', queue, { passive: true });
  window.addEventListener('scroll', queue, { passive: true });
  document.fonts?.ready.then(queue);
})();
