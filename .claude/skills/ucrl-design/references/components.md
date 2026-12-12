# Компоненти UC RL — готові фрагменти

Зміст: 1. Базові стилі · 2. Кнопки · 3. Навігація · 4. Заголовки секцій · 5. Картка з підсвіткою за курсором · 6. Жовта «головна» картка · 7. Чип-посилання · 8. Копіювання + тост · 9. Картка команди · 10. Рядок-подія · 11. Кроки · 12. CTA-плашка · 13. Панель Discord · 14. Футер · 15. Брейкпоінти

Усі фрагменти спираються на токени з `css/style.css` (`--arena`, `--boost`, `--chalk`, `--mist`, `--line`, `--display`, `--body`, `--ease`, шкала `--t-*`). Перед копіюванням глянь, чи компонент уже є в `style.css`/`links.css` — краще перевикористати клас, ніж дублювати.

## 1. Базові стилі

```css
body { margin: 0; font-family: var(--body); font-size: var(--t-base); line-height: 1.55; color: var(--chalk); background: var(--arena); overflow-x: hidden; }
::selection { background: var(--boost); color: var(--arena); }
:focus-visible { outline: 3px solid var(--boost); outline-offset: 3px; }
.wrap { width: min(var(--wrap), 100% - 2 * var(--gut)); margin-inline: auto; }
.skip-link { position: absolute; left: 1rem; top: -4rem; z-index: 100; padding: .6rem 1rem; background: var(--boost); color: var(--arena); font-weight: 700; }
.skip-link:focus { top: 1rem; }
```

Кожна сторінка починається з `<a class="skip-link" href="#main">Перейти до змісту</a>`.

## 2. Кнопки

```css
.btn {
  --bg: var(--chalk); --fg: var(--arena);
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 3.25rem; padding: .8rem 1.8rem; border-radius: 999px;
  font-family: var(--display); font-weight: 700; font-size: var(--t-sm); letter-spacing: .01em;
  text-decoration: none; color: var(--fg); background: var(--bg); border: 0; cursor: pointer;
  transition: transform .5s var(--ease), background-color .3s ease, color .3s ease, box-shadow .3s ease;
}
.btn:hover { transform: translateY(-3px); }
.btn:active { transform: translateY(0) scale(.97); transition-duration: .15s; }
.btn--boost { --bg: var(--boost); --fg: var(--arena); }
.btn--boost:hover { --bg: #FFE173; box-shadow: 0 12px 30px -10px rgba(255, 210, 63, .6); }
.btn--ghost { --bg: rgba(255,255,255,.06); --fg: var(--chalk); box-shadow: inset 0 0 0 1px rgba(255,255,255,.25); }
.btn--ghost:hover { --bg: rgba(255,255,255,.12); }
.btn--large { min-height: 4rem; padding: 1rem 2.4rem; font-size: var(--t-base); }
```

Пара дій: головна `btn--boost` + другорядна `btn--ghost` у контейнері `display:flex; flex-wrap:wrap; gap:.7–.8rem`. Зовнішні посилання — `target="_blank" rel="noopener"`.

## 3. Навігація-капсула

```html
<header class="nav" id="nav">
  <div class="nav__pill">
    <a class="nav__logo" href="index.html" aria-label="UC RL, на головну"><img class="nav__mark" src="favicon.svg" alt="" width="34" height="34"></a>
    <nav class="nav__links" aria-label="Розділи">
      <a href="index.html#discord">Discord</a>
      <a href="index.html#slpk">SLPK</a>
      <a href="index.html#events">Івенти</a>
      <a href="index.html#team">Команда</a>
      <a class="nav__links-page" href="links.html"><span>Посилання</span></a>
    </nav>
    <a class="nav__cta" data-discord href="#">Приєднатися</a>
  </div>
</header>
```

- На головній є ще `#navMarker` (жовта капсула, що їздить під активним пунктом) і `#navProgress` (смужка прогресу) — їх рухає `main.js`.
- На окремих сторінках активний пункт: `aria-current="page"` → жовтий фон (стиль уже в `style.css`).
- На головній логотип з'являється, коли жива емблема «влітає» в навігацію (`--dock`); на сторінці без емблеми поверни його: `.page-x .nav__logo { width: var(--mark); margin: -.2rem .55rem -.2rem -.55rem } .page-x .nav__mark { display:block }`.
- Капсула має `overflow:hidden` — якщо пунктів забагато, вони обріжуться без помилки. Тому кожен новий пункт перевіряй на 360/375/390px (скрипт `check-site.js` це робить).

