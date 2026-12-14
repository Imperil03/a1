/* Вкладки на широком экране, раскрывающиеся ответы на телефоне и без JavaScript. */
(() => {
  'use strict';

  const wide = matchMedia('screen and (min-width: 961px)');

  function solutions(container) {
    const folds = [...container.querySelectorAll('details')];
    const panels = folds.map(fold => fold.querySelector('.sc-solution'));
    const headings = folds.map(fold => fold.querySelector('summary'));
    const openOnMobile = folds.some(fold => fold.open);
    let selected = Number(container.dataset.initialTab || 1) - 1;
    let list, tabs;

    // На телефоне достаточно исходных details. Новый экземпляр картинки
    // даже вне документа может инициировать запрос до появления блока.
    function buildTabs() {
      list = document.createElement('div');
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-orientation', 'vertical');
      list.setAttribute('aria-labelledby', container.getAttribute('aria-labelledby'));
      tabs = headings.map((summary, i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = panels[i].id + '-tab';
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', panels[i].id);
        tab.append(summary.textContent.trim());
        tab.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>');
        list.append(tab);
        tab.addEventListener('click', () => select(i));
        return tab;
      });
      list.addEventListener('keydown', moveFocus);
    }

    folds.forEach((fold, i) => {
      fold.addEventListener('toggle', () => {
        if (wide.matches || !fold.open) return;
        selected = i;
        if (!fold.hasAttribute('name')) return;
        // При закрытии предыдущего ответа выбранный заголовок может уйти под меню.
        requestAnimationFrame(() => {
          if (wide.matches || !fold.open) return;
          const bounds = fold.getBoundingClientRect();
          const menu = document.querySelector('[data-section-index]');
          if (bounds.top < (menu?.offsetHeight || 0) || bounds.bottom > innerHeight) {
            fold.scrollIntoView({block: 'start', behavior: 'instant'});
          }
        });
      });
    });

    function select(index) {
      selected = index;
      tabs.forEach((tab, i) => {
        const current = i === index;
        tab.tabIndex = current ? 0 : -1;
        tab.setAttribute('aria-selected', String(current));
        panels[i].setAttribute('aria-hidden', String(!current));
        panels[i].inert = !current;
        panels[i].tabIndex = current ? 0 : -1;
      });
    }

    function moveFocus(event) {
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
    }

    function layout() {
      const hadFocus = container.contains(document.activeElement);
      if (wide.matches) {
        if (!list) buildTabs();
        panels.forEach((panel, i) => {
          const image = headings[i].querySelector('img');
          if (image) tabs[i].prepend(image);
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tabs[i].id);
        });
        select(selected);
        container.replaceChildren(list, ...panels);
        if (hadFocus) tabs[selected].focus({preventScroll: true});
      } else if (list?.isConnected) {
        panels.forEach((panel, i) => {
          const image = tabs[i].querySelector('img');
          if (image) headings[i].prepend(image);
          for (const attr of ['role','aria-labelledby','aria-hidden','tabindex','inert']) panel.removeAttribute(attr);
          folds[i].append(panel);
          folds[i].open = openOnMobile && i === selected;
        });
        container.replaceChildren(...folds);
        if (hadFocus) headings[selected].focus({preventScroll: true});
      }
    }
    wide.addEventListener('change', layout);
    layout();
  }

  document.querySelectorAll('[data-needs]').forEach(solutions);
})();
