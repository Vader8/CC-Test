import { Composition } from 'remotion';
import { Intro, DURATION } from './Intro';

const common = { component: Intro, durationInFrames: DURATION, fps: 60, width: 1920, height: 1080 };

export const Root = () => (
  <>
    <Composition id="UCRLIntro" {...common} defaultProps={{ bg: '#000', glow: true }} />
    {/* Хромакей для DaVinci: чистий зелений, без сяйва на тлі */}
    <Composition id="UCRLIntroGreen" {...common} defaultProps={{ bg: '#00FF00', glow: false }} />
  </>
);
