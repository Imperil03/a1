/* Видеообложки в услугах, каталоге и на странице проекта. */
(() => {
  'use strict';

  const section = document.getElementById('cases');
  if (!section || section.dataset.resonanceCases || !('IntersectionObserver' in window)) return;
  section.dataset.resonanceCases = 'ready';

  const home = Boolean(document.querySelector('.showreel-runway'));
  const hunt = document.getElementById('case-hunt');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Фоновые WebP не поддерживают loading="lazy". Подгружаем их за 640 px
  // до появления карточки в подборке на главной и в услугах.
  if (section.classList.contains('cases-section')) {
    const backgrounds = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.setAttribute('data-cover-near', '');
        backgrounds.unobserve(target);
      }
    }, {rootMargin: '640px 0px'});
    section.querySelectorAll('.project-cover--inset').forEach(cover => backgrounds.observe(cover));
  }
  const movies = initVideos();
  const entrance = initEntrance();
  if (!movies && !entrance) return;

  function syncPage() {
    movies?.sync();
    if (reduced.matches) entrance?.finishAll();
    else if (document.hidden || hunt?.open) entrance?.finishAnimating();
  }

  if (hunt) new MutationObserver(syncPage).observe(hunt, {attributes: true, attributeFilter: ['open']});
  reduced.addEventListener('change', syncPage);
  document.addEventListener('visibilitychange', syncPage);
  window.addEventListener('pagehide', () => {
    movies?.pause();
    entrance?.finishAll();
  });

  // Видеообложка без звука. Один показ при появлении, затем снова постер.
  function initVideos() {
    const videos = section.querySelectorAll('video[data-case-video-src]');
    if (!videos.length) return;

    const reel = home ? null : document.querySelector('.showreel-player video');
    const threshold = home ? .52 : .65;
    const connection = navigator.connection;
    const covers = new Map();
    let reelInView = Boolean(reel);
    const grid = section.querySelector('.case-grid, #cases-list');
    const initial = grid?.querySelector('[data-initial] .project-cover');
    let selected;

    function load(video, preload = false) {
      if (video.hasAttribute('src')) return;
      if (preload) video.preload = 'auto';
      video.src = video.dataset.caseVideoSrc;
    }

    function sync() {
      const still = reduced.matches || connection?.saveData;
      // В сетке одновременно видны несколько обложек. Загружаем только выбранную.
      if (grid && !selected?.visible) {
        const first = [...covers.values()].find(state => state.visible);
        // На телефоне и планшете не пропускаем верхний ряд ради «Хеликса».
        const featured = covers.get(initial);
        const sameRow = featured?.visible &&
          initial.getBoundingClientRect().top === first.video.parentElement.getBoundingClientRect().top;
        selected = sameRow ? featured : first;
      }
      for (const state of covers.values()) {
        const {video, visible, finished} = state;
        if (state.near && !still && !document.hidden) load(video, true);
        clearTimeout(state.timer);
        const inactive = grid && selected !== state;
        if (still || !visible || inactive || document.hidden || reelInView || hunt?.open) {
          video.pause();
          if (still || inactive) video.classList.remove('is-ready');
        } else if (!finished && video.paused && !video.error) {
          // При быстром пролистывании достаточно постера.
          state.timer = setTimeout(() => {
            load(video);
            video.play().catch(() => video.classList.remove('is-ready'));
          }, state.chosen ? 150 : home ? 90 : 480);
        }
      }
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === reel) {
          reelInView = entry.isIntersecting;
        } else {
          const state = covers.get(entry.target);
          state.visible = entry.intersectionRatio >= threshold;
          if (!entry.isIntersecting) state.finished = false;
        }
      }
      sync();
    }, {threshold: [0, threshold]});

    const preload = home ? new IntersectionObserver(entries => {
      for (const entry of entries) covers.get(entry.target).near = entry.isIntersecting;
      sync();
    }, {rootMargin: '0px 0px 240px'}) : null;

    for (const video of videos) {
      const state = {video, visible: false, near: false, finished: false, chosen: false, timer: 0};
      covers.set(video.parentElement, state);
      if (grid) {
        const card = video.closest('a.project-case, a.work');
        const select = () => {
          if (!state.visible || (selected === state && state.chosen)) return;
          selected = state;
          state.chosen = true;
          state.finished = false;
          sync();
        };
        card.addEventListener('pointermove', event => {
          if (event.pointerType === 'mouse') select();
        });
        card.addEventListener('pointerleave', () => { state.chosen = false; });
        card.addEventListener('focus', select);
        card.addEventListener('blur', () => { state.chosen = false; });
      }
      video.muted = true;
      video.addEventListener('playing', () => video.classList.add('is-ready'));
      video.addEventListener('ended', () => {
        state.finished = true;
        video.classList.remove('is-ready');
      });
      video.addEventListener('error', () => video.classList.remove('is-ready'));
      preload?.observe(video.parentElement);
      observer.observe(video.parentElement);
    }
    if (reel) observer.observe(reel);
    connection?.addEventListener?.('change', sync);
    window.addEventListener('pageshow', sync);

    function pause() {
      for (const {timer, video} of covers.values()) {
        clearTimeout(timer);
        video.pause();
      }
    }
    return {sync, pause};
  }

  function initEntrance() {
    const compact = matchMedia('(max-width: 759px), (max-height: 360px)');
    const soft = document.body?.dataset.motionTempo === 'soft';
    if (reduced.matches || compact.matches) return;

    // Маска входа уменьшает видимую площадь видео. Оставляем переход от постера к ролику.
    const records = [...section.querySelectorAll('.project-case')]
      .filter(card => !home || !card.querySelector('[data-case-video-src]'))
      .map(card => {
        const cover = card.querySelector('.project-cover');
        return { card, cover, image: cover?.querySelector('img'), target: soft ? card : cover, done: false };
      }).filter(record => record.cover && record.image);
    if (!records.length) return;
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
      // У медленного входа продолжаем следить за выходом карточки из окна.
      if (!soft) observer.unobserve(record.target);
      if (reduced.matches || compact.matches || document.hidden || hunt?.open || !record.image.complete || !record.image.naturalWidth) {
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
      // Обложки, видимые при загрузке или входе по якорю, не прячем.
      if (record.cover.getBoundingClientRect().top < innerHeight) return finish(record);
      if (soft) record.cover.classList.add('is-resonance-pending');
      observer.observe(record.target);
      record.card.closest('a')?.addEventListener('focusin', () => finish(record), {once: true});
      record.cover.addEventListener('animationend', event => {
        if (event.animationName === 'resonance-cover-enter') finish(record);
      });
    });

    function finishAnimating() {
      for (const record of records) {
        if (record.cover.classList.contains('is-resonance-entering')) finish(record);
      }
    }

    compact.addEventListener('change', () => { if (compact.matches) finishAll(); });
    window.addEventListener('resize', finishAnimating, {passive: true});
    window.addEventListener('beforeprint', finishAll);
    return {finishAnimating, finishAll};
  }
})();
