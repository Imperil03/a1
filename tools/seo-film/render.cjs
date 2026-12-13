// node tools/seo-film/render.cjs, нужны Playwright с Chromium и ffmpeg с libx264.
// Для блока «Как работает SEO» укажите --process. Без --encode сохраняются только контрольные кадры.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const root = path.resolve(__dirname, '../..');
const assets = path.join(root, 'assets/service-seo');
const processFilm = process.argv.includes('--process');
const film = processFilm
  ? {
      name: 'search-process',
      script: 'process.js',
      width: 1080,
      height: 900,
      poster: 5.55,
      frames: [
        0, 1.3, 2.6, 3.25, 4.2, 5.55, 6.55, 7.7, 8.55, 9.85, 10.6, 11.8, 13.64, 14.55, 15.26, 16.08, 16.75,
        17.65, 18.8, 19.85, 20.7, 21.85, 23.45,
      ],
    }
  : {
      name: 'hero-search',
      script: 'scene.js',
      width: 960,
      height: 1200,
      poster: 11.14,
      frames: [
        0.35, 1.9, 3.85, 5.7, 6.9, 7.94, 8.7, 9.55, 10.4, 11.14, 12.47, 14.5, 16.45, 18.3, 20.2, 21.75, 23.15,
        24.7,
      ],
    };
const frames = path.join(root, processFilm ? '.tmp/seo-process' : '.tmp/seo-frames');
const data = (file) => fs.readFileSync(path.join(root, file)).toString('base64');

async function render() {
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<style>@font-face{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,' +
        data('assets/onest-variable.woff2') +
        ')}</style>' +
        `<canvas width="${film.width}" height="${film.height}"></canvas>` +
        '<img src="data:image/webp;base64,' +
        data('assets/service-seo/kitchen.webp') +
        '">'
    );
    await page.addScriptTag({ path: path.join(__dirname, 'drawing.js') });
    await page.addScriptTag({ path: path.join(__dirname, film.script) });
    const seconds = await page.evaluate(async () => {
      await document.fonts.load('600 44px Onest');
      await img.decode();
      return duration;
    });
    async function frame(time, format = 'image/jpeg') {
      const url = await page.evaluate(([t, type]) => draw(t, type), [time, format]);
      return Buffer.from(url.split(',')[1], 'base64');
    }
    fs.mkdirSync(frames, { recursive: true });
    for (const t of film.frames) {
      fs.writeFileSync(path.join(frames, t + '.jpg'), await frame(t));
    }
    if (!process.argv.includes('--encode')) return;
    const fps = 30;
    const tmp = path.join(frames, film.name + '.mp4');
    const encoder = spawn(
      process.env.FFMPEG || 'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(fps),
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-vf',
        `scale=${film.width}:${film.height}:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709`,
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-preset',
        'medium',
        '-crf',
        '18',
        '-movflags',
        '+faststart',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
        '-metadata',
        'comment=A1. Пример SEO-продвижения мастерской кухонь.',
        tmp,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }
    );
    const done = once(encoder, 'exit');
    for (let i = 0; i < seconds * fps; i++) {
      if (!encoder.stdin.write(await frame(i / fps))) await once(encoder.stdin, 'drain');
    }
    encoder.stdin.end();
    const [code] = await done;
    if (code) throw Error('Ошибка кодирования');
    fs.copyFileSync(tmp, path.join(assets, film.name + '.mp4'));
    fs.writeFileSync(path.join(assets, film.name + '.webp'), await frame(film.poster, 'image/webp'));
    console.log(seconds + ' с, ' + fs.statSync(tmp).size + ' байт');
  } finally {
    await browser.close();
  }
}
render().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
