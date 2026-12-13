// Варіації лого UC RL: SVG з контурами замість шрифтів (відкриваються будь-де,
// без встановлених Unbounded/Onest). Джерело геометрії емблеми — той самий
// motion/src/emblem.json, що й сайт та інтро; тексти локапів — opentype.js
// з TTF у tools/brand-kit/fonts.
//
// Запуск: node tools/brand-kit/build-logos.js (пише brand/kit/logo/*.svg|png)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const o = require(path.join(root, 'motion', 'node_modules', 'opentype.js'));
const E = JSON.parse(fs.readFileSync(path.join(root, 'motion/src/emblem.json'), 'utf8'));

const C = { arena: '#000000', stand: '#121212', boost: '#FFD23F', chalk: '#F5F5F0', mist: '#A3A3A0', grey: '#1A1A1A' };

const font = (f) => {
  const b = fs.readFileSync(path.join(__dirname, 'fonts', f));
  return o.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const F = { u900: font('Unbounded-900.ttf'), u700: font('Unbounded-700.ttf'), u500: font('Unbounded-500.ttf') };

// Рядок тексту → контур. tracking у частках кегля (em). Повертає d і точні межі.
function text(f, str, size, x, y, tracking = 0) {
  const gs = f.stringToGlyphs(str);
  const k = size / f.unitsPerEm;
  let cx = x;
  let d = '';
  gs.forEach((g, i) => {
    d += g.getPath(cx, y, size).toPathData(2);
    cx += g.advanceWidth * k + tracking * size;
    if (gs[i + 1]) cx += f.getKerningValue(g, gs[i + 1]) * k;
  });
  // межі рахуємо по фактичних контурах, а не по advance
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  let px = x;
  gs.forEach((g, i) => {
    const gp = g.getPath(px, y, size);
    if (gp.commands.length) {
      const bb = gp.getBoundingBox();
      x1 = Math.min(x1, bb.x1); y1 = Math.min(y1, bb.y1); x2 = Math.max(x2, bb.x2); y2 = Math.max(y2, bb.y2);
    }
    px += g.advanceWidth * k + tracking * size;
    if (gs[i + 1]) px += f.getKerningValue(g, gs[i + 1]) * k;
  });
  return { d, x1, y1, x2, y2, w: x2 - x1, h: y2 - y1, adv: cx - x - tracking * size };
}

// Вирівняти рядок за лівим краєм контуру (а не за bearing першої літери)
function textAt(f, str, size, left, baseline, tracking = 0) {
  const t = text(f, str, size, 0, baseline, tracking);
  return text(f, str, size, left - t.x1, baseline, tracking);
}

const svg = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(w)} ${fmt(h)}" width="${fmt(w)}" height="${fmt(h)}">` +
  (title ? `<title>${title}</title>` : '') + body + '</svg>\n';
const fmt = (n) => +(+n).toFixed(2);

// ---------- Емблема (повна, 512×512) ----------
const letters = [...E.uc, ...E.rl];
const arcGlyphs = [...E.top, ...E.bottom]
  .map((g) => `<path transform="translate(${g.x} ${g.y}) rotate(${g.rot})" d="${g.d}"/>`)
  .join('');

let ballCache = null;
function ballData() {
  if (ballCache) return ballCache;
  const p = (f) => path.join(__dirname, '.cache', f);
  ballCache = {
    img: 'data:image/png;base64,' + fs.readFileSync(p('ball.png')).toString('base64'),
    shade: 'data:image/png;base64,' + fs.readFileSync(p('ball-shade.png')).toString('base64'),
  };
  return ballCache;
}

