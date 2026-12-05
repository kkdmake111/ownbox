/*
  Ownbox: выбор посетителя по статистике.
  Cookie сайт не ставит. Vercel Web Analytics загружается только после «Разрешить статистику».
  Выбор хранится в localStorage под ключом ownbox-consent ("analytics" или "necessary").
  Кнопки с классом js-consent снова открывают панель, ссылки js-delete открывают WhatsApp
  с готовым запросом на удаление данных.
*/
(function () {
  var KEY = "ownbox-consent";
  var WA = "77777766917";

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  var loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement("script");
    s.defer = true;
    s.src = "/_vercel/insights/script.js";
    document.head.appendChild(s);
  }

  var css = document.createElement("style");
  css.textContent =
    ".consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:90;max-width:640px;margin:0 auto;" +
    "background:#141414;color:#F4F4F4;border:1px solid rgba(255,255,255,.28);border-radius:14px;padding:20px 22px;" +
    "box-shadow:0 18px 50px -12px rgba(0,0,0,.8);font:500 15px/1.5 'Inter Tight','Helvetica Neue',Arial,sans-serif}" +
    ".consent[hidden]{display:none}" +
    ".consent h2{font:600 18px/1.3 'Inter Tight','Helvetica Neue',Arial,sans-serif;letter-spacing:-.01em;margin:0 0 6px;color:#F4F4F4}" +
    ".consent p{margin:0;color:#DCDCDC}" +
    ".consent a{color:#F4F4F4;text-underline-offset:2px}" +
    ".consent .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}" +
    /* Both choices look the same, so neither is pushed */
    ".consent button{flex:1 1 200px;min-height:46px;padding:10px 18px;font:600 15px/1.2 'Inter Tight','Helvetica Neue',Arial,sans-serif;" +
    "border-radius:999px;cursor:pointer;background:#2C2D33;color:#fff;border:1px solid rgba(255,255,255,.18);transition:background-color .2s}" +
    ".consent button:hover{background:#3B3C44}" +
    ".consent button:focus-visible,.consent a:focus-visible{outline:2px solid #F4F4F4;outline-offset:3px}" +
    ".consent .done{margin-top:10px;color:#9B9B9B;font-size:14px}.consent .done:empty{display:none}" +
    "@media(max-width:600px){.consent{left:10px;right:10px;bottom:10px;padding:14px 16px;font-size:14px}" +
    ".consent h2{font-size:16px;margin-bottom:4px}.consent .row{margin-top:10px;gap:8px}" +
    ".consent button{flex:1 1 130px;min-height:44px;padding:8px 10px;font-size:14px}}" +
    "html.consent-open .sticky-cta{display:none !important}";
  document.head.appendChild(css);

  var box = null, last = null;
  function build() {
    box = document.createElement("section");
    box.className = "consent";
    box.setAttribute("aria-labelledby", "consent-title");
    box.innerHTML =
      '<h2 id="consent-title">Статистика посещений</h2>' +
      "<p>Cookie сайт не ставит. Разрешите считать посещения через Vercel Web Analytics: " +
      "без cookie, IP-адресов и рекламы. Сайт работает одинаково при любом выборе. " +
      '<a href="/cookies.html">Подробнее</a></p>' +
      '<div class="row">' +
      '<button type="button" data-v="analytics">Разрешить статистику</button>' +
      '<button type="button" data-v="necessary">Только необходимое</button>' +
      "</div>" +
      '<p class="done" role="status" aria-live="polite"></p>';
    var skip = document.querySelector(".skip");
    if (skip) skip.after(box); else document.body.prepend(box);
    box.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () { choose(b.getAttribute("data-v")); });
    });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape" && read()) close(); });
  }

  function open() {
    if (!box) build();
    var cur = read();
    box.querySelector(".done").textContent = cur
      ? "Сейчас выбрано: " + (cur === "analytics" ? "статистика разрешена." : "только необходимое.")
      : "";
    box.hidden = false;
    document.documentElement.classList.add("consent-open");
  }
  function close() {
    if (box) box.hidden = true;
    document.documentElement.classList.remove("consent-open");
    if (last && document.contains(last)) last.focus();
    last = null;
  }

  function choose(v) {
    var before = read();
    save(v);
    if (v === "analytics") {
      // Clicks made before the choice are not sent
      window.vaq = [];
      loadAnalytics();
      close();
    } else if (before === "analytics" && loaded) {
      // The script is already running on this page: reload so it stops
      location.reload();
    } else {
      window.vaq = [];
      close();
    }
  }

  function init() {
    var cur = read();
    if (cur === "analytics") loadAnalytics();
    else if (!cur) open();

    document.querySelectorAll(".js-consent").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        last = b;
        open();
        var first = box.querySelector("button");
        if (first) first.focus();
      });
    });
    document.querySelectorAll(".js-delete").forEach(function (a) {
      a.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Здравствуйте! Прошу удалить мои персональные данные, которые есть у Ownbox.");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
