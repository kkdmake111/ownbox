/* Ownbox: главная. WhatsApp-ссылки, анимация загрузки (Web Animations), плашка навигации,
   пауза 3D, мобильная кнопка, калькулятор и график «Куда уходят деньги». */
(function () {
  // ==== Контакт: 8 777 776 69 17 в международном формате ====
  var WHATSAPP = "77777766917";
  // ============================================================

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rec = /[?&]rec=1\b/.test(location.search);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var EASE = "cubic-bezier(.23,1,.32,1)";
  window.ownbox = { paused: false, reduce: reduce, rec: rec };

  /* ---------- WhatsApp ---------- */
  var waText = encodeURIComponent("Привет! Хочу расчёт прибыли для своего бренда.");
  $$(".js-wa").forEach(function (a) {
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + waText;
    a.target = "_blank"; a.rel = "noopener";
    a.addEventListener("click", function () {
      var sec = a.closest("section[id]");
      var where = a.getAttribute("data-wa") || (a.closest(".sticky-cta") ? "sticky" : sec ? sec.id : "page");
      try {
        window.va("event", { name: "whatsapp_click", data: { location: where } });   // Analytics → Events (Pro)
        window.va("pageview", { route: "/goal/whatsapp", path: "/goal/whatsapp" });  // Analytics → Pages, any plan
      } catch (e) {}
    });
  });
  var y = document.getElementById("y"); if (y) y.textContent = new Date().getFullYear();

  /* ---------- Nav pill: the black pill slides to the hovered or focused link ---------- */
  var pill = $("#pill");
  if (pill) {
    var ind = $(".ind", pill), links = $$("a", pill);
    var current = function () { return links.filter(function (a) { return a.classList.contains("on") && a.offsetWidth; })[0]; };
    var move = function (a) {
      if (!a || !a.offsetWidth) { ind.style.width = "0px"; return; }
      ind.style.width = a.offsetWidth + "px";
      ind.style.transform = "translateX(" + a.offsetLeft + "px)";
      links.forEach(function (l) { l.classList.toggle("on", l === a); });
    };
    var home = current();
    var settle = function () { move(home && home.offsetWidth ? home : null); };
    links.forEach(function (a) {
      a.addEventListener("mouseenter", function () { move(a); });
      a.addEventListener("focus", function () { move(a); });
    });
    pill.addEventListener("mouseleave", settle);
    pill.addEventListener("focusout", function (e) { if (!pill.contains(e.relatedTarget)) settle(); });
    settle();
    addEventListener("resize", settle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  }

  /* ---------- Load animation (Web Animations API) ---------- */
  function countUp(el, end, dur, delay) {
    var t0 = null, dec = (String(end).split(".")[1] || "").length;
    var fmt = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    el.textContent = fmt.format(0);
    function tick(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, Math.max(0, (t - t0 - delay) / dur));
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt.format(end * e);
      if (k < 1) requestAnimationFrame(tick); else el.textContent = fmt.format(end);
    }
    requestAnimationFrame(tick);
  }
  window.ownbox.countUp = countUp;

  var hero = $("#hero");
  if (hero && !reduce && hero.animate) {
    // Plays a keyframe animation, then writes the end state inline and drops the animation,
    // so hover transforms (buttons lifting 1px) keep working afterwards
    var play = function (el, frames, delay, dur, keep) {
      var a = el.animate(frames, { duration: dur, delay: delay, easing: EASE, fill: "both" });
      a.finished.then(function () { for (var k in keep) el.style[k] = keep[k]; a.cancel(); }).catch(function () {});
      return a;
    };
    // Title lines rise out of their masks
    $$(".h-title .ln > span").forEach(function (s, i) {
      play(s, [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }], 120 + i * 110, 1000, { transform: "none" });
    });
    // The 3D box rises, un-blurs and fades in
    var vis = $('[data-in="visual"]');
    if (vis) play(vis, [{ opacity: 0, transform: "translateY(40px)", filter: "blur(14px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }], 80, 1300, { opacity: "1" });
    // The nav drops in
    var nav = $('[data-in="nav"]');
    if (nav) play(nav, [{ opacity: 0, transform: "translateY(-14px)" }, { opacity: 1, transform: "none" }], 60, 800, { opacity: "1" });
    // Everything else rises 14px, staggered 55 ms, in reading order
    $$(".hero [data-in]").filter(function (el) { return !el.getAttribute("data-in"); })
      .sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); })
      .forEach(function (el, i) {
        play(el, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], 260 + i * 55, 800, { opacity: "1" });
      });
    // The progress line draws in
    var line = $("#oline");
    if (line) line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1600, delay: 900, easing: EASE, fill: "both" });
    // Hero counters
    $$("[data-load-count]").forEach(function (el) { countUp(el, +el.getAttribute("data-load-count"), 1400, 500); });
  } else if (hero) {
    $$(".hero [data-in]").forEach(function (el) { el.style.opacity = "1"; });
    $$(".h-title .ln > span").forEach(function (s) { s.style.transform = "none"; });
  }

  /* ---------- Pause / play for the 3D box ---------- */
  var motionBtn = $("#motion");
  if (motionBtn) {
    if (reduce) motionBtn.hidden = true;
    motionBtn.addEventListener("click", function () {
      var p = !window.ownbox.paused;
      window.ownbox.paused = p;
      motionBtn.setAttribute("aria-pressed", String(p));
      $("use", motionBtn).setAttribute("href", p ? "#i-play" : "#i-pause");
      $("span", motionBtn).textContent = p ? "Запустить" : "Пауза";
      motionBtn.setAttribute("aria-label", p ? "Запустить анимацию коробки" : "Остановить анимацию коробки");
      dispatchEvent(new CustomEvent("ownbox:motion", { detail: { paused: p } }));
    });
    motionBtn.setAttribute("aria-label", "Остановить анимацию коробки");
  }

  /* ---------- Mobile call button: after the first screen, hidden near the final section ---------- */
  var sticky = $(".sticky-cta"), finalSec = $(".final");
  if (sticky && finalSec) {
    var onScroll = function () {
      sticky.classList.toggle("show", scrollY > innerHeight * 0.8 && finalSec.getBoundingClientRect().top > innerHeight);
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* ---------- Calculator ---------- */
  var nf = new Intl.NumberFormat("ru-RU");
  function v(id) { return document.getElementById(id); }
  function calc() {
    var f = +v("f").value, r = +v("r").value, c = +v("c").value, p = +v("p").value, u = +v("u").value;
    v("fo").textContent = nf.format(f);
    v("ro").textContent = r + "%";
    v("co").textContent = c.toFixed(1).replace(".", ",") + "%";
    v("po").textContent = nf.format(p) + " ₸";
    v("uo").textContent = nf.format(u) + " ₸";
    var views = Math.round(f * r / 100), orders = Math.round(views * c / 100), revenue = orders * p;
    v("views").textContent = nf.format(views) + " чел.";
    v("orders").textContent = nf.format(orders) + " шт.";
    v("rev").textContent = nf.format(revenue) + " ₸";
    v("units").textContent = "≈ " + nf.format(Math.floor(revenue / u)) + " шт.";
  }
  if (v("f")) { ["f", "r", "c", "p", "u"].forEach(function (id) { v(id).addEventListener("input", calc); }); calc(); }
})();

