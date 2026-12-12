import { continueRender, delayRender, staticFile } from 'remotion';

// Шрифти бренду (OFL), лежать локально в public/fonts — рендер не залежить від мережі.
const CYR = 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116';
const LAT = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const FACES = [
  ['Unbounded', 'unbounded-cyr.woff2', CYR],
  ['Unbounded', 'unbounded-lat.woff2', LAT],
  ['Onest', 'onest-cyr.woff2', CYR],
  ['Onest', 'onest-lat.woff2', LAT],
];

let started = false;
export function loadBrandFonts() {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Шрифти бренду');
  Promise.all(
    FACES.map(([family, file, unicodeRange]) => {
      const face = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('woff2')`, {
        weight: '100 900',
        unicodeRange,
      });
      document.fonts.add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}
