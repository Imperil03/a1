(() => {
  'use strict';
  const directory = document.querySelector('.price-directory');
  if (!directory) return;

  const nav = directory.querySelector('.price-nav');
  const picker = nav.querySelector('.price-picker');
  const select = picker.querySelector('select');
  const label = picker.querySelector('span');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = [...directory.querySelectorAll('.price-section')];
  const last = sections[sections.length - 1];
  let active = -1;
  let frame = 0;
  let layoutChanged = true;
  let lastOffset = 0;

  // Оба меню используют одни и те же адреса, порядок и подписи.
  for (const link of links) select.add(new Option(link.textContent, link.hash));
  picker.hidden = false;
  nav.classList.add('is-ready');
  select.addEventListener('change', () => {
    if (location.hash === select.value) {
      document.getElementById(select.value.slice(1)).scrollIntoView();
    } else {
      location.hash = select.value;
    }
  });

  function updateNavigation() {
    frame = 0;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
    if (layoutChanged) {
      // Нижняя граница каталога ограничивает закреплённое меню. При переходе
      // к последней секции оставляем над ней место для разницы высот.
      const navTop = parseFloat(getComputedStyle(nav).top) || 0;
      const space = nav.offsetHeight + navTop - last.offsetHeight - padding;
      const inset = Math.max(0, Math.ceil(space) + 2);
      if (inset !== lastOffset) {
        // Шрифт может загрузиться уже после перехода по прямой ссылке.
        // Уточняем позицию, только если читатель не ушёл с этого якоря.
        const aligned = location.hash === '#' + last.id &&
          Math.abs(last.getBoundingClientRect().top - padding - lastOffset) < 2;
        lastOffset = inset;
        last.style.setProperty('--price-last-offset', lastOffset + 'px');
        if (aligned) last.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
    // Первый пункт «Все услуги» относится к началу прайса над первой секцией.
    let next = 0;
    for (const section of sections) {
      const threshold = offset + (next === 0 ? padding + 2 : Math.min(innerHeight * .2, 180));
      const limit = section === last ? Math.max(threshold, padding + lastOffset + 2) : threshold;
      if (section.getBoundingClientRect().top > limit) break;
      next++;
    }
    if (next === active && !layoutChanged) return;
    layoutChanged = false;
    if (active >= 0) links[active].removeAttribute('aria-current');
    active = next;
    const current = links[active];
    current.setAttribute('aria-current', 'location');
    select.selectedIndex = active;
    label.textContent = current.textContent;

    // На низком экране прокручиваем только список направлений.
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
    layoutChanged = true;
    scheduleUpdate();
  }

  // Нативные details работают без сценария, включая Enter и пробел.
  for (const details of directory.querySelectorAll('.price-row details')) {
    const summary = details.querySelector('summary');
    const sync = () => summary.setAttribute('aria-expanded', String(details.open));
    sync();
    details.addEventListener('toggle', () => {
      sync();
      scheduleUpdate();
    });
    summary.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) details.open = false;
    });
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleLayout);
  window.addEventListener('pageshow', scheduleLayout);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleLayout);
    observer.observe(directory);
    observer.observe(nav);
    observer.observe(last);
  }
  updateNavigation();
})();
