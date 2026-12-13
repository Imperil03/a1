(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;

  function initStages() {
    const story = document.querySelector('[data-stage-story]');
    if (!story) return;
    const steps = [...story.querySelectorAll('.beat')];
    const pictures = steps.map(step => step.querySelector('.hero-image'));
    const texts = steps.map(step => step.querySelector('.chapter'));
    const modal = story.parentElement.querySelector('dialog');
    let view, owner;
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
      active = next;
      steps.forEach((step, i) => {
        step.classList.toggle('is-current', i === active);
        pictures[i].parentElement.inert = desktop.matches && active !== i;
      });
    };
    const queue = () => {
      if (!pending) { pending = true; requestAnimationFrame(select); }
    };
    story.classList.add('is-ready');
    select();
    document.fonts?.ready.then(queue);
    desktop.addEventListener('change', queue);
    // Вне раздела прокрутка не требует замеров высоты этапов.
    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          addEventListener('scroll', queue, {passive:true});
          queue();
        } else {
          removeEventListener('scroll', queue);
        }
      }, {rootMargin: '160px 0px'}).observe(story);
    } else {
      addEventListener('scroll', queue, {passive:true});
    }
    addEventListener('resize', queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(story);

    pictures.forEach(button => button.addEventListener('click', () => {
      owner = button;
      view = button.querySelector('.stage-art').cloneNode(true);
      modal.append(view);
      modal.setAttribute('aria-label', view.getAttribute('aria-label'));
      modal.showModal();
    }));
    modal.addEventListener('click', () => modal.close());
    modal.addEventListener('close', () => {
      view.remove();
      view = null;
      owner?.focus({preventScroll:true});
      queue();
    });
  }

  function initPlatforms() {
    const strip = document.querySelector('[data-platform-strip]');
    if (!strip) return;
    const viewport = strip.querySelector('.delivery-stack__window');
    const nav = document.querySelector('[data-section-index]');
    let scheduled = 0;
    let manual = false;
    let visible = false;
    let startX = 0;
    let startY = 0;

    function update() {
      scheduled = 0;
      if (!visible || reduced.matches || manual || document.hidden) return;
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
      if (!scheduled && visible && !manual && !reduced.matches) {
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
        queue();
      }
    }

    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) manual = false;
        queue();
      }).observe(viewport);
    } else {
      visible = true;
    }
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
    document.addEventListener('visibilitychange', queue);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    reduced.addEventListener('change', setMotion);
    setMotion();
  }

  initStages();
  initPlatforms();
})();