// variant: color | flat | mono  (mono: лише лінії й літери одним кольором, без заливок)
function emblem({ variant = 'color', ink = C.chalk } = {}) {
  if (variant === 'mono') {
    const body =
      `<g fill="none" stroke="${ink}"><circle cx="256" cy="256" r="236" stroke-width="10"/><circle cx="256" cy="256" r="160" stroke-width="8"/></g>` +
      `<g fill="${ink}">${arcGlyphs}<circle cx="56" cy="256" r="6"/><circle cx="456" cy="256" r="6"/>` +
      letters.map((l) => `<path d="${l.d}"/>`).join('') + '</g>';
    return svg(512, 512, body, 'UC RL — емблема, монохром');
  }
  const ball = variant === 'color' ? ballData() : null;
  const body =
    (variant === 'color'
      ? `<defs><filter id="ucrlShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000" flood-opacity=".75"/></filter></defs>`
      : '') +
    `<circle cx="256" cy="256" r="250" fill="${C.arena}"/>` +
    `<circle cx="256" cy="256" r="236" fill="none" stroke="${C.boost}" stroke-width="10"/>` +
    `<g fill="${C.chalk}">${arcGlyphs}</g>` +
    `<circle cx="56" cy="256" r="6" fill="${C.boost}"/><circle cx="456" cy="256" r="6" fill="${C.boost}"/>` +
    `<circle cx="256" cy="256" r="160" fill="${C.grey}"/>` +
    (ball
      ? `<g opacity=".35"><image href="${ball.img}" x="99" y="99" width="314" height="314"/><image href="${ball.shade}" x="99" y="99" width="314" height="314"/></g>` +
        `<circle cx="256" cy="256" r="154.6" fill="none" stroke="#000" stroke-width="7.6"/>`
      : '') +
    `<circle cx="256" cy="256" r="160" fill="none" stroke="${C.chalk}" stroke-width="8"/>` +
    `<g${ball ? ' filter="url(#ucrlShadow)"' : ''}>${letters.map((l) => `<path d="${l.d}" fill="${l.fill}"/>`).join('')}</g>`;
  return svg(512, 512, body, variant === 'color' ? 'UC RL — емблема' : 'UC RL — емблема, плоска');
}

// ---------- Компактний знак (як favicon): без тексту по колу ----------
// Літери відцентровані за їхніми межами (257.28, 261.99) і вписані в біле кільце.
const markLetters = (fillFn) =>
  `<g transform="translate(256 256) scale(1.26) translate(-257.28 -261.99)">${letters.map((l) => `<path d="${l.d}" fill="${fillFn(l)}"/>`).join('')}</g>`;

function mark({ variant = 'color', ink = C.chalk } = {}) {
  if (variant === 'mono') {
    const body =
      `<g fill="none" stroke="${ink}"><circle cx="256" cy="256" r="232" stroke-width="28"/><circle cx="256" cy="256" r="180" stroke-width="14"/></g>` +
      markLetters(() => ink);
    return svg(512, 512, body, 'UC RL — знак, монохром');
  }
  const body =
    `<circle cx="256" cy="256" r="252" fill="${C.arena}"/>` +
    `<circle cx="256" cy="256" r="232" fill="none" stroke="${C.boost}" stroke-width="28"/>` +
    `<circle cx="256" cy="256" r="180" fill="${C.grey}"/>` +
    `<circle cx="256" cy="256" r="180" fill="none" stroke="${C.chalk}" stroke-width="14"/>` +
    markLetters((l) => l.fill);
  return svg(512, 512, body, 'UC RL — знак');
}

// ---------- Словесний знак «UC RL» ----------
// Той самий Unbounded Black, що в емблемі, трекінг -0.036em як у літер емблеми.
const WM = { size: 200, track: -0.036, gap: 0.3 };
function wordParts(size = WM.size, x = 0, baseline = 0) {
  const uc = textAt(F.u900, 'UC', size, x, baseline, WM.track);
  const rl = textAt(F.u900, 'RL', size, uc.x2 + WM.gap * size, baseline, WM.track);
  return { uc, rl, x1: uc.x1, x2: rl.x2, y1: Math.min(uc.y1, rl.y1), y2: Math.max(uc.y2, rl.y2) };
}

// scheme: dark (на темному: UC крейда, RL жовтий) | light (на світлому: UC чорний, RL чорний на жовтій плашці — ні; просто чорний)
//         mono-white | mono-black
const inks = {
  dark: [C.chalk, C.boost],
  black: [C.arena, C.arena],
  white: [C.chalk, C.chalk],
  yellow: [C.arena, C.arena],
};

