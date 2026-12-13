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
    const chooser = story.querySelector('.sc-search-options');
    const options = [...chooser.querySelectorAll('button')];
    const pages = [...story.querySelectorAll('.sc-search-pages > div')];
    const field = story.querySelector('.sc-search-field span');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let visible = false;
    let automatic = true;
    let timer;

    function render() {
      clearTimeout(timer);
      const query = options[index].getAttribute('aria-label');
      const playing = automatic && !reduced.matches && visible && !document.hidden;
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
        if (index === options.length - 1) {
          automatic = false;
          return;
        }
        timer = setTimeout(() => {
          index++;
          render();
        }, 3800);
      }
      type();
    }

    function choose(i) {
      index = i;
      automatic = false;
      render();
    }
    options.forEach((button, i) => {
      button.addEventListener('click', () => choose(i));
      button.addEventListener('focus', () => {
        if (automatic && button.matches(':focus-visible')) choose(index);
      });
      button.addEventListener('keydown', event => {
        const next = {
          ArrowLeft: (i + options.length - 1) % options.length,
          ArrowRight: (i + 1) % options.length,
          Home: 0, End: options.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        choose(next);
        options[next].focus();
      });
    });
    chooser.hidden = false;
    if (!('IntersectionObserver' in window)) return;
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

  document.querySelectorAll('.sc-search-story').forEach(searchStory);
  initExamples();
  document.querySelectorAll('[data-needs]').forEach(solutions);
})();
