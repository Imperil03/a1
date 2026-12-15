/* Значок находится внутри самой кнопки пасхалки. Он не добавляет остановок Tab. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;

  const times = [1500, 7000, 30000];
  const duration = 2000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const groups = new Map();
  const discoveries = new WeakSet();
  const icon = document.createElement('i');
  icon.className = 'tap-hint';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = `<svg viewBox="0 0 32 32" focusable="false">
    <g class="tap-rays"><path d="M14 2v3M5.8 5.3l2.4 2.2M22 5.3l-2.3 2.2M3.5 12.4h3.2"/></g>
    <path class="tap-palm" d="M12 20V10.8c0-2.9 4-2.9 4 0v6.4-2.8c0-2.7 4-2.7 4 0v2.8-1.5c0-2.6 4-2.6 4 0v2.4-.9c0-2.6 3.9-2.4 3.9.2v4.9c0 4.6-3 7.1-7.2 7.1h-2.2c-2.5 0-4.3-.9-6-2.8l-5-6a2 2 0 0 1 3-2.7L12 20Z"/>
  </svg>`;

  function previous(key) {
    try { return Number(sessionStorage.getItem(key)) || 0; }
    catch { return 0; }
  }

  function remember(group, count) {
    group.count = count;
    try { sessionStorage.setItem(group.key, String(count)); }
    catch { /* Если хранилище закрыто, лимит действует до ухода со страницы. */ }
  }

  function hide(group) {
    clearTimeout(group.timer);
    for (const hint of group.hints) hint.remove();
  }

  function finish(group) {
    hide(group);
    remember(group, times.length);
    group.changes?.disconnect();
    observer.unobserve(group.target);
    groups.delete(group.target);
  }

  function show(group) {
    if (!group.visible || document.hidden || !groups.has(group.target)) return;
    group.buttons.forEach((button, index) => button.append(group.hints[index]));
    const last = reduced.matches || group.count + 1 === times.length;
    remember(group, last ? times.length : group.count + 1);
    group.timer = setTimeout(() => {
      if (last) return finish(group);
      hide(group);
      const gap = times[group.count] - times[group.count - 1] - duration;
      group.timer = setTimeout(() => show(group), gap);
    }, reduced.matches ? 3500 : duration);
  }

  function sync(group) {
    hide(group);
    if (group.count >= times.length || (reduced.matches && group.count)) return finish(group);
    // Отложенный показ требует нового непрерывного отрезка видимости.
    if (!document.hidden && group.visible) {
      group.timer = setTimeout(() => show(group), times[group.count]);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const group = groups.get(entry.target);
      if (!group) continue;
      group.visible = entry.isIntersecting && entry.intersectionRatio >= .55;
      sync(group);
    }
  }, {threshold: .55, rootMargin: '-56px 0px 0px'});

  function watch(id, selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    // У Яндекса и Google одна механика и общий счётчик.
    const buttons = target.matches('button') ? [target] : [...target.querySelectorAll('button')];
    if (!buttons.length || buttons.some(button => button.disabled)) return;
    // Пасхалку можно найти и после того, как все три подсказки уже показаны.
    for (const button of buttons) discoveries.add(button);
    const key = 'a1.tap.' + id;
    const count = previous(key);
    if (count >= times.length) return;
    const group = {key, target, buttons, count, visible: false, hints: buttons.map(() => icon.cloneNode(true))};
    groups.set(target, group);
    for (const button of buttons) {
      button.addEventListener('click', () => finish(group), {capture: true, once: true});
    }
    observer.observe(target);
    return group;
  }

  watch('search', '[data-service-search]');
  watch('funnel', '.ad-funnel-button');
  watch('chase', '.ad-watcher');
  watch('lens', '[data-service-lens]');
  watch('engines', '.sc-flow__sources');
  watch('inspect', '[data-service-inspect]');
  watch('seal', '[data-warranty-bug]');
  watch('sky', '.studio-switch');

  // Ждём загрузки фотографа. Первый снимок можно получить и нажатием на отпечаток.
  function watchCamera() {
    const camera = watch('camera', '.has-camera .instant-camera');
    const print = document.querySelector('.instant-open');
    if (!print) return;
    discoveries.add(print);
    if (camera) print.addEventListener('click', () => finish(camera), {once: true});
  }
  const portrait = document.querySelector('.instant-camera img');
  if (portrait?.naturalWidth) watchCamera();
  else portrait?.addEventListener('load', watchCamera, {once: true});

  // После смены фильтра сначала оставляем видимым новое число кейсов.
  const hunt = watch('hunt', '.hunt-trigger:not([hidden])');
  if (hunt) {
    hunt.changes = new MutationObserver(() => sync(hunt));
    hunt.changes.observe(document.querySelector('[data-case-count]'), {childList: true});
  }

  // При первом открытии пасхалки фиолетовый персонаж на мгновение заменяет весь знак A1.
  // Оба кадра встроены, чтобы моргание не зависело от скорости сети.
  function face(closed) {
    const eyes = closed
      ? '<rect x="3.85" y="7.91" width="3.20" height="1.07" rx="0.54"/><rect x="8.88" y="7.91" width="3.20" height="1.07" rx="0.54"/>'
      : '<rect x="4.02" y="5.39" width="2.86" height="6.11" rx="1.43"/><rect x="9.05" y="5.39" width="2.86" height="6.11" rx="1.43"/>';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 16 16">
      <path fill="#8833c2" d="M1 9.2Q.38 7.3 1.5 5.25L1.57 6Q2.3 3.42 4.96 2.28L4.52 1.12Q6 .98 7.13 1.84Q8.62.47 10.03.55L9.31 1.96C12.2 2.36 14.13 4.85 14.55 7L15 6.18Q15.65 8 14.95 9.92C14.44 13.02 11.58 15.1 8 15.1C4.65 15.1 1.75 13.49 1.16 10.51L.59 11.13Q.28 10.16 1 9.2Z"/>
      <g fill="white">${eyes}</g></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const blinkKey = 'a1.favicon.blinked';
  let stopBlink;
  function blink() {
    if (stopBlink || reduced.matches || document.hidden || !document.hasFocus()) return;
    // Один показ на все страницы вкладки, включая возврат из истории.
    try { if (sessionStorage.getItem(blinkKey)) return; }
    catch { return; }
    const links = [...document.querySelectorAll('link[rel="icon"]')];
    if (!links.length) return;
    const urls = links.map(link => link.getAttribute('href'));
    const open = face(false);
    const frames = [open, face(true), open];
    const durations = [395, 100, 415];
    let index = 0;
    let timer;
    stopBlink = () => {
      clearTimeout(timer);
      if (index) links.forEach((link, i) => link.setAttribute('href', urls[i]));
      stopBlink = null;
    };
    function advance() {
      if (index === frames.length || document.hidden || !document.hasFocus()) return stopBlink();
      if (!index) {
        // Если хранилище закрыто, не повторяем эффект при каждом переходе.
        try { sessionStorage.setItem(blinkKey, '1'); }
        catch { return stopBlink(); }
      }
      for (const link of links) link.href = frames[index];
      timer = setTimeout(advance, durations[index++]);
    }
    timer = setTimeout(advance, 450);
  }
  document.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const button = event.target.closest('button');
    if (!discoveries.has(button)) return;
    // После первого снимка отпечаток открывает обычную галерею.
    if (button.matches('.instant-open[aria-haspopup]')) return;
    blink();
  }, true);
  document.addEventListener('a1:stamp', blink);
  window.addEventListener('blur', () => stopBlink?.());
  document.addEventListener('visibilitychange', () => {
    stopBlink?.();
    groups.forEach(sync);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    stopBlink?.();
    for (const group of groups.values()) {
      if (group.visible) finish(group);
    }
  });
  window.addEventListener('pagehide', () => {
    stopBlink?.();
    groups.forEach(hide);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    for (const group of groups.values()) {
      group.count = Math.max(group.count, previous(group.key));
      sync(group);
    }
  });
  reduced.addEventListener('change', () => {
    stopBlink?.();
    groups.forEach(sync);
  });
})();
