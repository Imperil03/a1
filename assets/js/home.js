/* Шоурил на главной. Кадр — единственная область управления. */
(() => {
  'use strict';
  const stage = document.querySelector('.studio-reel');
  if (!stage) return;
  const header = document.querySelector('.site-header');
  const layout = stage.querySelector('.hero-layout');
  const origin = stage.querySelector('.hero-reel-slot');
  const player = origin.querySelector('.showreel-player');
  const video = player.querySelector('video');
  const posterPreload = document.querySelector('link[rel="preload"][as="image"]');
  const title = stage.querySelector('.hero-title');
  const runway = stage.querySelector('.showreel-runway');
  const director = stage.querySelector('.hero-director');
  const eyes = director.querySelector('.director-eyes');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia(video.querySelector('source[data-compact]').media);
  const desktop = matchMedia('(min-width: 1000px)');
  const gaze = matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)');
  const data = navigator.connection;
  const automatic = () => !reduced.matches && !data?.saveData;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const px = x => x.toFixed(2) + 'px';
  let geometry;
  let frame = 0;
  let resizeFrame = 0;
  let previous;
  let intention = 'auto';
  let resumeAt = 0;
  // Предзагрузка постера может завершиться до выполнения этого скрипта.
  let posterReady = performance.getEntriesByName(video.poster, 'resource').length > 0;
  let firstPlay = true;
  let clapperTimer;

  // На широком экране персонаж выглядывает из-за видео. Сам плеер не переносим,
  // чтобы смена сетки не прерывала воспроизведение или паузу.
  function placeDirector() {
    const host = desktop.matches ? origin : title;
    if (director.parentElement !== host) host.prepend(director);
  }

  function paint() {
    frame = 0;
    if (!geometry) return;
    const g = geometry;
    const offset = Math.min(g.length + g.hold, Math.max(0, scrollY - g.start));
    if (offset === previous) return;
    previous = offset;
    const t = Math.min(1, offset / g.length);
    const k = ease(t);
    const scale = g.ratio + (1 - g.ratio) * k;
    const dy = g.y * k + Math.max(0, offset - g.length);
    stage.toggleAttribute('data-wide', offset > 0);
    stage.toggleAttribute('data-moving', t > 0 && t < 1);
    stage.style.setProperty('--proof-opacity', 1 - clamp((t - .12) / .32));
    origin.style.setProperty('--film-y', px(dy));
    origin.style.setProperty('--director-drop', ease(t / .225));
    player.style.setProperty('--film-x', px(g.x * k));
    player.style.setProperty('--film-scale', scale.toFixed(6));
    player.style.setProperty('--film-radius', px(20 * (1 - k) / scale));
  }

  function measure() {
    previous = null;
    if (!desktop.matches || reduced.matches) {
      geometry = null;
      stage.removeAttribute('data-wide');
      stage.removeAttribute('data-moving');
      stage.style.removeProperty('--proof-opacity');
      stage.style.removeProperty('--reel-travel');
      return;
    }
    const rect = origin.getBoundingClientRect();
    const box = layout.getBoundingClientRect();
    const target = runway.getBoundingClientRect().top + 40;
    const width = Math.min(box.width, Math.max(180, innerHeight - 24) * 16 / 9);
    const height = width * 9 / 16;
    const inset = Math.max(12, (innerHeight - height) / 2);
    const start = Math.max(0, rect.top + scrollY - innerHeight * .7);
    const length = Math.max(Math.min(460, innerHeight * .4), target + scrollY - inset - start);
    const hold = Math.min(360, Math.max(180, innerHeight * .26));
    geometry = {
      start, length, hold, ratio: rect.width / width,
      x: box.left + (box.width - width) / 2 - rect.left,
      y: target - rect.top
    };
    // Оставляем после раскрытия короткий участок прокрутки с видео по центру.
    stage.style.setProperty('--reel-travel', px(height + hold + 48));
    player.style.setProperty('--screen-width', px(width));
    paint();
  }

  // Отсчитываем ожидание только после появления постера и запроса автозапуска.
  function hideClapper() {
    clearTimeout(clapperTimer);
    clapperTimer = undefined;
    delete director.dataset.clapper;
  }
  function cueClapper() {
    if (!firstPlay || clapperTimer || !posterReady || video.paused ||
        intention !== 'auto' || !automatic() || document.hidden || video.error) return;
    clapperTimer = setTimeout(() => {
      if (video.readyState < video.HAVE_FUTURE_DATA && !video.paused && !document.hidden) {
        director.dataset.clapper = 'waiting';
      }
    }, 1200);
  }
  function syncLabel() {
    video.setAttribute('aria-label', video.paused ? 'Воспроизвести шоурил A1' : 'Приостановить шоурил A1');
  }
  function playback() {
    // После смены формата уведомление наблюдателя может относиться к прежней сетке.
    // Измеряем кадр в момент решения, в том числе при явном нажатии пользователя.
    const rect = player.getBoundingClientRect();
    const visible = Math.min(rect.bottom, innerHeight) - Math.max(0, rect.top);
    const inView = visible > 0 && visible >= rect.height * .08;
    const auto = intention === 'auto' && automatic();
    if (!inView || document.hidden || (!auto && intention !== 'play')) {
      hideClapper();
      video.pause();
    } else if (video.paused) video.play().catch(syncLabel);
  }
  function toggle() {
    intention = video.paused ? 'play' : 'pause';
    playback();
  }
  posterPreload?.addEventListener('load', () => {
    posterReady = true;
    cueClapper();
  }, {once: true});
  video.addEventListener('play', cueClapper);
  video.addEventListener('playing', () => {
    firstPlay = false;
    clearTimeout(clapperTimer);
    if (director.dataset.clapper === 'waiting') {
      director.dataset.clapper = 'closing';
      clapperTimer = setTimeout(hideClapper, 400);
    }
  }, {once: true});
  for (const event of ['pause', 'emptied', 'error']) video.addEventListener(event, hideClapper, true);
  window.addEventListener('pagehide', hideClapper);
  video.tabIndex = 0;
  video.setAttribute('role', 'button');
  video.addEventListener('play', syncLabel);
  video.addEventListener('pause', syncLabel);
  video.addEventListener('click', toggle);
  video.addEventListener('keydown', event => {
    if (![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) toggle();
  });
  compact.addEventListener('change', () => {
    // Перезагружаем шоурил только при смене монтажа 4:3 ↔ 16:9.
    const next = [...video.querySelectorAll('source')].find(s => !s.media || matchMedia(s.media).matches);
    if (video.currentSrc === next.src) return;
    // Запасной фон нужен только при смене формата, когда видеослой очищается.
    player.style.backgroundImage = 'url("' + video.poster + '")';
    resumeAt = resumeAt || video.currentTime;
    video.preload = resumeAt && !data?.saveData ? 'auto' : 'none';
    video.load();
    playback();
  });
  video.addEventListener('loadedmetadata', () => {
    if (resumeAt && Number.isFinite(video.duration)) video.currentTime = resumeAt % video.duration;
    resumeAt = 0;
  });
  // Загрузка другого формата и переход к прежнему кадру могут прервать первый play().
  // Восстанавливаем только разрешённое воспроизведение, сохраняя ручную паузу.
  video.addEventListener('canplay', playback);
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', () => {
    if (reduced.matches && intention === 'play') intention = 'auto';
    measure();
    playback();
  });
  data?.addEventListener?.('change', playback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(playback, {threshold: [0, .08]}).observe(player);
  } else {
    window.addEventListener('scroll', playback, {passive: true});
    playback();
  }

  function rest() {
    eyes.style.removeProperty('--gaze-x');
    eyes.style.removeProperty('--gaze-y');
  }
  stage.addEventListener('pointermove', event => {
    if (!gaze.matches || event.pointerType !== 'mouse' || stage.hasAttribute('data-wide')) return;
    const rect = director.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const d = Math.max(105, Math.hypot(x, y));
    eyes.style.setProperty('--gaze-x', x * 33 / d + '%');
    eyes.style.setProperty('--gaze-y', y * 32 / d + '%');
  }, {passive: true});
  stage.addEventListener('pointerleave', rest);
  gaze.addEventListener('change', rest);

  window.addEventListener('scroll', () => {
    if (geometry && !frame) frame = requestAnimationFrame(paint);
  }, {passive: true});
  // Смена размеров окна, шрифта и сетки может вызвать несколько уведомлений за кадр.
  function scheduleMeasure() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      measure();
      playback();
    });
  }
  placeDirector();
  desktop.addEventListener('change', placeDirector);
  window.addEventListener('resize', scheduleMeasure, {passive: true});
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(scheduleMeasure);
    [layout, origin, header].forEach(el => sizes.observe(el));
  } else document.fonts?.ready.then(scheduleMeasure);
  measure();
  syncLabel();
})();

