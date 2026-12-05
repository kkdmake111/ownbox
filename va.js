/* Vercel Web Analytics queue. Calls are kept until consent.js loads the script after "Разрешить статистику". */
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
/* Marks that scripts run, so pages may hide elements that a script will animate in (with a CSS failsafe). */
document.documentElement.classList.add("js");

/* Always open a page at the top.
   1. Browsers restore the last scroll position on reload, reopen and Back: switched off.
   2. A reload or Back with an anchor left in the address (#calc after a menu click) would jump
      to that section again (Safari, Firefox): on reload and Back the anchor is dropped.
   3. Menu links inside the page scroll to their section without writing #… into the address,
      so a later reload has nothing to jump to.
   Links from another page or from outside (/#calc, privacy.html#delete) still open their section. */
(function () {
  var nav = null;
  try { nav = performance.getEntriesByType("navigation")[0]; } catch (e) {}
  var type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? "reload" : "navigate");

  function toTop() {
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
  }
  function dropHash() {
    if (location.hash) try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (type === "reload" || type === "back_forward") dropHash();
  if (!location.hash) toTop();

  /* Page restored from the browser's back/forward cache: no reload happens, so reset here. */
  addEventListener("pageshow", function (e) {
    if (e.persisted) { dropHash(); toTop(); }
  });

  /* In-page anchor links: smooth scroll, address stays clean. */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest("a[href*='#']") : null;
    if (!a || a.target === "_blank" || a.origin !== location.origin || a.pathname !== location.pathname || a.search !== location.search) return;
    var id = decodeURIComponent(a.hash.slice(1));
    if (!id) return;
    var el = id === "top" ? document.getElementById("top") || document.body : document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (id === "top") {
      try { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); } catch (err) { window.scrollTo(0, 0); }
    } else {
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    dropHash();
    /* Keyboard users (skip link, Tab + Enter): move focus to the section, as a normal anchor would. */
    if (e.detail === 0) {
      if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName)) el.setAttribute("tabindex", "-1");
      try { el.focus({ preventScroll: true }); } catch (err) {}
    }
  });
})();
