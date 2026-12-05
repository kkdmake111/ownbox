/* Ownbox: главная. WhatsApp-ссылки, шапка, пауза анимации, фонарик, калькулятор и график «Куда уходят деньги». */
  // ==== Контакт: 8 777 776 69 17 в международном формате ====
  var WHATSAPP = "77777766917";
  // ============================================================

  var waText = encodeURIComponent("Привет! Хочу расчёт прибыли для своего бренда.");
  document.querySelectorAll(".js-wa").forEach(function (a) {
    a.href = "https://wa.me/" + WHATSAPP + "?text=" + waText;
    a.target = "_blank"; a.rel = "noopener";
    // Goal: WhatsApp click. Location = the section the button sits in (or data-wa).
    a.addEventListener("click", function () {
      var sec = a.closest("section[id]");
      var where = a.getAttribute("data-wa") || (a.closest(".sticky-cta") ? "sticky" : a.closest("header") ? "header" : sec ? sec.id : "page");
      try {
        // Custom event: shown in Vercel Analytics → Events (Pro plan and up)
        window.va("event", { name: "whatsapp_click", data: { location: where } });
        // Virtual page: shown on any plan in Analytics → Pages as /goal/whatsapp
        window.va("pageview", { route: "/goal/whatsapp", path: "/goal/whatsapp" });
      } catch (e) {}
    });
  });
  document.getElementById("y").textContent = new Date().getFullYear();

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header background and the mobile call button after the first screen
  var hdr = document.getElementById("hdr");
  var sticky = document.querySelector(".sticky-cta");
  var finalSec = document.querySelector(".final");
  function onScroll() {
    hdr.classList.toggle("solid", window.scrollY > 40);
    // Hidden near the end of the page, where the closing section has its own WhatsApp button
    sticky.classList.toggle("show", window.scrollY > window.innerHeight * 0.7 && finalSec.getBoundingClientRect().top > window.innerHeight);
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Pause / play for everything that moves in the hero
  var motionBtn = document.getElementById("motion");
  window.ownbox = { paused: false };
  motionBtn.addEventListener("click", function () {
    var p = !window.ownbox.paused;
    window.ownbox.paused = p;
    document.documentElement.classList.toggle("paused", p);
    motionBtn.setAttribute("aria-pressed", String(p));
    motionBtn.querySelector("use").setAttribute("href", p ? "#i-play" : "#i-pause");
    motionBtn.querySelector("span").textContent = p ? "Запустить анимацию" : "Остановить анимацию";
    dispatchEvent(new CustomEvent("ownbox:motion", { detail: { paused: p } }));
  });

  // Flashlight that follows the pointer, eased instead of snapping (emil: decorative tracking)
  var hero = document.getElementById("hero");
  if (!reduce && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    var tx = 72, ty = 40, cx = 72, cy = 40, raf = 0;
    function step() {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      hero.style.setProperty("--mx", cx.toFixed(2) + "%");
      hero.style.setProperty("--my", cy.toFixed(2) + "%");
      raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.05) ? requestAnimationFrame(step) : 0;
    }
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100;
      if (!raf) raf = requestAnimationFrame(step);
    });
  }

  // Calculator
  var fmt = new Intl.NumberFormat("ru-RU");
  function $(id) { return document.getElementById(id); }
  function calc() {
    var f = +$("f").value, r = +$("r").value, c = +$("c").value, p = +$("p").value, u = +$("u").value;
    $("fo").textContent = fmt.format(f);
    $("ro").textContent = r + "%";
    $("co").textContent = c.toFixed(1).replace(".", ",") + "%";
    $("po").textContent = fmt.format(p) + " ₸";
    $("uo").textContent = fmt.format(u) + " ₸";
    var views = Math.round(f * r / 100), orders = Math.round(views * c / 100), rev = orders * p;
    $("views").textContent = fmt.format(views) + " чел.";
    $("orders").textContent = fmt.format(orders) + " шт.";
    $("rev").textContent = fmt.format(rev) + " ₸";
    $("units").textContent = "≈ " + fmt.format(Math.floor(rev / u)) + " шт.";
  }
  ["f", "r", "c", "p", "u"].forEach(function (id) { $(id).addEventListener("input", calc); });
  calc();

/* Open numbers: batch waterfall, built from the same assumptions as the model */
(function(){
  var fig=document.getElementById('fall'); if(!fig) return;
  var rev=2256000;
  var rows=[["Выручка партии",rev,"start"],["Себестоимость",-810000],["Доставка",-311400],["Комиссия Kaspi",-180000],["Ownbox, 7%",-157920],["Налог блогера, 4%",-90240],["Прибыль блогера",706440,"end"]];
  var fmt=function(n){return Math.abs(n).toLocaleString('ru-RU').replace(/ |\s/g,' ')+' ₸'};
  var box=fig.querySelector('.fall-rows'), tip=document.getElementById('fallTip'), run=rev, html='';
  rows.forEach(function(r,i){
    var v=r[1], left, w;
    if(r[2]){ left=0; w=v/rev; } else { run+=v; left=run/rev; w=-v/rev; }
    var share=Math.round(Math.abs(v)/rev*1000)/10;
    var tipText = r[2]==="start" ? "100% — вся выручка" : (share.toString().replace('.',',')+'% выручки');
    html+='<div class="fr'+(r[2]?' '+r[2]:'')+'" role="listitem" tabindex="0" data-tip="'+tipText+'" aria-label="'+r[0]+': '+(v<0?'минус ':'')+fmt(v)+', '+tipText+'">'
      +'<span class="lbl">'+r[0]+'</span><span class="track" aria-hidden="true"><span class="bar" style="left:'+(left*100)+'%;width:'+(w*100)+'%;transition-delay:'+(i*60)+'ms"></span></span>'
      +'<span class="val">'+(v<0?'− ':'')+fmt(v)+'</span></div>';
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
