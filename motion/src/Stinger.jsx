import { AbsoluteFill, Audio, Easing, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import E from './emblem.json';

/*
 * Стінгер-перехід UC RL, 1920×1080, 60 fps, 1.8 с, прозорий фон.
 * М'яч на бусті прошиває кадр по діагоналі → його слід (жовтий, кремовий, чорний)
 * розширюється й закриває екран → у центр врізається емблема (ударна хвиля, світло
 * по гекс-підлозі арени, анаморфний блік) → кадр розсікає лінія → шари розходяться,
 * емблема пролітає крізь камеру → відкривається нова сцена.
 */
export const STINGER_DURATION = 100;
// Точка переходу: з цього кадру екран повністю закритий, сцену можна міняти (34 кадр ≈ 567 мс).
export const STINGER_CUT = 34;

const T = {
  ball0: 0, // м'яч входить у кадр
  ball1: 26, // м'яч вийшов
  trail0: 4, // слід починає розширюватись
  trail1: 30,
  slam: 23, // емблема летить із камери
  cover0: 30, // екран повністю закритий
  impact: 38, // удар емблеми
  slash0: 48, // лінія розсікає кадр
  slash1: 53,
  open: 54, // шари починають розходитись
  zoom0: 53, // емблема летить у камеру
  zoom1: 69,
};

const Y = '#FFD23F';
const W = '#F5F5F0';
const K = '#000';
const WF = 1920;
const HF = 1080;
const CX = WF / 2;
const CY = HF / 2;
const ANG = -30; // кут траєкторії м'яча
const RAD = (ANG * Math.PI) / 180;
const UX = Math.cos(RAD);
const UY = Math.sin(RAD);
const NX = -UY;
const NY = UX;
const toScreen = (u, v) => [CX + u * UX + v * NX, CY + u * UY + v * NY];
const ROT = `translate(${CX} ${CY}) rotate(${ANG})`;
const EMBLEM = 600 / 512; // емблема висотою 600 px

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lerp = (f, i, o, e) => interpolate(f, i, o, { ...clamp, easing: e });
const decay = (f, t0, tau) => (f < t0 ? 0 : Math.exp(-(f - t0) / tau));
// унікальні id для кожного підкадру розмиття в русі
const uid = (name, f) => `${name}-${Math.round(f * 1000)}`;

// ---------- Траєкторія м'яча ----------
const ballU = (f) => lerp(f, [T.ball0, T.ball1], [-1380, 1750], Easing.bezier(0.42, 0, 0.78, 1));

// Струшування камери після удару
const shake = (f) => {
  const k = decay(f, T.impact, 4.5);
  return [k * 16 * Math.sin(f * 2.3), k * 12 * Math.cos(f * 2.9)];
};

// ---------- Слід м'яча: «комета», що розширюється від траєкторії ----------
// Півширина сліду на відстані d за м'ячем: від вузького кінчика плавно до H (росте з часом).
// Кремовий і чорний шари — той самий контур, втягнутий усередину (тонкі кольорові краї).
const HMAX = 1250;
const BACK = -2700;
const TIP_W = 44;
const NP = 56;

function trailEdge(f, inset) {
  const H = lerp(f, [T.trail0, T.trail1], [0, HMAX], Easing.bezier(0.7, 0, 0.4, 1));
  if (H <= 0.5) return null;
  const lam = lerp(f, [T.trail0, T.trail1], [900, 520]);
  const tip = ballU(f);
  const len = tip - BACK;
  const w0 = Math.min(TIP_W, H);
  const top = [];
  for (let k = 0; k <= NP; k++) {
    const d = (k / NP) ** 2 * len;
    const hw = w0 + Math.max(0, H - w0) * (1 - Math.exp(-d / lam)) - inset;
    if (hw <= 0) continue;
    top.push([tip - d, hw]);
  }
  if (top.length < 2) return null;
  const pts = top.map(([u, h]) => `${u.toFixed(1)},${(-h).toFixed(1)}`)
    .concat(top.slice().reverse().map(([u, h]) => `${u.toFixed(1)},${h.toFixed(1)}`))
    .join(' ');
  return { pts, tip, w0 };
}

const TRAIL = [
  { c: Y, inset: () => 0 },
  { c: W, inset: (f) => lerp(f, [T.trail0, T.cover0], [64, 22]) },
  { c: K, inset: (f) => lerp(f, [T.trail0, T.cover0], [150, 52]) },
];

// ---------- Частинки бусту за м'ячем ----------
const BOOST = Array.from({ length: 80 }, (_, i) => {
  const r = (k) => random(`boost-${i}-${k}`);
  return {
    te: T.ball0 + 4 + (T.ball1 - T.ball0 - 7) * r('t'),
    du: -(3 + 12 * r('u')),
    dv: (r('v') * 2 - 1) * 8,
    v0: (r('o') * 2 - 1) * 34,
    size: 5 + 14 * r('s'),
    life: 9 + 11 * r('l'),
    c: r('c') < 0.62 ? Y : W,
  };
});

// ---------- Лінії швидкості ----------
const makeLines = (key, n, st0, st1, spMin) =>
  Array.from({ length: n }, (_, i) => {
    const r = (k) => random(`${key}-${i}-${k}`);
    const z = 0.35 + 0.65 * r('z');
    return {
      v: (r('v') * 2 - 1) * 1000,
      len: 220 + 700 * r('l') * z,
      th: (2 + 6 * r('t')) * z,
      st: st0 + (st1 - st0) * r('s'),
      sp: spMin + 140 * r('p') * z,
      c: r('c') < 0.7 ? Y : W,
      op: 0.3 + 0.7 * z,
    };
  });
const LINES_IN = makeLines('in', 34, -6, 13, 170);
const LINES_OUT = makeLines('out', 26, 55, 74, 210);

const SpeedLines = ({ lines }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        <g transform={ROT}>
          {lines.map((l, i) => {
            const age = f - l.st;
            if (age < 0) return null;
            const u = -1300 - l.len + l.sp * age;
            if (u > 1300) return null;
            return <rect key={i} x={u} y={l.v - l.th / 2} width={l.len} height={l.th} rx={l.th / 2} fill={l.c} opacity={l.op} />;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Етап 1: м'яч і слід ----------
const BallRun = () => {
  const f = useCurrentFrame();
  if (f > T.cover0 + 1) return null;
  const u = ballU(f);
  const [bx, by] = toScreen(u, 0);
  const size = 190;
  const ballOn = f >= T.ball0 - 1 && f <= T.ball1 + 1;
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF} style={{ position: 'absolute' }}>
        <g transform={ROT}>
          {TRAIL.map((L, i) => {
            const t = trailEdge(f, L.inset(f));
            if (!t) return null;
            return (
              <g key={i} fill={L.c}>
                <polygon points={t.pts} />
                {i === 0 && <circle cx={t.tip} cy={0} r={t.w0} />}
              </g>
            );
          })}
          {BOOST.map((p, i) => {
            const age = f - p.te;
            if (age < 0 || age > p.life) return null;
            const k = 1 - age / p.life;
            const s = p.size * k;
            const pu = ballU(p.te) - 70 + p.du * age;
            const pv = p.v0 * (0.4 + 0.6 * k) + p.dv * age;
            return <rect key={i} x={pu - s / 2} y={pv - s / 2} width={s} height={s} fill={p.c} opacity={Math.min(1, k * 1.6)} transform={`rotate(45 ${pu} ${pv})`} />;
          })}
        </g>
      </svg>
      {ballOn && (
        <>
          <div
            style={{
              position: 'absolute',
              left: bx - 280,
              top: by - 280,
              width: 560,
              height: 560,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255,240,190,.75) 0%, rgba(255,210,63,.35) 28%, rgba(255,210,63,0) 62%)',
            }}
          />
          <div style={{ position: 'absolute', left: bx - size / 2, top: by - size / 2, width: size, height: size }}>
            <Img src={staticFile('ball.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: `rotate(${f * 44}deg)` }} />
            <Img src={staticFile('ball-vignette.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// ---------- Розкриття: ширина щілини для кожного шару ----------
const OPEN_EASE = Easing.bezier(0.75, 0, 0.15, 1);
const gap = (f, a, b) => lerp(f, [a, b], [0, HMAX], OPEN_EASE);
const GAP_BLACK = [T.open, 75];
const GAP_CREAM = [56.5, 79];
const GAP_YELLOW = [59, 83];

const Halves = ({ g, fill }) => (
  <>
    <rect transform={ROT} fill={fill} x={-1500} y={-1500} width={3000} height={1500 - g} />
    <rect transform={ROT} fill={fill} x={-1500} y={g} width={3000} height={1500 - g} />
  </>
);

const hexPath = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = ((-90 + 60 * k) * Math.PI) / 180;
    return `${k ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ') + 'Z';
const HEX_R = 30;
const HEX_W = Math.sqrt(3) * HEX_R;
const HEX_TILE = [[0, 0], [HEX_W, 0], [HEX_W / 2, 1.5 * HEX_R], [0, 3 * HEX_R], [HEX_W, 3 * HEX_R]]
  .map(([x, y]) => hexPath(x, y, HEX_R))
  .join(' ');

// ---------- Етап 2: закритий екран ----------
// Геометрія (чорне тло і шари, що розходяться) — у розмитті в русі.
const Cover = () => {
  const f = useCurrentFrame();
  if (f < T.cover0 - 0.001) return null;
  if (f > GAP_YELLOW[1]) return null;
  const opening = f >= T.open;
  const clip = uid('cov', f);
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {opening && (
          <defs>
            <clipPath id={clip}>
              <Halves g={gap(f, ...GAP_BLACK)} />
            </clipPath>
          </defs>
        )}
        {opening && (
          <>
            <Halves g={gap(f, ...GAP_YELLOW)} fill={Y} />
            <Halves g={gap(f, ...GAP_CREAM)} fill={W} />
          </>
        )}
        <rect width={WF} height={HF} fill={K} clipPath={opening ? `url(#${clip})` : undefined} />
      </svg>
    </AbsoluteFill>
  );
};

// Світло на закритому екрані: сяйво, гекс-підлога арени з хвилею від удару, плівкове зерно.
// Поза розмиттям у русі: слабкі градієнти, складені з 1/N-прозорих підкадрів, дають кольорові кільця.
const CoverLight = () => {
  const f = useCurrentFrame();
  if (f < T.cover0 || f > GAP_BLACK[1]) return null;
  const opening = f >= T.open;
  const [sx, sy] = shake(f);
  const glowI = lerp(f, [T.cover0, T.impact], [0.15, 0.55]) + 0.45 * decay(f, T.impact, 10);
  const wave = lerp(f, [T.impact, T.impact + 30], [60, 1700], Easing.out(Easing.cubic));
  const waveI = f < T.impact ? 0 : lerp(f, [T.impact, T.impact + 30], [1, 0.15]);
  const R = 1800;
  const ws = (d) => Math.min(1, Math.max(0, (wave + d) / R));
  const id = (n) => `cl-${n}-${f}`;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={WF} height={HF}>
        <defs>
          <pattern id={id('hex')} width={HEX_W} height={3 * HEX_R} patternUnits="userSpaceOnUse" patternTransform={`translate(${CX + sx} ${CY + sy})`}>
            <path d={HEX_TILE} fill="none" stroke={Y} strokeWidth={1.6} />
          </pattern>
          <radialGradient id={id('g')} cx={CX} cy={CY} r={900} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity={0.5} />
            <stop offset="1" stopColor="#fff" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={id('w')} cx={CX} cy={CY} r={R} gradientUnits="userSpaceOnUse">
            <stop offset={ws(-150)} stopColor="#fff" stopOpacity={0} />
            <stop offset={ws(0)} stopColor="#fff" stopOpacity={1} />
            <stop offset={ws(60)} stopColor="#fff" stopOpacity={0} />
          </radialGradient>
          <mask id={id('m')} maskUnits="userSpaceOnUse" x={0} y={0} width={WF} height={HF}>
            <rect width={WF} height={HF} fill="#000" />
            <rect width={WF} height={HF} fill={`url(#${id('g')})`} opacity={glowI} />
            <rect width={WF} height={HF} fill={`url(#${id('w')})`} opacity={waveI} />
          </mask>
          <radialGradient id={id('glow')} cx={CX + sx} cy={CY + sy} r={720} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={Y} stopOpacity={0.2 * glowI} />
            <stop offset="1" stopColor={Y} stopOpacity={0} />
          </radialGradient>
          <filter id={id('grain')} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f} stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0" />
          </filter>
          {opening && (
            <clipPath id={id('clip')}>
              <Halves g={gap(f, ...GAP_BLACK)} />
            </clipPath>
          )}
        </defs>
        <g clipPath={opening ? `url(#${id('clip')})` : undefined}>
          <rect width={WF} height={HF} fill={`url(#${id('glow')})`} />
          <rect width={WF} height={HF} fill={`url(#${id('hex')})`} mask={`url(#${id('m')})`} opacity={0.6} />
          <rect width={WF} height={HF} filter={`url(#${id('grain')})`} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Емблема (статична, як фінальний кадр інтро) ----------
const EmblemArt = ({ f }) => {
  const spin = lerp(f, [T.slam, T.zoom1], [-260, 40], Easing.out(Easing.cubic));
  const ringW = 10 + 6 * decay(f, T.impact, 5);
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={512} height={512} viewBox="0 0 512 512" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <circle cx={256} cy={256} r={250} fill="#000" />
        <circle cx={256} cy={256} r={160} fill="#1A1A1A" />
      </svg>
      <div style={{ position: 'absolute', left: 256 - 157, top: 256 - 157, width: 314, height: 314, opacity: 0.35, isolation: 'isolate' }}>
        <Img src={staticFile('ball.png')} style={{ ...fill, transform: `rotate(${spin}deg)` }} />
        <Img src={staticFile('ball-vignette.png')} style={fill} />
      </div>
      <svg width={512} height={512} viewBox="0 0 512 512" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <filter id="st-ts" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#000" floodOpacity=".75" />
          </filter>
        </defs>
        <circle cx={256} cy={256} r={154.6} fill="none" stroke="#000" strokeWidth={7.6} />
        <circle cx={256} cy={256} r={160} fill="none" stroke={W} strokeWidth={8} />
        <circle cx={256} cy={256} r={236} fill="none" stroke={Y} strokeWidth={ringW} />
        {[...E.top, ...E.bottom].map((g, i) => (
          <path key={i} d={g.d} fill={W} transform={`translate(${g.x} ${g.y}) rotate(${g.rot})`} />
        ))}
        {[-1, 1].map((s) => (
          <circle key={s} cx={256 + s * 200} cy={256} r={6} fill={Y} />
        ))}
        <g filter="url(#st-ts)">
          {[...E.uc, ...E.rl].map((L, i) => (
            <path key={i} d={L.d} fill={L.fill} />
          ))}
        </g>
      </svg>
    </div>
  );
};

const CHANNELS = [
  ['st-r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', -1],
  ['st-g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 0],
  ['st-b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 1],
];

const Emblem = () => {
  const f = useCurrentFrame();
  if (f < T.slam || f > T.zoom1 + 1) return null;
  // удар: летить із камери на стіну (прискорюючись), відскок, повільний наїзд, проліт крізь камеру
  let s = lerp(f, [T.slam, T.impact], [4.2, 1], Easing.in(Easing.cubic));
  if (f >= T.impact) {
    const a = f - T.impact;
    s = 1 - 0.05 * Math.exp(-a / 3) * Math.cos(a * 0.95) + lerp(f, [T.impact, T.zoom0], [0, 0.035]);
    s *= lerp(f, [T.zoom0, T.zoom1], [1, 6], Easing.in(Easing.cubic));
  }
  const op = lerp(f, [T.slam, T.slam + 5], [0, 1]) * lerp(f, [T.zoom0 + 4, T.zoom0 + 12], [1, 0]);
  const blur = lerp(f, [T.slam, T.impact - 2], [18, 0]) + lerp(f, [T.zoom0 + 4, T.zoom1], [0, 18]);
  const ca = 18 * decay(f, T.impact, 3) + lerp(f, [T.zoom0, T.zoom1], [0, 34], Easing.in(Easing.quad));
  const [sx, sy] = shake(f);
  const box = {
    position: 'absolute',
    left: CX - 256 + sx,
    top: CY - 256 + sy,
    width: 512,
    height: 512,
    transform: `scale(${s * EMBLEM})`,
    opacity: op,
    filter: blur > 0.2 ? `blur(${blur / (s * EMBLEM)}px)` : undefined,
  };
  if (ca < 0.6) {
    return (
      <AbsoluteFill>
        <div style={box}>
          <EmblemArt f={f} />
        </div>
      </AbsoluteFill>
    );
  }
  // хроматична аберація: три канали з зсувом, складені назад через plus-lighter
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      {CHANNELS.map(([id, , dir]) => (
        <div key={id} style={{ position: 'absolute', inset: 0, mixBlendMode: 'plus-lighter', filter: `url(#${id})`, transform: `translateX(${dir * ca}px)` }}>
          <div style={box}>
            <EmblemArt f={f} />
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ---------- Ефекти удару ----------
const SPARKS = Array.from({ length: 54 }, (_, i) => {
  const r = (k) => random(`spark-${i}-${k}`);
  return {
    a: (i / 54) * Math.PI * 2 + (r('a') - 0.5) * 0.25,
    sp: 16 + 34 * r('s'),
    life: 14 + 14 * r('l'),
    th: 2 + 3 * r('t'),
    c: r('c') < 0.7 ? Y : W,
    d: r('d') * 3,
  };
});

const Shockwave = () => {
  const f = useCurrentFrame();
  if (f < T.impact || f > T.impact + 34) return null;
  const [sx, sy] = shake(f);
  const rings = [
    { d: 0, r1: 1150, w: 16, c: Y, dur: 28 },
    { d: 3, r1: 900, w: 6, c: W, dur: 26 },
  ];
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {rings.map((g, i) => {
          const p = lerp(f, [T.impact + g.d, T.impact + g.d + g.dur], [0, 1], Easing.out(Easing.cubic));
          if (p <= 0 || p >= 1) return null;
          return <circle key={i} cx={CX + sx} cy={CY + sy} r={290 + (g.r1 - 290) * p} fill="none" stroke={g.c} strokeWidth={g.w * (1 - p)} opacity={0.9 * (1 - p)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Sparks = () => {
  const f = useCurrentFrame();
  if (f < T.impact || f > T.impact + 32) return null;
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        {SPARKS.map((p, i) => {
          const age = f - T.impact - p.d;
          if (age < 0 || age > p.life) return null;
          const k = 1 - age / p.life;
          const dist = 300 + p.sp * 7 * (1 - Math.exp(-age / 7));
          const v = p.sp * Math.exp(-age / 7);
          const len = 10 + v * 2.4;
          const ca = Math.cos(p.a);
          const sa = Math.sin(p.a);
          return (
            <line
              key={i}
              x1={CX + ca * dist}
              y1={CY + sa * dist}
              x2={CX + ca * (dist - len)}
              y2={CY + sa * (dist - len)}
              stroke={p.c}
              strokeWidth={p.th * k}
              strokeLinecap="round"
              opacity={Math.min(1, k * 1.5)}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// Анаморфний блік — горизонтальна смуга світла, як від кінооптики
const Flare = () => {
  const f = useCurrentFrame();
  const I = lerp(f, [T.impact - 3, T.impact], [0, 1]) * (f < T.impact ? 1 : decay(f, T.impact, 8));
  if (I < 0.01) return null;
  const [, sy] = shake(f);
  const y = CY + sy;
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 90, height: 180, opacity: 0.22 * I, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,210,63,.9), rgba(255,210,63,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 14, height: 28, opacity: 0.7 * I, filter: 'blur(8px)', background: 'linear-gradient(90deg, rgba(255,210,63,0), rgba(255,210,63,1) 30%, rgba(255,250,230,1) 50%, rgba(255,210,63,1) 70%, rgba(255,210,63,0))' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y - 1.5, height: 3, opacity: I, background: 'linear-gradient(90deg, rgba(255,255,255,0), #fff 25%, #fff 75%, rgba(255,255,255,0))' }} />
    </AbsoluteFill>
  );
};

// Лінія, що розсікає кадр по траєкторії м'яча
const Slash = () => {
  const f = useCurrentFrame();
  if (f < T.slash0 || f > T.open + 8) return null;
  const head = lerp(f, [T.slash0, T.slash1], [-1300, 1300], Easing.bezier(0.6, 0, 0.2, 1));
  const op = lerp(f, [T.open, T.open + 6], [1, 0]);
  const thick = 1 + lerp(f, [T.open, T.open + 5], [0, 1.4]);
  const id = uid('slash', f);
  const moving = f < T.slash1;
  return (
    <AbsoluteFill>
      <svg width={WF} height={HF}>
        <defs>
          <filter id={id} x="-10%" y="-200%" width="120%" height="500%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <g transform={ROT} opacity={op}>
          <rect x={-1300} y={-14 * thick} width={head + 1300} height={28 * thick} fill={Y} filter={`url(#${id})`} />
          <rect x={-1300} y={-2.5} width={head + 1300} height={5} fill="#fff" />
          {moving && (
            <>
              <circle cx={head} cy={0} r={46} fill={Y} opacity={0.6} filter={`url(#${id})`} />
              <circle cx={head} cy={0} r={9} fill="#fff" />
            </>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Flash = () => {
  const f = useCurrentFrame();
  const o = lerp(f, [T.impact - 1, T.impact, T.impact + 5], [0, 0.36, 0], Easing.out(Easing.quad));
  if (o < 0.01) return null;
  return <AbsoluteFill style={{ background: '#fff', opacity: o }} />;
};

// SVG-фільтри для хроматичної аберації (спільні для всіх підкадрів)
const ChannelFilters = () => (
  <svg width={0} height={0} style={{ position: 'absolute' }}>
    <defs>
      {CHANNELS.map(([id, values]) => (
        <filter key={id} id={id} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={values} />
        </filter>
      ))}
    </defs>
  </svg>
);

// bg — 'transparent' для OBS/монтажу з альфа-каналом або колір хромакею; sound — вбудований звук
export const Stinger = ({ bg = 'transparent', sound = true }) => (
  <AbsoluteFill style={{ background: bg }}>
    {sound && <Audio src={staticFile('stinger.wav')} />}
    <ChannelFilters />
    <CameraMotionBlur samples={16} shutterAngle={220}>
      <BallRun />
      <Cover />
    </CameraMotionBlur>
    <CoverLight />
    <CameraMotionBlur samples={8} shutterAngle={220}>
      <Shockwave />
      <Emblem />
      <Sparks />
      <Slash />
    </CameraMotionBlur>
    <Flare />
    <Flash />
    <CameraMotionBlur samples={8} shutterAngle={260}>
      <SpeedLines lines={LINES_IN} />
      <SpeedLines lines={LINES_OUT} />
    </CameraMotionBlur>
  </AbsoluteFill>
);
