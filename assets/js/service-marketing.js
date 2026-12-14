(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;

  // В длинном примере можно вернуться к любой сцене. Управление остальных роликов прежнее.
  function initPlayback() {
    const bar = document.querySelector('.sc-playback');
    if (!bar) return;
    const film = bar.closest('.service-reel').querySelector('video');
    const input = bar.querySelector('input');
    const elapsed = bar.querySelector('[data-elapsed]');
    const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    const show = t => {
      const time = clock(t);
      input.value = Math.floor(t);
      input.style.setProperty('--played', (100 * t / input.max) + '%');
      elapsed.textContent = time;
      input.setAttribute('aria-valuetext', time + ' из ' + clock(input.max));
    };
    bar.hidden = false;
    const sync = () => show(film.currentTime);
    film.addEventListener('timeupdate', sync);
    film.addEventListener('seeked', sync);
    input.addEventListener('input', () => {
      const time = input.valueAsNumber;
      if (!film.readyState) film.preload = 'auto';
      film.currentTime = time;
      show(time);
    });
    film.addEventListener('error', () => { bar.hidden = true; film.controls = true; });
  }

  // Одна линия чтения для вертикальных этапов и горизонтальной схемы диагностики.
  function initReadingPaths() {
    const paths = [...document.querySelectorAll('[data-reading-path]')].map(root => ({
      root, steps: [...root.children].map(item => ({
        item, pin: item.querySelector('.sc-pin'), line: item.querySelector('.sc-connector')
      }))
    }));
    if (!paths.length) return;
    const visible = new Set();
    const clamp = n => Math.max(0, Math.min(n, 1));
    let frame = 0;

    function paint({root, steps}) {
      const marks = steps.map(step => step.pin.getBoundingClientRect());
      const first = marks[0];
      const across = marks.length > 1 && Math.abs(marks[1].top - first.top) < 2;
      const position = across
        ? clamp((innerHeight * .84 - first.top) / (innerHeight * .39)) * (steps.length - 1)
        : Math.min(innerHeight * .49, 480);
      let current = 0;
      const fills = marks.map((pin, i) => {
        if (across ? position >= i : position >= pin.top + pin.height / 2) current = i;
        if (across) return clamp(position - i);
        const next = marks[i + 1];
        return next ? clamp((position - pin.bottom) / Math.max(1, next.top - pin.bottom)) : 1;
      });
      steps.forEach(({item, line}, i) => {
        item.toggleAttribute('data-reached', i <= current);
        item.toggleAttribute('data-current', i === current);
        line.style.setProperty('--unfilled', ((1 - fills[i]) * 100).toFixed(2) + '%');
      });
    }
    function update() {
      frame = 0;
      if (document.hidden || reduced.matches) return;
      visible.forEach(paint);
    }
    const schedule = () => {
      if (visible.size && !reduced.matches && !frame) frame = requestAnimationFrame(update);
    };
    const reset = () => {
      // Задаём геометрию до входа в кадр, чтобы при прокрутке не прыгали нижние разделы.
      paths.forEach(({root}) => root.toggleAttribute('data-tracking', !reduced.matches));
      if (!reduced.matches) paths.forEach(paint);
    };
    if (canObserve) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const path = paths.find(p => p.root === entry.target);
          if (entry.isIntersecting) visible.add(path);
          else visible.delete(path);
        });
        schedule();
      }, {rootMargin: '120px 0px'});
      paths.forEach(({root}) => observer.observe(root));
    } else paths.forEach(path => visible.add(path));
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});
    document.addEventListener('toggle', schedule, true);
    document.addEventListener('visibilitychange', schedule);
    reduced.addEventListener('change', reset);
    document.fonts?.ready.then(schedule);
    reset();
  }

  initPlayback();
  initReadingPaths();
})();
