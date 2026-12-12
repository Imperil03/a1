(() => {
  'use strict';
  const filter = document.querySelector('[data-price-filter]');
  const catalog = document.querySelector('[data-price-catalog]');
  if (!filter || !catalog) return;

  const tools = catalog.querySelector('.price-tools');
  const select = tools.querySelector('.price-select');
  const selection = tools.querySelector('.price-picker span');
  const density = tools.querySelector('.price-density input');
  const sections = [...catalog.querySelectorAll('[data-price-section]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Без сценария остаются ссылки на все направления и полный текст прайса.
  const buttons = Array.from(filter.querySelectorAll('a[data-price-filter-value]'), link => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.priceFilterValue = link.dataset.priceFilterValue;
    button.textContent = link.textContent;
    button.setAttribute('aria-controls', catalog.id);
    select.add(new Option(link.textContent, button.dataset.priceFilterValue));
    link.replaceWith(button);
    return button;
  });

  function render(category) {
    select.value = category;
    selection.textContent = select.selectedOptions[0].textContent;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.priceFilterValue === category));
    }
    for (const section of sections) {
      section.hidden = category !== 'all' && section.dataset.priceSection !== category;
    }
  }

  function choose(category) {
    render(category);
    const nearby = Math.abs(catalog.getBoundingClientRect().top) < innerHeight;
    catalog.scrollIntoView({ block: 'start', behavior: nearby && !reduced.matches ? 'smooth' : 'instant' });
  }
  buttons.forEach(button => button.addEventListener('click', () => choose(button.dataset.priceFilterValue)));
  select.addEventListener('change', () => choose(select.value));

  function readingPosition() {
    if (catalog.getBoundingClientRect().top >= 0) return null;
    const top = tools.getBoundingClientRect().bottom;
    const visible = (element, start) => {
      const y = element.getBoundingClientRect().top;
      return y >= start - 1 && y < innerHeight - 24;
    };
    // Сначала сохраняем позицию открытого якоря, затем первой видимой строки.
    const target = catalog.querySelector('.price-section:target, li:target');
    if (target && visible(target, top)) return target;
    for (const section of sections) {
      if (section.hidden || section.getBoundingClientRect().bottom <= top) continue;
      if (visible(section, top)) return section;
      const start = Math.max(top, section.querySelector('h2').getBoundingClientRect().bottom);
      const row = [...section.querySelectorAll('li, .price-summary')].find(item => visible(item, start));
      if (row) return row;
    }
    return null;
  }

  density.addEventListener('change', () => {
    const current = readingPosition();
    const before = current?.getBoundingClientRect().top;
    catalog.classList.toggle('prices-only', density.checked);
    if (current) window.scrollBy(0, current.getBoundingClientRect().top - before);
  });

  function revealTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target || !catalog.contains(target) || !target.closest('[hidden]')) return;
    render('all');
    target.scrollIntoView({ block: 'start' });
  }
  document.querySelectorAll('#footer a[href*="#price-"]').forEach(link => {
    link.addEventListener('click', () => revealTarget(link.hash));
  });
  window.addEventListener('hashchange', () => revealTarget(location.hash));

  filter.classList.add('is-ready');
  catalog.classList.toggle('prices-only', density.checked);
  tools.hidden = false;
  render('all');
})();
