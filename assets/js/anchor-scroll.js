/* Переход по документу остаётся нативным, включая фокус, :target и историю. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hasScrollEnd = 'onscrollend' in document;
  let cancel;

  function announce(target) {
    document.dispatchEvent(new CustomEvent('a1:anchor', {detail: target}));
  }

  function start(target) {
    cancel?.();
    document.querySelector('[data-anchor-arrival]')?.removeAttribute('data-anchor-arrival');
    const controller = new AbortController();
    const options = {passive: true, signal: controller.signal};
    const section = target.id === 'top' ? document.getElementById('hero') : target;
    const heading = section?.matches('h2') ? section : section?.querySelector('h2');
    const initialY = scrollY;
    const expiry = setTimeout(finish, 5000);
    let idle;

    function finish() {
      controller.abort();
      clearTimeout(expiry);
      clearTimeout(idle);
      cancel = null;
      delete root.dataset.anchorScroll;
      announce(null);
    }
    function arrive() {
      // Смена фокуса перед нажатием иногда прокручивает саму ссылку.
      const {top, bottom} = target.getBoundingClientRect();
      if (top >= innerHeight || bottom <= 0) return;
      finish();
      if (!heading || document.hidden || reduced.matches) return;
      const bounds = heading.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight || bounds.height < 2) return;
      heading.dataset.anchorArrival = '';
    }
    function interrupt() {
      finish();
      // Прекращаем доводку до якоря, не отменяя жест или нажатие посетителя.
      window.scrollTo({top: scrollY, behavior: 'instant'});
    }
    function settle() {
      clearTimeout(idle);
      idle = setTimeout(arrive, 280);
    }

    cancel = interrupt;
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(type, interrupt, options);
    }
    reduced.addEventListener('change', interrupt, options);
    window.addEventListener('pagehide', finish, options);
    document.addEventListener('visibilitychange', finish, options);
    if (hasScrollEnd) {
      document.addEventListener('scrollend', () => { if (scrollY !== initialY) arrive(); }, options);
      // У повторного клика без перемещения нет события scrollend.
      idle = setTimeout(() => { if (scrollY === initialY) arrive(); }, 320);
    } else {
      document.addEventListener('scroll', settle, options);
      settle();
    }
    window.addEventListener('hashchange', () => {
      if (!target.matches(':target')) finish();
    }, options);
    root.dataset.anchorScroll = target.id;
    announce(section || target);
  }

  // После обработчиков карты, форм и диалогов. Не перехватываем их действия.
  window.addEventListener('click', event => {
    if (reduced.matches || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.matches('.skip-link, [download]') || (link.target && link.target !== '_self')) return;
    if (!link.hash || link.origin !== location.origin || link.pathname !== location.pathname ||
        link.search !== location.search) return;
    let id;
    try { id = decodeURIComponent(link.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (target) start(target);
  });

  function clearStroke(event) {
    if (event.animationName === 'anchor-stroke') delete event.target.dataset.anchorArrival;
  }
  document.addEventListener('animationend', clearStroke);
  document.addEventListener('animationcancel', clearStroke);
})();
