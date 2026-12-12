#!/usr/bin/env node
/*
 * Перевірка сторінок сайту UC RL у кількох розмірах екрана.
 *
 *   node check-site.js <базова-адреса> [сторінка ...] [--out <тека>]
 *   node check-site.js http://localhost:8765/ index.html links.html
 *
 * Для кожної сторінки й розміру: пропускає інтро, ловить помилки консолі,
 * перевіряє горизонтальне переповнення і що навігація-капсула влазить,
 * робить повноекранний скріншот (типово в <tmp>/ucrl-site-check, краще
 * передавати --out у свою тимчасову теку). Код виходу 1, якщо є проблеми.
 * Потрібен Playwright (у хмарному середовищі вже встановлений).
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args.splice(outIdx, 2)[1] : path.join(require('os').tmpdir(), 'ucrl-site-check');
const base = (args.shift() || 'http://localhost:8765/').replace(/\/?$/, '/');
const pages = args.length ? args : ['index.html'];
fs.mkdirSync(outDir, { recursive: true });

const sizes = [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['laptop-short', { viewport: { width: 1280, height: 680 } }],
  ['tablet', { viewport: { width: 820, height: 1180 } }],
  ['phone', devices['iPhone 13']],
  ['phone-360', { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]
];

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const pageName of pages) {
    for (const [sizeName, opts] of sizes) {
      const ctx = await browser.newContext(opts);
      // Інтро показується раз за сесію — для перевірки розкладки пропускаємо
      await ctx.addInitScript(() => { try { sessionStorage.setItem('ucrl-intro', '1'); } catch (e) {} });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('requestfailed', r => {
        const u = r.url();
        if (u.startsWith(base)) errors.push('не завантажилось: ' + u.slice(base.length));
      });

      await page.goto(base + pageName, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      // Прокрутка донизу й назад, щоб спрацювали анімації за прокруткою й ліниві картинки
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
          scrollTo(0, y); await new Promise(r => setTimeout(r, 120));
        }
        scrollTo(0, 0);
      });
      await page.waitForTimeout(800);

      const info = await page.evaluate(() => {
        const pill = document.querySelector('.nav__pill');
        let navClipped = false;
        if (pill) {
          const pr = pill.getBoundingClientRect();
          navClipped = Array.from(pill.querySelectorAll('a')).some(a => {
            const r = a.getBoundingClientRect();
            return r.width > 0 && (r.right > pr.right + 1 || r.left < pr.left - 1);
          }) || pr.right > innerWidth || pr.left < 0;
        }
        const brokenImgs = Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map(i => i.getAttribute('src'));
        return { scrollWidth: document.documentElement.scrollWidth, width: innerWidth, navClipped, brokenImgs };
      });

      const file = path.join(outDir, `${pageName.replace(/\W+/g, '_')}-${sizeName}.png`);
      await page.screenshot({ path: file, fullPage: true });

      const issues = [];
      if (info.scrollWidth > info.width) issues.push(`горизонтальне переповнення ${info.scrollWidth}px > ${info.width}px`);
      if (info.navClipped) issues.push('навігація не влазить (пункти обрізані)');
      if (info.brokenImgs.length) issues.push('биті картинки: ' + info.brokenImgs.join(', '));
      if (errors.length) issues.push('помилки: ' + [...new Set(errors)].join(' | '));

      console.log(`${issues.length ? '✗' : '✓'} ${pageName} @ ${sizeName}${issues.length ? ' — ' + issues.join('; ') : ''}`);
      if (issues.length) problems.push(`${pageName} @ ${sizeName}`);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`\nСкріншоти: ${outDir}`);
  console.log(problems.length ? `Проблеми: ${problems.length}` : 'Усе гаразд.');
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
