// На странице отзывов выбор источника не меняет порядок цитат.
(() => {
  'use strict';
  const filters = document.querySelector('.review-filters');
  const buttons = [...filters.querySelectorAll('[data-review-filter]')];
  const cards = [...document.querySelectorAll('[data-review-card]')];
  const status = document.querySelector('.review-announcement');
  const write = document.querySelector('.review-write');
  const defaultUrl = write.href;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const key = button.dataset.reviewFilter;
      for (const control of buttons) control.setAttribute('aria-pressed', String(button === control));
      for (const card of cards) card.hidden = key !== 'all' && card.dataset.reviewCard !== key;
      write.href = button.dataset.url || defaultUrl;
      write.setAttribute('aria-label', key === 'all' ? 'Оставить отзыв в 2ГИС' : 'Оставить отзыв — ' + button.textContent);
      status.textContent = button.textContent + '. Показано отзывов — ' + cards.filter(card => !card.hidden).length;
    });
  }
  filters.hidden = buttons.length < 3;

  const dialog = document.querySelector('.letter-dialog');
  const letters = [...document.querySelectorAll('.letter-open')];
  if (!dialog?.showModal || !letters.length) return;
  const title = dialog.querySelector('#letter-title');
  const documentView = dialog.querySelector('.letter-document');
  const toggle = dialog.querySelector('.letter-toggle');
  const magnify = dialog.querySelector('.letter-magnify');
  let opener;
  let current = 0;
  let reading = false;
  let drag;

  function setZoom(enlarged) {
    magnify.setAttribute('aria-pressed', String(enlarged));
    magnify.title = enlarged ? 'Уменьшить' : 'Увеличить';
    documentView.querySelector('.letter-zoom')?.setAttribute('aria-pressed', String(enlarged));
  }

  // Увеличиваем относительно точки касания. В увеличенном виде жестом двигают лист.
  function zoom(event) {
    if (drag?.moved && event.detail && event.currentTarget !== magnify) return;
    const image = documentView.querySelector('img');
    const enlarge = magnify.getAttribute('aria-pressed') !== 'true';
    const usePoint = event.currentTarget !== magnify && event.detail;
    const rect = image.getBoundingClientRect();
    const x = usePoint ? (event.clientX - rect.left) / rect.width : .5;
    const y = usePoint ? (event.clientY - rect.top) / rect.height : 0;
    setZoom(enlarge);
    documentView.scrollLeft = enlarge ? x * image.width - documentView.clientWidth / 2 : 0;
    documentView.scrollTop = enlarge ? y * image.height - documentView.clientHeight / 2 : 0;
  }

  magnify.addEventListener('click', zoom);
  documentView.addEventListener('pointerdown', event => {
    drag = null;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const scan = event.target.closest('.letter-zoom[aria-pressed="true"]');
    if (!scan) return;
    drag = {x: event.clientX, y: event.clientY, left: documentView.scrollLeft, top: documentView.scrollTop};
    scan.setPointerCapture(event.pointerId);
  });
  documentView.addEventListener('pointermove', event => {
    if (!drag || !(event.buttons & 1)) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    documentView.scrollTo(drag.left - dx, drag.top - dy);
  });

  function show(index) {
    current = (index + letters.length) % letters.length;
    const letter = letters[current];
    const restoreFocus = documentView.contains(document.activeElement);
    title.textContent = letter.querySelector('.letter-company').textContent;
    toggle.querySelector('span').textContent = reading ? 'Показать бланк' : 'Читать текст';
    magnify.hidden = reading;
    drag = null;
    if (reading) {
      documentView.replaceChildren(letter.nextElementSibling.cloneNode(true));
    } else {
      const scan = document.createElement('button');
      scan.type = 'button';
      scan.className = 'letter-zoom';
      scan.setAttribute('aria-label', 'Увеличение письма');
      const image = letter.querySelector('img').cloneNode();
      scan.style.setProperty('--sheet-ratio', image.width / image.height);
      image.loading = 'eager';
      scan.append(image);
      scan.addEventListener('click', zoom);
      documentView.replaceChildren(scan);
    }
    setZoom(false);
    documentView.scrollTo(0, 0);
    if (restoreFocus) documentView.focus({preventScroll: true});
  }

  letters.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      opener = link;
      reading = false;
      show(index);
      dialog.showModal();
    });
  });
  toggle.addEventListener('click', () => {
    reading = !reading;
    show(current);
  });
  dialog.querySelector('.letter-prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.letter-next').addEventListener('click', () => show(current + 1));
  dialog.querySelector('.letter-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target.matches('.letter-dialog, .letter-reader, .letter-document')) dialog.close();
  });
  dialog.addEventListener('close', () => opener.focus({preventScroll: true}));
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  let touch;
  documentView.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && event.target.closest('.letter-zoom[aria-pressed="false"]')
      ? event.touches[0] : null;
  }, {passive: true});
  documentView.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
  }, {passive: true});
})();
