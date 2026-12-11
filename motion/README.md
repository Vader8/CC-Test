# UC RL — моушн-інтро лого

Анімація на [Remotion](https://www.remotion.dev/): літери UC RL вилітають із глибини,
м'яч закручується й наближається, потім усе збирається в емблему.
1920×1080, 60 fps, 4 с. Фінальний кадр відповідає `../brand/UCRL-emblem-final.psd`.
Готові відео: `../brand/ucrl-intro.mp4` (на чорному) і `../brand/ucrl-intro-greenscreen.mp4` (хромакей #00FF00).

```bash
npm install
npm run studio         # редактор з таймлайном у браузері
npm run render         # рендер у out/ucrl-intro.mp4
npm run render:green   # версія на зеленому для хромакею
```

- Таймінги всіх етапів — об'єкт `T` на початку `src/Intro.jsx`.
- Картинка м'яча — `public/ball.png`; внутрішня тінь з PSD — `public/ball-vignette.png`.
- Контури літер генерує `node scripts/gen-emblem.js` (шрифт Unbounded, OFL).
- Remotion безкоштовний для приватних осіб і команд до 3 людей; для більших компаній потрібна ліцензія.
