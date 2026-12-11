import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import E from './emblem.json';

// Таймлайн (кадри при 60 fps). Усе відео — 4 с.
export const DURATION = 240;
const T = {
  letters: 4, // літери UC RL вилітають (крок 5 кадрів)
  ballIn: 26, // м'яч з'являється за літерами
  ballRush: 50, // м'яч закручується й наближається
  peak: 86, // найближча точка м'яча
  pull: 84, // камера відкочується до повної емблеми
  settle: 128, // емблема на місці
  ballRest: 112, // м'яч перестав крутитись
  whiteRing: 100,
  yellowRing: 106,
  arcText: 114,
  shock: 134,
  dots: 140,
  sweep: 160,
};

const Y = '#FFD23F';
const W = '#F5F5F0';
const G = '#1A1A1A';
const W_FULL = 1920;
const H_FULL = 1080;
const CAM_START = 2.3; // крупний план літер
const CAM_END = 900 / 512; // фінальна емблема висотою 900 px
const BALL = 314; // діаметр м'яча в просторі емблеми 512×512

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lerp = (f, inp, out, ease) => interpolate(f, inp, out, { ...clamp, easing: ease });

// ---------- Камера ----------
function useCamera(f) {
  // наближення → відкат до повної емблеми → ледь помітний наїзд на фіналі
  let cam = CAM_START;
  if (f >= T.pull) cam = lerp(f, [T.pull, T.settle], [CAM_START, CAM_END], Easing.bezier(0.65, 0, 0.2, 1));
  if (f >= T.settle) cam = lerp(f, [T.settle, DURATION], [CAM_END, CAM_END * 1.025], Easing.out(Easing.quad));
  // точка фокусу: спершу центр напису, потім центр емблеми
  const fy = lerp(f, [T.pull, T.settle], [282, 256], Easing.bezier(0.65, 0, 0.2, 1));
  // легкий поштовх, коли м'яч підлетів найближче
  const k = f >= T.peak ? Math.exp(-(f - T.peak) / 5) : 0;
  const sx = k * 6 * Math.sin(f * 2.1);
  const sy = k * 5 * Math.cos(f * 2.7);
  return { cam, fy, sx, sy };
}

const camTransform = ({ cam, fy, sx, sy }) =>
  `translate(${W_FULL / 2 + sx} ${H_FULL / 2 + sy}) scale(${cam}) translate(-256 ${-fy})`;

// ---------- М'яч ----------
function ballState(f) {
  // м'яч не заповнює екран: росте лише трохи більше за свій фінальний розмір
  let s = 0;
  if (f >= T.ballIn) s = lerp(f, [T.ballIn, T.ballRush], [0, 0.42], Easing.out(Easing.cubic));
  if (f >= T.ballRush) s = lerp(f, [T.ballRush, T.peak], [0.42, 1.08], Easing.in(Easing.quad));
  if (f >= T.peak) s = lerp(f, [T.peak, T.ballRest], [1.08, 1], Easing.out(Easing.cubic));
  const spin = lerp(f, [T.ballIn, T.ballRest], [-900, 0], Easing.bezier(0.3, 0.1, 0.25, 1));
  const op = lerp(f, [T.ballIn, T.ballIn + 10], [0, 1]);
  return { s, spin, op };
}

const Ball = () => {
  const f = useCurrentFrame();
  const camS = useCamera(f);
  const { s, spin, op } = ballState(f);
  const size = BALL * s * camS.cam;
  if (size < 1) return null;
  const cx = W_FULL / 2 + camS.sx;
  const cy = H_FULL / 2 + camS.sy + (256 - camS.fy) * camS.cam;
  // поки камера відкочується, м'яч стає таким, як у фінальному PSD:
  // група «м'яч + внутрішня тінь» з прозорістю 35%, без додаткового затемнення
  const settle = Easing.inOut(Easing.cubic);
  const groupOp = lerp(f, [T.pull + 4, T.settle], [1, 0.35], settle);
  const darkOp = lerp(f, [T.pull + 4, T.settle], [1, 0], settle);
  const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          width: size,
          height: size,
          left: cx - size / 2,
          top: cy - size / 2,
          opacity: op * groupOp,
          isolation: 'isolate',
        }}
      >
        <Img src={staticFile('ball.png')} style={{ ...fill, transform: `rotate(${spin}deg)` }} />
        {/* затемнення 20% під час польоту (як у попередній версії) */}
        <div style={{ ...fill, borderRadius: '50%', background: 'rgba(0,0,0,0.2025)', opacity: darkOp }} />
        {/* внутрішня тінь по краю з PSD — світло не обертається */}
        <Img src={staticFile('ball-vignette.png')} style={fill} />
      </div>
    </AbsoluteFill>
  );
};