function wordmark({ scheme = 'dark' } = {}) {
  const w = wordParts();
  const pad = 0;
  const [a, b] = inks[scheme];
  const body = `<g transform="translate(${fmt(pad - w.x1)} ${fmt(pad - w.y1)})"><path d="${w.uc.d}" fill="${a}"/><path d="${w.rl.d}" fill="${b}"/></g>`;
  return svg(w.x2 - w.x1 + pad * 2, w.y2 - w.y1 + pad * 2, body, 'UC RL — словесний знак');
}

// ---------- Дескриптор «UKRAINIAN COMMUNITY / OF ROCKET LEAGUE» ----------
function descriptor(size, left, top, lh = 1.5, track = 0.12) {
  const l1 = textAt(F.u500, 'UKRAINIAN COMMUNITY', size, left, 0, track);
  const capH = -l1.y1; // висота великих літер
  const b1 = top + capH;
  const a = textAt(F.u500, 'UKRAINIAN COMMUNITY', size, left, b1, track);
  const b = textAt(F.u500, 'OF ROCKET LEAGUE', size, left, b1 + size * lh, track);
  return { d: a.d + b.d, x2: Math.max(a.x2, b.x2), y2: b.y2, capH, w1: a.x2 - left, w2: b.x2 - left };
}

// ---------- Горизонтальний локап: знак + UC RL + дескриптор ----------
// bg: dark | yellow | light | none(на прозорому, кольори для темного фону)
function lockupH({ scheme = 'dark', mono = false } = {}) {
  const H = 512; // висота знака
  const gap = 0.26 * H;
  const wSize = 236;
  const wp = wordParts(wSize, 0, 0);
  const capH = wp.uc.y2 - wp.uc.y1; // ~ висота великих
  const desc0 = descriptor(44, 0, 0);
  const between = 0.2 * capH;
  const blockH = capH + between + (desc0.y2 - 0);
  const top = (H - blockH) / 2;
  const left = H + gap;
  const w = wordParts(wSize, left, top + capH);
  const d = descriptor(44, left, top + capH + between);
  const width = Math.max(w.x2, d.x2);
  const [a, b] = inks[scheme === 'none' ? 'dark' : scheme];
  const descInk = scheme === 'dark' || scheme === 'none' ? C.mist : scheme === 'white' ? C.chalk : C.arena;
  let markSvg;
  if (mono) markSvg = inner(mark({ variant: 'mono', ink: a }));
  else markSvg = inner(mark());
  const body =
    `<g>${markSvg}</g>` +
    `<path d="${w.uc.d}" fill="${a}"/><path d="${w.rl.d}" fill="${b}"/>` +
    `<path d="${d.d}" fill="${descInk}"/>`;
  return svg(width, H, body, 'UC RL — горизонтальний локап');
}

// ---------- Вертикальний локап: емблема, під нею UC RL і дескриптор ----------
function lockupV({ scheme = 'dark' } = {}) {
  const S = 512;
  const wSize = 150;
  const wp = wordParts(wSize, 0, 0);
  const ww = wp.x2 - wp.x1;
  const capH = wp.uc.y2 - wp.uc.y1;
  const dd = descriptor(30, 0, 0, 1.5, 0.12);
  const width = Math.max(S, ww, dd.w1) ;
  const cx = width / 2;
  const gap = 64;
  const wTop = S + gap;
  const w = wordParts(wSize, cx - ww / 2, wTop + capH);
  // дескриптор — два рядки по центру
  const size = 30, track = 0.12, lh = 1.5;
  const t1 = textAt(F.u500, 'UKRAINIAN COMMUNITY', size, 0, 0, track);
  const ch = -t1.y1;
  const dTop = wTop + capH + 0.32 * capH;
  const l1 = textAt(F.u500, 'UKRAINIAN COMMUNITY', size, cx - t1.w / 2, dTop + ch, track);
  const t2 = textAt(F.u500, 'OF ROCKET LEAGUE', size, 0, 0, track);
  const l2 = textAt(F.u500, 'OF ROCKET LEAGUE', size, cx - t2.w / 2, dTop + ch + size * lh, track);
  const height = l2.y2;
  const [a, b] = inks[scheme];
  const descInk = scheme === 'dark' ? C.mist : C.arena;
  const body =
    `<g transform="translate(${fmt(cx - S / 2)} 0)">${inner(emblem({ variant: 'flat' }))}</g>` +
    `<path d="${w.uc.d}" fill="${a}"/><path d="${w.rl.d}" fill="${b}"/>` +
    `<path d="${l1.d}${l2.d}" fill="${descInk}"/>`;
  return svg(width, height, body, 'UC RL — вертикальний локап');
}

