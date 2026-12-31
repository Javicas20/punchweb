// OnceMore Socios para clubes: portada animada, carnet en vivo, simulador de puerta, jornada, taquilla y calculadora.
// Todo ocurre en el navegador: no se envía nada a ningún servidor.
(function () {
  "use strict";
  var raiz = document.documentElement;
  function quieto() { return raiz.classList.contains("reducir") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var SVGNS = 'xmlns="http://www.w3.org/2000/svg"';

  // Color: luminosidad y contraste (WCAG) para elegir texto claro u oscuro sobre el color del club
  function rgb(h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function lum(h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mezcla(h, otro, k) { var a = rgb(h), b = rgb(otro); return "#" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0"); }).join(""); }

  // QR de adorno (no se puede leer): dibujo con las tres esquinas de un QR
  function qr(px, sem, color) {
    var s = sem, n = 25, c = px / n, h = "";
    function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    var F = [[0, 0], [18, 0], [0, 18]];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var on = false, f = null;
      for (var k = 0; k < 3; k++) if (x >= F[k][0] && x < F[k][0] + 7 && y >= F[k][1] && y < F[k][1] + 7) f = F[k];
      if (f) { var dx = x - f[0], dy = y - f[1]; on = dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5); }
      else on = r() > 0.52;
      if (on) h += '<rect x="' + (x * c).toFixed(2) + '" y="' + (y * c).toFixed(2) + '" width="' + (c + 0.3).toFixed(2) + '" height="' + (c + 0.3).toFixed(2) + '"/>';
    }
    return "<svg " + SVGNS + ' viewBox="0 0 ' + px + " " + px + '" fill="' + (color || "#111") + '" aria-hidden="true">' + h + "</svg>";
  }

  // Escudo inventado con las iniciales del club
  function iniciales(nombre) {
    var p = nombre.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    var fuera = { cd: 1, cf: 1, ud: 1, sd: 1, ad: 1, cp: 1, de: 1, del: 1, la: 1, el: 1, club: 1, y: 1 };
    var buenas = p.filter(function (w) { return !fuera[w.toLowerCase()]; });
    var base = buenas.length ? buenas : p;
    var t = base.slice(0, 2).map(function (w) { return w[0]; }).join("") || "C";
    return t.toUpperCase();
  }
  function escudo(f, a, nombre) {
    var borde = contraste(f, "#ffffff") > 2 ? a : mezcla(f, "#000", 0.35);
    return "<svg " + SVGNS + ' viewBox="0 0 60 68" aria-hidden="true"><path d="M30 2 56 10v22c0 17-11 28-26 34C15 60 4 49 4 32V10Z" fill="' + f + '" stroke="' + borde + '" stroke-width="3.5"/>' +
      '<path d="M30 6v57C17 57 8 47 8 32V12.6Z" fill="' + a + '" opacity=".22"/>' +
      '<text x="30" y="42" text-anchor="middle" font-family="Bricolage Grotesque,Inter,sans-serif" font-weight="800" font-size="' + (iniciales(nombre).length > 1 ? 21 : 26) + '" fill="' + a + '">' + esc(iniciales(nombre)) + "</text></svg>";
  }

  // Franja del carnet: el dibujo del deporte con los colores del club
  function franja(dep, f, a) {
    var fondo = mezcla(f, "#000", 0.28), l = 'fill="none" stroke="' + a + '" stroke-opacity=".55" stroke-width="3"';
    var g = "";
    if (dep === "futbol") g = '<rect x="-20" y="14" width="440" height="140" ' + l + '/><path d="M200 14v140" ' + l + '/><circle cx="200" cy="84" r="36" ' + l + '/><path d="M-20 44h60v80h-60M420 44h-60v80h60" ' + l + "/>";
    else if (dep === "baloncesto") g = '<path d="M200 0v170" ' + l + '/><circle cx="200" cy="85" r="34" ' + l + '/><path d="M0 20h70a65 65 0 0 1 0 130H0M400 20h-70a65 65 0 0 0 0 130h70" ' + l + "/>";
    else if (dep === "balonmano") g = '<path d="M200 0v170" ' + l + '/><path d="M0 10a80 75 0 0 1 0 150M400 10a80 75 0 0 0 0 150" ' + l + '/><path d="M0 -10a110 95 0 0 1 0 190M400 -10a110 95 0 0 0 0 190" ' + l + ' stroke-dasharray="10 10"/>';
    else if (dep === "padel") g = '<rect x="40" y="16" width="320" height="136" ' + l + '/><path d="M200 16v136M100 16v136M300 16v136M100 84h200" ' + l + "/>";
    else if (dep === "rugby") g = '<path d="M60 160V20M120 160V20M60 110h60M280 160V20M340 160V20M280 110h60" ' + l + ' stroke-width="5"/><ellipse cx="200" cy="85" rx="34" ry="22" ' + l + "/>";
    else g = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<path d="M' + (i * 80 - 60) + ' 170 L' + (i * 80 + 20) + ' 0 L' + (i * 80 + 56) + ' 0 L' + (i * 80 - 24) + ' 170z" fill="' + a + '" opacity=".22"/>'; }).join("");
    return "<svg " + SVGNS + ' viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="170" fill="' + fondo + '"/>' + g + "</svg>";
  }

  var ICO = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    ya: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  function pintarRes(el, tipo, titulo, nombre, detalle, extra) {
    el.className = "sx-res ver " + tipo;
    el.innerHTML = '<div class="sx-res-ico">' + ICO[tipo] + "</div><strong>" + esc(titulo) + "</strong><span>" + esc(nombre) + "</span><small>" + esc(detalle) + "</small>" + (extra || "");
  }

  // ── 1 · Portada: cola de carnets que pasan por la puerta ──
  function portada() {
    var cola = $("sxCola"), res = $("sxHeroeRes");
    if (!cola || !res) return;
    var gente = [
      ["Lucía Martín", "0128", "ok", "Adelante", "Abono temporada · Tribuna"],
      ["Marcos Gil", "0087", "ya", "Ya ha entrado", "Hoy a las 16:31. ¿Es la misma persona?"],
      ["Elena Ruiz", "0203", "no", "Cuota vencida", "Estaba al día hasta el 31 de octubre"],
      ["Pablo Serrano", "0341", "ok", "Adelante", "Socio infantil · Fondo"],
      ["Ana Molina", "0019", "ok", "Adelante", "Socia de honor"]
    ];
    var f = "#0f5132", a = "#ffffff";
    function mini(p) {
      var d = document.createElement("div");
      d.className = "sx-mini";
      d.style.setProperty("--c-f", f); d.style.setProperty("--c-t", "#fff");
      d.innerHTML = "<header><span class=\"sx-escudo-mini\">" + escudo(f, a, "CD Tu Club") + "</span><b>CD Tu Club</b><small>SOCIO Nº<em>" + p[1] + "</em></small></header><div class=\"fr\"></div><div class=\"pie\"><span>SOCIO<b>" + esc(p[0]) + "</b></span><span style=\"text-align:right\">CUOTA<b>" + (p[2] === "no" ? "31 oct" : "Al día") + "</b></span></div>";
      return d;
    }
    if (quieto()) {
      var d0 = mini(gente[0]); d0.style.transform = "translate(10px,40px) rotate(-6deg)"; cola.appendChild(d0);
      pintarRes(res, "ok", gente[0][3], gente[0][0], gente[0][4]);
      return;
    }
    var i = 0, fila = [];
    function sitio(d, n) {
      var w = cola.getBoundingClientRect().width, cw = d.offsetWidth || 240;
      var x = w - cw - 10 - n * 62, y = 40 - n * 34;
      d.style.transform = "translate(" + x + "px," + y + "px) rotate(" + (-4 - n * 4) + "deg) scale(" + (1 - n * 0.07) + ")";
      d.style.opacity = String(1 - n * 0.28); d.style.zIndex = String(10 - n);
    }
    function nueva() {
      var p = gente[i % gente.length]; i++;
      var d = mini(p); d.dataset.k = String(gente.indexOf(p));
      d.style.opacity = "0"; d.style.transform = "translate(-200px,-60px) rotate(-16deg) scale(.8)";
      cola.appendChild(d); fila.push(d);
      return d;
    }
    for (var n = 0; n < 3; n++) nueva();
    requestAnimationFrame(function () { fila.forEach(sitio); });
    function paso() {
      var d = fila.shift(), p = gente[+d.dataset.k], w = cola.getBoundingClientRect().width;
      d.style.transform = "translate(" + (w + 30) + "px,30px) rotate(0deg) scale(.8)"; d.style.opacity = "0";
      setTimeout(function () { res.className = "sx-res"; pintarRes(res, p[2], p[3], p[0], p[4]); }, 550);
      setTimeout(function () { d.remove(); }, 1000);
      nueva(); requestAnimationFrame(function () { requestAnimationFrame(function () { fila.forEach(sitio); }); });
      setTimeout(function () { res.className = "sx-res " + p[2]; }, 2700);
      setTimeout(paso, 3200);
    }
    setTimeout(paso, 1200);
  }

  // ── 2 · Carnet de tu club, en vivo ──
  function configurador() {
    var carnet = $("sxCarnet"); if (!carnet) return;
    var est = { nombre: "CD Tu Club", dep: "futbol", f: "#0f5132", a: "#ffffff", rival: "UD Vecinos", mod: "Abono temporada", wallet: "apple" };
    var nombres = { futbol: "Fútbol", baloncesto: "Baloncesto", balonmano: "Balonmano", padel: "Pádel", rugby: "Rugby", pena: "Peña" };
    var qrHecho = false;
    function pintar() {
      var t = contraste(est.f, "#ffffff") >= 4.5 ? "#ffffff" : "#111111";
      var etq = contraste(est.f, est.a) >= 3 ? est.a : (t === "#ffffff" ? "#ffffffcc" : "#111111b3");
      carnet.style.setProperty("--f", est.f); carnet.style.setProperty("--t", t); carnet.style.setProperty("--a", etq);
      carnet.classList.toggle("google", est.wallet === "google");
      $("sxEscudo").innerHTML = escudo(est.f, contraste(est.f, est.a) >= 2 ? est.a : t, est.nombre || "Club");
      $("sxClub").textContent = est.nombre || "Tu club";
      $("sxFranja").innerHTML = franja(est.dep, est.f, contraste(est.f, est.a) >= 1.6 ? est.a : t);
      $("sxPartido").textContent = (est.dep === "pena" ? "Quedada · " : "vs ") + (est.rival || "Rival");
      $("sxProx").textContent = est.dep === "pena" ? "Sáb 13:30" : "Dom 17:00";
      $("sxMod").textContent = est.mod;
      if (!qrHecho) { $("sxQr").innerHTML = qr(126, 41); qrHecho = true; }
      var txt = "Hola, quiero el carnet de socio de OnceMore para " + (est.nombre || "mi club") + " (" + nombres[est.dep] + "). ¿Me lo enseñáis?";
      $("sxPedir").href = "https://wa.me/34650312956?text=" + encodeURIComponent(txt);
    }
    $("sxNombre").addEventListener("input", function (e) { est.nombre = e.target.value.trim(); pintar(); });
    $("sxRival").addEventListener("input", function (e) { est.rival = e.target.value.trim(); pintar(); });
    $("sxModalidad").addEventListener("change", function (e) { est.mod = e.target.value; pintar(); });
    function grupo(id, fn) {
      var botones = Array.prototype.slice.call($(id).querySelectorAll("button"));
      botones.forEach(function (b) { b.addEventListener("click", function () { botones.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); fn(b); pintar(); }); });
      return botones;
    }
    grupo("sxDeporte", function (b) { est.dep = b.dataset.d; });
    var colores = grupo("sxColores", function (b) { est.f = b.dataset.f; est.a = b.dataset.a; });
    $("sxColorPropio").addEventListener("input", function (e) {
      colores.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      est.f = e.target.value; est.a = contraste(est.f, "#ffffff") >= 3 ? "#ffffff" : "#111111"; pintar();
    });
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".sx-config [data-w]"));
    tabs.forEach(function (b) { b.addEventListener("click", function () { tabs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); est.wallet = b.dataset.w; pintar(); }); });
    $("sxForm").addEventListener("submit", function (e) { e.preventDefault(); });
    // Inclinación del carnet al pasar el ratón
    var wrap = $("sxCarnetWrap");
    if (!quieto() && window.matchMedia && matchMedia("(hover: hover)").matches) {
      wrap.addEventListener("pointermove", function (e) {
        var r = carnet.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        carnet.style.setProperty("--ry", (x * 14).toFixed(2) + "deg"); carnet.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
      });
      wrap.addEventListener("pointerleave", function () { carnet.style.setProperty("--ry", "0deg"); carnet.style.setProperty("--rx", "0deg"); });
    }
    pintar();
  }

  // ── 3 · Simulador de puerta ──
  function puerta() {
    var res = $("sxPuertaRes"); if (!res) return;
    var nombres = ["Lucía Martín", "Carlos Romero", "Marta Gil", "Javier Ortega", "Elena Navarro", "Pablo Serrano", "Ana Molina", "Diego Castro", "Laura Rubio", "Sergio Prieto", "Irene Campos", "Hugo Delgado"];
    var min = 16 * 60 + 42, entradas = 0, rechazos = 0, pend = 0, k = 0, ultimo = null, barras = new Array(14).fill(0), timer = null;
    var sinRed = $("sxSinRed"), red = $("sxRed"), lista = $("sxLista");
    var hb = $("sxBarras"); hb.innerHTML = barras.map(function () { return "<i style=\"height:4%\"></i>"; }).join("");
    function hora(m) { return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
    function cifras() {
      $("sxEntradas").textContent = entradas; $("sxRechazos").textContent = rechazos; $("sxPend").textContent = pend; $("sxReloj").textContent = hora(min);
      var max = Math.max.apply(null, barras.concat([3])), act = Math.min(13, Math.floor((min - (16 * 60 + 40)) / 5));
      Array.prototype.forEach.call(hb.children, function (b, i) { b.style.height = Math.max(4, (barras[i] / max) * 100) + "%"; b.classList.toggle("ahora", i === act); });
    }
    function apuntar(nombre, etiqueta, clase) {
      var vacio = lista.querySelector(".vacio"); if (vacio) vacio.remove();
      var li = document.createElement("li");
      li.innerHTML = "<b>" + esc(nombre) + (etiqueta ? ' <em class="' + clase + '">' + esc(etiqueta) + "</em>" : "") + "</b><span>" + hora(min) + "</span>";
      lista.insertBefore(li, lista.firstChild);
      while (lista.children.length > 5) lista.lastChild.remove();
    }
    function escanear(tipo) {
      min += 1 + Math.floor(Math.random() * 2);
      var sr = sinRed.checked, extra = sr ? '<span class="sx-sinred">Sin conexión: se subirá al volver la red</span>' : "";
      clearTimeout(timer);
      if (tipo === "ok") {
        var n = nombres[k++ % nombres.length]; ultimo = { n: n, h: hora(min) };
        entradas++; barras[Math.min(13, Math.floor((min - (16 * 60 + 40)) / 5))]++; if (sr) pend++;
        pintarRes(res, "ok", "Adelante", n, "Socio nº " + String(100 + k * 7).padStart(4, "0") + " · Abono temporada", extra);
        apuntar(n, sr ? "sin red" : "", "red");
      } else if (tipo === "ya") {
        if (!ultimo) { escanear("ok"); return; }
        rechazos++;
        pintarRes(res, "ya", "Ya ha entrado", ultimo.n, "Entró hoy a las " + ultimo.h + ". Si es otra persona, puede ser una copia.", extra);
        apuntar(ultimo.n, "repetido", "ya");
      } else if (tipo === "no") {
        rechazos++;
        pintarRes(res, "no", "Cuota vencida", "Rubén Vidal", "Estaba al día hasta el 31 de octubre", extra);
        apuntar("Rubén Vidal", "vencida", "no");
      } else {
        rechazos++;
        pintarRes(res, "no", "Socio de Fondo", "Nerea Lozano", "Que entre por la puerta 2", extra);
        apuntar("Nerea Lozano", "otra puerta", "no");
      }
      cifras();
      timer = setTimeout(function () { res.className = "sx-res"; }, 2600);
    }
    Array.prototype.forEach.call(document.querySelectorAll(".sx-sim"), function (b) { b.addEventListener("click", function () { escanear(b.dataset.sim); }); });
    sinRed.addEventListener("change", function () {
      red.classList.toggle("no", sinRed.checked);
      red.querySelector("span").textContent = sinRed.checked ? "Sin conexión" : "En línea";
      if (!sinRed.checked && pend) {
        var n = pend; pend = 0; cifras();
        var vacio = lista.querySelector(".vacio"); if (vacio) vacio.remove();
        var li = document.createElement("li"); li.innerHTML = "<b>Vuelve la red: " + n + (n === 1 ? " entrada subida" : " entradas subidas") + "</b><span>" + hora(min) + "</span>";
        lista.insertBefore(li, lista.firstChild);
      }
    });
    cifras();
  }

  // ── 4 · Jornada: la pantalla del móvil cambia con cada paso ──
  function jornada() {
    var pant = $("sxJornada"); if (!pant) return;
    var f = "#0f5132";
    var carnetMini = '<div style="border-radius:16px;overflow:hidden;background:' + f + ';color:#fff;box-shadow:0 10px 24px rgba(0,0,0,.35)"><div style="display:flex;align-items:center;gap:8px;padding:12px 14px"><span style="width:26px;height:30px">' + escudo(f, "#fff", "CD Tu Club") + '</span><b style="font:800 14px var(--display);flex:1">CD Tu Club</b><small style="font:600 9px var(--cuerpo);text-align:right">SOCIO Nº<br><span style="font-size:13px">0203</span></small></div><div style="height:62px">' + franja("futbol", f, "#fff") + '</div><div style="display:flex;justify-content:space-between;padding:10px 14px 14px;font:600 9px var(--cuerpo);letter-spacing:.05em"><span>SOCIO<br><b style="font:500 13px var(--cuerpo);letter-spacing:0">Lucía Martín</b></span><span style="text-align:right">PRÓXIMO<br><b style="font:500 13px var(--cuerpo);letter-spacing:0">Dom 17:00</b></span></div></div>';
    var P = [
      '<div class="sx-j sx-j-claro"><h4>Partidos</h4><p class="sub">CD Tu Club · temporada 26/27</p><div class="tj"><b>Nuevo partido</b><div class="fila"><span>Rival</span><b style="display:inline;font-size:13px">UD Vecinos</b></div><div class="fila"><span>Día</span><span>Dom 14 · 17:00</span></div><div class="fila"><span>Puertas</span><span>16:30</span></div><span class="btnj">Guardar partido</span></div><div class="tj" style="font-size:12.5px;color:var(--gris)">Al guardarlo, el carnet de tus 412 socios enseña el próximo partido.</div></div>',
      '<div class="sx-j sx-j-cartera"><p class="tit">Cartera</p><div class="sx-noti" style="--c-f:' + f + '"><i></i><div><b>CD Tu Club <span>ahora</span></b>Domingo a las 17:00, todos al campo. ¡Vamos!</div></div>' + carnetMini + "</div>",
      '<div class="sx-j sx-j-claro"><h4>Hoy en la puerta</h4><p class="sub">Dom 14 · CD Tu Club – UD Vecinos</p><div class="tj"><div class="fila"><span>Puerta 1 · Tribuna</span><span class="chip">Abierta</span></div><div class="fila"><span>Puerta 2 · Fondo</span><span class="chip">Abierta</span></div><div class="fila"><span>Lista de socios</span><span>412 guardados</span></div></div><span class="btnj">Abrir la puerta</span><div class="tj" style="margin-top:10px;font-size:12.5px;color:var(--gris)">Si se va la cobertura, la puerta sigue y sube las entradas al volver.</div></div>',
      '<div class="sx-j sx-j-claro"><h4>Taquilla</h4><p class="sub">Dom 14 · entradas a la venta</p><div class="tj"><div class="fila"><span>General · 8 €</span><b style="display:inline">2</b></div><div class="fila"><span>Niño · 3 €</span><b style="display:inline">1</b></div><div class="fila"><span>Total</span><b style="display:inline">19 €</b></div><span class="btnj">Imprimir entrada</span></div><div class="tj"><div class="fila"><span>Vendidas hoy</span><b style="display:inline">86</b></div><div class="fila"><span>Caja</span><b style="display:inline">574 €</b></div></div></div>',
      '<div class="sx-j sx-j-claro"><h4>Resumen</h4><p class="sub">CD Tu Club – UD Vecinos</p><div class="tj"><div style="display:flex;justify-content:space-between"><span>Socios<b style="font:800 26px var(--display)">318</b></span><span>Entradas<b style="font:800 26px var(--display)">86</b></span><span>No pasaron<b style="font:800 26px var(--display)">7</b></span></div><div class="sx-barras-j">' + [10, 18, 34, 62, 100, 74, 40, 16, 8].map(function (h, i) { return '<i style="height:' + h + '%"' + (i === 4 ? ' class="pico"' : "") + "></i>"; }).join("") + '</div><small style="color:var(--gris)">Hora punta: 16:50 a 16:55</small></div><div class="tj"><div class="fila"><span>Cuota vencida</span><b style="display:inline">4</b></div><div class="fila"><span>Repetidos</span><b style="display:inline">3</b></div></div></div>'
    ];
    pant.innerHTML = P.join("");
    var pantallas = pant.children, pasos = Array.prototype.slice.call(document.querySelectorAll(".sx-pasos li"));
    function activar(n) {
      pasos.forEach(function (li, i) { li.classList.toggle("activo", i === n); });
      Array.prototype.forEach.call(pantallas, function (p, i) { p.classList.toggle("ver", i === n); });
    }
    activar(0);
    if (!("IntersectionObserver" in window)) { pasos.forEach(function (li) { li.classList.add("activo"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) activar(+e.target.dataset.paso); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    pasos.forEach(function (li) { io.observe(li); });
  }

  // ── 5 · Taquilla ──
  function taquilla() {
    var tk = $("sxTicket"); if (!tk) return;
    var precios = { general: 8, nino: 3 }, cant = { general: 2, nino: 1 }, num = 86;
    function total() { return cant.general * precios.general + cant.nino * precios.nino; }
    function pintarTotal() {
      Array.prototype.forEach.call(document.querySelectorAll(".sx-tipo"), function (t) { t.querySelector("output").textContent = cant[t.dataset.tipo]; });
      $("sxTotal").textContent = total() + " €";
      $("sxImprimir").disabled = total() === 0;
    }
    Array.prototype.forEach.call(document.querySelectorAll(".sx-tipo"), function (t) {
      Array.prototype.forEach.call(t.querySelectorAll("button"), function (b) {
        b.addEventListener("click", function () { var k = t.dataset.tipo; cant[k] = Math.max(0, Math.min(9, cant[k] + Number(b.dataset.m))); pintarTotal(); });
      });
    });
    function ticket() {
      num++;
      var lineas = [];
      if (cant.general) lineas.push(cant.general + " × General", cant.general * 8 + " €");
      if (cant.nino) lineas.push(cant.nino + " × Niño", cant.nino * 3 + " €");
      var h = "<h4>CD Tu Club</h4><p class=\"c\">vs UD Vecinos · Dom 14 · 17:00</p>";
      for (var i = 0; i < lineas.length; i += 2) h += '<div class="l"><span>' + lineas[i] + "</span><span>" + lineas[i + 1] + "</span></div>";
      h += '<div class="l"><b>Total</b><b>' + total() + " €</b></div>" + qr(128, 7 + num) + '<p class="c">Entrada nº ' + String(num).padStart(4, "0") + "<br>Entran " + (cant.general + cant.nino) + (cant.general + cant.nino === 1 ? " persona" : " personas") + ", una vez</p>";
      tk.innerHTML = h;
    }
    $("sxImprimir").addEventListener("click", function () {
      tk.classList.remove("sale");
      if (quieto()) { ticket(); tk.classList.add("sale"); return; }
      setTimeout(function () { ticket(); void tk.offsetWidth; tk.classList.add("sale"); }, tk.innerHTML ? 350 : 0);
    });
    pintarTotal(); ticket(); tk.classList.add("sale");
  }

  // ── 7 · Calculadora de precio ──
  function precio() {
    var r = $("sxSocios"); if (!r) return;
    var puntos = [[0, 20], [25, 300], [50, 750], [75, 2000], [100, 5000]], anual = false;
    var planes = [
      { max: 300, nom: "Socios Base", p: 32, det: "Hasta 300 socios. Carnets con cuota, modo puerta, partidos y avisos.", btn: "Empezar" },
      { max: 750, nom: "Socios", p: 55, det: "Hasta 750 socios. Todo lo de Socios Base y la taquilla con entradas impresas.", btn: "Empezar" },
      { max: 2000, nom: "Socios Plus", p: 75, det: "Hasta 2.000 socios. Todo lo de Socios y un cambio de diseño del carnet al año.", btn: "Empezar" },
      { max: 5000, nom: "Socios Pro", p: 120, det: "Hasta 5.000 socios. Todo lo de Socios Plus, para clubes con mucho movimiento.", btn: "Hablar con nosotros" }
    ];
    function socios(v) {
      for (var i = 1; i < puntos.length; i++) if (v <= puntos[i][0]) {
        var a = puntos[i - 1], b = puntos[i], x = a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]);
        var paso = x < 100 ? 5 : x < 1000 ? 10 : 50; return Math.round(x / paso) * paso;
      }
      return 5000;
    }
    function euros(n) { return (Math.round(n * 100) / 100).toLocaleString("es-ES", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
    function pintar() {
      var n = socios(+r.value), pl = planes.filter(function (p) { return n <= p.max; })[0];
      $("sxSociosN").textContent = n.toLocaleString("es-ES");
      r.setAttribute("aria-valuetext", n + " socios");
      $("sxPlanNom").textContent = pl.nom;
      $("sxPlanPrecio").textContent = (anual ? euros(pl.p * 10) : euros(pl.p)) + " €";
      $("sxPlanPer").textContent = anual ? "al año + IVA (" + euros(pl.p * 10 / 12) + " € al mes)" : "al mes + IVA";
      $("sxPlanDet").textContent = pl.det;
      var cent = (anual ? pl.p * 10 / 12 : pl.p) / n * 100;
      $("sxPlanSocio").textContent = cent >= 100 ? "Unos " + euros(cent / 100) + " € por socio al mes." : "Unos " + Math.max(1, Math.round(cent)) + " céntimos por socio al mes.";
      var b = $("sxPlanBtn"); b.textContent = pl.btn; b.href = "#contacto";
    }
    r.addEventListener("input", pintar);
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-pago]"));
    tabs.forEach(function (b) { b.addEventListener("click", function () { tabs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); anual = b.dataset.pago === "anio"; pintar(); }); });
    pintar();
  }

  // Aparición suave de los titulares al hacer scroll
  function apariciones() {
    if (quieto() || !("IntersectionObserver" in window)) return;
    var els = Array.prototype.slice.call(document.querySelectorAll(".sx-cabeza, .sx-config-txt h2, .sx-taq-in h2, .sx-app-in h2, .sx-calc, .sx-acordeon"));
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("ya"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach(function (el) { el.classList.add("sx-aparece"); io.observe(el); });
  }

  function iniciar() { portada(); configurador(); puerta(); jornada(); taquilla(); precio(); apariciones(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
