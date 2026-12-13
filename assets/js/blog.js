/* В исходном HTML доступны все статьи, текст и якоря. */
(() => {
  'use strict';
  const journal = document.querySelector('.journal');
  const notice = journal.querySelector('.blog-notice');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'a1:blog:bookmarks';
  const buttons = [...journal.querySelectorAll('[data-save]')];
  const savedToggle = journal.querySelector('.saved-toggle');
  let timer;

  function announce(message) {
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => { notice.textContent = ''; }, 2600);
  }

  function readList(key) {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(stored)) return new Set(stored);
    } catch { /* Хранилище может быть недоступно в приватном окне. */ }
    return new Set();
  }

  function storeList(key, values) {
    try {
      localStorage.setItem(key, JSON.stringify([...values]));
      return true;
    } catch {
      announce('Браузер запретил сохранение. Изменения действуют до перезагрузки.');
      return false;
    }
  }

  let saved = readList(storageKey);
  function updateBookmarks() {
    for (const button of buttons) {
      const pressed = saved.has(button.dataset.save);
      button.setAttribute('aria-pressed', String(pressed));
      button.title = pressed ? 'Убрать из закладок' : 'В закладки';
      const label = button.querySelector('span');
      if (label) label.textContent = pressed ? 'В закладках' : 'В закладки';
      button.hidden = false;
    }
    if (savedToggle) {
      const count = savedToggle.querySelector('span');
      count.hidden = !saved.size;
      count.textContent = saved.size;
      savedToggle.setAttribute('aria-label', 'Закладки, сохранено статей ' + saved.size);
    }
  }

  const library = journal.querySelector('.library');
  const renderCatalog = library ? initCatalog() : null;
  updateBookmarks();
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const slug = button.dataset.save;
      const removed = saved.delete(slug);
      if (!removed) saved.add(slug);
      if (storeList(storageKey, saved)) {
        announce(removed ? 'Статья удалена из закладок' : 'Статья добавлена в закладки');
      }
      updateBookmarks();
      if (savedToggle?.getAttribute('aria-pressed') === 'true') {
        renderCatalog();
        if (removed) savedToggle.focus();
      }
    });
  }

  function refreshBookmarks() {
    saved = readList(storageKey);
    updateBookmarks();
    renderCatalog?.();
  }
  window.addEventListener('pageshow', event => { if (event.persisted) refreshBookmarks(); });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || !event.key) refreshBookmarks();
  });

  function initCatalog() {
    const tools = library.querySelector('.journal-tools');
    const tabs = [...tools.querySelectorAll('[data-topic]')];
    const select = tools.querySelector('select');
    const selected = tools.querySelector('.journal-select span');
    const count = tools.querySelector('.journal-count');
    const input = tools.querySelector('input');
    const toggleSearch = tools.querySelector('.search-toggle');
    const status = library.querySelector('.journal-status');
    const empty = library.querySelector('.journal-empty');
    const paging = library.querySelector('.journal-pages');
    const random = journal.querySelector('.journal-random');
    const perPage = 6;
    const normalize = text => text.toLowerCase().replaceAll('ё', 'е').replace(/[^а-яa-z0-9]+/g, ' ').trim();
    const cards = [...library.querySelectorAll('[data-post]')].map(card => ({
      card, slug: card.dataset.post, category: card.dataset.category,
      href: card.querySelector('.post-title a').href,
      text: normalize(card.textContent + ' ' + card.dataset.keywords)
    }));
    let state;
    let editing = false;

    function fromUrl() {
      const params = new URLSearchParams(location.search);
      const topic = params.get('category');
      return {
        topic: tabs.some(tab => tab.dataset.topic === topic) ? topic : 'all',
        page: Math.max(1, parseInt(params.get('page'), 10) || 1),
        q: (params.get('q') || '').slice(0, input.maxLength),
        savedOnly: params.get('saved') === '1'
      };
    }

    function address({topic, q, page, savedOnly}, hash = '') {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries({
        category: topic === 'all' ? '' : topic, q, page: page > 1 ? page : '', saved: savedOnly ? 1 : ''
      })) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      url.hash = hash;
      return url;
    }

    function showPages(total) {
      paging.replaceChildren();
      paging.hidden = total <= 1;
      if (paging.hidden) return;
      function link(label, page, direction) {
        const valid = page >= 1 && page <= total;
        const node = document.createElement(valid ? 'a' : 'span');
        node.textContent = label;
        if (direction) node.setAttribute('rel', direction);
        else node.setAttribute('aria-label', 'Страница ' + page);
        if (valid) {
          node.href = address({...state, page}, 'materials');
          node.dataset.page = page;
          if (page === state.page) node.setAttribute('aria-current', 'page');
        } else node.setAttribute('aria-disabled', 'true');
        paging.append(node);
      }
      link('Назад', state.page - 1, 'prev');
      for (let i = 1; i <= total; i++) link(i, i);
      link('Вперёд', state.page + 1, 'next');
    }

    function render() {
      state = fromUrl();
      if (input.value !== state.q) input.value = state.q;
      const words = normalize(state.q).split(' ');
      const found = cards.filter(({slug, category, text}) =>
        (!state.savedOnly || saved.has(slug)) && (state.topic === 'all' || category === state.topic)
        && words.every(word => text.includes(word)));
      const total = Math.ceil(found.length / perPage);
      state.page = Math.min(state.page, total || 1);
      const canonical = address(state, location.hash);
      if (canonical.href !== location.href) history.replaceState(null, '', canonical);
      const start = (state.page - 1) * perPage;
      const visible = new Set(found.slice(start, start + perPage));
      for (const item of cards) item.card.hidden = !visible.has(item);
      for (const tab of tabs) {
        const active = tab.dataset.topic === state.topic;
        tab.setAttribute('aria-pressed', String(active));
        if (active) tab.append(count);
      }
      count.textContent = found.length;
      select.value = state.topic;
      selected.textContent = select.selectedOptions[0].textContent + ' (' + found.length + ')';
      if (state.q) toggleSearch.setAttribute('aria-expanded', 'true');
      savedToggle.setAttribute('aria-pressed', String(state.savedOnly));
      status.textContent = 'Найдено статей ' + found.length + (total > 1 ? '. Страница ' + state.page + ' из ' + total : '');
      empty.hidden = found.length > 0;
      if (!found.length) {
        const blank = state.savedOnly && !saved.size;
        empty.querySelector('h2').textContent = blank ? 'В закладках пока пусто' : 'Ничего не найдено';
        empty.querySelector('p').textContent = blank
          ? 'Нажмите на закладку под обложкой, чтобы вернуться к статье позже.'
          : 'Попробуйте другую тему или измените запрос.';
      }
      showPages(total);
    }

    function go(changes, scroll = false) {
      const url = address({...state, page: 1, ...changes}, scroll ? 'materials' : '');
      const typing = 'q' in changes && !scroll;
      if (url.href !== location.href) {
        history[typing && editing ? 'replaceState' : 'pushState'](null, '', url);
      }
      editing = typing;
      if (!typing && !changes.q && !('page' in changes)) toggleSearch.setAttribute('aria-expanded', 'false');
      render();
      if (scroll) {
        library.focus({preventScroll: true});
        library.scrollIntoView();
      }
    }

    toggleSearch.addEventListener('click', () => {
      const open = toggleSearch.getAttribute('aria-expanded') !== 'true';
      toggleSearch.setAttribute('aria-expanded', String(open));
      if (open) input.focus();
      else if (state.q) go({q: ''});
    });
    input.addEventListener('input', () => go({q: input.value}));
    input.addEventListener('blur', () => { editing = false; });
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (input.value) go({q: ''});
        else if (toggleSearch.offsetWidth) {
          toggleSearch.setAttribute('aria-expanded', 'false');
          toggleSearch.focus();
        }
      }
      if (event.key === 'Enter') go({q: input.value}, true);
    });
    tabs.forEach(tab => tab.addEventListener('click', () => go({topic: tab.dataset.topic})));
    select.addEventListener('change', () => go({topic: select.value}));
    savedToggle.addEventListener('click', () => go({savedOnly: !state.savedOnly, q: '', topic: 'all'}));
    empty.querySelector('button').addEventListener('click', () => go({topic: 'all', q: '', savedOnly: false}, true));
    library.addEventListener('click', event => {
      const link = event.target.closest('[data-page], .post-topic');
      if (!link || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (link.dataset.page) go({page: Number(link.dataset.page)}, true);
      else go({topic: link.closest('[data-post]').dataset.category, q: '', savedOnly: false}, true);
    });
    window.addEventListener('popstate', () => { editing = false; render(); });

    random.addEventListener('click', () => {
      location.assign(cards[Math.floor(Math.random() * cards.length)].href);
    });
    const face = random.querySelector('.pc-face');
    const track = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    function look(event) {
      const rect = random.getBoundingClientRect();
      if (rect.bottom < 0) return;
      const offset = (delta, limit) => Math.round(Math.max(-limit, Math.min(limit, delta / 86)));
      const x = offset(event.clientX - rect.left - rect.width / 2, 2);
      const y = offset(event.clientY - rect.top - rect.height / 3, 2);
      face.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    }
    function syncFace() {
      document.removeEventListener('pointermove', look);
      face.style.transform = '';
      if (track.matches) document.addEventListener('pointermove', look, {passive: true});
    }
    track.addEventListener('change', syncFace);
    syncFace();
    render();
    tools.hidden = random.hidden = false;
    return render;
  }

  const post = journal.querySelector('[data-article]');
  if (!post) return;
  const toc = post.querySelector('.post-contents');
  if (matchMedia('(max-width: 900px)').matches && location.hash !== '#contents') toc.open = false;
  post.addEventListener('click', event => {
    if (event.target.closest('a[href="#contents"]')) toc.open = true;
  });
  const progress = post.querySelector('.reading-progress');
  function measure() {
    const {top, height} = post.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, -top / Math.max(1, height - innerHeight)));
    progress.style.transform = 'scaleX(' + (reduced.matches ? 0 : fraction) + ')';
  }
  window.addEventListener('scroll', measure, {passive: true});
  window.addEventListener('resize', measure);
  reduced.addEventListener('change', measure);
  post.addEventListener('toggle', measure, true);
  measure();

  const share = post.querySelector('.post-share');
  if (navigator.clipboard?.writeText) {
    share.hidden = false;
    share.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        announce('Ссылка скопирована');
      } catch { announce('Скопируйте ссылку из адресной строки браузера.'); }
    });
  }

  for (const list of post.querySelectorAll('[data-checklist]')) {
    const key = 'a1:check:' + post.dataset.article + ':' + list.closest('.chapter').id;
    const checked = readList(key);
    const total = document.createElement('p');
    total.className = 'check-total';
    total.setAttribute('role', 'status');
    list.after(total);
    list.classList.add('checklist');
    function count() {
      total.textContent = 'Проверено ' + list.querySelectorAll(':checked').length + ' из ' + list.children.length;
    }
    for (const item of list.children) {
      const box = document.createElement('input');
      const label = document.createElement('label');
      const text = item.textContent.trim();
      box.type = 'checkbox';
      box.checked = checked.has(text);
      label.append(box, ...item.childNodes);
      item.append(label);
      box.addEventListener('change', () => {
        if (box.checked) checked.add(text);
        else checked.delete(text);
        storeList(key, checked);
        count();
      });
    }
    count();
  }
})();
