// Рендерить макети з assets.js у PNG: brand/kit/<платформа>/<файл>.png
// Запуск: node tools/brand-kit/render-kit.js            — усі
//         node tools/brand-kit/render-kit.js youtube    — лише ті, де шлях містить «youtube»
// Спершу мають існувати лого: node tools/brand-kit/build-logos.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const assets = require('./assets');

const root = path.join(__dirname, '..', '..');
const OUT = path.join(root, 'brand', 'kit');
const stage = path.join(__dirname, '_stage.html');
const filter = process.argv[2] || '';

fs.writeFileSync(stage, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="kit.css"><body></body>');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
  await page.goto('file://' + stage);
  const list = assets.filter((a) => a.file.includes(filter));
  for (const a of list) {
    await page.setViewportSize({ width: a.w, height: a.h });
    await page.evaluate((html) => (document.body.innerHTML = html), a.html);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r)))));
      // <image> усередині SVG: дати браузеру домалювати
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await page.waitForTimeout(60);
    const file = path.join(OUT, a.file + '.png');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.locator('.ab').first().screenshot({ path: file, omitBackground: !!a.alpha });
    console.log(`${path.relative(root, file)}  ${a.w}×${a.h}${a.alpha ? '  (прозорий)' : ''}${a.draft ? '  (з напрямними)' : ''}${a.example ? '  (приклад)' : ''}`);
  }
  await browser.close();
  fs.unlinkSync(stage);
})();
