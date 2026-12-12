/* Без сценария видна вся подборка, ссылки на работы остаются якорями. */
(() => {
  'use strict';

  const list = document.getElementById('cases-list');
  const cards = [...list.querySelectorAll('.work')];
  const filters = [...document.querySelectorAll('.cases-filter button')];
  const picker = document.querySelector('.cases-select select');
  const views = [...document.querySelectorAll('.cases-view button')];
  const count = document.querySelector('[data-case-count]');
  const status = document.querySelector('.cases-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for (const {dataset, textContent} of filters) {
    picker.add(new Option(dataset.filter === 'all' ? 'Все направления' : textContent, dataset.filter));
  }

  function matches(card, category) {
    return category === 'all' || card.dataset.categories.split(' ').includes(category);
  }

  function render() {
    const url = new URL(location.href);
    const view = url.searchParams.get('view') === 'list' ? 'list' : 'gallery';
    let category = url.searchParams.get('category') ?? 'all';
    const target = cards.find(card => '#' + card.id === url.hash);

    // Прямая ссылка на проект важнее несовместимого с ним фильтра.
    if (!filters.some(button => button.dataset.filter === category) || (target && !matches(target, category))) {
      category = 'all';
      url.searchParams.delete('category');
      history.replaceState(history.state, '', url);
    }

    picker.value = category;
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === category);
    for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view);
    list.dataset.view = view;
    for (const card of cards) card.hidden = !matches(card, category);
    const total = cards.filter(card => !card.hidden).length;
    count.textContent = total;
    status.textContent = 'Показано проектов — ' + total;
  }

  function select(key, value, initial) {
    const url = new URL(location.href);
    url.hash = '';
    if (value === initial) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.pushState(null, '', url);

    if (document.startViewTransition && !reduced.matches && !document.hidden) {
      document.startViewTransition(render);
    } else {
      render();
    }
  }

  for (const button of [...filters, ...views]) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      if (button.dataset.filter) select('category', button.dataset.filter, 'all');
      else select('view', button.dataset.view, 'gallery');
    });
  }

  // Нативное открытие ссылки в новой вкладке и контекстное меню сохраняются.
  if (navigator.clipboard?.writeText) {
    for (const link of list.querySelectorAll('.work-permalink')) {
      let timer;
      link.title = 'Скопировать ссылку на кейс';
      link.setAttribute('aria-label', link.title + '. ' + link.closest('.work').querySelector('h2').textContent);
      link.addEventListener('click', async event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const url = new URL(link.href);
        url.search = '';
        try {
          await navigator.clipboard.writeText(url.href);
          link.setAttribute('data-copied', '');
          status.textContent = 'Ссылка на кейс скопирована';
          clearTimeout(timer);
          timer = setTimeout(() => link.removeAttribute('data-copied'), 1800);
        } catch {
          location.hash = url.hash;
          status.textContent = 'Скопируйте ссылку из адресной строки';
        }
      });
    }
  }

  picker.addEventListener('change', () => select('category', picker.value, 'all'));
  window.addEventListener('popstate', render);
  render();
  picker.parentElement.hidden = false;
  document.querySelector('.cases-filter').hidden = false;
  document.querySelector('.cases-view').hidden = false;
})();
