/* Страницы услуг. Общие для сайта кейсы, галереи и заголовки подключаются отдельно. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;

  function initMedia() {
    const players = new Map();
    const connection = navigator.connection;
    // На телефоне завязка сюжета не должна пройти, пока виден только верх ролика.
    const startThreshold = .4;
    const filmThreshold = .85;
    const pauseThreshold = .1;
    let autoplay = !reduced.matches && !connection?.saveData;
    const observer = canObserve && new IntersectionObserver(entries => {
      for (const entry of entries) {
        const state = players.get(entry.target);
        state.visible = entry.intersectionRatio >= pauseThreshold;
        state.ready = entry.intersectionRatio >= state.threshold;
        state.sync();
      }
    }, {threshold: [pauseThreshold, startThreshold, filmThreshold]});

    function register(container, example) {
      if (!container) return;
      const film = container.querySelector('video');
      const control = example ? container : container.querySelector('.showreel-control');
      const title = control?.dataset.filmLabel || 'видео';
      const summaryStart = Number(film.dataset.summaryStart);
      const threshold = film.hasAttribute('data-wait-for-view') ? filmThreshold : startThreshold;
      const state = { film, visible: !canObserve, ready: false, threshold, sync };
      // Автопауза при уходе с экрана не отменяет выбор зрителя.
      let manualPause = false;
      let pending;

      function update() {
        if (!control) return;
        const action = film.ended ? 'Повторить' : film.paused ? 'Воспроизвести' : 'Приостановить';
        const label = action + ' ' + title;
        control.setAttribute('aria-label', label);
        if (!example) {
          control.toggleAttribute('data-playing', !film.paused);
          control.title = label;
        }
      }

      function play() {
        film.play().catch(update);
      }

      function sync() {
        clearTimeout(pending);
        if (document.hidden || !state.visible) return film.pause();
        if (!autoplay || !state.ready || !film.paused || film.ended || manualPause || film.error) return;
        // При быстрой прокрутке мимо примера ограничиваемся постером.
        if (example && !film.readyState) pending = setTimeout(play, 180);
        else play();
      }

      // Зацикленные примеры без кнопок тоже ставим на паузу за пределами экрана.
      players.set(container, state);
      if (canObserve) observer.observe(container);
      if (!control) return;
      if (example) {
        control.setAttribute('role', 'button');
        control.addEventListener('keydown', event => {
          if (event.key !== ' ') return;
          event.preventDefault();
          if (!event.repeat) control.click();
        });
        if (Number.isFinite(summaryStart)) {
          const caption = () => control.toggleAttribute('data-summary-visible', film.currentTime >= summaryStart);
          for (const event of ['timeupdate', 'seeked', 'play', 'ended']) film.addEventListener(event, caption);
        }
      } else {
        film.controls = false;
        control.hidden = false;
        film.addEventListener('error', () => { control.hidden = true; });
      }
      control.addEventListener('click', event => {
        if (example && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || film.error)) return;
        event.preventDefault();
        clearTimeout(pending);
        manualPause = !film.paused;
        if (manualPause) film.pause();
        else play();
      });
      for (const event of ['play', 'pause', 'ended']) film.addEventListener(event, update);
      update();
    }

    register(document.querySelector('.service-reel'), false);
    register(document.querySelector('.demand-film'), true);
    const sync = () => players.forEach(state => state.sync());
    function preferenceChanged() {
      const allowed = !reduced.matches && !connection?.saveData;
      if (allowed === autoplay) return;
      autoplay = allowed;
      if (!autoplay) players.forEach(({film}) => film.pause());
      sync();
    }
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', preferenceChanged);
    connection?.addEventListener?.('change', preferenceChanged);
  }

  function initEntrance() {
    if (reduced.matches) return;
    if (scrollY < 40 && Element.prototype.animate) {
      document.querySelectorAll('.service-opening .hero-statement .type-line').forEach((line, index) => {
        line.animate(
          [{ opacity: .45, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 560, delay: index * 48, easing: 'cubic-bezier(.16,1,.3,1)' }
        );
      });
    }
  }

  function initListener() {
    const head = document.querySelector('.service-listener');
    if (!head) return;
    const eyes = head.querySelector('span');
    const area = head.closest('.service-opening');
    const active = matchMedia('(min-width: 1000px) and (hover: hover) and (prefers-reduced-motion: no-preference)');
    function rest() {
      eyes.style.removeProperty('--gaze-x');
      eyes.style.removeProperty('--gaze-y');
    }
    area.addEventListener('pointermove', event => {
      if (!active.matches || event.pointerType === 'touch') return;
      const box = head.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      const distance = Math.max(140, Math.hypot(x, y));
      eyes.style.setProperty('--gaze-x', x / distance);
      eyes.style.setProperty('--gaze-y', y / distance);
    }, {passive: true});
    area.addEventListener('pointerleave', rest);
    active.addEventListener('change', rest);
  }

  function initIndex() {
    const index = document.querySelector('[data-section-index]');
    if (!index) return;
    const header = document.querySelector('.site-header');
    const opening = document.querySelector('.service-opening');
    const track = index.querySelector('#service-index-links');
    const button = index.querySelector('button[aria-controls]');
    const caption = button.querySelector('span');
    const pageName = caption.textContent;
    const compact = matchMedia('(max-width: 960px)');
    const links = [...track.querySelectorAll('a[href^="#"]')];
    const headings = links.map(link => document.getElementById(link.hash.slice(1)));
    const sections = headings.map(heading => heading.closest('[data-source-section]'));
    let offsets = [];
    let headerHeight = 0;
    let indexHeight = 0;
    let guide = 0;
    let current = -1;
    let destination = null;
    let frame = 0;

    function update() {
      frame = 0;
      const line = scrollY + guide;
      const active = destination ?? offsets.findIndex(bounds => bounds.top <= line && line < bounds.bottom);
      if (active === current) return;
      if (current >= 0) links[current].removeAttribute('aria-current');
      current = active;
      caption.textContent = current < 0 ? pageName : links[current].textContent;
      if (current < 0) return;
      const link = links[current];
      link.setAttribute('aria-current', 'location');
      if (!compact.matches && track.scrollWidth > track.clientWidth && !track.matches(':focus-within')) {
        const delta = link.getBoundingClientRect().left - track.getBoundingClientRect().left;
        if (delta < 0 || delta + link.offsetWidth > track.clientWidth) {
          track.scrollBy({left: delta - (track.clientWidth - link.offsetWidth) / 2, behavior: 'instant'});
        }
      }
    }
    function measure() {
      // Двухрядная шапка меняет высоту первого экрана и координаты всех якорей.
      if (header && opening && header.offsetHeight !== headerHeight) {
        headerHeight = header.offsetHeight;
        opening.style.setProperty('--service-header-height', headerHeight + 'px');
      }
      if (opening && index.offsetHeight !== indexHeight) {
        indexHeight = index.offsetHeight;
        opening.style.setProperty('--service-index-height', indexHeight + 'px');
      }
      guide = indexHeight + Math.min(150, innerHeight * .22);
      offsets = sections.map(section => {
        const rect = section.getBoundingClientRect();
        return {top: rect.top + scrollY, bottom: rect.bottom + scrollY};
      });
      update();
    }
    function revealTarget() {
      if (!location.hash) return;
      const target = document.getElementById(location.hash.slice(1));
      const fold = target?.closest('details');
      if (fold && !fold.open) fold.open = true;
    }
    function setMenu(open) {
      button.setAttribute('aria-expanded', String(open));
    }
    function layout() {
      const focusWasInMenu = track.contains(document.activeElement);
      button.hidden = !compact.matches;
      index.toggleAttribute('data-compact', compact.matches);
      setMenu(false);
      if (compact.matches && focusWasInMenu) button.focus({preventScroll:true});
      measure();
    }
    button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
    track.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || !compact.matches || event.defaultPrevented || event.button ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      setMenu(false);
      const target = document.getElementById(link.hash.slice(1));
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll:true});
    });
    index.addEventListener('keydown', event => {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setMenu(false); button.focus({preventScroll:true});
      }
    });
    document.addEventListener('pointerdown', event => {
      if (!index.contains(event.target)) setMenu(false);
    }, {passive:true});
    // Пока страница движется, в меню виден выбранный пункт без перебора остальных.
    document.addEventListener('a1:anchor', ({detail: target}) => {
      destination = target ? sections.indexOf(target.closest('[data-source-section]')) : null;
      if (target?.matches(':target')) revealTarget();
      const from = links[current];
      const to = links[destination];
      const slide = !compact.matches && from && to && from !== to;
      if (slide) {
        const shift = from.offsetLeft - to.offsetLeft;
        const scale = from.offsetWidth / to.offsetWidth;
        track.style.setProperty('--index-from', `translateX(${shift}px) scaleX(${scale})`);
      } else {
        track.style.removeProperty('--index-from');
      }
      track.toggleAttribute('data-sliding', Boolean(slide));
      update();
    });
    index.addEventListener('focusout', event => { if (!index.contains(event.relatedTarget)) setMenu(false); });
    compact.addEventListener('change', layout);
    layout();
    revealTarget();
    // Не даём закреплённому меню накрыть начальный якорь, когда во время
    // загрузки меняются размеры блоков выше него. Управление всегда у читателя.
    const initialTarget = compact.matches && location.hash
      ? document.getElementById(location.hash.slice(1)) : null;
    if (initialTarget?.closest('#faq, #reviews')) {
      const arrival = new AbortController();
      const {signal} = arrival;
      const stop = () => arrival.abort();
      const align = () => {
        if (signal.aborted || !compact.matches) return;
        const {top, bottom} = initialTarget.getBoundingClientRect();
        const edge = index.offsetHeight;
        if (bottom > 0 && top < edge + 8 && top > -edge) {
          initialTarget.scrollIntoView({block:'start', behavior:'instant'});
        }
      };
      for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'hashchange', 'pagehide']) {
        window.addEventListener(event, stop, {signal, passive:true});
      }
      window.addEventListener('scroll', align, {signal, passive:true});
      window.addEventListener('load', () => {
        Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(align));
        window.setTimeout(stop, 3500);
      }, {once:true, signal});
    }
    if ('ResizeObserver' in window) {
      const sizes = new ResizeObserver(measure);
      sizes.observe(index);
      if (header) sizes.observe(header);
      sizes.observe(document.querySelector('main'));
    }
    document.fonts?.ready.then(measure);
    addEventListener('resize', measure, { passive: true });
    addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
    addEventListener('hashchange', revealTarget);
  }

  // При прямом входе в раздел первый кадр раскладки ещё может показывать hero.
  // Наблюдаем видео после перехода к якорю, чтобы не загрузить лишний ролик.
  if (location.hash && document.readyState !== 'complete') {
    window.addEventListener('load', () => requestAnimationFrame(initMedia), {once: true});
  } else {
    initMedia();
  }
  initEntrance();
  initListener();
  initIndex();
})();
