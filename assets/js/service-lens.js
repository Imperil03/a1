/* Лупа показывает участок текущего кадра. Повторное нажатие меняет сторону. */
(() => {
  'use strict';
  const head = document.querySelector('[data-service-lens]');
  if (!head) return;
  const video = head.closest('.hero-reel-slot').querySelector('video');
  const lens = head.querySelector('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let context, poster;
  let switchSide = false, animation = null, frame = 0;

  function magnify() {
    const glass = lens.getBoundingClientRect();
    const box = video.getBoundingClientRect();
    if (video.readyState < 2 && !poster) {
      poster = new Image();
      poster.src = video.poster;
    }
    const source = video.readyState >= 2 ? video : poster;
    const width = source.videoWidth || source.naturalWidth;
    const height = source.videoHeight || source.naturalHeight;
    const x = (glass.left + glass.width / 2 - box.left) / box.width;
    const y = (glass.top + glass.height / 2 - box.top) / box.height;
    const inside = width > 0 && x > 0 && x < 1 && y > .065 && y < .95;
    head.classList.toggle('is-magnifying', inside);
    if (inside) {
      const size = Math.min(width, height, glass.width * width / box.width / 1.95);
      const sx = Math.max(0, Math.min(width - size, x * width - size / 2));
      const sy = Math.max(0, Math.min(height - size, y * height - size / 2));
      context.drawImage(source, sx, sy, size, size, 0, 0, lens.width, lens.height);
    }
    frame = requestAnimationFrame(magnify);
  }

  function stop() {
    animation?.cancel();
    animation = null;
    cancelAnimationFrame(frame);
    head.classList.remove('is-inspecting', 'is-magnifying');
  }

  function move(poses, duration) {
    animation?.cancel();
    const sign = head.classList.contains('is-left') ? -1 : 1;
    const frames = poses.map(([x, y, angle, scale, offset]) => ({
      transform: `translate(${x * sign}%, ${y}%) rotate(${angle * sign}deg) scale(${scale})`,
      offset, easing: 'cubic-bezier(.25,.75,.33,1)'
    }));
    animation = head.animate(frames, {duration, fill: 'forwards'});
    return animation.finished;
  }

  async function inspect() {
    await move([[0,21,5,1,0], [0,-4,-6,1.02,1]], 250);
    head.classList.add('is-inspecting');
    frame = requestAnimationFrame(magnify);
    const y = 60 + 43 * video.clientHeight / head.offsetHeight;
    await move([
      [0,-4,-6,1.02,0], [-31,130,10,1.16,.2],
      [-97,y,-3,1.32,.47], [-100,y,-2,1.32,.6],
      [-35,y-50,8,1.27,.8], [0,-4,-6,1,1]
    ], 2700);
    cancelAnimationFrame(frame);
    head.classList.remove('is-inspecting', 'is-magnifying');
    await move([[0,-4,-6,1,0], [0,25,6,1,.68], [0,21,5,1,1]], 380);
  }

  async function hideAndSeek() {
    await move([[0,21,5,1,0], [0,10,-6,1,.26], [0,135,-12,1,1]], 440);
    head.classList.toggle('is-left');
    await move([[0,135,2,1,0], [0,125,-5,1,.22], [0,8,7,1,.75], [0,21,5,1,1]], 830);
  }

  head.disabled = false;
  head.addEventListener('click', async () => {
    if (animation) return;
    // Ресурсы лупы нужны только при первом запуске анимации.
    if (!reduced.matches && head.animate) context ??= lens.getContext('2d');
    if (reduced.matches || !context) {
      head.classList.toggle('is-left');
      return;
    }
    try {
      if (switchSide) await hideAndSeek();
      else await inspect();
      switchSide = !switchSide;
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      stop();
    }
  });
  head.addEventListener('keydown', event => { if (event.key === 'Escape') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  reduced.addEventListener('change', stop);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (!entries[entries.length - 1].isIntersecting) stop();
    }).observe(head.closest('.service-opening'));
  }
})();
