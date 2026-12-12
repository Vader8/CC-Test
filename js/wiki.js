/* UC RL — SLPK Wiki: рендер зали слави, таблиці S5, лідерів, команд і гравців */
(function () {
  const W = window.SLPK_WIKI;
  if (!W) return;
  const G = window.gsap;
  const motion = document.documentElement.classList.contains('motion');
  const $ = s => document.querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  const byId = Object.fromEntries(W.players.map(p => [p.id, p]));
  const evById = Object.fromEntries(W.events.map(e => [e.id, e]));
  const evOrder = W.events.map(e => e.id);
  const teamTag = Object.fromEntries(W.teams.map(t => [t.name, t.tag]));

  // Кнопка-нік, що відкриває картку гравця
  function nickBtn(id, cls) {
    const p = byId[id];
    if (!p) return h('span', cls || 'wk-nick', id);
    const b = h('button', (cls || 'wk-nick'), p.nick);
    b.type = 'button';
    b.dataset.player = id;
    return b;
  }
  function placeChip(place, extra) {
    const c = h('span', 'wk-place' + (place <= 3 ? ' wk-place--' + place : '') + (extra ? ' ' + extra : ''), String(place));
    c.setAttribute('aria-label', place + ' місце');
    return c;
  }
  function tagBadge(name, tag, cls) {
    const t = tag || name.replace(/[^A-Za-z0-9А-Яа-яІіЇїЄєҐґ]/g, '').slice(0, 4).toUpperCase();
    const b = h('span', cls || 'wk-tag', t);
    b.setAttribute('aria-hidden', 'true');
    if (t.length > 3) b.classList.add('is-long');
    return b;
  }

  /* ---------- Цифри у шапці ---------- */
  const titles = {};
  W.events.forEach(e => e.podium.filter(p => p.place === 1 && p.team).forEach(p => { titles[p.team] = (titles[p.team] || 0) + 1; }));
  const [topTeam, topTitles] = Object.entries(titles).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
  const s5 = evById.s5;
  const kpis = [
    ['змагань в історії ліги', W.events.length],
    ['гравців у вікі', W.players.length],
    ['команд у сезоні 5', W.standings.length],
    ['титули ' + topTeam + ' — рекорд ліги', topTitles]
  ];
  const kpiRoot = $('#wkKpis');
  kpis.forEach(([label, value]) => {
    const d = h('div', 'wk-kpi');
    d.append(h('dd', 'wk-kpi__value', String(value)), h('dt', 'wk-kpi__label', label));
    kpiRoot.append(d);
  });

  /* ---------- Зала слави ---------- */
  const fame = $('#wkFame');
  W.events.forEach(e => {
    const li = h('li', 'wk-ev wk-reveal' + (e.id === 's5' ? ' wk-ev--now' : '') + (e.id === 'llc' ? ' wk-ev--side' : ''));
    li.id = 'ev-' + e.id;
    li.append(h('span', 'wk-ev__big', e.short.split(' ')[0]));
    const head = h('div', 'wk-ev__head');
    head.append(h('span', 'wk-chip', e.format));
    if (e.id === 'llc') head.append(h('span', 'wk-chip', 'спін-оф'));
    if (e.id === 's5') head.append(h('span', 'wk-chip wk-chip--dark', 'останній сезон'));
    li.append(head, h('h3', 'wk-ev__name', e.name), h('p', 'wk-ev__note', e.note));
    const pod = h('ol', 'wk-podium');
    e.podium.forEach(p => {
      const row = h('li', 'wk-podium__row');
      row.append(placeChip(p.place));
      const who = h('div', 'wk-podium__who');
      if (p.team) who.append(h('span', 'wk-podium__team', p.team));
      const names = h('span', 'wk-podium__players');
      p.players.forEach((id, i) => { if (i) names.append(document.createTextNode(' · ')); names.append(nickBtn(id)); });
      who.append(names);
      row.append(who);
      pod.append(row);
    });
    if (!e.podium.some(p => p.place === 3)) {
      const row = h('li', 'wk-podium__row wk-podium__row--empty');
      row.append(placeChip(3), h('span', 'wk-podium__unknown', 'немає даних у вікі'));
      pod.append(row);
    }
    li.append(pod, h('p', 'wk-ev__meta', 'Гравців у вікі: ' + e.wikiPlayers));
    fame.append(li);
  });

  /* ---------- Таблиця S5 ---------- */
  const table = $('#wkTable');
  W.standings.forEach(r => {
    const li = h('li', 'wk-row' + (r.place <= 3 ? ' wk-row--top' : '') + (/дискваліф/.test(r.note || '') ? ' wk-row--out' : ''));
    li.append(placeChip(r.place), tagBadge(r.team, r.tag, 'wk-tag wk-tag--sm'));
    const main = h('div', 'wk-row__main');
    main.append(h('span', 'wk-row__team', r.team));
    if (r.note) main.append(h('span', 'wk-row__note', r.note));
    const names = h('span', 'wk-row__players');
    r.players.forEach((id, i) => { if (i) names.append(document.createTextNode(', ')); names.append(nickBtn(id)); });
    li.append(main, names);
    table.append(li);
  });

  /* ---------- Лідери S5: смуги ---------- */
  const leadKinds = [['goals', 'Бомбардири', 'голів'], ['assists', 'Асистенти', 'асистів'], ['saves', 'Голкіпери', 'сейвів']]
    .filter(([k]) => (W.leaders[k] || []).length);
  const tabs = $('#wkLeadTabs');
  const bars = $('#wkBars');
  function showLeaders(kind) {
    const [, label, unit] = leadKinds.find(k => k[0] === kind);
    $$('button', tabs).forEach(b => {
      const on = b.dataset.kind === kind;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    bars.setAttribute('aria-label', label + ', ' + unit);
    bars.textContent = '';
    const rows = W.leaders[kind];
    const max = Math.max(...rows.map(r => r.value));
    rows.forEach(r => {
      const li = h('li', 'wk-bar');
      li.append(h('span', 'wk-bar__rank', String(r.rank)));
      const body = h('div', 'wk-bar__body');
      const top = h('div', 'wk-bar__top');
      top.append(nickBtn(r.player, 'wk-nick wk-bar__nick'));
      if (r.team) top.append(h('span', 'wk-bar__team', r.team));
      top.append(h('span', 'wk-bar__value', r.value + ' ' + unit));
      const track = h('span', 'wk-bar__track');
      const fill = h('span', 'wk-bar__fill');
      fill.style.setProperty('--w', (r.value / max * 100).toFixed(1) + '%');
      track.append(fill);
      body.append(top, track);
      li.append(body);
      bars.append(li);
    });
    if (G && motion) G.from($$('.wk-bar__fill', bars), { scaleX: 0, transformOrigin: '0 50%', duration: .9, ease: 'expo.out', stagger: .04, clearProps: 'transform' });
  }
  leadKinds.forEach(([kind, label]) => {
    const b = h('button', 'wk-switch__btn', label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.dataset.kind = kind;
    b.addEventListener('click', () => showLeaders(kind));
    tabs.append(b);
  });
  tabs.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const list = $$('button', tabs);
    const i = list.findIndex(b => b.getAttribute('aria-selected') === 'true');
    const next = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
    next.focus(); next.click();
  });
  if (leadKinds.length) showLeaders(leadKinds[0][0]);

  /* ---------- Команди ---------- */
  const teamsRoot = $('#wkTeams');
  W.teams.slice().sort((a, b) => (a.s5 || 99) - (b.s5 || 99)).forEach(t => {
    const li = h('li', 'wk-team wk-reveal' + (t.s5 && t.s5 <= 3 ? ' wk-team--top' : ''));
    const head = h('div', 'wk-team__head');
    head.append(tagBadge(t.name, t.tag));
    const name = h('div');
    name.append(h('h3', 'wk-team__name', t.name));
    const meta = h('div', 'wk-team__meta');
    if (t.s5) {
      const s = h('span', 'wk-team__s5');
      s.append(placeChip(t.s5, 'wk-place--sm'), h('span', null, 'місце в S5'));
      meta.append(s);
    }
    if (t.owner) {
      const o = h('span', 'wk-team__owner', 'Власник: ');
      o.append(nickBtn(t.owner));
      meta.append(o);
    }
    name.append(meta);
    head.append(name);
    const roster = h('ul', 'wk-team__roster');
    t.roster.forEach(r => {
      const item = h('li');
      if (r.captain) { const k = h('span', 'wk-cap', 'К'); k.title = 'Капітан'; item.append(k); }
      item.append(nickBtn(r.player));
      roster.append(item);
    });
    li.append(head, roster);
    teamsRoot.append(li);
  });

  /* ---------- Гравці ---------- */
  const medals = p => {
    const m = [0, 0, 0];
    p.history.forEach(e => { if (e.place && e.place <= 3) m[e.place - 1]++; });
    return m;
  };
  const oldNicks = p => p.history.map(e => (e.text.match(/(?:під ніком|з нікнеймом)\s+([^.,]+?)(?:\.|,|\s+Виступав|$)/) || [])[1]).filter(Boolean);
  W.players.forEach(p => {
    p._events = new Set(p.history.map(e => e.event));
    p._medals = medals(p);
    p._old = [...new Set(oldNicks(p))];
    p._search = [p.nick, p.team || '', ...p._old, ...p.history.map(e => e.team || '')].join(' ').toLowerCase();
  });

  const list = $('#wkPlayers');
  const filters = $('#wkFilters');
  const search = $('#wkSearch');
  const count = $('#wkCount');
  let activeEv = 'all';

  [['all', 'Усі']].concat(W.events.map(e => [e.id, e.short])).forEach(([id, label]) => {
    const b = h('button', 'wk-filter', label);
    b.type = 'button';
    b.dataset.ev = id;
    b.setAttribute('aria-pressed', id === 'all');
    b.addEventListener('click', () => {
      activeEv = id;
      $$('.wk-filter', filters).forEach(x => x.setAttribute('aria-pressed', x === b));
      renderPlayers();
    });
    filters.append(b);
  });

  function playerTile(p) {
    const li = h('li', 'wk-player');
    const b = h('button', 'wk-player__btn');
    b.type = 'button';
    b.dataset.player = p.id;
    const top = h('span', 'wk-player__top');
    top.append(h('span', 'wk-player__nick', p.nick));
    const [g, s, br] = p._medals;
    if (g + s + br) {
      const m = h('span', 'wk-medals');
      m.setAttribute('aria-label', 'Медалі: ' + g + ' золото, ' + s + ' срібло, ' + br + ' бронза');
      [[g, 1], [s, 2], [br, 3]].forEach(([n, pl]) => {
        if (!n) return;
        const md = h('span', 'wk-medal');
        md.append(h('span', 'wk-medal__chip wk-medal__chip--' + pl, String(pl)));
        if (n > 1) md.append(h('span', 'wk-medal__n', '×' + n));
        m.append(md);
      });
      top.append(m);
    }
    b.append(top);
    b.append(h('span', 'wk-player__meta', [p.team, p.platform].filter(Boolean).join(' · ')));
    const evs = h('span', 'wk-player__evs');
    evOrder.forEach(id => {
      const on = p._events.has(id);
      const e = h('span', 'wk-evdot' + (on ? ' is-on' : ''), evById[id].short.replace('Spring Cup', 'Cup'));
      if (!on) e.setAttribute('aria-hidden', 'true');
      evs.append(e);
    });
    b.append(evs);
    li.append(b);
    return li;
  }

  function renderPlayers() {
    const q = search.value.trim().toLowerCase();
    const shown = W.players.filter(p => (activeEv === 'all' || p._events.has(activeEv)) && (!q || p._search.includes(q)));
    list.textContent = '';
    shown.forEach(p => list.append(playerTile(p)));
    count.textContent = shown.length ? 'Показано ' + shown.length + ' з ' + W.players.length : 'Нікого не знайшли. Спробуй інший нік або скинь фільтр.';
  }
  search.addEventListener('input', renderPlayers);
  renderPlayers();

  /* ---------- Картка гравця ---------- */
  const dlg = $('#wkDialog');
  const body = $('#wkDialogBody');
  let lastFocus = null;

  function openPlayer(id, push) {
    const p = byId[id];
    if (!p) return;
    body.textContent = '';
    const close = h('button', 'wk-dialog__close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Закрити');
    close.innerHTML = '<svg aria-hidden="true"><use href="#i-close"/></svg>';
    close.addEventListener('click', () => dlg.close());

    const head = h('div', 'wk-dlg__head');
    head.append(h('p', 'wk-kicker', [p.platform, p.team].filter(Boolean).join(' · ') || 'Гравець SLPK'));
    const name = h('h2', 'wk-dlg__name', p.nick);
    name.id = 'wkDlgName';
    head.append(name);
    if (p._old.length) head.append(h('p', 'wk-dlg__old', 'Також грав як: ' + p._old.join(', ')));

    const s5e = p.history.find(e => e.event === 's5');
    const stats = h('dl', 'wk-dlg__stats');
    const addStat = (label, value) => { if (value == null) return; const d = h('div'); d.append(h('dd', null, String(value)), h('dt', null, label)); stats.append(d); };
    addStat('змагань', p._events.size);
    addStat('медалей', p._medals[0] + p._medals[1] + p._medals[2]);
    if (s5e) { addStat('матчів у S5', s5e.matches); addStat('голів у S5', s5e.goals); }

    const tops = h('div', 'wk-dlg__tops');
    if (s5e && s5e.top) {
      const names = { goals: 'бомбардир', assists: 'асистент', saves: 'голкіпер' };
      Object.entries(s5e.top).forEach(([k, [rank, val]]) => tops.append(h('span', 'wk-chip wk-chip--boost', 'Топ-10 S5: ' + names[k] + ' #' + rank + ' (' + val + ')')));
    }

    const actions = h('div', 'wk-dlg__actions');
    if (p.tracker) {
      const a = h('a', 'btn btn--boost', 'Профіль на RL Tracker');
      a.href = p.tracker; a.target = '_blank'; a.rel = 'noopener';
      actions.append(a);
    }

    const tl = h('ol', 'wk-tl');
    p.history.slice().sort((a, b) => evOrder.indexOf(a.event) - evOrder.indexOf(b.event)).forEach(e => {
      const ev = evById[e.event];
      const li = h('li', 'wk-tl__item');
      const top = h('div', 'wk-tl__top');
      top.append(h('span', 'wk-tl__ev', ev ? ev.name : 'Змагання'));
      if (e.place) top.append(placeChip(e.place, 'wk-place--sm'));
      if (e.role === 'owner' || e.role === 'captain') top.append(h('span', 'wk-chip', e.role === 'owner' ? 'власник' : 'капітан'));
      if (e.role === 'sub') top.append(h('span', 'wk-chip', 'запас'));
      li.append(top);
      if (e.team) li.append(h('p', 'wk-tl__team', e.team));
      li.append(h('p', 'wk-tl__text', e.text));
      tl.append(li);
    });

    body.append(close, head, stats);
    if (tops.childNodes.length) body.append(tops);
    if (actions.childNodes.length) body.append(actions);
    body.append(h('h3', 'wk-dlg__sub', 'Кар\'єра в SLPK'), tl);

    if (!dlg.open) { lastFocus = document.activeElement; dlg.showModal(); }
    body.scrollTop = 0;
    dlg.scrollTop = 0;
    if (push !== false) history.replaceState(null, '', '#player=' + encodeURIComponent(id));
  }
  dlg.addEventListener('close', () => {
    if (location.hash.startsWith('#player=')) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  });
  // Клік поза карткою закриває її
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-player]');
    if (t) { e.preventDefault(); openPlayer(t.dataset.player); }
  });
  function fromHash() {
    const m = location.hash.match(/^#player=(.+)$/);
    if (m) openPlayer(decodeURIComponent(m[1]), false);
  }
  addEventListener('hashchange', fromHash);
  fromHash();

  /* ---------- Джерело ---------- */
  const d = W.updated.split('-');
  $('#wkSource').textContent = 'Дані: ' + W.source + ', станом на ' + d[2] + '.' + d[1] + '.' + d[0] + '.';

  /* ---------- Зала слави: гортання стрілками, мишею й коліщатком ---------- */
  (function () {
    const navBtns = $$('#wkFameNav .wk-arrow');
    const step = () => {
      const c = fame.firstElementChild;
      return c ? c.getBoundingClientRect().width + (parseFloat(getComputedStyle(fame).columnGap) || 16) : 320;
    };
    const max = () => fame.scrollWidth - fame.clientWidth;
    const sync = () => {
      if (navBtns.length < 2) return;
      navBtns[0].disabled = fame.scrollLeft <= 2;
      navBtns[1].disabled = fame.scrollLeft >= max() - 2;
    };
    const go = dir => fame.scrollBy({ left: dir * step(), behavior: motion ? 'smooth' : 'auto' });
    navBtns.forEach(b => b.addEventListener('click', () => go(+b.dataset.dir)));
    fame.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();

    // Коліщатко: вертикальний рух гортає стрічку, доки вона не дійде до краю, далі скролиться сторінка.
    let wheelLock = 0;
    fame.addEventListener('wheel', e => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const dir = Math.sign(e.deltaY);
      if ((dir < 0 && fame.scrollLeft <= 2) || (dir > 0 && fame.scrollLeft >= max() - 2)) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      wheelLock = now + 380;
      go(dir);
    }, { passive: false });

    // Перетягування мишею (на сенсорних екранах працює рідне гортання).
    let drag = null, swallowClick = false;
    fame.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: fame.scrollLeft, moved: false, id: e.pointerId };
    });
    fame.addEventListener('pointermove', e => {
      if (!drag) return;
      e.preventDefault();
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) {
        drag.moved = true; fame.classList.add('is-drag'); fame.setPointerCapture(drag.id);
        const sel = getSelection(); if (sel) sel.removeAllRanges();
      }
      fame.scrollLeft = drag.left - dx;
    });
    const end = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      fame.classList.remove('is-drag');
      swallowClick = true;
      setTimeout(() => { swallowClick = false; }, 0);
      const s = step();
      fame.scrollTo({ left: Math.round(fame.scrollLeft / s) * s, behavior: motion ? 'smooth' : 'auto' });
    };
    fame.addEventListener('selectstart', e => { if (drag) e.preventDefault(); });
    fame.addEventListener('pointerup', end);
    fame.addEventListener('pointercancel', end);
    fame.addEventListener('lostpointercapture', end);
    // Не відкривати картку гравця, якщо це було перетягування.
    fame.addEventListener('click', e => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();

  /* ---------- Підсвітка за курсором ---------- */
  $$('.wk-ev, .wk-team, .wk-panel').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Поява ---------- */
  if (G && motion) {
    G.from('[data-rise]', { y: 34, opacity: 0, duration: 1, ease: 'expo.out', stagger: .07, delay: .1, clearProps: 'transform,opacity' });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        const els = entries.filter(e => e.isIntersecting).map(e => e.target);
        if (!els.length) return;
        els.forEach(el => io.unobserve(el));
        G.to(els, { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .06, clearProps: 'transform,opacity' });
      }, { rootMargin: '0px 0px -6% 0px' });
      $$('.wk-reveal').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) return; // уже на екрані — не ховаємо
        G.set(el, { y: 40, opacity: 0 });
        io.observe(el);
      });
    }
  }
})();
