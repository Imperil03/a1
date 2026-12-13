/* showreel */
(() => {
  'use strict';
  const stage = document.querySelector('.showreel-stage');
  if (!stage) return;
  const origin = stage.querySelector('.hero-reel-slot');
  const runway = stage.querySelector('.showreel-runway');
  const player = stage.querySelector('.showreel-player');
  const video = player.querySelector('video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const data = navigator.connection;
  const compactSource = video.querySelector('source[media]');
  const compact = compactSource && matchMedia(compactSource.media);
  // Matches the breakpoint where the hero gains its second column.
  const desktopLayout = matchMedia('(min-width: 1000px)');
  let geometry;
  let frame = 0;
  let lastProgress = -1;
  let inView = false;
  let intention = 'auto';
  let resumeAt = 0;

  // The same player stays in normal flow on compact screens and expands on desktop.
  video.controls = false;
  video.tabIndex = 0;
  video.setAttribute('role', 'button');

  function paint() {
    frame = 0;
    if (!geometry || !desktopLayout.matches) return;
    const g = geometry;
    let p = reduced.matches ? 0 : Math.min(1, Math.max(0, (scrollY - g.start) / Math.max(1, g.end - g.start)));
    if (p === lastProgress) return;
    lastProgress = p;
    const eased = p * p * (3 - 2 * p);
    const x = g.ox + (g.tx - g.ox) * eased;
    const y = g.oy + (g.ty - g.oy) * eased;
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
  function queue() { if (geometry && !frame) frame = requestAnimationFrame(paint); }
  function measure() {
    stage.toggleAttribute('data-reduced', reduced.matches);
    if (!desktopLayout.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      geometry = null;
      lastProgress = -1;
      stage.removeAttribute('data-enhanced');
      stage.removeAttribute('data-expanded');
      stage.removeAttribute('data-settled');
      delete stage.dataset.reelProgress;
      stage.style.removeProperty('--reel-proof-opacity');
      ['--reel-x', '--reel-y', '--reel-scale', '--reel-inverse', '--reel-radius'].forEach(name => player.style.removeProperty(name));
      ['--reel-width', '--reel-height'].forEach(name => stage.style.removeProperty(name));
      if (player.parentElement !== origin) origin.append(player);
      playback();
      return;
    }
    if (player.parentElement !== stage) stage.append(player);
    stage.dataset.enhanced = '';
    const base = stage.getBoundingClientRect();
    const rect = origin.getBoundingClientRect();
    const availableHeight = Math.max(180, innerHeight - 24);
    const width = reduced.matches ? rect.width : Math.min(document.documentElement.clientWidth, availableHeight * 16 / 9);
    const height = width * 9 / 16;
    stage.style.setProperty('--reel-width', `${width}px`);
    stage.style.setProperty('--reel-height', `${height}px`);
    const destination = runway.getBoundingClientRect();
    const originalPageY = rect.top + scrollY;
    const destinationPageY = destination.top + scrollY + 40;
    const viewportTop = Math.max(12, (innerHeight - height) / 2);
    const start = Math.max(0, originalPageY - innerHeight * .7);
    geometry = {
      ox: rect.left - base.left,
      oy: rect.top - base.top,
      tx: (base.width - width) / 2,
      ty: reduced.matches ? rect.top - base.top : destination.top - base.top + 40,
      start,
      end: Math.max(start + innerHeight * .45, destinationPageY - viewportTop),
      startScale: rect.width / width
    };
    lastProgress = -1;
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

/* Маршрут проекта. Квадраты собираются по ходу прокрутки в обе стороны. */
(() => {
  'use strict';
  const list = document.querySelector('#process .project-process');
  if (!list || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 960px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const steps = [...list.children];
  const paths = [...list.querySelectorAll('.process-path')].map(box => {
    const canvas = document.createElement('canvas');
    return { box, canvas, pen: canvas.getContext('2d') };
  });
  if (paths.some(path => !path.pen)) return;

  // Тот же рисунок 5×7, что у дат в «Истории компании». Сам номер остаётся текстом.
  const digits = [
    [14,17,17,17,17,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
    [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30], [14,16,16,30,17,17,14],
    [31,1,1,2,4,8,8], [14,17,17,14,17,17,14], [14,17,17,15,1,1,14]
  ];
  function drawNumber(number) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 13 7');
    svg.setAttribute('aria-hidden', 'true');
    let ink = 'M12 6h.88v.88H12Z';
    let paper = '';
    for (const [index, value] of [...number.textContent.slice(0, 2)].entries()) {
      digits[value].forEach((bits, row) => {
        for (let col = 0; col < 5; col++) {
          const cell = 'M' + (index * 6 + col) + ' ' + row + 'h.86v.86h-.86Z';
          if (bits & (16 >> col)) ink += cell;
          else paper += cell;
        }
      });
    }
    svg.innerHTML = '<path fill="#eeeae8" d="' + paper + '"/><path d="' + ink + '"/>';
    number.append(svg);
  }

  // Фиксируем разлёт при расчёте сетки, чтобы те же пиксели двигались и на обратном пути.
  function random(seed) {
    const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // У номеров волна сужается. Её контур, плотность и цвет задаются на сетке
  // до начала анимации. На телефоне длинная ось идёт вдоль текста.
  function artwork(columns, rows, index, add) {
    const desktop = wide.matches;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = (col + .5) / columns;
        const y = (row + .5) / rows;
        if (desktop && (x < .04 || x > .96)) continue;
        const t = desktop ? (x - .04) / .92 : y;
        const arc = Math.sin(Math.PI * t);
        const twist = Math.sin(t * Math.PI * 2.6 + index * 1.4);
        const center = desktop
          ? .008 + .984 * t + .074 * Math.sin(2 * Math.PI * t)
          : .8 - .37 * Math.pow(arc, .7);
        const radius = desktop ? .075 + .22 * arc : .16 + .27 * arc;
        const offset = ((desktop ? y : x) - center) / radius - .28 * twist * arc;
        if (Math.abs(offset) >= 1) continue;

        const crest = Math.cos(Math.PI * (t * 3 + offset * 1.32) + index);
        const density = (1 - offset * offset) * (.78 + .22 * crest);
        const tone = clamp(.49 + .32 * crest + .19 * offset);
        add(col, row, t, .18 + .68 * density, tone);
      }
    }
  }

  const shades = ['#b73212', '#dc3e0d', '#ed4e0b', '#f45b16', '#ff6317', '#ff7e31', '#ffa35d'];

  function prepare(path, rect, index) {
    const { canvas } = path;
    const scale = 2;
    const width = Math.round(rect.width * scale);
    const height = Math.round(rect.height * scale);
    if (path.cells && canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    // Целый шаг сохраняет зазоры между соседними квадратами.
    const pitch = scale * Math.max(3, Math.round(rect.width / (wide.matches ? 50 : 12)));
    const columns = Math.floor(width / pitch);
    const rows = Math.floor(height / pitch);
    const cells = [];
    artwork(columns, rows, index, (i, j, t, size, tone) => {
      const seed = i + j * columns + 723 * index;
      const x = (i + .5) * pitch + (width % pitch) / 2;
      const y = (j + .5) * pitch + (height % pitch) / 2;
      cells.push({
        x, y,
        dx: (width * random(seed) - x) * .86,
        dy: (height * random(seed + 143) - y) * .91,
        delay: t * .31 + random(seed + 290) * .13,
        size: Math.max(1, Math.round(size * pitch)),
        color: shades[Math.round(tone * (shades.length - 1))]
      });
    });
    path.cells = cells;
    path.progress = -1;
  }

  function draw(path, progress) {
    if (path.progress === progress) return;
    path.progress = progress;
    const { canvas, pen, cells } = path;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    for (const cell of cells) {
      const t = clamp((progress - cell.delay) / .56);
      if (t === 0) {
        const dot = Math.max(1, Math.round(cell.size * .42));
        pen.globalAlpha = 1;
        pen.fillStyle = '#e8e5e0';
        pen.fillRect(Math.round(cell.x - dot / 2), Math.round(cell.y - dot / 2), dot, dot);
        continue;
      }
      const flight = (1 - t) ** 2;
      const side = Math.max(1, Math.round(cell.size * (1 - .56 * flight)));
      pen.globalAlpha = Math.min(1, t * 3);
      pen.fillStyle = cell.color;
      pen.fillRect(Math.round(cell.x + cell.dx * flight - side / 2),
        Math.round(cell.y + cell.dy * flight - side / 2), side, side);
    }
    if (!canvas.isConnected) path.box.prepend(canvas);
  }

  let visible = false;
  let frame = 0;
  let previousTime;
  let resize = true;

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const rects = paths.map(path => path.box.getBoundingClientRect());
    if (resize) {
      paths.forEach((path, i) => prepare(path, rects[i], i));
      resize = false;
    }
    const dt = Math.min(40, now - previousTime || 16);
    previousTime = now;
    let moving = false;
    paths.forEach((path, i) => {
      const { top, height, bottom } = rects[i];
      // На границе экрана небольшой запас защищает от дрожания при смене направления.
      path.reached = reduced.matches || top + height * .6 < innerHeight * (path.reached ? .86 : .80);
      const goal = path.reached ? 1 : 0;
      if (reduced.matches || bottom <= 0 || top >= innerHeight) path.phase = goal;
      path.phase ??= 0;
      if (path.phase !== goal) {
        // Соседний участок стартует с небольшим сдвигом. Начатая сборка доходит до конца
        // самостоятельно, даже когда прокрутка остановилась.
        const ready = goal ? !i || paths[i - 1].phase >= .27 : (paths[i + 1]?.phase ?? 0) <= .73;
        if (ready) path.phase = clamp(path.phase + (goal ? 1 : -1) * dt / 640);
        if (path.phase !== goal) moving = true;
      }
      draw(path, path.phase);
    });

    steps.forEach((step, index) => {
      const arrival = index ? clamp((paths[index - 1].phase - .65) / .35) : 1;
      step.style.setProperty('--arrival', arrival.toFixed(3));
    });
    list.classList.toggle('is-tracing', !reduced.matches);
    if (moving) schedule();
  }

  function schedule() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function measure() {
    resize = true;
    schedule();
  }

  list.querySelectorAll('.process-number').forEach(drawNumber);
  new IntersectionObserver(entries => {
    // При загрузке по якорю в одной пачке бывают положения до и после перехода.
    visible = entries.at(-1).isIntersecting;
    schedule();
  }, { rootMargin: '120px 0px' }).observe(list);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(list);
  reduced.addEventListener('change', () => {
    previousTime = undefined;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pageshow', measure);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', () => { if (!reduced.matches) schedule(); }, { passive: true });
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

  // Match the existing A1 arrow path without affecting the other link icons.
  root.querySelectorAll('a').forEach(link => {
    const path = link.querySelector(':scope > svg > path');
    if (path?.getAttribute('d')?.replace(/\s/g, '') !== 'M519195M65h13v13') return;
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

  function preferenceChanged() {
    cancelAll();
    root.dataset.a1DelightMotion = reduced.matches ? 'reduced' : 'full';
  }

  reduced.addEventListener('change', preferenceChanged);
  window.addEventListener('blur', cancelAll);
  window.addEventListener('pagehide', cancelAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAll(); });
  root.dataset.a1Delight = 'ready';
  root.dataset.a1DelightMotion = reduced.matches ? 'reduced' : 'full';
})();

/* system-route-motion */
(() => {
  const section = document.querySelector('.system-route-motion');
  if (!section || !('IntersectionObserver' in window)) return;

  const route = section.querySelector('.route-flow');
  if (!route) return;
  const steps = [...route.querySelectorAll('.route-stage')];
  if (!steps.length) return;
  const revealOnce = section.classList.contains('system-route-reveal');
  const softReveal = revealOnce && document.body.dataset.motionTempo === 'soft';
  const readingFirst = softReveal && section.hasAttribute('data-route-reading-first');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const horizontal = matchMedia('(min-width: 1100px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const progressBetween = (position, start, end) => clamp((start - position) / (start - end));
  const easeReveal = progress => (progress * (2 - progress)).toFixed(4);
  const readingGoal = (position, desktop) => desktop
    ? Math.max(.44, Math.min(1, position))
    : Math.min(1, position);
  const lines = [...route.querySelectorAll('.route-connector')].map(track => {
    const draw = track.cloneNode(true);
    // Each pair uses the original marker definition, so SVG IDs remain unique.
    draw.querySelector('defs')?.remove();
    draw.classList.add('route-connector--draw');
    track.after(draw);
    return { track, draw, progress: 0 };
  });

  let visible = false;
  let frame = 0;
  let finished = false;
  let settled = false;
  let readingPosition = 1;
  let readingFrameTime = null;
  let readingEdge = null;

  function advanceReadingPosition(position, desktop, skipped, now) {
    const target = readingGoal(position, desktop);
    if (skipped) {
      readingPosition = target;
      readingFrameTime = null;
      return false;
    }

    const elapsed = readingFrameTime === null ? 0 : Math.min(32, now - readingFrameTime);
    const maxLag = desktop ? .55 : .24;
    const rate = desktop ? .00046 : .00105;
    const ease = 1 - Math.exp(-elapsed / (desktop ? 110 : 85));
    // One shared position keeps arrows and stages in sequence in either direction.
    const distance = target - readingPosition;
    const travel = Math.min(Math.abs(distance), maxLag);
    const remaining = travel - Math.min(elapsed * rate, travel * ease);
    const catchingUp = remaining > .001;
    readingPosition = catchingUp ? target - Math.sign(distance) * remaining : target;
    readingFrameTime = catchingUp ? now : null;
    return catchingUp;
  }

  function paint(now = performance.now()) {
    frame = 0;
    if (reduced.matches || document.hidden) return;

    const desktop = horizontal.matches;
    const viewport = window.innerHeight;
    const { top: routeTop, bottom: routeBottom } = route.getBoundingClientRect();
    const routePosition = routeTop / viewport;
    const passedRoute = softReveal && routeBottom <= 0;
    const beforeRoute = routeTop >= viewport;
    if (readingFirst) {
      const edge = passedRoute ? 'past' : beforeRoute ? 'before' : null;
      if (edge && edge === readingEdge) return;
      readingEdge = edge;
    } else if (softReveal) {
      if (finished && !passedRoute) return;
      if (beforeRoute && section.hasAttribute('data-route-reveal-ready')) return;
    }

    let start = viewport * .88;
    let travel = viewport * .69;
    const sectionTop = revealOnce ? section.getBoundingClientRect().top : 0;
    if (desktop && revealOnce && !readingFirst) {
      start = Math.min(start, routeTop - sectionTop + 24);
      const end = softReveal
        ? Math.min(viewport * .105, start * .43)
        : Math.min(viewport * .13, start * .45);
      travel = Math.max(softReveal ? 1 : 120, start - end);
    }
    const total = (start - routeTop) / travel;
    const readingLine = softReveal
      ? Math.min(viewport * .76, routeTop - sectionTop + 32 + Math.max(0, -sectionTop) * .35)
      : viewport * .76;
    const skippedReading = passedRoute || beforeRoute;
    const catchingUp = readingFirst && advanceReadingPosition(routePosition, desktop, skippedReading, now);
    const revealOffset = readingPosition - routePosition;
    const stagePositions = readingFirst
      ? steps.map(step => desktop ? readingPosition : step.getBoundingClientRect().top / viewport + revealOffset)
      : [];
    const values = lines.map(({ track }, index) => {
      if (passedRoute) return 1;
      if (readingFirst) {
        if (!desktop) return progressBetween(stagePositions[index + 1] ?? readingPosition, .90, .53);
        const arrowStart = .91 - .12 * index;
        return progressBetween(readingPosition, arrowStart, arrowStart - .21);
      }
      if (desktop) return clamp(total * lines.length - index);
      const { top, height } = track.getBoundingClientRect();
      return clamp((readingLine - top) / Math.max(1, height));
    });

    if (readingFirst) {
      steps.forEach((step, index) => {
        const markerStart = desktop ? (index === 0 ? .99 : .96 - .12 * index) : .86;
        const copyEnd = desktop ? markerStart - .15 : .47;
        const position = stagePositions[index];
        const markerValue = passedRoute ? 1 : progressBetween(position, markerStart, markerStart - .08);
        const copyValue = passedRoute ? 1 : progressBetween(position, markerStart - .04, copyEnd);
        step.style.setProperty('--route-marker-reveal', easeReveal(markerValue));
        step.style.setProperty('--route-copy-reveal', easeReveal(copyValue));
        step.toggleAttribute('data-reached', markerValue > 0);
      });
    } else {
      steps[0].setAttribute('data-reached', '');
    }
    if (passedRoute && !readingFirst) {
      settled = true;
      section.setAttribute('data-route-settled', '');
    }
    const revealAt = softReveal ? .88 : 1;
    lines.forEach((line, index) => {
      const { draw } = line;
      const value = revealOnce && !readingFirst ? Math.max(line.progress, values[index]) : values[index];
      line.progress = value;
      draw.style.setProperty('--route-drawn', value.toFixed(4));
      draw.toggleAttribute('data-drawn', value >= 1);
      const step = steps[index + 1];
      if (!readingFirst && step && (!revealOnce || value >= revealAt)) {
        step.toggleAttribute('data-reached', value >= revealAt);
      }
    });
    section.setAttribute('data-route-motion', '');
    if (revealOnce) section.setAttribute('data-route-reveal-ready', '');
    if (softReveal && !readingFirst) finished = lines.every(line => line.progress >= 1);
    if (catchingUp) schedule();
  }

  function schedule() {
    // A fast scroll may leave the viewport before the last intersection sample.
    const needsPaint = softReveal ? !settled : visible;
    if (needsPaint && !reduced.matches && !document.hidden && !frame) {
      frame = requestAnimationFrame(paint);
    }
  }

  function syncMotionPreference() {
    if (reduced.matches) {
      section.removeAttribute('data-route-motion');
      readingFrameTime = null;
      readingEdge = null;
      if (revealOnce) {
        section.removeAttribute('data-route-reveal-ready');
        // Static mode exposes every stage. One-shot routes retain their completion.
        steps.forEach(step => step.setAttribute('data-reached', ''));
        lines.forEach(line => { line.progress = 1; });
      }
    } else if (revealOnce) paint();
    else schedule();
  }

  reduced.addEventListener('change', syncMotionPreference);
  horizontal.addEventListener('change', () => {
    const position = route.getBoundingClientRect().top / window.innerHeight;
    readingPosition = readingGoal(position, horizontal.matches);
    readingFrameTime = null;
    readingEdge = null;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('scroll', schedule, { passive: true });
  if (softReveal) window.addEventListener('pageshow', schedule);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible || softReveal) schedule();
  }).observe(route);

  if (revealOnce) syncMotionPreference();
})();

/* system-assembly */
(() => {
  const scene = document.querySelector('.system-assembly-scene');
  if (!scene || !('IntersectionObserver' in window)) return;

  const connectedCycle = scene.dataset.assembly === 'connected-cycle';
  const scrollCycle = connectedCycle || scene.dataset.assembly === 'scroll-cycle';
  const motion = scrollCycle
    ? matchMedia('(prefers-reduced-motion: no-preference)')
    : matchMedia('(min-width: 1000px) and (prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let visible = false;
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentX = 0;
  let currentY = 0;
  let cycleAssembly = scrollCycle && scene.getBoundingClientRect().top >= innerHeight ? 0 : null;
  let previousAssemblyFrame = null;

  function paint(now) {
    frame = 0;
    if (!visible || !motion.matches || document.hidden) return;

    const bounds = scene.getBoundingClientRect();
    const start = scrollCycle ? .94 : .83;
    const distance = connectedCycle
      ? Math.min(440, Math.max(225, innerHeight * .43))
      : (scrollCycle ? Math.min(300, Math.max(140, innerHeight * .31)) : innerHeight * .61);
    const progress = clamp((innerHeight * start - bounds.top) / distance);
    const eased = scrollCycle && !connectedCycle
      ? 1 - (1 - progress) ** 1.65
      : progress * progress * (3 - 2 * progress);
    let assembly = eased;
    if (scrollCycle) {
      // Fast wheel jumps are still seen as motion, while slow scrolling stays proportional.
      const elapsed = previousAssemblyFrame === null ? 16 : Math.min(now - previousAssemblyFrame, 48);
      cycleAssembly ??= eased;
      const settling = connectedCycle ? 96 : 44;
      cycleAssembly += (eased - cycleAssembly) * (1 - Math.exp(-elapsed / settling));
      if (Math.abs(eased - cycleAssembly) < .006) cycleAssembly = eased;
      previousAssemblyFrame = now;
      assembly = cycleAssembly;
    }
    currentX += (pointerX - currentX) * .17;
    currentY += (pointerY - currentY) * .17;

    scene.style.setProperty('--assembled', assembly.toFixed(4));
    scene.style.setProperty('--angle-x', `${(currentY * -7).toFixed(2)}deg`);
    scene.style.setProperty('--angle-y', `${(currentX * 10).toFixed(2)}deg`);
    scene.style.setProperty('--pointer-x', currentX.toFixed(3));
    scene.style.setProperty('--pointer-y', currentY.toFixed(3));
    if (scrollCycle && assembly >= .87 && !scene.hasAttribute('data-cycle-play')) {
      scene.setAttribute('data-cycle-play', '');
    } else if (scrollCycle && assembly <= .09 && scene.hasAttribute('data-cycle-play')) {
      scene.removeAttribute('data-cycle-play');
    }
    const pointerMoving = Math.abs(currentX - pointerX) + Math.abs(currentY - pointerY) > .004;
    if (pointerMoving || assembly !== eased) schedule();
  }

  function schedule() {
    if (visible && motion.matches && !document.hidden && !frame) frame = requestAnimationFrame(paint);
  }

  function release() {
    pointerX = 0;
    pointerY = 0;
    schedule();
  }

  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousAssemblyFrame = null;
    pointerX = pointerY = currentX = currentY = 0;
    scene.style.removeProperty('--angle-x');
    scene.style.removeProperty('--angle-y');
    scene.style.removeProperty('--pointer-x');
    scene.style.removeProperty('--pointer-y');
    if (!motion.matches) {
      scene.style.removeProperty('--assembled');
      cycleAssembly = null;
    }
    schedule();
  }

  scene.addEventListener('pointermove', event => {
    if (!motion.matches || !pointer.matches || event.pointerType === 'touch') return;
    const bounds = scene.getBoundingClientRect();
    pointerX = clamp((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointerY = clamp((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    schedule();
  }, { passive: true });
  scene.addEventListener('pointerleave', release);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener('change', reset);
  pointer.addEventListener('change', release);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else reset();
  }, { rootMargin: scrollCycle ? '0px 0px 96px 0px' : '0px' }).observe(scene);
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
