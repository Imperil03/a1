/* Изолированный сценарий варианта главной. Кадр — единственная область управления. */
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
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const px = x => x.toFixed(2) + 'px';
  let geometry;
  let frame = 0;
  let previous;
  let inView = false;
  let intention = 'auto';
  let resumeAt = 0;

  function paint() {
    frame = 0;
    if (!geometry) return;
    const g = geometry;
    const offset = Math.min(g.length + g.hold, Math.max(0, scrollY - g.start));
    if (offset === previous) return;
    previous = offset;
    const t = clamp(offset / g.length);
    const k = ease(1 - (1 - clamp((t - .1) / .9)) ** 1.36);
    const scale = g.ratio + (1 - g.ratio) * k;
    stage.toggleAttribute('data-wide', offset > 0);
    stage.toggleAttribute('data-moving', t > 0 && t < 1);
    stage.style.setProperty('--copy-alpha', 1 - ease(t / .196));
    stage.style.setProperty('--cinema', ease((t - .114) / .34));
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
    const auto = intention === 'auto' && !reduced.matches && !data?.saveData;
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
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', () => {
    if (reduced.matches && intention === 'play') intention = 'auto';
    measure();
    playback();
  });
  data?.addEventListener?.('change', playback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .08;
      playback();
    }, {threshold: [0, .08]}).observe(player);
  } else { inView = true; playback(); }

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
  window.addEventListener('resize', measure, {passive: true});
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(measure);
    [layout, origin, header].forEach(el => sizes.observe(el));
  }
  document.fonts?.ready.then(measure);
  measure();
  syncLabel();
})();
