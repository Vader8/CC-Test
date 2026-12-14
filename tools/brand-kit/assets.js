// Макети вставок для платформ. Кожен макет — HTML фіксованого розміру;
// render-kit.js рендерить їх у PNG (brand/kit/<платформа>/…).
// Тексти можна правити прямо тут і перезапускати: node tools/brand-kit/render-kit.js [фільтр]
//
// Розміри — актуальні рекомендації платформ (грудень 2026):
//   YouTube банер 2560×1440 (безпечна зона 1546×423), аватар 800, водяний знак 150, превʼю 1280×720,
//   кінцева заставка 1920×1080; Twitch офлайн 1920×1080, банер профілю 1200×480, панелі 320×100 (рендеримо 640×200);
//   Discord банер сервера 960×540, сплеш запрошення 1920×1080, іконка 512;
//   Telegram аватар 640; Instagram 1080×1080 / 1080×1350 / сторіз 1080×1920; X шапка 1500×500.

const LOGO = '../../brand/kit/logo/';
const BALL = '../../img/ball.webp';
const DISCORD = 'discord.gg/T44QFGxjn';
const YT = '@SLPK_UA';
const TG = '@SlowLeaguePANAKARMANA';

const ICON = {
  discord: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.11 13.11 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
};

// ---------- помічники ----------
const UNITLESS = /^(lineHeight|fontWeight|opacity|zIndex|flex|--.*)$/;
const box = (o) =>
  Object.entries(o)
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}:${typeof v === 'number' && !UNITLESS.test(k) ? v + 'px' : v}`)
    .join(';');
const div = (cls, style, html = '') => `<div class="${cls}" style="${typeof style === 'string' ? style : box(style)}">${html}</div>`;
const img = (src, x, y, w, h = w, extra = '') =>
  `<img class="img" src="${src}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}" alt="">`;
const emblem = (x, y, s, v = 'ucrl-emblem', extra = '') => img(`${LOGO}emblem/${v}.svg`, x, y, s, s, extra);
const mark = (x, y, s, v = 'ucrl-mark', extra = '') => img(`${LOGO}mark/${v}.svg`, x, y, s, s, extra);
const logo = (file, x, y, w, extra = '') => `<img class="img" src="${LOGO}${file}" style="left:${x}px;top:${y}px;width:${w}px;${extra}" alt="">`;
const cap = (text, cls = '', size = 24, icon = '') =>
  `<span class="cap ${cls}" style="font-size:${size}px">${icon ? ICON[icon] : ''}${text}</span>`;
const hex = (s = 1.6, o = 0.07, mask = 'radial-gradient(75% 80% at 50% 45%, #000 30%, transparent 85%)', cls = '') =>
  div('hex ' + cls, `--s:${s};--o:${o};-webkit-mask:${mask};mask:${mask}`);
const glow = (x, y, r, a = 0.16) => div('glow', `--x:${x};--y:${y};--r:${r};--a:${a}`);

// Центральне коло арени: тонкі кільця навколо емблеми (як її власні кільця й коло кікоффу)
// і середня лінія поля, що згасає від центру.
// cx, cy, r — центр і радіус емблеми; rings — радіуси кілець у r (перше суцільне, друге — шкала-риски);
// line — 'h' / 'v' / '' ; spot — жовта центральна точка (для фонів без емблеми).
let arenaN = 0;
function arena(W, H, { cx, cy, r, rings = [1.3, 1.7], line = 'h', reach = 3.6, spot = false, o = 1, ink = '#F5F5F0' }) {
  const id = 'ar' + arenaN++;
  const f = (n) => +n.toFixed(1);
  const sw = Math.max(1.5, r / 120);
  let out = '';
  if (line) {
    const D = r * reach;
    const [x1, y1, x2, y2] = line === 'h' ? [cx - D, cy, cx + D, cy] : [cx, cy - D, cx, cy + D];
    out += `<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">
      <stop offset="0" stop-color="${ink}" stop-opacity="0"/><stop offset=".38" stop-color="${ink}" stop-opacity="${0.13 * o}"/>
      <stop offset=".62" stop-color="${ink}" stop-opacity="${0.13 * o}"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient>`;
    out += line === 'h'
      ? `<rect x="${f(x1)}" y="${f(cy - sw / 2)}" width="${f(2 * D)}" height="${f(sw)}" fill="url(#${id}l)"/>`
      : `<rect x="${f(cx - sw / 2)}" y="${f(y1)}" width="${f(sw)}" height="${f(2 * D)}" fill="url(#${id}l)"/>`;
  }
  const [k1, k2] = rings;
  if (k1) {
    const r1 = r * k1;
    out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r1)}" fill="none" stroke="${ink}" stroke-opacity="${0.18 * o}" stroke-width="${f(sw)}"/>`;
  }
  if (k2) {
    const r2 = r * k2, n = 144, step = (2 * Math.PI * r2) / n;
    out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r2)}" fill="none" stroke="${ink}" stroke-opacity="${0.12 * o}" stroke-width="${f(sw * 6)}" stroke-dasharray="${f(sw)} ${f(step - sw)}"/>`;
  }
  if (spot) out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sw * 5)}" fill="#FFD23F" fill-opacity="${o}"/>`;
  return `<svg style="left:0;top:0;width:${W}px;height:${H}px" viewBox="0 0 ${W} ${H}">${out}</svg>`;
}

