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
      const title = control.dataset.filmLabel || 'видео';
      const summaryStart = Number(film.dataset.summaryStart);
      const threshold = example || container.querySelector('.sc-playback') ? exampleThreshold : heroThreshold;
      const state = { visible: !canObserve, ready: false, threshold, sync };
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

  // Переключаем разборы и отчёты только после подготовки всех панелей.
  // В статической версии каждое пояснение остаётся рядом со своим примером.
  function initSwitches() {
    document.querySelectorAll('[data-service-switch]').forEach((group, groupIndex) => {
      const panels = [];
      const buttons = [...group.children].map((item, i) => {
        const heading = item.querySelector('h3');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = heading.textContent;
        heading.replaceChildren(button);
        const panel = document.createElement('div');
        panel.className = 'switch-panel';
        panel.id = 'service-panel-' + groupIndex + '-' + i;
        while (heading.nextSibling) panel.append(heading.nextSibling);
        item.append(panel);
        panels.push(panel);
        button.setAttribute('aria-controls', panel.id);
        return button;
      });
      function select(active, follow = false) {
        buttons.forEach((button, i) => {
          button.setAttribute('aria-expanded', String(i === active));
          panels[i].hidden = i !== active;
        });
        if (!follow) return;
        const button = buttons[active];
        const top = document.querySelector('.service-index').offsetHeight + 12;
        if (button.getBoundingClientRect().top < top ||
            (innerWidth < 960 && panels[active].getBoundingClientRect().bottom > innerHeight)) {
          button.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      }
      buttons.forEach((button, i) => {
        button.addEventListener('click', () => select(i, true));
        button.addEventListener('keydown', event => {
          const pos = {ArrowUp: i-1, ArrowDown: i+1, Home: 0, End: buttons.length-1}[event.key];
          if (pos === undefined) return;
          event.preventDefault();
          const next = (pos + buttons.length) % buttons.length;
          buttons[next].focus({preventScroll: true});
          select(next, true);
        });
      });
      select(0);
      group.setAttribute('data-ready', '');
    });

    document.querySelectorAll('.landing-view').forEach(view => {
      const slider = view.querySelector('input');
      const controls = view.querySelector('.landing-controls');
      function render() {
        view.style.setProperty('--compare', slider.value + '%');
        slider.setAttribute('aria-valuetext', 'До ' + slider.value + '%, после ' + (100-slider.value) + '%');
        for (const button of controls.children) {
          button.setAttribute('aria-pressed', String(button.dataset.position === slider.value));
        }
      }
      slider.addEventListener('input', render);
      controls.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        slider.value = button.dataset.position;
        render();
      });
      render();
      slider.hidden = controls.hidden = false;
      view.setAttribute('data-compare', '');
    });
  }

  // Каждому критерию соответствуют возможные решения из брифа.
  // На телефоне переносим подходящие решения под выбранный критерий.
  function initAssessment() {
    const map = document.querySelector('[data-service-map]');
    if (!map || !('ResizeObserver' in window)) return;
    const wide = matchMedia('(min-width: 960px)');
    const svg = map.querySelector('svg');
    const inputs = [...map.querySelectorAll('[data-outcomes]')];
    const results = map.querySelector('.assessment-results');
    const outputs = [...results.querySelectorAll('li')];
    const linked = inputs.map(item => item.dataset.outcomes.split(' ').map(Number));
    results.id = 'assessment-results';
    const buttons = inputs.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.textContent;
      item.replaceChildren(button);
      button.setAttribute('aria-controls', results.id);
      return button;
    });
    let active = 0;
    function draw() {
      if (!wide.matches || active < 0) return;
      const box = svg.getBoundingClientRect();
      const middle = box.height * .5;
      const x = box.width * .5;
      const links = linked[active];
      const paths = [];
      function connect(item, left, on) {
        const rect = item.getBoundingClientRect();
        const y = rect.top - box.top + rect.height / 2;
        const start = left ? 0 : box.width;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M' + start + ' ' + y + ' C' + x + ' ' + y + ' ' + start + ' ' + middle + ' ' + x + ' ' + middle);
        if (on) path.setAttribute('class', 'active');
        paths.push(path);
      }
      inputs.forEach((item, i) => connect(item, true, i === active));
      outputs.forEach((item, i) => {
        const on = links.includes(i);
        item.classList.toggle('is-linked', on);
        connect(item, false, on);
      });
      svg.replaceChildren(...paths);
    }
    function select(index, follow = false) {
      active = index;
      const desktop = wide.matches;
      buttons.forEach((button, i) => {
        button.removeAttribute(desktop ? 'aria-expanded' : 'aria-pressed');
        button.setAttribute(desktop ? 'aria-pressed' : 'aria-expanded', String(i === active));
        if (desktop) button.setAttribute('aria-describedby', linked[i].map(n => outputs[n].id).join(' '));
        else button.removeAttribute('aria-describedby');
      });
      outputs.forEach((item, i) => { item.hidden = !desktop && active >= 0 && !linked[active].includes(i); });
      const parent = desktop || active < 0 ? map : inputs[active];
      if (results.parentElement !== parent) parent.append(results);
      if (!desktop && follow && active >= 0) {
        const button = buttons[active];
        if (button.getBoundingClientRect().top < 66 || results.getBoundingClientRect().bottom > innerHeight) {
          button.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      }
      draw();
    }
    outputs.forEach((item, i) => { item.id = 'assessment-outcome-' + i; });
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => select(!wide.matches && i === active ? -1 : i, true));
      button.addEventListener('focus', () => { if (wide.matches) select(i); });
      button.addEventListener('pointerenter', event => {
        if (wide.matches && event.pointerType === 'mouse' && !map.querySelector(':focus-visible')) select(i);
      });
    });
    function layout() { select(Math.max(0, active)); }
    layout();
    wide.addEventListener('change', layout);
    const observer = new ResizeObserver(draw);
    [map, ...inputs, ...outputs].forEach(el => observer.observe(el));
  }

  function initFoldedStack() {
    const steps = document.querySelector('.service-steps');
    if (!steps) return;
    const bar = document.querySelector('.service-index');
    steps.addEventListener('toggle', event => {
      // Открытая карточка возвращается в поток. Держим её заголовок в поле зрения.
      const step = event.target;
      if (!step.open || !step.matches('details')) return;
      requestAnimationFrame(() => {
        if (!step.open) return;
        const bounds = step.getBoundingClientRect();
        if (bounds.top < bar.offsetHeight || bounds.bottom > innerHeight || bounds.top > innerHeight * .38) {
          step.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      });
    }, true);
  }

  initSwitches();
  initAssessment();
  initFoldedStack();
  initMedia();
  initEntrance();
  initIndex();
  initReadingPaths();
  initStages();
  initPlatforms();
})();
