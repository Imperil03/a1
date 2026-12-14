// Разовая подготовка производных файлов. Сборка сайта не требует Node.js.
// Из корня: npm install --prefix .tmp --no-save sharp@0.34.2
// Затем: node tools/prepare-media.cjs
const fs = require('node:fs');
const path = require('node:path');
const assets = path.resolve(__dirname, '../assets');
const sharp = require(require.resolve('sharp', {paths: [path.resolve(__dirname, '../.tmp')]}));

// Уровни с шагом 2, как при уменьшении текстур в браузере. Цвета смешиваем
// с учётом альфа-канала, чтобы на прозрачных краях не появлялись ореолы.
function half({data, info: {width, height}}) {
  if (width % 2 || height % 2) throw new Error('Нужны чётные размеры изображения');
  const out = Buffer.alloc(width * height);
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = 4 * (y * width + x);
      const j = y * width + 2 * x;
      const square = [i, i + 4, i + 4 * width, i + 4 * width + 4];
      const alpha = square.reduce((sum, p) => sum + data[p + 3], 0) >> 2;
      out[j + 3] = alpha;
      if (!alpha) continue;
      for (let c = 0; c < 3; c++) {
        const sum = square.reduce((v, p) => v + Math.round(data[p + c] * data[p + 3] / 255), 0);
        out[j + c] = Math.min(255, Math.round((sum >> 2) * 255 / alpha));
      }
    }
  }
  return {data: out, info: {width: width / 2, height: height / 2, channels: 4}};
}

const decode = input => sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject: true});
const encode = ({data, info}) => sharp(data, {raw: info});

async function logo(name) {
  const svg = fs.readFileSync(path.join(assets, 'a1-test-' + name + '.svg'), 'utf8');
  const png = svg.match(/data:image\/png;base64,([^"]+)/);
  let image = await decode(Buffer.from(png[1], 'base64'));
  if (name === 'mark') {
    // У знака и полной подписи один исходник. За правой границей viewBox
    // оставляем запас для фильтрации, остальная надпись на телефоне не видна.
    const [, x, w] = svg.match(/viewBox="(\d+) \d+ (\d+) \d+"/);
    const end = Number(x) + Number(w) + 36;
    const {width, height} = image.info;
    for (let y = 0; y < height; y++) image.data.fill(0, 4 * (y * width + end), 4 * (y + 1) * width);
  }
  for (const level of [2, 4]) {
    image = half(image);
    const bytes = await encode(image).png({compressionLevel: 9}).toBuffer();
    const output = svg.replace(png[1], bytes.toString('base64'));
    fs.writeFileSync(path.join(assets, 'a1-' + name + '-div' + level + '.svg'), output);
  }
}

async function filmstrip() {
  const dir = path.join(assets, 'case-previews');
  const {filmstrip: projects} = require('./components/case-gallery.json');
  for (const name of projects) {
    const source = path.join(dir, name + '.webp');
    for (const width of [480, 800]) {
      await sharp(source).resize({width}).webp({quality: 84, effort: 6})
        .toFile(path.join(dir, name + '-' + width + '.webp'));
    }
  }
}

async function main() {
  if (process.argv.includes('--filmstrip-only')) return filmstrip();
  // В карточке на главной персонаж занимает не более 116 CSS-пикселей.
  // Полноразмерные иллюстрации остаются у первого экрана услуг.
  const characters = path.join(assets, 'service-characters');
  for (const name of ['code', 'lens', 'loudspeaker', 'puzzle']) {
    await sharp(path.join(characters, name + '.webp'))
      .resize({width: 264})
      .webp({quality: 90, alphaQuality: 95, effort: 6})
      .toFile(path.join(characters, name + '-264.webp'));
  }
  if (process.argv.includes('--characters-only')) return;

  await filmstrip();
  await logo('lockup');
  await logo('mark');
  const dir = path.join(assets, 'project-led');
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('-inset.webp'))) {
    const source = fs.readFileSync(path.join(dir, name));
    const original = await decode(source);
    if (original.info.width !== 1080 || original.info.height !== 720) {
      throw new Error('Проверьте размер исходной обложки ' + name);
    }
    const image = half(half(original));
    const preview = await encode(image).webp({lossless: true, effort: 6}).toBuffer();
    if (preview.length >= source.length) throw new Error('Нет экономии для ' + name);
    fs.writeFileSync(path.join(dir, name.replace('.webp', '-' + image.info.width + '.webp')), preview);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
