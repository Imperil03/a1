/* Два появления фиолетового персонажа за посещение. Отсчёт общий для страниц вкладки. */
(() => {
  'use strict';
  const links = [...document.querySelectorAll('link[rel="icon"]')];
  if (!links.length || window.top !== window) return;

  const key = 'a1.favicon.visit';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = () => !document.hidden && document.hasFocus() && !reduced.matches;
  let shows = 0;
  let due = null;
  let timer;
  let restore;

  // Кадры встроены, поэтому длительность моргания не зависит от сети.
  function face(closed) {
    const eyes = closed
      ? '<rect x="3.85" y="7.91" width="3.20" height="1.07" rx="0.54"/><rect x="8.88" y="7.91" width="3.20" height="1.07" rx="0.54"/>'
      : '<rect x="4.02" y="5.39" width="2.86" height="6.11" rx="1.43"/><rect x="9.05" y="5.39" width="2.86" height="6.11" rx="1.43"/>';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 16 16">
      <path fill="#8833c2" d="M1 9.2Q.38 7.3 1.5 5.25L1.57 6Q2.3 3.42 4.96 2.28L4.52 1.12Q6 .98 7.13 1.84Q8.62.47 10.03.55L9.31 1.96C12.2 2.36 14.13 4.85 14.55 7L15 6.18Q15.65 8 14.95 9.92C14.44 13.02 11.58 15.1 8 15.1C4.65 15.1 1.75 13.49 1.16 10.51L.59 11.13Q.28 10.16 1 9.2Z"/>
      <g fill="white">${eyes}</g></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function save() {
    const left = due === null ? 0 : Math.max(0, due - performance.now());
    try {
      sessionStorage.setItem(key, JSON.stringify({shows, left}));
      return true;
    } catch {
      // Без общего лимита эффект повторялся бы на каждой странице.
      return false;
    }
  }

  function pause() {
    clearTimeout(timer);
    restore?.();
    if (due !== null) save();
    due = null;
  }

  function resume() {
    if (due !== null || !active()) return;
    // После возврата из истории счётчик мог измениться на другой странице.
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); }
    catch { return; }
    shows = saved?.shows ?? 0;
    if (shows >= 2) return;
    const wait = saved?.left ?? (20000 + Math.random() * 10000);
    due = performance.now() + wait;
    if (!shows) timer = setTimeout(blink, wait);
  }

  function blink() {
    if (!active()) return pause();
    shows++;
    due = shows === 1 ? performance.now() + 60000 : null;
    if (!save()) return;

    const original = links.map(link => link.getAttribute('href'));
    const open = face(false);
    const frames = [open, face(true), open];
    const durations = [590, 120, 590];
    let index = 0;
    restore = () => {
      clearTimeout(timer);
      links.forEach((link, i) => link.setAttribute('href', original[i]));
      restore = null;
    };
    function advance() {
      if (index === frames.length || !active()) return restore();
      for (const link of links) link.href = frames[index];
      timer = setTimeout(advance, durations[index++]);
    }
    advance();
  }

  // Второй показ привязан к выходу мыши в сторону панели вкладок.
  document.documentElement.addEventListener('pointerleave', event => {
    if (shows !== 1 || due === null || performance.now() < due) return;
    if (event.pointerType !== 'mouse' || event.buttons || event.relatedTarget) return;
    if (event.clientY <= 0 && event.clientX >= 0 && event.clientX < innerWidth) blink();
  });

  const sync = () => active() ? resume() : pause();
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') restore?.();
  });
  reduced.addEventListener('change', sync);
  window.addEventListener('blur', pause);
  window.addEventListener('focus', resume);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  resume();
})();
