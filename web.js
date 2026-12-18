// Web pública: cabecera, menú del móvil, índice de las páginas largas, aviso de cookies y «Reducir animaciones».
(function () {
  var raiz = document.documentElement;
  raiz.classList.add("js");
  try { if (localStorage.getItem("oncemore-reducir-animaciones") === "1") raiz.classList.add("reducir"); } catch (e) {}

  function listo() {
    var anio = document.getElementById("anio");
    if (anio) anio.textContent = String(new Date().getFullYear());

    // Aviso informativo: solo hay almacenamiento técnico, no hace falta consentimiento
    var aviso = document.getElementById("avisoCookies"), cerrar = document.getElementById("cerrarCookies");
    if (aviso) {
      var visto = false;
      try { visto = localStorage.getItem("punch-aviso-cookies") === "1"; } catch (e) {}
      if (!visto) aviso.hidden = false;
      if (cerrar) cerrar.addEventListener("click", function () {
        aviso.hidden = true;
        try { localStorage.setItem("punch-aviso-cookies", "1"); } catch (e) {}
      });
    }

    // Reducir animaciones
    var botones = Array.prototype.slice.call(document.querySelectorAll("[data-reducir]"));
    function pintar() { botones.forEach(function (b) { b.setAttribute("aria-pressed", String(raiz.classList.contains("reducir"))); }); }
    botones.forEach(function (b) {
      b.addEventListener("click", function () {
        var activar = !raiz.classList.contains("reducir");
        raiz.classList.toggle("reducir", activar);
        try { if (activar) localStorage.setItem("oncemore-reducir-animaciones", "1"); else localStorage.removeItem("oncemore-reducir-animaciones"); } catch (e) {}
        pintar();
      });
    });
    pintar();

    // Línea bajo la cabecera en cuanto se baja
    var cab = document.querySelector(".cab"), pendiente = false;
    function borde() { pendiente = false; if (cab) cab.classList.toggle("con-borde", window.pageYOffset > 8); }
    addEventListener("scroll", function () { if (!pendiente) { pendiente = true; requestAnimationFrame(borde); } }, { passive: true });
    borde();

    // Menú del móvil
    var menuBtn = document.getElementById("menuBtn"), menu = document.getElementById("menuMovil");
    if (menuBtn && menu) {
      var cerrarMenu = function (foco) { menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); if (foco) menuBtn.focus(); };
      menuBtn.addEventListener("click", function () {
        var abrir = menu.hidden; menu.hidden = !abrir; menuBtn.setAttribute("aria-expanded", String(abrir));
        if (abrir) menu.querySelector("a").focus();
      });
      menu.addEventListener("click", function (e) { if (e.target.closest("a")) cerrarMenu(false); });
      addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) cerrarMenu(true); });
      addEventListener("resize", function () { if (innerWidth > 960 && !menu.hidden) cerrarMenu(false); });
    }

    // Índice lateral: marca el apartado que se está leyendo
    var enlaces = Array.prototype.slice.call(document.querySelectorAll(".indice a[href^='#']"));
    if (enlaces.length && "IntersectionObserver" in window) {
      var porId = {};
      enlaces.forEach(function (a) { porId[a.getAttribute("href").slice(1)] = a; });
      var visibles = {};
      var io = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) { visibles[e.target.id] = e.isIntersecting; });
        var actual = null;
        enlaces.some(function (a) { var id = a.getAttribute("href").slice(1); if (visibles[id]) { actual = id; return true; } return false; });
        if (!actual) return;
        enlaces.forEach(function (a) { var si = a.getAttribute("href") === "#" + actual; a.classList.toggle("activo", si); if (si) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      }, { rootMargin: "-20% 0px -60% 0px" });
      Object.keys(porId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
  // Precios: Fidelización o Socios (pestañas) y mensual o anual. Sin JavaScript se ven las dos líneas, en mensual.
  function precios() {
    var lineas = Array.prototype.slice.call(document.querySelectorAll("[data-linea]"));
    var paneles = Array.prototype.slice.call(document.querySelectorAll("[data-panel-linea]"));
    if (lineas.length && paneles.length) {
      var mostrar = function (l) {
        paneles.forEach(function (p) { p.hidden = p.getAttribute("data-panel-linea") !== l; });
        lineas.forEach(function (a) { if (a.getAttribute("data-linea") === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      };
      lineas.forEach(function (a) {
        a.addEventListener("click", function (e) { e.preventDefault(); var l = a.getAttribute("data-linea"); mostrar(l); try { history.replaceState(null, "", "#" + l); } catch (x) {} });
      });
      mostrar(location.hash === "#socios" ? "socios" : "fidelizacion");
    }
    var periodo = document.querySelector(".periodo-web");
    if (periodo) {
      periodo.hidden = false;
      var botones = Array.prototype.slice.call(periodo.querySelectorAll("button"));
      botones.forEach(function (b) {
        b.addEventListener("click", function () {
          var p = b.getAttribute("data-periodo");
          botones.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          Array.prototype.forEach.call(document.querySelectorAll("[data-mensual][data-anual]"), function (el) { el.textContent = el.getAttribute("data-" + p); });
        });
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", precios); else precios();

})();
