/* showreel */
(() => {
  'use strict';
  const stage = document.querySelector('.showreel-stage');
  if (!stage) return;
  const layout = stage.querySelector('.hero-layout');
  const origin = stage.querySelector('.hero-reel-slot');
  const runway = stage.querySelector('.showreel-runway');
  const player = stage.querySelector('.showreel-player');
  const video = player.querySelector('video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const data = navigator.connection;
  const compactSource = video.querySelector('source[media]');
  const compact = compactSource && matchMedia(compactSource.media);
  // Начиная с этого размера шоурил раскрывается при прокрутке.
  const desktopLayout = matchMedia('(min-width: 1000px)');
  let geometry;
  let frame = 0;
  let lastProgress = -1;
  let lastOffset = 0;
  let inView = false;
  let intention = 'auto';
  let resumeAt = 0;

  video.controls = false;
  video.tabIndex = 0;
  video.setAttribute('role', 'button');

  function paint() {
    if (!geometry || !desktopLayout.matches) return;
    const g = geometry;
    const p = reduced.matches ? 0 : Math.min(1, Math.max(0, (scrollY - g.start) / Math.max(1, g.end - g.start)));
    // После раскрытия плеер ненадолго остаётся по центру. Прокрутка страницы свободная.
    const offset = Math.min(g.hold, Math.max(0, scrollY - g.end));
    if (p === lastProgress && offset === lastOffset) return;
    lastProgress = p;
    lastOffset = offset;
    const eased = p * p * (3 - 2 * p);
    const x = g.ox + (g.tx - g.ox) * eased;
    const y = g.oy + (g.ty - g.oy) * eased + offset;
    const s = g.startScale + (1 - g.startScale) * eased;
    player.style.setProperty('--reel-x', `${x.toFixed(2)}px`);
    player.style.setProperty('--reel-y', `${y.toFixed(2)}px`);
    player.style.setProperty('--reel-scale', s.toFixed(5));
    player.style.setProperty('--reel-inverse', (1 / s).toFixed(5));
    player.style.setProperty('--reel-radius', `${(20 * (1 - eased)).toFixed(2)}px`);
    stage.dataset.reelProgress = p.toFixed(3);
    stage.style.setProperty('--reel-proof-opacity', String(Math.max(0, 1 - Math.max(0, p - .12) / .32)));
    stage.toggleAttribute('data-expanded', p >= .44);
    stage.toggleAttribute('data-settled', p === 0 || p === 1 || reduced.matches);
  }
  function queue() {
    if (!geometry || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      paint();
    });
  }

  function resetLayout() {
    if (!geometry) return;
    geometry = null;
    stage.removeAttribute('data-enhanced');
    stage.removeAttribute('data-expanded');
    stage.removeAttribute('data-settled');
    delete stage.dataset.reelProgress;
    for (const name of ['x', 'y', 'scale', 'inverse', 'radius']) {
      player.style.removeProperty('--reel-' + name);
    }
    for (const name of ['width', 'height', 'hold', 'proof-opacity']) {
      stage.style.removeProperty('--reel-' + name);
    }
    origin.append(player);
  }

  function measure() {
    stage.toggleAttribute('data-reduced', reduced.matches);
    if (!desktopLayout.matches) {
      resetLayout();
      playback();
      return;
    }
    if (!geometry) {
      stage.append(player);
      stage.dataset.enhanced = '';
    }
    const base = stage.getBoundingClientRect();
    const rect = origin.getBoundingClientRect();
    const availableHeight = Math.max(180, innerHeight - 24);
    const width = reduced.matches ? rect.width : Math.min(layout.getBoundingClientRect().width, availableHeight * 16 / 9);
    const height = width * 9 / 16;
    const hold = reduced.matches ? 0 : Math.min(360, Math.max(180, innerHeight * .26));
    // Загрузка шрифта, resize и ResizeObserver могут сообщить одни и те же размеры.
    if (geometry?.hold !== hold) stage.style.setProperty('--reel-hold', `${hold}px`);
    if (geometry?.width !== width) {
      stage.style.setProperty('--reel-width', `${width}px`);
      stage.style.setProperty('--reel-height', `${height}px`);
    }
    const destination = runway.getBoundingClientRect();
    const originalPageY = rect.top + scrollY;
    const destinationPageY = destination.top + scrollY + 40;
    const viewportTop = Math.max(12, (innerHeight - height) / 2);
    const start = Math.max(0, originalPageY - innerHeight * .7);
    const next = {
      ox: rect.left - base.left,
      oy: rect.top - base.top,
      tx: (base.width - width) / 2,
      ty: reduced.matches ? rect.top - base.top : destination.top - base.top + 40,
      start, hold, width,
      end: Math.max(start + Math.min(460, innerHeight * .4), destinationPageY - viewportTop),
      startScale: rect.width / width
    };
    if (!geometry || Object.keys(next).some(key => geometry[key] !== next[key])) {
      geometry = next;
      lastProgress = -1;
    }
    paint();
    playback();
  }
  function syncPlaybackState() {
    const playing = !video.paused && !video.ended;
    player.toggleAttribute('data-playing', playing);
    video.setAttribute('aria-label', playing ? 'Приостановить шоурил' : 'Воспроизвести шоурил');
    video.setAttribute('aria-pressed', String(playing));
  }
  function playback() {
    const automatic = intention === 'auto' && !reduced.matches && !data?.saveData;
    if (!inView || document.hidden || (!automatic && intention !== 'play')) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(syncPlaybackState);
    }
  }
  function togglePlayback() {
    if (video.controls) return;
    intention = video.paused ? 'play' : 'pause';
    playback();
  }
  // При смене формата сервер иногда позволяет перемотку только после буферизации.
  function restoreFrame() {
    if (!resumeAt || !video.seekable.length) return;
    if (video.seekable.end(video.seekable.length - 1) < resumeAt) return;
    if (video.currentTime < resumeAt) video.currentTime = resumeAt;
    resumeAt = 0;
  }
  video.addEventListener('loadedmetadata', restoreFrame);
  video.addEventListener('progress', restoreFrame);
  video.addEventListener('canplay', restoreFrame);
  compact?.addEventListener('change', () => {
    const source = compact.matches ? compactSource : video.querySelector('source:not([media])');
    if (!source || video.currentSrc === source.src) return;
    resumeAt = resumeAt || video.currentTime;
    video.preload = resumeAt > 0 && !data?.saveData ? 'auto' : 'none';
    video.load();
    playback();
  });
  video.addEventListener('click', togglePlayback);
  video.addEventListener('keydown', event => {
    if (video.controls || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    togglePlayback();
  });
  video.addEventListener('play', syncPlaybackState);
  video.addEventListener('pause', syncPlaybackState);
  video.addEventListener('ended', syncPlaybackState);
  video.addEventListener('error', () => {
    video.controls = true;
    video.removeAttribute('role');
    video.removeAttribute('aria-pressed');
  });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', () => {
    if (reduced.matches && intention === 'play') intention = 'auto';
    measure();
  });
  data?.addEventListener?.('change', playback);
  desktopLayout.addEventListener('change', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(origin);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { inView = entries[0].isIntersecting; playback(); }, { threshold: .08 }).observe(player);
  } else { inView = true; playback(); }
  document.fonts?.ready.then(measure);
  measure();
  syncPlaybackState();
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
  let pendingArrival = null;
  let arrivalMark = null;

  function stop(target) {
    const animation = running.get(target);
    if (!animation) return;
    running.delete(target);
    animation.cancel();
  }

  function play(target, frames, duration, finish) {
    if (typeof target.animate !== 'function' || document.hidden) return false;
    stop(target);

    let animation;
    try {
      animation = target.animate(frames, { duration, easing: ease });
    } catch {
      return false;
    }
    running.set(target, animation);
    const cleanup = () => {
      if (running.get(target) === animation) running.delete(target);
      finish?.();
    };
    animation.addEventListener('finish', cleanup, { once: true });
    animation.addEventListener('cancel', cleanup, { once: true });
    return true;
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

  function removeArrivalMark(mark) {
    const heading = mark.parentElement;
    mark.remove();
    if (!heading?.querySelector('.a1-arrival-rule')) heading?.classList.remove('a1-arrival-heading');
    if (arrivalMark === mark) arrivalMark = null;
  }

  function clearArrival() {
    arrivalObserver?.disconnect();
    pendingArrival = null;
    if (!arrivalMark) return;
    const mark = arrivalMark;
    stop(mark);
    removeArrivalMark(mark);
  }

  function markArrival(heading) {
    clearArrival();
    if (document.hidden) return;
    const mark = document.createElement('span');
    mark.className = 'a1-arrival-rule';
    mark.setAttribute('aria-hidden', 'true');
    heading.classList.add('a1-arrival-heading');
    heading.append(mark);
    arrivalMark = mark;

    const frames = reduced.matches
      ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }]
      : [{ transform: 'scaleX(0)', opacity: 0 },
        { transform: 'scaleX(1)', opacity: 1, offset: .35 },
        { transform: 'scaleX(1)', opacity: 1, offset: .75 },
        { transform: 'scaleX(1)', opacity: 0 }];
    if (!play(mark, frames, reduced.matches ? 600 : 1000, () => removeArrivalMark(mark))) {
      removeArrivalMark(mark);
    }
  }

  const arrivalObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      const entry = entries.find(item => item.target === pendingArrival && item.isIntersecting);
      if (entry) markArrival(entry.target);
    }, { threshold: .55 })
    : null;

  if (arrivalObserver) root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    let id;
    try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id === 'top' ? 'hero' : id);
    const heading = target?.querySelector('h2') || target?.querySelector('h1');
    if (!heading) return;
    clearArrival();
    pendingArrival = heading;
    arrivalObserver.observe(heading);
  });

  function cancelAll() {
    clearArrival();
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
