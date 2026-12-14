/* Поток из поиска и появление иллюстраций при прокрутке. */
(() => {
  'use strict';

  // При наведении и фокусе окно открывается временно, по нажатию остаётся открытым.
  function explain(tip) {
    const trigger = tip.querySelector('summary');
    const panel = tip.querySelector('.sc-seo-tip__body');
    const close = panel.querySelector('button');
    const menu = document.querySelector('[data-section-index]');
    let pinned = false, returning = false, timer;

    function position() {
      if (!tip.open) return;
      const rect = trigger.getBoundingClientRect();
      const above = rect.top - (menu?.offsetHeight || 0) - 20;
      const below = innerHeight - rect.bottom - 20;
      const down = above < panel.scrollHeight && below > above;
      tip.dataset.popup = down ? 'below' : 'above';
      tip.style.setProperty('--tip-height', Math.max(90, down ? below : above) + 'px');
    }
    function show() {
      clearTimeout(timer);
      if (!tip.open) {
        tip.open = true;
        panel.scrollTop = 0;
      }
      position();
    }
    function hide(restoreFocus = false) {
      clearTimeout(timer);
      pinned = false;
      tip.open = false;
      if (restoreFocus) {
        returning = true;
        trigger.focus({preventScroll: true});
        returning = false;
      }
    }

    tip.dataset.popup = 'above';
    close.hidden = false;
    tip.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') show();
    });
    tip.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse' || pinned) return;
      // Дать курсору пересечь зазор между заголовком и окном.
      timer = setTimeout(() => {
        if (!tip.matches(':hover, :focus-within') && !pinned) hide();
      }, 160);
    });
    trigger.addEventListener('focus', () => {
      if (!returning && trigger.matches(':focus-visible')) show();
    });
    trigger.addEventListener('click', event => {
      event.preventDefault();
      if (pinned) return hide();
      pinned = true;
      show();
    });
    close.addEventListener('click', () => hide(true));
    tip.addEventListener('focusout', event => {
      if (!tip.contains(event.relatedTarget)) hide();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && tip.open) hide(tip.contains(document.activeElement));
    });
    document.addEventListener('pointerdown', event => {
      if (tip.open && !tip.contains(event.target)) hide();
    });
    window.addEventListener('resize', position, {passive: true});
  }

  // Карточки остаются иллюстрацией. Только логотипы запускают персонажа.
  function searchFlow(figure) {
    const map = figure.querySelector('.sc-flow__map');
    const sources = [...figure.querySelectorAll('button')];
    const compact = matchMedia('(max-width: 419px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const visitors = map.querySelectorAll('.sc-flow__visitors use');
    const guest = map.querySelector('.sc-flow__guest');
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
      light.style.opacity = 0;
      path.parentNode.append(light);
      return {
        path, light, visitor: visitors[i], normal: path.getAttribute('d'),
        source: i < 2 ? 0 : 1, page: [0, 1, 1, 2][i],
        delay: [0, 1620, 840, 2290][i], still: [.24, .68, .25, .69][i]
      };
    });

    let flight = null, restTimer;
    let pointer = null, dx = 0, dy = 0, px = 0, py = 0;
    let visible = !('IntersectionObserver' in window);
    let elapsed = 0, last = 0, frame;
    const clamp = value => Math.max(0, Math.min(1, value));
    const ease = t => t * t * (3 - 2 * t);

    function land() {
      if (!flight) return;
      clearTimeout(restTimer);
      flight = null;
      guest.setAttribute('opacity', 0);
    }

    function fly(still) {
      const {route, start} = flight;
      const t = still ? .7 : (elapsed - start) / 1780;
      if (t >= 1) return land();
      const point = route.path.getPointAtLength(route.length * ease(clamp(t / .67)));
      const turn = (route.source ? 1 : -1) * Math.sin(t * Math.PI * 3) * 12;
      const peek = -23 * Math.sin(Math.PI * clamp((t - .6) / .34)) + 44 * ease(clamp((t - .88) / .12));
      const scale = .76 + .24 * ease(clamp(t / .32));
      guest.setAttribute('opacity', Math.min(1, t * 9, (1 - t) * 9));
      guest.setAttribute('transform', `translate(${point.x} ${point.y + peek}) rotate(${turn}) scale(${scale})`);
    }

    function layout() {
      // На телефоне оставляем больше места между поисковиками и сайтом.
      const extra = compact.matches ? 40 : 0;
      map.setAttribute('viewBox', '0 0 640 ' + (520 + extra));
      pages.setAttribute('transform', 'translate(0 ' + extra + ')');
      // Размер схемы нужен сразу для переходов по якорям, длины кривых — при показе.
      for (const route of routes) {
        const curve = extra ? route.path.dataset.tall : route.normal;
        route.path.setAttribute('d', curve);
        route.light.setAttribute('d', curve);
        route.length = null;
      }
      sync();
    }

    function draw(still) {
      const pulse = [0, 0, 0];
      if (pointer) {
        const r = figure.getBoundingClientRect();
        dx = (pointer.clientX - r.left) / r.width * 2 - 1;
        dy = (pointer.clientY - r.top) / r.height * 2 - 1;
        pointer = null;
      }
      px += (dx - px) * .075;
      py += (dy - py) * .075;
      // Сначала читаем геометрию, затем применяем все трансформации одним проходом.
      const interval = 3000;
      for (const route of routes) {
        route.length ??= route.path.getTotalLength();
        const age = elapsed - route.delay;
        const phase = still ? route.still : clamp(((age + 2 * interval) % interval) / (interval * .79));
        route.phase = phase;
        route.shown = route !== flight?.route && (still || age >= 0);
        route.point = route.shown && phase < 1
          ? route.path.getPointAtLength(route.length * (.09 + .84 * phase))
          : null;
      }
      if (flight) fly(still);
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
      land();
      pointer = null;
      last = 0;
      if (!visible || document.hidden) return;
      if (reduced.matches) draw(true);
      else frame = requestAnimationFrame(tick);
    }

    sources.forEach((button, i) => {
      const paths = routes.filter(route => route.source === i);
      if (i) paths.reverse();
      let next = 0;
      button.disabled = false;
      button.addEventListener('click', () => {
        land();
        flight = {route: paths[next], start: elapsed};
        next = (next + 1) % paths.length;
        if (reduced.matches) {
          draw(true);
          restTimer = setTimeout(() => {
            land();
            draw(true);
          }, 1300);
        }
      });
    });
    figure.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && !reduced.matches) pointer = event;
    });
    figure.addEventListener('pointerleave', () => { pointer = null; dx = dy = 0; });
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

  document.querySelectorAll('.sc-seo-tip').forEach(explain);
  document.querySelectorAll('[data-search-flow]').forEach(searchFlow);
  initExamples();
})();
