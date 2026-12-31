// Funciones, Guía y páginas legales: buscador, barra de lectura del índice e índice de las páginas legales.
// Todo ocurre en el navegador: no se envía nada a ningún servidor.
(function () {
  "use strict";
  function todos(sel, base) { return Array.prototype.slice.call((base || document).querySelectorAll(sel)); }
  function quieto() { return document.documentElement.classList.contains("reducir") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function plano(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(s) { return plano(s).replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48); }
  // Palabras que no ayudan a buscar, y raíz corta para que «cambiar» encuentre «cambio»
  var VACIAS = {}; "de del la las el los en un una y o a al por con para se mi tu su que como lo le".split(" ").forEach(function (w) { VACIAS[w] = 1; });
  function raizDe(w) { return w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w; }
  var NOMBRES = { fidelizacion: "Fidelización", socios: "Socios" };

  // ── Índice de las páginas legales (se crea antes de que web.js marque el apartado que se lee) ──
  function indiceLegal() {
    var art = document.querySelector(".legal .guia-texto"); if (!art) return;
    var h2 = todos(":scope > h2", art); if (h2.length < 4) return;
    var usados = {};
    var lis = h2.map(function (h) {
      if (!h.id) { var id = slug(h.textContent) || "apartado"; while (usados[id] || document.getElementById(id)) id += "-2"; h.id = id; }
      usados[h.id] = 1;
      return '<li><a href="#' + h.id + '">' + esc(h.textContent.replace(/^\d+\.\s*/, "")) + "</a></li>";
    }).join("");
    var nav = document.createElement("nav");
    nav.className = "indice"; nav.setAttribute("aria-label", "En esta página");
    nav.innerHTML = "<h2>En esta página</h2><ol>" + lis + "</ol>";
    var rejilla = document.createElement("div"); rejilla.className = "om-legal-rejilla";
    art.parentNode.insertBefore(rejilla, art);
    rejilla.appendChild(nav); rejilla.appendChild(art);
    art.parentNode.parentNode.classList.add("om-legal-indice");
    // web.js marca el apartado activo observando secciones: aquí cada apartado es su título
  }

  // ── Barra de lectura en el índice lateral ──
  function lectura() {
    var indices = todos(".om .indice"); if (!indices.length) return;
    var pendiente = false;
    function medir() {
      pendiente = false;
      indices.forEach(function (ind) {
        var caja = ind.parentNode, r = caja.getBoundingClientRect();
        if (!r.height) return;
        var p = (innerHeight * 0.35 - r.top) / r.height;
        ind.querySelector("ol").style.setProperty("--leido", Math.max(0, Math.min(1, p)) * 100 + "%");
      });
    }
    addEventListener("scroll", function () { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } }, { passive: true });
    addEventListener("resize", medir);
    todos("[data-doc-linea]").forEach(function (a) { a.addEventListener("click", function () { setTimeout(medir, 60); }); });
    medir();
  }

  // ── Buscador de Funciones y de la Guía ──
  function buscador() {
    var input = document.querySelector("[data-buscar]"); if (!input) return;
    var lista = document.getElementById(input.getAttribute("aria-controls"));
    var modo = input.getAttribute("data-buscar"), items = [];
    function panelDe(el) { var p = el.closest("[data-doc-panel]"); return p ? p.getAttribute("data-doc-panel") : ""; }
    if (modo === "funciones") {
      todos(".apartado").forEach(function (ap) {
        var h = ap.querySelector("h2"), ent = ap.querySelector(".entrada");
        items.push({ t: h.textContent, d: ent ? ent.textContent : "", donde: NOMBRES[panelDe(ap)], el: h, panel: panelDe(ap) });
        todos(".rasgos > div", ap).forEach(function (div) {
          items.push({ t: div.querySelector("dt").textContent, d: div.querySelector("dd").textContent, donde: h.textContent + " · " + NOMBRES[panelDe(ap)], el: div, panel: panelDe(ap) });
        });
      });
    } else {
      todos("section.cap").forEach(function (cap) {
        var h = cap.querySelector("h2"); if (!h) return;
        items.push({ t: h.textContent, d: cap.textContent.slice(0, 600), donde: "Guía de " + NOMBRES[panelDe(cap)], el: h, panel: panelDe(cap) });
        todos("h3", cap).forEach(function (h3) {
          var txt = "", n = h3.nextElementSibling;
          while (n && n.tagName !== "H3" && txt.length < 500) { txt += " " + n.textContent; n = n.nextElementSibling; }
          items.push({ t: h3.textContent, d: txt, donde: h.textContent + " · " + NOMBRES[panelDe(cap)], el: h3, panel: panelDe(cap) });
        });
      });
    }
    items.forEach(function (it) { it.bt = plano(it.t); it.bd = plano(it.d + " " + it.donde); });
    var res = [], sel = -1;
    function marcar(t, palabras) {
      var p = plano(t), out = "", i = 0, marcas = [];
      palabras.forEach(function (w) { var k = p.indexOf(w); if (k >= 0) marcas.push([k, k + w.length]); });
      marcas.sort(function (a, b) { return a[0] - b[0]; });
      marcas.forEach(function (m) { if (m[0] < i) return; out += esc(t.slice(i, m[0])) + "<mark>" + esc(t.slice(m[0], m[1])) + "</mark>"; i = m[1]; });
      return out + esc(t.slice(i));
    }
    function pintar() {
      var q = plano(input.value.trim()), palabras = q.split(/\s+/).filter(function (w) { return w.length > 1 && !VACIAS[w]; }).map(raizDe);
      if (!palabras.length) { lista.hidden = true; input.setAttribute("aria-expanded", "false"); res = []; return; }
      res = items.map(function (it) {
        var pts = 0;
        for (var i = 0; i < palabras.length; i++) {
          var w = palabras[i];
          if (it.bt.indexOf(w) >= 0) pts += 3; else if (it.bd.indexOf(w) >= 0) pts += 1; else return null;
        }
        return { it: it, pts: pts };
      }).filter(Boolean).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 8).map(function (x) { return x.it; });
      sel = res.length ? 0 : -1;
      lista.innerHTML = res.length
        ? res.map(function (it, i) { return '<li role="presentation"><a href="#" role="option" id="omRes' + i + '" data-i="' + i + '"' + (i === sel ? ' class="sel" aria-selected="true"' : ' aria-selected="false"') + "><b>" + marcar(it.t, palabras) + "</b><span>" + esc(it.donde) + "</span></a></li>"; }).join("")
        : '<li class="nada" role="presentation">No hay nada con «' + esc(input.value.trim()) + '». Prueba con otra palabra o <a href="./#contacto">pregúntanos</a>.</li>';
      lista.hidden = false; input.setAttribute("aria-expanded", "true");
      if (sel >= 0) input.setAttribute("aria-activedescendant", "omRes0"); else input.removeAttribute("aria-activedescendant");
    }
    function mover(d) {
      if (!res.length) return;
      sel = (sel + d + res.length) % res.length;
      todos("a", lista).forEach(function (a, i) { a.classList.toggle("sel", i === sel); a.setAttribute("aria-selected", String(i === sel)); });
      input.setAttribute("aria-activedescendant", "omRes" + sel);
    }
    function ir(it) {
      lista.hidden = true; input.setAttribute("aria-expanded", "false");
      var actual = document.querySelector("[data-doc-linea][aria-current]");
      if (it.panel && (!actual || actual.getAttribute("data-doc-linea") !== it.panel)) {
        var a = document.querySelector('[data-doc-linea="' + it.panel + '"]'); if (a) a.click();
      }
      setTimeout(function () {
        it.el.scrollIntoView({ behavior: quieto() ? "auto" : "smooth", block: "center" });
        it.el.classList.remove("om-encontrado"); void it.el.offsetWidth; it.el.classList.add("om-encontrado");
      }, 90);
    }
    input.addEventListener("input", pintar);
    input.addEventListener("focus", function () { if (input.value.trim()) pintar(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); mover(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
      else if (e.key === "Enter") { e.preventDefault(); if (sel >= 0) ir(res[sel]); }
      else if (e.key === "Escape") { lista.hidden = true; input.setAttribute("aria-expanded", "false"); }
    });
    lista.addEventListener("mousedown", function (e) { e.preventDefault(); });
    lista.addEventListener("click", function (e) { var a = e.target.closest("a[data-i]"); if (!a) return; e.preventDefault(); ir(res[+a.dataset.i]); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".om-buscar")) { lista.hidden = true; input.setAttribute("aria-expanded", "false"); } });
    // Atajo: la tecla / abre el buscador
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); input.focus(); }
    });
  }

  indiceLegal();
  function iniciar() { lectura(); buscador(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
