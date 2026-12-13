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
  const pager = document.querySelector('.cases-pages');
  const pageSize = 10;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for (const {dataset, textContent} of filters) {
    picker.add(new Option(dataset.filter === 'all' ? 'Все направления' : textContent, dataset.filter));
  }

  function matches(card, category) {
    return category === 'all' || card.dataset.categories.split(' ').includes(category);
  }

  function pageStarts(total) {
    const starts = [0];
    // Не оставляем одну или две работы на последней странице.
    while (total - starts.at(-1) > pageSize) {
      starts.push(Math.min(starts.at(-1) + pageSize, total - 3));
    }
    return starts;
  }

  function pageUrl(url, page) {
    const next = new URL(url);
    next.hash = '';
    if (page === 1) next.searchParams.delete('page');
    else next.searchParams.set('page', page);
    return next;
  }

  function showPages(url, current, total) {
    pager.replaceChildren();
    pager.hidden = total < 2;
    if (pager.hidden) return;

    function link(number, direction) {
      const a = document.createElement('a');
      a.href = pageUrl(url, number);
      if (direction) {
        const back = direction === 'prev';
        const title = back ? 'Назад' : 'Вперёд';
        a.rel = direction;
        a.setAttribute('aria-label', back ? 'Предыдущая страница' : 'Следующая страница');
        a.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
        const text = document.createElement('span');
        text.textContent = title;
        if (back) a.append(text);
        else a.prepend(text);
      } else {
        a.textContent = number;
        a.setAttribute('aria-label', 'Страница ' + number);
      }
      pager.append(a);
    }

    if (current > 1) link(current - 1, 'prev');
    const first = Math.max(1, Math.min(current - 1, total - 2));
    for (let n = first; n <= Math.min(first + 2, total); n++) {
      if (n !== current) link(n);
      else {
        const here = document.createElement('span');
        here.setAttribute('aria-current', 'page');
        here.textContent = n;
        pager.append(here);
      }
    }
    if (current < total) link(current + 1, 'next');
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
    }

    const results = cards.filter(card => matches(card, category));
    const starts = pageStarts(results.length);
    const requested = Number(url.searchParams.get('page'));
    let page = Number.isInteger(requested) ? Math.min(starts.length, Math.max(1, requested)) : 1;
    if (target) {
      const index = results.indexOf(target);
      page = starts.filter(start => start <= index).length;
    }
    const canonical = pageUrl(url, page);
    canonical.hash = url.hash;
    if (canonical.href !== location.href) history.replaceState(history.state, '', canonical);

    const start = starts[page - 1];
    const end = starts[page] ?? results.length;
    const visible = new Set(results.slice(start, end));
    picker.value = category;
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === category);
    for (const button of views) button.setAttribute('aria-pressed', button.dataset.view === view);
    list.dataset.view = view;
    cards[0].toggleAttribute('data-lead', category === 'all' && page === 1 && visible.size >= 3);
    for (const card of cards) card.hidden = !visible.has(card);
    count.textContent = results.length;
    status.textContent = starts.length === 1 ? 'Показано проектов — ' + results.length :
      'Проекты с ' + (start + 1) + ' по ' + end + ' из ' + results.length + '. Страница ' + page + ' из ' + starts.length;
    showPages(canonical, page, starts.length);
  }

  function select(key, value, initial) {
    const url = new URL(location.href);
    url.hash = '';
    if (key === 'category') url.searchParams.delete('page');
    if (value === initial) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.pushState(null, '', url);

    if (document.startViewTransition && !reduced.matches && !document.hidden) {
      document.startViewTransition(render);
    } else {
      render();
    }
  }

  pager.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', link.href);
    render();
    const heading = document.getElementById('cases-title');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  });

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
