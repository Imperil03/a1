(() => {
  'use strict';

  // Ползунки демонстрируют независимую настройку ставок. Без JS виден нативный range.
  document.querySelectorAll('.direct-bid input').forEach(slider => {
    const update = () => {
      const level = (slider.valueAsNumber - slider.min) / (slider.max - slider.min);
      slider.style.setProperty('--level', (level * 100) + '%');
    };
    update();
    slider.setAttribute('data-level', '');
    slider.addEventListener('input', update);
  });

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

  initLeadFlow();
  initFoldedStack();
})();
