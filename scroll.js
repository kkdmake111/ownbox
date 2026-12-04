/*
  Ownbox: анимации главной при прокрутке.
  Библиотека Motion 15 (motion.dev, github.com/motiondivision/motion, MIT) лежит в /vendor, внешних запросов нет.
  Скрытые состояния ставит только этот скрипт: если он не загрузится, страница выглядит как раньше.
  При prefers-reduced-motion остаются короткие появления без сдвигов, параллакса и счётчиков.
*/
import { animate, scroll, inView, stagger } from "/vendor/motion.min.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mq = (q) => matchMedia(q).matches;
const EASE = [0.23, 1, 0.32, 1];        // тот же ease-out, что в CSS (--ease-out)
const POP = [0.3, 1.35, 0.6, 1];         // мягкий перелёт для штампа и билетов
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const after = (ctrl, fn) => Promise.resolve(ctrl && (ctrl.finished || ctrl)).then(fn, () => {});

document.documentElement.classList.add("mo");

/* ---------- helpers ---------- */

// Hidden start state, written before the element is seen
function prep(el, f) {
  el.style.opacity = "0";
  const t = [];
  if (f.x) t.push(`translateX(${f.x}px)`);
  if (f.y) t.push(`translateY(${f.y}px)`);
  if (f.rotate != null) t.push(`rotate(${f.rotate}deg)`);
  if (f.scale != null) t.push(`scale(${f.scale})`);
  if (t.length) el.style.transform = t.join(" ");
  if (f.blur) el.style.filter = `blur(${f.blur}px)`;
}

// Prepares elements and returns a function that plays their entrance
function entrance(els, from = {}, o = {}) {
  els = els.filter(Boolean);
  const F = (el, i) => (reduce ? {} : typeof from === "function" ? from(el, i) : from);
  const T = (el, i) => (typeof o.to === "function" ? o.to(el, i) : o.to || {});
  els.forEach((el, i) => prep(el, F(el, i)));
  return () =>
    els.forEach((el, i) => {
      const f = F(el, i), t = T(el, i), k = { opacity: [0, t.opacity ?? 1] };
      if (f.x != null) k.x = [f.x, t.x ?? 0];
      if (f.y != null) k.y = [f.y, t.y ?? 0];
      if (f.rotate != null) k.rotate = [f.rotate, t.rotate ?? 0];
      if (f.scale != null) k.scale = [f.scale, t.scale ?? 1];
      if (f.blur) k.filter = [`blur(${f.blur}px)`, "blur(0px)"];
      const c = animate(el, k, {
        duration: reduce ? 0.35 : o.duration ?? 0.8,
        ease: reduce ? "easeOut" : o.ease ?? EASE,
        delay: (reduce ? 0 : o.delay ?? 0) + i * (reduce ? 0.03 : o.each ?? 0.08),
      });
      if (f.blur) after(c, () => { el.style.filter = ""; });
    });
}

// Plays the entrance once, when the trigger scrolls into view
function reveal(trigger, els, from, o = {}) {
  if (!trigger) return;
  const go = entrance(els, from, o);
  inView(trigger, () => { go(); }, { amount: o.amount ?? 0.2 });
}

