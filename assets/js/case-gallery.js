/* Общий для двух видов галереи выбор проекта, фокус и отложенная загрузка видео.
   Скрипт конкретного вида подключается после этого файла с defer. */
const initCaseGallery = (stage, items, labels, delay, render) => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const reel = document.getElementById('a1-reel');
  const videos = items.map(item => item.querySelector('video'));
  let current = Math.max(0, items.findIndex(item => item.classList.contains('open')));
  let visible = false;
  let restart = false;
  let timer;

  function canPlay() {
    return visible && !document.hidden && !reduced.matches && !connection?.saveData &&
      (!reel || reel.paused || reel.ended || !!reel.error);
  }

  function stop() {
    clearTimeout(timer);
    const video = videos[current];
    video.pause();
    video.parentElement.classList.remove('playing');
  }

  function schedulePlayback() {
    if (!canPlay()) return;
    const video = videos[current];
    // При быстром перемещении указателя пропускаем промежуточные ролики.
    timer = setTimeout(() => {
      if (!canPlay() || video !== videos[current]) return;
      if (!video.hasAttribute('src')) {
        // Во время раскрытия панели ширина ещё меняется, высота уже известна.
        const width = Math.max(video.clientWidth, video.clientHeight * 16 / 9);
        const small = width * Math.min(1.8, devicePixelRatio || 1) <= 640;
        video.src = (small && video.dataset.caseSmallSrc) || video.dataset.caseVideoSrc;
      } else if (restart || video.ended) video.currentTime = 0;
      restart = false;
      video.play().catch(() => video.parentElement.classList.remove('playing'));
    }, delay);
  }

  function syncPlayback() {
    stop();
    schedulePlayback();
  }

  function select(index) {
    stop();
    current = (index + items.length) % items.length;
    restart = true;
    items.forEach((item, i) => render(item, labels[i], i === current));
    schedulePlayback();
  }

  for (const video of videos) {
    video.addEventListener('playing', () => {
      if (video === videos[current] && canPlay()) video.parentElement.classList.add('playing');
      else video.pause();
    });
    for (const event of ['ended', 'error']) {
      video.addEventListener(event, () => video.parentElement.classList.remove('playing'));
    }
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (!step || !visible) return;
    if (event.target !== document.body && !stage.closest('.case-gallery').contains(event.target)) return;
    event.preventDefault();
    select(current + step);
    if (items.includes(event.target)) items[current].focus({preventScroll: true});
    if (labels.includes(event.target)) labels[current].focus({preventScroll: true});
  });

  select(current);
  // На границе блоков не декодируем шоурил и видео кейса одновременно.
  for (const event of ['play', 'pause', 'ended', 'error', 'emptied']) {
    reel?.addEventListener(event, syncPlayback);
  }
  reduced.addEventListener('change', syncPlayback);
  connection?.addEventListener?.('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', syncPlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.2;
      syncPlayback();
    }, {threshold: 0.2}).observe(stage);
  }
  return {select, move: step => select(current + step)};
};
