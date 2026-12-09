/* UC RL — рендер даних, табло, інтро та анімації */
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

  const textList = $('#textChannels');
  (discord.textChannels || []).forEach(c => {
    const li = h('li');
    li.append(h('span', 'server__chan', c.name), h('span', 'server__note', c.note));
    textList.append(li);
  });
  const voiceList = $('#voiceChannels');
  (discord.voiceChannels || []).forEach(name => {
    const li = h('li');
    li.append(h('span', 'server__chan', name));
    voiceList.append(li);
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
        av.append(img);
      } else {
        av.textContent = p.name.length <= 3 ? p.name : p.name.charAt(0);
        if (av.textContent.length > 2) av.classList.add('is-long');
        av.setAttribute('aria-hidden', 'true');
      }
      card.append(av, h('h3', 'player__name', p.name), h('p', 'player__role', p.role), h('p', 'player__about', p.about), h('span', 'player__shine'));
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

  /* ---------- Словничок ---------- */
  const terms = $('#terms');
  const gloss = D.glossary || [];
  if (gloss.length) {
    const list = h('div', 'terms__list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Терміни');
    const card = h('div', 'terms__card');
    card.setAttribute('aria-live', 'polite');
    const word = h('p', 'terms__word');
    const text = h('p', 'terms__text');
    card.append(word, text);
    const buttons = gloss.map((g, i) => {
      const b = h('button', 'term-btn', g.term);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => select(i));
      list.append(b);
      return b;
    });
    function select(i) {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      word.textContent = gloss[i].term;
      text.textContent = gloss[i].text;
      if (G && !reduced) {
        G.fromTo(word, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'back.out(2)' });
        G.fromTo(text, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.08 });
      }
    }
    select(0);
    terms.append(list, card);
  }

  /* ---------- Табло: рахунок і годинник ---------- */
  const score = { blue: 0, yellow: 0 };
  const flash = $('#goalFlash');
  const hint = $('#hint');
  if (window.UCPitch) {
    window.UCPitch.onGoal(side => {
      score[side]++;
      const el = side === 'blue' ? $('#scoreBlue') : $('#scoreYellow');
      el.textContent = score[side];
      el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump');
      hint.classList.add('is-hidden');
      flash.querySelector('span').textContent = side === 'blue' ? 'Гол!' : 'Автогол!';
      if (G && !reduced) {
        G.timeline()
          .set(flash, { visibility: 'visible' })
          .fromTo(flash.firstElementChild, { scale: 0.2, rotate: -30, opacity: 0 }, { scale: 1, rotate: -6, opacity: 1, duration: 0.5, ease: 'back.out(2.2)' })
          .to(flash.firstElementChild, { scale: 1.15, opacity: 0, duration: 0.4, delay: 0.5, ease: 'power2.in' })
          .set(flash, { visibility: 'hidden' });
      } else {
        flash.style.visibility = 'visible';
        setTimeout(() => (flash.style.visibility = 'hidden'), 1200);
      }
    });
  }

  // 5:00 → 0:00, далі овертайм +0:01, +0:02…
  let seconds = 300;
  function tickClock() {
    const s = Math.abs(seconds);
    $('#clock').textContent = (seconds < 0 ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    seconds--;
  }
  let clockStarted = false;
  function startClock() {
    if (clockStarted) return;
    clockStarted = true;
    tickClock();
    setInterval(tickClock, 1000);
  }

  /* ---------- Шапка й кільце бусту ---------- */
  const hud = $('#hud');
  const bar = $('#boostBar');
  const num = $('#boostNum');
  const CIRC = 2 * Math.PI * 42;
  bar.style.strokeDasharray = CIRC;
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      bar.style.strokeDashoffset = CIRC * (1 - p);
      num.textContent = Math.round(p * 100);
      hud.classList.toggle('is-scrolled', scrollY > 40);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Без GSAP або зі «зменшеним рухом» — без кінематографа ---------- */
  if (!G || !root.classList.contains('with-intro')) {
    root.classList.add('is-intro-done');
    startClock();
    return;
  }

  G.registerPlugin(window.ScrollTrigger);

  /* ---------- Інтро: 3, 2, 1, Го! ---------- */
  const count = $('#introCount');
  const letters = $$('.hero__word > span');
  root.style.overflow = 'hidden';

  const intro = G.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: finishIntro
  });
  ['3', '2', '1', 'Го!'].forEach((n, i) => {
    intro
      .call(() => { count.textContent = n; })
      .fromTo(count, { scale: 2.6, opacity: 0, rotate: i % 2 ? 8 : -8 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.32, ease: 'expo.out' })
      .to(count, { scale: 0.6, opacity: 0, duration: 0.2, ease: 'power2.in' }, '+=0.22');
  });
  intro
    .set('#intro', { pointerEvents: 'none' })
    .to('.intro__half--top', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.15')
    .to('.intro__half--bottom', { yPercent: 100, duration: 0.9, ease: 'expo.inOut' }, '<')
    .to('.intro__skip', { opacity: 0, duration: 0.2 }, '<')
    .from(letters, { yPercent: 110, rotateX: -80, opacity: 0, transformOrigin: '50% 100%', duration: 1, stagger: 0.07, ease: 'back.out(1.6)' }, '-=0.45')
    .from('.hero__lead, .hero__actions', { y: 30, opacity: 0, duration: 0.7, stagger: 0.1 }, '-=0.6')
    .from('.score', { yPercent: -160, duration: 0.7, ease: 'back.out(1.8)' }, '<')
    .from('.hud__logo, .hud__right', { opacity: 0, duration: 0.6 }, '<');

  function finishIntro() {
    root.classList.add('is-intro-done');
    root.style.overflow = '';
    startClock();
    ScrollTrigger.refresh();
  }
  const skip = () => { if (intro.progress() < 1) intro.progress(1); };
  $('#introSkip').addEventListener('click', skip);
  $('#intro').addEventListener('click', skip);
  addEventListener('keydown', e => { if (e.key === 'Escape') skip(); });

  /* ---------- Прокрутка ---------- */
  const mm = G.matchMedia();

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
        scrub: 0.8,
        start: 'top top',
        end: () => '+=' + dist(),
        invalidateOnRefresh: true
      }
    });
    G.to('#slpkBall', {
      left: '100%', rotation: 900, ease: 'none',
      scrollTrigger: { trigger: '#slpk', start: 'top top', end: () => '+=' + dist(), scrub: 0.8, invalidateOnRefresh: true }
    });
    G.to('.slpk__title', {
      xPercent: -25, ease: 'none',
      scrollTrigger: { trigger: '#slpk', start: 'top top', end: () => '+=' + innerWidth, scrub: true }
    });
    $$('.slpk__stage').forEach(st => {
      G.from(st.querySelectorAll('h3, p'), {
        y: 50, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: st, containerAnimation: scene, start: 'left 75%', toggleActions: 'play none none reverse' }
      });
    });
  });

  // Легкий паралакс панелі сервера
  mm.add('(min-width: 861px)', () => {
    G.fromTo('.server', { y: 60, rotate: 4 }, {
      y: -40, rotate: -1, ease: 'none',
      scrollTrigger: { trigger: '#discord', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // Команда виходить на поле, як у трансляції
  G.from('.player', {
    y: 90, rotateX: -55, opacity: 0, transformOrigin: '50% 100%',
    duration: 0.9, ease: 'back.out(1.4)', stagger: 0.12,
    scrollTrigger: { trigger: '#lineup', start: 'top 78%', once: true },
    clearProps: 'transform,opacity'
  });

})();
