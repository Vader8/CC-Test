/* UC RL — сторінка посилань: поява, підсвітка за курсором, копіювання */
(function () {
  const G = window.gsap;
  const motion = document.documentElement.classList.contains('motion');
  const $$ = s => Array.from(document.querySelectorAll(s));

  /* ---------- Поява ---------- */
  if (G && motion) {
    G.from('.lk-hero__crest', { scale: .4, rotate: -140, opacity: 0, duration: 1.3, ease: 'expo.out' });
    G.from('[data-rise]', {
      y: 34, opacity: 0, duration: 1, ease: 'expo.out', stagger: .06, delay: .15, clearProps: 'transform,opacity'
    });
  }

  /* ---------- Світло за курсором ---------- */
  $$('.lk-card, .lk-season, .lk-partner').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Копіювання посилань ---------- */
  const toast = document.getElementById('lkToast');
  let toastTimer;
  function say(text) {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1800);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = fallbackCopy(text); }
      if (ok) {
        btn.classList.add('is-done');
        setTimeout(() => btn.classList.remove('is-done'), 1200);
        say('Посилання скопійовано');
      } else {
        say(text);
      }
    });
  });
})();
