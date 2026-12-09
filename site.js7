/* Ownbox: общее для внутренних страниц. Год в подвале, ссылки на WhatsApp.
   Для страниц в монохромном стиле («О нас»): плашка навигации, появление первого экрана, заливка манифеста.
   Каждая часть срабатывает, только если на странице есть нужный элемент. */
(function () {
  var y = document.getElementById("y");
  if (y) y.textContent = new Date().getFullYear();
  /* A page can set its own first message: <body data-wa-msg="…"> */
  var msg = document.body.getAttribute("data-wa-msg") || "Привет! Хочу расчёт прибыли для своего бренда.";
  document.querySelectorAll(".js-wa").forEach(function (a) {
    a.href = "https://wa.me/77777766917?text=" + encodeURIComponent(msg);
    a.target = "_blank"; a.rel = "noopener";
    a.addEventListener("click", function () {
      try {
        window.va("event", { name: "whatsapp_click", data: { location: a.getAttribute("data-wa") || "page" } });
        window.va("pageview", { route: "/goal/whatsapp", path: "/goal/whatsapp" });
      } catch (e) {}
    });
  });

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(.23,1,.32,1)";
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  /* Nav pill: the black pill slides to the hovered or focused link */
  var pill = document.getElementById("pill");
  if (pill) {
    var ind = pill.querySelector(".ind"), links = [].slice.call(pill.querySelectorAll("a"));
    var home = links.filter(function (a) { return a.classList.contains("on"); })[0];
    var move = function (a) {
      if (!a || !a.offsetWidth) { ind.style.width = "0px"; return; }
      ind.style.width = a.offsetWidth + "px";
      ind.style.transform = "translateX(" + a.offsetLeft + "px)";
      links.forEach(function (l) { l.classList.toggle("on", l === a); });
    };
    var settle = function () { move(home); };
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

  /* First screen: title lines rise out of their masks, the rest rises 14px, staggered */
  var hero = document.querySelector(".hero");
  if (hero) {
    if (!reduce && hero.animate) {
      var play = function (el, frames, delay, dur, keep) {
        var an = el.animate(frames, { duration: dur, delay: delay, easing: EASE, fill: "both" });
        an.finished.then(function () { for (var k in keep) el.style[k] = keep[k]; an.cancel(); }).catch(function () {});
      };
      $$(".h-title .ln > span").forEach(function (s, i) {
        play(s, [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }], 120 + i * 110, 1000, { transform: "none" });
      });
      $$(".hero [data-in]")
        .sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); })
        .forEach(function (el, i) {
          play(el, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], 200 + i * 55, 800, { opacity: "1" });
        });
    } else {
      $$(".hero [data-in]").forEach(function (el) { el.style.opacity = "1"; });
      $$(".h-title .ln > span").forEach(function (s) { s.style.transform = "none"; });
    }
  }

  /* Statement: words fill from grey to white in reading order as it scrolls through the view */
  var say = document.getElementById("say");
  if (say && !reduce) {
    var text = say.textContent.replace(/\s+/g, " ").trim().split(" ");
    say.textContent = "";
    var words = text.map(function (w, i) {
      var s = document.createElement("span");
      s.className = "wd"; s.textContent = w; say.appendChild(s);
      if (i < text.length - 1) say.appendChild(document.createTextNode(" "));
      return s;
    });
    var fill = function () {
      var r = say.getBoundingClientRect(), vh = innerHeight;
      var start = vh * 0.85, end = vh * 0.45;                       // offsets like ["start 0.85", "end 0.45"]
      var p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height)));
      var head = p * (words.length + 3);
      words.forEach(function (w, i) {
        var t = Math.min(1, Math.max(0, (head - i) / 3)), c = Math.round(111 + 133 * t);
        w.style.color = "rgb(" + c + "," + c + "," + c + ")";
      });
    };
    var raf = 0;
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; fill(); }); }, { passive: true });
    addEventListener("resize", fill);
    fill();
  }
})();
