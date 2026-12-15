/* Значок находится внутри самой кнопки пасхалки. Он не добавляет остановок Tab. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;

  const times = [1500, 7000, 30000];
  const duration = 2000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const groups = new Map();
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
    if (!camera) return;
    document.querySelector('.instant-open')?.addEventListener('click', () => finish(camera), {once: true});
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

  document.addEventListener('visibilitychange', () => groups.forEach(sync));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const group of groups.values()) {
      if (group.visible) finish(group);
    }
  });
  window.addEventListener('pagehide', () => groups.forEach(hide));
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    for (const group of groups.values()) {
      group.count = Math.max(group.count, previous(group.key));
      sync(group);
    }
  });
  reduced.addEventListener('change', () => groups.forEach(sync));
})();