## 4. Заголовки секцій

```html
<section class="section events" id="events" aria-labelledby="eventsTitle">
  <div class="wrap">
    <h2 class="h2" id="eventsTitle">Окрім ліги</h2>
    <p class="lead">Не все вирішує рейтинг. Ось що ще відбувається на сервері.</p>
    …
  </div>
</section>
```

Варіант із номером (сторінка посилань):

```css
.lk-block__title { display: flex; align-items: baseline; gap: .9rem; font-family: var(--display); font-weight: 700; font-size: var(--t-lg); }
.lk-block__title span { font-size: .8125rem; color: var(--boost); letter-spacing: .1em; }
```
```html
<h2 class="lk-block__title"><span>01</span>Наші канали</h2>
```

Кікер над великим заголовком: Unbounded 700, `.8125rem`, `letter-spacing: .16em`, uppercase, `color: var(--boost)`.

## 5. Картка з підсвіткою за курсором

```css
.card {
  --mx: 50%; --my: 50%;
  position: relative; isolation: isolate; border-radius: 24px;
  background: #0C0C0C; box-shadow: inset 0 0 0 1px var(--line);
  transition: transform .6s var(--ease), box-shadow .4s ease;
}
.card::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none;
  background: radial-gradient(22rem circle at var(--mx) var(--my), rgba(255,210,63,.16), transparent 60%);
  opacity: 0; transition: opacity .4s ease;
}
.card:hover::before { opacity: 1; }
.card:hover { transform: translateY(-4px); box-shadow: inset 0 0 0 1px rgba(255,210,63,.45), 0 30px 60px -30px rgba(0,0,0,.9); }
```
```js
document.querySelectorAll('.card').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
});
```

Усередині: іконка 2.4–2.8rem (`--chalk`, на hover `--boost` + `scale(1.08) rotate(-6deg)`), назва Unbounded 700, підпис `--mist` `--t-sm`, стрілка ↗ у правому верхньому куті (на hover зсувається на 3px вгору-вправо). Уся картка — одне посилання (`display:grid; height:100%`), додаткові кнопки — поза `<a>`, абсолютно позиціоновані.

## 6. Жовта «головна» картка

Одна на блок (Discord серед соцмереж, поточний сезон S5):

```css
.card--hot { background: var(--boost); color: var(--arena); box-shadow: none; }
.card--hot::before { background: radial-gradient(20rem circle at var(--mx) var(--my), rgba(255,255,255,.45), transparent 60%); }
.card--hot .note { color: rgba(0,0,0,.66); }
.card--hot:hover { box-shadow: 0 30px 60px -24px rgba(255,210,63,.55); }
```

Гігантська напівпрозора цифра/текст на фоні (`color: rgba(0,0,0,.09)`, Unbounded 900, `clamp(9rem, 17vw, 15rem)`), на темних картках — контурна (`color: transparent; -webkit-text-stroke: 2px rgba(255,255,255,.14)`, на hover обводка жовтіє й цифра трохи повертається). Статус «наживо» — зелена точка з пульсом.

## 7. Чип-посилання

```css
.lk-chip {
  display: inline-flex; align-items: center; gap: .55rem; min-height: 2.9rem; padding: .55rem 1.1rem .55rem .85rem;
  border-radius: 999px; text-decoration: none; color: var(--chalk); font-weight: 700; font-size: var(--t-sm);
  background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16);
  transition: background-color .25s ease, color .25s ease, transform .5s var(--ease);
}
.lk-chip svg { width: 1.2rem; height: 1.2rem; }
.lk-chip span { font-weight: 400; color: var(--mist); }   /* @handle, ховається на ≤520px */
.lk-chip:hover { background: var(--boost); color: var(--arena); transform: translateY(-2px); }
```