/* link-effects */
(() => {
  'use strict';

  const root = document.querySelector('.type-study');
  if (!root || typeof Element.prototype.animate !== 'function') return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
  const ease = 'cubic-bezier(.16, 1, .3, 1)';
  const running = new Map();

  function stop(target) {
    const animation = running.get(target);
    if (!animation) return;
    running.delete(target);
    animation.cancel();
  }

  function play(target, frames, duration) {
    if (typeof target.animate !== 'function' || document.hidden) return;
    stop(target);

    let animation;
    try {
      animation = target.animate(frames, { duration, easing: ease });
    } catch {
      return;
    }
    running.set(target, animation);
    const cleanup = () => {
      if (running.get(target) === animation) running.delete(target);
    };
    animation.addEventListener('finish', cleanup, { once: true });
    animation.addEventListener('cancel', cleanup, { once: true });
  }

  // У кнопок с эффектом набора своя стрелка внутри cta-motion__arrow.
  const arrows = 'a:is(.case-more, .text-link, .review-source, .button-light) > svg > path';
  root.querySelectorAll(arrows).forEach(path => {
    const link = path.closest('a');
    link.dataset.a1Launch = '';

    function launch() {
      const frames = reduced.matches
        ? [{ opacity: .55 }, { opacity: 1 }]
        : [{ transform: 'translate(0, 0)', opacity: 1 },
          { transform: 'translate(12px, -12px)', opacity: 0, offset: .44 },
          { transform: 'translate(-12px, 12px)', opacity: 0, offset: .45 },
          { transform: 'translate(0, 0)', opacity: 1 }];
      play(path, frames, reduced.matches ? 100 : 340);
    }

    link.addEventListener('pointerenter', event => {
      if (fine.matches && event.pointerType === 'mouse') launch();
    }, { passive: true });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) launch(); });
    link.addEventListener('pointerleave', () => stop(path));
    link.addEventListener('blur', () => stop(path));
  });

  function cancelAll() {
    for (const target of running.keys()) stop(target);
  }

  reduced.addEventListener('change', cancelAll);
  window.addEventListener('blur', cancelAll);
  window.addEventListener('pagehide', cancelAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAll(); });
  root.dataset.a1Delight = 'ready';
})();

// На мобильной главной блоки выше отзывов могут изменить высоту после перехода по ссылке.
(() => {
  if (!['#reviews', '#reviews-title'].includes(location.hash) ||
      !matchMedia('(max-width: 880px)').matches ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  const target = document.getElementById(location.hash.slice(1));
  const heading = document.getElementById('reviews-title');
  if (!target || !heading) return;

  const arrival = new AbortController();
  const { signal } = arrival;
  const stop = () => arrival.abort();
  const align = () => {
    if (!signal.aborted && heading.getBoundingClientRect().top < 0) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'hashchange', 'pagehide']) {
    window.addEventListener(type, stop, { passive: true, signal });
  }
  window.addEventListener('scroll', align, { passive: true, signal });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
  window.addEventListener('load', () => {
    Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(align));
    setTimeout(stop, 2500);
  }, { once: true, signal });
})();