// Wraps every word of a plain-text element in spans, returns the inner spans
function splitWords(el, cls) {
  const words = el.textContent.replace(/[\n\t]+/g, " ").trim().split(/ +/);
  el.textContent = "";
  return words.map((w, i) => {
    const outer = document.createElement("span");
    outer.className = cls;
    const inner = document.createElement("span");
    inner.textContent = w;
    outer.appendChild(inner);
    el.appendChild(outer);
    if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    return inner;
  });
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* ---------- 0. Полоса прочтения под шапкой ---------- */
const bar = document.createElement("div");
bar.className = "progress";
bar.setAttribute("aria-hidden", "true");
document.body.appendChild(bar);
scroll((p) => { bar.style.transform = `scaleX(${p.toFixed(4)})`; });

/* ---------- 1. Герой уходит вверх, коробка отъезжает вглубь ---------- */
const hero = $("#hero");
if (hero && !reduce) {
  const opt = { target: hero, offset: ["start start", "end start"] };
  scroll(animate(".hero-copy", { y: [0, -90], opacity: [1, 0] }, { ease: "linear" }), opt);
  scroll(animate("#scene", { y: [0, 140], scale: [1, 0.88], opacity: [1, 0.25] }, { ease: "linear" }), opt);
}

/* ---------- 2. Заголовки разделов: слова поднимаются из-под строки ---------- */
$$("main h2").forEach((h) => {
  if (reduce) { reveal(h, [h], {}, { amount: 0.5 }); return; }
  const inners = splitWords(h, "w");
  inners.forEach((s) => { s.style.transform = "translateY(120%)"; });
  inView(h, () => {
    const c = animate(inners, { y: ["120%", "0%"] }, { duration: 0.9, ease: EASE, delay: stagger(0.06) });
    after(c, () => h.querySelectorAll(".w").forEach((w) => w.classList.add("done")));
  }, { amount: 0.5 });
});

// Подзаголовки и сноски под заголовками
$$("main .wrap > .lead, .problem .sub, .assume").forEach((el) =>
  reveal(el, [el], { y: 18, blur: 6 }, { delay: 0.18, amount: 0.4 })
);

/* ---------- 3. Цитата «проблемы» проявляется слово за словом по мере чтения ---------- */
const quote = $(".problem .quote");
if (quote && !reduce) {
  const words = splitWords(quote, "qw");
  const n = words.length;
  words.forEach((w) => { w.style.opacity = "0.18"; });
  scroll((p) => {
    words.forEach((w, i) => { w.style.opacity = (0.18 + 0.82 * clamp01(p * (n + 3) - i)).toFixed(3); });
  }, { target: quote, offset: ["start 0.9", "end 0.45"] });
}

/* ---------- 4. Плёнка: кадры проявляются, перфорация и кадры едут вместе с прокруткой ---------- */
const film = $(".film");
if (film) {
  reveal($(".frames"), $$(".frame"), { y: 48, blur: 4 }, { each: 0.12, duration: 0.9, amount: 0.25 });
  if (!reduce) {
    const opt = { target: film, offset: ["start end", "end start"] };
    scroll((p) => film.style.setProperty("--fx", (-p * 360).toFixed(1) + "px"), opt);
    if (mq("(min-width: 1001px)")) scroll(animate(".frames", { x: [40, -40] }, { ease: "linear" }), opt);
  }
}

/* ---------- 5. Калькулятор: светлый лист разворачивается, папка ложится на стол, штамп ---------- */
const paper = $("#calc");
if (paper && !reduce) {
  scroll(
    animate(paper, { clipPath: ["inset(0% 5% 0% 5% round 28px)", "inset(0% 0% 0% 0% round 0px)"] }, { ease: "linear" }),
    { target: paper, offset: ["start end", "start 0.2"] }
  );
}
const dossier = $(".dossier");
if (dossier) {
  const goFile = entrance([dossier], { y: 90, rotate: -2 }, { duration: 1.1 });
  const goTab = entrance([$(".tab", dossier)], { y: 16 }, { delay: 0.45, duration: 0.6 });
  const goStamp = entrance([$(".stamp", dossier)], { scale: 1.9, rotate: -26 }, {
    to: { rotate: -8, opacity: 0.72 }, ease: POP, duration: 0.5, delay: 0.8,
  });
  inView(dossier, () => { goFile(); goTab(); goStamp(); }, { amount: 0.2 });
}

/* ---------- 6. Цифры в открытую: карточки, счётчики, галочка, таблица ---------- */
reveal($(".kpis"), $$(".kpi"), { y: 28 }, { each: 0.1, amount: 0.3 });

$$("[data-count]").forEach((b) => {
  if (reduce) return;
  const end = parseFloat(b.dataset.count), dec = +(b.dataset.dec || 0), suf = b.dataset.suffix || "";
  const finalHTML = b.innerHTML;
  const nf = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  b.textContent = nf.format(0) + suf;
  inView(b, () => {
    animate(0, end, {
      duration: 1.5, delay: 0.15, ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { b.textContent = nf.format(v) + suf; },
      onComplete: () => { b.innerHTML = finalHTML; },
    });
  }, { amount: 0.6 });
});

const tick = $(".kpi b.yes path");
if (tick && !reduce) {
  tick.setAttribute("pathLength", "1");
  tick.style.strokeDasharray = "1";
  tick.style.strokeDashoffset = "1";
  inView(tick.closest(".kpi"), () => {
    animate(tick, { strokeDashoffset: [1, 0] }, { duration: 0.6, delay: 0.55, ease: EASE });
  }, { amount: 0.6 });
}

reveal($(".fall"), [$(".fall")], { y: 40 }, { amount: 0.2 });

const board = $(".board");
if (board) {
  reveal(board, [board], { y: 40 }, { amount: 0.15 });
  reveal($("table", board), $$("tbody tr", board), { x: -24 }, { delay: 0.25, each: 0.1, amount: 0.4 });
  reveal($(".board-foot", board), [$(".board-foot", board)], { y: 16 }, { delay: 0.2, amount: 0.6 });
}

/* ---------- 7. Кто что делает: половины съезжаются, пункты по очереди ---------- */
const split = $(".split");
if (split) {
  const sideBySide = mq("(min-width: 821px)");
  const sides = $$(".side", split);
  reveal(split, sides, (el, i) => (sideBySide ? { x: i ? 50 : -50 } : { y: 36 }), { duration: 0.9, each: 0.1, amount: 0.25 });
  sides.forEach((s) => reveal(s, $$("li", s), { y: 12 }, { delay: 0.35, each: 0.06, amount: 0.3 }));
}

/* ---------- 8. Пакеты: билеты раздаются веером ---------- */
// Веер только когда билеты стоят в ряд: в одну колонку наклон вывел бы их за край экрана
const fan = mq("(min-width: 981px)");
reveal($(".tickets"), $$(".ticket"), (el, i) => ({ y: 90, rotate: fan ? [-5, 0, 5][i] || 0 : 0 }), {
  ease: POP, duration: 1, each: 0.12, amount: 0.2,
});
const fees = $(".fees");
if (fees) {
  reveal(fees, [fees], { y: 30 }, { amount: 0.2 });
  reveal($("ul", fees), $$("li", fees), { x: -14 }, { delay: 0.2, each: 0.07, amount: 0.3 });
}

/* ---------- 9. Категории и пилот ---------- */
reveal($(".casting"), $$(".casting .card"), { y: 40 }, { each: 0.12, amount: 0.25 });
$$(".types").forEach((t) => reveal(t, $$(".type", t), { scale: 0.85, y: 8 }, { delay: 0.25, each: 0.035, duration: 0.5, amount: 0.5 }));

/* ---------- 10. Вопросы ---------- */
reveal($(".faq"), $$(".faq details"), { y: 18 }, { each: 0.07, amount: 0.1 });

/* ---------- 11. Финал: заголовок вырастает, кнопка появляется последней ---------- */
const final = $(".final");
if (final) {
  if (!reduce) {
    scroll(animate(".final h2", { scale: [0.86, 1] }, { ease: "linear" }), { target: final, offset: ["start end", "center center"] });
  }
  reveal(final, [$(".final .cta-row"), $(".final .agree")], { y: 20 }, { delay: 0.5, each: 0.1, amount: 0.4 });
}
