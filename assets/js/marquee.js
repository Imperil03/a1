/* Повторяемый ряд логотипов. Разметка содержит только одну доступную копию списка. */
(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = [...document.querySelectorAll('[data-strip]')];
  if (!rows.length || !Element.prototype.animate) return;

  const controls = new Map();
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) controls.get(entry.target).visible(entry.isIntersecting);
  });

  function mount(row) {
    const viewport = row.querySelector('[data-strip-viewport]');
    const track = row.querySelector('[data-strip-track]');
    const original = track.firstElementChild;
    const toggle = row.querySelector('[data-strip-toggle]');
    const reverse = row.dataset.strip === 'reverse';
    let visible = !observer;
    let hover = false;
    let paused = false;
    let animation;
    let distance = 0;
    let duration = 0;
    let width = 0;

    function offset() {
      return viewport.getBoundingClientRect().left - track.getBoundingClientRect().left;
    }

    function sync() {
      if (!animation) return;
      const manual = paused || viewport.matches(':focus-within');
      if (manual && !viewport.classList.contains('manual-track')) {
        const position = offset();
        animation.pause();
        animation.currentTime = reverse ? duration : 0;
        viewport.classList.add('manual-track');
        viewport.scrollLeft = Math.max(0, position);
      } else if (!manual && viewport.classList.contains('manual-track')) {
        const fraction = (viewport.scrollLeft % distance) / distance;
        viewport.scrollLeft = 0;
        viewport.classList.remove('manual-track');
        animation.currentTime = (reverse ? 1 - fraction : fraction) * duration;
      }
      const play = visible && !document.hidden && !manual && !hover;
      if (play && animation.playState !== 'running') animation.play();
      if (!play && animation.playState !== 'paused') animation.pause();
    }

    function copyList() {
      const copy = original.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      copy.querySelectorAll('a,button').forEach(node => { node.tabIndex = -1; });
      copy.querySelectorAll('img').forEach(image => { image.alt = ''; image.loading = 'eager'; });
      track.append(copy);
    }

    function measure() {
      if (motion.matches) return;
      const size = original.getBoundingClientRect().width;
      if (!size || (animation && size === distance && width === viewport.clientWidth)) return;
      const progress = animation && distance ? (offset() % distance) / distance : 0;
      animation?.cancel();
      width = viewport.clientWidth;
      distance = size;
      duration = (Number(row.dataset.seconds) || distance / 50) * 1000;
      const length = 1 + Math.max(1, Math.ceil(width / size));
      while (track.children.length < length) copyList();
      while (track.children.length > length) track.lastElementChild.remove();
      viewport.scrollLeft = 0;
      viewport.classList.remove('manual-track');
      const frames = ['translate3d(0,0,0)', 'translate3d(-' + size + 'px,0,0)'];
      animation = track.animate({transform: frames}, {
        duration, iterations: Infinity, direction: reverse ? 'reverse' : 'normal'
      });
      animation.currentTime = (reverse && progress ? 1 - progress : progress) * duration;
      sync();
    }

    function configure() {
      if (toggle) toggle.hidden = motion.matches;
      if (motion.matches) {
        animation?.cancel();
        animation = null;
        viewport.classList.remove('manual-track');
        row.removeAttribute('data-clients-enhanced');
        track.replaceChildren(original);
        if (!toggle) viewport.removeAttribute('tabindex');
        return;
      }
      row.setAttribute('data-clients-enhanced', '');
      viewport.tabIndex = 0;
      measure();
    }

    toggle?.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', (paused ? 'Продолжить' : 'Остановить') + ' движение ' + toggle.dataset.stripToggle);
      toggle.querySelector('[data-pause-icon]').toggleAttribute('hidden', paused);
      toggle.querySelector('[data-play-icon]').toggleAttribute('hidden', !paused);
      sync();
    });
    viewport.addEventListener('pointerenter', event => {
      hover = event.pointerType !== 'touch';
      sync();
    });
    viewport.addEventListener('pointerleave', () => { hover = false; sync(); });
    viewport.addEventListener('focusin', sync);
    viewport.addEventListener('focusout', () => queueMicrotask(sync));
    if ('ResizeObserver' in window) {
      const changes = new ResizeObserver(measure);
      changes.observe(viewport);
      changes.observe(original);
    } else window.addEventListener('resize', measure, { passive:true });
    configure();
    return { configure, sync, visible(value) { visible = value; sync(); } };
  }

  for (const row of rows) {
    controls.set(row, mount(row));
    if (observer) observer.observe(row);
  }
  document.addEventListener('visibilitychange', () => controls.forEach(row => row.sync()));
  motion.addEventListener('change', () => controls.forEach(row => row.configure()));
})();
