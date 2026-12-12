# UC RL — моушн-графіка

Проєкт на [Remotion](https://www.remotion.dev/): інтро лого і стінгер-перехід. 1920×1080, 60 fps.

```bash
npm install
npm run studio         # редактор з таймлайном у браузері
```

## Інтро лого (`src/Intro.jsx`)

Літери UC RL вилітають із глибини, м'яч закручується й наближається, потім усе збирається в емблему. 4 с.
Фінальний кадр відповідає `../brand/UCRL-emblem-final.psd`.
Готові відео: `../brand/ucrl-intro.mp4` (на чорному) і `../brand/ucrl-intro-greenscreen.mp4` (хромакей #00FF00).

```bash
npm run render         # рендер у out/ucrl-intro.mp4
npm run render:green   # версія на зеленому для хромакею
```

- Таймінги всіх етапів — об'єкт `T` на початку `src/Intro.jsx`.

## Стінгер-перехід (`src/Stinger.jsx`)

1.67 с (100 кадрів), прозорий фон, зі звуком. М'яч на бусті прошиває кадр по діагоналі, його слід
(жовтий, кремовий, чорний) розширюється й закриває екран → у центр врізається емблема: ударна хвиля,
світло біжить по гекс-підлозі арени, анаморфний блік, іскри → кадр розсікає лінія → шари розходяться,
емблема пролітає крізь камеру → відкривається нова сцена.

**Точка переходу: 567 мс** (кадр 34) — з цього моменту екран повністю закритий, тут міняється сцена.

Готові файли в `../brand/`:
- `ucrl-stinger.webm` — VP9 з альфа-каналом і звуком, для OBS / Streamlabs;
- `ucrl-stinger-greenscreen.mp4` — на зеленому #00FF00, для монтажу з хромакеєм;
- `ucrl-stinger-preview.mp4` — демонстрація: сцена A → перехід → сцена B.

ProRes 4444 з альфою (для DaVinci Resolve / Premiere) важить багато, тому в репозиторій не входить —
рендериться командою нижче.

```bash
npm run audio:setup             # один раз: Python-оточення .venv з NumPy, SciPy, Pedalboard
npm run audio:stinger           # саунд-дизайн → public/stinger.wav
npm run render:stinger          # out/ucrl-stinger.webm (прозорий)
npm run render:stinger-prores   # out/ucrl-stinger-alpha.mov (ProRes 4444, прозорий)
npm run render:stinger-green    # out/ucrl-stinger-greenscreen.mp4
npm run render:stinger-preview  # out/ucrl-stinger-preview.mp4
```

### Звук

`scripts/gen-stinger-audio.py` — тональний саунд-дизайн на NumPy + SciPy + [Pedalboard](https://github.com/spotify/pedalboard)
(Spotify, GPLv3 — на згенеровані звуки ліцензія не поширюється). Шари: рев бусту з ефектом Доплера,
«вдих» (зворотний реверб акорду + райзер), удар (саб-гул, панч, модальний «дзвін» м'яча, акорд ре-мінор
з насиченням і ревербом), металевий «шінг» розсічення, низьке «вжух» вильоту; мастер — компресор, лімітер.
Шуму майже немає: енергія вище 4 кГц ≈ 0.2 %.

### OBS

Налаштування сцени → Переходи → «+» → **Стінгер (Stinger)** → файл `ucrl-stinger.webm`,
тип точки переходу «Час», **567 мс**. Звук — «Моніторинг і вивід» або лише вивід, на смак.

### Зміни

- Таймінги — об'єкт `T` у `src/Stinger.jsx`; якщо міняєш удар чи розсічення, онови `T_IMPACT`,
  `T_SLASH`, `T_OUT` у `scripts/gen-stinger-audio.py` і перегенеруй звук.
- `STINGER_CUT` — кадр точки переходу (його ж використовує прев'ю).
- Прев'ю-сцени — `src/Preview.jsx` (шрифти Unbounded і Onest лежать у `public/fonts`, OFL).

## Спільне

- Картинка м'яча — `public/ball.png`; внутрішня тінь з PSD — `public/ball-vignette.png`.
- Контури літер і написів емблеми генерує `node scripts/gen-emblem.js` (шрифт Unbounded, OFL).
- У цьому середовищі рендер потребує локального Chromium: додай
  `-- --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Remotion безкоштовний для приватних осіб і команд до 3 людей; для більших компаній потрібна ліцензія.