// Рейка з мʼячем, як у SLPK-сцені сайту
const rail = (x, y, w, at, ink = 'rgba(0,0,0,.3)', s = 44) =>
  div('', { left: x, top: y, width: w, height: 3, background: ink }) + img(BALL, x + w * at - s / 2, y + 1.5 - s / 2, s, s, 'border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.85)');

// Рядок контактів
const contacts = (x, y, size = 22, which = ['discord', 'youtube', 'telegram'], cls = '') =>
  div('row', { left: x, top: y, gap: size * 0.5 }, which.map((k) => cap({ discord: DISCORD, youtube: YT, telegram: TG }[k], cls, size, k)).join(''));

// ---------- макети ----------
const A = [];
const add = (file, w, h, html, opt = {}) => A.push({ file, w, h, html, ...opt });

// ====== YouTube ======
// Банер каналу 2560×1440. ТБ показує все; компʼютер — смугу 2560×423 по центру (y 508–931);
// «видно на всіх пристроях» — 1546×423 по центру (x 507–2053, y 508–931). Усе важливе — лише там.
const ytGuides = () =>
  div('guide guide--soft', { left: 0, top: 0, width: 2560, height: 1440 }, 'TV: увесь банер 2560×1440') +
  div('guide guide--soft', { left: 0, top: 508, width: 2560, height: 424 }, 'Компʼютер: 2560×423') +
  div('guide guide--soft', { left: 352, top: 508, width: 1856, height: 424, borderStyle: 'dotted', display: 'flex', alignItems: 'flex-end' }, 'Планшет: 1855×423') +
  div('guide', { left: 507, top: 508, width: 1546, height: 424, display: 'flex', justifyContent: 'flex-end' }, 'Видно на всіх пристроях: 1546×423');

const YT_BANNERS = {
  // 1. Арена: слоган і контакти зліва, емблема в центральному колі справа
  arena: () => `<div class="ab" style="width:2560px;height:1440px">
    ${hex(1.8, 0.06, 'radial-gradient(60% 70% at 55% 50%, #000 20%, transparent 90%)')}
    ${glow('72%', '50%', '38% 48%', 0.16)}
    ${div('d ol', { left: 0, right: 0, top: 210, fontSize: 820, textAlign: 'center', '--sw': '3px', '--oa': 0.07, whiteSpace: 'nowrap' }, 'UC RL')}
    ${arena(2560, 1440, { cx: 1800, cy: 720, r: 210, line: 'v' })}
    ${emblem(1590, 510, 420)}
    ${div('', { left: 560, top: 548 }, cap('Українська спільнота Rocket League', '', 26))}
    ${div('d', { left: 556, top: 628, fontSize: 124 }, 'Кікофф<br><span class="y">за тобою.</span>')}
    ${contacts(560, 864, 20)}`,
  // 2. Локап: горизонтальний логотип по центру, центральне коло й лінія поля через емблему
  lockup: () => `<div class="ab" style="width:2560px;height:1440px">
    ${hex(1.8, 0.06, 'radial-gradient(55% 60% at 50% 50%, #000 15%, transparent 85%)')}
    ${glow('37%', '50%', '26% 36%', 0.14)}
    ${div('stripes', 'right:-80px;top:-80px;width:900px;height:420px;--k:1.6;opacity:.16;-webkit-mask:linear-gradient(200deg,#000 10%,transparent 70%)')}
    ${div('stripes', 'left:-80px;bottom:-80px;width:900px;height:420px;--k:1.6;opacity:.16;-webkit-mask:linear-gradient(20deg,#000 10%,transparent 70%)')}
    ${arena(2560, 1440, { cx: 957, cy: 720, r: 170, line: 'v', rings: [1.3, 1.72], reach: 4.2 })}
    ${logo('lockup/ucrl-lockup-horizontal.svg', 787, 550, 987)}`,
  // 3. Герб: «UC ◉ RL» — емблема між літерами, підпис українською
  crest: () => `<div class="ab" style="width:2560px;height:1440px">
    ${hex(1.8, 0.07, 'radial-gradient(60% 55% at 50% 50%, #000 20%, transparent 85%)')}
    ${glow('50%', '50%', '22% 34%', 0.16)}
    ${arena(2560, 1440, { cx: 1280, cy: 700, r: 150, line: '', rings: [1.3, 1.66] })}
    ${div('row d', 'left:0;right:0;top:540px;height:320px;justify-content:center;gap:56px;font-size:262px;line-height:1;letter-spacing:-.04em;white-space:nowrap',
      `<span>UC</span><img src="${LOGO}emblem/ucrl-emblem.svg" style="width:300px;height:300px;flex:none" alt=""><span class="y" style="margin-left:-14px">RL</span>`)}
    ${div('u5 m', { left: 0, right: 0, top: 884, fontSize: 24, textAlign: 'center' }, 'Українська спільнота Rocket League')}
    ${div('vignette', '')}`,
  // 4. Буст: жовтий фон, чорний текст, емблема з тінню
  boost: () => `<div class="ab ab--boost" style="width:2560px;height:1440px">
    ${div('lanes', 'inset:0')}
    ${div('stripes', 'right:-80px;top:-80px;width:1100px;height:470px;--c:#000;--k:1.6;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 70%)')}
    ${div('stripes', 'left:-80px;bottom:-80px;width:1100px;height:470px;--c:#000;--k:1.6;opacity:.9;-webkit-mask:linear-gradient(270deg,transparent,#000 70%)')}
    ${arena(2560, 1440, { cx: 1800, cy: 720, r: 200, line: 'v', ink: '#000', rings: [1.3, 1.7] })}
    ${emblem(1600, 520, 400, 'ucrl-emblem', 'filter:drop-shadow(0 24px 40px rgba(0,0,0,.35))')}
    ${div('', { left: 560, top: 556 }, cap('Українська спільнота Rocket League', 'cap--ink', 26))}
    ${div('d k', { left: 552, top: 636, fontSize: 210, letterSpacing: '-.045em' }, 'UC RL')}
    ${div('h k', { left: 560, top: 830, fontSize: 52 }, 'Кікофф за тобою.')}`,
};
const YT_ORDER = [['arena', 'Арена'], ['lockup', 'Локап'], ['crest', 'Герб'], ['boost', 'Буст']];
YT_ORDER.forEach(([k], i) => add(`youtube/banners/youtube-banner-${i + 1}-${k}`, 2560, 1440, YT_BANNERS[k]() + '</div>'));
add('youtube/youtube-banner-guides', 2560, 1440, YT_BANNERS.arena() + ytGuides() + '</div>', { draft: true });
// Порівняння: кожен варіант на ТБ, компʼютері й телефоні (рендериться після самих банерів)
{
  const W = 1960, row = 620, H = 100 + YT_ORDER.length * row;
  const src = (i, k) => `../../brand/kit/youtube/banners/youtube-banner-${i + 1}-${k}.png`;
  const view = (u, x, y, w, h, bx, by, bw, bh) =>
    div('', `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:10px;background:url(${u}) ${-bx}px ${-by}px / ${bw}px ${bh}px no-repeat;box-shadow:0 0 0 1px rgba(255,255,255,.14)`);
  const lab = (t, x, y) => div('m', { left: x, top: y, fontSize: 20, fontWeight: 500 }, t);
  let h = `<div class="ab" style="width:${W}px;height:${H}px;background:#141414">
    ${div('h', { left: 60, top: 44, fontSize: 34 }, 'Банер YouTube: варіанти')}`;
  YT_ORDER.forEach(([k, name], i) => {
    const y = 120 + i * row, u = src(i, k);
    h += div('d', { left: 60, top: y, fontSize: 30 }, `${i + 1} · <span class="y">${name}</span>`);
    h += lab('Телевізор', 60, y + 56) + view(u, 60, y + 88, 512, 288, 0, 0, 512, 288);
    h += lab('Компʼютер', 620, y + 56) + view(u, 620, y + 88, 1280, 212, 0, 254, 1280, 720);
    h += lab('Телефон — видно на всіх пристроях', 620, y + 330) + view(u, 620, y + 362, 773, 212, 253.5, 254, 1280, 720);
  });
  add('youtube/banners/banners-preview', W, H, h + '</div>');
}

