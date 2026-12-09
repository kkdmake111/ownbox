/*
  Ownbox: анимации главной при прокрутке. Motion 15 (motion.dev, MIT) лежит в /vendor.
  - коробка в герое смещается на 0,12 от прокрутки;
  - манифест заливается из серого в белый по порядку чтения, мягкий край в 3 слова;
  - панель «Твой бренд, твой магазин, твоя выручка»: счётчики и кружки задач при появлении;
  - разделы ниже появляются по мере прокрутки.
  ?rec=1 (запись всей страницы одним кадром): то же самое идёт по таймеру, а не по прокрутке.
  prefers-reduced-motion: ничего не двигается, всё сразу залито и досчитано.
  Скрытые состояния ставит только этот скрипт: если он не загрузится, страница показана целиком.
  Появление разделов, кружки и счётчики работают на встроенных IntersectionObserver и Web Animations:
  элемент сначала становится видимым, анимация только проигрывается поверх, поэтому в Safari ничего не остаётся скрытым.
  Motion (/vendor) подгружается отдельно и нужен только для заливки манифеста при прокрутке.
*/

const O = window.ownbox || {};
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rec = /[?&]rec=1\b/.test(location.search);
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const u = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--u")) || 1;
/* Calls cb once when el is `amount` visible */
const seen = (el, cb, amount = 0.2) => {
  if (!("IntersectionObserver" in window)) { cb(); return; }
  const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); cb(); } }, { threshold: amount });
  o.observe(el);
};
/* Shows el for good, then plays frames on top of it (the first frame holds during the delay) */
const play = (el, frames, ms, delay = 0, easing = "cubic-bezier(.23,1,.32,1)") => {
  el.style.opacity = ""; el.style.transform = "";
  try { if (el.animate) el.animate(frames, { duration: ms, delay, easing, fill: "backwards" }); } catch (e) {}
};

/* ---------- Statement: one span per word ---------- */
const say = $("#say");
let words = [];
if (say) {
  const text = say.textContent.replace(/\s+/g, " ").trim().split(" ");
  say.textContent = "";
  words = text.map((w, i) => {
    const s = document.createElement("span");
    s.className = "wd"; s.textContent = w;
    say.appendChild(s);
    if (i < text.length - 1) say.appendChild(document.createTextNode(" "));
    return s;
  });
}
const G0 = 0x6f, G1 = 0xf4;
function fill(p) {                       // p: 0..1 through the statement
  const n = words.length, edge = 3, head = p * (n + edge);
  words.forEach((w, i) => {
    const t = clamp01((head - i) / edge);
    const c = Math.round(G0 + (G1 - G0) * t);
    w.style.color = `rgb(${c},${c},${c})`;
  });
}

