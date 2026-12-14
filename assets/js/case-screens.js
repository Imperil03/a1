/* Управление слайдами «Внутри проекта» только на /test2/. */
(() => {
  'use strict';
  const block = document.querySelector('#cases .presentation');
  if (!block) return;
  const spread = block.querySelector('.spread');
  const items = [...spread.querySelectorAll('.device-story')];
  const labels = [...block.querySelectorAll('.chapters button')];
  const {select, move} = initCaseGallery(spread, items, labels, 150, (item, label, active) => {
    item.hidden = !active;
    label.setAttribute('aria-pressed', String(active));
  });
  block.querySelector('.navigation').hidden = false;
  block.querySelector('.prior').addEventListener('click', () => move(-1));
  block.querySelector('.after').addEventListener('click', () => move(1));
  labels.forEach((button, i) => button.addEventListener('click', () => select(i)));

  let start, swipedAt = -Infinity;
  spread.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive: true});
  spread.addEventListener('touchcancel', () => { start = null; }, {passive: true});
  spread.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    swipedAt = performance.now();
    move(dx < 0 ? 1 : -1);
  }, {passive: true});
  spread.addEventListener('click', event => {
    if (performance.now() - swipedAt < 360) event.preventDefault();
  });
})();
