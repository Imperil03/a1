/* Интерактивные примеры для услуг. Без JS задачи читаются в обычных details. */
(() => {
  'use strict';

  function solutions(container) {
    const wide = matchMedia('screen and (min-width: 961px)');
    const folds = [...container.querySelectorAll('details')];
    const panels = folds.map(fold => fold.querySelector('.sc-solution'));
    const list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-orientation', 'vertical');
    list.setAttribute('aria-labelledby', container.getAttribute('aria-labelledby'));
    const openOnMobile = folds.some(fold => fold.open);
    let selected = Number(container.dataset.initialTab || 1) - 1;
    const tabs = folds.map((fold, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.id = panels[i].id + '-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[i].id);
      const summary = fold.querySelector('summary');
      const image = summary.querySelector('img');
      if (image) tab.append(image.cloneNode());
      tab.append(summary.textContent.trim());
      tab.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>');
      list.append(tab);
      tab.addEventListener('click', () => select(i));
      fold.addEventListener('toggle', () => {
        if (wide.matches || !fold.open) return;
        selected = i;
        if (!fold.hasAttribute('name')) return;
        // При закрытии предыдущего ответа выбранный заголовок может уйти под меню.
        requestAnimationFrame(() => {
          if (wide.matches || !fold.open) return;
          const bounds = fold.getBoundingClientRect();
          const menu = document.querySelector('[data-section-index]');
          if (bounds.top < (menu?.offsetHeight || 0) || bounds.bottom > innerHeight) {
            fold.scrollIntoView({block: 'start', behavior: 'instant'});
          }
        });
      });
      return tab;
    });

    function select(index) {
      selected = index;
      tabs.forEach((tab, i) => {
        const current = i === index;
        tab.tabIndex = current ? 0 : -1;
        tab.setAttribute('aria-selected', String(current));
        panels[i].setAttribute('aria-hidden', String(!current));
        panels[i].inert = !current;
        panels[i].tabIndex = current ? 0 : -1;
      });
    }

    list.addEventListener('keydown', event => {
      const next = {
        ArrowUp: (selected + tabs.length - 1) % tabs.length,
        ArrowDown: (selected + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });

    function layout() {
      const hadFocus = container.contains(document.activeElement);
      if (wide.matches) {
        panels.forEach((panel, i) => {
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tabs[i].id);
        });
        select(selected);
        container.replaceChildren(list, ...panels);
        if (hadFocus) tabs[selected].focus({preventScroll: true});
      } else if (list.isConnected) {
        panels.forEach((panel, i) => {
          for (const attr of ['role','aria-labelledby','aria-hidden','tabindex','inert']) panel.removeAttribute(attr);
          folds[i].append(panel);
          folds[i].open = openOnMobile && i === selected;
        });
        container.replaceChildren(...folds);
        if (hadFocus) folds[selected].querySelector('summary').focus({preventScroll: true});
      }
    }
    wide.addEventListener('change', layout);
    layout();
  }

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
        route.length = route.path.getTotalLength();
      }
      sync();
    }

    function draw(still) {
      const chosen = preview < 0 ? picked : preview;
      const pulse = [0, 0, 0];
      px += (dx - px) * .075;
      py += (dy - py) * .075;
      for (const {source, page, visitor, path, light, delay, length, still: position} of routes) {
        const active = chosen < 0 || source === chosen;
        const interval = chosen < 0 ? 3000 : 2200;
        const age = elapsed - delay;
        const phase = still ? position : clamp(((age + 2 * interval) % interval) / (interval * .79));
        const shown = active && (still || age >= 0 || chosen >= 0);
        const point = path.getPointAtLength(length * (.09 + .84 * phase));
        visitor.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') scale(1.05)');
        visitor.style.opacity = shown ? Math.min(1, phase * 10, (1 - phase) * 10) : 0;
        light.setAttribute('stroke-dashoffset', .16 - phase * 1.16);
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
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(figure);
    }
  }

  // Примеры полностью читаются без движения. Анимация один раз при входе в экран.
  function initExamples() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < .18) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    }, {threshold: .18});
    document.querySelectorAll('[data-seo-reveal]').forEach(el => observer.observe(el));
  }

  document.querySelectorAll('[data-search-flow]').forEach(searchFlow);
  initExamples();
  document.querySelectorAll('[data-needs]').forEach(solutions);
})();
