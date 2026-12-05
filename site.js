/* Ownbox: общее для внутренних страниц. Год в подвале и ссылки на WhatsApp. */
  document.getElementById("y").textContent = new Date().getFullYear();
  document.querySelectorAll(".js-wa").forEach(function (a) {
    a.href = "https://wa.me/77777766917?text=" + encodeURIComponent("Привет! Хочу расчёт прибыли для своего бренда.");
    a.target = "_blank"; a.rel = "noopener";
    a.addEventListener("click", function () {
      try {
        window.va("event", { name: "whatsapp_click", data: { location: a.getAttribute("data-wa") || "page" } });
        window.va("pageview", { route: "/goal/whatsapp", path: "/goal/whatsapp" });
      } catch (e) {}
    });
  });
