/* Кинолента главной. На сенсорном экране первое касание открывает панель, второе — кейс. */
(() => {
  'use strict';
  const block = document.querySelector('#cases .case-gallery');
  if (!block) return;
  const items = [...block.querySelectorAll('.strip')];
  const labels = [...block.querySelectorAll('.panel-caption')];
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const {select} = initCaseGallery(block.querySelector('.panels'), items, labels, 230, (item, label, active) => {
    item.classList.toggle('open', active);
    if (active) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    label.classList.toggle('open', active);
    label.hidden = !active;
  });

  let hoverTimer;
  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }

  items.forEach((item, i) => {
    const isOpen = () => item.classList.contains('open');
    // При прокрутке неподвижный указатель тоже вызывает pointerenter.
    item.addEventListener('pointermove', event => {
      if (hoverTimer || isOpen() || !hover.matches || event.pointerType !== 'mouse') return;
      hoverTimer = setTimeout(() => {
        hoverTimer = null;
        select(i);
      }, 60);
    });
    item.addEventListener('pointerleave', cancelHover);
    item.addEventListener('focus', () => {
      cancelHover();
      if (!isOpen() && item.matches(':focus-visible')) select(i);
    });
    item.addEventListener('click', event => {
      cancelHover();
      if (isOpen() || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i);
    });
  });
})();
