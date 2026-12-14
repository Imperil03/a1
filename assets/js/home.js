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
  const eyes = stage.querySelector('.director-eyes');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia(video.querySelector('source[media]').media);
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
  let tint;

  // Шесть образцов цвета вместо второго видео или непрерывного цикла отрисовки.
  function sample() {
    if (!automatic()) {
      if (tint) tint.canvas.hidden = true;
      return;
    }
    if (document.hidden || video.readyState < 2 || stage.hasAttribute('data-wide')) return;
    if (tint === undefined) {
      const light = document.createElement('canvas');
      light.className = 'film-light';
      light.setAttribute('aria-hidden', 'true');
      light.width = 3;
      light.height = 2;
      light.hidden = true;
      tint = light.getContext('2d', {alpha: false});
      if (tint) origin.closest('.home-hero').prepend(light);
    }
    if (!tint) return;
    tint.globalAlpha = tint.canvas.hidden ? 1 : .42;
    tint.drawImage(video, 0, 0, 3, 2);
    tint.canvas.hidden = false;
  }

  function paint() {
    frame = 0;
    if (!geometry) return;
    const g = geometry;
    const offset = Math.min(g.length + g.hold, Math.max(0, scrollY - g.start));
    if (offset === previous) return;
    previous = offset;
    const t = clamp(offset / g.length);
    const k = ease(1 - (1 - t) ** 1.26);
    const scale = g.ratio + (1 - g.ratio) * k;
    stage.toggleAttribute('data-wide', offset > 0);
    stage.toggleAttribute('data-moving', t > 0 && t < 1);
    stage.style.setProperty('--copy-alpha', 1 - ease(t / .196));
    stage.style.setProperty('--cinema', ease((t - .02) / .36));
    player.style.setProperty('--film-scale', scale.toFixed(6));
    player.style.setProperty('--film-x', px(g.x * k));
    player.style.setProperty('--film-y', px(offset + g.y * k));
    player.style.setProperty('--curve', ((1 - k) / scale).toFixed(4));
  }

  function measure() {
    const mast = header.offsetHeight;
    stage.style.setProperty('--mast-size', mast + 'px');
    const rect = origin.getBoundingClientRect();
    const box = layout.getBoundingClientRect();
    stage.style.setProperty('--opening-depth', px(box.height));
    const width = Math.min(box.width, (innerHeight - 40) * 16 / 9);
    if (!desktop.matches || reduced.matches || width < rect.width + 160) {
      geometry = null;
      stage.removeAttribute('data-wide');
      stage.removeAttribute('data-moving');
      for (const name of ['--reel-travel', '--copy-alpha', '--cinema']) stage.style.removeProperty(name);
      return;
    }
    const inset = (innerHeight - width * 9 / 16) / 2;
    const length = Math.min(620, Math.max(380, innerHeight * .46));
    const hold = Math.min(330, Math.max(160, innerHeight * .23));
    const start = box.top + scrollY;
    geometry = {
      start, length, hold, ratio: rect.width / width,
      x: box.left + (box.width - width) / 2 - rect.left,
      y: inset - (rect.top - box.top)
    };
    stage.style.setProperty('--reel-travel', px(length + hold + innerHeight - box.height));
    player.style.setProperty('--screen-width', px(width));
    previous = null;
    paint();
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
    if (!inView || document.hidden || (!auto && intention !== 'play')) video.pause();
    else if (video.paused) video.play().catch(syncLabel);
  }
  function toggle() {
    intention = video.paused ? 'play' : 'pause';
    playback();
  }
  // Постер под видеослоем не даёт просвечивать фону при смене источника.
  player.style.backgroundImage = 'url("' + video.poster + '")';
  video.tabIndex = 0;
  video.setAttribute('role', 'button');
  video.addEventListener('play', syncLabel);
  video.addEventListener('pause', syncLabel);
  video.addEventListener('timeupdate', sample);
  video.addEventListener('loadeddata', sample);
  video.addEventListener('click', toggle);
  video.addEventListener('keydown', event => {
    if (![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) toggle();
  });
  compact.addEventListener('change', () => {
    const next = video.querySelector(compact.matches ? 'source[media]' : 'source:not([media])');
    if (video.currentSrc === next.src) return;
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
  function preferencesChanged() {
    sample();
    playback();
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches && intention === 'play') intention = 'auto';
    measure();
    preferencesChanged();
  });
  data?.addEventListener?.('change', preferencesChanged);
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
    const rect = eyes.parentElement.getBoundingClientRect();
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
