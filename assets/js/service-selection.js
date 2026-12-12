/* Интерактивные примеры для услуг. Без JS задачи читаются в обычных details. */
(() => {
  'use strict';

  function replay() {
    const film = document.querySelector('.service-reel video');
    const play = document.querySelector('.service-reel .showreel-control');
    if (!film || !play || play.hidden || film.error) return;
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'showreel-control sc-replay';
    reset.title = 'Смотреть с начала';
    reset.setAttribute('aria-label', reset.title);
    reset.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9a8.5 8.5 0 1 1 .4 7M4 3v6h6"/></svg>';
    reset.addEventListener('click', () => {
      film.currentTime = 0;
      if (film.paused) play.click();
    });
    film.addEventListener('error', () => reset.remove(), {once: true});
    play.before(reset);
  }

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

  replay();
  document.querySelectorAll('[data-needs]').forEach(solutions);
})();
