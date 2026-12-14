/* Общий вход заголовков A1. Разбиваем текст только на время анимации. */
(() => {
  'use strict';
  const root = document.body;
  if (!root || root.dataset.headingRevealReady) return;
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 759px)');
  const chapter = root.dataset.headingEntrance === 'chapter';
  const targets = [...root.querySelectorAll('h2')];
  const running = new Map();
  const waiting = new Set();

  function finish(heading) {
    const record = running.get(heading);
    if (!record) return;
    running.delete(heading);
    record.animations.forEach(animation => animation.cancel());
    for (const {marker, node, generated} of record.parts) {
      generated.forEach(el => el.remove());
      marker.replaceWith(node);
    }
    if (record.labelAdded) heading.removeAttribute('aria-label');
    heading.dataset.headingReveal = 'done';
  }

  function finishRunning() {
    for (const heading of running.keys()) finish(heading);
  }

  function reveal(heading) {
    if (running.has(heading) || reduced.matches) return;
    if (document.hidden) {
      waiting.add(heading);
      return;
    }
    const record = {animations:[], parts:[], labelAdded:false};
    running.set(heading, record);
    try {
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.textContent.trim() && !node.parentElement.closest('svg,[aria-hidden="true"]')) nodes.push(node);
      }
      const label = nodes.map(node => node.data).join(' ').replace(/\s+/g, ' ').trim();
      if (!label) return finish(heading);
      if (!heading.hasAttribute('aria-label') && !heading.hasAttribute('aria-labelledby')) {
        heading.setAttribute('aria-label', label);
        record.labelAdded = true;
      }

      const words = [];
      for (const node of nodes) {
        const fragment = document.createDocumentFragment();
        const marker = document.createComment('a1-heading');
        const generated = [];
        fragment.append(marker);
        for (const token of node.data.split(/(\s+)/u).filter(Boolean)) {
          let element;
          if (/^\s+$/u.test(token)) {
            element = document.createTextNode(token);
          } else {
            element = document.createElement('span');
            element.className = 'a1-heading-mask';
            element.setAttribute('aria-hidden','true');
            const word = document.createElement('span');
            word.className = 'a1-heading-word';
            word.textContent = token;
            words.push(word);
            element.append(word);
          }
          generated.push(element);
          fragment.append(element);
        }
        record.parts.push({marker, node, generated});
        node.replaceWith(fragment);
      }

      heading.dataset.headingReveal = 'running';
      const [duration, stagger, maxStep] = chapter
        ? (compact.matches ? [480,155,48] : [640,290,58])
        : (compact.matches ? [420,120,42] : [560,220,42]);
      const step = Math.min(maxStep, stagger / Math.max(1,words.length-1));
      words.forEach((word,index) => {
        const animation = word.animate(
          [{transform:'translateY(125%)'}, {transform:'translateY(0)'}],
          {duration,delay:65+index*step,easing:'cubic-bezier(.16, 1, .3, 1)',fill:'both'}
        );
        record.animations.push(animation);
      });
      Promise.all(record.animations.map(animation => animation.finished.catch(() => {})))
        .then(() => { if (running.get(heading) === record) finish(heading); });
    } catch { finish(heading); }
  }

  // Во время перехода не разбираем на слова пролетающие мимо заголовки.
  // При ручной прокрутке и повторном входе наблюдатель работает как обычно.
  let destination = null;
  document.addEventListener('a1:anchor', ({detail: target}) => {
    destination = target?.closest('section') || target;
  });
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) {
        if (!destination || destination.contains(target)) reveal(target);
      } else {
        waiting.delete(target);
        finish(target);
        target.dataset.headingReveal = 'ready';
      }
    }
  }, {threshold:0});

  function syncPreference() {
    observer.disconnect();
    waiting.clear();
    finishRunning();
    root.dataset.headingRevealReady = reduced.matches ? 'reduced' : 'ready';
    for (const heading of targets) {
      heading.dataset.headingReveal = reduced.matches ? 'reduced' : 'ready';
      if (!reduced.matches) observer.observe(heading);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finishRunning();
    else {
      for (const heading of waiting) reveal(heading);
      waiting.clear();
    }
  });
  reduced.addEventListener('change', syncPreference);
  window.addEventListener('beforeprint', finishRunning);
  window.addEventListener('pagehide', finishRunning);
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    // Изменение высоты из-за адресной строки телефона не прерывает появление.
    if (width !== window.innerWidth) finishRunning();
    width = window.innerWidth;
  }, {passive:true});
  syncPreference();
})();
