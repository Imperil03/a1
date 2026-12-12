/* site navigation and city choice */
(() => {
  'use strict';
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#site-nav');
  if (!menuButton || !menu) return;
  const header = menu.closest('header');
  const catalog = header.querySelector('.catalog-menu');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (!open) header.querySelectorAll('details[open]').forEach(item => { item.open = false; });
  }
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (!menu.classList.contains('is-open') && !header.querySelector('details[open]')) return;
    if (!header.contains(event.target) || event.target.closest('.site-header a[href]')) setMenu(false);
  });
  const chooser = header.querySelector('.city-choice');
  const summary = chooser.querySelector('summary');
  const cities = [...chooser.querySelectorAll('button[data-city]')];
  const storageKey = 'a1:city';
  // Корень сайта может быть подпапкой GitHub Pages. У городской ветки приоритет.
  const rootPath = new URL('../../', document.currentScript.src).pathname;
  const branch = location.pathname.slice(rootPath.length).replace(/^preview\//, '').split('/')[0];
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
    summary.textContent = selected.dataset.city;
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
    summary.focus();
    document.dispatchEvent(new CustomEvent('a1:citychange', { detail: button.value }));
  }));

  // Общее меню для наведения, касания и клавиатуры.
  const desktop = matchMedia('(min-width: 760px)');
  const hover = matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
  const pops = [...header.querySelectorAll('.nav-pop')];
  const states = new Map(pops.map(pop => {
    const summary = pop.querySelector(':scope > summary');
    const panel = pop.querySelector('.catalog-menu, .company-drop');
    const bridge = document.createElement('span');
    bridge.className = 'nav-pointer-bridge';
    bridge.setAttribute('aria-hidden', 'true');
    bridge.hidden = true;
    pop.insertBefore(bridge, panel);
    return [pop, { timer: 0, suppressed: false, summary, panel, bridge }];
  }));

  function fitMenu() {
    if (desktop.matches && catalog.closest('details').open) {
      catalog.style.setProperty('--catalog-available', `${Math.max(180, innerHeight - catalog.getBoundingClientRect().top - 16)}px`);
    }
    pops.forEach(pop => {
      const { summary, panel, bridge } = states.get(pop);
      if (!pop.open || !hover.matches) { bridge.hidden = true; return; }
      const triggerRect = (pop.closest('.company-nav') || summary).getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const top = triggerRect.bottom - 2;
      const bottom = panelRect.top + 2;
      if (bottom <= top) { bridge.hidden = true; return; }
      bridge.hidden = false;
      const parentRect = bridge.offsetParent.getBoundingClientRect();
      const left = Math.min(triggerRect.left, panelRect.left);
      const right = Math.max(triggerRect.right, panelRect.right);
      // A sibling avoids clipping by the dropdown's scroll container.
      Object.assign(bridge.style, {
        left: `${left - parentRect.left}px`,
        top: `${top - parentRect.top}px`,
        width: `${right - left}px`,
        height: `${bottom - top}px`
      });
    });
  }
  function cancelClose(pop) { clearTimeout(states.get(pop).timer); }
  function open(pop) {
    cancelClose(pop);
    pops.forEach(other => { if (other !== pop) { cancelClose(other); other.open = false; } });
    if (!pop.open) pop.open = true;
    else fitMenu();
  }
  function scheduleClose(pop) {
    cancelClose(pop);
    states.get(pop).timer = setTimeout(() => {
      if (!(pop.closest('.company-nav') || pop).matches(':hover') && !pop.contains(document.activeElement)) pop.open = false;
    }, 220);
  }
  pops.forEach(pop => {
    const { summary, panel, bridge } = states.get(pop);
    const company = pop.closest('.company-nav');
    const trigger = company || pop;
    trigger.addEventListener('pointerenter', () => {
      if (hover.matches && !states.get(pop).suppressed) open(pop);
    });
    trigger.addEventListener('pointerleave', () => {
      states.get(pop).suppressed = false;
      if (hover.matches) scheduleClose(pop);
    });
    pop.addEventListener('focusin', () => cancelClose(pop));
    pop.addEventListener('focusout', () => scheduleClose(pop));
    pop.addEventListener('toggle', () => {
      if (pop.open) open(pop);
    });
    [panel, bridge].forEach(region => region.addEventListener('pointerenter', () => cancelClose(pop)));
    summary.addEventListener('click', event => {
      if (!hover.matches || event.detail === 0) return;
      if (company) {
        states.get(pop).suppressed = pop.open;
        return;
      }
      event.preventDefault();
      open(pop);
    });
    summary.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      open(pop);
      const first = pop.querySelector('.catalog-tab[aria-selected=true]') || pop.querySelector('.catalog-tab, .company-drop a');
      first?.focus();
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const pop = pops.find(item => item.open);
    if (pop) {
      cancelClose(pop);
      states.get(pop).suppressed = true;
      const restore = pop.contains(document.activeElement);
      pop.open = false;
      if (restore) states.get(pop).summary.focus();
    } else {
      const city = header.querySelector('.city-choice[open]');
      if (city) {
        city.open = false;
        city.querySelector('summary').focus();
      } else if (menu.classList.contains('is-open')) {
        setMenu(false);
        menuButton.focus();
      } else return;
    }
    event.preventDefault();
  });

  const tabs = [...catalog.querySelectorAll('[data-catalog-tab]')];
  const panels = [...catalog.querySelectorAll('[data-catalog-panel]')];
  const tabList = catalog.querySelector('.catalog-tabs');
  const panelList = catalog.querySelector('.catalog-panels');
  const featureImage = catalog.querySelector('[data-catalog-art]');
  let selected = tabs[0].dataset.catalogTab;
  let mobileOpen = null;
  let switchTimer;

  function render() {
    tabs.forEach((tab, i) => {
      const active = tab.dataset.catalogTab === (desktop.matches ? selected : mobileOpen);
      const panel = panels[i];
      if (desktop.matches) {
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(active));
        tab.removeAttribute('aria-expanded');
        tab.tabIndex = active ? 0 : -1;
        panel.setAttribute('role', 'tabpanel');
        panel.tabIndex = 0;
      } else {
        tab.removeAttribute('role');
        tab.removeAttribute('aria-selected');
        tab.removeAttribute('tabindex');
        tab.setAttribute('aria-expanded', String(active));
        panel.setAttribute('role', 'region');
        panel.removeAttribute('tabindex');
      }
      panel.hidden = !active;
      if (active) {
        if (featureImage && featureImage.getAttribute('src') !== panel.dataset.menuArt) featureImage.src = panel.dataset.menuArt;
      }
    });
  }
  function select(tab) {
    selected = tab.dataset.catalogTab;
    render();
  }
  function adapt() {
    clearTimeout(switchTimer);
    if (desktop.matches) {
      tabList.setAttribute('role', 'tablist');
      tabList.setAttribute('aria-orientation', 'vertical');
      panels.forEach(panel => panelList.append(panel));
    } else {
      tabList.removeAttribute('role');
      tabList.removeAttribute('aria-orientation');
      tabs.forEach((tab, i) => tab.after(panels[i]));
    }
    catalog.dataset.enhanced = '';
    render();
    fitMenu();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('pointerenter', () => {
      if (!hover.matches || panels.some(panel => panel.contains(document.activeElement))) return;
      clearTimeout(switchTimer);
      switchTimer = setTimeout(() => select(tab), 100);
    });
    tab.addEventListener('pointerleave', () => clearTimeout(switchTimer));
    tab.addEventListener('focus', () => { if (desktop.matches) select(tab); });
    tab.addEventListener('click', () => {
      if (desktop.matches) select(tab);
      else { mobileOpen = mobileOpen === tab.dataset.catalogTab ? null : tab.dataset.catalogTab; render(); }
    });
    tab.addEventListener('keydown', event => {
      if (!desktop.matches) return;
      let next;
      if (event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else if (event.key === 'ArrowRight') { event.preventDefault(); panels[index].focus(); return; }
      else return;
      event.preventDefault();
      tabs[next].focus();
    });
  });
  panels.forEach((panel, index) => panel.addEventListener('keydown', event => {
    if (desktop.matches && event.key === 'ArrowLeft') { event.preventDefault(); tabs[index].focus(); }
  }));
  desktop.addEventListener('change', () => { setMenu(false); adapt(); });
  hover.addEventListener('change', fitMenu);
  window.addEventListener('resize', fitMenu, { passive: true });
  document.fonts?.ready.then(fitMenu);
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

  root.querySelectorAll('.faq-list > details, .site-header .nav-pop, .site-header .city-choice')
    .forEach(disclosure => {
      const panel = disclosure.querySelector(
        ':scope > .faq-answer, :scope > .catalog-menu, :scope > .company-drop, :scope > div',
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

  if ('MutationObserver' in window) {
    const panels = [...root.querySelectorAll('[data-catalog-panel]')];
    const openStates = new WeakMap(panels.map(panel => [panel, !panel.hidden]));
    const observer = new MutationObserver(records => {
      for (const panel of new Set(records.map(record => record.target))) {
        const open = !panel.hidden;
        if (openStates.get(panel) === open) continue;
        openStates.set(panel, open);
        if (open) reveal(panel);
        else cancelWithin(panel);
      }
    });
    panels.forEach(panel => observer.observe(panel, {
      attributes: true, attributeFilter: ['hidden'],
    }));
  }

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
