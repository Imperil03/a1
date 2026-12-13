/* Интерактивные примеры для услуг. Без JS задачи читаются в обычных details. */
(() => {
  'use strict';

  function solutions(container) {
    const wide = matchMedia('screen and (min-width: 961px)');
    const folds = [...container.querySelectorAll('details')];
    const panels = folds.map(fold => fold.querySelector('.sc-solution'));
    const list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-orientation', 'vertical');
    list.setAttribute('aria-labelledby', container.getAttribute('aria-labelledby'));
    let selected = 0;
    const tabs = folds.map((fold, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.id = panels[i].id + '-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panels[i].id);
      tab.textContent = fold.querySelector('summary').textContent;
      tab.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>');
      list.append(tab);
      tab.addEventListener('click', () => select(i));
      fold.addEventListener('toggle', () => {
        if (!wide.matches && fold.open) selected = i;
      });
      return tab;
    });

    function select(index) {
      selected = index;
      tabs.forEach((tab, i) => {
        const current = i === index;
        tab.tabIndex = current ? 0 : -1;
        tab.setAttribute('aria-selected', String(current));
        panels[i].setAttribute('aria-hidden', String(!current));
        panels[i].tabIndex = current ? 0 : -1;
      });
    }

    list.addEventListener('keydown', event => {
      const next = {
        ArrowUp: (selected + tabs.length - 1) % tabs.length,
        ArrowDown: (selected + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });

    function layout() {
      const hadFocus = container.contains(document.activeElement);
      if (wide.matches) {
        panels.forEach((panel, i) => {
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tabs[i].id);
        });
        select(selected);
        container.replaceChildren(list, ...panels);
        if (hadFocus) tabs[selected].focus({preventScroll: true});
      } else if (list.isConnected) {
        panels.forEach((panel, i) => {
          for (const attr of ['role','aria-labelledby','aria-hidden','tabindex']) panel.removeAttribute(attr);
          folds[i].append(panel);
          folds[i].open = i === selected;
        });
        container.replaceChildren(...folds);
        if (hadFocus) folds[selected].querySelector('summary').focus({preventScroll: true});
      }
    }
    wide.addEventListener('change', layout);
    layout();
  }

  // Один показ трёх запросов. После ручного выбора остаёмся на выбранной странице.
  function searchStory(story) {
    const options = [...story.querySelectorAll('.sc-search-options button')];
    const pages = [...story.querySelectorAll('.sc-search-pages > div')];
    const field = story.querySelector('.sc-search-field span');
    const play = story.querySelector('.sc-search-play');
    const caption = play.querySelector('span');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const hold = 5300;
    const canObserve = 'IntersectionObserver' in window;
    let index = 0;
    let visible = false;
    let mode = 'play';
    let timer;
    story.style.setProperty('--search-hold', hold + 'ms');

    function render() {
      clearTimeout(timer);
      const query = options[index].firstElementChild.textContent;
      const playing = mode === 'play' && !reduced.matches && visible && !document.hidden;
      play.hidden = !canObserve || reduced.matches;
      play.classList.toggle('is-stopped', mode !== 'play');
      caption.textContent = {play: 'Пауза', pause: 'Продолжить', end: 'Повторить'}[mode];
      options.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        pages[i].setAttribute('aria-hidden', String(i !== index));
      });
      story.classList.remove('is-revealing');
      story.classList.toggle('is-typing', playing);
      if (!playing) {
        field.textContent = query;
        return;
      }
      let length = 0;
      function type() {
        field.textContent = query.slice(0, ++length);
        if (length < query.length) {
          timer = setTimeout(type, 35);
          return;
        }
        story.classList.remove('is-typing');
        story.classList.add('is-revealing');
        timer = setTimeout(() => {
          if (index === options.length - 1) mode = 'end';
          else index++;
          render();
        }, hold);
      }
      type();
    }

    function choose(i) {
      index = i;
      mode = index === options.length - 1 ? 'end' : 'pause';
      render();
    }
    options.forEach((button, i) => {
      button.disabled = false;
      button.addEventListener('click', () => choose(i));
      button.addEventListener('focus', () => {
        if (mode === 'play' && button.matches(':focus-visible')) {
          mode = 'pause';
          render();
        }
      });
      button.addEventListener('keydown', event => {
        const next = {
          ArrowUp: (i + options.length - 1) % options.length,
          ArrowDown: (i + 1) % options.length,
          Home: 0, End: options.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        choose(next);
        options[next].focus();
      });
    });
    play.addEventListener('click', () => {
      if (mode === 'end') index = 0;
      mode = mode === 'play' ? 'pause' : 'play';
      render();
    });
    if (!canObserve) return;
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry.intersectionRatio >= .5;
      if (inView === visible) return;
      visible = inView;
      render();
    }, {threshold: .5});
    observer.observe(story.querySelector('.sc-search-window'));
    reduced.addEventListener('change', render);
    document.addEventListener('visibilitychange', render);
    render();
  }

  // Примеры полностью читаются без движения. Анимация один раз при входе в экран.
  function initExamples() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < .18) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    }, {threshold: .18});
    document.querySelectorAll('[data-seo-reveal]').forEach(el => observer.observe(el));
  }

  function enablePreview() {
    const links = document.querySelectorAll('a[data-enlarge]');
    if (!links.length || !window.HTMLDialogElement) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'sc-enlarged';
    dialog.setAttribute('aria-labelledby', 'sc-preview-name');
    dialog.innerHTML = `
      <header>
        <strong id="sc-preview-name"></strong>
        <button type="button" aria-label="Изменить масштаб" aria-pressed="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/><path class="zoom-in" d="M10 7v6"/></svg>
        </button>
        <button type="button" autofocus aria-label="Закрыть">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
      </header>
      <div class="sc-enlarged__viewport" tabindex="0"></div>`;
    document.body.append(dialog);
    const viewport = dialog.querySelector('.sc-enlarged__viewport');
    const [zoom, close] = dialog.querySelectorAll('button');
    let owner;

    function setScale(full) {
      const fraction = viewport.scrollTop / (viewport.scrollHeight || 1);
      viewport.toggleAttribute('data-full', full);
      zoom.setAttribute('aria-pressed', String(full));
      viewport.scrollTop = fraction * viewport.scrollHeight;
    }
    function toggle() {
      setScale(!viewport.hasAttribute('data-full'));
    }
    viewport.addEventListener('click', toggle);
    zoom.addEventListener('click', toggle);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      viewport.replaceChildren();
      owner?.focus({preventScroll:true});
    });
    for (const link of links) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        owner = link;
        const large = new Image();
        large.alt = link.dataset.description;
        large.src = link.href;
        dialog.querySelector('strong').textContent = large.alt;
        viewport.replaceChildren(large);
        dialog.showModal();
        setScale(false);
        viewport.scrollTo(0, 0);
      });
    }
  }

  enablePreview();
  document.querySelectorAll('.sc-search-story').forEach(searchStory);
  initExamples();
  document.querySelectorAll('[data-needs]').forEach(solutions);
})();
