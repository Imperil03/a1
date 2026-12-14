/* Поток из поиска и появление иллюстраций при прокрутке. */
(() => {
  'use strict';

  // Все страницы и маршруты доступны без JavaScript. Этот слой добавляет
  // движение по кривым SVG и даёт выделить один источник трафика.
  function searchFlow(figure) {
    const map = figure.querySelector('.sc-flow__map');
    const sources = [...figure.querySelectorAll('button')];
    const compact = matchMedia('(max-width: 419px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const visitors = map.querySelectorAll('.sc-flow__visitors use');
    const pages = map.querySelector('.sc-flow__pages');
    const cards = ['catalog', 'services', 'pricing'].map(name => {
      const card = pages.querySelector('[data-page="' + name + '"]');
      const edge = document.createElementNS(map.namespaceURI, 'rect');
      for (const [key, value] of Object.entries({x: -107, y: -89.5, width: 214, height: 179, rx: 17,
        stroke: '#ff9e68', 'stroke-width': 3.5, opacity: 0})) edge.setAttribute(key, value);
      card.append(edge);
      return {card, edge};
    });
    const routes = [...map.querySelectorAll('.sc-flow__routes path')].map((path, i) => {
      const light = path.cloneNode(false);
      light.setAttribute('stroke', '#fffcfa');
      light.setAttribute('pathLength', '1');
      light.setAttribute('stroke-dasharray', '.16 1.1');
      path.parentNode.append(light);
      return {
        path, light, visitor: visitors[i], normal: path.getAttribute('d'),
        source: i < 2 ? 0 : 1, page: [0, 1, 1, 2][i],
        delay: [0, 1620, 840, 2290][i], still: [.24, .68, .25, .69][i]
      };
    });

    let picked = -1, preview = -1;
    let dx = 0, dy = 0, px = 0, py = 0;
    let visible = false, elapsed = 0, last = 0, frame;
    const clamp = value => Math.max(0, Math.min(1, value));

    function layout() {
      // На телефоне оставляем больше места между поисковиками и сайтом.
      const extra = compact.matches ? 40 : 0;
      map.setAttribute('viewBox', '0 0 640 ' + (520 + extra));
      pages.setAttribute('transform', 'translate(0 ' + extra + ')');
      for (const route of routes) {
        const curve = extra ? route.path.dataset.tall : route.normal;
        route.path.setAttribute('d', curve);
        route.light.setAttribute('d', curve);
      }
      for (const route of routes) route.length = route.path.getTotalLength();
      sync();
    }

    function draw(still) {
      const chosen = preview < 0 ? picked : preview;
      const pulse = [0, 0, 0];
      px += (dx - px) * .075;
      py += (dy - py) * .075;
      // Сначала читаем геометрию, затем применяем все трансформации одним проходом.
      const interval = chosen < 0 ? 3000 : 2200;
      for (const route of routes) {
        const age = elapsed - route.delay;
        const active = chosen < 0 || route.source === chosen;
        const phase = still ? route.still : clamp(((age + 2 * interval) % interval) / (interval * .79));
        route.phase = phase;
        route.shown = active && (still || age >= 0 || chosen >= 0);
        route.point = route.shown && phase < 1
          ? route.path.getPointAtLength(route.length * (.09 + .84 * phase))
          : null;
      }
      for (const {page, visitor, light, phase, shown, point} of routes) {
        if (point) visitor.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') scale(1.05)');
        visitor.style.opacity = point ? Math.min(1, phase * 10, (1 - phase) * 10) : 0;
        if (shown && !still) light.setAttribute('stroke-dashoffset', .16 - phase * 1.16);
        light.style.opacity = shown && !still ? .55 : 0;
        if (shown) {
          const arrival = still ? .55 : Math.sin(Math.PI * clamp((phase - .78) / .22));
          pulse[page] = Math.max(pulse[page], arrival);
        }
      }
      cards.forEach(({card, edge}, i) => {
        const depth = i === 1 ? 1 : -.47;
        const x = 112 + i * 208 + (still ? 0 : px * depth * 5);
        const y = (i === 1 ? 318 : 358) + (still ? 0 : 4 * Math.sin(elapsed * .0012 + i * 1.41) + py * depth * 4);
        const rotation = (i - 1) * 6 + (still ? 0 : px * 1.35);
        const scale = (i === 1 ? 1.06 : .91) * (1 + pulse[i] * .036);
        card.setAttribute('transform', `translate(${x} ${y}) rotate(${rotation}) scale(${scale})`);
        edge.style.opacity = pulse[i];
      });
    }

    function tick(now) {
      if (!last || now - last >= 1000 / 45) {
        if (last) elapsed += Math.min(now - last, 60);
        last = now;
        draw(false);
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      const animate = visible && !document.hidden && !reduced.matches;
      draw(!animate);
      if (animate) frame = requestAnimationFrame(tick);
    }

    function select(value) {
      preview = value;
      const chosen = preview < 0 ? picked : preview;
      sources.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(picked === i));
        button.classList.toggle('is-active', chosen === i);
      });
      for (const route of routes) {
        route.path.style.opacity = chosen < 0 || chosen === route.source ? .73 : .16;
      }
      cards.forEach(({card}, i) => {
        card.style.opacity = chosen >= 0 && i === 2 - 2 * chosen ? .6 : 1;
      });
      draw(reduced.matches || !visible);
    }

    sources.forEach((button, i) => {
      button.disabled = false;
      button.addEventListener('click', () => {
        picked = picked === i ? -1 : i;
        select(-1);
      });
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') select(i);
      });
      button.addEventListener('pointerleave', () => select(-1));
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) select(i);
      });
      button.addEventListener('blur', () => select(-1));
      button.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          picked = -1;
          select(-1);
        }
      });
    });
    figure.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const r = figure.getBoundingClientRect();
      dx = (event.clientX - r.left) / r.width * 2 - 1;
      dy = (event.clientY - r.top) / r.height * 2 - 1;
    });
    figure.addEventListener('pointerleave', () => { dx = dy = 0; });
    layout();
    compact.addEventListener('change', layout);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      }).observe(figure);
    }
  }

  // Примеры полностью читаются без движения. Анимация один раз при входе в экран.
  function initExamples() {
    const examples = document.querySelectorAll('[data-seo-reveal]');
    if (!examples.length || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < .18) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    }, {threshold: .18});
    examples.forEach(el => observer.observe(el));
  }

  document.querySelectorAll('[data-search-flow]').forEach(searchFlow);
  initExamples();
})();
