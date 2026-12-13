// Збирає варіації лого й візерунки в brand/kit/logo і brand/kit/patterns:
// SVG (текст у контурах) + PNG потрібних розмірів (Playwright, прозорий фон).
// Запуск: node tools/brand-kit/build-logos.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const L = require('./logos');

const root = path.join(__dirname, '..', '..');
const OUT = path.join(root, 'brand', 'kit');
const cache = path.join(__dirname, '.cache');

// М'яч емблеми: webp → png, щоб SVG відкривався в Figma/Illustrator
fs.mkdirSync(cache, { recursive: true });
for (const f of ['ball', 'ball-shade']) {
  const dst = path.join(cache, f + '.png');
  if (!fs.existsSync(dst)) {
    const py = path.join(root, 'motion', '.venv', 'bin', 'python');
    execFileSync(fs.existsSync(py) ? py : 'python3', [
      '-c',
      // 720 px і палітра 256 кольорів: м'яч під 35% прозорості, різниці не видно, а SVG у 10 разів легший
      'import sys;from PIL import Image as I;im=I.open(sys.argv[1]).convert("RGBA").resize((720,720),I.LANCZOS);' +
        'im.quantize(colors=int(sys.argv[3]),method=I.Quantize.FASTOCTREE).save(sys.argv[2],optimize=True)',
      path.join(root, 'img', f + '.webp'),
      dst,
      f === 'ball' ? '256' : '128',
    ]);
  }
}

const C = L.C;
// [файл, svg, [ширини PNG] ]  — ширина 0 означає «рідний розмір»
const items = [
  ['logo/emblem/ucrl-emblem', L.emblem(), [2048, 1024, 512]],
  ['logo/emblem/ucrl-emblem-flat', L.emblem({ variant: 'flat' }), [1024]],
  ['logo/emblem/ucrl-emblem-mono-white', L.emblem({ variant: 'mono', ink: C.chalk }), [1024]],
  ['logo/emblem/ucrl-emblem-mono-black', L.emblem({ variant: 'mono', ink: C.arena }), [1024]],

  ['logo/mark/ucrl-mark', L.mark(), [1024, 512, 192, 64, 32]],
  ['logo/mark/ucrl-mark-mono-white', L.mark({ variant: 'mono', ink: C.chalk }), [512]],
  ['logo/mark/ucrl-mark-mono-black', L.mark({ variant: 'mono', ink: C.arena }), [512]],

  ['logo/wordmark/ucrl-wordmark', L.wordmark({ scheme: 'dark' }), [1600]],
  ['logo/wordmark/ucrl-wordmark-black', L.wordmark({ scheme: 'black' }), [1600]],
  ['logo/wordmark/ucrl-wordmark-white', L.wordmark({ scheme: 'white' }), [1600]],

  ['logo/lockup/ucrl-lockup-horizontal', L.lockupH({ scheme: 'dark' }), [2400]],
  ['logo/lockup/ucrl-lockup-horizontal-on-yellow', L.lockupH({ scheme: 'yellow' }), [2400]],
  ['logo/lockup/ucrl-lockup-horizontal-mono-white', L.lockupH({ scheme: 'white', mono: true }), [2400]],
  ['logo/lockup/ucrl-lockup-horizontal-mono-black', L.lockupH({ scheme: 'black', mono: true }), [2400]],
  ['logo/lockup/ucrl-lockup-vertical', L.lockupV({ scheme: 'dark' }), [1200]],
  ['logo/lockup/ucrl-lockup-vertical-on-light', L.lockupV({ scheme: 'black' }), [1200]],

  ['logo/slpk/slpk-black', L.slpk({ scheme: 'black' }), [1600]],
  ['logo/slpk/slpk-yellow', L.slpk({ scheme: 'boost' }), [1600]],
  ['logo/slpk/slpk-white', L.slpk({ scheme: 'white' }), [1600]],

  ['patterns/hex-on-black', L.pattern('hex', { w: 1200, h: 1200 }), [0]],
  ['patterns/stripes-yellow', L.pattern('stripes', { bg: null, ink: C.boost, opacity: 1 }), [0]],
  ['patterns/stripes-on-black', L.pattern('stripes', { bg: C.arena, ink: C.boost, opacity: 0.14 }), [0]],
  ['patterns/lanes-on-yellow', L.pattern('lanes', { w: 1920, h: 1080, bg: C.boost, ink: C.arena, opacity: 0.05 }), [0]],
];

const size = (s) => {
  const m = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  return [+m[1], +m[2]];
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const report = [];
  for (const [name, svg, widths] of items) {
    const file = path.join(OUT, name + '.svg');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, svg);
    const [vw, vh] = size(svg);
    for (const w0 of widths) {
      const w = w0 || vw;
      const h = Math.round((w * vh) / vw);
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(
        `<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`
      );
      const png = path.join(OUT, name + (widths.length > 1 || w0 === 0 ? (w0 ? `-${w}` : '') : '') + '.png');
      await page.screenshot({ path: png, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
      report.push(`${path.relative(root, png)}  ${w}×${h}`);
    }
    report.push(`${path.relative(root, file)}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
  }
  await browser.close();
  console.log(report.join('\n'));
})();
