/*
  Ownbox: блок «Как это работает» на главной (#crowd).
  Толпа идёт мимо; над одним человеком всплывает вопрос, Ownbox собирает товар (строка печатается),
  коробка летит к человеку по дуге, обратно приходит предзаказ, у человека появляется галочка.
  Механика по мотивам открытого React-компонента «crowd hero», переписана без React под наш CSP.
  Иллюстрации людей: Open Peeps, Pablo Stanley (CC0), лежат в /peeps.
  Картинки и анимация запускаются, только когда блок подходит к экрану; вне экрана, на скрытой вкладке
  и по кнопке «Пауза» в герое (событие ownbox:motion) цикл стоит.
  prefers-reduced-motion и автотесты (navigator.webdriver): один неподвижный кадр.
  Анимации на встроенных Web Animations (без Motion): так работает и в Safari. Конечное состояние
  ставится сразу, анимация только проигрывается поверх; ошибка в кадре не останавливает толпу.
  Тексты пузырей заданы ниже константами и вставляются через textContent.
*/
const sec = document.getElementById("crowd");
if (sec) init(sec);

function init(root) {
  const DATA = [
    { tag: "Вопрос", signal: "Где купить такой же коврик?", lab: "Ownbox · Товар", line: "Коврик для йоги с твоим именем", rtag: "Предзаказ", reply: "Беру два, когда отправка?" },
    { tag: "Комментарий", signal: "Скинь ссылку на шейкер!", lab: "Ownbox · Образец", line: "Шейкер в твоём цвете и с логотипом", rtag: "Предзаказ", reply: "Оформила, жду коробку" },
    { tag: "Директ", signal: "Каким шампунем ты моешь собаку?", lab: "Ownbox · Упаковка", line: "Шампунь для питомцев под твоим брендом", rtag: "Предзаказ", reply: "Возьму сразу два" },
    { tag: "На приёме", signal: "А где вы берёте такую расчёску?", lab: "Ownbox · Товар", line: "Расчёска с логотипом салона", rtag: "Предзаказ", reply: "Запишите мне одну" },
    { tag: "Вопрос", signal: "Что за масло для рук у тебя?", lab: "Ownbox · Товар", line: "Масло для рук с твоим именем", rtag: "Предзаказ", reply: "Добавила в предзаказ" },
  ];
  const PEEPS = Array.from({ length: 18 }, (_, i) => `/peeps/p${i + 1}.svg`);

  const O = window.ownbox || {};
  const frozen = !!navigator.webdriver || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPRING = "cubic-bezier(.3,1.5,.5,1)";
  const run = (el, frames, opts) => { if (frozen) return null; try { return el.animate ? el.animate(frames, opts) : null; } catch (e) { return null; } };
  const $ = (s) => root.querySelector(s);
  let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const COL = "#111", al = (o) => `rgba(17,17,17,${o})`;

  const fx = $(".cw-fx"), g = fx.getContext("2d");
  const crowd = $(".cw-crowd"), beacon = $(".cw-beacon"), btile = $(".cw-tile");
  const cbox = $(".cw-cbox"), clab = $(".cw-cbox .lab"), ctxt = $(".cw-cbox .txt");
  let W = 0, H = 0, CT = 0, CH = 0, BY = 0, dpr = 1;
  const size = () => {
    W = root.clientWidth; H = root.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    CT = crowd.offsetTop; CH = crowd.offsetHeight; BY = beacon.offsetTop + beacon.offsetHeight / 2;
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    P.forEach(fit);
  };

  /* ---------- The crowd: farther away = higher up, smaller and paler ---------- */
  const P = [];
  const N = () => Math.round(Math.min(26, Math.max(10, root.clientWidth / 60)));
  const restOpacity = (p) => (0.3 + 0.5 * p.d).toFixed(2);
  function fit(p) {
    p.h = CH * (0.55 + 0.45 * p.d); p.w = p.h * 0.4; p.top = CH * (0.04 + 0.34 * p.d);
    p.el.style.cssText = `top:${p.top.toFixed(1)}px;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;z-index:${p.locked ? 200 : 10 + ((p.d * 80) | 0)}`;
  }
  function place(p, anywhere) {
    p.d = rnd(); p.dir = rnd() < 0.5 ? 1 : -1; p.speed = 108 / (12 + rnd() * 26);
    p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
    p.v = 1; p.state = "walk"; p.reached = false; p.locked = false; p.ph = rnd() * 6.283; p.f = 1.5 + p.speed * 0.22; p.bob = 0; p.px = (p.x / 100) * W;
    p.el.className = "cw-pw"; fit(p);
    p.img.src = PEEPS[(rnd() * PEEPS.length) | 0];
    p.img.style.opacity = restOpacity(p); p.img.style.transform = `scaleX(${p.dir})`;
    p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,0,0)`;   /* spread out even before the first frame */
  }
  const head = (p) => [p.px, CT + p.top + p.h * 0.075 + p.bob];

  /* ---------- Up to three reaches at once (one on phones, where two bubbles would not fit) ---------- */
  const S = Array.from({ length: root.clientWidth < 700 ? 1 : 3 }, () => {
    const tip = document.createElement("div"); tip.className = "cw-tip";
    const box = document.createElement("div"); box.className = "cw-tbox"; tip.appendChild(box); root.appendChild(tip);
    return { tip, box, p: null, bw: 0 };
  });
  const fill = (s, cls, tag, text) => {
    const b = s.box; b.textContent = "";
    const t = document.createElement("span"); t.className = "cw-tg " + cls; t.textContent = tag;
    b.append(t, document.createTextNode(text)); s.bw = b.offsetWidth;
  };
  const pop = (el, on) => {
    el.style.transform = `scale(${on ? 1 : 0})`; el.style.opacity = on ? "1" : "0";
    run(el, on ? [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }] : [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0)", opacity: 0 }],
      on ? { duration: 380, easing: SPRING } : { duration: 200, easing: "ease-in" });
  };
  const flip = (s) => {
    const d = s.d, set = () => { s.box.className = "cw-tbox reply"; fill(s, "ok", d.rtag, d.reply); };
    const a = run(s.box, [{ transform: "scale(1) rotateX(0deg)" }, { transform: "scale(1) rotateX(90deg)" }], { duration: 140, easing: "ease-in", fill: "forwards" });
    const after = () => { if (a) a.cancel(); set(); run(s.box, [{ transform: "scale(1) rotateX(-90deg)" }, { transform: "scale(1) rotateX(0deg)" }], { duration: 360, easing: SPRING }); };
    if (a && a.finished) a.finished.then(after, after); else after();
  };
  const hop = (p) => { run(p.hp, [{ transform: "none" }, { transform: "translateY(-24px) scale(1.05)", offset: 0.45 }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.3,0,.3,1)" }); };
  const bump = (k) => { run(btile, [{ transform: "scale(1)" }, { transform: `scale(${k})` }, { transform: "scale(1)" }], { duration: 450, easing: "cubic-bezier(.3,0,.2,1)" }); };
  const hit = (c) => { if (frozen) return; const e = $(".cw-h .cw-ph." + c); e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); };

  let side = 1, di = 0, nextAt = 0.6, comp = null;
  function pick() {
    const act = S.filter((s) => s.p).map((s) => s.p.px), cx = W / 2, gap = Math.min(400, W * 0.42);
    const ok = (p) => {
      if (p.state !== "walk" || p.reached || p.d < 0.35) return false;
      const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
      return p.px > W * 0.13 && p.px < W * 0.87 && f > W * 0.1 && f < W * 0.9 && Math.abs(p.px - cx) > Math.max(70, W * 0.1) && act.every((a) => Math.abs(a - p.px) > gap);
    };
    let c = P.filter(ok); const pref = c.filter((p) => (p.px - cx) * side > 0); if (pref.length) c = pref;
    if (!c.length) return null; side = -side; return c[(rnd() * c.length) | 0];
  }
  function start(now) {
    const s = S.find((s) => !s.p); if (!s) { nextAt = now + 0.2; return; }
    const p = pick(); if (!p) { nextAt = now + 0.3; return; }
    s.p = p; s.d = DATA[di++ % DATA.length]; s.t0 = now; s.st = 0; s.ly = 0; nextAt = now + 2.4;
    p.state = "locked"; p.locked = true; fit(p); p.img.style.opacity = "1"; p.img.style.transform = `scaleX(${p.dir}) scale(1.06)`;
  }

  /* A small taped parcel instead of an envelope */
  const parcel = (x, y, rot, sc) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha = 1; g.setLineDash([]);
    g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 12; g.fillStyle = "#fff"; g.strokeStyle = COL; g.lineWidth = 2; g.lineJoin = "round";
    g.beginPath(); if (g.roundRect) g.roundRect(-14, -11, 28, 22, 3); else g.rect(-14, -11, 28, 22); g.fill(); g.shadowBlur = 0; g.stroke();
    g.beginPath(); g.moveTo(-14, -4); g.lineTo(14, -4); g.moveTo(0, -11); g.lineTo(0, -4); g.stroke(); g.restore();
  };

  function drawReach(s, a, now, hx, hy) {
    const p = s.p, P0 = [W / 2, BY], P1 = [(P0[0] + hx) / 2, Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07)];
    const B = (u) => { const v = 1 - u; return [v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx, v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy]; };
    const seg = (u0, u1, n) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = B(u0 + ((u1 - u0) * i) / n); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); };
    g.strokeStyle = COL; g.lineCap = "round";
    if (a < 3.75) { /* target ring locks onto the head */
      const R = p.w * 0.3, k = Math.min(1, a / 0.5), e = 1 - Math.pow(1 - k, 3);
      g.save(); g.translate(hx, hy); g.rotate(now * 1.2); g.globalAlpha = 0.85 * k; g.lineWidth = 2; g.setLineDash([R * 0.5, R * 0.285]); g.beginPath(); g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832); g.stroke(); g.restore();
    }
    if (a < 6.2) { /* the thread: dashed while aiming, solid while the preorder comes back */
      g.save(); g.lineWidth = 1.2;
      if (a < 3.75) { g.globalAlpha = 0.55; g.setLineDash([3, 6]); g.lineDashOffset = -now * 24; seg(0, Math.min(1, a / 0.6), 28); }
      else { g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4); seg(0, 1, 28); }
      g.restore();
    }
    if (a >= 2.9 && a < 3.75) { /* the parcel flies along the arc */
      const u = ease((a - 2.9) / 0.85); g.save();
      for (let i = 0; i < 14; i++) { const u1 = u - (0.46 * i) / 14, u0 = u - (0.46 * (i + 1)) / 14; if (u1 <= 0) break; const f = 1 - i / 14; g.globalAlpha = f * 0.12; g.lineWidth = 14 * f; seg(Math.max(0, u0), u1, 3); g.globalAlpha = f * 0.9; g.lineWidth = 4 * f + 1; seg(Math.max(0, u0), u1, 3); }
      g.restore(); const q = B(u), q2 = B(Math.min(1, u + 0.02)), dx = q2[0] - q[0];
      parcel(q[0], q[1], Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) * (dx >= 0 ? 1 : -1) * 0.6, Math.min(1, (a - 2.9) / 0.15));
    }
    if (a >= 3.75 && a < 4.4) { /* it lands */
      const k = (a - 3.75) / 0.65, e = 1 - Math.pow(1 - k, 3); g.save(); g.globalAlpha = 1 - k; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, p.w * 0.25 + e * p.w * 0.35, 0, 6.2832); g.stroke(); g.lineWidth = 2;
      for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.2832 + s.t0, r0 = p.w * 0.35 + e * p.w * 0.25, r1 = r0 + 12 * (1 - k); g.beginPath(); g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0); g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1); g.stroke(); }
      g.restore();
    }
    if (a >= 5.3 && a < 6) { /* the preorder travels back to Ownbox */
      const u = 1 - ease((a - 5.3) / 0.7); g.save();
      for (let i = 0; i < 8; i++) { const u0 = u + (0.22 * i) / 8, u1 = u + (0.22 * (i + 1)) / 8; if (u0 >= 1) break; g.globalAlpha = (1 - i / 8) * 0.7; g.lineWidth = 3 * (1 - i / 10); seg(u0, Math.min(1, u1), 3); }
      const q = B(u); g.globalAlpha = 1; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 10; g.fillStyle = COL; g.beginPath(); g.arc(q[0], q[1], 6, 0, 6.2832); g.fill(); g.shadowBlur = 0; g.fillStyle = "#fff"; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 6.2832); g.fill(); g.restore();
    }
  }

  let mx = 0, tmx = 0;
  const onMove = (e) => { tmx = (e.clientX - root.getBoundingClientRect().left) / W - 0.5; };
  if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", onMove, { passive: true });

  function tick(now, dt, draw) {
    mx += (tmx - mx) * Math.min(1, dt * 4);
    for (const p of P) {
      const tv = p.state === "walk" ? 1 : p.state === "locked" ? 0.45 : 0; p.v += (tv - p.v) * Math.min(1, dt * 5);
      p.x += p.dir * p.speed * p.v * dt; if ((p.x > 111 || p.x < -11) && p.state === "walk") place(p, false);
      const s = Math.sin(now * Math.PI * p.f + p.ph); p.bob = -Math.abs(s) * (1.5 + 2.5 * p.d) * p.v; p.px = (p.x / 100) * W - mx * p.d * W * 0.02;
      if (draw) p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,${p.bob.toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`;
    }
    if (now >= nextAt) start(now);
    if (draw) g.clearRect(0, 0, W, H);
    for (const s of S) {
      if (!s.p) continue; const a = now - s.t0, p = s.p, d = s.d;
      if (s.st < 1 && a >= 0.9) { s.st = 1; s.box.className = "cw-tbox"; fill(s, "q", d.tag, d.signal); pop(s.box, true); hit("p1"); }
      if (s.st < 2 && a >= 1.8) { s.st = 2; comp = { d, t0: now, n: -1 }; clab.textContent = d.lab; ctxt.textContent = ""; pop(cbox, true); }
      if (s.st < 3 && a >= 2.9) { s.st = 3; if (comp && comp.d === d) { pop(cbox, false); comp = null; } bump(1.16); }
      if (s.st < 4 && a >= 3.75) { s.st = 4; p.state = "read"; p.reached = true; p.img.style.filter = "drop-shadow(0 0 10px rgba(255,255,255,.9))"; hop(p); }
      if (s.st < 5 && a >= 4.45) { s.st = 5; flip(s); hit("p2"); }
      if (s.st < 6 && a >= 6) { s.st = 6; bump(1.1); p.el.classList.add("done"); }
      if (s.st < 7 && a >= 6.7) { s.st = 7; pop(s.box, false); p.state = "walk"; p.locked = false; fit(p); p.img.style.transform = `scaleX(${p.dir})`; p.img.style.opacity = "0.9"; p.img.style.filter = ""; }
      if (a >= 7.1) { s.p = null; continue; }
      if (draw) {
        const [hx, hy] = head(p); s.hx = hx; s.ty = hy - p.h * 0.06 - 18;
        let lift = 0; for (const o of S) if (o !== s && o.p && o.t0 < s.t0 && Math.abs(o.hx - hx) < 350 && Math.abs(o.ty - s.ty) < o.box.offsetHeight + 10) lift = -(o.box.offsetHeight + 10); /* two bubbles never sit on each other */
        s.ly += (lift - s.ly) * Math.min(1, dt * 8);
        const bw = s.bw || s.box.offsetWidth, left = Math.max(8, Math.min(W - 8 - bw, hx - bw / 2));
        s.tip.style.transform = `translate(${left.toFixed(1)}px,${(s.ty + s.ly).toFixed(1)}px)`;
        s.box.style.setProperty("--ax", `${Math.max(14, Math.min(bw - 14, hx - left)).toFixed(1)}px`);
        drawReach(s, a, now, hx, hy);
      }
    }
    if (comp) { const L = comp.d.line, n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length); if (n !== comp.n) { comp.n = n; ctxt.textContent = L.slice(0, n); } }
  }

  /* ---------- Start lazily, run only while visible ---------- */
  let started = false, visible = false, paused = !!O.paused, raf = 0, last = 0, now = 0;
  function build() {
    started = true;
    for (let i = 0, n = N(); i < n; i++) {
      const el = document.createElement("div");
      el.innerHTML = '<div class="cw-pe"><div class="cw-hp"><img alt="" draggable="false" decoding="async"><i class="cw-ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const p = { el, pe: el.firstChild, hp: el.firstChild.firstChild, img: el.querySelector("img") };
      P.push(p);
    }
    size();
    P.forEach((p) => place(p, true));
    new ResizeObserver(size).observe(root);
    if (frozen) { /* reduced motion and screenshots: run until a parcel is in the air, then hold that frame */
      let i = 0; for (; i < 1500; i++) { tick(i / 60, 1 / 60, false); if (i > 420 && S.filter((s) => s.p).length >= Math.min(2, S.length) && S.some((s) => s.p && i / 60 - s.t0 > 3.3 && i / 60 - s.t0 < 3.4)) break; }
      tick(i / 60, 0, true); $(".cw-h .cw-ph.p1").classList.add("lit");
      addEventListener("resize", () => tick(i / 60, 0, true));
    } else {
      run(crowd, [{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
      run(btile, [{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 700, delay: 300, easing: SPRING, fill: "backwards" });
    }
  }
  let failed = false;
  const loop = (ms) => {
    raf = requestAnimationFrame(loop);   /* scheduled first, so one bad frame never stops the crowd */
    const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)); last = ms; now += dt;
    try { tick(now, dt, true); } catch (e) { if (!failed) { failed = true; console.error("Ownbox crowd:", e); } }
  };
  function sync() {
    const run = started && !frozen && visible && !paused && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !started) { try { build(); } catch (e) { console.error("Ownbox crowd:", e); } }
    sync();
  }, { rootMargin: "300px 0px" }).observe(root);
  addEventListener("ownbox:motion", (ev) => { paused = ev.detail.paused; sync(); });
  document.addEventListener("visibilitychange", sync);
}
