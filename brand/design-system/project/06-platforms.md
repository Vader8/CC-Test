# Платформи

Готові файли — у групах **YouTube, Twitch, Stream, Discord, Telegram, Social, Avatars, Wallpapers**. Файли з позначкою `-guides` — ті самі макети з безпечними зонами, їх не завантажуй на платформу. `example` — приклади з умовним текстом: змінюй текст у `tools/brand-kit/assets.js` і перегенеровуй (розділ «Файли й генератори»).

## Розміри

| Платформа | Що | Файл | Розмір | Примітка |
| --- | --- | --- | --- | --- |
| YouTube | Банер каналу | youtube-banner | 2560 × 1440 | безпечна зона 1546 × 423 по центру |
| YouTube | Аватар | youtube-avatar | 800 × 800 | показується колом |
| YouTube | Водяний знак | youtube-watermark | 150 × 150 | прозорий, моно-білий |
| YouTube | Превʼю | thumbnail-* | 1280 × 720 | `bg-dark`/`bg-yellow` — чисті фони |
| YouTube | Кінцева заставка | end-screen | 1920 × 1080 | 2 відео 640 × 360 справа, підписка ⌀ 290 зліва |
| Twitch | Офлайн-екран | twitch-offline | 1920 × 1080 | |
| Twitch | Банер профілю | twitch-profile-banner | 1200 × 480 | |
| Twitch | Плашки панелей | panel-*, panel-*-boost, panel-blank | 640 × 200 (2× від 320 × 100) | Про нас, Discord, YouTube, Telegram, SLPK, Правила, Розклад, Посилання, Донат; кути прозорі |
| Стрім | Сцени | scene-starting / break / ending | 1920 × 1080 | для OBS як Image |
| Стрім | Оверлей гри | overlay-gameplay | 1920 × 1080 | прозорий; камера 480 × 270 зліва внизу |
| Стрім | Плашка з ніком | lower-third | 1920 × 1080 | прозора, текст-заглушка |
| Discord | Іконка сервера | discord-server-icon | 512 × 512 | |
| Discord | Банер сервера | discord-server-banner | 960 × 540 | потрібен буст сервера 2 рівня |
| Discord | Фон запрошення | discord-invite-splash | 1920 × 1080 | центр перекриває картка запрошення |
| Discord | Шапки каналів | header-news / slpk / events / rules | 1600 × 400 | для оголошень і ембедів |
| Telegram | Аватар | telegram-avatar-slpk / -ucrl | 640 × 640 | канал SLPK — жовтий аватар |
| Telegram | Обкладинки постів | telegram-cover-news / -slpk | 1280 × 720 | |
| Instagram | Пост | post-square | 1080 × 1080 | |
| Instagram | Пост 4:5 | post-portrait-slpk | 1080 × 1350 | |
| Instagram / TikTok / Shorts | Сторіз, обкладинка | story | 1080 × 1920 | верх 250 px і низ 340 px — під інтерфейс |
| X | Шапка | x-header | 1500 × 500 | лівий нижній кут перекриває аватар |
| Усі | Аватари | avatar-ucrl / -emblem / -slpk | 1024 × 1024 | |
| Усі | Шпалери | wallpaper-desktop / -phone | 2560 × 1440 / 1170 × 2532 | |

## Порядок вибору знака

- Кругла іконка до 160 px (YouTube, Discord, Telegram, Twitch) — **компактний знак** (`avatar-ucrl`).
- Великі аватари, де видно деталі (сторінка спільноти, мерч) — **повна емблема** (`avatar-ucrl-emblem`).
- Усе про лігу — **SLPK**-аватар.

## Превʼю відео

- Зліва вгорі — контекст (SLPK + етап), велике слово до 3 рядків, знак UC RL у кутку.
- Жовтий фон — події й стріми; темний — хайлайти й матчі; поділ навпіл — «команда vs команда».
- Не більше 4–5 слів, текст читається на 160 px завширшки.