/* ---------- Trust panel: counters and job discs ---------- */
const discs = $$("#discs li");
const trustNums = $$("[data-trust-count]");
const money = $("#money");
function trustIn() {
  trustNums.forEach((el) => O.countUp ? O.countUp(el, +el.dataset.trustCount, 1400, 150) : null);
  discs.forEach((d, i) =>
    play(d, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none" }], 550, 100 + i * 70, "cubic-bezier(.3,1.4,.6,1)")
  );
}

/* ---------- Reduced motion: show everything filled and counted ---------- */
if (reduce) {
  fill(1);
} else if (rec) {
  /* ---------- Recorder: the whole page is one frame, so run scroll-driven parts on time ---------- */
  fill(0);
  discs.forEach((d) => { d.style.opacity = "0"; d.style.transform = "scale(.4)"; });
  trustNums.forEach((el) => { el.textContent = "0"; });
  const t0 = performance.now();
  let trustDone = false, liftDone = false;
  const scene = $("#scene");
  (function tick(now) {
    const t = (now - t0) / 1000;
    fill(clamp01((t - 1.3) / (4.2 - 1.3)));
    if (!trustDone && t >= 3.5) { trustDone = true; trustIn(); }
    if (!liftDone && t >= 5.3 && money) { liftDone = true; try { money.animate([{ transform: "none" }, { transform: `translateY(${-6 * u()}px)` }], { duration: 600, easing: "cubic-bezier(.23,1,.32,1)", fill: "forwards" }); } catch (e) {} }
    if (scene) scene.style.transform = `translateY(${(t * 6).toFixed(1)}px)`;   // slow drift throughout
    if (t < 12) requestAnimationFrame(tick);
  })(t0);
} else {
  /* ---------- Hero: the box drifts at 0.12 × scroll ---------- */
  const scene = $("#scene"), hero = $("#hero");
  if (scene && hero) {
    let raf = 0;
    const drift = () => { raf = 0; if (scrollY < hero.offsetHeight + 200) scene.style.transform = `translateY(${(scrollY * 0.12).toFixed(1)}px)`; };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(drift); }, { passive: true });
    drift();
  }

  /* ---------- Statement fills as it scrolls through the viewport ---------- */
  if (say) {
    fill(0);
    import("/vendor/motion.min.js")
      .then((m) => m.scroll((p) => fill(p), { target: say, offset: ["start 0.85", "end 0.45"] }))
      .catch(() => fill(1));
  }

  /* ---------- Trust panel ---------- */
  const panel = $("#panel");
  if (panel) {
    discs.forEach((d) => { d.style.opacity = "0"; d.style.transform = "scale(.4)"; });
    trustNums.forEach((el) => { el.textContent = "0"; });
    seen(panel, trustIn, 0.35);
  }

  /* ---------- Sections below: gentle reveals ---------- */
  const prep = (el, y) => { el.style.opacity = "0"; el.style.transform = `translateY(${y}px)`; };
  function reveal(trigger, els, y = 24, each = 0.08, amount = 0.2) {
    els = els.filter(Boolean);
    if (!trigger || !els.length) return;
    els.forEach((el) => prep(el, y));
    seen(trigger, () => {
      els.forEach((el, i) => play(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], 800, i * each * 1000));
    }, amount);
  }

  $$(".sec .head").forEach((h) => reveal(h, $$(".label, h2, .lead", h), 20, 0.08, 0.4));
  reveal($(".steps"), $$(".step"), 30, 0.1);
  reveal($(".calc"), [$(".calc")], 40, 0, 0.15);
  reveal($(".kpis"), $$(".kpi"), 24, 0.08, 0.3);
  reveal($("#fall"), [$("#fall")], 30, 0, 0.15);
  reveal($(".board"), [$(".board")], 30, 0, 0.15);
  reveal($(".split"), $$(".side"), 36, 0.12, 0.2);
  reveal($(".tickets"), $$(".ticket"), 50, 0.12, 0.2);
  reveal($(".fees"), [$(".fees")], 24, 0, 0.2);
  reveal($(".casting"), [$(".ccard"), $(".pilot")], 30, 0.12, 0.2);
  reveal($(".faq"), $$(".faq details"), 16, 0.06, 0.1);

  // Final heading: lines rise one by one
  const finalH = $(".final h2");
  if (finalH) reveal(finalH, $$("span", finalH), 50, 0.1, 0.4);

  // KPI counters
  $$("[data-count]").forEach((b) => {
    const end = parseFloat(b.dataset.count), dec = +(b.dataset.dec || 0), suf = b.dataset.suffix || "";
    const finalHTML = b.innerHTML;
    const nf = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    b.textContent = nf.format(0) + suf;
    seen(b, () => {
      const t0 = performance.now() + 150;
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1400)), e = 1 - Math.pow(1 - k, 4);
        if (k < 1) { b.textContent = nf.format(end * e) + suf; requestAnimationFrame(step); } else b.innerHTML = finalHTML;
      };
      requestAnimationFrame(step);
    }, 0.6);
  });
}
