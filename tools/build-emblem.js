// Генерує емблему UC RL для сайту з тих самих контурів, що й моушн-інтро
// (motion/src/emblem.json):
//  - вбудований SVG у index.html між маркерами <!-- emblem:start --> і <!-- emblem:end -->
//  - favicon.svg
// Запуск: node tools/build-emblem.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const E = JSON.parse(fs.readFileSync(path.join(root, 'motion/src/emblem.json'), 'utf8'));
const Y = '#FFD23F', W = '#F5F5F0', G = '#1A1A1A';
const letters = [...E.uc, ...E.rl];

const letterPaths = (cls) =>
  letters.map((l) => `<path${cls ? ` class="${cls}"` : ''} d="${l.d}" fill="${l.fill}"/>`).join('');

// Текст по колу: кожен гліф у власній групі, щоб його можна було анімувати окремо
const arc = [...E.top, ...E.bottom.slice().reverse()]
  .map((g, i) => {
    const side = i < E.top.length ? 't' : 'b';
    return `<g transform="translate(${g.x} ${g.y}) rotate(${g.rot})"><path class="em-glyph" data-side="${side}" d="${g.d}"/></g>`;
  })
  .join('');

const inline = `<svg class="emblem" id="emblem" viewBox="0 0 512 512" role="img" aria-labelledby="emblemTitle">
          <title id="emblemTitle">Емблема UC RL: Ukrainian Community, Rocket League</title>
          <defs>
            <filter id="emShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000" flood-opacity=".75"/></filter>
            <clipPath id="emLettersClip">${letters.map((l) => `<path d="${l.d}"/>`).join('')}</clipPath>
            <linearGradient id="emSweepFill" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
          </defs>
          <circle class="em-disc" cx="256" cy="256" r="250" fill="#000"/>
          <circle class="em-ring em-ring--yellow" cx="256" cy="256" r="236" fill="none" stroke="${Y}" stroke-width="10"/>
          <circle class="em-shock" cx="256" cy="256" r="236" fill="none" stroke="${Y}" stroke-width="10" opacity="0"/>
          <g class="em-arc" fill="${W}">${arc}</g>
          <circle class="em-dot" cx="56" cy="256" r="6" fill="${Y}"/><circle class="em-dot" cx="456" cy="256" r="6" fill="${Y}"/>
          <circle class="em-grey" cx="256" cy="256" r="160" fill="${G}"/>
          <g class="em-ball" opacity=".35">
            <g class="em-ball__scale">
              <image class="em-ball__img" href="img/ball.webp" x="99" y="99" width="314" height="314"/>
              <circle class="em-ball__dark" cx="256" cy="256" r="156" fill="#000" opacity="0"/>
              <image href="img/ball-shade.webp" x="99" y="99" width="314" height="314"/>
            </g>
          </g>
          <circle class="em-ring em-ring--black" cx="256" cy="256" r="154.6" fill="none" stroke="#000" stroke-width="7.6"/>
          <circle class="em-ring em-ring--white" cx="256" cy="256" r="160" fill="none" stroke="${W}" stroke-width="8"/>
          <g class="em-letters" filter="url(#emShadow)">${letterPaths('em-letter')}</g>
          <g class="em-sweep" clip-path="url(#emLettersClip)"><rect class="em-sweep__bar" x="-160" y="150" width="110" height="260" fill="url(#emSweepFill)" transform="skewX(-20)" opacity="0"/></g>
        </svg>`;

const html = path.join(root, 'index.html');
let page = fs.readFileSync(html, 'utf8');
const re = /(<!-- emblem:start -->)[\s\S]*?(<!-- emblem:end -->)/;
if (!re.test(page)) throw new Error('index.html: немає маркерів emblem:start/end');
page = page.replace(re, `$1\n        ${inline}\n        $2`);
fs.writeFileSync(html, page);

// Фавікон: без тексту по колу і без м'яча — на 16–32 px їх однаково не видно
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<circle cx="256" cy="256" r="252" fill="#000"/>
<circle cx="256" cy="256" r="232" fill="none" stroke="${Y}" stroke-width="28"/>
<circle cx="256" cy="256" r="180" fill="${G}"/>
<circle cx="256" cy="256" r="180" fill="none" stroke="${W}" stroke-width="14"/>
<g transform="translate(256 256) scale(1.26) translate(-257.28 -261.99)">${letterPaths()}</g>
</svg>
`;
fs.writeFileSync(path.join(root, 'favicon.svg'), favicon);
console.log('emblem: inline', inline.length, 'bytes; favicon', favicon.length, 'bytes');
