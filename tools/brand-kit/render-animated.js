// Анімована піктограма сервера Discord: GIF 512×512, зациклений.
// Кадри рендерить Playwright (HTML + CSS), GIF збирає Pillow із motion/.venv.
// Запуск: node tools/brand-kit/render-animated.js [emblem|mark]
//   emblem (за замовчуванням) — повна емблема з м'ячем і написами → discord-server-icon-animated.gif
//   mark — спрощений знак для дрібних розмірів → discord-server-icon-animated-mark.gif
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', '..');
const frames = path.join(__dirname, '.cache', 'frames');
const variant = process.argv[2] === 'mark' ? 'mark' : 'emblem';
// Радіуси кілець у системі 512: жовте кільце, внутрішній край білого кільця (де кінчається диск з м'ячем/літерами)
const V = {
  emblem: { src: path.join(root, 'brand', 'kit', 'logo', 'emblem', 'ucrl-emblem.svg'), r0: 230.5, r1: 241.5, disc: 154, file: 'discord-server-icon-animated.gif' },
  mark: { src: path.join(root, 'brand', 'kit', 'logo', 'mark', 'ucrl-mark.svg'), r0: 217.5, r1: 246.5, disc: 172, file: 'discord-server-icon-animated-mark.gif' },
}[variant];
const out = path.join(root, 'brand', 'kit', 'discord', V.file);
const FPS = 25, SECONDS = 3, N = FPS * SECONDS;

fs.rmSync(frames, { recursive: true, force: true });
fs.mkdirSync(frames, { recursive: true });

// Жовте кільце: радіуси V.r0…V.r1 з 256. Блік — конічний градієнт із «хвостом», що обертається.
const html = `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;background:#000}
  .ab{position:relative;width:512px;height:512px;overflow:hidden;background:#000}
  img{position:absolute;inset:0;width:512px;height:512px}
  .sweep{position:absolute;inset:0;
    background:conic-gradient(from var(--a), transparent 0deg, transparent 230deg, rgba(255,240,190,.35) 320deg, rgba(255,255,255,.95) 358deg, transparent 360deg);
    -webkit-mask:radial-gradient(circle at 50% 50%, transparent 0 ${V.r0 - 0.5}px, #000 ${V.r0 + 0.5}px ${V.r1 - 0.5}px, transparent ${V.r1 + 0.5}px);
            mask:radial-gradient(circle at 50% 50%, transparent 0 ${V.r0 - 0.5}px, #000 ${V.r0 + 0.5}px ${V.r1 - 0.5}px, transparent ${V.r1 + 0.5}px)}
  .glint{position:absolute;inset:0;border-radius:50%;
    background:linear-gradient(115deg, transparent calc(var(--g) - 9%), rgba(255,255,255,.22) var(--g), transparent calc(var(--g) + 9%));
    -webkit-mask:radial-gradient(circle at 50% 50%, #000 0 ${V.disc}px, transparent ${V.disc + 1}px);
            mask:radial-gradient(circle at 50% 50%, #000 0 ${V.disc}px, transparent ${V.disc + 1}px)}
</style><div class="ab"><img src="file://${V.src}"><div class="glint"></div><div class="sweep"></div></div>`;
const stage = path.join(frames, 'stage.html');
fs.writeFileSync(stage, html);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.goto('file://' + stage);
  await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r))))));
  for (let i = 0; i < N; i++) {
    const t = i / N;
    // блік по кільцю: повний оберт; відблиск по літерах — один прохід у другій половині циклу
    const a = t * 360;
    const gt = Math.min(1, Math.max(0, (t - 0.45) / 0.4));
    const g = -20 + gt * 140; // відсотки поперек знака; поза межами 0–100 відблиску не видно
    await page.evaluate(([a, g]) => {
      const ab = document.querySelector('.ab');
      ab.style.setProperty('--a', a + 'deg');
      ab.style.setProperty('--g', g + '%');
      for (const el of ab.children) el.style.setProperty('--a', a + 'deg'), el.style.setProperty('--g', g + '%');
    }, [a, g]);
    await page.screenshot({ path: path.join(frames, `f${String(i).padStart(3, '0')}.png`), clip: { x: 0, y: 0, width: 512, height: 512 } });
  }
  await browser.close();
  fs.unlinkSync(stage);

  const py = path.join(root, 'motion', '.venv', 'bin', 'python');
  const script = `
import glob, sys
from PIL import Image
files = sorted(glob.glob(${JSON.stringify(frames)} + '/f*.png'))
ims = [Image.open(f).convert('RGB') for f in files]
# спільна палітра з вибірки кадрів, без дизерингу: чисті краї й стабільні кольори між кадрами
sheet = Image.new('RGB', (512 * 4, 512 * 2))
for k, i in enumerate(range(0, len(ims), max(1, len(ims) // 8))[:8]):
    sheet.paste(ims[i], ((k % 4) * 512, (k // 4) * 512))
pal = sheet.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
q = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in ims]
q[0].save(${JSON.stringify(out)}, save_all=True, append_images=q[1:], duration=${1000 / FPS}, loop=0, optimize=False, disposal=1)
`;
  execFileSync(py, ['-I', '-c', script], { stdio: 'inherit' });
  console.log(`${path.relative(root, out)}  512×512 (${variant}), ${N} кадрів, ${FPS} к/с, ${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} МБ`);
})();
