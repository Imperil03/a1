// Офлайн-рендер. Браузер получает только локальные файлы и кадры из памяти.
const { chromium } = require('playwright');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, '.tmp/marketing-film');
const three = path.dirname(require.resolve('three'));
const fps = 30;

async function pageWithAssets(browser, assets) {
  const page = await browser.newPage();
  await page.route('**/*', (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="ru"></html>' });
    const file = assets.get(pathname);
    if (!file) return route.abort();
    if (Buffer.isBuffer(file)) return route.fulfill({ contentType: 'image/webp', body: file });
    return route.fulfill({
      path: file,
      contentType: file.endsWith('.woff2') ? 'font/woff2' : 'application/javascript',
    });
  });
  await page.goto('http://film.local/');
  return page;
}

async function makeChairs() {
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  try {
    const assets = new Map([
      ['/armchair.mjs', path.join(__dirname, 'armchair.mjs')],
      ['/three.module.js', path.join(three, 'three.module.js')],
      ['/three.core.js', path.join(three, 'three.core.js')],
    ]);
    const page = await pageWithAssets(browser, assets);
    await page.evaluate(async () => {
      window.draw = (await import('/armchair.mjs')).draw;
    });
    const frames = new Map();
    for (let index = 0; index < 62; index++) {
      const encoded = await page.evaluate((i) => {
        const green = i === 61;
        return window
          .draw(green ? -0.58 : -0.79 + i * 0.021, green)
          .toDataURL('image/webp', 0.965)
          .split(',')[1];
      }, index);
      frames.set('/chairs/' + index + '.webp', Buffer.from(encoded, 'base64'));
    }
    return frames;
  } finally {
    await browser.close();
  }
}

async function encode(duration, picture) {
  const proc = spawn(
    process.env.FFMPEG || 'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-r',
      String(fps),
      '-i',
      '-',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      path.join(out, 'hero-marketing.mp4'),
    ],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(proc, 'close');
  try {
    for (let frame = 0; frame < duration * fps; frame++) {
      if (!proc.stdin.write(await picture('frame', frame / fps))) await once(proc.stdin, 'drain');
    }
  } finally {
    proc.stdin.end();
  }
  const [status] = await done;
  if (status !== 0) throw new Error('FFmpeg завершился с кодом ' + status);
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const assets = await makeChairs();
  assets.set('/assets/onest-variable.woff2', path.join(root, 'assets/onest-variable.woff2'));
  assets.set('/story.mjs', path.join(__dirname, 'story.mjs'));
  const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-gpu'] });
  try {
    const page = await pageWithAssets(browser, assets);
    const duration = await page.evaluate(async () => {
      const { prepare } = await import('/story.mjs');
      window.story = await prepare();
      return window.story.duration;
    });
    const picture = async (name, ...args) =>
      Buffer.from(await page.evaluate(([name, args]) => window.story[name](...args), [name, args]), 'base64');
    const save = async (file, name, ...args) =>
      fs.writeFileSync(path.join(out, file + '.webp'), await picture(name, ...args));
    await save('hero-marketing', 'frame', 0.3, true);
    for (let i = 1; i <= 4; i++) await save('task-' + i, 'task', i);
    for (let i = 1; i <= 5; i++) await save('salon-' + i, 'example', i);
    if (!process.argv.includes('--stills')) await encode(duration, picture);
    console.log('Готовые материалы в ' + out);
  } finally {
    await browser.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
