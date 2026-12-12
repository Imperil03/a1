/* «Кожа». Один показ в зоне видимости, повтор только по кнопке. */
(() => {
  'use strict';
  const card = document.querySelector('#cases [data-case-motion]');
  if (!card) return;
  const video = card.querySelector('video[data-case-video-src]');
  const button = card.querySelector('.showreel-control');
  const cover = video?.parentElement;
  if (!cover || !button) return;

  const reel = document.querySelector('.showreel-player video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const canObserve = 'IntersectionObserver' in window;
  let visible = !canObserve;
  let reelInView = Boolean(reel && canObserve);
  let timer = 0;
  let state = 'waiting';

  function control() {
    const playing = !video.paused && !video.ended;
    let action = 'Воспроизвести';
    if (playing) action = 'Приостановить';
    else if (video.ended) action = 'Повторить';
    else if (video.currentTime > 0) action = 'Продолжить';
    button.toggleAttribute('data-playing', playing);
    button.title = action + ' ролик о клинике «Кожа»';
    button.setAttribute('aria-label', button.title);
  }

  function start() {
    state = 'playing';
    if (!video.hasAttribute('src')) video.src = video.dataset.caseVideoSrc;
    video.play().catch(error => {
      // Уход с экрана прерывает загрузку. Блокировка автозапуска оставляет ручной старт.
      if (error.name !== 'AbortError') state = 'paused';
      control();
    });
  }

  function sync() {
    clearTimeout(timer);
    if (document.hidden || !visible || (reelInView && !reel.paused)) {
      video.pause();
      return;
    }
    if (state === 'playing') {
      if (video.paused && !video.ended) start();
      return;
    }
    // Быстрая прокрутка и показ верхнего шоурила не запускают загрузку обложки.
    if (state !== 'waiting' || !canObserve || reelInView || reduced.matches || connection?.saveData) return;
    timer = setTimeout(start, 480);
  }

  function preferences() {
    if (reduced.matches || connection?.saveData) {
      if (state === 'playing') state = 'paused';
      video.pause();
      video.classList.remove('is-ready');
    }
    sync();
  }

  button.addEventListener('click', () => {
    clearTimeout(timer);
    if (!video.paused && !video.ended) {
      state = 'paused';
      video.pause();
    } else {
      // Кнопка может оставаться в фокусе клавиатуры после прокрутки.
      const { top, bottom } = cover.getBoundingClientRect();
      if (document.hidden || bottom <= 0 || top >= innerHeight) return;
      if (reelInView && !reel.paused) reel.pause();
      start();
    }
  });
  video.muted = true;
  video.addEventListener('play', control);
  video.addEventListener('playing', () => video.classList.add('is-ready'));
  video.addEventListener('pause', control);
  video.addEventListener('ended', () => {
    state = 'finished';
    video.classList.remove('is-ready');
    control();
  });
  video.addEventListener('error', () => {
    clearTimeout(timer);
    state = 'failed';
    video.classList.remove('is-ready');
    button.hidden = true;
  });

  if (canObserve) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === reel) reelInView = entry.isIntersecting;
        else visible = entry.intersectionRatio >= .65;
      }
      sync();
    }, { threshold: [0, .65] });
    observer.observe(cover);
    if (reel) observer.observe(reel);
  }
  reel?.addEventListener('play', sync);
  reduced.addEventListener('change', preferences);
  connection?.addEventListener?.('change', preferences);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { clearTimeout(timer); video.pause(); });
  window.addEventListener('pageshow', sync);
  control();
  button.hidden = false;
})();

/* resonance-case-motion */
(() => {
  'use strict';
  const section = document.querySelector('#cases');
  if (!section || section.dataset.resonanceCases || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 759px), (max-height: 360px)');
  const soft = document.body?.dataset.motionTempo === 'soft';
  if (reduced.matches || compact.matches) return;

  const records = [...section.querySelectorAll('.project-case')].map(card => {
    const cover = card.querySelector('.project-cover');
    return { card, cover, image: cover?.querySelector('img'), target: soft ? card : cover, done: false };
  }).filter(record => record.cover && record.image);
  if (!records.length) return;
  section.dataset.resonanceCases = 'ready';
  const byTarget = new Map(records.map(record => [record.target, record]));
  let observer;

  function finish(record) {
    record.done = true;
    observer?.unobserve(record.target);
    record.cover.classList.remove('is-resonance-pending', 'is-resonance-entering');
    record.cover.style.removeProperty('--cover-enter-delay');
  }

  function finishAll() {
    records.forEach(finish);
    observer?.disconnect();
  }

  function reveal(record, delay) {
    if (record.done) return;
    record.done = true;
    // The slower trial keeps watching until completion, so fast exits settle it.
    if (!soft) observer.unobserve(record.target);
    // Never hide media while loading, after a deep jump, or as a fallback.
    if (reduced.matches || compact.matches || document.hidden || !record.image.complete || !record.image.naturalWidth) {
      finish(record);
      return;
    }
    record.cover.style.setProperty('--cover-enter-delay', `${delay}ms`);
    record.cover.classList.add('is-resonance-entering');
    record.cover.classList.remove('is-resonance-pending');
  }

  observer = new IntersectionObserver(entries => {
    if (soft) entries.forEach(entry => {
      const record = byTarget.get(entry.target);
      if (record && (entry.boundingClientRect.top < 0 || (record.done && !entry.isIntersecting))) finish(record);
    });
    const incoming = entries.filter(entry => entry.isIntersecting && (
      !soft || entry.intersectionRatio >= .32 || entry.boundingClientRect.height * .32 > innerHeight - 48
    ))
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    let rowTop = -Infinity;
    let row = -1;
    let column = 0;
    incoming.forEach(entry => {
      const record = byTarget.get(entry.target);
      if (!record || record.done) return;
      const top = entry.boundingClientRect.top;
      if (top < 0) { finish(record); return; }
      if (Math.abs(top - rowTop) > 4) {
        rowTop = top;
        row += 1;
        column = 0;
      }
      reveal(record, soft ? Math.min(row, 2) * 80 : Math.min(column++, 2) * 65);
    });
  }, {
    rootMargin: soft ? '0px 0px -48px 0px' : '0px 0px 16px 0px',
    threshold: soft ? [0, .32] : 0
  });

  records.forEach(record => {
    // Anything already in or above the viewport remains fully visible at boot.
    if (record.cover.getBoundingClientRect().top < innerHeight) finish(record);
    else {
      if (soft) record.cover.classList.add('is-resonance-pending');
      observer.observe(record.target);
    }
    record.card.addEventListener('focusin', () => finish(record));
    record.cover.addEventListener('animationend', event => {
      if (event.animationName === 'resonance-cover-enter' || event.animationName === 'resonance-cover-enter-soft') finish(record);
    });
  });

  reduced.addEventListener('change', () => { if (reduced.matches) finishAll(); });
  compact.addEventListener('change', () => { if (compact.matches) finishAll(); });
  const finishAnimating = () => {
    records.forEach(record => {
      if (record.cover.classList.contains('is-resonance-entering')) finish(record);
    });
  };
  window.addEventListener('resize', finishAnimating, { passive: true });
  window.addEventListener('pagehide', finishAll);
  window.addEventListener('beforeprint', finishAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishAnimating();
  });
})();
