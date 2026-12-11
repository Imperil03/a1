/* Inline controls sit below the film's titles. Fullscreen and the no-script player use native controls. */
(() => {
  const film = document.querySelector('.demand-film video');
  if (!film || !('IntersectionObserver' in window)) return;

  const figure = film.closest('figure');
  const toggle = figure.querySelector('.demand-toggle');
  const expand = figure.querySelector('.demand-fullscreen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const startAt = 0.4;
  let onScreen = false;
  let readyToStart = false;
  let viewerPaused = false;
  let pagePaused = false;

  function updateToggle() {
    const label = film.ended ? 'Посмотреть ролик ещё раз' : film.paused ? 'Воспроизвести ролик' : 'Приостановить ролик';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.toggleAttribute('data-playing', !film.paused);
  }

  function pauseForPage() {
    if (!film.paused) {
      pagePaused = true;
      film.pause();
    }
  }

  function sync() {
    if (document.hidden || (!onScreen && !document.fullscreenElement && !film.webkitDisplayingFullscreen)) {
      pauseForPage();
    } else if (readyToStart && film.paused && !film.ended && !viewerPaused &&
               !reduced.matches && !navigator.connection?.saveData) {
      film.play().catch(updateToggle);
    }
  }

  film.addEventListener('pause', () => {
    if (!pagePaused && !film.ended) viewerPaused = true;
    pagePaused = false;
    updateToggle();
  });
  film.addEventListener('play', () => { viewerPaused = false; updateToggle(); });
  film.addEventListener('ended', updateToggle);
  toggle.addEventListener('click', () => {
    if (film.paused) film.play().catch(updateToggle);
    else film.pause();
  });
  expand.addEventListener('click', async () => {
    film.controls = true;
    try {
      if (document.fullscreenEnabled) await film.requestFullscreen();
      else film.webkitEnterFullscreen();
    } catch {
      film.controls = false;
    }
  });
  document.addEventListener('fullscreenchange', () => { film.controls = document.fullscreenElement === film; });
  film.addEventListener('webkitendfullscreen', () => { film.controls = false; });
  film.controls = false;
  toggle.hidden = false;
  expand.hidden = !(document.fullscreenEnabled || film.webkitEnterFullscreen);

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    readyToStart = entry.intersectionRatio >= startAt;
    sync();
  }, { threshold: [0, startAt] }).observe(film);

  reduced.addEventListener('change', () => {
    if (reduced.matches) pauseForPage();
    else sync();
  });
  document.addEventListener('visibilitychange', sync);
})();
