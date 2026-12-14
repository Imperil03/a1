(() => {
  'use strict';
  const directory = document.querySelector('.price-directory');
  if (!directory) return;

  const nav = directory.querySelector('.price-nav');
  const picker = nav.querySelector('.price-picker');
  const select = picker.querySelector('select');
  const label = picker.querySelector('span');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  // «Все услуги» ведёт к началу прайса, остальные ссылки — к разделам.
  const sections = links.slice(1).map(link => document.getElementById(link.hash.slice(1)));
  const last = sections[sections.length - 1];
  let active = -1;
  let destination = null;
  let frame = 0;
  let thresholds;
  let lastOffset = 0;

  for (const link of links) select.add(new Option(link.textContent, link.hash));
  picker.hidden = false;
  nav.classList.add('is-ready');
  select.addEventListener('change', () => links[select.selectedIndex].click());
  document.addEventListener('a1:anchor', ({detail: target}) => {
    if (!target) destination = null;
    else if (directory.contains(target)) destination = sections.indexOf(target.closest('.price-section')) + 1;
    else destination = active;
    scheduleUpdate();
  });

  // Измеряем разделы только при изменении вёрстки. Прокрутке достаточно scrollY.
  function measure() {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
    const navTop = parseFloat(getComputedStyle(nav).top) || 0;
    const space = nav.offsetHeight + navTop - last.offsetHeight - padding;
    const inset = Math.max(0, Math.ceil(space) + 2);
    const y = window.scrollY;
    const positions = sections.map(section => section.getBoundingClientRect().top + y);

    // При переходе к короткому последнему разделу оставляем место для всего меню.
    if (inset !== lastOffset) {
      const aligned = location.hash === '#' + last.id &&
        Math.abs(positions[positions.length - 1] - y - padding - lastOffset) < 2;
      lastOffset = inset;
      last.style.setProperty('--price-last-offset', inset + 'px');
      if (aligned) last.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    const trigger = offset + Math.min(innerHeight * .2, 180);
    return positions.map((top, i) => {
      if (i === 0) return top - offset - padding - 2;
      if (sections[i] === last) return top - Math.max(trigger, padding + inset + 2);
      return top - trigger;
    });
  }

  function updateNavigation() {
    frame = 0;
    const resized = !thresholds;
    if (resized) thresholds = measure();
    let next = destination ?? 0;
    if (destination === null) {
      const y = window.scrollY;
      while (next < thresholds.length && y >= thresholds[next]) next++;
    }

    if (next === active && !resized) return;
    const current = links[next];
    if (next !== active) {
      if (active >= 0) links[active].removeAttribute('aria-current');
      active = next;
      current.setAttribute('aria-current', 'location');
      select.selectedIndex = next;
      label.textContent = current.textContent;
    }

    if (nav.scrollHeight > nav.clientHeight) {
      const item = current.getBoundingClientRect();
      const box = nav.getBoundingClientRect();
      if (item.top < box.top) nav.scrollTop += item.top - box.top;
      else if (item.bottom > box.bottom) nav.scrollTop += item.bottom - box.bottom;
    }
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateNavigation);
  }

  function scheduleLayout() {
    thresholds = null;
    scheduleUpdate();
  }

  // Нативные details работают и без сценария. Событие toggle перехватываем на пути к строке.
  function syncRow(details) {
    details.querySelector('summary').setAttribute('aria-expanded', String(details.open));
  }
  directory.querySelectorAll('details').forEach(syncRow);
  directory.addEventListener('toggle', event => {
    if (event.target.tagName !== 'DETAILS') return;
    syncRow(event.target);
    scheduleLayout();
  }, true);
  directory.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.target.closest('details[open]')?.removeAttribute('open');
  });

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleLayout);
  window.addEventListener('pageshow', scheduleLayout);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleLayout);
    for (const element of [document.body, directory, nav, last]) observer.observe(element);
  }
  updateNavigation();
})();
