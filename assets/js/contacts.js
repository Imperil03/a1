(() => {
  'use strict';

  const maps = document.querySelector('.office-maps');
  const panels = [...maps.querySelectorAll('.office-map')];
  const offices = document.querySelector('.contacts-offices');
  const links = [...offices.querySelectorAll('.office-select')];
  const linkedMap = () => panels.find(panel => '#' + panel.id === location.hash);
  const regionalMap = () => document.getElementById('map-' + offices.firstElementChild.dataset.office);

  function showMap(current) {
    releaseMap();
    for (const panel of panels) panel.hidden = panel !== current;
    for (const link of links) {
      const selected = link.hash === '#' + current.id;
      link.closest('.office').classList.toggle('is-current', selected);
      link.querySelector('span').textContent = selected ? 'На карте' : 'Показать на карте';
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  // Город из шапки задаёт порядок. Локальный просмотр другого офиса его не меняет.
  function restoreMap() {
    showMap(linkedMap() || regionalMap());
  }
  restoreMap();
  maps.dataset.enhanced = '';
  // На сенсорном экране первый свайп прокручивает страницу. Касание включает карту.
  const touch = matchMedia('(pointer: coarse)');
  function releaseMap() {
    maps.querySelector('.is-interactive')?.classList.remove('is-interactive');
  }
  maps.addEventListener('click', event => {
    if (!touch.matches || !panels.includes(event.target)) return;
    event.target.classList.add('is-interactive');
    document.addEventListener('pointerdown', releaseMap, { once: true, passive: true });
    window.addEventListener('scroll', releaseMap, { once: true, passive: true });
  });
  touch.addEventListener('change', releaseMap);

  window.addEventListener('pageshow', restoreMap);
  window.addEventListener('popstate', restoreMap);
  window.addEventListener('hashchange', restoreMap);
  document.addEventListener('a1:citychange', () => {
    const panel = regionalMap();
    if (linkedMap()) history.replaceState(history.state, '', '#' + panel.id);
    showMap(panel);
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#map-"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const panel = document.getElementById(link.hash.slice(1));
    if (!panels.includes(panel)) return;
    // Ссылки подвала сохраняют нативный переход к уже видимой карте.
    showMap(panel);
    if (!link.classList.contains('office-select')) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    if (matchMedia('(max-width: 759px)').matches) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' });
    }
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
    const text = [...details.tBodies].map(group =>
      [...group.rows].map(row =>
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
    const city = source.dataset.cityName;
    button.title = 'Скопировать ' + (city ? 'адрес офиса, ' + city :
      /[а-яё]/.test(label) ? label.toLowerCase() : label);
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', async () => {
      const value = source.dataset.value || source.textContent.trim();
      try {
        await navigator.clipboard.writeText(city ? city + ', ' + value : value);
        announce('Скопировано');
      } catch {
        // Если браузер запрещает запись, выделяем значение для ручного копирования.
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
  const footer = document.querySelector('#footer');
  if (!('IntersectionObserver' in window)) return;
  function updateQuickLinks() {
    const visible = channels.getBoundingClientRect().bottom <= 0 &&
                    footer.getBoundingClientRect().top > innerHeight;
    quick.hidden = !visible;
  }
  const observer = new IntersectionObserver(updateQuickLinks);
  observer.observe(channels);
  observer.observe(footer);
  updateQuickLinks();
})();