// ---------- Фон ----------
const Background = ({ bg, glowOn }) => {
  const f = useCurrentFrame();
  const glow = lerp(f, [0, 24], [0, 0.07]) + lerp(f, [T.ballRush, T.peak, T.settle + 20], [0, 0.05, 0]);
  return (
    <AbsoluteFill style={{ background: bg }}>
      {glowOn && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(255,210,63,${glow}) 0%, rgba(255,210,63,0) 55%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// ---------- Задня частина емблеми (під м'ячем) ----------
const EmblemBack = () => {
  const f = useCurrentFrame();
  const c = useCamera(f);
  const disc = lerp(f, [T.pull + 10, T.settle], [0, 1], Easing.out(Easing.cubic));
  const grey = lerp(f, [T.pull + 10, T.settle - 8], [0, 1], Easing.out(Easing.cubic));
  return (
    <AbsoluteFill>
      <svg width={W_FULL} height={H_FULL} viewBox={`0 0 ${W_FULL} ${H_FULL}`}>
        <g transform={camTransform(c)}>
          <circle cx={256} cy={256} r={250 * (0.85 + 0.15 * disc)} fill="#000" opacity={disc} />
          <circle cx={256} cy={256} r={160 * (0.9 + 0.1 * grey)} fill={G} opacity={grey} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// кільце, що «малюється»
const DrawRing = ({ r, width, color, from, dur, reverse }) => {
  const f = useCurrentFrame();
  const p = lerp(f, [from, from + dur], [0, 1], Easing.bezier(0.6, 0, 0.2, 1));
  if (p <= 0) return null;
  const len = 2 * Math.PI * r;
  return (
    <circle
      cx={256}
      cy={256}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={len}
      strokeDashoffset={len * (1 - p) * (reverse ? -1 : 1)}
      transform={`rotate(${reverse ? 90 : -90} 256 256)`}
    />
  );
};

// ---------- Передня частина емблеми (над м'ячем) ----------
const EmblemFront = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useCamera(f);

  // Великі літери: вилітають із центру напису з глибини
  const letters = [...E.uc, ...E.rl].map((L, i) => {
    const p = spring({ frame: f - (T.letters + i * 5), fps, config: { damping: 14, stiffness: 130, mass: 0.85 } });
    const lin = Math.min(p, 1);
    // під час польоту м'яча літери трохи «відступають», після удару повертаються
    const push = lerp(f, [T.ballRush, T.peak], [1, 0.95], Easing.in(Easing.quad)) *
      lerp(f, [T.peak, T.peak + 22], [1, 1 / 0.95], Easing.out(Easing.back(2)));
    const s = Math.max(0.0001, (0.12 + 0.88 * p) * push);
    const dx = (1 - lin) * (256 - L.cx) * 0.9;
    const dy = (1 - lin) * (282 - L.cy) * 0.9;
    const rot = (1 - lin) * (i % 2 ? 28 : -28);
    return (
      <path
        key={i}
        d={L.d}
        fill={L.fill}
        opacity={Math.min(1, lin * 2.5)}
        style={{
          transformBox: 'fill-box',
          transformOrigin: 'center',
          transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${s})`,
          filter: lin < 0.98 ? `blur(${(1 - lin) * 10}px)` : undefined,
        }}
      />
    );
  });

  // Текст по колу: літера за літерою, виїжджає зсередини назовні
  const arcGlyphs = [...E.top, ...E.bottom.slice().reverse()].map((g, i) => {
    const start = T.arcText + i * 1.1;
    const p = spring({ frame: f - start, fps, config: { damping: 16, stiffness: 140 } });
    if (p <= 0.001) return null;
    const a = (g.ang * Math.PI) / 180;
    const off = (1 - p) * -26;
    return (
      <path
        key={'a' + i}
        d={g.d}
        fill={W}
        opacity={Math.min(1, p * 1.6)}
        transform={`translate(${g.x + Math.cos(a) * off} ${g.y + Math.sin(a) * off}) rotate(${g.rot + (1 - p) * 20})`}
      />
    );
  });

  const dot = (i) => spring({ frame: f - (T.dots + i * 5), fps, config: { damping: 10, stiffness: 180 } });

  // Хвиля від емблеми
  const sp = lerp(f, [T.shock, T.shock + 40], [0, 1], Easing.out(Easing.cubic));

  // Відблиск по літерах
  const sweepX = lerp(f, [T.sweep, T.sweep + 34], [-160, 640], Easing.inOut(Easing.quad));

  return (
    <AbsoluteFill>
      <svg width={W_FULL} height={H_FULL} viewBox={`0 0 ${W_FULL} ${H_FULL}`}>
        <defs>
          <filter id="ts" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#000" floodOpacity=".75" />
          </filter>
          <clipPath id="lettersClip">
            {[...E.uc, ...E.rl].map((L, i) => (
              <path key={i} d={L.d} />
            ))}
          </clipPath>
          <linearGradient id="sweep" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform={camTransform(c)}>
          {/* чорне кільце під білим — з доопрацьованого PSD */}
          <DrawRing r={154.6} width={7.6} color="#000" from={T.whiteRing} dur={30} />
          <DrawRing r={160} width={8} color={W} from={T.whiteRing} dur={30} />
          <DrawRing r={236} width={10} color={Y} from={T.yellowRing} dur={32} reverse />
          {sp > 0 && sp < 1 && (
            <circle cx={256} cy={256} r={236 + sp * 200} fill="none" stroke={Y} strokeWidth={10 * (1 - sp)} opacity={0.8 * (1 - sp)} />
          )}
          {arcGlyphs}
          {[-1, 1].map((s, i) => (
            <circle key={i} cx={256 + s * 200} cy={256} r={6 * Math.max(0, dot(i))} fill={Y} />
          ))}
          <g filter="url(#ts)">{letters}</g>
          {f >= T.sweep && f <= T.sweep + 34 && (
            <g clipPath="url(#lettersClip)">
              <rect x={sweepX} y={150} width={110} height={260} fill="url(#sweep)" transform={`skewX(-20)`} opacity={0.7} />
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// bg — колір тла; glow — жовте сяйво за емблемою (вимкнене для хромакею)
export const Intro = ({ bg = '#000', glow = true }) => (
  <AbsoluteFill style={{ background: bg }}>
    <Background bg={bg} glowOn={glow} />
    <EmblemBack />
    <CameraMotionBlur samples={8} shutterAngle={200}>
      <Ball />
    </CameraMotionBlur>
    <EmblemFront />
  </AbsoluteFill>
);
