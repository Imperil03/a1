(() => {
  const section = document.querySelector('.demand-section');
  if (!section || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  if (!reduced.matches) {
    const reveal = new IntersectionObserver(entries => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const row = entry.target;
        reveal.unobserve(row);
        row.style.setProperty('--demand-delay', delay + 'ms');
        row.dataset.demandReveal = 'shown';
        delay += 75;
      }
    }, { threshold: .05 });
    section.querySelectorAll('.demand-decision').forEach(row => {
      // Keep text already in the reading area visible on deep links and reloads.
      if (row.getBoundingClientRect().top < innerHeight) return;
      row.dataset.demandReveal = 'pending';
      reveal.observe(row);
    });
  }

  const player = section.querySelector('.demand-film');
  const film = player.querySelector('video');
  const title = 'ролик «От поискового запроса до заявки»';
  const summaryStart = Number(film.dataset.summaryStart);
  const startAt = 0.4;
  let onScreen = false;
  let readyToStart = false;
  let viewerPaused = false;
  let pagePaused = false;

  function updateLabel() {
    const action = film.ended ? 'Повторить' : film.paused ? 'Воспроизвести' : 'Приостановить';
    player.setAttribute('aria-label', action + ' ' + title);
  }

  function syncCaption() {
    player.toggleAttribute('data-summary-visible', film.currentTime >= summaryStart);
  }

  function pauseForPage() {
    if (!film.paused) {
      pagePaused = true;
      film.pause();
    }
  }

  function sync() {
    if (document.hidden || !onScreen) {
      pauseForPage();
    } else if (readyToStart && film.paused && !film.ended && !viewerPaused &&
               !reduced.matches && !navigator.connection?.saveData) {
      film.play().catch(updateLabel);
    }
  }

  // The picture links to the MP4 before enhancement. Inline it becomes the entire playback target.
  player.setAttribute('role', 'button');
  updateLabel();
  syncCaption();
  for (const event of ['timeupdate', 'seeked', 'play', 'ended']) {
    film.addEventListener(event, syncCaption);
  }
  player.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || film.error) return;
    event.preventDefault();
    if (film.paused) film.play().catch(updateLabel);
    else film.pause();
  });
  player.addEventListener('keydown', event => {
    if (event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) player.click();
  });
  film.addEventListener('pause', () => {
    if (!pagePaused && !film.ended) viewerPaused = true;
    pagePaused = false;
    updateLabel();
  });
  film.addEventListener('play', () => { viewerPaused = false; updateLabel(); });
  film.addEventListener('ended', updateLabel);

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
