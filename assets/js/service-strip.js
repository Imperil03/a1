/* Общая лента логотипов между разделами услуги. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const strip = document.querySelector('[data-platform-strip]');
  if (!strip) return;
  const viewport = strip.querySelector('.delivery-stack__window');
  const nav = document.querySelector('[data-section-index]');
  let scheduled = 0;
  let manual = false;
  let startX = 0;
  let startY = 0;

  function update() {
    scheduled = 0;
    if (reduced.matches || manual || document.hidden) return;
    const box = viewport.getBoundingClientRect();
    const limit = viewport.scrollWidth - viewport.clientWidth;
    const height = window.innerHeight - (nav?.offsetHeight || 0);
    const distance = Math.max(1, height - box.height);
    // Показываем оба крайних набора целиком до и после движения.
    const inset = Math.min(64, distance * 0.1);
    const progress = (window.innerHeight - box.bottom - inset) / (distance - 2 * inset);
    viewport.scrollLeft = limit * Math.min(1, Math.max(0, progress));
  }

  function queue() {
    if (!scheduled && !manual && !reduced.matches) {
      scheduled = requestAnimationFrame(update);
    }
  }

  function setMotion() {
    strip.toggleAttribute('data-linked', !reduced.matches);
    manual = false;
    if (reduced.matches) {
      viewport.removeAttribute('tabindex');
      viewport.scrollLeft = 0;
    } else {
      viewport.tabIndex = 0;
    }
    sync();
  }

  // Останавливаем прослушивание и возвращаем автопрокрутку после выхода ленты за экран.
  let near = !('IntersectionObserver' in window);
  function sync() {
    if (near && !reduced.matches && !document.hidden) {
      window.addEventListener('scroll', queue, {passive: true});
      queue();
    } else {
      window.removeEventListener('scroll', queue);
      cancelAnimationFrame(scheduled);
      scheduled = 0;
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      near = entries[entries.length - 1].isIntersecting;
      if (!near) manual = false;
      sync();
    }).observe(viewport);
  }

  // Нативный свайп и клавиатура имеют приоритет, пока лента видна.
  viewport.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, {passive:true});
  viewport.addEventListener('touchmove', e => {
    const {clientX, clientY} = e.touches[0];
    if (Math.abs(clientX - startX) > Math.abs(clientY - startY) + 6) manual = true;
  }, {passive:true});
  viewport.addEventListener('wheel', e => {
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) manual = true;
  }, {passive:true});
  viewport.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') manual = true;
  });
  viewport.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible')) manual = true;
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', sync);
  reduced.addEventListener('change', setMotion);
  setMotion();
})();
