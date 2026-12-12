(() => {
  'use strict';
  const filter = document.querySelector('[data-price-filter]');
  const catalog = document.querySelector('[data-price-catalog]');
  if (!filter || !catalog) return;

  const query = filter.querySelector('#price-query');
  const clear = filter.querySelector('.price-clear');
  const select = filter.querySelector('.price-select');
  const selection = filter.querySelector('.price-picker span');
  const toggle = filter.querySelector('.price-search-toggle');
  const density = filter.querySelector('.price-density input');
  const result = catalog.querySelector('.price-result');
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

  // Ищем по названиям и направлениям, чтобы совпадения в описаниях не мешали поиску.
  function normalize(text) {
    return text.toLowerCase().replaceAll('ё', 'е').replaceAll('1c', '1с')
      .replaceAll('seo', 'сео').replaceAll('crm', 'срм').replaceAll('geo', 'гео')
      .replaceAll('wordpress', 'вордпресс').replaceAll('tilda', 'тильда')
      .replace(/[^а-яa-z0-9]+/g, ' ').trim();
  }
  const groups = Array.from(catalog.querySelectorAll('[data-price-section]'), section => {
    const key = section.dataset.priceSection;
    const name = section.querySelector('h2').textContent;
    const rows = Array.from(section.querySelectorAll('.price-list > li, .price-summary'), row => {
      const title = row.querySelector('h3')?.textContent || '';
      return { row, terms: normalize(name + ' ' + title).split(' ') };
    });
    return { section, key, rows };
  });

  function render() {
    const words = normalize(query.value).split(' ').filter(Boolean).map(word =>
      word.length > 5 ? word.replace(/(ый|ые|ого|ых|ое|ая|ия|ий|ие|а|ы|и)$/, '') : word);
    const category = select.value;
    selection.textContent = select.selectedOptions[0].textContent;
    clear.hidden = !query.value;
    let total = 0;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.priceFilterValue === category));
    }
    for (const { section, key, rows } of groups) {
      let count = 0;
      for (const { row, terms } of rows) {
        const matches = words.every(word => terms.some(term => term.includes(word)));
        row.hidden = !matches;
        if (matches) count++;
      }
      section.hidden = !count || (category !== 'all' && category !== key);
      if (!section.hidden) total += count;
    }
    result.textContent = !words.length ? '' : total ? 'Найдено услуг — ' + total :
      'Услуг с таким названием нет. Попробуйте другое слово или очистите поиск.';
  }

  function choose(key) {
    query.value = '';
    select.value = key;
    render();
    const nearby = Math.abs(catalog.getBoundingClientRect().top) < innerHeight;
    catalog.scrollIntoView({ block: 'start', behavior: nearby && !reduced.matches ? 'smooth' : 'instant' });
  }
  buttons.forEach(button => button.addEventListener('click', () => choose(button.dataset.priceFilterValue)));
  select.addEventListener('change', () => choose(select.value));

  function search() {
    select.value = 'all';
    render();
    if (catalog.getBoundingClientRect().top < 0) catalog.scrollIntoView({ block: 'start' });
  }
  query.addEventListener('input', search);
  clear.addEventListener('click', () => {
    query.value = '';
    search();
    query.focus();
  });

  function setSearchMode(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть поиск' : 'Найти услугу');
    filter.classList.toggle('search-open', open);
  }
  function openSearch(open) {
    setSearchMode(open);
    if (open) query.focus();
    else {
      if (query.value) {
        query.value = '';
        search();
      }
      toggle.focus();
    }
  }
  toggle.addEventListener('click', () => openSearch(!filter.classList.contains('search-open')));
  matchMedia('(max-width: 1139px), (max-height: 679px)').addEventListener('change', event => {
    setSearchMode(event.matches && !!query.value);
  });
  filter.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (filter.classList.contains('search-open')) openSearch(false);
    else if (query.value) clear.click();
  });

  density.addEventListener('change', () => {
    // При смене плотности не теряем строку, которую читали в длинном разделе.
    const current = [...catalog.querySelectorAll('li, .price-summary')].find(row => {
      const box = row.getBoundingClientRect();
      return box.top < innerHeight && box.bottom > 110;
    });
    const before = current?.getBoundingClientRect().top;
    catalog.classList.toggle('prices-only', density.checked);
    if (current && catalog.getBoundingClientRect().top < 0) {
      window.scrollBy(0, current.getBoundingClientRect().top - before);
    }
  });

  // При переходе из подвала восстанавливаем доступ к целевому разделу.
  function revealTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target || !catalog.contains(target)) return;
    if (target.closest('[hidden]') || query.value) {
      query.value = '';
      select.value = 'all';
      render();
      target.scrollIntoView({ block: 'start' });
    }
  }
  document.querySelectorAll('#footer a[href*="#price-"]').forEach(link => {
    link.addEventListener('click', () => revealTarget(link.hash));
  });
  window.addEventListener('hashchange', () => revealTarget(location.hash));

  filter.querySelectorAll('.price-search, .price-picker, .price-search-toggle, .price-density')
    .forEach(control => { control.hidden = false; });
  filter.classList.add('is-ready');
  catalog.classList.toggle('prices-only', density.checked);
  render();
})();
