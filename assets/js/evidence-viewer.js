/* Просмотр оригиналов. Без сценария остаются ссылки на изображения. */
(() => {
  'use strict';
  const links = document.querySelectorAll('a[data-enlarge]');
  if (!links.length || !window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'sc-enlarged';
  dialog.setAttribute('aria-labelledby', 'sc-preview-name');
  dialog.innerHTML = `
    <header>
      <strong id="sc-preview-name"></strong>
      <button type="button" aria-label="Изменить масштаб" aria-pressed="false">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/><path class="zoom-in" d="M10 7v6"/></svg>
      </button>
      <button type="button" autofocus aria-label="Закрыть">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
    </header>
    <div class="sc-enlarged__viewport" tabindex="0"></div>`;
  document.body.append(dialog);
  const viewport = dialog.querySelector('.sc-enlarged__viewport');
  const [zoom, close] = dialog.querySelectorAll('button');
  let owner;

  function setScale(full) {
    const fraction = viewport.scrollTop / (viewport.scrollHeight || 1);
    viewport.toggleAttribute('data-full', full);
    zoom.setAttribute('aria-pressed', String(full));
    viewport.scrollTop = fraction * viewport.scrollHeight;
  }
  function toggle() {
    setScale(!viewport.hasAttribute('data-full'));
  }
  viewport.addEventListener('click', toggle);
  zoom.addEventListener('click', toggle);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    viewport.replaceChildren();
    owner?.focus({preventScroll:true});
  });
  for (const link of links) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      owner = link;
      const large = new Image();
      large.alt = link.dataset.description;
      viewport.toggleAttribute('data-fit', link.hasAttribute('data-fit'));
      large.addEventListener('load', () => {
        if (large.parentElement === viewport) {
          viewport.scrollTop = large.offsetHeight * Number(link.dataset.offset || 0) / 100;
        }
      }, {once: true});
      large.src = link.href;
      dialog.querySelector('strong').textContent = large.alt.replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0');
      viewport.replaceChildren(large);
      dialog.showModal();
      setScale(false);
      viewport.scrollTo(0, 0);
    });
  }
})();
