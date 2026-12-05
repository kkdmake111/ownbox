/*
  Ownbox: анимации главной при прокрутке. Motion 15 (motion.dev, MIT) лежит в /vendor.
  - коробка в герое смещается на 0,12 от прокрутки;
  - манифест заливается из серого в белый по порядку чтения, мягкий край в 3 слова;
  - панель «Твой бренд, твой магазин, твоя выручка»: счётчики и кружки задач при появлении;
  - разделы ниже появляются по мере прокрутки.
  ?rec=1 (запись всей страницы одним кадром): то же самое идёт по таймеру, а не по прокрутке.
  prefers-reduced-motion: ничего не двигается, всё сразу залито и досчитано.
  Скрытые состояния ставит только этот скрипт: если он не загрузится, страница показана целиком.
*/
import { animate, scroll, inView } from "/vendor/motion.min.js";

const O = window.ownbox || {};
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rec = /[?&]rec=1\b/.test(location.search);
const EASE = [0.23, 1, 0.32, 1];
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const u = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--u")) || 1;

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
    animate(d, { scale: [0.4, 1], opacity: [0, 1] }, { duration: 0.55, delay: 0.1 + i * 0.07, ease: [0.3, 1.4, 0.6, 1] })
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
    if (!liftDone && t >= 5.3 && money) { liftDone = true; animate(money, { y: [0, -6 * u()] }, { duration: 0.6, ease: EASE }); }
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
    scroll((p) => fill(p), { target: say, offset: ["start 0.85", "end 0.45"] });
  }

  /* ---------- Trust panel ---------- */
  const panel = $("#panel");
  if (panel) {
    discs.forEach((d) => { d.style.opacity = "0"; d.style.transform = "scale(.4)"; });
    trustNums.forEach((el) => { el.textContent = "0"; });
    inView(panel, () => { trustIn(); }, { amount: 0.35 });
  }

  /* ---------- Sections below: gentle reveals ---------- */
  const prep = (el, y) => { el.style.opacity = "0"; el.style.transform = `translateY(${y}px)`; };
  function reveal(trigger, els, y = 24, each = 0.08, amount = 0.2) {
    els = els.filter(Boolean);
    if (!trigger || !els.length) return;
    els.forEach((el) => prep(el, y));
    inView(trigger, () => {
      els.forEach((el, i) =>
        animate(el, { opacity: [0, 1], y: [y, 0] }, { duration: 0.8, delay: i * each, ease: EASE })
          .then(() => { el.style.transform = ""; })
      );
    }, { amount });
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
    inView(b, () => {
      animate(0, end, {
        duration: 1.4, delay: 0.15, ease: [0.16, 1, 0.3, 1],
        onUpdate: (v) => { b.textContent = nf.format(v) + suf; },
        onComplete: () => { b.innerHTML = finalHTML; },
      });
    }, { amount: 0.6 });
  });
}
