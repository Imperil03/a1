/* Два тестовых варианта главной. Видимая часть подборки запускает один ролик. */
(() => {
  'use strict';
  const block = document.querySelector('#cases[data-view]');
  if (!block) return;
  const filmstrip = block.dataset.view === 'filmstrip';
  const items = [...block.querySelectorAll(filmstrip ? '.strip' : '.device-story')];
  const labels = [...block.querySelectorAll(filmstrip ? '.panel-caption' : '.chapters button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const connection = navigator.connection;
  let current = Math.max(0, items.findIndex(item => item.classList.contains('open')));
  let visible = false;
  let timer, hoverTimer;
  const movie = () => items[current].querySelector('video');
  const canPlay = () => visible && !document.hidden && !reduced.matches && !connection?.saveData;

  function stop() {
    clearTimeout(timer);
    const video = movie();
    video.pause();
    video.parentElement.classList.remove('playing');
  }

  function schedulePlayback() {
    if (!canPlay()) return;
    const video = movie();
    // Не запрашиваем файлы промежуточных панелей при быстром движении мыши.
    timer = setTimeout(() => {
      if (!canPlay() || video !== movie()) return;
      if (!video.hasAttribute('src')) video.src = video.dataset.caseVideoSrc;
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => video.parentElement.classList.remove('playing'));
    }, filmstrip ? 230 : 150);
  }

  function syncPlayback() {
    stop();
    schedulePlayback();
  }

  function select(index) {
    clearTimeout(hoverTimer);
    stop();
    current = (index + items.length) % items.length;
    items.forEach((item, i) => {
      const active = current === i;
      if (filmstrip) {
        item.classList.toggle('open', active);
        labels[i].hidden = !active;
      } else {
        item.hidden = !active;
        labels[i].setAttribute('aria-pressed', String(active));
      }
    });
    if (movie().readyState >= 1) movie().currentTime = 0;
    schedulePlayback();
  }

  items.forEach(item => {
    const video = item.querySelector('video');
    video.addEventListener('playing', () => {
      if (video === movie() && canPlay()) video.parentElement.classList.add('playing');
      else video.pause();
    });
    for (const event of ['ended', 'error']) {
      video.addEventListener(event, () => video.parentElement.classList.remove('playing'));
    }
  });

  if (filmstrip) {
    items.forEach((item, i) => {
      item.addEventListener('pointerenter', event => {
        if (i === current || !hover.matches || event.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => select(i), 60);
      });
      item.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      item.addEventListener('focus', () => {
        if (i !== current && item.matches(':focus-visible')) select(i);
      });
      item.addEventListener('click', event => {
        // На телефоне первое касание раскрывает панель, следующее открывает кейс.
        if (i === current || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        select(i);
      });
    });
  } else {
    block.querySelector('.navigation').hidden = false;
    block.querySelector('.prior').addEventListener('click', () => select(current - 1));
    block.querySelector('.after').addEventListener('click', () => select(current + 1));
    labels.forEach((button, i) => button.addEventListener('click', () => select(i)));

    const spread = block.querySelector('.spread');
    let start, swipedAt = -Infinity;
    spread.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive: true});
    spread.addEventListener('touchcancel', () => { start = null; }, {passive: true});
    spread.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      swipedAt = performance.now();
      select(current + (dx < 0 ? 1 : -1));
    }, {passive: true});
    spread.addEventListener('click', event => {
      if (performance.now() - swipedAt < 360) event.preventDefault();
    });
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!step || !visible) return;
    const itemFocused = items.includes(event.target);
    const labelFocused = labels.includes(event.target);
    if (event.target !== document.body && !block.contains(event.target)) return;
    if (event.target.closest('.case-more')) return;
    event.preventDefault();
    select(current + step);
    if (itemFocused) items[current].focus({preventScroll: true});
    if (labelFocused) labels[current].focus({preventScroll: true});
  });

  select(current);
  reduced.addEventListener('change', syncPlayback);
  connection?.addEventListener?.('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', syncPlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .2;
      syncPlayback();
    }, {threshold: [.2]}).observe(block.querySelector(filmstrip ? '.panels' : '.spread'));
  }
})();
