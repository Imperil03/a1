// Снимки старого и нового интерфейса отеля для сравнения в кейсе.
const { chromium } = require('playwright');
const sharp = require('sharp');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function renderScreens() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1248, height: 960 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(__dirname, 'hotel.html')).href);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, (image) => image.decode()));
    });
    for (const step of ['main', 'house', 'pay']) {
      for (const stage of ['before', 'after']) {
        const id = stage + '-' + step;
        const node = page.locator('#' + id);
        const ok = await node.evaluate(
          (e) => e.scrollHeight === e.clientHeight && e.scrollWidth === e.clientWidth,
        );
        if (!ok) throw new Error('Разметка не помещается в экран ' + id);
        const image = await node.screenshot({ animations: 'disabled' });
        await sharp(image)
          .webp({ quality: 92, effort: 5, smartSubsample: true })
          .toFile(path.join(__dirname, '..', '..', 'assets', 'case-lake', id + '.webp'));
      }
    }
  } finally {
    await browser.close();
  }
}
renderScreens().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
