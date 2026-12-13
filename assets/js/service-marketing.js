(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;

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

  initReadingPaths();
})();
