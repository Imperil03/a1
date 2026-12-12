(() => {
  'use strict';

  // Без сценариев остаются нативные элементы управления и обе ссылки.
  function initFilm() {
    const scene = document.querySelector('.city-film');
    const film = scene.querySelector('video');
    const control = scene.querySelector('.showreel-control');
    if (!('IntersectionObserver' in window) || !film.canPlayType('video/mp4')) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let manual = null;
    function update() {
      control.toggleAttribute('data-playing', !film.paused);
      const label = film.paused ? 'Воспроизвести панораму городов' : 'Приостановить панораму городов';
      control.setAttribute('aria-label', label);
      control.title = label;
    }
    function sync() {
      const play = manual ?? (!reduced.matches && !navigator.connection?.saveData);
      if (!visible || document.hidden || !play) film.pause();
      else if (film.paused && !film.error) film.play().catch(update);
    }
    control.addEventListener('click', () => {
      manual = film.paused;
      sync();
    });
    film.addEventListener('play', update);
    film.addEventListener('pause', update);
    film.addEventListener('error', () => {
      control.hidden = true;
      observer.disconnect();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(film);
    reduced.addEventListener('change', () => {
      if (reduced.matches && manual === true) manual = null;
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', () => film.pause());
    window.addEventListener('pageshow', sync);
    scene.dataset.enhanced = '';
    film.controls = false;
    control.hidden = false;
    update();
  }
  initFilm();

  // Регион сайта определяет первый офис. Ссылки на карты меняют только карту.
  const maps = [...document.querySelectorAll('.office-map')];
  const mapLinks = document.querySelectorAll('.route-heading a');
  const firstOffice = () => document.querySelector('.contacts-offices [data-office]');
  const linkedMap = () => maps.find(map => '#' + map.id === location.hash);

  function showMap(current) {
    for (const map of maps) map.hidden = map !== current;
    for (const link of mapLinks) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function restoreMap() {
    showMap(linkedMap() || document.getElementById('map-' + firstOffice().dataset.office));
  }

  restoreMap();
  window.addEventListener('pageshow', restoreMap);
  window.addEventListener('popstate', restoreMap);
  window.addEventListener('hashchange', restoreMap);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#map-"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    const map = document.getElementById(link.hash.slice(1));
    if (!maps.includes(map)) return;
    // Раскрываем панель до нативного перехода, чтобы браузер нашёл её якорь.
    showMap(map);
    if (link.closest('.route-heading')) {
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    }
  });
  document.addEventListener('a1:citychange', event => {
    const map = document.getElementById('map-' + event.detail);
    if (!map) return;
    if (linkedMap()) history.replaceState(history.state, '', '#' + map.id);
    showMap(map);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const office = firstOffice();
    office.classList.add('office-first');
    office.addEventListener('animationend', () => office.classList.remove('office-first'), { once: true });
  });

  const control = document.querySelector('#copy-control').content.firstElementChild;
  const feedback = document.querySelector('.copy-feedback');
  let clearFeedback;
  function announce(message) {
    clearTimeout(clearFeedback);
    feedback.textContent = message;
    clearFeedback = setTimeout(() => { feedback.textContent = ''; }, 2800);
  }
  const all = document.querySelector('[data-copy-all]');
  const details = document.querySelector('.company-details');
  all.hidden = false;
  all.addEventListener('click', async () => {
    const text = [...details.querySelectorAll('table')].map(table =>
      [...table.rows].map(row =>
        [...row.cells].map(cell => cell.innerText.trim().replace(/\s+/g, ' ')).join(': ')
      ).join('\n')
    ).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      announce('Реквизиты скопированы');
    } catch {
      window.getSelection().selectAllChildren(details);
      announce('Реквизиты выделены. Скопируйте их вручную.');
    }
  });
  for (const source of document.querySelectorAll('[data-copy]')) {
    const button = control.cloneNode(true);
    const label = source.dataset.copy;
    button.title = 'Скопировать ' + (/[а-яё]/.test(label) ? label.toLowerCase() : label);
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', async () => {
      const value = source.dataset.value || source.textContent.trim();
      const city = source.closest('[data-office]')?.querySelector('h2').textContent;
      try {
        await navigator.clipboard.writeText(city ? city + ', ' + value : value);
        announce('Скопировано');
      } catch {
        // Если браузер запрещает запись, оставляем значение выделенным для ручного копирования.
        const range = document.createRange();
        range.setStart(source.firstChild, 0);
        range.setEnd(source.firstChild, value.length);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        announce('Текст выделен. Скопируйте его вручную.');
      }
    });
    source.after(button);
  }

  const quick = document.querySelector('.contacts-quick');
  const channels = document.querySelector('.channel-actions');
  const closing = document.querySelector('#contact');
  if (!('IntersectionObserver' in window)) return;
  function updateQuickLinks() {
    const visible = channels.getBoundingClientRect().bottom <= 0 &&
                    closing.getBoundingClientRect().top > innerHeight;
    quick.hidden = !visible;
  }
  const observer = new IntersectionObserver(updateQuickLinks);
  observer.observe(channels);
  observer.observe(closing);
  updateQuickLinks();
})();
