/*
  Міні-гра на першому екрані: курсор (або палець) — це машина,
  м'яч можна штовхати у ворота. Ворота справа жовті (гол синім), зліва сині (гол жовтим).
*/
(function () {
  const canvas = document.getElementById('pitch');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const C = { blue: '#2F6BFF', boost: '#FFD23F', chalk: '#EEF3FF', arena: '#0A1C4A' };
  const goalListeners = [];
  const touchListeners = [];

  let W = 0, H = 0, R = 20, CR = 22;
  let F = null;            // межі поля
  let ball = null;
  let pads = [];
  let particles = [];
  let ballTrail = [];
  let shake = 0;
  let scored = false;
  let running = false;
  let visible = true;
  let last = 0;

  const car = { x: -999, y: -999, px: -999, py: -999, vx: 0, vy: 0, angle: 0, active: false, tx: -999, ty: -999 };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = Math.max(34, W * 0.055);
    const top = Math.max(86, H * 0.13);
    const bottom = Math.max(28, H * 0.05);
    F = { x0: padX, x1: W - padX, y0: top, y1: H - bottom };
    F.cx = (F.x0 + F.x1) / 2; F.cy = (F.y0 + F.y1) / 2;
    F.w = F.x1 - F.x0; F.h = F.y1 - F.y0;
    F.goalH = Math.min(F.h * 0.36, 240);
    F.goalD = padX * 0.75;
    F.radius = Math.min(F.h, F.w) * 0.12;

    R = clamp(Math.min(W, H) * 0.034, 13, 32);
    CR = R * 1.05;

    const px = [0.18, 0.5, 0.82];
    const py = [0.12, 0.88];
    pads = [];
    px.forEach(x => py.forEach(y => pads.push({ x: F.x0 + F.w * x, y: F.y0 + F.h * y, on: true, t: 0 })));
    pads.push({ x: F.x0 + F.w * 0.3, y: F.cy, on: true, t: 0 }, { x: F.x0 + F.w * 0.7, y: F.cy, on: true, t: 0 });

    if (!ball) kickoff(false);
    else { ball.x = clamp(ball.x, F.x0 + R, F.x1 - R); ball.y = clamp(ball.y, F.y0 + R, F.y1 - R); }
  }

  function kickoff(withNudge) {
    // М'яч трохи вище центру, щоб не ховався під заголовком
    ball = { x: F.cx + F.w * 0.12, y: F.y0 + F.h * 0.4, vx: 0, vy: 0, rot: 0, scale: withNudge ? 0 : 1 };
    if (!withNudge) { ball.vx = rand(-1.2, -0.6); ball.vy = rand(-0.6, 0.6); }
    ballTrail = [];
    scored = false;
  }

  /* ---------- Введення ---------- */
  function localPoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  canvas.addEventListener('pointermove', e => {
    const p = localPoint(e);
    if (!car.active) { car.x = car.px = p.x; car.y = car.py = p.y; }
    car.tx = p.x; car.ty = p.y; car.active = true;
    touchListeners.forEach(fn => fn());
  });
  canvas.addEventListener('pointerleave', () => { car.active = false; });
  canvas.addEventListener('pointercancel', () => { car.active = false; });
  canvas.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') car.active = false; });
  canvas.addEventListener('pointerdown', e => {
    const p = localPoint(e);
    touchListeners.forEach(fn => fn());
    // «Удар»: м'яч відлітає від точки натискання, якщо вона поряд
    const dx = ball.x - p.x, dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    const reach = Math.max(R * 7, 140);
    if (d < reach && !scored) {
      const s = 26 * (1 - d / reach) + 10;
      const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
      ball.vx += nx * s; ball.vy += ny * s;
      burst(p.x, p.y, 14, [C.boost, C.chalk], 4);
    }
    if (e.pointerType !== 'mouse') { car.active = false; }
  });

  /* ---------- Частинки ---------- */
  function burst(x, y, n, colors, speed) {
    if (reduced) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(speed * 0.3, speed);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: rand(0.012, 0.03), size: rand(2, 6), color: colors[i % colors.length] });
    }
  }

  function goal(side) {
    scored = true;
    const x = side === 'blue' ? F.x1 + F.goalD * 0.5 : F.x0 - F.goalD * 0.5;
    const cols = side === 'blue' ? [C.boost, C.blue, C.chalk] : [C.blue, C.boost, C.chalk];
    burst(x, ball.y, 160, cols, 18);
    burst(x, ball.y, 60, [C.chalk], 8);
    if (!reduced) shake = 22;
    goalListeners.forEach(fn => fn(side));
    setTimeout(() => kickoff(true), 1500);
  }

  /* ---------- Фізика ---------- */
  function collideCar(dt) {
    if (!car.active) return;
    const dx = ball.x - car.x, dy = ball.y - car.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const min = R + CR;
    if (d < min) {
      const nx = dx / d, ny = dy / d;
      ball.x = car.x + nx * min; ball.y = car.y + ny * min;
      const rel = (car.vx - ball.vx) * nx + (car.vy - ball.vy) * ny;
      if (rel > 0) {
        ball.vx += nx * rel * 1.35; ball.vy += ny * rel * 1.35;
        if (rel > 8) burst(ball.x - nx * R, ball.y - ny * R, 10, [C.chalk, C.boost], rel * 0.4);
      } else {
        ball.vx += nx * 0.6; ball.vy += ny * 0.6;
      }
    }
  }

  function step(dt) {
    // Машина плавно тягнеться за курсором
    if (car.active) {
      car.px = car.x; car.py = car.y;
      const steps = Math.max(1, Math.ceil(Math.hypot(car.tx - car.x, car.ty - car.y) / (R * 0.8)));
      const k = 1 - Math.pow(0.55, dt);
      const tx = car.x + (car.tx - car.x) * k, ty = car.y + (car.ty - car.y) * k;
      const sx = car.x, sy = car.y;
      car.vx = (tx - sx) / dt; car.vy = (ty - sy) / dt;
      for (let i = 1; i <= steps; i++) {
        car.x = sx + (tx - sx) * (i / steps);
        car.y = sy + (ty - sy) * (i / steps);
        collideCar(dt);
      }
      const sp = Math.hypot(car.vx, car.vy);
      if (sp > 1.5) {
        const a = Math.atan2(car.vy, car.vx);
        let diff = a - car.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        car.angle += diff * Math.min(1, 0.3 * dt);
      }
      if (sp > 7 && !reduced) {
        const bx = car.x - Math.cos(car.angle) * CR * 1.1, by = car.y - Math.sin(car.angle) * CR * 1.1;
        particles.push({ x: bx, y: by, vx: -Math.cos(car.angle) * rand(1, 3) + rand(-.6, .6), vy: -Math.sin(car.angle) * rand(1, 3) + rand(-.6, .6), life: 1, decay: 0.045, size: rand(3, 7), color: Math.random() < .7 ? C.boost : '#FF9A3D' });
      }
      // Підбір бусту
      pads.forEach(p => {
        if (p.on && Math.hypot(p.x - car.x, p.y - car.y) < CR + 10) {
          p.on = false; p.t = 4000;
          burst(p.x, p.y, 18, [C.boost, C.chalk], 5);
        }
      });
    }
    pads.forEach(p => { if (!p.on) { p.t -= dt * 16.67; if (p.t <= 0) p.on = true; } });

    if (ball.scale < 1) ball.scale = Math.min(1, ball.scale + 0.05 * dt);

    // Рух м'яча
    const fr = Math.pow(0.991, dt);
    ball.vx *= fr; ball.vy *= fr;
    const sp = Math.hypot(ball.vx, ball.vy);
    const maxS = 42;
    if (sp > maxS) { ball.vx *= maxS / sp; ball.vy *= maxS / sp; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.rot += (ball.vx / R) * dt;

    const half = F.goalH / 2;
    const inMouth = Math.abs(ball.y - F.cy) < half - R * 0.15;
    const e = 0.78;

    // Верх і низ
    if (ball.x > F.x0 && ball.x < F.x1) {
      if (ball.y - R < F.y0) { ball.y = F.y0 + R; ball.vy = Math.abs(ball.vy) * e; }
      if (ball.y + R > F.y1) { ball.y = F.y1 - R; ball.vy = -Math.abs(ball.vy) * e; }
    }
    // Бокові стінки та ворота
    if (ball.x + R > F.x1 && !inMouth && ball.x < F.x1) { ball.x = F.x1 - R; ball.vx = -Math.abs(ball.vx) * e; }
    if (ball.x - R < F.x0 && !inMouth && ball.x > F.x0) { ball.x = F.x0 + R; ball.vx = Math.abs(ball.vx) * e; }
    // Усередині воріт
    if (ball.x > F.x1 || ball.x < F.x0) {
      if (ball.y - R < F.cy - half) { ball.y = F.cy - half + R; ball.vy = Math.abs(ball.vy) * e; }
      if (ball.y + R > F.cy + half) { ball.y = F.cy + half - R; ball.vy = -Math.abs(ball.vy) * e; }
      if (ball.x + R > F.x1 + F.goalD) { ball.x = F.x1 + F.goalD - R; ball.vx = -Math.abs(ball.vx) * 0.3; }
      if (ball.x - R < F.x0 - F.goalD) { ball.x = F.x0 - F.goalD + R; ball.vx = Math.abs(ball.vx) * 0.3; }
    }
    // Штанги
    [[F.x1, F.cy - half], [F.x1, F.cy + half], [F.x0, F.cy - half], [F.x0, F.cy + half]].forEach(([px, py]) => {
      const dx = ball.x - px, dy = ball.y - py, d = Math.hypot(dx, dy);
      if (d < R && d > 0) {
        const nx = dx / d, ny = dy / d;
        ball.x = px + nx * R; ball.y = py + ny * R;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) { ball.vx -= (1 + e) * vn * nx; ball.vy -= (1 + e) * vn * ny; }
      }
    });

    if (!scored) {
      // Гол зараховуємо, щойно м'яч більшою частиною перетнув лінію
      if (ball.x - R * 0.3 > F.x1) goal('blue');
      else if (ball.x + R * 0.3 < F.x0) goal('yellow');
    }

    if (sp > 10) ballTrail.push({ x: ball.x, y: ball.y, life: 1 });
    ballTrail.forEach(t => (t.life -= 0.06 * dt));
    ballTrail = ballTrail.filter(t => t.life > 0);

    particles.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(0.95, dt); p.vy *= Math.pow(0.95, dt);
      p.life -= p.decay * dt;
    });
    particles = particles.filter(p => p.life > 0);
    if (shake > 0) shake = Math.max(0, shake - dt * 1.2);
  }

  /* ---------- Малювання ---------- */
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawField(time) {
    const half = F.goalH / 2;
    // Сітки воріт
    [[F.x0 - F.goalD, C.blue], [F.x1, C.boost]].forEach(([x, col]) => {
      ctx.save();
      ctx.fillStyle = col; ctx.globalAlpha = 0.16;
      ctx.fillRect(x, F.cy - half, F.goalD, F.goalH);
      ctx.globalAlpha = 0.35; ctx.strokeStyle = col; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= F.goalH; i += 12) { ctx.moveTo(x, F.cy - half + i); ctx.lineTo(x + F.goalD, F.cy - half + i); }
      for (let i = 0; i <= F.goalD; i += 12) { ctx.moveTo(x + i, F.cy - half); ctx.lineTo(x + i, F.cy + half); }
      ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 3;
      ctx.strokeRect(x, F.cy - half, F.goalD, F.goalH);
      ctx.restore();
    });

    ctx.save();
    ctx.strokeStyle = C.chalk; ctx.globalAlpha = 0.2; ctx.lineWidth = 2;
    roundRect(F.x0, F.y0, F.w, F.h, F.radius); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(F.cx, F.y0); ctx.lineTo(F.cx, F.y1); ctx.stroke();
    ctx.beginPath(); ctx.arc(F.cx, F.cy, Math.min(F.h * 0.2, 150), 0, Math.PI * 2); ctx.stroke();
    const boxW = Math.min(F.w * 0.09, 120), boxH = F.goalH * 1.7;
    ctx.strokeRect(F.x0, F.cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(F.x1 - boxW, F.cy - boxH / 2, boxW, boxH);
    ctx.globalAlpha = 0.5; ctx.fillStyle = C.chalk;
    ctx.beginPath(); ctx.arc(F.cx, F.cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Пігулки бусту
    pads.forEach((p, i) => {
      if (!p.on) return;
      const pulse = reduced ? 0.5 : (Math.sin(time / 400 + i) + 1) / 2;
      ctx.save();
      ctx.fillStyle = C.boost;
      ctx.globalAlpha = 0.12 + pulse * 0.12;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14 + pulse * 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }

  function drawBall() {
    // Слід
    ballTrail.forEach(t => {
      ctx.save();
      ctx.globalAlpha = t.life * 0.35;
      ctx.fillStyle = C.boost;
      ctx.beginPath(); ctx.arc(t.x, t.y, R * t.life * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    const r = R * ball.scale;
    if (r <= 0.5) return;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    // Тінь
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(r * 0.25, r * 0.9, r * 0.9, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#d7def0'); g.addColorStop(1, '#8796bf');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    // Шви, що обертаються
    ctx.clip();
    ctx.rotate(ball.rot);
    ctx.strokeStyle = 'rgba(10,28,74,.45)'; ctx.lineWidth = Math.max(1.5, r * 0.09);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath(); ctx.arc(r * 0.95, 0, r * 0.6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = C.boost;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCar() {
    if (!car.active) return;
    const L = CR * 2.1, Wd = CR * 1.25;
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    roundRect(-L / 2 + 4, -Wd / 2 + 6, L, Wd, Wd * 0.3); ctx.fill();
    // Колеса
    ctx.fillStyle = '#071233';
    [[-L * 0.3, -Wd * 0.55], [L * 0.22, -Wd * 0.55], [-L * 0.3, Wd * 0.55], [L * 0.22, Wd * 0.55]].forEach(([x, y]) => {
      roundRect(x - L * 0.11, y - Wd * 0.14, L * 0.22, Wd * 0.28, 3); ctx.fill();
    });
    // Кузов
    ctx.fillStyle = C.blue;
    roundRect(-L / 2, -Wd / 2, L, Wd, Wd * 0.32); ctx.fill();
    ctx.fillStyle = C.boost;
    ctx.fillRect(-L / 2 + 4, -Wd * 0.12, L - 8, Wd * 0.24);
    ctx.fillStyle = 'rgba(10,28,74,.85)';
    roundRect(-L * 0.12, -Wd * 0.36, L * 0.34, Wd * 0.72, 5); ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function frame(time) {
    if (!running) return;
    const dt = last ? clamp((time - last) / 16.67, 0.25, 2.5) : 1;
    last = time;
    step(dt);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    drawField(time);
    drawBall();
    drawCar();
    drawParticles();
    ctx.restore();
    requestAnimationFrame(frame);
  }

  function setRunning(on) {
    if (on === running) return;
    running = on;
    if (on) { last = 0; requestAnimationFrame(frame); }
  }
  function update() { setRunning(visible && !document.hidden); }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
  }
  update();

  window.UCPitch = {
    onGoal(fn) { goalListeners.push(fn); },
    onTouch(fn) { touchListeners.push(fn); },
    ball() { return { x: ball.x, y: ball.y }; },
    celebrate(x, y) { burst(x, y, 40, [C.boost, C.blue, C.chalk], 12); }
  };
})();
