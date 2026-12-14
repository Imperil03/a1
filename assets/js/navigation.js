/* site navigation and city choice */
(() => {
  'use strict';
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#site-nav');
  if (!menuButton || !menu) return;
  const header = menu.closest('header');
  const catalog = header.querySelector('.catalog-menu');
  const chooser = header.querySelector('.city-choice');
  const shell = header.querySelector('.site-header-inner');
  const branchBack = menu.querySelector('.mobile-branch button');
  const branchName = menu.querySelector('.mobile-branch strong');
  const waveHost = menu.querySelector('.menu-wave');
  let wave, waveLoading, team = -1;
  let background = [];
  const mobileOpen = () => menu.classList.contains('is-open');

  function syncWave() {
    const visible = mobileOpen() && (['main', 'company'].includes(menu.dataset.level) ||
      (!catalog && menu.dataset.level === 'services'));
    if (!visible) {
      wave?.hide();
    } else if (wave) {
      wave.show(team);
    } else if (!waveLoading) {
      // Список ссылок доступен сразу, даже если сцена не загрузится.
      waveLoading = import(new URL(waveHost.dataset.waveSrc, document.baseURI).href)
        .then(({ mountWave }) => {
          wave = mountWave(waveHost);
          syncWave();
        })
        .catch(() => { waveLoading = null; });
    }
  }

  function level(name, backwards = false) {
    menu.dataset.level = name;
    menu.scrollTop = 0;
    syncWave();
    if (!reduced.matches && menu.animate) {
      const nav = menu.querySelector('.site-navigation');
      nav.getAnimations().forEach(animation => animation.cancel());
      nav.animate([
        { opacity: .58, transform: 'translateX(' + (backwards ? -24 : 24) + 'px)' },
        { opacity: 1, transform: 'translateX(0)' }
      ], { duration: 190, easing: 'cubic-bezier(.16,.8,.2,1)' });
    }
  }

  function setMenu(show) {
    header.querySelectorAll('details[open]').forEach(item => { item.open = false; });
    if (show === mobileOpen()) return;
    menu.classList.toggle('is-open', show);
    document.documentElement.classList.toggle('mobile-menu-open', show);
    menuButton.setAttribute('aria-expanded', String(show));
    menuButton.setAttribute('aria-label', show ? 'Закрыть меню' : 'Открыть меню');
    menu.inert = false;
    if (show) {
      shell.setAttribute('role', 'dialog');
      shell.setAttribute('aria-modal', 'true');
      shell.setAttribute('aria-label', 'Меню');
      background = [...document.body.children].filter(item => item !== header && !item.inert);
      background.forEach(item => { item.inert = true; });
      team = (team + 1) % 2;
      menu.dataset.level = 'main';
      menu.scrollTop = 0;
    } else {
      background.forEach(item => { item.inert = false; });
      background = [];
      shell.removeAttribute('role');
      shell.removeAttribute('aria-modal');
      shell.removeAttribute('aria-label');
      delete menu.dataset.level;
      if (catalog?.hasAttribute('data-deep')) goBack(false);
    }
    syncWave();
  }
  function mainLevel() {
    const pop = menu.querySelector('.nav-pop[open]');
    if (!pop) return;
    pop.open = false;
    level('main', true);
    pop.querySelector('summary').focus({ preventScroll: true });
  }
  branchBack.addEventListener('click', mainLevel);
  menuButton.addEventListener('click', () => setMenu(!mobileOpen()));
  window.addEventListener('pagehide', () => setMenu(false));
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#"][aria-disabled="true"]')) {
      event.preventDefault();
      return;
    }
    if (mobileOpen() && chooser.open && !chooser.contains(event.target)) {
      chooser.open = false;
      if (!event.target.closest('a')) return;
    }
    if (!mobileOpen() && !header.querySelector('details[open]')) return;
    if (!header.contains(event.target) || event.target.closest('.site-header a[href]')) setMenu(false);
  });
  const citySummary = chooser.querySelector('summary');
  const cities = [...chooser.querySelectorAll('button[data-city]')];
  const storageKey = 'a1:city';
  // Корень сайта может быть подпапкой GitHub Pages. У городской ветки приоритет.
  const rootPath = new URL('../../', document.currentScript.src).pathname;
  const branch = location.pathname.slice(rootPath.length).split('/')[0];
  const known = slug => cities.some(button => button.value === slug);
  function savedCity() {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }
  function selectCity(slug, remember) {
    const selected = cities.find(button => button.value === slug);
    if (!selected) return;
    if (remember) {
      try { localStorage.setItem(storageKey, slug); } catch { /* Выбор действует на странице. */ }
    }
    citySummary.textContent = selected.dataset.city;
    citySummary.setAttribute('aria-label', selected.dataset.city + ' — выбрать город');
    cities.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    document.querySelectorAll('[data-office-list]').forEach(list => {
      const first = list.querySelector('[data-office]');
      const office = list.querySelector(`[data-office="${slug}"]`);
      if (office && first !== office) list.insertBefore(office, first);
    });
  }

  selectCity(known(branch) ? branch : savedCity(), known(branch));
  window.addEventListener('pageshow', event => {
    if (event.persisted && !known(branch)) selectCity(savedCity(), false);
  });
  cities.forEach(button => button.addEventListener('click', () => {
    selectCity(button.value, true);
    chooser.open = false;
    citySummary.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('a1:citychange', { detail: button.value }));
  }));

  function moveFocus(event, items) {
    const index = items.indexOf(event.target);
    if (index < 0) return;
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
      Home: 0, End: items.length - 1
    }[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    items[next].focus();
  }
  chooser.addEventListener('keydown', event => moveFocus(event, cities));

  // У города, компании и услуг общий механизм раскрытия.
  const desktop = matchMedia('(min-width: 760px)');
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const canHover = pop => hover.matches && (desktop.matches || pop === chooser);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pops = [...header.querySelectorAll('.nav-pop, .city-choice')];
  const services = header.querySelector('.services-pop');
  const states = new Map(pops.map(pop => {
    const summary = pop.querySelector('summary');
    const panel = pop.querySelector(':scope > div');
    const bridge = document.createElement('span');
    bridge.className = 'nav-pointer-bridge';
    bridge.setAttribute('aria-hidden', 'true');
    bridge.hidden = true;
    pop.insertBefore(bridge, panel);
    return [pop, { timer: 0, suppressed: false, byHover: false, summary, panel, bridge }];
  }));

  function fitMenu() {
    for (const [pop, { summary, panel, bridge }] of states) {
      bridge.hidden = true;
      if (!pop.open || (!desktop.matches && pop !== chooser)) continue;
      const bounds = panel.getBoundingClientRect();
      panel.style.setProperty('--menu-available', Math.max(180, innerHeight - bounds.top - 16) + 'px');
      if (!canHover(pop)) continue;

      // Оставляем проход от кнопки к панели за пределами прокручиваемой области.
      const trigger = summary.getBoundingClientRect();
      const top = trigger.bottom - 2;
      const bottom = bounds.top + 2;
      if (bottom <= top) continue;
      bridge.hidden = false;
      const parent = bridge.offsetParent.getBoundingClientRect();
      const left = Math.min(trigger.left, bounds.left);
      const right = Math.max(trigger.right, bounds.right);
      Object.assign(bridge.style, {
        left: (left - parent.left) + 'px', top: (top - parent.top) + 'px',
        width: (right - left) + 'px', height: (bottom - top) + 'px'
      });
    }
  }

  function open(pop) {
    clearTimeout(states.get(pop).timer);
    if (!(pop === chooser && mobileOpen())) {
      for (const other of pops) {
        if (other !== pop) other.open = false;
      }
    }
    pop.open = true;
    fitMenu();
  }

  for (const [pop, state] of states) {
    const { summary } = state;
    if (pop === services && !catalog) {
      const links = [...state.panel.querySelectorAll('a')];
      state.panel.addEventListener('keydown', event => moveFocus(event, links));
    }
    function scheduleClose() {
      if (!desktop.matches && pop !== chooser) return;
      clearTimeout(state.timer);
      state.timer = setTimeout(() => {
        if (canHover(pop) && pop.matches(':hover')) return;
        if (pop.contains(document.activeElement) && (!state.byHover || pop.querySelector(':focus-visible'))) return;
        pop.open = false;
      }, 220);
    }
    pop.addEventListener('pointerenter', event => {
      if (!canHover(pop) || event.pointerType === 'touch' || state.suppressed) return;
      if (!pop.open) state.byHover = true;
      open(pop);
    });
    pop.addEventListener('pointerleave', () => {
      state.suppressed = false;
      if (canHover(pop)) scheduleClose();
    });
    pop.addEventListener('focusin', () => clearTimeout(state.timer));
    pop.addEventListener('focusout', scheduleClose);
    pop.addEventListener('toggle', () => {
      if (pop === chooser && mobileOpen()) menu.inert = chooser.open;
      if (pop.open) {
        open(pop);
        if (pop === services && catalog && desktop.matches) paint(selected, true);
        if (mobileOpen() && pop !== chooser) {
          branchName.textContent = summary.textContent;
          level(pop === services ? 'services' : 'company');
          if (!state.panel.contains(document.activeElement)) branchBack.focus({ preventScroll: true });
        }
      } else {
        state.byHover = false;
        if (pop === services && catalog) {
          cancelAnimationFrame(frame);
          if (catalog.hasAttribute('data-deep')) goBack(false);
        }
      }
    });
    summary.addEventListener('click', event => {
      // Первый клик по уже наведённой кнопке оставляет список открытым.
      if (state.byHover && pop.open && event.detail && event.pointerType !== 'touch') {
        event.preventDefault();
      }
      state.byHover = false;
      state.suppressed = pop.open && pop.matches(':hover');
    });
    summary.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && !(pop === chooser && event.key === 'ArrowUp')) return;
      event.preventDefault();
      open(pop);
      if (pop === chooser) {
        const current = cities.find(city => city.getAttribute('aria-pressed') === 'true');
        (current || (event.key === 'ArrowUp' ? cities.at(-1) : cities[0])).focus();
        return;
      }
      const first = pop.querySelector('.catalog-tab[aria-expanded=true]') || state.panel.querySelector('button:not(.catalog-back), a');
      first.focus();
    });
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && mobileOpen()) {
      const items = [...shell.querySelectorAll('a, button, summary')].filter(item =>
        item.getClientRects().length && !item.closest('[inert]') && !item.disabled);
      const first = items[0], last = items.at(-1);
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    if (event.key !== 'Escape') return;
    const pop = chooser.open ? chooser : pops.find(item => item.open);
    if (pop === services && catalog?.hasAttribute('data-deep')) {
      goBack();
    } else if (pop && pop !== chooser && mobileOpen()) {
      mainLevel();
    } else if (pop) {
      const state = states.get(pop);
      clearTimeout(state.timer);
      state.suppressed = pop.matches(':hover');
      const restore = pop.contains(document.activeElement);
      pop.open = false;
      if (restore) state.summary.focus();
    } else if (mobileOpen()) {
      setMenu(false);
      menuButton.focus();
    } else return;
    event.preventDefault();
  });

  desktop.addEventListener('change', () => setMenu(false));
  hover.addEventListener('change', fitMenu);
  window.addEventListener('resize', fitMenu, { passive: true });
  document.fonts?.ready.then(fitMenu);

  // Полный каталог подключается только при включённом FULL_SERVICE_MENU.
  if (!catalog) return;
  // Статическая разметка содержит все названия и ссылки. Кнопки добавляем
  // только для групп с подпунктами, сохраняя естественный порядок Tab.
  const list = catalog.querySelector('.catalog-list');
  const back = list.querySelector('.catalog-back');
  const panels = [...list.querySelectorAll('[data-catalog-panel]')];
  const tabs = panels.map(panel => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'catalog-tab';
    tab.textContent = panel.querySelector('.catalog-title').textContent;
    tab.setAttribute('aria-controls', panel.id);
    panel.tabIndex = -1;
    panel.before(tab);
    return tab;
  });
  const rows = [...list.querySelectorAll('.catalog-tab, .catalog-direct, .catalog-pending')];
  const actions = rows.filter(row => row.matches('button, a'));
  list.style.setProperty('--rows', rows.length);
  let selected = 0;
  let savedScroll = 0;

  function showPanel(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-expanded', String(active));
      panels[i].hidden = !active;
    });
  }

  function select(index) {
    if (desktop.matches && selected === index) return;
    selected = index;
    if (!desktop.matches) {
      savedScroll = menu.scrollTop;
      catalog.setAttribute('data-deep', '');
      level('group');
      back.focus({ preventScroll: true });
    }
    showPanel(index);
    paint(index, true);
  }

  function goBack(restore = true) {
    catalog.removeAttribute('data-deep');
    showPanel(-1);
    cancelAnimationFrame(frame);
    if (restore) {
      level('services', true);
      menu.scrollTop = savedScroll;
      tabs[selected].focus({ preventScroll: true });
    }
  }

  back.addEventListener('click', () => goBack());
  // Через свободное место справа от названий можно вести мышь к ссылкам
  // по диагонали. При движении вдоль списка переключаем сразу, без таймера.
  let toPanel = false;
  list.addEventListener('pointerleave', () => { toPanel = false; });
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    function preview(event) {
      if (index === selected || !canHover(services) || event.pointerType === 'touch') return;
      if (toPanel && event.offsetX > tab.clientWidth * .6) return;
      if (panels[selected].querySelector(':focus-visible')) return;
      select(index);
    }
    tab.addEventListener('pointerenter', preview);
    tab.addEventListener('pointermove', event => {
      toPanel = event.movementX > Math.abs(event.movementY);
      if (!toPanel) preview(event);
    });
    tab.addEventListener('focus', () => { if (desktop.matches) select(index); });
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      if (!desktop.matches || event.key !== 'ArrowRight') return;
      event.preventDefault();
      select(index);
      (panel.querySelector('a') || panel).focus();
    });
    panel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft') return;
      event.preventDefault();
      if (desktop.matches) tab.focus();
      else goBack();
    });
  });
  list.addEventListener('keydown', event => moveFocus(event, actions));

  // «Импульс A1». Один растр для всех направлений. При переключении
  // волна проходит только по пикселям, меняющим форму или цвет.
  function makeMark(name) {
    const pixels = new Uint8Array(29 * 24);
    const dot = (x, y, color = 1) => {
      pixels[Math.round(y) * 29 + Math.round(x)] = color;
    };
    function block(x, y, width, height, color) {
      for (let i = 0; i < width; i++) {
        for (let j = 0; j < height; j++) dot(x + i, y + j, color);
      }
    }
    function line(x, y, endX, endY, color, size = 1) {
      const length = Math.max(Math.abs(endX - x), Math.abs(endY - y), 1);
      for (let i = 0; i <= length; i++) {
        block(x + (endX - x) * i / length, y + (endY - y) * i / length, size, size, color);
      }
    }
    function box(x, y, width, height, color) {
      block(x, y, width, 2, color);
      block(x, y + height - 2, width, 2, color);
      block(x, y, 2, height, color);
      block(x + width - 2, y, 2, height, color);
    }
    function circle(x, y, radius, color) {
      for (let a = 0; a < 2 * Math.PI; a += .03) {
        for (const r of [radius, radius - 1]) dot(x + r * Math.cos(a), y + r * Math.sin(a), color);
      }
    }
    function pointer(x, y) {
      block(x - 1, y, 12, 15, 0);
      for (let i = 0; i < 10; i++) block(x, y + i, i + 1, 1, 2);
      block(x, y + 10, 4, 1, 2);
      block(x, y + 11, 3, 1, 2);
      block(x, y + 12, 2, 1, 2);
      line(x + 4, y + 9, x + 7, y + 13, 2, 2);
    }
    switch (name) {
      case 'web-development':
        box(1, 2, 23, 17);
        block(2, 7, 21, 1);
        for (const x of [4, 6, 8]) dot(x, 5, 2);
        pointer(15, 9);
        break;
      case 'seo':
        circle(11, 9, 8);
        line(17, 15, 23, 21, 2, 3);
        line(6, 12, 10, 8, 2);
        line(10, 8, 12, 10, 2);
        line(12, 10, 16, 6, 2);
        block(14, 6, 3, 1, 2);
        block(16, 6, 1, 3, 2);
        break;
      case 'ads':
        circle(11, 10, 9);
        circle(11, 10, 5);
        circle(11, 10, 1, 2);
        pointer(14, 9);
        break;
      case 'crm':
        box(2, 2, 9, 7);
        box(18, 2, 9, 7, 2);
        box(10, 16, 9, 7);
        block(6, 9, 1, 4);
        block(6, 12, 17, 1);
        block(22, 9, 1, 4);
        block(14, 12, 1, 4, 2);
        break;
      case 'design':
        line(4, 3, 21, 7, 1, 2);
        line(4, 3, 8, 19, 1, 2);
        line(8, 19, 13, 20, 1, 2);
        line(21, 7, 22, 12, 1, 2);
        line(5, 4, 11, 10);
        circle(13, 12, 2, 2);
        line(13, 20, 22, 11, 2, 2);
        line(16, 22, 24, 14, 2, 2);
        break;
      case 'industries':
        box(2, 10, 8, 12);
        box(9, 2, 11, 20, 2);
        box(19, 7, 8, 15);
        for (let y = 5; y < 18; y += 3) {
          block(12, y, 2, 1, 2);
          block(15, y, 2, 1, 2);
        }
        block(1, 21, 27, 1);
        for (const y of [14, 17]) block(5, y, 2, 1);
        for (const y of [11, 14]) block(22, y, 2, 1);
        break;
      case 'support':
        circle(14, 11.5, 8);
        circle(14, 11.5, 3, 2);
        for (let i = 0; i < 8; i++) {
          const x = Math.cos(i * Math.PI / 4);
          const y = Math.sin(i * Math.PI / 4);
          line(13 + x * 8, 10.5 + y * 8, 13 + x * 10, 10.5 + y * 10, 1, 3);
        }
        break;
    }
    return pixels;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'catalog-art';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 640;
  canvas.height = 528;
  const marks = [];
  let currentMark;
  let frame;
  function paint(index, animate) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!canvas.isConnected) list.append(canvas);
    const styles = getComputedStyle(catalog);
    const colors = ['--surface-strong', '--ink', '--orange'].map(key => styles.getPropertyValue(key).trim());
    const next = marks[index] ??= makeMark(panels[index].dataset.catalogPanel);
    const from = currentMark || new Uint8Array(next.length);
    currentMark = next;
    cancelAnimationFrame(frame);
    const start = performance.now();
    function draw(now) {
      const moving = animate && !reduced.matches && !navigator.connection?.saveData && !document.hidden;
      const time = moving ? Math.min(1, (now - start) / 320) : 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < next.length; i++) {
        const x = i % 29;
        const y = Math.floor(i / 29);
        const progress = Math.max(0, Math.min(1, (time - .45 * (x + y / 2) / 40) / .55));
        const flip = from[i] === next[i] ? 1 : Math.abs(2 * progress - 1);
        const color = progress < .5 ? from[i] : next[i];
        const size = color ? 16 * flip + 1 : 4;
        ctx.fillStyle = colors[color];
        ctx.fillRect(26 + x * 21 - size / 2, 22 + y * 21 - size / 2, size, size);
      }
      if (time < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
  }

  function adapt() {
    catalog.removeAttribute('data-deep');
    showPanel(desktop.matches ? selected : -1);
    catalog.dataset.enhanced = '';
    fitMenu();
  }
  desktop.addEventListener('change', adapt);
  adapt();
})();

