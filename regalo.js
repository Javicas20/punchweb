// Página de la tarjeta regalo (regalo.html?token=…) y del carnet de socio (carnet.html?token=…): quien la
// recibe la guarda en Apple o Google Wallet.
// Los datos salen de recuperar?token=…&info=1 (no gasta usos del enlace); la descarga, de recuperar?token=….
"use strict";
(() => {
  const API = "https://pifswbumwcuqpvneqtbh.supabase.co/functions/v1";
  const $ = (id) => document.getElementById(id);
  const token = new URLSearchParams(location.search).get("token") || "";
  const ua = navigator.userAgent;
  const esAndroid = /android/i.test(ua);
  const esIOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const enApp = /instagram|fban|fbav|fb_iab|line\/|tiktok|whatsapp/i.test(ua);
  const euros = (c) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const fecha = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

  function esClaro(rgb) {
    const m = String(rgb).match(/(\d+)\D+(\d+)\D+(\d+)/);
    if (!m) return false;
    const [r, g, b] = m.slice(1).map(Number);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160;
  }
  function malo(texto) {
    $("nombreNegocio").textContent = "";
    const a = $("enlaceMalo"); a.hidden = false; if (texto) a.textContent = texto;
  }

  async function cargar() {
    if (!/^[0-9a-f]{20,64}$/.test(token)) return malo();
    let d;
    try {
      const r = await fetch(`${API}/recuperar?token=${encodeURIComponent(token)}&info=1`);
      if (!r.ok) return malo();
      d = await r.json();
    } catch { return malo("No se pudo cargar la tarjeta. Revisa tu conexión y vuelve a abrir el enlace."); }

    const socio = d.clase === "socio";
    const P = d.palabra || "Socio", p = P.toLowerCase();
    const raiz = document.documentElement;
    for (const [k, v] of [["--fondo", d.color_fondo], ["--texto", d.color_texto], ["--acento", d.color_etiquetas], ["--fondo-tarjeta", d.color_fondo], ["--texto-tarjeta", d.color_texto]]) raiz.style.setProperty(k, v);
    if (esClaro(d.color_fondo)) raiz.classList.add("claro");
    document.title = `${socio ? (P === "Pase" ? "Tu pase" : `Carnet de ${p}`) : "Tarjeta regalo"} · ${d.negocio}`;

    const cab = $("cab"), marca = $("tarjetaMarca");
    if (d.logo) {
      cab.textContent = "";
      const img = new Image(); img.alt = d.negocio; img.src = d.logo;
      img.onerror = () => { cab.textContent = ""; cab.append(Object.assign(document.createElement("span"), { className: "nombre", textContent: d.negocio })); };
      cab.appendChild(img);
    } else $("nombreNegocio").textContent = d.negocio;
    marca.append(Object.assign(document.createElement("b"), { textContent: d.negocio }));

    if (socio) { carnet(d); return; }
    $("titulo").textContent = d.para ? `${d.para}, tienes un regalo` : "Tienes una tarjeta regalo";
    $("subtitulo").textContent = `Una tarjeta regalo de ${euros(d.importe_centimos)} para usar en ${d.negocio}. Guárdala en la cartera del móvil y enséñala al pagar.`;
    $("saldo").textContent = euros(d.saldo_centimos);
    $("franja").src = d.franja;
    $("para").textContent = d.para ? `Para ${d.para}` : d.negocio;
    $("caduca").textContent = d.caduca_en ? fecha(d.caduca_en) : "Sin caducidad";
    $("vista").setAttribute("aria-label", `Tarjeta regalo de ${d.negocio} con ${euros(d.saldo_centimos)} de saldo${d.caduca_en ? `, válida hasta el ${fecha(d.caduca_en)}` : ""}`);
    if (d.dedicatoria) { const p = $("dedicatoria"); p.textContent = `«${d.dedicatoria}»`; p.hidden = false; }
    $("textoUso").textContent = `Al pagar en ${d.negocio}${d.direccion ? ` (${d.direccion})` : ""}, enseña la tarjeta: te descuentan el importe y verás el saldo que te queda. Guárdala en un solo móvil.`;
    $("contenido").hidden = false;
    botones(d, {
      anulada: "Esta tarjeta regalo está anulada. Si crees que es un error, pregunta en el local.",
      caducada: `Esta tarjeta regalo caducó el ${d.caduca_en ? fecha(d.caduca_en) : ""}. Pregunta en el local.`,
      enlace_caducado: "Este enlace ha caducado. Pide al local que te lo envíe de nuevo: tu saldo sigue ahí.",
      enlace_usado: "Este enlace ya se ha usado para guardar la tarjeta. Si no la tienes en tu móvil, pide al local que te lo envíe de nuevo.",
      ya_guardada: "Esta tarjeta regalo ya está guardada en un móvil: el enlace es para uno solo. Si es tuya y no la tienes, pide al local un enlace nuevo.",
    });
  }

  // Carnet de socio: número y nombre (la modalidad y hasta cuándo está al día no van en la tarjeta)
  function carnet(d) {
    const P = d.palabra || "Socio", p = P.toLowerCase();
    // Eventos y ocio: el servidor llama «Pase» al carnet; se usa con días y copas, sin cuota
    const pase = P === "Pase", cosa = pase ? "pase" : "carnet";
    document.querySelectorAll(".contador")[0].textContent = `${P} nº`;
    $("etiquetaSocio").textContent = P;
    const nombrePila = String(d.nombre || "").split(" ")[0];
    $("titulo").textContent = nombrePila ? `${nombrePila}, este es tu ${cosa}` : (pase ? "Tu pase" : `Tu carnet de ${p}`);
    $("subtitulo").textContent = pase
      ? `Tu pase de ${d.negocio}. Guárdalo en la cartera del móvil y enséñalo en la entrada y en la barra.`
      : `Tu carnet de ${p} de ${d.negocio}. Guárdalo en la cartera del móvil y enséñalo al entrar.`;
    $("saldo").textContent = d.numero;
    $("franja").src = d.franja;
    $("para").textContent = d.nombre;
    $("vista").setAttribute("aria-label", `${pase ? "Pase" : `Carnet de ${p}`} número ${d.numero} de ${d.negocio}, a nombre de ${d.nombre}`);
    $("textoUso").textContent = pase
      ? `Enséñalo en la entrada de ${d.negocio}${d.direccion ? ` (${d.direccion})` : ""} y en la barra: allí te descuentan cada copa y en tu móvil ves al momento las que te quedan. Es personal: guárdalo en un solo móvil.`
      : `Enséñalo al entrar en ${d.negocio}${d.direccion ? ` (${d.direccion})` : ""}. Cuando renueves la cuota, la fecha se cambia sola en tu móvil. Es personal: guárdalo en un solo móvil.`
        + (d.al_dia ? "" : " Ahora mismo tu cuota está vencida: renuévala en el local.");
    $("contenido").hidden = false;
    botones(d, {
      anulada: `Este ${cosa} está anulado. Si crees que es un error, pregunta en el local.`,
      enlace_caducado: "Este enlace ha caducado. Pide al local que te lo envíe de nuevo.",
      enlace_usado: `Este enlace ya se ha usado para guardar el ${cosa}. Si no lo tienes en tu móvil, pide al local que te lo envíe de nuevo.`,
      ya_guardada: `Este ${cosa} ya está guardado en un móvil: el enlace es para uno solo. Si es tuyo y no lo tienes, pide al local un enlace nuevo.`,
    });
  }

  // Botones para guardar en Apple o Google Wallet (o el motivo por el que ya no se puede)
  function botones(d, estados) {
    if (d.estado !== "ok") {
      $("acciones").hidden = true;
      const a = $("enlaceMalo"); a.hidden = false; a.textContent = estados[d.estado] || "Este enlace no es válido.";
      return;
    }

    const url = (p) => `${API}/recuperar?token=${encodeURIComponent(token)}&plataforma=${p}`;
    $("btnApple").href = url("apple"); $("btnGoogle").href = url("google");
    // Sin Wallet: la tarjeta regalo se descarga en PDF; el carnet de socio en PDF lo da el club (se puede copiar)
    const cosaSocio = d.palabra === "Pase" ? "pase" : "carnet";
    if (d.clase === "socio") $("sinWallet").textContent = d.palabra === "Pase" ? "¿No usas la cartera del móvil? Pide tu pase en PDF en el local." : "¿No usas la cartera del móvil? Pide tu carnet en PDF al club.";
    else { $("sinWallet").textContent = "¿No usas la cartera del móvil?"; $("btnPdf").href = url("pdf"); $("btnPdf").hidden = false; }
    if (esIOS) $("btnApple").hidden = false;
    else if (esAndroid) $("btnGoogle").hidden = false;
    else { $("btnApple").hidden = false; $("btnGoogle").hidden = false; $("avisoEscritorio").hidden = false; }
    if (enApp) {
      const a = $("avisoNavegador"); a.hidden = false;
      a.textContent = esIOS
        ? "Estás dentro de otra app. Para guardar la tarjeta, abre esta página en Safari: toca los tres puntos (…) y elige «Abrir en el navegador»."
        : "Estás dentro de otra app. Para guardar la tarjeta, abre esta página en Chrome: toca los tres puntos (⋮) y elige «Abrir en el navegador».";
    }
    $("btnPdf").addEventListener("click", () => {
      $("listo").hidden = false;
      $("textoListo").textContent = "Se está descargando tu tarjeta en PDF. Guárdala en el móvil para enseñarla, o imprímela: la segunda página es para recortar y llevar en la cartera.";
    });
    for (const b of [$("btnApple"), $("btnGoogle")]) {
      b.addEventListener("click", () => {
        $("listo").hidden = false;
        $("textoListo").textContent = b.id === "btnApple"
          ? `Se está abriendo tu ${d.clase === "socio" ? cosaSocio : "tarjeta"}. Pulsa «Añadir», arriba a la derecha, para guardarl${d.clase === "socio" ? "o" : "a"} en Wallet.`
          : `Se está abriendo Google Wallet. Pulsa «Guardar» para añadir tu ${d.clase === "socio" ? cosaSocio : "tarjeta"}.`;
      });
    }
  }
  cargar();
})();
