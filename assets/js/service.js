/* Страницы услуг. Общие для сайта кейсы, галереи и заголовки подключаются отдельно. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;
  const exampleThreshold = .4;

  function initMedia() {
    const players = new Map();
    // На телефоне завязка сюжета не должна пройти, пока виден только верх ролика.
    const heroThreshold = document.querySelector('.service-reel video[data-wait-for-view]') ? .85 : 0;
    const observer = canObserve && new IntersectionObserver(entries => {
      for (const entry of entries) {
        const state = players.get(entry.target);
        state.visible = entry.isIntersecting;
        state.ready = entry.intersectionRatio >= state.threshold;
        state.sync();
      }
    }, {threshold: heroThreshold ? [0, exampleThreshold, heroThreshold] : [0, exampleThreshold]});

    function register(container, example) {
      if (!container) return;
      const film = container.querySelector('video');
      const control = example ? container : container.querySelector('.showreel-control');
      const title = control?.dataset.filmLabel || 'видео';
      const summaryStart = Number(film.dataset.summaryStart);
      const threshold = example || container.querySelector('.sc-playback') ? exampleThreshold : heroThreshold;
      const state = { visible: !canObserve, ready: false, threshold, sync };
      // Автопауза при уходе с экрана не отменяет выбор зрителя.
      let manualPause = false;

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

      function sync() {
        if (document.hidden || !state.visible) {
          film.pause();
        } else if (state.ready && film.paused && !film.ended && !manualPause &&
                   !reduced.matches && !navigator.connection?.saveData && !film.error) {
          film.play().catch(update);
        }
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
        initPlayback(container, film);
        film.addEventListener('error', () => { control.hidden = true; });
      }
      control.addEventListener('click', event => {
        if (example && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || film.error)) return;
        event.preventDefault();
        manualPause = !film.paused;
        if (manualPause) film.pause();
        else film.play().catch(update);
      });
      for (const event of ['play', 'pause', 'ended']) film.addEventListener(event, update);
      update();
    }

    register(document.querySelector('.service-reel'), false);
    register(document.querySelector('.demand-film'), true);
    document.addEventListener('visibilitychange', () => players.forEach(state => state.sync()));
    reduced.addEventListener('change', () => {
      for (const [container, state] of players) {
        if (reduced.matches) container.querySelector('video').pause();
        else state.sync();
      }
    });
  }

  // В длинном примере можно вернуться к любой сцене. Управление остальных роликов прежнее.
  function initPlayback(container, film) {
    const bar = container.querySelector('.sc-playback');
    if (!bar) return;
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
    if (!canObserve) return;
    const reveal = new IntersectionObserver(entries => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const row = entry.target;
        reveal.unobserve(row);
        row.style.setProperty('--demand-delay', delay + 'ms');
        row.dataset.demandReveal = 'shown';
        delay += 75;
      }
    }, { threshold: .05 });
    document.querySelectorAll('.demand-decision').forEach(row => {
      if (row.getBoundingClientRect().top < innerHeight) return;
      row.dataset.demandReveal = 'pending';
      reveal.observe(row);
    });
  }

  function initIndex() {
    const index = document.querySelector('[data-section-index]');
    if (!index) return;
    const track = index.querySelector('#service-index-links');
    const button = index.querySelector('button[aria-controls]');
    const caption = button.querySelector('span');
    const pageName = caption.textContent;
    const compact = matchMedia('(max-width: 960px)');
    const links = [...track.querySelectorAll('a[href^="#"]')];
    const headings = links.map(link => document.getElementById(link.hash.slice(1)));
    const sections = headings.map(heading => heading.closest('[data-source-section]'));
    let offsets = [];
    let current = -1;
    let frame = 0;

    function update() {
      frame = 0;
      const line = scrollY + index.offsetHeight + Math.min(150, innerHeight * .22);
      const active = offsets.findIndex(bounds => bounds.top <= line && line < bounds.bottom);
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
      if (!link || !compact.matches) return;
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
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.querySelector('main'));
    document.fonts?.ready.then(measure);
    addEventListener('resize', measure, { passive: true });
    addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
    addEventListener('hashchange', revealTarget);
  }

  initMedia();
  initEntrance();
  initIndex();
})();
