/* Без сценариев все шесть иллюстраций в блокноте работают как оглавление. */
(() => {
  'use strict';
  const section = document.querySelector('#process');
  if (!section || !('IntersectionObserver' in window)) return;
  const book = section.querySelector('.process-book');
  const eyes = book.querySelector('.studio-eyes');
  const toggle = book.querySelector('.book-switch');
  const mark = book.querySelector('.page-mark path');
  const links = [...book.querySelectorAll('.book-pages a')];
  const steps = links.map(link => document.getElementById(link.hash.slice(1)));
  const notes = [...book.querySelectorAll('[data-note]')];
  if (!toggle || !mark || notes.length !== links.length || steps.some(step => !step)) return;
  const wide = matchMedia('(min-width: 960px)');
  const illustrated = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 720px), (prefers-reduced-motion: no-preference) and (min-width: 960px) and (min-height: 560px)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let visible = false;
  let frame = 0;
  let active = -1;
  let overview = false;
  let inFrame = false;

  book.querySelectorAll('.note-mail use').forEach((letter, index) => {
    letter.style.setProperty('--mail-index', index);
  });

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

  function setOverview(open) {
    overview = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.title = open ? 'Вернуться к текущему этапу' : 'Показать все этапы';
    toggle.setAttribute('aria-label', toggle.title);
    book.toggleAttribute('data-reading', !open && illustrated.matches);
  }

  function select(index) {
    if (active === index) return;
    links[active]?.removeAttribute('aria-current');
    steps[active]?.removeAttribute('data-current');
    notes[active]?.removeAttribute('data-active');
    active = index;
    if (index < 0) return;
    links[index].setAttribute('aria-current', 'step');
    steps[index].setAttribute('data-current', '');
    notes[index].setAttribute('data-active', '');
    book.style.setProperty('--page-index', index);
    if (inFrame && !overview && mark.animate) {
      mark.getAnimations().forEach(animation => animation.cancel());
      mark.animate({strokeDashoffset: [1, 0]}, {duration: 400, easing: 'ease-out'});
    }
  }

  function read() {
    frame = 0;
    // На телефоне отсчёт идёт от нижнего края закреплённого блокнота.
    const line = wide.matches
      ? parseFloat(getComputedStyle(steps[0]).scrollMarginTop) + 48
      : book.offsetHeight + innerHeight * .14;
    const firstBelow = steps.findIndex(step => step.getBoundingClientRect().top > line);
    select(firstBelow < 0 ? steps.length - 1 : Math.max(0, firstBelow - 1));
  }

  function queue() {
    if (!frame && visible && illustrated.matches && !document.hidden) frame = requestAnimationFrame(read);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    toggle.hidden = !illustrated.matches;
    book.toggleAttribute('data-pinned', illustrated.matches);
    drawings();
    setOverview(false);
    if (illustrated.matches) read();
    else select(-1);
  }

  function drawings() {
    book.toggleAttribute('data-drawing', illustrated.matches && inFrame && !document.hidden);
  }

  toggle.addEventListener('click', () => setOverview(!overview));
  book.addEventListener('click', event => {
    if (event.target.closest('a') && overview && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      setOverview(false);
    }
  });
  book.addEventListener('keydown', event => {
    if (event.key === 'Escape' && overview) {
      setOverview(false);
      toggle.focus({ preventScroll: true });
      return;
    }
    const index = links.indexOf(event.target);
    if (index < 0 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length;
    links[next].focus({ preventScroll: true });
    if (illustrated.matches && !overview) steps[next].scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    inFrame = visible && entry.intersectionRatio >= .48;
    drawings();
    queue();
  }, {threshold: [0, .48]}).observe(book);
  illustrated.addEventListener('change', sync);
  document.addEventListener('visibilitychange', () => {
    drawings();
    queue();
  });
  window.addEventListener('pageshow', queue);
  window.addEventListener('resize', queue, { passive: true });
  window.addEventListener('scroll', queue, { passive: true });
  document.fonts?.ready.then(queue);
  sync();
})();
