/* UC RL — жива емблема на першому екрані.
   Інтро повторює моушн-відео (motion/): літери вилітають, м'яч закручується й наближається,
   «камера» відкочується, кільця малюються. Після інтро емблема лишається на першому екрані,
   а під час прокрутки влітає в навігацію. Клік по ній «б'є» по м'ячу. */
(function () {
  const G = window.gsap;
  const root = document.documentElement;
  const svg = document.getElementById('emblem');
  const api = { live: false, onTop: null };
  window.UCEmblem = api;
  if (!svg || !G || !root.classList.contains('motion')) return;

  const $ = s => svg.querySelector(s);
  const $$ = s => Array.from(svg.querySelectorAll(s));
  const P = {
    letters: $$('.em-letter'), lettersG: $('.em-letters'), glyphs: $$('.em-glyph'), dots: $$('.em-dot'),
    disc: $('.em-disc'), grey: $('.em-grey'), ball: $('.em-ball'), ballScale: $('.em-ball__scale'),
    ballImg: $('.em-ball__img'), dark: $('.em-ball__dark'),
    yellow: $('.em-ring--yellow'), white: $('.em-ring--white'), black: $('.em-ring--black'),
    shock: $('.em-shock'), sweep: $('.em-sweep__bar')
  };
  const crest = document.getElementById('crest');
  const cam = document.getElementById('crestCam');
  const tilt = document.getElementById('crestTilt');
  const slot = document.getElementById('crestSlot');
  const navLogo = document.getElementById('navLogo');

  // Емблема переходить у фіксований шар над сторінкою, щоб могти влетіти в навігацію
  document.body.appendChild(crest);
  crest.classList.add('is-live');
  api.live = true;

  let home = 0;
  function measure() {
    home = slot.getBoundingClientRect().width;
    crest.style.width = crest.style.height = home + 'px';
  }

  /* ---------- Стикування в навігацію ---------- */
  const dock = { p: 0 };
  // Розмір зменшується швидше, ніж емблема долітає: у польоті вона не закриває навігацію
  const posEase = G.parseEase('power2.inOut');
  const sizeEase = G.parseEase('power2.out');
  const lerp = (a, b, t) => a + (b - a) * t;
  function render() {
    const t = posEase(dock.p);
    root.style.setProperty('--dock', t.toFixed(4));
    const a = slot.getBoundingClientRect();
    const b = navLogo.getBoundingClientRect();
    const size = lerp(a.width, b.height, sizeEase(dock.p));
    const cx = lerp(a.left + a.width / 2, b.left + b.width / 2, t);
    const cy = lerp(a.top + a.height / 2, b.top + b.height / 2, t);
    crest.style.transform = 'translate(' + (cx - size / 2) + 'px,' + (cy - size / 2) + 'px) scale(' + (size / home) + ')';
    crest.classList.toggle('is-home', t < 0.02);
    crest.classList.toggle('is-docked', t > 0.98);
  }
  G.registerPlugin(window.ScrollTrigger);
  G.to(dock, {
    p: 1, ease: 'none', onUpdate: render,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: () => '+=' + innerHeight * 0.5, scrub: 0.5, invalidateOnRefresh: true }
  });

  /* ---------- «Камера» інтро ---------- */
  const camS = { k: 1, c: 0, fy: 256, sx: 0, sy: 0 };
  function renderCam() {
    const a = slot.getBoundingClientRect();
    const u = a.width / 512;
    const dx = (innerWidth / 2 - (a.left + a.width / 2)) * camS.c;
    const dy = (innerHeight / 2 - (a.top + a.height / 2)) * camS.c + (256 - camS.fy) * u * camS.k;
    cam.style.transform = 'translate(' + (dx + camS.sx) + 'px,' + (dy + camS.sy) + 'px) scale(' + camS.k + ')';
  }

  function refresh() { measure(); render(); renderCam(); }
  new ResizeObserver(refresh).observe(slot);
  addEventListener('resize', refresh);
  addEventListener('scroll', render, { passive: true });
  refresh();

  /* ---------- Кільця, що «малюються» ---------- */
  const ringLen = el => 2 * Math.PI * parseFloat(el.getAttribute('r'));
  function ringsFrom() {
    [P.black, P.white].forEach(el => {
      const l = ringLen(el);
      el.setAttribute('stroke-dasharray', l);
      G.set(el, { attr: { 'stroke-dashoffset': l, transform: 'rotate(-90 256 256)' } });
    });
    const l = ringLen(P.yellow);
    P.yellow.setAttribute('stroke-dasharray', l);
    G.set(P.yellow, { attr: { 'stroke-dashoffset': -l, transform: 'rotate(90 256 256)' } });
  }
  function ringsClean() {
    [P.black, P.white, P.yellow].forEach(el => ['stroke-dasharray', 'stroke-dashoffset', 'transform'].forEach(a => el.removeAttribute(a)));
  }

  /* ---------- Інтро ---------- */
  // Таймінги в секундах — ті самі, що в motion/src/Intro.jsx (кадри / 60)
  function intro() {
    api.interactive = false;
    measure();
    const kStart = Math.max(1, Math.min(innerHeight * 1.09, innerWidth * 2) / home);
    Object.assign(camS, { k: kStart, c: 1, fy: 282, sx: 0, sy: 0 });
    G.set(tilt, { rotationX: 0, rotationY: 0 });

    // Початковий стан
    G.set(P.letters, { opacity: 0 });
    G.set(P.lettersG, { scale: 1, svgOrigin: '256 282' });
    G.set(P.ballScale, { scale: 0, svgOrigin: '256 256' });
    G.set(P.ballImg, { rotation: -900, svgOrigin: '256 256' });
    G.set(P.ball, { opacity: 0 });
    G.set(P.dark, { opacity: 0.2025 });
    G.set(P.disc, { opacity: 0, scale: 0.85, svgOrigin: '256 256' });
    G.set(P.grey, { opacity: 0, scale: 0.9, svgOrigin: '256 256' });
    G.set(P.glyphs, { opacity: 0 });
    G.set(P.dots, { scale: 0, transformOrigin: '50% 50%' });
    G.set(P.shock, { opacity: 0 });
    G.set(P.sweep, { opacity: 0, attr: { x: -160 } });
    ringsFrom();
    renderCam();

    const tl = G.timeline({ paused: true, onUpdate: renderCam });

    // Літери UC RL вилітають з глибини по черзі
    P.letters.forEach((el, i) => {
      const bb = el.getBBox();
      const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
      const at = 0.067 + i * 0.083;
      G.set(el, { transformOrigin: '50% 50%', x: (256 - cx) * 0.9, y: (282 - cy) * 0.9, rotation: i % 2 ? 28 : -28, scale: 0.12, filter: 'blur(10px)' });
      tl.to(el, { opacity: 1, duration: 0.25, ease: 'power1.out' }, at)
        .to(el, { x: 0, y: 0, rotation: 0, duration: 0.75, ease: 'power3.out' }, at)
        .to(el, { scale: 1, duration: 0.8, ease: 'back.out(1.7)' }, at)
        .to(el, { filter: 'blur(0px)', duration: 0.55, ease: 'power2.out' }, at);
    });

    tl
      // М'яч з'являється за літерами, закручується й наближається
      .to(P.ball, { opacity: 1, duration: 0.17, ease: 'none' }, 0.433)
      .to(P.ballScale, { scale: 0.42, duration: 0.4, ease: 'power2.out' }, 0.433)
      .to(P.ballScale, { scale: 1.08, duration: 0.6, ease: 'power1.in' }, 0.833)
      .to(P.ballScale, { scale: 1, duration: 0.433, ease: 'power2.out' }, 1.433)
      .to(P.ballImg, { rotation: 0, duration: 1.433, ease: 'power2.out' }, 0.433)
      // Літери трохи «відступають», поки м'яч летить, і повертаються з поштовхом
      .to(P.lettersG, { scale: 0.95, duration: 0.6, ease: 'power1.in' }, 0.833)
      .to(P.lettersG, { scale: 1, duration: 0.37, ease: 'back.out(2)' }, 1.433)
      .to(camS, { keyframes: { sx: [0, 6, -5, 3, -1.5, 0], sy: [0, -4, 4, -2, 1, 0] }, duration: 0.35, ease: 'none' }, 1.433)
      // Камера відкочується до емблеми на першому екрані
      .to(camS, { k: 1, c: 0, fy: 256, duration: 0.733, ease: 'power3.inOut' }, 1.4)
      .to(P.ball, { opacity: 0.35, duration: 0.667, ease: 'power2.inOut' }, 1.467)
      .to(P.dark, { opacity: 0, duration: 0.667, ease: 'power2.inOut' }, 1.467)
      .to(P.disc, { opacity: 1, scale: 1, duration: 0.567, ease: 'power2.out' }, 1.567)
      .to(P.grey, { opacity: 1, scale: 1, duration: 0.433, ease: 'power2.out' }, 1.567)
      // Кільця назустріч одне одному
      .to([P.black, P.white], { attr: { 'stroke-dashoffset': 0 }, duration: 0.5, ease: 'power3.inOut' }, 1.667)
      .to(P.yellow, { attr: { 'stroke-dashoffset': 0 }, duration: 0.533, ease: 'power3.inOut' }, 1.767);

    // Текст по колу — по літері, зсередини назовні
    P.glyphs.forEach((g, i) => {
      const top = g.dataset.side === 't';
      tl.fromTo(g, { opacity: 0, y: top ? 26 : -26, rotation: 20, transformOrigin: '50% 50%' },
        { opacity: 1, y: 0, rotation: 0, duration: 0.5, ease: 'back.out(1.3)' }, 1.9 + i * 0.0183);
    });

    tl
      .fromTo(P.shock, { opacity: 0.8, attr: { r: 236, 'stroke-width': 10 } }, { opacity: 0, attr: { r: 436, 'stroke-width': 0 }, duration: 0.667, ease: 'power3.out', immediateRender: false }, 2.233)
      .to(P.dots, { scale: 1, duration: 0.5, ease: 'back.out(2.6)', stagger: 0.083 }, 2.333)
      // Відблиск по літерах
      .set(P.sweep, { opacity: 0.7 }, 2.667)
      .fromTo(P.sweep, { attr: { x: -160 } }, { attr: { x: 640 }, duration: 0.567, ease: 'power1.inOut', immediateRender: false }, 2.667)
      .set(P.sweep, { opacity: 0 })
      .call(() => {
        G.set(P.letters, { clearProps: 'filter' });
        ringsClean();
      });
    return tl;
  }
  api.intro = intro;
  api.ready = () => { api.interactive = true; Object.assign(camS, { k: 1, c: 0, fy: 256, sx: 0, sy: 0 }); renderCam(); };

  /* ---------- Нахил за курсором ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    G.set(tilt, { transformPerspective: 1100 });
    const rx = G.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = G.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    addEventListener('pointermove', e => {
      if (!api.interactive || !crest.classList.contains('is-home')) { rx(0); ry(0); return; }
      const a = slot.getBoundingClientRect();
      ry(((e.clientX - (a.left + a.width / 2)) / innerWidth) * 18);
      rx(-((e.clientY - (a.top + a.height / 2)) / innerHeight) * 16);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  /* ---------- Клік: удар по м'ячу або повернення нагору ---------- */
  function kick() {
    G.timeline()
      .to(P.ballImg, { rotation: '+=540', svgOrigin: '256 256', duration: 1.6, ease: 'power3.out' }, 0)
      .to(P.ball, { keyframes: [{ opacity: 0.8, duration: 0.12, ease: 'power2.out' }, { opacity: 0.35, duration: 1.1, ease: 'power2.inOut' }] }, 0)
      .to(P.lettersG, { keyframes: [{ scale: 1.05, duration: 0.12, ease: 'power2.out' }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }], svgOrigin: '256 282' }, 0)
      .fromTo(P.shock, { opacity: 0.7, attr: { r: 160, 'stroke-width': 8 } }, { opacity: 0, attr: { r: 320, 'stroke-width': 0 }, duration: 0.8, ease: 'power3.out' }, 0);
  }
  crest.addEventListener('click', () => {
    if (crest.classList.contains('is-docked')) { if (api.onTop) api.onTop(); return; }
    if (api.interactive && crest.classList.contains('is-home')) kick();
  });
})();
