(() => {
  'use strict';

  // Переключаем разборы и отчёты только после подготовки всех панелей.
  // В статической версии каждое пояснение остаётся рядом со своим примером.
  function initSwitches() {
    document.querySelectorAll('[data-service-switch]').forEach((group, groupIndex) => {
      const panels = [];
      const buttons = [...group.children].map((item, i) => {
        const heading = item.querySelector('h3');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = heading.textContent;
        heading.replaceChildren(button);
        const panel = document.createElement('div');
        panel.className = 'switch-panel';
        panel.id = 'service-panel-' + groupIndex + '-' + i;
        while (heading.nextSibling) panel.append(heading.nextSibling);
        item.append(panel);
        panels.push(panel);
        button.setAttribute('aria-controls', panel.id);
        return button;
      });
      function select(active, follow = false) {
        buttons.forEach((button, i) => {
          button.setAttribute('aria-expanded', String(i === active));
          panels[i].hidden = i !== active;
        });
        if (!follow) return;
        const button = buttons[active];
        const top = document.querySelector('.service-index').offsetHeight + 12;
        if (button.getBoundingClientRect().top < top ||
            (innerWidth < 960 && panels[active].getBoundingClientRect().bottom > innerHeight)) {
          button.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      }
      buttons.forEach((button, i) => {
        button.addEventListener('click', () => select(i, true));
        button.addEventListener('keydown', event => {
          const pos = {ArrowUp: i-1, ArrowDown: i+1, Home: 0, End: buttons.length-1}[event.key];
          if (pos === undefined) return;
          event.preventDefault();
          const next = (pos + buttons.length) % buttons.length;
          buttons[next].focus({preventScroll: true});
          select(next, true);
        });
      });
      select(0);
      group.setAttribute('data-ready', '');
    });

    document.querySelectorAll('.landing-view').forEach(view => {
      const slider = view.querySelector('input');
      const controls = view.querySelector('.landing-controls');
      function render() {
        view.style.setProperty('--compare', slider.value + '%');
        slider.setAttribute('aria-valuetext', 'До ' + slider.value + '%, после ' + (100-slider.value) + '%');
        for (const button of controls.children) {
          button.setAttribute('aria-pressed', String(button.dataset.position === slider.value));
        }
      }
      slider.addEventListener('input', render);
      controls.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        slider.value = button.dataset.position;
        render();
      });
      render();
      slider.hidden = controls.hidden = false;
      view.setAttribute('data-compare', '');
    });
  }

  // Каждому критерию соответствуют возможные решения из брифа.
  // На телефоне переносим подходящие решения под выбранный критерий.
  function initAssessment() {
    const map = document.querySelector('[data-service-map]');
    if (!map || !('ResizeObserver' in window)) return;
    const wide = matchMedia('(min-width: 960px)');
    const svg = map.querySelector('svg');
    const inputs = [...map.querySelectorAll('[data-outcomes]')];
    const results = map.querySelector('.assessment-results');
    const outputs = [...results.querySelectorAll('li')];
    const linked = inputs.map(item => item.dataset.outcomes.split(' ').map(Number));
    results.id = 'assessment-results';
    const buttons = inputs.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.textContent;
      item.replaceChildren(button);
      button.setAttribute('aria-controls', results.id);
      return button;
    });
    let active = 0;
    function draw() {
      if (!wide.matches || active < 0) return;
      const box = svg.getBoundingClientRect();
      const middle = box.height * .5;
      const x = box.width * .5;
      const links = linked[active];
      const paths = [];
      function connect(item, left, on) {
        const rect = item.getBoundingClientRect();
        const y = rect.top - box.top + rect.height / 2;
        const start = left ? 0 : box.width;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M' + start + ' ' + y + ' C' + x + ' ' + y + ' ' + start + ' ' + middle + ' ' + x + ' ' + middle);
        if (on) path.setAttribute('class', 'active');
        paths.push(path);
      }
      inputs.forEach((item, i) => connect(item, true, i === active));
      outputs.forEach((item, i) => {
        const on = links.includes(i);
        item.classList.toggle('is-linked', on);
        connect(item, false, on);
      });
      svg.replaceChildren(...paths);
    }
    function select(index, follow = false) {
      active = index;
      const desktop = wide.matches;
      buttons.forEach((button, i) => {
        button.removeAttribute(desktop ? 'aria-expanded' : 'aria-pressed');
        button.setAttribute(desktop ? 'aria-pressed' : 'aria-expanded', String(i === active));
        if (desktop) button.setAttribute('aria-describedby', linked[i].map(n => outputs[n].id).join(' '));
        else button.removeAttribute('aria-describedby');
      });
      outputs.forEach((item, i) => { item.hidden = !desktop && active >= 0 && !linked[active].includes(i); });
      const parent = desktop || active < 0 ? map : inputs[active];
      if (results.parentElement !== parent) parent.append(results);
      if (!desktop && follow && active >= 0) {
        const button = buttons[active];
        if (button.getBoundingClientRect().top < 66 || results.getBoundingClientRect().bottom > innerHeight) {
          button.scrollIntoView({block: 'start', behavior: 'instant'});
        }
      }
      draw();
    }
    outputs.forEach((item, i) => { item.id = 'assessment-outcome-' + i; });
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => select(!wide.matches && i === active ? -1 : i, true));
      button.addEventListener('focus', () => { if (wide.matches) select(i); });
      button.addEventListener('pointerenter', event => {
        if (wide.matches && event.pointerType === 'mouse' && !map.querySelector(':focus-visible')) select(i);
      });
    });
    function layout() { select(Math.max(0, active)); }
    layout();
    wide.addEventListener('change', layout);
    const observer = new ResizeObserver(draw);
    [map, ...inputs, ...outputs].forEach(el => observer.observe(el));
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

  initSwitches();
  initAssessment();
  initFoldedStack();
})();
