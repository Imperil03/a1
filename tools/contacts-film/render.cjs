// Локальный рендер, в браузер посетителя попадают только MP4 и постер.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const assets = path.resolve(__dirname, '../../assets/contacts');
const three = process.env.THREE_DIR || path.resolve(__dirname, '../footer-critter/node_modules/three/build');
const files = new Map([
  ['/three.module.js', path.join(three, 'three.module.js')],
  ['/three.core.js', path.join(three, 'three.core.js')],
  ['/scene.js', path.join(__dirname, 'scene.js')],
  ['/river.frag', path.join(__dirname, 'river.frag')],
  ['/picture.webp', path.join(assets, 'two-cities.webp')],
]);
const fps = 30, seconds = 16, width = 1440, height = 960;
const frames = process.argv.slice(2).map(Number);

async function render() {
  let encoder;
  const server = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/frame' && encoder) {
      const parts = [];
      req.on('data', part => parts.push(part));
      req.on('end', () => encoder.stdin.write(Buffer.concat(parts), () => res.end('ok')));
    } else if (req.url === '/') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<link rel="icon" href="data:,"><canvas></canvas>');
    } else if (files.has(req.url)) {
      res.setHeader('Content-Type', req.url.endsWith('.js') ? 'application/javascript' :
        req.url.endsWith('.webp') ? 'image/webp' : 'text/plain');
      fs.createReadStream(files.get(req.url)).pipe(res);
    } else {
      res.writeHead(404).end();
    }
  });
  for (const file of files.values()) fs.accessSync(file);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROME_EXE, args: ['--enable-gpu'] });
    const page = await browser.newPage();
    page.on('console', m => console.log(m.text()));
    page.on('pageerror', e => console.error(e));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(async size => {
      const { makeScene } = await import('/scene.js');
      window.paint = await makeScene(size);
    }, {width, height, seconds});
    if (frames.length) {
      fs.mkdirSync('.tmp', {recursive:true});
      for (const number of frames) {
        const data = await page.evaluate(t => window.paint(t, true), number);
        fs.writeFileSync('.tmp/film-' + number + '.png', Buffer.from(data.split(',')[1], 'base64'));
      }
      return;
    }
    const movie = (suffix,w,h,rate) => [
      '-map','0:v','-vf',`vflip,scale=${w}:${h}:out_color_matrix=bt709,format=yuv420p`,
      '-an','-c:v','libx264','-preset','medium','-crf','21','-maxrate',rate+'k','-bufsize',2*rate+'k',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',
      path.join(assets,'two-cities'+suffix+'.mp4'),
    ];
    encoder = spawn(process.env.FFMPEG || 'ffmpeg', [
      '-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
      '-video_size',width + 'x' + height,'-framerate',String(fps),'-i','pipe:0',
      ...movie('',1296,864,2300), ...movie('-mobile',720,480,910),
    ], {stdio:['pipe','ignore','inherit'], windowsHide:true});
    const exit = once(encoder,'close');
    await page.evaluate(async ({seconds, fps}) => {
      for (let frame = 0; frame < seconds * fps; frame++) {
        await window.paint(frame / fps);
        if (frame % (fps * 4) === 0) console.log(frame + ' / ' + (seconds * fps));
      }
    }, {seconds, fps});
    encoder.stdin.end();
    if ((await exit)[0] !== 0) throw new Error('Ошибка FFmpeg');
  } finally {
    encoder?.stdin.end();
    await browser?.close();
    server.close();
  }
}
render().catch(e => { console.error(e); process.exitCode = 1; });