add('youtube/youtube-avatar', 800, 800, `<div class="ab" style="width:800px;height:800px">${mark(0, 0, 800)}</div>`);
add('youtube/youtube-watermark', 150, 150, `<div class="ab ab--clear" style="width:150px;height:150px">${mark(0, 0, 150, 'ucrl-mark-mono-white')}</div>`, { alpha: true });

// Превʼю: приклади з умовним текстом + чисті фони
function thumbMatch() {
  return `<div class="ab" style="width:1280px;height:720px">
    ${hex(1.2, 0.08, 'linear-gradient(90deg,#000 20%,transparent 60%)')}
    ${glow('22%', '60%', '40% 60%', 0.12)}
    ${div('ab--boost', 'inset:0;clip-path:polygon(58% 0,100% 0,100% 100%,42% 100%)', div('lanes', 'position:absolute;inset:0'))}
    ${div('stripes', 'left:0;right:0;top:0;height:16px;--k:.6;opacity:.9')}
    ${div('row', { left: 56, top: 60, gap: 14 }, `<span class="d y" style="font-size:44px;letter-spacing:-.05em">SLPK</span>${cap('Плей-офф', '', 20)}`)}
    ${div('d', { left: 56, top: 200, fontSize: 62 }, 'КОМАНДА<br><span class="y">А</span>')}
    ${div('d k', { right: 56, top: 410, fontSize: 62, textAlign: 'right' }, 'КОМАНДА<br>Б')}
    ${div('', 'left:560px;top:280px;width:160px;height:160px;border-radius:50%;background:#000;box-shadow:0 0 0 9px #FFD23F,0 0 0 20px #000,0 20px 60px rgba(0,0,0,.5)')}
    ${div('d y', { left: 560, top: 326, width: 160, textAlign: 'center', fontSize: 70, letterSpacing: '-.06em' }, 'VS')}
    ${div('', { right: 56, bottom: 52 }, cap('Best of 3', 'cap--ink', 22))}
    ${mark(56, 600, 72)}
  </div>`;
}
function thumbHighlights() {
  const W = 1280, H = 720;
  return `<div class="ab" style="width:${W}px;height:${H}px">
    ${hex(1.2, 0.08)}
    ${glow('78%', '40%', '40% 55%', 0.22)}
    ${arena(W, H, { cx: 1080, cy: 370, r: 150, line: 'v', rings: [1.3] })}${img(BALL, 930, 220, 300, 300, 'border-radius:50%;filter:drop-shadow(0 24px 40px rgba(0,0,0,.6))')}
    ${div('d y', { left: 56, top: 58, fontSize: 170 }, 'ТОП-10')}
    ${div('d', { left: 56, top: 212, fontSize: 170 }, 'ГОЛІВ')}
    ${div('', { left: 60, top: 380 }, cap('Сезон SLPK', 'cap--boost', 24))}
    ${div('row', { left: 56, bottom: 44, gap: 16 }, `<img src="${LOGO}mark/ucrl-mark.svg" style="width:64px;height:64px"><span class="d" style="font-size:30px">UC <span class="y">RL</span></span>`)}
  </div>`;
}
function thumbStream() {
  return `<div class="ab ab--boost" style="width:1280px;height:720px">
    ${div('lanes', 'inset:0')}
    ${div('stripes', 'right:-40px;bottom:-40px;width:560px;height:220px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 60%)')}
    ${emblem(870, 170, 500, 'ucrl-emblem', 'transform:rotate(-10deg);filter:drop-shadow(0 30px 40px rgba(0,0,0,.35))')}
    ${div('', { left: 60, top: 64 }, cap('Наживо', 'cap--ink cap--live', 26))}
    ${div('d k', { left: 54, top: 168, fontSize: 100 }, 'ВЕЧІРНІ<br>КАСТОМКИ')}
    ${div('h k', { left: 60, top: 380, fontSize: 36, width: 720 }, 'Заходь у лобі разом з&nbsp;нами')}
    ${div('row', { left: 60, bottom: 52, gap: 12 }, cap(DISCORD, 'cap--ink', 22, 'discord'))}
  </div>`;
}
add('youtube/thumbnail-example-match', 1280, 720, thumbMatch(), { example: true });
add('youtube/thumbnail-example-highlights', 1280, 720, thumbHighlights(), { example: true });
add('youtube/thumbnail-example-stream', 1280, 720, thumbStream(), { example: true });
add('youtube/thumbnail-bg-dark', 1280, 720, `<div class="ab" style="width:1280px;height:720px">
  ${hex(1.2, 0.08)}${glow('70%', '45%', '45% 60%', 0.2)}
  ${arena(1280, 720, { cx: 900, cy: 360, r: 170, line: 'v', spot: true })}
  ${mark(56, 600, 72)}</div>`);