/* Open numbers: batch waterfall, built from the same assumptions as the model */
(function(){
  var fig=document.getElementById('fall'); if(!fig) return;
  var rev=2256000;
  var rows=[["Выручка партии",rev,"start"],["Себестоимость",-810000],["Доставка",-311400],["Комиссия Kaspi",-180000],["Ownbox, 7%",-157920],["Налог блогера, 4%",-90240],["Прибыль блогера",706440,"end"]];
  var fmt=function(n){return Math.abs(n).toLocaleString('ru-RU').replace(/ |\s/g,' ')+' ₸'};
  var box=fig.querySelector('.fall-rows'), tip=document.getElementById('fallTip'), run=rev, html='';
  rows.forEach(function(r,i){
    var v=r[1], left, w;
    if(r[2]){ left=0; w=v/rev; } else { run+=v; left=run/rev; w=-v/rev; }
    var share=Math.round(Math.abs(v)/rev*1000)/10;
    var tipText = r[2]==="start" ? "100% — вся выручка" : (share.toString().replace('.',',')+'% выручки');
    html+='<div class="fr'+(r[2]?' '+r[2]:'')+'" role="listitem" tabindex="0" data-tip="'+tipText+'" aria-label="'+r[0]+': '+(v<0?'минус ':'')+fmt(v)+', '+tipText+'">'
      +'<span class="lbl">'+r[0]+'</span><span class="track" aria-hidden="true"><span class="bar" style="left:'+(left*100)+'%;width:'+(w*100)+'%;transition-delay:'+(i*60)+'ms"></span></span>'
      +'<span class="val">'+(v<0?'− ':'')+fmt(v)+'</span></div>';
  });
  box.innerHTML=html;
  var show=function(el){
    var b=el.querySelector('.bar').getBoundingClientRect(), f=fig.getBoundingClientRect();
    [].forEach.call(box.children,function(c){c.classList.toggle('on',c===el)});
    tip.textContent=el.getAttribute('data-tip');
    var x=b.left-f.left+b.width/2-tip.offsetWidth/2;
    x=Math.max(12,Math.min(x,f.width-tip.offsetWidth-12));
    tip.style.left=x+'px'; tip.style.top=(b.top-f.top-tip.offsetHeight-6)+'px'; tip.classList.add('show');
  };
  var hide=function(){tip.classList.remove('show');[].forEach.call(box.children,function(c){c.classList.remove('on')})};
  [].forEach.call(box.children,function(el){
    el.addEventListener('mouseenter',function(){show(el)}); el.addEventListener('mouseleave',hide);
    el.addEventListener('focus',function(){show(el)}); el.addEventListener('blur',hide);
  });
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
    fig.classList.add('pre');
    var io=new IntersectionObserver(function(e){ if(e[0].isIntersecting){ fig.classList.remove('pre'); io.disconnect(); } },{threshold:.35});
    io.observe(fig);
  }
})();
