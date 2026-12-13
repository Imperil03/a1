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
  let active = -1;
  let frame = 0;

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
    // Первый пункт «Все услуги» относится к началу прайса над первой секцией.
    let next = 0;
    for (const section of sections) {
      const threshold = next === 0 ? padding + 2 : Math.min(innerHeight * .2, 180);
      if (section.getBoundingClientRect().top > offset + threshold) break;
      next++;
    }
    if (next === active) return;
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
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(directory);
  updateNavigation();
})();
