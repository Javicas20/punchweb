// Portada y Precios de OnceMore: sellar en directo, tipos de tarjeta, calculadora de plan y tarjetas activas.
// Todo ocurre en el navegador: no se envía nada a ningún servidor.
(function () {
  "use strict";
  var raiz = document.documentElement;
  function quieto() { return raiz.classList.contains("reducir") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function $(id) { return document.getElementById(id); }
  function todos(sel, base) { return Array.prototype.slice.call((base || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function euros(n, dec) { return n.toLocaleString("es-ES", { minimumFractionDigits: dec ? 2 : (n % 1 ? 2 : 0), maximumFractionDigits: 2 }); }

  var ICONOS = {
    tijeras: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    taza: '<path d="M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM6 2v2M10 2v2M14 2v2"/>',
    estrella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
    rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>'
  };
  function icono(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[n] + "</svg>"; }

  // QR de adorno (no se puede leer)
  function qr(px, sem) {
    var s = sem, n = 21, c = px / n, h = "";
    function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    var F = [[0, 0], [14, 0], [0, 14]];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var on, f = null;
      for (var k = 0; k < 3; k++) if (x >= F[k][0] && x < F[k][0] + 7 && y >= F[k][1] && y < F[k][1] + 7) f = F[k];
      if (f) { var dx = x - f[0], dy = y - f[1]; on = dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5); } else on = r() > 0.5;
      if (on) h += '<rect x="' + (x * c).toFixed(2) + '" y="' + (y * c).toFixed(2) + '" width="' + (c + 0.3).toFixed(2) + '" height="' + (c + 0.3).toFixed(2) + '"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + px + " " + px + '" fill="#111" aria-hidden="true">' + h + "</svg>";
  }

  // ── 1 · Portada: sella tú mismo ──
  function sellar() {
    var tarjeta = $("omTarjeta"), boton = $("omSellar"); if (!tarjeta || !boton) return;
    var noti = $("omNoti"), txtBoton = $("omSellarTxt");
    var SECT = {
      pelu: { nom: "Tu peluquería", ini: "P", f: "#1c1c1e", t: "#ffffff", a: "#e8b04b", fr: "#3a3024", total: 10, ico: "tijeras", premio: "Corte gratis", k: "Visitas", uds: ["visita", "visitas"], ini0: 6 },
      cafe: { nom: "Tu cafetería", ini: "C", f: "#3b2418", t: "#ffffff", a: "#f0c995", fr: "#6b4029", total: 10, ico: "taza", premio: "Café gratis", k: "Cafés", uds: ["café", "cafés"], ini0: 7 },
      tienda: { nom: "Tu tienda", ini: "T", f: "#f6f1ea", t: "#2a2a2a", a: "#b5502b", fr: "#b5502b", total: 8, ico: "estrella", premio: "Regalo sorpresa", k: "Compras", uds: ["compra", "compras"], ini0: 5 },
      gym: { nom: "Tu gimnasio", ini: "G", f: "#0f2a44", t: "#ffffff", a: "#5fd0ff", fr: "#174a73", total: 10, ico: "rayo", premio: "Bono de 10 sesiones", k: "Sesiones", uds: ["sesión", "sesiones"], ini0: 4, bono: true }
    };
    var sec = "pelu", n = SECT.pelu.ini0, completa = false, notiTimer = null, auto = null, tocado = false;
    function plural(c, q) { return q + " " + (q === 1 ? c.uds[0] : c.uds[1]); }
    function pintar(nuevo) {
      var c = SECT[sec], r = c.total - n;
      tarjeta.style.setProperty("--t-f", c.f); tarjeta.style.setProperty("--t-t", c.t); tarjeta.style.setProperty("--t-a", c.a); tarjeta.style.setProperty("--t-fr", c.fr);
      var sellos = "";
      for (var i = 0; i < c.total; i++) sellos += '<i class="' + (i < n ? "on" : "") + (i === nuevo ? " nuevo" : "") + '">' + icono(c.ico) + "</i>";
      var izq = c.bono ? ["Te quedan", plural(c, r)] : ["Te quedan", plural(c, r)];
      var der = c.bono ? ["Bono", "10 sesiones"] : ["Premio", c.premio];
      tarjeta.innerHTML =
        '<div class="om-t-cab"><span class="om-t-logo">' + c.ini + '</span><span class="om-t-nom">' + esc(c.nom) + '</span><span class="om-t-der"><span class="om-t-k">' + c.k + '</span><span class="om-t-v">' + n + "/" + c.total + "</span></span></div>" +
        '<div class="om-t-franja' + (completa ? " completa" : "") + '"><div class="om-sellos" style="--n:' + c.total + '">' + sellos + '</div><div class="om-t-premio">' + (c.bono ? "Bono terminado" : "¡Premio listo!") + "</div></div>" +
        '<div class="om-t-campos"><span><span class="om-t-k">' + izq[0] + '</span><span class="om-t-v">' + izq[1] + '</span></span><span class="om-t-der"><span class="om-t-k">' + der[0] + '</span><span class="om-t-v">' + esc(der[1]) + "</span></span></div>" +
        '<div class="om-t-qr"><span>' + qr(62, 13) + "</span></div>";
      txtBoton.textContent = completa ? (c.bono ? "Renovar bono" : "Canjear premio") : (c.bono ? "Restar sesión" : "Sellar");
    }
    function avisar(texto) {
      var c = SECT[sec];
      noti.innerHTML = '<span class="ico" style="background:' + c.f + ";color:" + c.a + '">' + c.ini + '</span><span><b>' + esc(c.nom) + "<span>ahora</span></b>" + esc(texto) + "</span>";
      noti.classList.remove("ver"); void noti.offsetWidth; noti.classList.add("ver");
      clearTimeout(notiTimer); notiTimer = setTimeout(function () { noti.classList.remove("ver"); }, 2400);
    }
    function pulsar() {
      var c = SECT[sec];
      boton.classList.add("golpe"); setTimeout(function () { boton.classList.remove("golpe"); }, 140);
      if (completa) {
        completa = false; n = 0; pintar();
        avisar(c.bono ? "Bono renovado: tienes 10 sesiones." : "Premio canjeado. Tu tarjeta empieza otra vez.");
        return;
      }
      n++;
      var r = c.total - n;
      if (r === 0) completa = true;
      pintar(n - 1);
      if (c.bono) avisar(r ? "Sesión descontada. Te quedan " + plural(c, r) + " de tu bono." : "Has usado la última sesión de tu bono.");
      else avisar(r ? "Sello añadido. Te quedan " + plural(c, r) + " para tu " + c.premio.toLowerCase() + "." : "¡Tarjeta completa! Tu premio te espera: " + c.premio.toLowerCase() + ".");
    }
    function pararAuto() { tocado = true; clearInterval(auto); auto = null; }
    boton.addEventListener("click", function (e) { if (e.isTrusted) pararAuto(); pulsar(); });
    var chips = todos("#omSectores button");
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        pararAuto();
        chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        sec = b.dataset.s; n = SECT[sec].ini0; completa = false; noti.classList.remove("ver"); pintar();
      });
    });
    pintar();
    // Se sella solo hasta que el visitante toca algo, y solo mientras se ve
    if (quieto() || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !tocado && !auto) auto = setInterval(pulsar, 2600);
        else if (!e.isIntersecting && auto) { clearInterval(auto); auto = null; }
      });
    }).observe(tarjeta);
  }

  // ── 2 · Tipos de tarjeta en pestañas ──
  function pestanas() {
    var tabs = todos('.om-pestanas [role="tab"]'); if (!tabs.length) return;
    function elegir(t, foco) {
      tabs.forEach(function (x) {
        var si = x === t; x.setAttribute("aria-selected", String(si)); x.tabIndex = si ? 0 : -1;
        $(x.getAttribute("aria-controls")).hidden = !si;
      });
      if (foco) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { elegir(t); });
      t.addEventListener("keydown", function (e) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (e.key === "Home") { e.preventDefault(); elegir(tabs[0], true); }
        else if (e.key === "End") { e.preventDefault(); elegir(tabs[tabs.length - 1], true); }
        else if (d) { e.preventDefault(); elegir(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });

    // Tarjeta regalo: cobrar y ver el saldo bajar
    var saldo = 50, cobrar = $("omCobrar"), movs = $("omMovs"), horaMin = 17 * 60 + 12;
    var quien = ["Ana", "Luis", "Ana", "Marta"], k = 0;
    function pintarSaldo() {
      $("omSaldo").textContent = euros(saldo, true) + " €";
      $("omSaldoBarra").style.width = (saldo / 50 * 100) + "%";
      cobrar.textContent = saldo === 0 ? "Empezar de nuevo" : saldo < 12 ? "Cobrar el resto (" + euros(saldo, true) + " €)" : "Cobrar 12 €";
    }
    cobrar.addEventListener("click", function () {
      if (saldo === 0) { saldo = 50; movs.innerHTML = "<li><span>Tarjeta creada en caja</span><b>50,00 €</b></li>"; pintarSaldo(); return; }
      var c = Math.min(12, saldo); saldo = Math.round((saldo - c) * 100) / 100; horaMin += 23;
      var li = document.createElement("li");
      li.innerHTML = "<span>Cobro a las " + Math.floor(horaMin / 60) + ":" + String(horaMin % 60).padStart(2, "0") + ", lo hizo " + quien[k++ % quien.length] + "</span><b>−" + euros(c, true) + " €</b>";
      movs.insertBefore(li, movs.firstChild);
      pintarSaldo();
    });
    pintarSaldo();

    // Carnet de socio: escanear en la puerta
    var carnet = $("omCarnet"), res = $("omCarnetRes"), esc2 = $("omEscanear"), paso = 0;
    carnet.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:16px 18px"><b style="font:800 17px var(--display);flex:1">Tu club</b><small style="font:600 10px var(--cuerpo);letter-spacing:.06em;text-align:right;color:#a8d6be">SOCIO Nº<br><span style="font:500 18px var(--cuerpo);color:#fff;letter-spacing:0">0203</span></small></div>' +
      '<div style="height:70px;background:repeating-linear-gradient(115deg,rgba(255,255,255,.12) 0 18px,transparent 18px 46px),#0b3d26"></div>' +
      '<div style="display:flex;justify-content:space-between;padding:12px 18px 6px;font:600 10px var(--cuerpo);letter-spacing:.06em;color:#a8d6be"><span>SOCIO<b style="display:block;font:500 15px var(--cuerpo);letter-spacing:0;color:#fff">Lucía Martín</b></span><span style="text-align:right">CUOTA<b style="display:block;font:500 15px var(--cuerpo);letter-spacing:0;color:#fff">Hasta 30 jun</b></span></div>' +
      '<div style="display:flex;justify-content:center;padding:10px 0 16px"><span style="width:78px;height:78px;background:#fff;border-radius:8px;padding:6px">' + qr(66, 29) + "</span></div>";
    var RES = [
      ["ok", "Adelante", "Lucía Martín", "Cuota al día · Abono temporada", '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'],
      ["ya", "Ya ha entrado", "Lucía Martín", "Hoy a las 16:31. ¿Es la misma persona?", '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'],
      ["no", "Cuota vencida", "Rubén Vidal", "Estaba al día hasta el 31 de octubre", '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>']
    ];
    var t2 = null;
    esc2.addEventListener("click", function () {
      var r = RES[paso++ % RES.length];
      res.className = "sx-res om-carnet-res ver " + r[0];
      res.innerHTML = '<div class="sx-res-ico">' + r[4] + "</div><strong>" + r[1] + "</strong><span>" + esc(r[2]) + "</span><small>" + esc(r[3]) + "</small>";
      esc2.textContent = "Escanear otro carnet";
      clearTimeout(t2); t2 = setTimeout(function () { res.className = "sx-res om-carnet-res"; }, 2600);
    });
  }

  // ── 3 · Calculadora de plan ──
  var LINEAS = {
    fidelizacion: {
      puntos: [[0, 20], [25, 300], [50, 600], [75, 1500], [100, 5000]],
      pregunta: "¿Cuántos clientes vuelven a tu negocio en 6 meses?", unidad: ["cliente", "clientes"], por: "cliente",
      planes: [
        { max: 300, nom: "Semilla", id: "plan-Semilla", p: 20, det: "Hasta 300 tarjetas activas. Sellos, bono o puntos, tarjetas regalo y promociones." },
        { max: 600, nom: "Tallo", id: "plan-Tallo", p: 49, det: "Hasta 600 tarjetas activas. Todo lo de Semilla, para el doble de clientes." },
        { max: 1500, nom: "Brote", id: "plan-Brote", p: 70, det: "Hasta 1.500 tarjetas activas, y un cambio de diseño de la tarjeta al año." },
        { max: 5000, nom: "Raíz", id: "plan-Raiz", p: 99, det: "Hasta 5.000 tarjetas activas. Para cadenas y negocios con mucho movimiento." }
      ]
    },
    socios: {
      puntos: [[0, 20], [25, 300], [50, 750], [75, 2000], [100, 5000]],
      pregunta: "¿Cuántos socios tiene tu club o gimnasio?", unidad: ["socio", "socios"], por: "socio",
      planes: [
        { max: 300, nom: "Socios Base", id: "plan-SociosBase", p: 32, det: "Hasta 300 socios. Carnets con cuota, modo puerta, eventos y avisos." },
        { max: 750, nom: "Socios", id: "plan-SociosMedio", p: 55, det: "Hasta 750 socios. Todo lo de Socios Base y la taquilla con entradas." },
        { max: 2000, nom: "Socios Plus", id: "plan-SociosPlus", p: 75, det: "Hasta 2.000 socios, y un cambio de diseño del carnet al año." },
        { max: 5000, nom: "Socios Pro", id: "plan-SociosPro", p: 120, det: "Hasta 5.000 socios. Para clubes y cadenas con mucho movimiento." }
      ]
    }
  };
  function calculadora(caja) {
    var linea = caja.getAttribute("data-calc-linea-fija") || (location.hash === "#socios" ? "socios" : "fidelizacion"), anual = false;
    var rango = caja.querySelector("[data-calc-rango]"), conPlanes = caja.hasAttribute("data-calc-planes");
    function q(s) { return caja.querySelector("[data-calc-" + s + "]"); }
    function cantidad(v) {
      var pts = LINEAS[linea].puntos;
      for (var i = 1; i < pts.length; i++) if (v <= pts[i][0]) {
        var a = pts[i - 1], b = pts[i], x = a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]);
        var paso = x < 100 ? 5 : x < 1000 ? 10 : 50; return Math.round(x / paso) * paso;
      }
      return 5000;
    }
    function pintar() {
      var L = LINEAS[linea], n = cantidad(+rango.value), pl = L.planes.filter(function (p) { return n <= p.max; })[0];
      q("num").textContent = n.toLocaleString("es-ES");
      q("unidad").textContent = n === 1 ? L.unidad[0] : L.unidad[1];
      q("pregunta").textContent = L.pregunta;
      rango.setAttribute("aria-valuetext", n.toLocaleString("es-ES") + " " + L.unidad[1]);
      q("escala").innerHTML = L.puntos.map(function (p) { return "<span>" + p[1].toLocaleString("es-ES") + "</span>"; }).join("");
      q("plan").textContent = "Plan " + pl.nom;
      q("precio").textContent = euros(anual ? pl.p * 10 : pl.p) + " €";
      q("per").textContent = anual ? "al año + IVA (" + euros(Math.round(pl.p * 1000 / 12) / 100, true) + " € al mes)" : "al mes + IVA";
      q("det").textContent = pl.det + (linea === "socios" ? " Pruébalo gratis con 20 socios." : "");
      var cent = (anual ? pl.p * 10 / 12 : pl.p) / n * 100;
      q("socio").textContent = cent >= 100 ? "Unos " + euros(Math.round(cent) / 100, true) + " € por " + L.por + " al mes." : "Unos " + Math.max(1, Math.round(cent)) + " céntimos por " + L.por + " al mes.";
      if (conPlanes) {
        todos(".plan.om-reco").forEach(function (p) { p.classList.remove("om-reco"); });
        var art = document.querySelector('.plan[aria-labelledby="' + pl.id + '"]');
        if (art) art.classList.add("om-reco");
        var ver = q("ver"); if (ver) ver.href = "#" + pl.id.replace("plan-", "plan-");
      }
    }
    function ponLinea(l, desdeFuera) {
      if (!LINEAS[l]) return;
      linea = l;
      todos("[data-calc-linea]", caja).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-calc-linea") === l)); });
      if (!desdeFuera) { var nav = document.querySelector('a[data-linea="' + l + '"]'); if (nav) nav.click(); }
      pintar();
    }
    todos("[data-calc-linea]", caja).forEach(function (b) { b.addEventListener("click", function () { ponLinea(b.getAttribute("data-calc-linea")); }); });
    todos("[data-calc-pago]", caja).forEach(function (b) {
      b.addEventListener("click", function () {
        anual = b.getAttribute("data-calc-pago") === "anio";
        todos("[data-calc-pago]", caja).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        if (conPlanes) { var p = document.querySelector('.periodo-web [data-periodo="' + (anual ? "anual" : "mensual") + '"]'); if (p) p.click(); }
        pintar();
      });
    });
    rango.addEventListener("input", pintar);
    if (conPlanes) {
      // Si eligen la línea en las pestañas de los planes, la calculadora la sigue
      todos("a[data-linea]").forEach(function (a) { a.addEventListener("click", function () { ponLinea(a.getAttribute("data-linea"), true); }); });
      todos(".periodo-web [data-periodo]").forEach(function (b) {
        b.addEventListener("click", function () {
          anual = b.getAttribute("data-periodo") === "anual";
          todos("[data-calc-pago]", caja).forEach(function (x) { x.setAttribute("aria-pressed", String((x.getAttribute("data-calc-pago") === "anio") === anual)); });
          pintar();
        });
      });
      // Los planes del mismo nombre llevan ids sin título propio: el enlace "ver" baja a la tarjeta del plan
      var ver = q("ver");
      if (ver) ver.addEventListener("click", function (e) {
        var art = document.querySelector(".plan.om-reco"); if (!art) return;
        e.preventDefault(); art.scrollIntoView({ behavior: quieto() ? "auto" : "smooth", block: "center" });
      });
    }
    ponLinea(linea, true);
  }

  // ── 4 · Qué es una tarjeta activa ──
  function activas() {
    var caja = $("omPuntos"); if (!caja) return;
    var N = 48, mes = 0, ult, volvio, sem;
    function r() { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; }
    function inicio() {
      sem = 7; mes = 0; ult = []; volvio = [];
      for (var i = 0; i < N; i++) { ult.push(Math.floor(r() * 11)); volvio.push(false); }
      pintar();
    }
    function pintar() {
      var cuentan = 0;
      caja.innerHTML = ult.map(function (m, i) {
        var si = m < 6; if (si) cuentan++;
        return '<i class="' + (volvio[i] ? "vuelve" : si ? "si" : "") + '" data-m="' + (m === 0 ? "hoy" : m + "m") + '"></i>';
      }).join("");
      var vueltos = volvio.filter(Boolean).length;
      $("omActTxt").innerHTML = (mes ? "Mes " + mes + ". " : "Hoy. ") + "De " + N + " clientes que han pasado alguna vez, <b>" + cuentan + "</b> cuentan en tu plan." + (mes ? " Este mes han vuelto " + vueltos + "." : "");
    }
    $("omMes").addEventListener("click", function () {
      mes++;
      for (var i = 0; i < N; i++) {
        // Quien vino hace poco tiene más probabilidad de volver
        var p = ult[i] < 3 ? 0.42 : ult[i] < 6 ? 0.22 : 0.05;
        volvio[i] = r() < p;
        ult[i] = volvio[i] ? 0 : ult[i] + 1;
      }
      pintar();
    });
    $("omMesReinicio").addEventListener("click", inicio);
    inicio();
  }

  function iniciar() { sellar(); pestanas(); todos("[data-calc]").forEach(calculadora); activas(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
