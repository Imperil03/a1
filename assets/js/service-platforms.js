/* Одно прохождение ленты, без копий логотипов и автоматической прокрутки. */
(() => {
  const strip = document.querySelector('[data-platform-strip]');
  if (!strip) return;
  const viewport = strip.querySelector('.delivery-stack__window');
  const nav = document.querySelector('[data-section-index]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled = 0;
  let manual = false;
  let visible = false;
  let startX = 0;
  let startY = 0;

  function update() {
    scheduled = 0;
    if (!visible || reduce.matches || manual || document.hidden) return;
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
    if (!scheduled && visible && !manual && !reduce.matches) {
      scheduled = requestAnimationFrame(update);
    }
  }

  function setMotion() {
    strip.toggleAttribute('data-linked', !reduce.matches);
    manual = false;
    if (reduce.matches) {
      viewport.removeAttribute('tabindex');
      viewport.scrollLeft = 0;
    } else {
      viewport.tabIndex = 0;
      queue();
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) manual = false;
      queue();
    }).observe(viewport);
  } else {
    visible = true;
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
  document.addEventListener('visibilitychange', queue);
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', queue);
  reduce.addEventListener('change', setMotion);
  setMotion();
})();