Іконки брендів — SVG-символи `<symbol id="i-youtube|i-telegram|i-discord">` (шляхи з Simple Icons, `fill="currentColor"`), підключення `<svg><use href="#i-youtube"/></svg>`.

## 8. Копіювання + тост

Кругла кнопка 2.6rem у правому нижньому куті картки (`data-copy="URL"`, `aria-label="Скопіювати …"`), hover — жовта, успіх — зелена `#3BD671` на 1.2s. Тост: фіксована біла капсула знизу по центру, `role="status" aria-live="polite"`, текст «Посилання скопійовано». Копіювання: `navigator.clipboard.writeText`, запасний варіант — прихована `textarea` + `execCommand('copy')` (у вбудованому перегляді clipboard API буває заблокований). Готова реалізація — `js/links.js`.

## 9. Картка команди (`.player`)

- Рівні: `--t0` голова (ширша, аватар 6.4rem), `--t1` головний адмін — акцент `--boost`; інші — акцент `--chalk`.
- Штриховка зверху: `repeating-linear-gradient(-55deg, var(--accent) 0 22px, transparent 22px 34px)`, `opacity:.14`, маска-градієнт донизу.
- Аватар: коло, `box-shadow: 0 0 0 4px var(--arena), 0 0 0 6px var(--accent)`; фото — квадратна WebP 320px у `img/team/`, обличчя по центру (кропай по рамці голови, а не по всьому фото); без фото — ініціали Unbounded 900.
- Після імені — `@нік` (`--mist`), роль (колір акценту), опис, блик `.player__shine` за курсором, 3D-нахил ±14°/12° лише для `(hover: hover) and (pointer: fine)`.

## 10. Рядок-подія

Сітка з 3 колонок (назва Unbounded `--t-lg` · коли (`--boost`) · опис `--mist`), роздільники `--line`, на hover під рядком «доїжджає» жовта лінія 2px (`transform: scaleX(0→1)`, `transform-origin:left`). На ≤860px — одна колонка.

## 11. Кроки

`counter()` з великою жовтою цифрою Unbounded 900, жовта лінія 2px зверху кожного кроку, 3 колонки → 1 на ≤860px.

## 12. CTA-плашка

```css
.join__cta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2rem; padding: clamp(2rem, 5vw, 4rem); background: var(--boost); border-radius: 28px; }
.join__big { font-family: var(--display); font-weight: 900; font-size: clamp(2.4rem, 6.5vw, 5.4rem); line-height: .95; letter-spacing: -.03em; color: var(--arena); }
```
Кнопка всередині — темна (чорний фон, жовтий/білий текст).

## 13. Панель Discord

Темна панель `#0A0A0A`, радіус 22px, легкий поворот `rotate(1.5deg)` і паралакс на десктопі. Шапка: жовтий бейдж «UC», назва, підзаголовок. Категорії — `<details open>` з `<summary class="server__group">` (uppercase, `--mist`, шеврон, що повертається). Канал: іконка-маска за типом (`text` — #, `forum` — бульбашки, `rules` — галочка, `voice` — динамік), справжнє емодзі каналу, назва, підпис (ховається на ≤520px) або ліміт голосового `0/N`. Дані — `discord.categories` у `data.js`.

## 14. Футер

```html
<footer class="footer"><div class="wrap footer__inner">
  <p><strong>UC RL</strong>, Ukrainian Community of Rocket League</p>
  <ul class="footer__social" aria-label="Ми в мережі">…круглі кнопки YouTube/Telegram/Discord + «Усі посилання»…</ul>
  <p class="footer__note">Неофіційний фанатський сайт. Rocket League є торговою маркою Psyonix LLC.</p>
</div></footer>
```

Примітку про Psyonix не прибирай.

## 15. Брейкпоінти

`960px` (сітки карток → 1 колонка), `900px` (ховається CTA в навігації), `860px` (двоколонкові макети → одна колонка, SLPK без горизонтальної сцени), `700px`, `640px` (компактна навігація, менший hero), `520px` (ховаються другорядні підписи), `380px` (найщільніша навігація). Висота теж важлива: hero-заголовок масштабується за `min(4.6vw, 7.4vh)`, щоб короткі ноутбуки (1280×680) не ламали перший екран.
