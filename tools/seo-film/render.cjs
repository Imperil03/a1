// node tools/seo-film/render.cjs, нужны Playwright с Chromium и ffmpeg с libx264.
// Без --encode сохраняются только контрольные кадры главного ролика.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const root = path.resolve(__dirname, '../..');
const assets = path.join(root, 'assets/service-seo');
if (process.argv.slice(2).some(flag => flag !== '--encode')) {
  throw Error('Для сборки видео используйте node tools/seo-film/render.cjs --encode');
}
const film = {
  width: 960,
  height: 1200,
  poster: 9.14,
  frames: [
    0, 1.9, 3.85, 5.7, 6.9, 7.62, 8.4, 9.14, 10.47, 12.5, 14.45, 16.3, 18.2, 19.75, 21.15, 22.7, 23.98,
  ],
};
const frames = path.join(root, '.tmp/seo-frames');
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
    await page.addScriptTag({ path: path.join(__dirname, 'scene.js') });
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
    const tmp = path.join(frames, 'hero-search.mp4');
    // Кадры из canvas передаём без промежуточного JPEG. Одно преобразование RGB → YUV в BT.709.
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
        'png',
        '-i',
        '-',
        '-vf',
        `scale=${film.width}:${film.height}:in_range=pc:out_range=tv:out_color_matrix=bt709,` +
          'format=yuv420p,setparams=range=limited:colorspace=bt709:color_primaries=bt709:color_trc=bt709',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-preset',
        'veryslow',
        '-refs',
        '4',
        '-level:v',
        '4.0',
        '-crf',
        '18.5',
        '-tune',
        'ssim',
        // Сохраняем цвет у мелких подписей и границ интерфейса.
        '-chromaoffset',
        '-6',
        '-movflags',
        '+faststart',
        '-metadata',
        'comment=A1. Пример SEO-продвижения мастерской кухонь.',
        tmp,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }
    );
    const done = once(encoder, 'exit');
    for (let i = 0; i < seconds * fps; i++) {
      if (!encoder.stdin.write(await frame(i / fps, 'image/png'))) await once(encoder.stdin, 'drain');
    }
    encoder.stdin.end();
    const [code] = await done;
    if (code) throw Error('Ошибка кодирования');
    fs.copyFileSync(tmp, path.join(assets, 'hero-search.mp4'));
    fs.writeFileSync(path.join(assets, 'hero-search.webp'), await frame(film.poster, 'image/webp'));
    console.log(seconds + ' с, ' + fs.statSync(tmp).size + ' байт');
  } finally {
    await browser.close();
  }
}
render().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
