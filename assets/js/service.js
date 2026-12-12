/* Страницы услуг. Общие для сайта кейсы, галереи и заголовки подключаются отдельно. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;
  const exampleThreshold = .4;

  function initMedia() {
    const players = new Map();
    const observer = canObserve && new IntersectionObserver(entries => {
      for (const entry of entries) {
        const state = players.get(entry.target);
        state.visible = entry.isIntersecting;
        state.ready = entry.intersectionRatio >= state.threshold;
        state.sync();
      }
    }, {threshold: [0, exampleThreshold]});

    function register(container, example) {
      if (!container) return;
      const film = container.querySelector('video');
      const control = example ? container : container.querySelector('.showreel-control');
      const title = control.dataset.filmLabel || 'видео';
      const summaryStart = Number(film.dataset.summaryStart);
      const state = { visible: !canObserve, ready: false, threshold: example ? exampleThreshold : 0, sync };
      // Автопауза при уходе с экрана не отменяет выбор зрителя.
      let manualPause = false;

      function update() {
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
        manualPause = !film.paused;
        if (manualPause) film.pause();
        else film.play().catch(update);
      });
      for (const event of ['play', 'pause', 'ended']) film.addEventListener(event, update);
      update();
      players.set(container, state);
      if (canObserve) observer.observe(container);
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

  function initStages() {
    const story = document.querySelector('[data-stage-story]');
    if (!story) return;
    const steps = [...story.querySelectorAll('.beat')];
    const pictures = steps.map(step => step.querySelector('.hero-image'));
    const texts = steps.map(step => step.querySelector('.chapter'));
    const modal = story.parentElement.querySelector('dialog');
    let view, owner;
    let active = -1;
    let pending = false;
    const desktop = matchMedia('(min-width:960px) and (min-height:580px)');
    const select = () => {
      pending = false;
      if (modal.open) return;
      const guide = innerHeight * .46;
      let next = -1;
      if (desktop.matches) {
        next = texts.findIndex(item => item.getBoundingClientRect().bottom > guide);
        if (next === -1) next = steps.length - 1;
      }
      if (next === active) return;
      active = next;
      steps.forEach((step, i) => {
        step.classList.toggle('is-current', i === active);
        pictures[i].inert = desktop.matches && active !== i;
      });
    };
    const queue = () => {
      if (!pending) { pending = true; requestAnimationFrame(select); }
    };
    story.classList.add('is-ready');
    select();
    document.fonts?.ready.then(queue);
    desktop.addEventListener('change', queue);
    // Вне раздела прокрутка не требует замеров высоты этапов.
    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          addEventListener('scroll', queue, {passive:true});
          queue();
        } else {
          removeEventListener('scroll', queue);
        }
      }, {rootMargin: '160px 0px'}).observe(story);
    } else {
      addEventListener('scroll', queue, {passive:true});
    }
    addEventListener('resize', queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(story);

    pictures.forEach(button => button.addEventListener('click', () => {
      owner = button;
      view = button.querySelector('.stage-art').cloneNode(true);
      modal.append(view);
      modal.setAttribute('aria-label', view.getAttribute('aria-label'));
      modal.showModal();
    }));
    modal.addEventListener('click', () => modal.close());
    modal.addEventListener('close', () => {
      view.remove();
      view = null;
      owner?.focus({preventScroll:true});
      queue();
    });
  }

  function initPlatforms() {
    const strip = document.querySelector('[data-platform-strip]');
    if (!strip) return;
    const viewport = strip.querySelector('.delivery-stack__window');
    const nav = document.querySelector('[data-section-index]');
    let scheduled = 0;
    let manual = false;
    let visible = false;
    let startX = 0;
    let startY = 0;

    function update() {
      scheduled = 0;
      if (!visible || reduced.matches || manual || document.hidden) return;
      const box = viewport.getBoundingClientRect();
      const limit = viewport.scrollWidth - viewport.clientWidth;
      const height = window.innerHeight - (nav?.offsetHeight || 0);
      const distance = Math.max(1, height - box.height);
      // Показываем оба крайних набора целиком до и после движения.
      const inset = Math.min(64, distance * 0.1);
      const progress = (window.innerHeight - box.bottom - inset) / (distance - 2 * inset);
      viewport.scrollLeft = limit * Math.min(1, Math.max(0, progress));
    }

    function queue() {
      if (!scheduled && visible && !manual && !reduced.matches) {
        scheduled = requestAnimationFrame(update);
      }
    }

    function setMotion() {
      strip.toggleAttribute('data-linked', !reduced.matches);
      manual = false;
      if (reduced.matches) {
        viewport.removeAttribute('tabindex');
        viewport.scrollLeft = 0;
      } else {
        viewport.tabIndex = 0;
        queue();
      }
    }

    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) manual = false;
        queue();
      }).observe(viewport);
    } else {
      visible = true;
    }
    // Нативный свайп и клавиатура имеют приоритет, пока лента видна.
    viewport.addEventListener('touchstart', e => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, {passive:true});
    viewport.addEventListener('touchmove', e => {
      const {clientX, clientY} = e.touches[0];
      if (Math.abs(clientX - startX) > Math.abs(clientY - startY) + 6) manual = true;
    }, {passive:true});
    viewport.addEventListener('wheel', e => {
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) manual = true;
    }, {passive:true});
    viewport.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') manual = true;
    });
    viewport.addEventListener('focusin', e => {
      if (e.target.matches(':focus-visible')) manual = true;
    });
    document.addEventListener('visibilitychange', queue);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    reduced.addEventListener('change', setMotion);
    setMotion();
  }

  initMedia();
  initEntrance();
  initIndex();
  initStages();
  initPlatforms();
})();
