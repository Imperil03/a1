(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;

  // Подписка на прокрутку нужна лишь рядом с блоком, пока он реагирует на движение.
  function watchScroll(target, queue, enabled, margin = '0px', leave) {
    let near = !canObserve;
    function sync() {
      if (near && enabled()) {
        window.addEventListener('scroll', queue, {passive: true});
        queue();
      } else {
        window.removeEventListener('scroll', queue);
      }
    }
    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        near = entry.isIntersecting;
        if (!near) leave?.();
        sync();
      }, {rootMargin: margin}).observe(target);
    } else sync();
    return sync;
  }

  function initApproach() {
    if (reduced.matches || !canObserve) return;
    // Сначала измеряем все строки, затем меняем стили. При входе по якорю текст уже виден.
    const rows = [...document.querySelectorAll('.demand-decision')]
      .filter(row => row.getBoundingClientRect().top >= innerHeight);
    if (!rows.length) return;
    const reveal = new IntersectionObserver(entries => {
      let delay = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        target.style.setProperty('--demand-delay', delay + 'ms');
        target.dataset.demandReveal = 'shown';
        delay += 75;
      }
    }, {threshold: .05});
    for (const row of rows) {
      row.dataset.demandReveal = 'pending';
      reveal.observe(row);
    }
  }

  function initStages() {
    const story = document.querySelector('[data-stage-story]');
    if (!story) return;
    const steps = [...story.querySelectorAll('.beat')];
    const pictures = steps.map(step => step.querySelector('.hero-image'));
    const texts = steps.map(step => step.querySelector('.chapter'));
    const modal = story.parentElement.querySelector('dialog');
    const viewport = modal.querySelector('.process-dialog__view');
    const dismiss = modal.querySelector('button');
    let owner, placeholder;
    let active = -1;
    let pending = false;
    const desktop = matchMedia('(min-width:960px) and (min-height:580px)');
    const select = () => {
      pending = false;
      if (modal.open) return;
      const guide = innerHeight * .46;
      let next = -1;
      if (desktop.matches) {
        next = texts.findIndex(item => item.getBoundingClientRect().bottom > guide);
        if (next === -1) next = steps.length - 1;
      }
      if (next === active) return;
      if (active >= 0) steps[active].classList.remove('is-current');
      if (next >= 0) steps[next].classList.add('is-current');
      pictures.forEach((button, i) => {
        const host = button.parentElement;
        const inactive = desktop.matches && next !== i;
        if (host.inert !== inactive) host.inert = inactive;
      });
      active = next;
    };
    const queue = () => {
      if (!pending) { pending = true; requestAnimationFrame(select); }
    };
    story.classList.add('is-ready');
    select();
    document.fonts?.ready.then(queue);
    const sync = watchScroll(story, queue, () => desktop.matches, '160px 0px');
    desktop.addEventListener('change', () => { sync(); queue(); });
    addEventListener('resize', queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(story);

    // Перемещаем тот же узел вместе с обработчиками, таймером и текущим кадром.
    function moveScene(host, parent, before = null) {
      if (parent.moveBefore) parent.moveBefore(host, before);
      else parent.insertBefore(host, before);
    }
    pictures.forEach(button => button.addEventListener('click', () => {
      if (owner) return;
      owner = button;
      const host = button.parentElement;
      const scene = host.querySelector('[data-example]:not([hidden])');
      const art = button.querySelector('.stage-art');
      modal.toggleAttribute('data-live', !!scene);
      modal.setAttribute('aria-label', (scene || art).getAttribute('aria-label'));
      if (scene) {
        // На телефоне замещаем пример блоком той же высоты, чтобы не сдвинуть страницу.
        placeholder = document.createElement('div');
        placeholder.className = host.className;
        placeholder.style.height = host.getBoundingClientRect().height + 'px';
        placeholder.setAttribute('aria-hidden', 'true');
        host.before(placeholder);
        moveScene(host, viewport);
      } else {
        viewport.append(art.cloneNode(true));
      }
      modal.showModal();
      viewport.scrollTop = 0;
    }));
    function closeView() {
      if (!owner) return;
      if (placeholder) {
        moveScene(owner.parentElement, placeholder.parentElement, placeholder);
        placeholder.remove();
        placeholder = null;
      } else {
        viewport.replaceChildren();
      }
      modal.close();
      owner.focus({preventScroll:true});
      owner = null;
      queue();
    }
    dismiss.addEventListener('click', closeView);
    modal.addEventListener('cancel', event => {
      event.preventDefault();
      closeView();
    });
    modal.addEventListener('click', event => {
      // Ссылка «Отправить» в макете телефона ведёт к следующему этапу на странице.
      if (event.target === modal || !modal.hasAttribute('data-live') ||
          event.target.closest('a[href^="#"]')) closeView();
    });
  }

  function initPlatforms() {
    const strip = document.querySelector('[data-platform-strip]');
    if (!strip) return;
    const viewport = strip.querySelector('.delivery-stack__window');
    const nav = document.querySelector('[data-section-index]');
    let scheduled = 0;
    let manual = false;
    let startX = 0;
    let startY = 0;

    function update() {
      scheduled = 0;
      if (reduced.matches || manual || document.hidden) return;
      const box = viewport.getBoundingClientRect();
      const limit = viewport.scrollWidth - viewport.clientWidth;
      const height = window.innerHeight - (nav?.offsetHeight || 0);
      const distance = Math.max(1, height - box.height);
      // Показываем оба крайних набора целиком до и после движения.
      const inset = Math.min(64, distance * 0.1);
      const progress = (window.innerHeight - box.bottom - inset) / (distance - 2 * inset);
      viewport.scrollLeft = limit * Math.min(1, Math.max(0, progress));
    }

    function queue() {
      if (!scheduled && !manual && !reduced.matches) {
        scheduled = requestAnimationFrame(update);
      }
    }

    function setMotion() {
      strip.toggleAttribute('data-linked', !reduced.matches);
      manual = false;
      if (reduced.matches) {
        viewport.removeAttribute('tabindex');
        viewport.scrollLeft = 0;
      } else {
        viewport.tabIndex = 0;
      }
      sync();
    }

    const sync = watchScroll(viewport, queue, () => !reduced.matches, '0px', () => { manual = false; });
    // Нативный свайп и клавиатура имеют приоритет, пока лента видна.
    viewport.addEventListener('touchstart', e => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, {passive:true});
    viewport.addEventListener('touchmove', e => {
      const {clientX, clientY} = e.touches[0];
      if (Math.abs(clientX - startX) > Math.abs(clientY - startY) + 6) manual = true;
    }, {passive:true});
    viewport.addEventListener('wheel', e => {
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) manual = true;
    }, {passive:true});
    viewport.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') manual = true;
    });
    viewport.addEventListener('focusin', e => {
      if (e.target.matches(':focus-visible')) manual = true;
    });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', sync);
    reduced.addEventListener('change', setMotion);
    setMotion();
  }

  initApproach();
  initStages();
  initPlatforms();
})();