add('youtube/thumbnail-bg-yellow', 1280, 720, `<div class="ab ab--boost" style="width:1280px;height:720px">
  ${div('lanes', 'inset:0')}
  ${div('stripes', 'right:-40px;bottom:-40px;width:560px;height:220px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 60%)')}
  ${mark(56, 600, 72)}</div>`);

function endScreen(guides) {
  const v = (x, y, n) =>
    guides
      ? div('guide', { left: x, top: y, width: 640, height: 360 }, `Відео ${n} · 640×360`)
      : div('', { left: x, top: y, width: 640, height: 360, borderRadius: 22, background: '#0B0B0B', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.12)' });
  return `<div class="ab" style="width:1920px;height:1080px">
    ${hex(1.6, 0.07, 'radial-gradient(70% 80% at 30% 45%, #000 30%, transparent 90%)')}
    ${glow('18%', '62%', '30% 40%', 0.2)}
    ${arena(1920, 1080, { cx: 300, cy: 660, r: 163, line: '', rings: [1.22, 1.55] })}
    ${div('', { left: 120, top: 118 }, cap('Дякуємо за перегляд', '', 26))}
    ${div('d', { left: 116, top: 196, fontSize: 118 }, 'Дивись<br><span class="y">далі</span>')}
    ${guides
      ? div('guide', 'left:155px;top:515px;width:290px;height:290px;border-radius:50%;display:grid;place-items:center;text-align:center', 'Підписка<br>⌀ 290')
      : div('', 'left:145px;top:505px;width:310px;height:310px;border-radius:50%;box-shadow:0 0 0 8px #FFD23F;background:#0B0B0B')}
    ${div('h', { left: 120, top: 852, fontSize: 34, width: 360, textAlign: 'center' }, 'Підпишись')}
    ${v(1160, 150, 1)}${v(1160, 570, 2)}
    ${contacts(120, 970, 22, ['discord', 'telegram'])}
  </div>`;
}
add('youtube/end-screen', 1920, 1080, endScreen(false));
add('youtube/end-screen-guides', 1920, 1080, endScreen(true), { draft: true });

// ====== Twitch ======
add('twitch/twitch-offline', 1920, 1080, `<div class="ab" style="width:1920px;height:1080px">
  ${hex(1.6, 0.07)}${glow('68%', '48%', '36% 50%', 0.22)}
  ${arena(1920, 1080, { cx: 1410, cy: 530, r: 250, line: 'v' })}
  ${emblem(1160, 280, 500)}
  ${div('', { left: 140, top: 310 }, cap('Зараз не в ефірі', '', 26))}
  ${div('d', { left: 134, top: 392, fontSize: 150 }, 'Офлайн')}
  ${div('m', { left: 140, top: 560, fontSize: 36, lineHeight: 1.4, width: 760 }, 'Анонси стрімів і розклад — у нашому Discord-сервері.')}
  ${contacts(140, 700, 24, ['discord', 'youtube'])}
</div>`);

add('twitch/twitch-profile-banner', 1200, 480, `<div class="ab" style="width:1200px;height:480px">
  ${hex(1, 0.08)}${glow('78%', '50%', '35% 60%', 0.22)}
  ${arena(1200, 480, { cx: 930, cy: 240, r: 140, line: 'v' })}
  ${emblem(790, 100, 280)}
  ${logo('wordmark/ucrl-wordmark.svg', 70, 150, 420)}
  ${div('u5 m', { left: 72, top: 262, fontSize: 18, lineHeight: 1.6 }, 'Ukrainian Community<br>of Rocket League')}
</div>`);

// ====== Twitch: плашки для панелей ======
// 640×200 — це 320×100 у 2×: Twitch вписує панель у колонку 320 px, тож на ретіні вона лишається чіткою.
// Рамка повторює кільця емблеми: жовте зовні, біле всередині. Схема boost (жовта) — для головної дії.
const PI = { // гліфи 24×24, суцільні, у вазі Simple Icons
  about: '<circle cx="12" cy="7" r="4.6"/><path d="M2.8 22c0-5 4.1-8.4 9.2-8.4s9.2 3.4 9.2 8.4z"/>',
  slpk: '<path d="M6 2.5h12V9A6 6 0 0 1 6 9z"/><path fill="none" stroke="currentColor" stroke-width="2.4" d="M6.2 4.8H3.3v1.6a3.6 3.6 0 0 0 3.6 3.6M17.8 4.8h2.9v1.6a3.6 3.6 0 0 1-3.6 3.6"/><path d="M10.4 14.6h3.2v3.6h-3.2zM6.8 18.6h10.4V22H6.8z"/>',
  rules: '<path fill-rule="evenodd" d="M12 1.5 3.4 4.8v6.3c0 5.2 3.6 9.9 8.6 11.4 5-1.5 8.6-6.2 8.6-11.4V4.8zm-1.4 14.2-3.9-3.9 1.8-1.8 2.1 2.1 5-5 1.8 1.8z"/>',
  schedule: '<path fill-rule="evenodd" d="M6.8 1.5h2.6V4h5.2V1.5h2.6V4h1.9a2.4 2.4 0 0 1 2.4 2.4v13.2a2.4 2.4 0 0 1-2.4 2.4H4.9a2.4 2.4 0 0 1-2.4-2.4V6.4A2.4 2.4 0 0 1 4.9 4h1.9zM5.1 9.6v9.8h13.8V9.6z"/><path d="M13.6 13h3.4v3.4h-3.4z"/>',
  links: '<path fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
  donate: '<path d="M12 21.4 10.6 20.1C5.4 15.4 2 12.3 2 8.4 2 5.3 4.4 2.9 7.5 2.9c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.9-3.4 7-8.6 11.7z"/>',
};
const glyph = (k) => (ICON[k] ? ICON[k] : `<svg viewBox="0 0 24 24" fill="currentColor">${PI[k]}</svg>`);

// Плашка 640×200 у точці (x, y). label/icon порожні — заготовка під власний напис.
// dark: темна, зовні ледь помітний край, усередині жовта лінія; boost: жовта з чорною лінією.
function plate(label, icon, scheme = 'dark', x = 0, y = 0) {
  const boost = scheme === 'boost';
  const ink = boost ? '#000' : '#F5F5F0';
  const accent = boost ? '#000' : '#FFD23F';
  const bg = boost
    ? 'radial-gradient(70% 150% at 0% 0%, #FFE173, transparent 65%), #FFD23F'
    : 'radial-gradient(45% 130% at 100% 50%, rgba(255,210,63,.1), transparent 75%), linear-gradient(135deg, #1A1A1A, #0A0A0A 70%)';
  const stripes = `position:absolute;right:0;top:0;width:230px;height:200px;--k:1;${boost ? '--c:#000;opacity:.09' : 'opacity:.1'};-webkit-mask:linear-gradient(90deg,transparent,#000 85%)`;
  return `<div style="left:${x}px;top:${y}px;width:640px;height:200px;border-radius:40px;overflow:hidden;background:${bg};${boost ? '' : 'box-shadow:inset 0 0 0 2px rgba(255,255,255,.16)'}">
    <div class="stripes" style="${stripes}"></div>
    <div style="position:absolute;inset:15px;border-radius:27px;box-shadow:inset 0 0 0 3px ${boost ? 'rgba(0,0,0,.88)' : '#FFD23F'}"></div>
    ${label || icon ? `<div class="d" style="position:absolute;left:54px;top:0;bottom:0;display:flex;align-items:center;gap:22px;font-size:52px;line-height:1;letter-spacing:-.02em;word-spacing:.14em;color:${ink};white-space:nowrap">${label}${icon ? `<span style="display:flex;width:48px;height:48px;color:${accent}">${glyph(icon)}</span>` : ''}</div>` : ''}
  </div>`;
}
const PANELS = [
  ['about', 'ПРО НАС'],
  ['discord', 'DISCORD'],
  ['youtube', 'YOUTUBE'],
  ['telegram', 'TELEGRAM'],
  ['slpk', 'SLPK'],
  ['rules', 'ПРАВИЛА'],
  ['schedule', 'РОЗКЛАД'],
  ['links', 'ПОСИЛАННЯ'],
  ['donate', 'ДОНАТ'],
];
const panelAb = (inner) => `<div class="ab ab--clear" style="width:640px;height:200px">${inner}</div>`;
for (const [k, t] of PANELS) {
  add(`twitch/panels/panel-${k}`, 640, 200, panelAb(plate(t, k, 'dark')), { alpha: true });
  add(`twitch/panels/panel-${k}-boost`, 640, 200, panelAb(plate(t, k, 'boost')), { alpha: true });
}
add('twitch/panels/panel-blank', 640, 200, panelAb(plate('', '', 'dark')), { alpha: true });
add('twitch/panels/panel-blank-boost', 640, 200, panelAb(plate('', '', 'boost')), { alpha: true });
// Огляд: як набір виглядає трьома колонками під описом каналу (Discord — жовта, як головна дія)
{
  const W = 2160, H = 840;
  let h = `<div class="ab" style="width:${W}px;height:${H}px;background:#0E0E10">`;
  PANELS.forEach(([k, t], i) => {
    h += plate(t, k, k === 'discord' ? 'boost' : 'dark', 80 + (i % 3) * 680, 80 + Math.floor(i / 3) * 240);
  });
  add('twitch/panels-preview', W, H, h + '</div>');
}

// Сцени стріму
add('stream/scene-starting', 1920, 1080, `<div class="ab" style="width:1920px;height:1080px">
  ${hex(1.6, 0.07)}${glow('50%', '36%', '34% 42%', 0.24)}
  ${arena(1920, 1080, { cx: 960, cy: 390, r: 220, line: 'h', rings: [1.28] })}
  ${emblem(740, 170, 440)}
  ${div('', 'left:0;right:0;top:668px;display:flex;justify-content:center', cap('Стрім UC RL', '', 26))}
  ${div('d', { left: 0, right: 0, top: 740, fontSize: 132, textAlign: 'center' }, 'Скоро <span class="y">почнемо</span>')}
  ${div('', { left: 0, right: 0, top: 892, fontSize: 34, textAlign: 'center', color: '#A3A3A0' }, `Поки чекаєш — заходь у Discord: <b style="color:#F5F5F0">${DISCORD}</b>`)}
  ${rail(120, 1010, 1680, 0.18, 'rgba(255,255,255,.16)', 40)}
</div>`);
add('stream/scene-break', 1920, 1080, `<div class="ab ab--boost" style="width:1920px;height:1080px">
  ${div('lanes', 'inset:0')}
  ${div('stripes', 'right:-60px;top:-60px;width:760px;height:300px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 70%)')}
  ${div('', { left: 120, top: 250 }, cap('Стрім UC RL', 'cap--ink', 26))}
  ${div('d k', { left: 110, top: 330, fontSize: 300, letterSpacing: '-.05em' }, 'Перерва')}
  ${div('h k', { left: 120, top: 640, fontSize: 52 }, 'Повернемося за кілька хвилин')}
  ${mark(1660, 790, 140)}
  ${rail(120, 1010, 1680, 0.62)}
</div>`);
add('stream/scene-ending', 1920, 1080, `<div class="ab" style="width:1920px;height:1080px">
  ${hex(1.6, 0.07)}${glow('30%', '50%', '34% 50%', 0.2)}
  ${emblem(140, 300, 480)}
  ${div('', { left: 740, top: 330 }, cap('Кінець стріму', '', 26))}
  ${div('d', { left: 734, top: 410, fontSize: 124 }, 'Дякуємо<br>за <span class="y">перегляд</span>')}
  ${div('', { left: 740, top: 660, fontSize: 34, color: '#A3A3A0', width: 900, lineHeight: 1.4 }, 'Наступний стрім анонсуємо в Discord. До зустрічі на полі!')}
  ${contacts(740, 790, 24, ['discord', 'youtube'])}
  ${rail(120, 1010, 1680, 0.96, 'rgba(255,255,255,.16)', 40)}
</div>`);

// Оверлей гри (прозорий): плашка бренду, рамка камери, Discord
add('stream/overlay-gameplay', 1920, 1080, `<div class="ab ab--clear" style="width:1920px;height:1080px">
  ${div('row', 'left:36px;top:32px;gap:16px;padding:10px 26px 10px 10px;border-radius:999px;background:rgba(10,10,10,.86);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)',
    `<img src="${LOGO}mark/ucrl-mark.svg" style="width:64px;height:64px"><span class="d" style="font-size:28px">UC <span class="y">RL</span></span>${cap('Наживо', 'cap--live', 16)}`)}
  ${div('', 'right:36px;top:40px', cap(DISCORD, 'cap--boost', 20, 'discord'))}
  ${div('', 'left:36px;top:750px;width:480px;height:270px;border-radius:24px;box-shadow:0 0 0 5px #FFD23F,0 0 0 9px rgba(0,0,0,.85)')}
</div>`, { alpha: true });

add('stream/lower-third', 1920, 1080, `<div class="ab ab--clear" style="width:1920px;height:1080px">
  ${mark(96, 790, 170, 'ucrl-mark', 'z-index:2;filter:drop-shadow(0 10px 20px rgba(0,0,0,.5))')}
  ${div('d k', 'left:226px;top:808px;padding:22px 48px 20px 90px;background:#FFD23F;font-size:62px;border-radius:0 26px 0 0;white-space:nowrap', 'НІК ГРАВЦЯ')}
  ${div('', 'left:226px;top:898px;padding:16px 48px 18px 90px;background:#000;color:#F5F5F0;font:500 30px Onest;border-radius:0 0 26px 0;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)', 'Команда · роль')}
</div>`, { alpha: true, example: true });

// ====== Discord ======
add('discord/discord-server-icon', 512, 512, `<div class="ab" style="width:512px;height:512px">${mark(0, 0, 512)}</div>`);
add('discord/discord-server-banner', 960, 540, `<div class="ab" style="width:960px;height:540px">
  ${hex(1, 0.08)}${glow('28%', '50%', '40% 60%', 0.2)}
  ${arena(960, 540, { cx: 250, cy: 270, r: 170, line: 'v', rings: [1.26] })}
  ${emblem(80, 100, 340)}
  ${logo('wordmark/ucrl-wordmark.svg', 480, 186, 400)}
  ${div('u5 m', { left: 482, top: 296, fontSize: 17, lineHeight: 1.6 }, 'Ukrainian Community<br>of Rocket League')}
</div>`);
add('discord/discord-invite-splash', 1920, 1080, `<div class="ab" style="width:1920px;height:1080px">
  ${hex(1.6, 0.07, 'linear-gradient(90deg,#000,transparent 40%,transparent 60%,#000)')}
  ${glow('8%', '86%', '34% 46%', 0.16)}
  ${div('d ol', { left: 0, right: 0, top: 260, fontSize: 600, textAlign: 'center', '--sw': '3px', '--oa': 0.06, whiteSpace: 'nowrap' }, 'UC RL')}
  ${arena(1920, 1080, { cx: 140, cy: 920, r: 280, line: '' })}
  ${emblem(-140, 640, 560, 'ucrl-emblem', 'transform:rotate(-12deg)')}
  ${div('u5 m', { left: 120, top: 120, fontSize: 22 }, 'Ukrainian Community of Rocket League')}
</div>`);

const dcHeader = (title, sub, theme) => {
  const y = theme === 'boost';
  return `<div class="ab ${y ? 'ab--boost' : ''}" style="width:1600px;height:400px">
    ${y ? div('lanes', 'inset:0') : hex(1.2, 0.08, 'linear-gradient(90deg,transparent 20%,#000 70%)') + glow('82%', '50%', '30% 70%', 0.2)}
    ${y
      ? div('stripes', 'right:-40px;top:-30px;width:640px;height:460px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 70%)') + mark(1250, 60, 280, 'ucrl-mark', 'filter:drop-shadow(0 16px 30px rgba(0,0,0,.35))')
      : arena(1600, 400, { cx: 1330, cy: 200, r: 160, line: 'v' }) + emblem(1170, 40, 320)}
    ${div('d' + (y ? ' k' : ''), { left: 90, top: 112, fontSize: 130, whiteSpace: 'nowrap' }, title)}
    ${div(y ? 'k' : 'm', { left: 94, top: 262, fontSize: 32, fontWeight: 500 }, sub)}
    ${y ? '' : div('', 'left:0;top:0;width:12px;height:400px;background:#FFD23F')}
  </div>`;
};
add('discord/header-news', 1600, 400, dcHeader('Новини', 'Анонси й оголошення сервера', 'dark'));
add('discord/header-slpk', 1600, 400, dcHeader('SLPK-вісті', 'Новини ліги SLPK', 'boost'));
add('discord/header-events', 1600, 400, dcHeader('Івенти', 'Кастомки, дуелі, перегляди турнірів', 'dark'));
add('discord/header-rules', 1600, 400, dcHeader('Правила', 'Прочитай перед стартом', 'dark'));

// ====== Telegram ======
const slpkAvatar = (s) => `<div class="ab ab--boost" style="width:${s}px;height:${s}px">
  ${div('lanes', 'inset:0')}
  ${logo('slpk/slpk-black.svg', s * 0.14, s * 0.37, s * 0.72)}
</div>`;
add('telegram/telegram-avatar-slpk', 640, 640, slpkAvatar(640));
add('telegram/telegram-avatar-ucrl', 640, 640, `<div class="ab" style="width:640px;height:640px">${mark(0, 0, 640)}</div>`);
add('telegram/telegram-cover-news', 1280, 720, `<div class="ab" style="width:1280px;height:720px">
  ${hex(1.2, 0.08)}${glow('76%', '45%', '38% 55%', 0.22)}
  ${arena(1280, 720, { cx: 960, cy: 330, r: 200, line: 'v' })}
  ${emblem(760, 130, 400)}
  ${div('', { left: 70, top: 220 }, cap('UC RL', '', 24))}
  ${div('d', { left: 64, top: 300, fontSize: 132 }, 'Новини')}
  ${div('m', { left: 70, top: 460, fontSize: 30, fontWeight: 500 }, 'Українська спільнота Rocket League')}
</div>`);
add('telegram/telegram-cover-slpk', 1280, 720, `<div class="ab ab--boost" style="width:1280px;height:720px">
  ${div('lanes', 'inset:0')}
  ${div('stripes', 'right:-40px;bottom:-40px;width:620px;height:240px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 60%)')}
  ${div('', { left: 70, top: 170 }, cap('Новини ліги', 'cap--ink', 24))}
  ${div('d k', { left: 60, top: 250, fontSize: 250, letterSpacing: '-.05em' }, 'SLPK')}
  ${div('h k', { left: 70, top: 480, fontSize: 40 }, 'Slow League Pana Karmana')}
  ${rail(70, 640, 1140, 0.3)}
</div>`);

// ====== Instagram / TikTok / Shorts ======
add('social/post-square', 1080, 1080, `<div class="ab" style="width:1080px;height:1080px">
  ${hex(1.4, 0.07)}${glow('50%', '38%', '40% 40%', 0.24)}
  ${arena(1080, 1080, { cx: 540, cy: 330, r: 240, line: 'h', rings: [1.17] })}
  ${emblem(300, 90, 480)}
  ${div('d', { left: 0, right: 0, top: 636, fontSize: 104, textAlign: 'center' }, 'Кікофф<br><span class="y">за тобою.</span>')}
  ${div('', 'left:0;right:0;top:880px;display:flex;justify-content:center', cap(DISCORD, 'cap--boost', 28, 'discord'))}
</div>`);
add('social/post-portrait-slpk', 1080, 1350, `<div class="ab ab--boost" style="width:1080px;height:1350px">
  ${div('lanes', 'inset:0')}
  ${div('stripes', 'right:-60px;top:-60px;width:620px;height:300px;--c:#000;opacity:.9;-webkit-mask:linear-gradient(90deg,transparent,#000 70%)')}
  ${div('k', { left: 72, top: 300, fontSize: 36, fontWeight: 500 }, 'Головний турнір спільноти')}
  ${div('d k', { left: 60, top: 370, fontSize: 290, letterSpacing: '-.05em' }, 'SLPK')}
  ${div('h k', { left: 72, top: 680, fontSize: 52 }, 'Slow League Pana Karmana')}
  ${div('row k', 'left:72px;top:800px;gap:0', `<div style="padding-right:44px;margin-right:44px;border-right:2px solid rgba(0,0,0,.25)"><div style="font-size:26px;opacity:.8">Формат</div><div class="h" style="font-size:52px;margin-top:6px">2v2</div></div><div><div style="font-size:26px;opacity:.8">Матчі</div><div class="h" style="font-size:52px;margin-top:6px">Best of 3</div></div>`)}
  ${div('', { left: 72, top: 1000 }, cap('Набір команд — у #slpk-вісті', 'cap--ink', 28, 'discord'))}
  ${mark(900, 1170, 110)}
  ${rail(72, 1222, 780, 0.4)}
</div>`);
function story(guides) {
  return `<div class="ab" style="width:1080px;height:1920px">
    ${hex(1.6, 0.07)}${glow('50%', '30%', '50% 30%', 0.24)}
    ${arena(1080, 1920, { cx: 540, cy: 600, r: 320, line: 'h', rings: [1.2] })}
    ${emblem(220, 280, 640)}
    ${div('', 'left:0;right:0;top:1020px;display:flex;justify-content:center', cap('Discord-сервер', '', 30))}
    ${div('d', { left: 0, right: 0, top: 1110, fontSize: 128, textAlign: 'center' }, 'Кікофф<br><span class="y">за тобою.</span>')}
    ${div('m', { left: 110, right: 110, top: 1370, fontSize: 40, textAlign: 'center', lineHeight: 1.35 }, 'Тімейти на ранкед, ліга SLPK і кастомки — українською.')}
    ${div('', 'left:0;right:0;top:1500px;display:flex;justify-content:center', cap(DISCORD, 'cap--boost', 34, 'discord'))}
    ${guides ? div('guide', { left: 0, top: 0, width: 1080, height: 250 }, 'Верх: інтерфейс, 250 px') + div('guide', { left: 0, top: 1580, width: 1080, height: 340 }, 'Низ: інтерфейс, 340 px') : ''}
  </div>`;
}
add('social/story', 1080, 1920, story(false));
add('social/story-guides', 1080, 1920, story(true), { draft: true });

// ====== X ======
add('x/x-header', 1500, 500, `<div class="ab" style="width:1500px;height:500px">
  ${hex(1, 0.08)}${glow('80%', '50%', '30% 60%', 0.22)}
  ${arena(1500, 500, { cx: 1210, cy: 250, r: 150, line: 'v' })}
  ${emblem(1060, 100, 300)}
  ${logo('wordmark/ucrl-wordmark.svg', 420, 160, 440)}
  ${div('u5 m', { left: 422, top: 278, fontSize: 18, lineHeight: 1.6 }, 'Ukrainian Community<br>of Rocket League')}
</div>`);

// ====== Універсальні ======
add('avatars/avatar-ucrl', 1024, 1024, `<div class="ab" style="width:1024px;height:1024px">${mark(0, 0, 1024)}</div>`);
add('avatars/avatar-ucrl-emblem', 1024, 1024, `<div class="ab" style="width:1024px;height:1024px">${emblem(0, 0, 1024)}</div>`);
add('avatars/avatar-slpk', 1024, 1024, slpkAvatar(1024));

add('wallpapers/wallpaper-desktop', 2560, 1440, `<div class="ab" style="width:2560px;height:1440px">
  ${hex(2, 0.06)}${glow('50%', '48%', '30% 40%', 0.22)}
  ${arena(2560, 1440, { cx: 1280, cy: 690, r: 380, line: 'h', rings: [1.3, 1.6] })}
  ${emblem(900, 310, 760)}
  ${div('u5 m', { left: 0, right: 0, top: 1330, fontSize: 24, textAlign: 'center' }, 'Ukrainian Community of Rocket League')}
  ${div('vignette', '')}
</div>`);
add('wallpapers/wallpaper-phone', 1170, 2532, `<div class="ab" style="width:1170px;height:2532px">
  ${hex(2, 0.06)}${glow('50%', '58%', '50% 30%', 0.24)}
  ${arena(1170, 2532, { cx: 585, cy: 1450, r: 400, line: 'h', rings: [1.28] })}
  ${emblem(185, 1050, 800)}
  ${div('u5 m', { left: 0, right: 0, top: 2000, fontSize: 26, textAlign: 'center', lineHeight: 1.6 }, 'Ukrainian Community<br>of Rocket League')}
  ${div('vignette', '')}
</div>`);

module.exports = A;