// ---------- SLPK ----------
// Як на сайті: SLPK — Unbounded Black з трекінгом -0.05em, підпис — Unbounded Bold.
function slpk({ scheme = 'yellow' } = {}) {
  const size = 300;
  const t = textAt(F.u900, 'SLPK', size, 0, 0, -0.05);
  const capH = -t.y1;
  const sub = 'SLOW LEAGUE PANA KARMANA';
  // підпис тієї ж ширини, що й SLPK
  let sSize = 40;
  const probe = textAt(F.u700, sub, sSize, 0, 0, 0.02);
  sSize = (sSize * t.w) / probe.w;
  const s0 = textAt(F.u700, sub, sSize, 0, 0, 0.02);
  const between = 0.16 * capH;
  const big = textAt(F.u900, 'SLPK', size, 0, capH, -0.05);
  const small = textAt(F.u700, sub, sSize, 0, capH + between - s0.y1, 0.02);
  const W = Math.max(big.x2, small.x2);
  const H = small.y2;
  const ink = scheme === 'yellow' || scheme === 'black' ? C.arena : scheme === 'boost' ? C.boost : C.chalk;
  const subInk = scheme === 'dark' ? C.boost : ink;
  const body = `<path d="${big.d}" fill="${ink}"/><path d="${small.d}" fill="${subInk}"/>`;
  return svg(W, H, body, 'SLPK — Slow League Pana Karmana');
}

// Вміст <svg> без обгортки (для вкладення в інші SVG)
function inner(s) {
  return s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/, '');
}

// Візерунки: ті самі, що на сайті. Тайл гекса 42×72.75 (як в og.png),
// штриховка -55°, смуга 22 / період 34 (як на картках команди).
const HEX_TILE = `<path d="M21 0l21 12.125v24.25L21 48.5 0 36.375v-24.25zM21 48.5v24.25" fill="none" stroke-width="1.5"/>`;

function pattern(kind, { w = 1200, h = 1200, bg = C.arena, ink = C.chalk, opacity = 0.07, scale = 1 } = {}) {
  let def;
  if (kind === 'hex') {
    def = `<pattern id="p" width="42" height="72.75" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})"><g stroke="${ink}" stroke-opacity="${opacity}">${HEX_TILE}</g></pattern>`;
  } else if (kind === 'stripes') {
    // repeating-linear-gradient(-55deg, …) = смуги під кутом 35° до вертикалі
    def = `<pattern id="p" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(35) scale(${scale})"><rect width="22" height="34" fill="${ink}" fill-opacity="${opacity}"/></pattern>`;
  } else if (kind === 'lanes') {
    // вертикальна «розмітка поля» з жовтої SLPK-сцени: лінія кожні 10% ширини
    const step = w / 10;
    def = `<pattern id="p" width="${fmt(step)}" height="${fmt(h)}" patternUnits="userSpaceOnUse"><rect x="${fmt(step - 1 * scale)}" width="${fmt(scale)}" height="${fmt(h)}" fill="${ink}" fill-opacity="${opacity}"/></pattern>`;
  }
  const body = `<defs>${def}</defs>` + (bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : '') + `<rect width="${w}" height="${h}" fill="url(#p)"/>`;
  return svg(w, h, body, `UC RL — візерунок ${kind}`);
}

module.exports = { C, F, text, textAt, emblem, mark, wordmark, wordParts, descriptor, lockupH, lockupV, slpk, inner, pattern, HEX_TILE, svg, fmt };
