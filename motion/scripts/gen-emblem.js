// Генерує контури літер емблеми (шрифт Unbounded) у src/emblem.json.
// Усі координати в просторі емблеми 512×512, центр (256, 256).
const o = require('opentype.js');
const fs = require('fs');
const path = require('path');

const load = (f) => {
  const b = fs.readFileSync(path.join(__dirname, 'fonts', f));
  return o.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const F9 = load('unb900.woff');
const F5 = load('unb500.woff');
const C = 256;

const adv = (font, g, size) => (g.advanceWidth * size) / font.unitsPerEm;

// Окремі літери великого напису: кожна з власним центром для трансформацій
function letters(str, size, baseline, track, fill) {
  const gs = F9.stringToGlyphs(str);
  const total = gs.reduce((a, g) => a + adv(F9, g, size), 0) + track * (gs.length - 1);
  let x = C - total / 2;
  return gs.map((g) => {
    const p = g.getPath(x, baseline, size);
    const bb = p.getBoundingBox();
    const item = {
      ch: g.name || '',
      d: p.toPathData(2),
      fill,
      cx: +((bb.x1 + bb.x2) / 2).toFixed(2),
      cy: +((bb.y1 + bb.y2) / 2).toFixed(2),
    };
    x += adv(F9, g, size) + track;
    return item;
  });
}

// Текст по дузі: кожен гліф намальований навколо (0,0), далі translate + rotate
function arc(str, size, r, centerDeg, track, bottom) {
  const gs = F5.stringToGlyphs(str);
  const total = gs.reduce((a, g) => a + adv(F5, g, size), 0) + track * (gs.length - 1);
  const span = total / r;
  let a = (centerDeg * Math.PI) / 180 + (bottom ? span / 2 : -span / 2);
  const out = [];
  gs.forEach((g) => {
    const gw = adv(F5, g, size);
    const step = (gw + track) / r;
    const mid = bottom ? a - gw / 2 / r : a + gw / 2 / r;
    const d = g.getPath(-gw / 2, size * 0.36, size).toPathData(2);
    if (d) {
      out.push({
        d,
        x: +(C + r * Math.cos(mid)).toFixed(2),
        y: +(C + r * Math.sin(mid)).toFixed(2),
        rot: +((mid * 180) / Math.PI + (bottom ? -90 : 90)).toFixed(2),
        ang: +((mid * 180) / Math.PI).toFixed(2),
      });
    }
    a += bottom ? -step : step;
  });
  return out;
}

const data = {
  uc: letters('UC', 112, C - 6, -4, '#F5F5F0'),
  rl: letters('RL', 112, C + 104, -4, '#FFD23F'),
  top: arc('UKRAINIAN COMMUNITY', 25, 200, -90, 3, false),
  bottom: arc('ROCKET LEAGUE', 25, 200, 90, 6, true),
};
fs.writeFileSync(path.join(__dirname, '..', 'src', 'emblem.json'), JSON.stringify(data));
console.log('letters', data.uc.length + data.rl.length, 'arc', data.top.length + data.bottom.length);