/* panel-effects */
(() => {
  'use strict';

  const root = document.querySelector('.type-study');
  if (!root || typeof Element.prototype.animate !== 'function') return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const masks = new Map();
  let suspended = false;
  let active = false;

  function frontier(amount) {
    const points = ['0% 0%', '100% 0%'];
    for (let column = 5; column >= 0; column -= 1) {
      const edge = amount >= 1 ? 100 : Math.min(100, 58 + amount * 72 - column * 7);
      points.push(`${((column + 1) / 6 * 100).toFixed(3)}% ${edge}%`);
      points.push(`${(column / 6 * 100).toFixed(3)}% ${edge}%`);
    }
    return `polygon(${points.join(',')})`;
  }

  const frames = [
    { clipPath: frontier(0) },
    { clipPath: frontier(.54), offset: .48 },
    { clipPath: frontier(1) },
  ];
  if (!window.CSS?.supports('clip-path', frames[0].clipPath)) return;

  const maskObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      entries.forEach(entry => { if (!entry.isIntersecting) cancelMask(entry.target); });
    })
    : null;

  function cancelMask(target) {
    const animation = masks.get(target);
    if (!animation) return;
    masks.delete(target);
    maskObserver?.unobserve(target);
    animation.cancel();
  }

  function cancelWithin(container) {
    for (const target of masks.keys()) {
      if (target === container || container.contains(target)) cancelMask(target);
    }
  }

  function cancelAll() {
    for (const target of masks.keys()) cancelMask(target);
  }

  function reveal(target) {
    cancelMask(target);
    if (!active || document.hidden || !target.getClientRects().length) return;
    // Keep the focus ring visible during keyboard navigation.
    if (target.contains(document.activeElement)) return;
    if ([...masks.keys()].some(parent => parent.contains(target))) return;

    let animation;
    try {
      animation = target.animate(frames, { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
    } catch {
      return;
    }
    masks.set(target, animation);
    maskObserver?.observe(target);

    const finish = () => {
      if (masks.get(target) !== animation) return;
      masks.delete(target);
      maskObserver?.unobserve(target);
    };
    animation.addEventListener('finish', finish, { once: true });
    animation.addEventListener('cancel', finish, { once: true });
  }

  root.querySelectorAll('.faq-list > details')
    .forEach(disclosure => {
      const panel = disclosure.querySelector(
        ':scope > .faq-answer, :scope > div',
      );
      if (!panel) return;
      let open = disclosure.open;
      disclosure.addEventListener('toggle', () => {
        if (open === disclosure.open) return;
        open = disclosure.open;
        if (open) reveal(panel);
        else cancelWithin(panel);
      });
    });

  root.addEventListener('focusin', event => {
    for (const target of masks.keys()) {
      if (target.contains(event.target)) cancelMask(target);
    }
  }, true);

  function updatePreference() {
    active = !suspended && !reduced.matches && !connection?.saveData;
    if (!active) cancelAll();
  }

  reduced.addEventListener('change', updatePreference);
  connection?.addEventListener?.('change', updatePreference);
  window.addEventListener('resize', cancelAll, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAll(); });
  window.addEventListener('pagehide', () => { suspended = true; updatePreference(); });
  window.addEventListener('pageshow', () => { suspended = false; updatePreference(); });
  updatePreference();
})();
