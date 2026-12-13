/* Пиксельная версия строится из той же фотографии. Оригинал всегда остаётся под ней. */
(() => {
  'use strict';
  const art = document.querySelector('.author-art');
  const photo = art?.querySelector('.author-photo img');
  const toggle = art?.querySelector('.portrait-mode');
  if (!photo || !toggle) return;

  const key = 'a1:blog:pixel-portrait';
  const palette = [
    [41, 21, 55], [77, 30, 73], [124, 52, 87], [182, 81, 85],
    [244, 108, 40], [255, 163, 96], [255, 204, 158], [255, 242, 212]
  ];
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  function makePortrait() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const scale = 120 / Math.min(photo.naturalWidth, photo.naturalHeight);
    const w = canvas.width = Math.round(photo.naturalWidth * scale);
    const h = canvas.height = Math.round(photo.naturalHeight * scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, 0, 0, w, h);
    const frame = ctx.getImageData(0, 0, w, h);
    const pixels = frame.data;
    const tones = new Float32Array(w * h);
    for (let i = 0; i < tones.length; i++) {
      tones[i] = (.299 * pixels[4 * i] + .587 * pixels[4 * i + 1] + .114 * pixels[4 * i + 2]) / 255;
    }
    // Подчёркиваем контуры лица до сведения полутонов к восьми цветам обложек.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let light = tones[i];
        if (x && y && x < w - 1 && y < h - 1) {
          const mean = (tones[i - 1] + tones[i + 1] + tones[i - w] + tones[i + w]) / 4;
          light += (light - mean) * .86;
        }
        const threshold = (bayer[(y % 4) * 4 + (x % 4)] - 7.5) / 20;
        const shade = Math.round(Math.min(1, Math.max(0, light)) * (palette.length - 1) + threshold);
        pixels.set(palette[shade], i * 4);
      }
    }
    ctx.putImageData(frame, 0, 0);
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  }

  function setMode(enabled) {
    art.classList.toggle('is-pixelated', enabled);
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = enabled ? 'Вернуть фотографию' : 'Показать пиксельный портрет';
  }

  function restoreMode() {
    try { setMode(sessionStorage.getItem(key) === '1'); }
    catch { setMode(false); }
  }

  function init() {
    if (!photo.naturalWidth || !photo.naturalHeight) return;
    let canvas;
    try { canvas = makePortrait(); }
    catch { return; }
    if (!canvas) return;
    photo.after(canvas);
    restoreMode();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const enabled = !art.classList.contains('is-pixelated');
      setMode(enabled);
      try { sessionStorage.setItem(key, enabled ? '1' : '0'); }
      catch { /* Режим доступен и без хранилища. */ }
    });
    window.addEventListener('pageshow', event => { if (event.persisted) restoreMode(); });
  }

  if (photo.complete) init();
  else photo.addEventListener('load', init, {once: true});
})();
