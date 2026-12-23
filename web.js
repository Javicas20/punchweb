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
    if (enlaces.length && "IntersectionObserver" in window && !document.querySelector("[data-doc-panel]")) {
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

  // Guía y funciones: pestañas Fidelización / Socios y, en la guía, un capítulo cada vez con «Anterior» y «Siguiente».
  // Sin JavaScript se ve todo seguido. La dirección (#socios, #puerta…) elige la línea y el capítulo.
  function documentacion() {
    var pestanas = Array.prototype.slice.call(document.querySelectorAll("[data-doc-linea]"));
    var paneles = Array.prototype.slice.call(document.querySelectorAll("[data-doc-panel]"));
    if (!pestanas.length || !paneles.length) return;
    document.documentElement.classList.add("doc-js");
    var caps = function (panel) { return Array.prototype.slice.call(panel.querySelectorAll("section.cap[id]")); };
    // Botones «Anterior» y «Siguiente» al final de cada capítulo
    paneles.forEach(function (panel) {
      var lista = caps(panel);
      lista.forEach(function (c, i) {
        var nav = document.createElement("nav"); nav.className = "cap-nav"; nav.setAttribute("aria-label", "Capítulos");
        [[lista[i - 1], "ant", "Anterior"], [lista[i + 1], "sig", "Siguiente"]].forEach(function (x) {
          if (!x[0]) { nav.appendChild(document.createElement("span")); return; }
          var a = document.createElement("a"); a.href = "#" + x[0].id; a.className = x[1];
          var t = x[0].querySelector("h2"); a.innerHTML = "<small></small><b></b>";
          a.querySelector("small").textContent = x[2]; a.querySelector("b").textContent = t ? t.textContent : "";
          nav.appendChild(a);
        });
        c.appendChild(nav);
      });
    });
    function mostrar(destino, desplazar) {
      var objetivo = destino ? document.getElementById(destino) : null;
      var panel = null, cap = null;
      if (objetivo) {
        if (objetivo.hasAttribute("data-doc-panel")) panel = objetivo;
        else { panel = objetivo.closest("[data-doc-panel]"); cap = objetivo.closest("section.cap"); }
      }
      if (!panel) panel = paneles[0];
      var linea = panel.getAttribute("data-doc-panel");
      paneles.forEach(function (p) { p.hidden = p !== panel; });
      pestanas.forEach(function (a) { if (a.getAttribute("data-doc-linea") === linea) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var lista = caps(panel);
      if (lista.length) {
        if (!cap) cap = lista[0];
        lista.forEach(function (c) { c.hidden = c !== cap; });
        Array.prototype.forEach.call(panel.querySelectorAll(".indice a[href^='#']"), function (a) {
          var si = a.getAttribute("href") === "#" + cap.id; a.classList.toggle("activo", si);
          if (si) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
        });
      }
      if (desplazar) {
        var foco = objetivo && objetivo !== cap && objetivo !== panel && !objetivo.matches("section.cap") ? objetivo : (cap || panel).querySelector("h2") || panel;
        if (!foco.hasAttribute("tabindex")) foco.setAttribute("tabindex", "-1");
        var arriba = foco.getBoundingClientRect().top + window.pageYOffset - 110;
        // Con el índice al lado (ordenador), arriba de las pestañas; con el índice encima (móvil), directamente al capítulo
        var alLado = cap && window.matchMedia("(min-width: 961px)").matches;
        var y = objetivo && objetivo !== cap && !objetivo.hasAttribute("data-doc-panel") ? arriba
          : alLado || !cap ? (document.querySelector(".doc-lineas") || panel).getBoundingClientRect().top + window.pageYOffset - 100
          : cap.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo(0, Math.max(0, y));
        try { foco.focus({ preventScroll: true }); } catch (e) { foco.focus(); }
      }
    }
    pestanas.forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); var l = a.getAttribute("data-doc-linea"); try { history.pushState(null, "", "#" + l); } catch (x) {} mostrar(l, false); });
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href^='#']");
      if (!a || a.hasAttribute("data-doc-linea") || a.classList.contains("saltar")) return;
      var id = a.getAttribute("href").slice(1), el = id && document.getElementById(id);
      if (!el || !el.closest("[data-doc-panel]")) return;
      e.preventDefault(); try { history.pushState(null, "", "#" + id); } catch (x) {} mostrar(id, true);
    });
    addEventListener("popstate", function () { mostrar(location.hash.slice(1), true); });
    mostrar(location.hash.slice(1), !!location.hash && !/^#(fidelizacion|socios)$/.test(location.hash));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", documentacion); else documentacion();

})();
