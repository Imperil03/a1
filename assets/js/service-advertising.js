(() => {
  'use strict';

  // Статичный кадр по умолчанию. Движение идёт только в видимой части страницы.
  function initLeadFlow() {
    const flow = document.querySelector('.lead-flow');
    if (!flow || !('IntersectionObserver' in window)) return;
    let visible = false;
    const sync = () => flow.toggleAttribute('data-visible', visible && !document.hidden);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(flow);
    document.addEventListener('visibilitychange', sync);
    flow.setAttribute('data-animated', '');
  }

  function initFoldedStack() {
    const steps = document.querySelector('.service-steps');
    if (!steps) return;
    const bar = document.querySelector('.service-index');
    steps.addEventListener('toggle', event => {
      // Открытая карточка возвращается в поток. Держим её заголовок в поле зрения.
      const step = event.target;
      if (!step.open || !step.matches('details')) return;
      requestAnimationFrame(() => {
        if (!step.open) return;
        const bounds = step.getBoundingClientRect();
        if (bounds.top < bar.offsetHeight || bounds.bottom > innerHeight || bounds.top > innerHeight * .38) {
          step.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      });
    }, true);
  }

  // Без JavaScript сводка и таблица остаются видимыми одна под другой.
  function initMonthlyReport() {
    const list = document.querySelector('.monthly-tabs');
    if (!list) return;
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    if (!tabs.length || panels.some(panel => !panel)) return;

    function select(index) {
      tabs.forEach((tab, i) => {
        const selected = index === i;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[i].setAttribute('aria-hidden', String(!selected));
        panels[i].inert = !selected;
      });
    }

    tabs.forEach((tab, index) => {
      const panel = panels[index];
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tab.addEventListener('click', () => select(index));
      tab.addEventListener('keydown', event => {
        const next = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        tabs[next].focus({preventScroll: true});
      });
    });
    select(0);
    list.hidden = false;
  }

  initMonthlyReport();
  initLeadFlow();
  initFoldedStack();
})();
