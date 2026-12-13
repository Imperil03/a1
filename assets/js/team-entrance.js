/* team-entrance */
(() => {
  'use strict';
  const team = document.querySelector('.team-section#team');
  if (!team || team.dataset.teamEntrance || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const portraits = [...team.querySelectorAll('.people-grid .person-photo')].map(element => ({
    element,
    cell: element.closest('li') || element,
    image: element.querySelector('img'),
    done: false
  }));
  if (!portraits.length) return;
  team.dataset.teamEntrance = 'ready';
  const byElement = new Map(portraits.map(record => [record.element, record]));
  let observer;

  function finish(record) {
    record.done = true;
    observer?.unobserve(record.element);
    record.element.classList.remove('is-team-entering');
    record.element.style.removeProperty('--team-enter-delay');
  }

  function finishAll() {
    portraits.forEach(finish);
    observer?.disconnect();
  }

  function finishRunning() {
    portraits.forEach(record => {
      if (record.element.classList.contains('is-team-entering')) finish(record);
    });
  }

  function start(record, delay) {
    if (record.done) return;
    if (reduced.matches || document.hidden || !record.image?.complete || !record.image.naturalWidth) {
      finish(record);
      return;
    }
    record.done = true;
    record.element.style.setProperty('--team-enter-delay', `${delay}ms`);
    record.element.classList.add('is-team-entering');
    // Observe until completion so a fast exit can settle the image immediately.
  }

  function observe(record) {
    if (record.done) return;
    const bounds = record.element.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom <= 0) finish(record);
    else if (bounds.width && bounds.height) observer.observe(record.element);
  }

  observer = new IntersectionObserver(entries => {
    // Grid-cell positions do not move with the portrait's entrance transform.
    const positions = portraits.map(record => ({ record, bounds: record.cell.getBoundingClientRect() }));
    entries.forEach(entry => {
      const record = byElement.get(entry.target);
      if (!record) return;
      const bounds = entry.boundingClientRect;
      if (record.done) {
        if (!entry.isIntersecting) finish(record);
        return;
      }
      if (bounds.top < 0 || bounds.bottom <= 0) { finish(record); return; }
      if (!entry.isIntersecting || bounds.top >= innerHeight) return;
      const current = positions.find(position => position.record === record);
      const row = positions.filter(position => Math.abs(position.bounds.top - current.bounds.top) < 4)
        .sort((a, b) => a.bounds.left - b.bounds.left);
      const column = row.findIndex(position => position.record === record);
      start(record, Math.min(Math.max(column, 0), 5) * 55);
    });
  }, { rootMargin: '0px 0px -16px 0px', threshold: .01 });

  portraits.forEach(observe);

  portraits.forEach(record => {
    const complete = event => {
      if (event.animationName === 'team-portrait-in') finish(record);
    };
    record.element.addEventListener('animationend', complete);
    record.element.addEventListener('animationcancel', complete);
    record.cell.addEventListener('focusin', () => finish(record));
  });

  reduced.addEventListener('change', () => { if (reduced.matches) finishAll(); });
  window.addEventListener('resize', finishRunning, { passive: true });
  window.addEventListener('pagehide', finishAll);
  window.addEventListener('beforeprint', finishAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishRunning(); });
})();
