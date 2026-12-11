/* UC RL — рендер даних, інтро та анімації прокрутки */
(function () {
  const D = window.UCRL || {};
  const G = window.gsap;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  // Маленький помічник: створює елемент і безпечно ставить текст
  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  /* ---------- Discord ---------- */
  const discord = D.discord || {};
  $$('[data-discord]').forEach(a => {
    a.href = discord.invite || '#';
    a.target = '_blank';
    a.rel = 'noopener';
  });

  const chanRoot = $('#serverChannels');
  (discord.categories || []).forEach(cat => {
    const group = h('details', 'server__cat');
    group.open = true;
    const sum = h('summary', 'server__group', cat.title);
    const list = h('ul', 'server__list');
    (cat.channels || []).forEach(c => {
      const li = h('li', 'server__item server__item--' + (c.type || 'text'));
      const name = h('span', 'server__chan');
      if (c.emoji) name.append(h('span', 'server__emoji', c.emoji));
      name.append(document.createTextNode(c.name));
      li.append(h('span', 'server__icon'), name);
      if (c.limit) li.append(h('span', 'server__limit', '0/' + c.limit));
      else if (c.note) li.append(h('span', 'server__note', c.note));
      list.append(li);
    });
    group.append(sum, list);
    chanRoot.append(group);
  });

  if (discord.guildId) {
    fetch('https://discord.com/api/guilds/' + encodeURIComponent(discord.guildId) + '/widget.json')
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (j && typeof j.presence_count === 'number') {
          const el = $('#discordOnline');
          el.textContent = 'Зараз онлайн: ' + j.presence_count;
          el.hidden = false;
        }
      })
      .catch(() => {});
  }

  /* ---------- SLPK ---------- */
  const slpk = D.slpk || {};
  if (slpk.short) $('[data-slpk-short]').textContent = slpk.short;
  if (slpk.full) $('[data-slpk-full]').textContent = slpk.full;
  if (slpk.about) $('[data-slpk-about]').textContent = slpk.about;
  const facts = $('#slpkFacts');
  (slpk.facts || []).forEach(f => {
    const d = h('div');
    d.append(h('dt', null, f.label), h('dd', null, f.value));
    facts.append(d);
  });
  const stages = $('#slpkStages');
  (slpk.stages || []).forEach(s => {
    const li = h('li', 'slpk__stage');
    li.append(h('h3', null, s.title), h('p', null, s.text));
    stages.append(li);
  });

  /* ---------- Івенти ---------- */
  const events = $('#eventsList');
  (D.events || []).forEach(e => {
    const li = h('li', 'event');
    li.append(h('h3', null, e.title), h('p', 'event__when', e.when), h('p', null, e.text));
    events.append(li);
  });

  /* ---------- Команда ---------- */
  const lineup = $('#lineup');
  const tiers = {};
  (D.team || []).forEach(p => { (tiers[p.tier] = tiers[p.tier] || []).push(p); });
  Object.keys(tiers).sort((a, b) => a - b).forEach(t => {
    const row = h('div', 'lineup__row');
    tiers[t].forEach(p => {
      const card = h('article', 'player player--t' + t);
      const av = h('div', 'player__avatar');
      if (p.photo) {
        const img = h('img');
        img.src = p.photo; img.alt = ''; img.loading = 'lazy';
        img.width = img.height = 160;
        av.classList.add('has-photo');
        av.append(img);
      } else {
        av.textContent = p.name.length <= 3 ? p.name : p.name.charAt(0);
        if (av.textContent.length > 2) av.classList.add('is-long');
        av.setAttribute('aria-hidden', 'true');
      }
      const name = h('h3', 'player__name', p.name);
      card.append(av, name);
      if (p.nick) card.append(h('p', 'player__nick', '@' + p.nick));
      card.append(h('p', 'player__role', p.role), h('p', 'player__about', p.about), h('span', 'player__shine'));
      row.append(card);
    });
    lineup.append(row);
  });

  // Нахил карток за курсором
  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.player').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = 'rotateY(' + ((x - 0.5) * 14) + 'deg) rotateX(' + ((0.5 - y) * 12) + 'deg) translateZ(10px)';
        card.style.setProperty('--mx', x * 100 + '%');
        card.style.setProperty('--my', y * 100 + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.style.transition = 'transform .5s ease, box-shadow .3s ease';
        card.style.transform = '';
        setTimeout(() => (card.style.transition = ''), 500);
      });
    });
  }

  /* ---------- Плавний скрол (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    if (G) {
      G.registerPlugin(window.ScrollTrigger);
      lenis.on('scroll', window.ScrollTrigger.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  // Якорі прокручуються плавно, з тією самою інерцією
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const toTop = id === '#' || id === '#top';
      const target = toTop ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
      else if (toTop) scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      if (!toTop) history.replaceState(null, '', id);
    });
  });

  /* ---------- Навігація: активний розділ і прогрес ---------- */
  const links = $$('.nav__links a');
  const marker = $('#navMarker');
  const progress = $('#navProgress');
  const sections = links.map(a => document.getElementById(a.dataset.section));
  let current = null;

  function sectionBox(el) {
    const host = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    return host.getBoundingClientRect();
  }
  function setActive(i) {
    if (i === current) return;
    current = i;
    links.forEach((a, j) => a.classList.toggle('is-active', j === i));
    if (i === null) { marker.style.opacity = '0'; return; }
    const a = links[i];
    marker.style.width = a.offsetWidth + 'px';
    marker.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    marker.style.opacity = '1';
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      progress.style.transform = 'scaleX(' + p + ')';
      const line = innerHeight * 0.45;
      let found = null;
      sections.forEach((el, i) => {
        if (!el) return;
        const r = sectionBox(el);
        if (r.top <= line && r.bottom > line) found = i;
      });
      setActive(found);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { const c = current; current = -1; setActive(c); onScroll(); });
  onScroll();

  /* ---------- Без GSAP або зі «зменшеним рухом» — без кінематографа ---------- */
  if (!G || !root.classList.contains('motion')) {
    root.classList.add('is-intro-done');
    return;
  }

  G.registerPlugin(window.ScrollTrigger);

  /* ---------- Інтро з емблемою ---------- */
  const E = window.UCEmblem || {};
  const replayBtn = $('#replayIntro');
  const skipBtn = $('#introSkip');
  const toTop = () => (lenis ? lenis.scrollTo(0, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) }) : scrollTo({ top: 0, behavior: 'smooth' }));
  E.onTop = toTop;

  // Навігація й текст першого екрана з'являються, коли емблема сідає на місце
  function reveal() {
    return G.timeline()
      .fromTo('.nav__pill', { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' }, 0)
      .fromTo('.hero__title', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.05)
      .fromTo('.hero__aside > *', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.1, clearProps: 'transform,opacity' }, 0.15);
  }

  let introTl = null;
  function playIntro() {
    if (!E.intro) return;
    if (lenis) { lenis.scrollTo(0, { immediate: true, force: true }); lenis.stop(); }
    else { scrollTo(0, 0); root.style.overflow = 'hidden'; }
    root.classList.add('with-intro');
    root.classList.remove('is-intro-done');
    G.set(['.nav__pill', '.hero__title', '.hero__aside > *'], { opacity: 0 });
    introTl = E.intro();
    G.set(skipBtn, { opacity: 1 });
    introTl.add(reveal(), 2.0)
      .to(skipBtn, { opacity: 0, duration: 0.3 }, 1.8)
      .eventCallback('onComplete', finishIntro);
    root.classList.add('is-intro-ready');
    introTl.play(0);
  }
  function finishIntro() {
    root.classList.add('is-intro-done');
    if (lenis) lenis.start(); else root.style.overflow = '';
    try { sessionStorage.setItem('ucrl-intro', '1'); } catch (e) {}
    if (E.ready) E.ready();
    replayBtn.hidden = false;
    ScrollTrigger.refresh();
  }
  const skip = () => { if (introTl && introTl.progress() < 1 && !root.classList.contains('is-intro-done')) introTl.progress(1); };
  skipBtn.addEventListener('click', skip);
  document.addEventListener('pointerdown', e => { if (root.classList.contains('with-intro') && !root.classList.contains('is-intro-done') && e.target !== replayBtn) skip(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') skip(); });
  replayBtn.addEventListener('click', () => { replayBtn.hidden = true; playIntro(); });

  if (root.classList.contains('with-intro') && E.intro) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    playIntro();
  } else {
    // Інтро вже бачили в цій сесії: лише м'яко показуємо перший екран
    root.classList.add('is-intro-ready', 'is-intro-done');
    G.from('#crest .emblem', { opacity: 0, scale: 0.94, transformOrigin: '50% 50%', duration: 1.2, ease: 'expo.out', clearProps: 'transform,opacity' });
    reveal();
    if (E.ready) E.ready();
    replayBtn.hidden = !E.intro;
  }

  /* ---------- Прокрутка ---------- */
  const mm = G.matchMedia();

  // Перший екран м'яко відпливає вгору при прокрутці
  G.fromTo('.hero__bottom', { yPercent: 0, opacity: 1 }, {
    yPercent: -18, opacity: 0, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });

  // SLPK: горизонтальна сцена, м'яч котиться по етапах сезону
  mm.add('(min-width: 861px)', () => {
    const track = $('#slpkTrack');
    const dist = () => track.scrollWidth - innerWidth;
    const scene = G.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: '#slpk',
        pin: true,
        scrub: 1.2,
        start: 'top top',
        end: () => '+=' + dist(),
        invalidateOnRefresh: true
      }
    });
    G.to('#slpkBall', {
      left: '100%', rotation: 900, ease: 'none',
      scrollTrigger: { trigger: '#slpk', start: 'top top', end: () => '+=' + dist(), scrub: 1.2, invalidateOnRefresh: true }
    });
    G.to('.slpk__title', {
      xPercent: -25, ease: 'none',
      scrollTrigger: { trigger: '#slpk', start: 'top top', end: () => '+=' + innerWidth, scrub: 1.2 }
    });
    $$('.slpk__stage').forEach(st => {
      G.from(st.querySelectorAll('h3, p'), {
        y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: st, containerAnimation: scene, start: 'left 75%', toggleActions: 'play none none reverse' }
      });
    });
  });

  // Легкий паралакс панелі сервера
  mm.add('(min-width: 861px)', () => {
    G.fromTo('.server', { y: 60, rotate: 4 }, {
      y: -40, rotate: -1, ease: 'none',
      scrollTrigger: { trigger: '#discord', start: 'top bottom', end: 'bottom top', scrub: 1 }
    });
  });

  // Команда виходить на поле, як у трансляції
  G.from('.player', {
    y: 70, rotateX: -40, opacity: 0, transformOrigin: '50% 100%',
    duration: 1.2, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '#lineup', start: 'top 80%', once: true },
    clearProps: 'transform,opacity'
  });
})();
