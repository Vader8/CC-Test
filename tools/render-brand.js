// Рендерить картинку-прев'ю для соцмереж (img/og.png, 1200×630) і іконку для iOS
// (img/apple-touch-icon.png, 180×180) з емблеми, вбудованої в index.html.
// Потрібен локальний сервер: python3 -m http.server 8765, далі node tools/render-brand.js
const { chromium } = require('playwright');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765/';
const img = f => path.join(__dirname, '..', 'img', f);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.goto(BASE);
  const emblem = await p.evaluate(() => document.getElementById('emblem').outerHTML);
  const css = `
    @import url("https://fonts.googleapis.com/css2?family=Onest:wght@400;500&family=Unbounded:wght@700&display=swap");
    * { margin: 0; box-sizing: border-box; }
    body { background: #000; color: #F5F5F0; font-family: Onest, sans-serif; }
    .emblem { display: block; width: 100%; height: 100%; }`;

  // Прев'ю для посилань
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<base href="${BASE}"><style>${css}
    .og { position: relative; width: 1200px; height: 630px; overflow: hidden; display: flex; align-items: center; gap: 56px; padding: 0 60px 0 64px;
      background: radial-gradient(45% 70% at 26% 50%, rgba(255,210,63,.14), transparent 70%), #000; }
    .og::before { content: ""; position: absolute; inset: 0;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='72.75' viewBox='0 0 42 72.75'%3E%3Cpath d='M21 0l21 12.125v24.25L21 48.5 0 36.375v-24.25zM21 48.5v24.25' fill='none' stroke='%23fff' stroke-opacity='.07' stroke-width='1.5'/%3E%3C/svg%3E") center / 42px 72.75px;
      -webkit-mask: radial-gradient(closest-side at 26% 50%, #000 30%, transparent 100%); }
    .mark { position: relative; flex: none; width: 500px; height: 500px; }
    .txt { position: relative; }
    h1 { font: 700 54px/1.02 Unbounded, sans-serif; letter-spacing: -.035em; margin-bottom: 28px; }
    p { font-size: 28px; line-height: 1.4; color: #A3A3A0; }
    </style><div class="og"><div class="mark">${emblem}</div><div class="txt"><h1>Українська спільнота Rocket League</h1><p>Discord-сервер, ліга SLPK і кастомки</p></div></div>`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  await p.screenshot({ path: img('og.png') });

  // Іконка для домашнього екрана iOS (квадрат, кути заокруглює система)
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(`<base href="${BASE}"><style>${css} .i { width: 180px; height: 180px; padding: 6px; background: #000; }</style><div class="i">${emblem}</div>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: img('apple-touch-icon.png') });

  await b.close();
  console.log('ok');
})();
