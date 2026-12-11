# UC RL — моушн-інтро лого

Анімація на [Remotion](https://www.remotion.dev/): літери UC RL вилітають із глибини,
м'яч закручується й наближається, потім усе збирається в емблему.
1920×1080, 60 fps, 4 с. Фінальний кадр відповідає `../brand/UCRL-emblem-2d-c1.psd`. Готове відео: `../brand/ucrl-intro.mp4`.

```bash
npm install
npm run studio   # редактор з таймлайном у браузері
npm run render   # рендер у out/ucrl-intro.mp4
```

- Таймінги всіх етапів — об'єкт `T` на початку `src/Intro.jsx`.
- Картинка м'яча — `public/ball.png`; затемнення й внутрішня тінь з PSD — `public/ball-shade.png`.
- Контури літер генерує `node scripts/gen-emblem.js` (шрифт Unbounded, OFL).
- Remotion безкоштовний для приватних осіб і команд до 3 людей; для більших компаній потрібна ліцензія.
