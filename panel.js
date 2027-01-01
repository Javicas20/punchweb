// Código de panel.html (fuera de la página para que la CSP no permita scripts en línea)
"use strict";
  // Datos públicos del proyecto (URL y clave publishable). El lector de QR (jsQR) solo se carga si el navegador no trae uno.
  const SUPABASE_URL = "https://pifswbumwcuqpvneqtbh.supabase.co";
  const SUPABASE_KEY = "sb_publishable_OQ9uJBW5zEBbXsKB0O0kmQ_gxDer4CP";
  const VERSION = "115";
  const $ = (id) => document.getElementById(id);
  $("arranque").hidden = true;
  $("pie").textContent = `OnceMore · v${VERSION}`;
  window.addEventListener("error", (ev) => aviso("Error en la página: " + ev.message, "error"));

  const MENSAJES = {
    tarjeta_anulada: "Esta tarjeta está anulada: no se puede sacar en PDF.",
    tarjeta_no_encontrada: "No existe esa tarjeta en tu negocio.",
    tarjeta_de_baja: "Este cliente está dado de baja: su tarjeta ya no se puede usar.",
    pago_pendiente: "No se puede sellar: la suscripción tiene un pago pendiente. Escríbenos a caserojavier3@gmail.com para renovarla.",
    no_autorizado: "Solo el dueño del negocio puede hacer esto.",
    premio_pendiente: "Esta tarjeta ya tiene el premio: canjéalo primero.",
    demasiado_pronto: "Se acaba de sellar. Espera 30 segundos antes de volver a sellar.",
    premio_no_disponible: "Aún no tiene todos los sellos.",
    sin_sellos: "No hay sellos que anular.",
    sin_sesion: "Tu sesión ha caducado. Vuelve a entrar.",
    bono_terminado: "El bono está terminado. Renuévalo para seguir usándolo.",
    bono_sin_usar: "El bono todavía no se ha usado: no hace falta renovarlo.",
    no_autorizado: "Solo el dueño del negocio puede cambiar los ajustes.",
    visitas_no_validas: "El número de pasos debe estar entre 1 y 50.",
    falta_premio: "Escribe el premio.",
    puntos_por_euro_no_validos: "Los puntos por cada euro deben estar entre 1 y 100.",
    demasiados_premios: "El catálogo puede tener como mucho 8 premios.",
    premio_sin_nombre: "Escribe el nombre de cada premio.",
    premio_puntos_no_validos: "Cada premio necesita un número de puntos entre 1 y 1.000.000.",
    programa_de_puntos: "Este negocio usa puntos: abre la ficha del cliente para sumar puntos por su compra.",
    es_tarjeta_regalo: "Es una tarjeta regalo: no lleva sellos. Ábrela para cobrar con su saldo.",
    no_es_regalo: "Esta tarjeta no es una tarjeta regalo.",
    saldo_insuficiente: "No tiene saldo suficiente para ese importe.",
    regalo_caducado: "Esta tarjeta regalo ha caducado: ya no se puede usar.",
    cobro_repetido: "Acabas de cobrar ese mismo importe. Si de verdad es otro cobro, espera unos segundos.",
    ya_devuelto: "Ese cobro ya se había devuelto.",
    devolucion_solo_dueno: "Han pasado más de 30 minutos: solo el dueño puede devolver este cobro.",
    saldo_maximo: "El saldo no puede pasar de 1.000 €.",
    importe_no_valido: "El importe no es válido (entre 1 € y 1.000 €).",
    caducidad_no_valida: "La validez elegida no es válida.",
    texto_demasiado_largo: "El nombre o la dedicatoria son demasiado largos.",
    demasiadas_regalo: "Has creado muchas tarjetas regalo hoy (máximo 100). Mañana podrás crear más.",
    suscripcion_inactiva: "No se pueden crear tarjetas regalo con un pago pendiente o la suscripción pausada. Revisa «Plan y pagos».",
    movimiento_no_encontrado: "No se encontró ese cobro.",
    demasiados_enlaces: "Ya se han creado muchos enlaces hoy para esta tarjeta. Prueba mañana o enséñale el QR.",
    es_carnet_socio: "Es un carnet de socio: no lleva sellos. Ábrelo para registrar la entrada o renovar la cuota.",
    no_es_socio: "Esta tarjeta no es un carnet de socio.",
    cuota_vencida: "La cuota de este socio está vencida. Renuévala para que pueda entrar.",
    entrada_repetida: "Acabas de registrar su entrada. Si de verdad vuelve a entrar, espera un minuto.",
    cuota_no_valida: "Elige cuántos meses ha pagado (de 1 a 24) o una fecha de hoy en adelante (como mucho dentro de 3 años).",
    falta_nombre: "Escribe el nombre y apellidos del socio.",
    demasiados_socios: "Has dado de alta a muchos socios hoy (máximo 100). Mañana podrás dar de alta a más.",
    limite_tarjetas: "Has llegado al límite de tarjetas activas de tu plan. Revisa «Plan y pagos».",
  };
  // Euros: el saldo se guarda en céntimos
  const euros = (c) => (Number(c) / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  function centimos(texto) {
    const v = String(texto || "").replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
    return Math.round(Number(v) * 100);
  }
  const hoyMadrid = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  const regaloCaducado = (t) => !!t.caduca_en && t.caduca_en < hoyMadrid();
  // Carnet de socio: está al día hasta el final de su día de vencimiento (hora de Madrid)
  const cuotaVencida = regaloCaducado;
  const numSocio = (n) => String(n || 0).padStart(4, "0");
  const fechaLargaES = (d) => new Date(d + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  const fechaCortaES = (d) => new Date(d + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");

  // ── Aviso flotante ──
  let avisoTimer;
  function aviso(texto, tipo = "") {
    const t = $("estado"); t.textContent = texto; t.className = `toast vidrio ver ${tipo}`;
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => t.classList.remove("ver"), tipo === "error" ? 7000 : 4500);
  }

  // ── Sesión ──
  let sesion = null;
  try { sesion = JSON.parse(localStorage.getItem("punch-sesion") || "null"); } catch {}
  const guardar = (s) => { sesion = s; try { s ? localStorage.setItem("punch-sesion", JSON.stringify(s)) : localStorage.removeItem("punch-sesion"); } catch {} };
  const caducada = () => !sesion || Date.now() / 1000 > sesion.expires_at - 30;

  // Renueva la sesión con el refresh token para no tener que entrar cada hora.
  // Devuelve true si la renueva, false si el servidor la rechaza y null si no hay red (se conserva:
  // la puerta del club puede quedarse sin cobertura y no debe cerrarse la sesión por eso).
  // Una sola renovación a la vez: el refresh token es de un solo uso.
  let renovando = null;
  function renovar() {
    if (!renovando) renovando = renovarYa().then((r) => { renovando = null; return r; }, () => { renovando = null; return null; });
    return renovando;
  }
  async function renovarYa() {
    if (!sesion || !sesion.refresh_token) return false;
    // Con mala cobertura no se espera indefinidamente (la puerta no puede quedarse colgada)
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const reloj = ctl ? setTimeout(() => ctl.abort(), 10000) : 0;
    try {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
        body: JSON.stringify({ refresh_token: sesion.refresh_token }), signal: ctl ? ctl.signal : undefined,
      });
      clearTimeout(reloj);
      if (r.status >= 500 || r.status === 429) return null;
      if (!r.ok) return false;
      const d = await r.json();
      guardar({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
      if (sesionOk) {
        const est = await estadoSesion();
        if (est !== "ok" && est !== "sin_red") { sesionOk = false; return false; }
      }
      return true;
    } catch { clearTimeout(reloj); return null; }
  }
  async function asegurarSesion() {
    if (sesion && caducada() && (await renovar()) === false) guardar(null);
    return !!sesion;
  }

  // ── Verificación de la sesión (contraseña + código del correo o de la app) ──
  // La base de datos solo deja ver datos del negocio a sesiones verificadas y sin caducar (7 días, o 3 sin usar).
  let sesionOk = false, modoCodigo = "correo", factorApp = null;
  const datosToken = (d) => ({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
  async function auth(ruta, metodo = "GET", cuerpo) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/${ruta}`, { method: metodo, headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error_code || d.msg || `HTTP ${r.status}`); e.status = r.status; throw e; }
    return d;
  }
  async function rpc(fn, args = {}) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify(args) });
    if (r.status === 401) throw new Error("sin_sesion");
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    // Las funciones que no devuelven nada responden sin cuerpo (204): no es un error
    const texto = await r.text();
    return texto ? JSON.parse(texto) : null;
  }
  // "sin_red" si no se pudo preguntar (sin cobertura): no es motivo para cerrar la sesión
  async function estadoSesion() { try { return await rpc("comprobar_sesion"); } catch (e) { return e.message === "sin_sesion" ? "sin_sesion" : "sin_red"; } }
  // Cierra la sesión en el servidor (y en todos los dispositivos si se pide) y la borra de este móvil
  async function cerrarSesion(todas = false) {
    if (sesion) { try { await fetch(`${SUPABASE_URL}/auth/v1/logout?scope=${todas ? "global" : "local"}`, { method: "POST", headers: cabeceras() }); } catch {} }
    guardar(null); sesionOk = false;
  }
  function mostrarPaso(cual) {
    $("pasoClave").hidden = cual !== "clave"; $("pasoCodigo").hidden = cual !== "codigo";
    $("login").hidden = false; $("app").hidden = true; document.documentElement.classList.remove("con-app");
  }
  async function pedirCodigoCorreo() {
    const m = $("codigoMsg"); m.className = "msg";
    try { await auth("reauthenticate"); m.textContent = ""; }
    catch (e) { m.className = "msg error"; m.textContent = e.status === 429 ? "Acabamos de enviarte un código. Espera un minuto antes de pedir otro." : "No se pudo enviar el código. Inténtalo de nuevo en un momento."; }
  }
  async function empezarVerificacion() {
    $("codigo").value = ""; $("codigoMsg").textContent = "";
    let user = {};
    try { user = await auth("user"); } catch (e) { await cerrarSesion(); mostrarPaso("clave"); return; }
    // Los negocios entran siempre con el código del correo (la app de códigos es solo para administración)
    factorApp = null; modoCodigo = "correo";
    const em = user.email || "", oculto = em.replace(/^(.{2})[^@]*(@.*)$/, "$1•••$2");
    $("codigoTexto").textContent = modoCodigo === "app"
      ? "Abre tu app de códigos (Google Authenticator u otra) y escribe el código de 6 cifras de OnceMore."
      : `Por seguridad, te hemos enviado un código de 6 cifras a ${oculto}. Revisa también la carpeta de spam.`;
    $("reenviar").hidden = modoCodigo === "app";
    mostrarPaso("codigo"); $("codigo").focus();
    if (modoCodigo === "correo") await pedirCodigoCorreo();
  }
  const TEXTO_CODIGO = {
    codigo_incorrecto: "El código no es correcto. Revísalo e inténtalo de nuevo.",
    codigo_caducado: "El código ha caducado. Pulsa «Enviar otro código».",
    demasiados_intentos: "Demasiados intentos. Pulsa «Enviar otro código» para recibir uno nuevo.",
  };
  async function verificar() {
    const codigo = $("codigo").value.replace(/\D/g, ""), m = $("codigoMsg");
    if (codigo.length !== 6) { m.className = "msg error"; m.textContent = "Escribe las 6 cifras del código."; return; }
    $("verificar").disabled = true; m.className = "msg"; m.textContent = "Comprobando…";
    try {
      if (modoCodigo === "app") {
        const ch = await auth(`factors/${factorApp.id}/challenge`, "POST", {});
        const d = await auth(`factors/${factorApp.id}/verify`, "POST", { challenge_id: ch.id, code: codigo });
        guardar(datosToken(d));
      }
      const res = await rpc("verificar_codigo", { p_codigo: modoCodigo === "app" ? "" : codigo });
      if (res !== "ok") {
        if (res === "sin_sesion" || res === "caducada") { await cerrarSesion(); mostrarPaso("clave"); $("loginMsg").className = "msg error"; $("loginMsg").textContent = "Tu sesión ha caducado. Vuelve a entrar."; return; }
        m.className = "msg error"; m.textContent = TEXTO_CODIGO[res] || "No se pudo verificar."; return;
      }
      sesionOk = true; m.textContent = "";
      await pintar(); bienvenida(); setTimeout(abrirPendiente, 2000);
    } catch (e) {
      m.className = "msg error"; m.textContent = e.message === "invalid_mfa_code" || e.message === "mfa_verification_failed" ? TEXTO_CODIGO.codigo_incorrecto : "No se pudo verificar: " + e.message;
    } finally { $("verificar").disabled = false; }
  }

  async function entrar(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error_code || d.msg || d.error_description || `HTTP ${r.status}`);
    guardar({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
  }

  const cabeceras = () => ({ apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}` });

  async function leer(ruta) {
    await asegurarSesion();
    if (!sesion) throw new Error("sin_sesion");
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, { headers: cabeceras() });
    if (r.status === 401) { guardar(null); throw new Error("sin_sesion"); }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }

  // ── Pantalla ──
  const colores = {};
  let nombresNegocio = "";
  function puntos(cont, sellos, total, color, bono) {
    cont.textContent = ""; cont.style.setProperty("--c", color || "#557b6b");
    for (let i = 0; i < total; i++) { const p = document.createElement("i"); if (bono ? i >= sellos : i < sellos) p.className = "on"; cont.appendChild(p); }
  }
  const unidad = (n, q) => (q === 1 ? n.unidad_singular : n.unidad_plural);
  // Programa de puntos
  const textoPuntos = (x) => (x === 1 ? "1 punto" : `${Number(x).toLocaleString("es-ES")} puntos`);
  const catalogo = (n) => [...(Array.isArray(n.premios_puntos) ? n.premios_puntos : [])].sort((a, b) => a.puntos - b.puntos);
  // 2350 céntimos y 1 punto por euro → 23 puntos (los céntimos sueltos no suman)
  const puntosDe = (centimos, ppe) => Math.floor((centimos * (ppe || 1)) / 100);
  // Resumen de una tarjeta según el tipo de programa
  function resumen(t) {
    if (t.negocio.tipo === "puntos") return textoPuntos(t.puntos || 0);
    const n = t.negocio, total = n.visitas_para_premio, quedan = Math.max(0, total - t.sellos);
    if (n.tipo === "bono") return quedan === 0 ? "bono terminado" : `le quedan ${quedan} ${unidad(n, quedan)} de ${total}`;
    return t.sellos >= total ? "premio listo" : `${t.sellos}/${total} · le quedan ${quedan}`;
  }

  async function pintar() {
    await asegurarSesion();
    if (sesion && !sesionOk) {
      const est = await estadoSesion();
      if (est === "ok") sesionOk = true;
      else if (est === "sin_verificar") { await empezarVerificacion(); return; }
      else if (est === "sin_red") { /* se vuelve a comprobar en la próxima carga */ }
      else { await cerrarSesion(); $("loginMsg").className = "msg error"; $("loginMsg").textContent = "Por seguridad, vuelve a entrar con tu contraseña."; }
    }
    if (!sesion) { mostrarPaso("clave"); return; }
    $("login").hidden = true; $("app").hidden = false; document.documentElement.classList.add("con-app");
    comprobarBotonPuerta();   // también sin red: la puerta funciona sin conexión
    try {
      // Con varios negocios se trabaja con uno cada vez: sus clientes, sus datos y su puerta
      const negocios = await cargarNegocios();
      if (!negocioListo(negocios)) return;
      const activoT = negocios.find((n) => n.id === negocioActivoId);
      document.body.classList.toggle("modo-taquilla", !!(activoT && esPersonal(activoT.rol)));
      if (activoT && esPersonal(activoT.rol)) {
        nombresNegocio = activoT.nombre;
        $("negocio").textContent = nombresNegocio; $("rolBarra").textContent = activoT.rol === "camarero" ? "Barra de" : "Puerta de";
        $("cambiarNegocioNombre").textContent = nombresNegocio;
        $("cambiarNegocio").setAttribute("aria-label", `Cambiar de negocio (ahora: ${nombresNegocio})`);
        verVista("taquilla");
        return;
      }
      if (!misNegocios.length) cargarAjustes();
      aplicarFuncionesClientes();
      const activo = negocios.find((n) => n.id === negocioActivoId);
      if (!pagoComprobado) { pagoComprobado = true; comprobarPago(activo ? [activo] : []); }
      nombresNegocio = activo ? activo.nombre : "";
      $("negocio").textContent = nombresNegocio || "Sin negocio asignado";
      $("cambiarNegocioNombre").textContent = nombresNegocio;
      $("cambiarNegocio").setAttribute("aria-label", `Cambiar de negocio (ahora: ${nombresNegocio})`);
      if (modoLista === "regalos") { await pintarRegalosActivos(); return; }
      if (modoLista === "socios") { await pintarSociosLista(); return; }
      const tarjetas = await leer(`tarjetas?select=serie,nombre_cliente,sellos,puntos,clase,saldo_centimos,caduca_en,numero_socio,negocio:negocios(nombre,tipo,premio,unidad_singular,unidad_plural,visitas_para_premio,color_etiquetas,color_fondo)${filtroBusqueda()}${filtroNegocio()}&baja_en=is.null&order=actualizada_en.desc&limit=50`);
      const ul = $("lista"); ul.textContent = "";
      if (!tarjetas.length) {
        const li = document.createElement("li"); li.className = "vacio";
        li.textContent = $("buscar").value.trim() ? "No hay ningún cliente con ese nombre o código." : "Todavía no hay clientes. Cuando alguien escanee el QR del mostrador, aparecerá aquí.";
        ul.appendChild(li);
      }
      for (const t of tarjetas) {
        const total = t.negocio.visitas_para_premio, completa = t.sellos >= total;
        colores[t.serie] = t.negocio;
        const li = document.createElement("li"); li.className = "cliente" + (t.serie === fichaSerie && !$("ficha").hidden ? " activo" : ""); li.dataset.serie = t.serie;
        const info = document.createElement("div"); info.style.minWidth = "0";
        const nom = document.createElement("div"); nom.className = "nom"; nom.textContent = t.nombre_cliente;
        info.title = "Ver ficha y visitas"; info.tabIndex = 0; info.setAttribute("role", "button"); info.setAttribute("aria-label", `Ver ficha de ${t.nombre_cliente}`);
        info.onclick = () => mostrarFicha(t.serie); info.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); mostrarFicha(t.serie); } };
        const sub = document.createElement("div"); sub.className = "sub";
        sub.textContent = `${t.negocio.nombre} · ${resumen(t)}`;
        info.append(nom, sub);
        if (t.clase === "regalo") {
          // Solo sale al buscar por código: se cobra desde su ficha
          sub.textContent = `Tarjeta regalo · ${regaloCaducado(t) ? "caducada" : `saldo ${euros(t.saldo_centimos)}`}`;
          const acc = document.createElement("div"); acc.className = "acciones";
          const b = document.createElement("button"); b.className = "btn principal"; b.textContent = "Abrir"; b.onclick = () => mostrarFicha(t.serie);
          acc.append(b); li.append(info, acc); ul.appendChild(li); continue;
        }
        if (t.clase === "socio") {
          // Solo sale al buscar por código: se abre su ficha
          sub.textContent = `Socio nº ${numSocio(t.numero_socio)} · ${cuotaVencida(t) ? "cuota vencida" : `al día hasta ${fechaCortaES(t.caduca_en)}`}`;
          const acc = document.createElement("div"); acc.className = "acciones";
          const b = document.createElement("button"); b.className = "btn principal"; b.textContent = "Abrir"; b.onclick = () => mostrarFicha(t.serie);
          acc.append(b); li.append(info, acc); ul.appendChild(li); continue;
        }
        if (t.negocio.tipo === "puntos") {
          // Para sumar hace falta el importe del ticket: se hace desde la ficha
          const acc = document.createElement("div"); acc.className = "acciones";
          const b = document.createElement("button"); b.className = "btn principal"; b.textContent = "Sumar puntos"; b.onclick = () => mostrarFicha(t.serie, { foco: "importe" });
          acc.append(b); li.append(info, acc); ul.appendChild(li); continue;
        }
        const acc = document.createElement("div"); acc.className = "acciones";
        const mk = (txt, accion, principal) => { const b = document.createElement("button"); b.className = principal ? "btn principal" : "btn"; b.textContent = txt; b.onclick = () => accionar(t.serie, accion, b); return b; };
        const bono = t.negocio.tipo === "bono";
        acc.append(completa ? mk(bono ? "Renovar" : "Canjear", "canje", true) : mk(bono ? "Usar" : "Sellar", "sello", true));
        const pts = document.createElement("div"); pts.className = "puntos"; puntos(pts, t.sellos, total, t.negocio.color_etiquetas, t.negocio.tipo === "bono");
        li.append(info, acc, pts); ul.appendChild(li);
      }
    } catch (e) {
      aviso(MENSAJES[e.message] || "No se pudo cargar: " + e.message, "error");
      if (e.message === "sin_sesion") pintar();
    }
  }

  // ── Pestaña «Regalos» de Clientes (solo dueños): tarjetas regalo activas y a nombre de quién están ──
  let modoLista = "clientes";
  function elegirModoLista(m) {
    modoLista = misNegocios.length ? m : "clientes";
    if ($("filtrosSocios") && modoLista !== "socios") { $("filtrosSocios").hidden = true; $("lista").dataset.filtro = "todos"; }
    document.querySelectorAll("#pestanasClientes button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.modo === modoLista)));
    $("tituloClientes").textContent = modoLista === "regalos" ? "Tarjetas regalo" : modoLista === "socios" ? "Socios" : "Clientes";
    $("buscar").placeholder = modoLista === "regalos" ? "Buscar tarjeta regalo por nombre o código"
      : modoLista === "socios" ? "Buscar socio por nombre o número" : "Buscar por nombre o código";
    $("resumenRegalos").hidden = modoLista === "clientes";
  }
  document.querySelectorAll("#pestanasClientes button").forEach((b) => b.addEventListener("click", () => { if (b.dataset.modo !== modoLista) { elegirModoLista(b.dataset.modo); pintar(); } }));
  async function pintarRegalosActivos() {
    const ul = $("lista"), res = $("resumenRegalos"), ids = misNegocios.map((n) => n.id);
    if (!ids.length) { elegirModoLista("clientes"); return pintar(); }
    const v = $("buscar").value.trim();
    const codigo = v.replace(/oncemore/gi, "").replace(/[^0-9a-f]/gi, "").toLowerCase();
    const texto = v.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    const filtro = codigo.length >= 6 && /\d/.test(codigo) && !/[g-z]/i.test(v.replace(/oncemore/gi, "")) ? `&serie=like.${codigo}*`
      : texto ? `&nombre_cliente=ilike.${encodeURIComponent(`*${texto}*`)}` : "";
    // Activas: sin anular, con saldo y sin caducar (vale hasta el final del día de caducidad)
    const tarjetas = await leer(`tarjetas?select=serie,nombre_cliente,saldo_centimos,importe_centimos,caduca_en,negocio:negocios(nombre)&clase=eq.regalo&baja_en=is.null&saldo_centimos=gt.0&or=(caduca_en.is.null,caduca_en.gte.${hoyMadrid()})&negocio_id=in.(${ids.join(",")})${filtro}&order=creado_en.desc&limit=200`);
    if (modoLista !== "regalos") return;
    const total = tarjetas.reduce((a, t) => a + t.saldo_centimos, 0);
    res.textContent = "";
    if (filtro) res.append(`${tarjetas.length} ${tarjetas.length === 1 ? "tarjeta encontrada" : "tarjetas encontradas"}`);
    else if (tarjetas.length) res.append(Object.assign(document.createElement("b"), { textContent: `${tarjetas.length} ${tarjetas.length === 1 ? "tarjeta activa" : "tarjetas activas"}` }), ` · ${euros(total)} por gastar`);
    else res.append("No hay tarjetas regalo activas.");
    ul.textContent = "";
    if (!tarjetas.length) {
      const li = document.createElement("li"); li.className = "vacio";
      li.textContent = filtro ? "No hay ninguna tarjeta regalo activa con ese nombre o código." : "Cuando vendas una tarjeta regalo (sección Tarjeta), aparecerá aquí mientras le quede saldo.";
      ul.appendChild(li); return;
    }
    const varios = misNegocios.length > 1;
    for (const t of tarjetas) {
      const li = document.createElement("li"); li.className = "cliente" + (t.serie === fichaSerie && !$("ficha").hidden ? " activo" : ""); li.dataset.serie = t.serie;
      const sinNombre = t.nombre_cliente === "Tarjeta regalo";
      const info = document.createElement("div"); info.style.minWidth = "0"; info.tabIndex = 0; info.setAttribute("role", "button");
      info.setAttribute("aria-label", `Ver tarjeta regalo ${sinNombre ? "sin nombre" : `de ${t.nombre_cliente}`}`);
      info.onclick = () => mostrarFicha(t.serie); info.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); mostrarFicha(t.serie); } };
      const hasta = t.caduca_en ? new Date(t.caduca_en + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "") : "sin caducidad";
      info.append(Object.assign(document.createElement("div"), { className: "nom", textContent: sinNombre ? `Sin nombre · ${t.serie.slice(0, 8).toUpperCase()}` : t.nombre_cliente }),
        Object.assign(document.createElement("div"), { className: "sub", textContent: `${varios ? `${t.negocio.nombre} · ` : ""}de ${euros(t.importe_centimos)} · ${t.caduca_en ? `hasta ${hasta}` : hasta}` }));
      const acc = document.createElement("div"); acc.className = "acciones";
      const b = document.createElement("button"); b.className = "btn principal"; b.textContent = "Cobrar"; b.setAttribute("aria-label", `Cobrar con la tarjeta regalo ${sinNombre ? "" : `de ${t.nombre_cliente}`}`); b.onclick = () => mostrarFicha(t.serie);
      acc.append(Object.assign(document.createElement("span"), { className: "saldo-lista", textContent: euros(t.saldo_centimos) }), b);
      li.append(info, acc); ul.appendChild(li);
    }
  }

  // ── Pestaña «Socios» de Clientes (solo dueños): carnets sin baja, primero los que tienen la cuota vencida ──
  async function pintarSociosLista() {
    const ul = $("lista"), res = $("resumenRegalos"), ids = misNegocios.map((n) => n.id);
    if (!ids.length) { elegirModoLista("clientes"); return pintar(); }
    const v = $("buscar").value.trim();
    const codigo = v.replace(/oncemore/gi, "").replace(/[^0-9a-f]/gi, "").toLowerCase();
    const texto = v.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    const filtro = /^\d{1,6}$/.test(v) ? `&numero_socio=eq.${Number(v)}`
      : codigo.length >= 6 && /\d/.test(codigo) && !/[g-z]/i.test(v.replace(/oncemore/gi, "")) ? `&serie=like.${codigo}*`
      : texto ? `&nombre_cliente=ilike.${encodeURIComponent(`*${texto}*`)}` : "";
    const socios = await leer(`tarjetas?select=serie,nombre_cliente,numero_socio,modalidad,zona,caduca_en,negocio:negocios(nombre)&clase=eq.socio&baja_en=is.null&negocio_id=in.(${ids.join(",")})${filtro}&order=caduca_en.asc&limit=300`);
    if (modoLista !== "socios") return;
    const vencidos = socios.filter(cuotaVencida).length;
    res.textContent = "";
    if (filtro) res.append(`${socios.length} ${socios.length === 1 ? "socio encontrado" : "socios encontrados"}`);
    else if (socios.length) res.append(Object.assign(document.createElement("b"), { textContent: `${socios.length} ${socios.length === 1 ? "socio" : "socios"}` }), ` · ${socios.length - vencidos} al día${vencidos ? ` · ${vencidos} con la cuota vencida` : ""}`);
    else res.append("Todavía no hay socios.");
    ul.textContent = "";
    if (!socios.length) {
      const li = document.createElement("li"); li.className = "vacio";
      li.textContent = filtro ? "No hay ningún socio con ese nombre, número o código." : "Cuando des de alta a un socio (sección Tarjeta → Carnets de socio), aparecerá aquí.";
      ul.appendChild(li); return;
    }
    const varios = misNegocios.length > 1;
    for (const t of socios) {
      const li = document.createElement("li"); li.className = "cliente" + (t.serie === fichaSerie && !$("ficha").hidden ? " activo" : ""); li.dataset.serie = t.serie;
      const info = document.createElement("div"); info.style.minWidth = "0"; info.tabIndex = 0; info.setAttribute("role", "button");
      info.setAttribute("aria-label", `Ver carnet de ${t.nombre_cliente}`);
      info.onclick = () => mostrarFicha(t.serie); info.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); mostrarFicha(t.serie); } };
      const vencido = cuotaVencida(t);
      const sub = Object.assign(document.createElement("div"), { className: "sub" });
      sub.append(`${varios ? `${t.negocio.nombre} · ` : ""}nº ${numSocio(t.numero_socio)}${t.modalidad ? ` · ${t.modalidad}` : ""}${t.zona ? ` · ${t.zona}` : ""} · `,
        Object.assign(document.createElement("span"), { className: vencido ? "vencido" : "", textContent: vencido ? `venció el ${fechaCortaES(t.caduca_en)}` : `al día hasta ${fechaCortaES(t.caduca_en)}` }));
      info.append(Object.assign(document.createElement("div"), { className: "nom", textContent: t.nombre_cliente }), sub);
      const acc = document.createElement("div"); acc.className = "acciones";
      const b = document.createElement("button"); b.className = "btn principal"; b.textContent = "Abrir"; b.setAttribute("aria-label", `Abrir el carnet de ${t.nombre_cliente}`); b.onclick = () => mostrarFicha(t.serie);
      if (vencido) li.classList.add("con-vencida");
      li.addEventListener("click", (ev) => { if (ev.target === li) mostrarFicha(t.serie); });
      acc.append(b); li.append(info, acc); ul.appendChild(li);
    }
    filtrosSocios(socios.length, vencidos);
  }
  // Filtros rápidos de la lista de socios: Todos · Al día · Cuota vencida (sin volver a pedir nada al servidor)
  let filtroSocios = "todos";
  function filtrosSocios(total, vencidos) {
    let caja = $("filtrosSocios");
    if (!caja) {
      caja = Object.assign(document.createElement("div"), { id: "filtrosSocios", className: "filtros-socios" });
      caja.setAttribute("role", "group"); caja.setAttribute("aria-label", "Qué socios ver");
      $("lista").before(caja);
    }
    caja.textContent = "";
    caja.hidden = modoLista !== "socios" || !vencidos || vencidos === total;
    if (caja.hidden) filtroSocios = "todos";
    for (const [k, txt, n] of [["todos", "Todos", total], ["al-dia", "Al día", total - vencidos], ["vencida", "Vencida", vencidos]]) {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: `${txt} · ${n}` });
      if (k === "vencida") b.setAttribute("aria-label", `Con la cuota vencida: ${n}`);
      b.setAttribute("aria-pressed", String(filtroSocios === k));
      b.onclick = () => { filtroSocios = k; caja.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); $("lista").dataset.filtro = k; };
      caja.append(b);
    }
    $("lista").dataset.filtro = filtroSocios;
  }

  // ── Búsqueda por nombre ──
  function filtroBusqueda() {
    const v = $("buscar").value.trim();
    if (!v) return "&clase=eq.fidelidad";
    const texto = v.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    // El código que sale bajo el QR («OnceMore · ABCD1234»): letras a-f y números, con al menos una cifra
    const codigo = v.replace(/oncemore/gi, "").replace(/[^0-9a-f]/gi, "").toLowerCase();
    // Por código salen también las tarjetas regalo; en la lista normal, solo las de clientes
    if (codigo.length >= 6 && /\d/.test(codigo) && !/[g-z]/i.test(v.replace(/oncemore/gi, ""))) return `&serie=like.${codigo}*`;
    return "&clase=eq.fidelidad" + (texto ? `&nombre_cliente=ilike.${encodeURIComponent(`*${texto}*`)}` : "");
  }
  let busquedaTimer;
  $("buscar").addEventListener("input", () => { clearTimeout(busquedaTimer); busquedaTimer = setTimeout(pintar, 300); });

  // ── Pasar la tarjeta a otro móvil (QR de un solo uso) ──
  function cargarQRLib() {
    if (window.qrcode) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = "vendor/qrcode-generator-1.4.4.js";
      s.onload = ok; s.onerror = () => ko(new Error("no se pudo cargar el generador de QR"));
      document.head.appendChild(s);
    });
  }
  let qrTimer;
  async function pasarAOtroMovil(serie, nombre) {
    if (!(await asegurarSesion())) { pintar(); return; }
    try {
      const [r] = await Promise.all([
        fetch(`${SUPABASE_URL}/functions/v1/recuperar`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ serie }) }),
        cargarQRLib(),
      ]);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { aviso(MENSAJES[d.error] || "No se pudo generar el código: " + (d.error || r.status), "error"); return; }
      const qr = qrcode(0, "M"); qr.addData(d.url); qr.make();
      const caja = $("qrcaja"); caja.innerHTML = qr.createImgTag(6, 0);
      caja.querySelector("img").alt = "Código QR para recuperar la tarjeta";
      $("textoQR").textContent = `Que ${nombre} escanee este código con su móvil nuevo. Recuperará su tarjeta con todos sus sellos.`;
      qrActual = { serie, nombre }; $("msgEnviar").textContent = "";
      $("capaQR").hidden = false;
      const fin = new Date(d.expira_en).getTime();
      clearInterval(qrTimer);
      const tic = () => {
        const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
        $("tiempoQR").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        if (!s) { clearInterval(qrTimer); $("qrcaja").innerHTML = "<p style='color:#333;margin:0;padding:40px 10px'>Código caducado</p>"; }
      };
      tic(); qrTimer = setInterval(tic, 1000);
    } catch (e) { aviso("No se pudo generar el código: " + e.message, "error"); }
  }
  $("cerrarQR").onclick = () => { clearInterval(qrTimer); $("capaQR").hidden = true; };
  // Enviar la tarjeta a quien la haya perdido (WhatsApp, correo…): enlace de 24 horas para un solo móvil.
  // No hace falta pedirle el teléfono al darse de alta: el negocio se lo manda por donde ya hable con él.
  let qrActual = null;
  $("enviarQR").onclick = async () => {
    if (!qrActual) return;
    const m = $("msgEnviar"); m.className = "msg"; m.textContent = "Preparando el enlace…";
    try {
      if (!(await asegurarSesion())) { pintar(); return; }
      const r = await fetch(`${SUPABASE_URL}/functions/v1/recuperar`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ serie: qrActual.serie, envio: true }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(MENSAJES[d.error] || d.error || r.status);
      const texto = `Hola, ${qrActual.nombre.split(" ")[0]}: aquí tienes tu tarjeta de ${nombresNegocio || "nuestro local"} con todos tus sellos. Ábrelo en tu móvil para guardarla (vale 24 horas):`;
      if (navigator.share) {
        try { await navigator.share({ title: "Tu tarjeta", text: texto, url: d.url }); m.textContent = "Enlace enviado. Caduca en 24 horas y sirve para un solo móvil."; return; }
        catch (e) { if (e.name === "AbortError") { m.textContent = ""; return; } }
      }
      try { await navigator.clipboard.writeText(`${texto} ${d.url}`); m.className = "msg ok"; m.textContent = "Enlace copiado: pégalo en WhatsApp o en un correo. Caduca en 24 horas."; }
      catch { m.className = "msg"; m.textContent = d.url; }
    } catch (e) { m.className = "msg error"; m.textContent = "No se pudo preparar el enlace: " + e.message; }
  };

  // ── Secciones del panel: Clientes · Tarjeta · Plan y pagos · Cuenta ──
  let vistaActual = "clientes", vistaPendiente = null, pagoComprobado = false;
  const VISTAS = { inicio: "vistaInicio", clientes: "vistaClientes", tarjeta: "vistaTarjeta", entradas: "vistaEntradas", plan: "vistaPlan", cuenta: "vistaCuenta", taquilla: "vistaTaquilla" };
  function actualizarSelector() { $("filaNegocio").hidden = !(misNegocios.length > 1 && ["tarjeta", "plan", "cuenta"].includes(vistaActual)); }
  function verVista(v) {
    // Una cuenta de taquilla solo tiene su pantalla (la puerta); el resto no existe para ella
    if (esTaquilla()) v = "taquilla"; else if (v === "taquilla") v = "clientes";
    if (["tarjeta", "plan", "inicio", "entradas"].includes(v) && !misNegocios.length) v = "clientes";
    if (v === "inicio" && $("secciones").querySelector('[data-vista="inicio"]').hidden) v = "clientes";
    if (v === "entradas" && $("navEntradas").hidden) v = "tarjeta";
    vistaActual = v;
    for (const [k, id] of Object.entries(VISTAS)) $(id).hidden = k !== v;
    document.querySelectorAll("#secciones button").forEach((b) => { if (b.dataset.vista === v) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    actualizarSelector();
    if (window.colocarAccionesMenu) window.colocarAccionesMenu();
    if (v === "plan") { $("planActual").textContent = "Cargando…"; rellenarAjustes(); }
    if (v === "tarjeta") { $("msgAjustes").textContent = ""; $("msgPromo").textContent = ""; $("msgRegalo").textContent = ""; $("msgSocio").textContent = ""; verApartado(apartadoActual, false); }
    if (v === "cuenta") { if (typeof cuentaApp !== "undefined") cuentaApp.reiniciar(); pintarCuenta(); }
    if (v === "entradas") pintarPartidosEntradas();
    if (v === "inicio") pintarInicio();
    if (v === "taquilla") pintarTaquilla();
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll("#secciones button").forEach((b) => b.addEventListener("click", () => verVista(b.dataset.vista)));
  // Vista «Tarjeta»: un apartado cada vez (Reglas · Promociones · Regalos · Socios); solo se carga el que se ve
  const APARTADOS = { ajustes: () => rellenarAjustes(), promociones: () => pintarPromo(), regalos: () => pintarRegalos(), socios: () => pintarEventos() };
  let apartadoActual = "ajustes";
  let apartadoElegido = false;   // si ya eligió apartado en esta sesión, se respeta; si no, un club empieza por Eventos
  try { const a = sessionStorage.getItem("oncemore-apartado"); if (a && APARTADOS[a]) { apartadoActual = a; apartadoElegido = true; } } catch { /* sin almacenamiento */ }
  const pestanasApartado = () => Array.from(document.querySelectorAll("#subTarjeta [role=tab]"));
  function verApartado(a, foco) {
    const visibles = pestanasApartado().filter((b) => !b.hidden).map((b) => b.dataset.panel);
    if (!APARTADOS[a] || !visibles.includes(a)) a = visibles[0] || "ajustes";
    apartadoActual = a;
    try { sessionStorage.setItem("oncemore-apartado", a); } catch { /* sin almacenamiento */ }
    for (const b of pestanasApartado()) {
      const si = b.dataset.panel === a;
      b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1;
      if (si && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.scrollIntoView({ block: "nearest", inline: "nearest" });   // barra deslizable: que se vea la elegida
      $(b.dataset.panel).hidden = !si;
      if (si && foco) b.focus();
    }
    APARTADOS[a]();
  }
  pestanasApartado().forEach((b) => {
    b.addEventListener("click", () => { apartadoElegido = true; if (b.dataset.panel !== apartadoActual) { verApartado(b.dataset.panel, false); window.scrollTo({ top: 0 }); } });
    b.addEventListener("keydown", (ev) => {
      const todas = pestanasApartado().filter((x) => !x.hidden), i = todas.indexOf(b);
      const paso = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      const destino = paso ? todas[(i + paso + todas.length) % todas.length] : ev.key === "Home" ? todas[0] : ev.key === "End" ? todas[todas.length - 1] : null;
      if (destino) { ev.preventDefault(); verApartado(destino.dataset.panel, true); }
    });
  });
  // «Ver todas»: la lista completa con buscador ya está en Clientes (pestañas Regalos y Socios)
  ["regaloTodas", "socioTodas"].forEach((id) => $(id).addEventListener("click", () => { verVista("clientes"); cerrarGestion(); elegirModoLista($(id).dataset.modo); pintar(); }));
  // Aviso en «Clientes» si el pago bloquea altas o sellos (lo ven dueño y trabajador)
  async function comprobarPago(negocios) {
    const caja = $("avisoPago"); caja.hidden = true; caja.textContent = "";
    for (const n of negocios) {
      const u = await leerUso(n.id); if (!u) continue;
      const esDueno = misNegocios.some((x) => x.id === n.id);
      const t = textoEstado(u, esDueno, esClubSocios(n)); if (!t) continue;
      caja.className = "aviso-pago" + (u.estado_pago === "gracia" || u.estado_pago === "pausada" ? " suave" : "");
      caja.append(Object.assign(document.createElement("b"), { textContent: negocios.length > 1 ? `${n.nombre}: ` : "" }), t);
      if (esDueno) { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = "Ver plan y pagos"; b.onclick = () => { $("aNegocio").value = n.id; verVista("plan"); }; caja.append(document.createElement("br"), b); }
      caja.hidden = false; break;
    }
  }
  // Condiciones del servicio: el dueño que aún no ha aceptado la versión vigente ve el aviso (no bloquea nada)
  var VERSION_CONDICIONES = "2026-12-25"; // (var: se puede usar antes de esta línea) = public.version_condiciones() y la fecha de condiciones.html
  var condicionesNegocio = null;
  async function comprobarCondiciones(n) {
    const caja = $("avisoCondiciones");
    if (!n || !misNegocios.some((x) => x.id === n.id)) { caja.hidden = true; condicionesNegocio = null; return; }
    if (condicionesNegocio === n.id) return;
    condicionesNegocio = n.id;
    let pendiente = false;
    try { pendiente = (await rpc("condiciones_pendientes", { p_negocio: n.id })) === true; } catch { pendiente = false; }
    if (condicionesNegocio !== n.id) return;
    $("condNegocio").textContent = n.nombre; $("condAcepto").checked = false; $("condAceptar").disabled = true; $("condMsg").textContent = "";
    caja.hidden = !pendiente;
  }
  $("condAcepto").addEventListener("change", () => { $("condAceptar").disabled = !$("condAcepto").checked; });
  $("condAceptar").addEventListener("click", async () => {
    const b = $("condAceptar"), m = $("condMsg"), id = condicionesNegocio; if (!id) return;
    b.disabled = true; m.className = "msg"; m.textContent = "Guardando…";
    try {
      await rpc("aceptar_condiciones", { p_negocio: id, p_version: VERSION_CONDICIONES });
      m.className = "msg ok"; m.textContent = "Gracias. Condiciones aceptadas.";
      setTimeout(() => location.reload(), 1200);
    } catch {
      m.className = "msg error"; m.textContent = "No se pudo guardar. Vuelve a cargar el panel e inténtalo de nuevo."; b.disabled = false;
    }
  });
  // Cuenta: correo y a qué negocios tiene acceso
  async function pintarCuenta() {
    $("msgSeguridad").textContent = "";
    // Funciones del panel: solo el dueño del negocio con el que trabaja
    $("funciones").hidden = !misNegocios.length && !configurando;
    if (!$("funciones").hidden) pintarFunciones();
    try { const datos = JSON.parse(atob(sesion.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); $("cuentaEmail").textContent = datos.email || "—"; } catch { $("cuentaEmail").textContent = "—"; }
    try {
      const filas = await leer("miembros?select=rol,negocio:negocios(nombre,linea)");
      const nombres = filas.filter((f) => f.negocio).map((f) => `${nombreRol(f.rol, f.negocio)} de ${f.negocio.nombre}`)
        .concat(todosNegocios.filter((n) => esPersonal(n.rol)).map((n) => `${n.rol === "camarero" ? "Camarero" : "Taquilla"} de ${n.nombre}`));
      $("cuentaRol").textContent = nombres.join(" · ") || "Sin negocio asignado";
    } catch { $("cuentaRol").textContent = "—"; }
    pintarEquipoTaquilla();
  }

  // ── Taquilla: quien solo lleva la puerta (lo invita el dueño de un club, hasta 10 personas) ──
  const ERRORES_TAQUILLA = {
    email_no_valido: "Escribe un correo válido.",
    ya_en_equipo: "Esa persona ya está en el equipo del club.",
    limite_taquilla: "Ya tienes 10 personas en la taquilla. Quita a alguien o anula una invitación para invitar a otra.",
    plan_sin_puerta: "La taquilla viene con el modo puerta de los planes de OnceMore Socios.",
    solo_clubes: "Los partidos y las entradas de partido son de los clubes (y la taquilla, de clubes y de eventos y ocio).",
    tipo_no_encontrado: "Ese tipo de pase ya no existe. Recarga la página.",
    demasiados_tipos: "Ya tienes 100 tipos de pase. Quita alguno que ya no vendas.",
    sin_copas: "No le quedan copas suficientes.",
    limite_correo: "Se han enviado demasiados correos seguidos. Prueba dentro de unos minutos.",
  };
  async function pintarEquipoTaquilla() {
    const caja = $("equipoTaquilla"), n = misNegocios[0];
    caja.hidden = !n || !planConPuerta(n);
    if (caja.hidden) return;
    const ul = $("taqLista");
    let d;
    try { d = await rpcDatos("equipo_taquilla", { p_negocio: n.id }); }
    catch { ul.textContent = ""; ul.append(Object.assign(document.createElement("li"), { className: "vacio", textContent: "No se pudo cargar la taquilla. Revisa la conexión." })); return; }
    if ((misNegocios[0] || {}).id !== n.id) return;
    ul.textContent = "";
    const fila = (titulo, detalle, textoBoton, accion) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.className = "btn"; b.textContent = textoBoton;
      b.setAttribute("aria-label", `${textoBoton}: ${titulo}`);
      b.onclick = async () => {
        b.disabled = true; $("msgTaquilla").className = "msg"; $("msgTaquilla").textContent = "";
        try { await accion(); await pintarEquipoTaquilla(); }
        catch (e) { b.disabled = false; $("msgTaquilla").className = "msg error"; $("msgTaquilla").textContent = ERRORES_TAQUILLA[e.message] || "No se pudo hacer. Inténtalo de nuevo."; }
      };
      li.append(Object.assign(document.createElement("b"), { textContent: titulo }), Object.assign(document.createElement("span"), { textContent: detalle }), b);
      ul.appendChild(li);
    };
    const ocio = esOcio(n), rolTxt = (r) => (ocio ? (r === "camarero" ? "Camarero · " : "Taquilla · ") : "");
    $("tituloEquipoTaquilla").textContent = ocio ? "Personal" : "Taquilla";
    for (const m of d.miembros) {
      fila(m.email, rolTxt(m.rol) + (m.ultimo_acceso ? `Último acceso el ${diaCorto(m.ultimo_acceso)}` : "Todavía no ha entrado"), "Quitar", async () => {
        if (!confirm(`¿Quitar a ${m.email} ${ocio ? "del personal" : "de la taquilla"}? Dejará de poder ${m.rol === "camarero" ? "usar la barra" : "abrir la puerta"} al momento.`)) throw new Error("cancelado");
        await rpcDatos("quitar_taquilla", { p_negocio: n.id, p_user: m.user_id });
      });
    }
    for (const i of d.invitaciones) {
      fila(i.email, `${rolTxt(i.rol)}Invitación enviada · caduca el ${diaCorto(i.expira_en)}`, "Anular", () => rpcDatos("anular_invitacion_taquilla", { p_negocio: n.id, p_id: i.id }));
    }
    if (!ul.children.length) ul.append(Object.assign(document.createElement("li"), { className: "vacio", textContent: ocio ? "Todavía no has invitado a nadie." : "Todavía no hay nadie en la taquilla." }));
    const usados = d.miembros.length + d.invitaciones.length;
    $("taqCuenta").textContent = `${usados} de ${d.limite}`;
    $("taqInvitar").disabled = usados >= d.limite;
  }
  $("formTaquilla").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = misNegocios[0]; if (!n) return;
    const m = $("msgTaquilla"), email = $("taqEmail").value.trim();
    m.className = "msg"; m.textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { m.className = "msg error"; m.textContent = ERRORES_TAQUILLA.email_no_valido; $("taqEmail").focus(); return; }
    $("taqInvitar").disabled = true; m.textContent = "Enviando la invitación…";
    try {
      const [inv] = await rpcDatos("invitar_taquilla", { p_negocio: n.id, p_email: email, p_rol: esOcio(n) ? $("taqRol").value : "taquilla" });
      const r = await fetch(`${SUPABASE_URL}/functions/v1/invitar`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ token: inv.token }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        m.className = "msg error";
        m.textContent = d.error === "limite_correo" ? ERRORES_TAQUILLA.limite_correo : "La invitación está creada, pero no se pudo enviar el correo. Vuelve a invitar al mismo correo en unos minutos.";
      } else {
        m.className = "msg ok"; m.textContent = `Invitación enviada a ${d.email || email}. Le llegará un correo para crear su contraseña.`;
        $("taqEmail").value = "";
      }
    } catch (e) { m.className = "msg error"; m.textContent = ERRORES_TAQUILLA[e.message] || "No se pudo invitar. Inténtalo de nuevo."; }
    await pintarEquipoTaquilla();
  });

  // Pantalla de la taquilla: el evento de hoy (o el próximo), las entradas de hoy y el botón de la puerta
  async function pintarTaquilla() {
    const n = todosNegocios.find((x) => x.id === negocioActivoId); if (!n) return;
    const ev = $("taqEvento"), cifra = $("taqEntradas");
    $("taqDia").textContent = masUno(diaMadridLargo(new Date().toISOString()));
    if (!planConPuerta(n)) { ev.textContent = ""; cifra.textContent = MSG_PLAN_PUERTA; $("taqAbrir").disabled = true; return; }
    $("taqAbrir").disabled = false;
    const camarero = n.rol === "camarero", ocio = esOcio(n);
    $("tituloTaquillaHoy").textContent = camarero ? "Hoy en la barra" : "Hoy en la puerta";
    $("taqAbrir").lastChild.textContent = camarero ? " Abrir la barra" : " Abrir la puerta";
    $("taqAyudaPuerta").textContent = camarero ? "Escanea el pase de cada cliente: verás cuántas copas le quedan y las descuentas al servir. La barra necesita conexión."
      : ocio ? "Escanea el pase de cada cliente al entrar. Si se va la cobertura, la puerta sigue funcionando con la lista guardada y sube las entradas sola cuando vuelve."
      : "Escanea el carnet de cada socio. Si se va la cobertura, la puerta sigue funcionando con la lista guardada y sube las entradas sola cuando vuelve.";
    $("taqAyudaCuenta").textContent = camarero ? "Tu cuenta es de camarero: solo sirve copas en la barra. Para recargar copas o cualquier otra cosa, habla con el encargado."
      : ocio ? "Tu cuenta es de taquilla: solo valida los pases en la puerta. Para cualquier otra cosa, habla con el encargado."
      : "Tu cuenta es de taquilla: da acceso a la puerta y, si el club tiene entradas, a vender en la taquilla. Para cualquier otra cosa, habla con el club.";
    if (camarero) { $("taqEvento").textContent = ""; cifra.textContent = ""; return; }
    cargarTaquilla(n, "taquilla");
    try {
      const [eventos, res] = await Promise.all([rpcDatos("eventos_negocio", { p_negocio: n.id }), rpcDatos("resumen_puerta", { p_negocio: n.id })]);
      if (negocioActivoId !== n.id) return;
      const hoy = diaMadrid(new Date());
      const e = eventos.find((x) => x.en_curso) || eventos.find((x) => diaMadrid(new Date(x.empieza_en)) === hoy) || eventos.find((x) => Date.parse(x.empieza_en) > Date.now());
      ev.textContent = "";
      if (e) {
        const esHoy = diaMadrid(new Date(e.empieza_en)) === hoy;
        ev.append(Object.assign(document.createElement("b"), { textContent: e.nombre }),
          Object.assign(document.createElement("span"), { textContent: `${e.en_curso ? "En curso" : esHoy ? "Hoy" : masUno(diaMadridLargo(e.empieza_en))} · ${horaMadrid(e.empieza_en)}${e.lugar ? ` · ${e.lugar}` : ""}` }));
      } else ev.append(Object.assign(document.createElement("span"), { textContent: ocio ? "La puerta registra las entradas de cada día." : "No hay ningún partido programado. La puerta registra las entradas del día." }));
      cifra.textContent = "";
      const conEnt = Number(res.con_entrada) || 0;
      cifra.append(Object.assign(document.createElement("b"), { textContent: fmtNum(res.entradas) }), `${Number(res.entradas) === 1 ? "socio ha entrado" : "socios han entrado"} hoy${conEnt ? ` y ${fmtNum(conEnt)} con entrada del partido` : ""}`);
    } catch (e) {
      cifra.textContent = e.message === "pago_pendiente" ? "El club tiene un pago de OnceMore pendiente: la puerta no puede registrar entradas. Avisa al club." : "Sin conexión: puedes abrir la puerta igualmente con la lista guardada.";
    }
  }
  $("taqAbrir").addEventListener("click", () => abrirPuerta());

  // ── Ajustes del programa (solo dueños) ──
  let misNegocios = [], misNegociosTodos = [], tipoElegido = "premio";
  const programa = (n) => n.tipo === "puntos"
    ? `Puntos: ${n.puntos_por_euro || 1} por cada euro, ${(n.premios_puntos || []).length} ${(n.premios_puntos || []).length === 1 ? "premio" : "premios"} en el catálogo.`
    : n.tipo === "bono"
    ? `Bono de ${n.visitas_para_premio} ${n.unidad_plural}: cada visita descuenta una.`
    : `Tarjeta de premio: ${n.premio} al llegar a ${n.visitas_para_premio} ${n.unidad_plural}.`;
  async function cargarAjustes() {
    try {
      const filas = await leer("miembros?select=rol,negocio:negocios(id,nombre,tipo,premio,visitas_para_premio,unidad_singular,unidad_plural,programa,funciones,tipo_negocio,plan,linea,puntos_por_euro,premios_puntos,puerta_varias_entradas)&rol=eq.dueno");
      misNegociosTodos = filas.map((f) => f.negocio).filter(Boolean);
    } catch { misNegociosTodos = []; }
    aplicarAjustes();
  }
  // Lo que puede tocar como dueño: solo el negocio con el que está trabajando
  function aplicarAjustes() {
    misNegocios = misNegociosTodos.filter((n) => n.id === negocioActivoId);
    comprobarCondiciones(misNegocios[0] || null);
    document.querySelectorAll("#secciones [data-dueno]").forEach((b) => { b.hidden = !misNegocios.length; });
    $("pestanasClientes").hidden = !misNegocios.length;
    if (!misNegocios.length && modoLista !== "clientes") { elegirModoLista("clientes"); pintar(); }
    $("rolBarra").textContent = misNegocios.length ? "Tu negocio" : "Sellando en";
    if (!misNegocios.length) { if (["tarjeta", "plan"].includes(vistaActual)) verVista("clientes"); return; }
    const sel = $("aNegocio"), previo = sel.value; sel.textContent = "";
    for (const n of misNegocios) { const o = document.createElement("option"); o.value = n.id; o.textContent = n.nombre; sel.appendChild(o); }
    if (previo && misNegocios.some((n) => n.id === previo)) sel.value = previo;
    actualizarSelector();
    $("resumenPrograma").textContent = misNegocios.length === 1 ? programa(misNegocios[0]) : misNegocios.map((n) => `${n.nombre}: ${programa(n)}`).join(" · ");
    rellenarAjustes();
    aplicarFuncionesClientes(); aplicarFuncionesTarjeta();
    // Negocio sin configurar: lo primero es elegir qué tipo de negocio es y qué funciones quiere ver
    const sinConfigurar = misNegocios.find((n) => !Array.isArray(n.funciones) || !n.funciones.length);
    if (sinConfigurar) { empezarConfiguracion(sinConfigurar); return; }
    const vuelta = pagoVuelta; atenderVueltaPago();
    if (vistaPendiente) { const v = vistaPendiente; vistaPendiente = null; verVista(v); if (vuelta === "ok") $("planActual").textContent = "Cargando…"; }
  }
  // Dos líneas de producto: OnceMore Fidelización (negocios) y OnceMore Socios (gimnasios, clubes, asociaciones)
  const NOMBRE_PLAN = { gratis: "Gratis", semilla: "Semilla", tallo: "Tallo", brote: "Brote", raiz: "Raíz",
    socios_base: "Socios Base", socios_medio: "Socios", socios_plus: "Socios Plus", socios_pro: "Socios Pro" };
  const PLANES_LINEA = { fidelizacion: ["semilla", "tallo", "brote", "raiz"], socios: ["socios_base", "socios_medio", "socios_plus", "socios_pro"] };
  const NOMBRE_LINEA = { fidelizacion: "OnceMore Fidelización", socios: "OnceMore Socios" };
  const lineaDe = (n) => (n && n.linea) || (PLANES_LINEA.socios.includes(n && n.plan) ? "socios" : "fidelizacion");
  // Entradas de partido: desde el plan Socios (55 €) y en la prueba gratis
  const PLANES_ENTRADAS = ["gratis", "socios_medio", "socios_plus", "socios_pro"];
  const planConEntradas = (n) => !!n && lineaDe(n) === "socios" && PLANES_ENTRADAS.includes(n.plan);
  // El modo puerta (y su resumen) es de OnceMore Socios, también en su prueba gratis; la base de datos lo exige también
  // (un negocio guardado sin la línea, de antes del cambio, lo decide el servidor)
  const planConPuerta = (n) => !n || n.linea === undefined || lineaDe(n) === "socios";
  const LIMITE_PLAN = { gratis: 20, semilla: 300, tallo: 600, brote: 1500, raiz: 5000, socios_base: 300, socios_medio: 750, socios_plus: 2000, socios_pro: 5000 };
  const ESTADO_PAGO = { gratis: ["Plan gratis", ""], activa: ["Al día", ""], gracia: ["Pago vencido", "ojo"], impagada: ["Pendiente de pago", "mal"], bloqueada: ["Bloqueada por impago", "mal"], pausada: ["En pausa", "ojo"] };
  const fmtFecha = (d) => new Date(d + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  const fmtNum = (x) => String(Math.round(Number(x))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // Pantallas grandes: iconos del menú que se dibujan y cifras que cuentan (solo aspecto; si se pidió menos movimiento, nada se mueve)
  const conMovimiento = () => matchMedia("(min-width:1200px) and (prefers-reduced-motion:no-preference)").matches;
  function iconosTrazables() {
    document.querySelectorAll("#secciones svg").forEach((svg) => {
      for (const f of svg.querySelectorAll("path,circle,rect,line,polyline")) f.setAttribute("pathLength", "1");
      svg.classList.add("trazable");
    });
  }
  function contarCifras(caja) {
    if (!conMovimiento()) return;
    caja.querySelectorAll(".cifra b").forEach((b) => {
      const final = b.textContent, n = Number(final.replace(/\./g, ""));
      if (!Number.isFinite(n) || n < 2) return;
      const t0 = performance.now(), dura = 900;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dura);
        b.textContent = k < 1 ? fmtNum(n * (1 - Math.pow(1 - k, 3))) : final;
        if (k < 1) requestAnimationFrame(paso);
      };
      b.textContent = "0"; requestAnimationFrame(paso);
    });
  }
  iconosTrazables();
  // Texto del aviso según el estado del pago (lo usan «Plan y pagos» y el aviso de la vista Clientes)
  function textoEstado(u, dueno = true, club = false) {
    const contacto = dueno ? " Escríbenos a caserojavier3@gmail.com." : club ? " Avisa al administrador del club." : " Avisa al dueño del negocio.";
    if (u.estado_pago === "gracia") return `Tu suscripción venció el ${fmtFecha(u.pagado_hasta)}. Tienes unos días para renovarla antes de que tus clientes no puedan crear tarjetas nuevas.` + contacto;
    if (u.estado_pago === "pausada") return "La suscripción está en pausa: tus clientes no pueden crear tarjetas nuevas. Las que ya tienen siguen funcionando." + contacto;
    if (u.estado_pago === "bloqueada") return "Suscripción sin pagar desde hace más de 15 días: no se puede sellar ni dar de alta tarjetas. Tus clientes conservan sus tarjetas y sus sellos." + contacto;
    if (u.estado_pago === "impagada") return `Suscripción pendiente de pago: tus clientes no pueden crear tarjetas nuevas. Las que ya tienen siguen funcionando.${u.pagado_hasta ? ` Si no se renueva antes del ${new Date(new Date(u.pagado_hasta + "T12:00:00").getTime() + 16 * 864e5).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}, no se podrá sellar.` : ""}` + contacto;
    return "";
  }
  async function leerUso(id) { try { const [u] = await leer(`rpc/uso_plan?p_negocio=${encodeURIComponent(id)}`); return u || null; } catch { return null; } }
  async function pintarUso(id) {
    const c = $("planActual"), est = $("planEstado");
    const u = await leerUso(id);
    if (!u) { c.textContent = ""; c.append(Object.assign(document.createElement("p"), { className: "resumen", textContent: "No se pudo cargar tu plan. Inténtalo de nuevo en un momento." })); est.textContent = ""; return; }
    const pct = u.tarjetas / u.limite_tarjetas;
    const [txtEstado, claseEstado] = ESTADO_PAGO[u.estado_pago] || [u.estado_pago, ""];
    est.textContent = txtEstado; est.className = "etiqueta " + claseEstado;
    c.textContent = "";
    // Cifras principales
    const cifras = document.createElement("div"); cifras.className = "cifras";
    const cifra = (k, v, nota) => { const d = document.createElement("div"); d.className = "cifra"; d.append(Object.assign(document.createElement("span"), { textContent: k }), Object.assign(document.createElement("b"), { textContent: v })); if (nota) d.append(Object.assign(document.createElement("small"), { textContent: nota })); cifras.appendChild(d); };
    const fechaCorta = (d) => new Date(d + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
    const socios = lineaDe(u) === "socios";
    cifra(NOMBRE_LINEA[lineaDe(u)], NOMBRE_PLAN[u.plan] || u.plan, PRECIO_PLAN[u.plan] ? `${PRECIO_PLAN[u.plan]} € al mes + IVA` : socios ? "prueba sin coste, con puerta" : "sin coste");
    cifra(socios ? "Carnets y tarjetas activos" : "Tarjetas activas", `${fmtNum(u.tarjetas)} de ${fmtNum(u.limite_tarjetas)}`, socios ? "socios dados de alta y clientes de los últimos 6 meses" : "clientes de los últimos 6 meses");
    if (u.plan !== "gratis") cifra(u.metodo_pago === "stripe" ? "Próximo cobro" : "Pagado hasta", u.pagado_hasta ? fechaCorta(u.pagado_hasta) : "—");
    if (u.plan !== "gratis") cifra("Forma de pago", u.metodo_pago === "stripe" ? "Tarjeta" : "Transferencia");
    c.appendChild(cifras);
    // Barra de uso
    const uso = document.createElement("div"); uso.className = "uso" + (pct >= 1 ? " lleno" : pct >= 0.85 ? " casi" : "");
    const l = document.createElement("div"); l.className = "linea-uso";
    l.append(Object.assign(document.createElement("span"), { textContent: "Uso de tu plan" }), Object.assign(document.createElement("b"), { textContent: `${Math.round(pct * 100)} %` }));
    const barra = document.createElement("span"); barra.className = "barra-uso"; barra.setAttribute("role", "img"); barra.setAttribute("aria-label", `${fmtNum(u.tarjetas)} de ${fmtNum(u.limite_tarjetas)} tarjetas usadas`);
    const i = document.createElement("i"); i.style.width = `${Math.min(100, Math.max(3, pct * 100))}%`; barra.appendChild(i);
    uso.append(l, barra);
    const nota = (txt, color) => { const n = document.createElement("span"); n.className = "nota"; if (color) n.style.color = color; n.textContent = txt; uso.appendChild(n); };
    const aviso = textoEstado(u);
    if (aviso) { uso.classList.add("lleno"); nota(aviso); }
    else if (u.pagado_hasta && u.estado_pago === "activa" && u.metodo_pago !== "stripe") {
      const dias = Math.round((new Date(u.pagado_hasta + "T12:00:00") - Date.now()) / 864e5);
      if (dias <= 10) nota(`Tu suscripción vence en ${dias} ${dias === 1 ? "día" : "días"}. Renuévala para no perder las altas.`, "var(--aviso)");
    }
    if (pct >= 0.85) nota(pct >= 1 ? "Has llegado al máximo: tus clientes no pueden crear tarjetas nuevas. Pasa a un plan mayor." : "Te quedan pocas tarjetas en tu plan. Si sigues creciendo, pasa a un plan mayor.");
    c.appendChild(uso);
    await pintarPlanes(u, id);
  }
  // ── Pago con tarjeta (Stripe). Solo aparece cuando Stripe está activo en el servidor ──
  const PRECIO_PLAN = { semilla: 20, tallo: 49, brote: 70, raiz: 99, socios_base: 32, socios_medio: 55, socios_plus: 75, socios_pro: 120 };
  // Pago anual: 12 meses por el precio de 10
  const PRECIO_ANUAL = (k) => PRECIO_PLAN[k] * 10;
  const EXTRA_PLAN = { semilla: "Sellos, bonos, puntos, regalos y promociones", tallo: "Más clientes, lo mismo incluido", brote: "Con un cambio de diseño al año", raiz: "Lo mismo, para muchos más clientes",
    socios_base: "Carnets, cuotas, puerta, eventos y promociones", socios_medio: "Para más socios, con taquilla y entradas", socios_plus: "Lo mismo que Socios, con un cambio de diseño al año", socios_pro: "Lo mismo que Plus, para más socios" };
  const EXTRA_GRATIS = { fidelizacion: "Para probar, sin modo puerta", socios: "Para probar, con modo puerta" };
  const stripeActivo = {}, stripePlanes = {};
  let periodoPago = "mensual";
  const precioTexto = (k, periodo) => !PRECIO_PLAN[k] ? "0 €" : periodo === "anual" ? `${fmtNum(PRECIO_ANUAL(k))} € al año + IVA` : `${PRECIO_PLAN[k]} € al mes + IVA`;
  async function llamarFuncion(nombre, cuerpo) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    const r = await fetch(`${SUPABASE_URL}/functions/v1/${nombre}`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); return d;
  }
  const TEXTO_PAGO = { pagos_no_activos: "El pago con tarjeta todavía no está disponible.", plan_no_disponible: "Ese plan todavía no se puede pagar con tarjeta. Escríbenos y te lo activamos.", plan_de_otra_linea: "Ese plan es de otra línea de OnceMore. Escríbenos y te cambiamos.", ya_suscrito: "Ya tienes una suscripción con tarjeta: gestiónala desde «Gestionar mi suscripción».", stripe_no_disponible: "No se pudo conectar con el sistema de pago. Inténtalo en un momento.", no_autorizado: "Solo el dueño del negocio puede gestionar el pago." };
  async function pintarPlanes(u, id) {
    if (!(id in stripeActivo)) {
      try { const d = await llamarFuncion("stripe-checkout", { accion: "estado", negocio_id: id }); stripeActivo[id] = !!d.activo; stripePlanes[id] = Array.isArray(d.planes) ? d.planes : []; }
      catch { stripeActivo[id] = false; stripePlanes[id] = []; }
    }
    const linea = lineaDe(u), planesLinea = PLANES_LINEA[linea];
    const sePaga = (k, periodo) => stripeActivo[id] && (stripePlanes[id] || []).includes(periodo === "anual" ? k + "_anual" : k);
    const hayAnual = planesLinea.some((k) => sePaga(k, "anual"));
    if (!hayAnual) periodoPago = "mensual";
    const conTarjeta = stripeActivo[id], suscrito = u.con_stripe && u.metodo_pago === "stripe";
    const msg = $("msgPago"); msg.className = "msg"; msg.textContent = "";
    const ir = async (boton, nombre, cuerpo) => {
      document.querySelectorAll("#vistaPlan .btn").forEach((b) => { b.disabled = true; });
      msg.className = "msg"; msg.textContent = "";
      const portal = nombre === "stripe-portal";
      dialogoPago("ir", portal ? "Abriendo tu suscripción" : "Preparando tu pago seguro",
        portal ? "Te llevamos a Stripe para cambiar de plan o de tarjeta, o ver tus facturas." : `Plan ${NOMBRE_PLAN[cuerpo.plan]} · ${precioTexto(cuerpo.plan, cuerpo.periodo)}. Te llevamos a Stripe, la plataforma de pago.`);
      try { try { sessionStorage.setItem("oncemore-pago-negocio", id); } catch {} const d = await llamarFuncion(nombre, cuerpo); setTimeout(() => { location.href = d.url; }, 900); }
      catch (e) { cerrarDialogoPago(); msg.className = "msg error"; msg.textContent = TEXTO_PAGO[e.message] || "No se pudo abrir el pago: " + e.message; document.querySelectorAll("#vistaPlan .btn").forEach((b) => { b.disabled = false; }); }
    };
    // Gestionar la suscripción con tarjeta (cambiar tarjeta, facturas, baja)
    if (suscrito && conTarjeta) {
      const fila = document.createElement("div"); fila.className = "acciones-plan";
      const b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = "Gestionar mi suscripción";
      b.onclick = () => ir(b, "stripe-portal", { negocio_id: id });
      fila.append(b);
      $("planActual").append(Object.assign(document.createElement("p"), { className: "ayuda", textContent: "Pagas con tarjeta: desde aquí puedes cambiar de plan o de tarjeta, descargar tus facturas o darte de baja." }), fila);
    }
    $("tituloPlanes").textContent = `Planes de ${NOMBRE_LINEA[linea]}`;
    $("ayudaPlanes").textContent = linea === "socios"
      ? "Pagas según los socios que tienes dados de alta: cuentan todos hasta que los des de baja, vengan o no (y las tarjetas de fidelidad de los últimos 6 meses, si las usas). Todos los planes incluyen carnets con cuota, importar tu lista, modo puerta (también sin conexión), eventos con su resumen y tarjetas de sellos, bonos o puntos. Sin permanencia. Precios sin IVA (21 %). Diseño a medida, un dueño y un trabajador."
      : "Pagas según las tarjetas activas: las de los clientes que han venido en los últimos 6 meses (o se han dado de alta en ese tiempo). Los que no vuelven dejan de contar, y si vuelven, cuentan otra vez. Sin permanencia. Precios sin IVA (21 %). Todos los planes incluyen tu diseño a medida, un dueño y un trabajador. El modo puerta para controlar la entrada viene en OnceMore Socios.";
    // Mensual o anual (12 meses por el precio de 10): solo si hay precio anual en Stripe
    const sel = $("periodoPlanes"); sel.hidden = !hayAnual || suscrito;
    sel.querySelectorAll("button").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.periodo === periodoPago)); b.onclick = () => { periodoPago = b.dataset.periodo; pintarPlanes(u, id); }; });
    const ul = $("listaPlanes"); ul.textContent = "";
    // El plan Gratis es interno: solo se muestra si el negocio está en él
    for (const k of [...(u.plan === "gratis" ? ["gratis"] : []), ...planesLinea]) {
      const li = document.createElement("li"); if (k === u.plan) li.className = "actual";
      const periodo = k !== u.plan && sePaga(k, periodoPago) ? periodoPago : "mensual";
      li.append(Object.assign(document.createElement("span"), { className: "nombre", textContent: NOMBRE_PLAN[k] }),
        Object.assign(document.createElement("span"), { className: "precio", textContent: precioTexto(k, periodo) }),
        Object.assign(document.createElement("span"), { className: "limite", textContent: `Hasta ${fmtNum(LIMITE_PLAN[k])} ${linea === "socios" ? "socios" : "tarjetas"}` }),
        Object.assign(document.createElement("span"), { className: "extra-plan", textContent: k === "gratis" ? EXTRA_GRATIS[linea] : EXTRA_PLAN[k] }));
      if (periodo === "anual") li.append(Object.assign(document.createElement("span"), { className: "limite", textContent: `Sale a ${(PRECIO_ANUAL(k) / 12).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € al mes` }));
      if (k === u.plan) li.append(Object.assign(document.createElement("span"), { className: "tuyo", textContent: "✓ Tu plan" }));
      else if (k !== "gratis" && sePaga(k, periodo) && !suscrito) {
        const b = document.createElement("button"); b.className = "btn principal"; b.type = "button"; b.textContent = "Pagar";
        b.setAttribute("aria-label", `Pagar el plan ${NOMBRE_PLAN[k]} con tarjeta, ${periodo === "anual" ? "un año" : "cada mes"}`);
        b.onclick = () => ir(b, "stripe-checkout", { negocio_id: id, plan: k, periodo });
        li.append(b);
      }
      ul.appendChild(li);
    }
    if (!conTarjeta || !planesLinea.some((k) => sePaga(k, "mensual"))) {
      const p = document.createElement("p"); p.className = "ayuda"; p.style.margin = "0";
      const a = document.createElement("a"); a.href = "mailto:caserojavier3@gmail.com?subject=Cambiar%20de%20plan%20en%20OnceMore"; a.textContent = "caserojavier3@gmail.com";
      p.append("¿Quieres cambiar de plan? Escríbenos a ", a, " y lo cambiamos al momento.");
      ul.after(p); p.id = "notaPlanes"; document.querySelectorAll("#notaPlanes").forEach((x) => { if (x !== p) x.remove(); });
    } else document.querySelectorAll("#notaPlanes").forEach((x) => x.remove());
  }
  // Vuelta desde la página de pago de Stripe
  let pagoVuelta = new URLSearchParams(location.search).get("pago");
  if (pagoVuelta) { history.replaceState(null, "", location.pathname); vistaPendiente = "plan"; }
  // Se llama cuando ya se conocen los negocios del dueño
  function atenderVueltaPago() {
    if (!pagoVuelta) return;
    const pago = pagoVuelta; pagoVuelta = null;
    let id = null; try { id = sessionStorage.getItem("oncemore-pago-negocio"); sessionStorage.removeItem("oncemore-pago-negocio"); } catch {}
    if (id && id !== negocioActivoId && misNegociosTodos.some((n) => n.id === id)) { fijarActivo(id); aplicarAjustes(); }
    if (id && misNegocios.some((n) => n.id === id)) $("aNegocio").value = id;
    if (pago !== "ok") { aviso("Has cancelado el pago. No se ha cobrado nada."); return; }
    confirmarPago($("aNegocio").value || misNegocios[0].id);
  }
  // ── Diálogo del pago: ir a Stripe · esperando la confirmación · pagado ──
  let focoAntesPago = null;
  function dialogoPago(estado, titulo, texto, boton) {
    const c = $("capaPago");
    if (c.hidden) focoAntesPago = document.activeElement;
    c.dataset.estado = estado; $("pagoTitulo").textContent = titulo; $("pagoTexto").textContent = texto;
    const b = $("pagoCerrar"); b.hidden = !boton; if (boton) b.textContent = boton;
    if (c.hidden) { c.hidden = false; } else { const t = c.querySelector(".tarjeta-pago"); t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; }
    (boton ? b : c.querySelector(".caja-pago")).focus();
  }
  function cerrarDialogoPago() { $("capaPago").hidden = true; if (focoAntesPago && focoAntesPago.focus) focoAntesPago.focus(); }
  $("pagoCerrar").onclick = () => { cerrarDialogoPago(); if (vistaActual === "plan") rellenarAjustes(); };
  $("capaPago").addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("pagoCerrar").hidden) cerrarDialogoPago(); if (ev.key === "Tab") { ev.preventDefault(); if (!$("pagoCerrar").hidden) $("pagoCerrar").focus(); } });
  async function confirmarPago(id) {
    dialogoPago("esperar", "Confirmando tu pago…", "Stripe nos está avisando de tu pago. Solo tarda unos segundos.");
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      const u = await leerUso(id);
      if (u && u.metodo_pago === "stripe" && u.plan !== "gratis" && u.estado_pago === "activa") {
        dialogoPago("ok", "¡Pago completado!", `Ya tienes el plan ${NOMBRE_PLAN[u.plan]}.${u.pagado_hasta ? ` El próximo cobro será el ${fmtFecha(u.pagado_hasta)}.` : ""} Tus facturas están en «Gestionar mi suscripción».`, "Ver mi plan");
        return;
      }
    }
    dialogoPago("tarde", "Tu pago se está procesando", "Stripe ya tiene tu pago, pero la confirmación está tardando. En unos minutos verás tu plan actualizado aquí. Si no, escríbenos a caserojavier3@gmail.com.", "Entendido");
  }
  function elegirTipo(t) {
    tipoElegido = t;
    document.querySelectorAll("#formAjustes .tipos button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tipo === t)));
    const pts = t === "puntos";
    $("filaPremio").hidden = t !== "premio";
    ["filaPasos", "filaSingular", "filaPlural"].forEach((id) => { $(id).hidden = pts; });
    ["filaPPE", "ayudaPPE", "filaCatalogo"].forEach((id) => { $(id).hidden = !pts; });
    $("aPasosTexto").textContent = t === "bono" ? "Sesiones del bono" : "Visitas para el premio";
  }
  function rellenarAjustes() {
    const n = misNegocios.find((x) => x.id === $("aNegocio").value) || misNegocios[0];
    if (!n) return;
    elegirTipo(n.tipo || "premio");
    if (vistaActual === "plan") pintarUso(n.id);
    $("aPasos").value = n.visitas_para_premio; $("aPremio").value = n.premio || "";
    $("aSingular").value = n.unidad_singular; $("aPlural").value = n.unidad_plural; $("aPrograma").value = n.programa || "";
    $("aPPE").value = n.puntos_por_euro || 1;
    pintarCatalogoForm(catalogo(n));
  }
  // Editor del catálogo de premios (programa de puntos)
  function filaPremioForm(p = {}) {
    const li = document.createElement("li"); if (p.id) li.dataset.id = p.id;
    const k = $("aCatalogo").children.length + 1;
    const nomI = Object.assign(document.createElement("input"), { maxLength: 40, placeholder: "Corte gratis", value: p.nombre || "", className: "premio-nombre" });
    nomI.setAttribute("aria-label", `Premio ${k}: nombre`);
    const ptsI = Object.assign(document.createElement("input"), { type: "number", min: 1, max: 1000000, inputMode: "numeric", placeholder: "Puntos", value: p.puntos || "", className: "premio-puntos" });
    ptsI.setAttribute("aria-label", `Premio ${k}: puntos necesarios`);
    const q = Object.assign(document.createElement("button"), { type: "button", className: "btn quitar", textContent: "Quitar" });
    q.setAttribute("aria-label", `Quitar el premio ${k}`);
    q.onclick = () => { li.remove(); comprobarCatalogoForm(); $("aAnadirPremio").focus(); };
    li.append(nomI, ptsI, q);
    return li;
  }
  function pintarCatalogoForm(lista) {
    const ul = $("aCatalogo"); ul.textContent = "";
    for (const p of lista) ul.appendChild(filaPremioForm(p));
    comprobarCatalogoForm();
  }
  function comprobarCatalogoForm() { $("aAnadirPremio").hidden = $("aCatalogo").children.length >= 8; }
  $("aAnadirPremio").addEventListener("click", () => {
    if ($("aCatalogo").children.length >= 8) return;
    const li = filaPremioForm(); $("aCatalogo").appendChild(li); comprobarCatalogoForm(); li.querySelector("input").focus();
  });
  function leerCatalogoForm() {
    const lista = [];
    for (const li of $("aCatalogo").children) {
      const nombre = li.querySelector(".premio-nombre").value.trim(), pts = li.querySelector(".premio-puntos").value.trim();
      if (!nombre && !pts) continue;
      if (!nombre) return { error: "Escribe el nombre de cada premio." };
      const n = Number(pts);
      if (!Number.isInteger(n) || n < 1 || n > 1000000) return { error: `Escribe cuántos puntos cuesta «${nombre}» (un número entero, de 1 a 1.000.000).` };
      lista.push({ ...(li.dataset.id ? { id: li.dataset.id } : {}), nombre, puntos: n });
    }
    return { lista };
  }
  document.querySelectorAll("#formAjustes .tipos button").forEach((b) => b.addEventListener("click", () => {
    const antes = tipoElegido; elegirTipo(b.dataset.tipo);
    // Sugerir nombres de paso al cambiar de tipo, si no se habían personalizado
    if (antes !== tipoElegido) {
      const s = $("aSingular"), p = $("aPlural");
      if (tipoElegido === "bono" && (s.value === "visita" || !s.value)) { s.value = "sesión"; p.value = "sesiones"; }
      if (tipoElegido === "premio" && (s.value === "sesión" || !s.value)) { s.value = "visita"; p.value = "visitas"; }
    }
  }));
  $("aNegocio").addEventListener("change", () => { rellenarAjustes(); aplicarFuncionesTarjeta(); if (vistaActual === "tarjeta") verApartado(apartadoActual, false); if (vistaActual === "cuenta") pintarFunciones(); });
  $("formAjustes").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgAjustes"); m.className = "msg ancho";
    const pasos = tipoElegido === "puntos" ? (Number($("aPasos").value) || 10) : Number($("aPasos").value);
    let extra = {};
    if (tipoElegido === "puntos") {
      const ppe = Number($("aPPE").value);
      if (!Number.isInteger(ppe) || ppe < 1 || ppe > 100) { m.className = "msg ancho error"; m.textContent = MENSAJES.puntos_por_euro_no_validos; $("aPPE").focus(); return; }
      const cat = leerCatalogoForm();
      if (cat.error) { m.className = "msg ancho error"; m.textContent = cat.error; return; }
      if (!cat.lista.length) { m.className = "msg ancho error"; m.textContent = "Añade al menos un premio al catálogo."; $("aAnadirPremio").focus(); return; }
      extra = { puntos_por_euro: ppe, premios: cat.lista };
    }
    if (!Number.isInteger(pasos) || pasos < 1 || pasos > 50) { m.className = "msg ancho error"; m.textContent = MENSAJES.visitas_no_validas; return; }
    if (tipoElegido === "premio" && !$("aPremio").value.trim()) { m.className = "msg ancho error"; m.textContent = MENSAJES.falta_premio; return; }
    const actual = misNegocios.find((x) => x.id === $("aNegocio").value);
    if (actual && (actual.tipo || "premio") !== tipoElegido && (actual.tipo === "puntos" || tipoElegido === "puntos")) {
      const aviso = tipoElegido === "puntos"
        ? "Las tarjetas de todos tus clientes pasarán a mostrar puntos y empezarán en 0. Los sellos que tenían se guardan por si vuelves a la tarjeta de sellos.\n\n¿Cambiar a puntos?"
        : "Las tarjetas de tus clientes volverán a mostrar sellos. Los puntos que tienen se guardan por si vuelves a usar puntos.\n\n¿Cambiar el tipo de tarjeta?";
      if (!confirm(aviso)) return;
    }
    if (!(await asegurarSesion())) { pintar(); return; }
    $("guardarAjustes").disabled = true; m.textContent = "Guardando y actualizando las tarjetas…";
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/ajustes`, {
        method: "POST", headers: { ...cabeceras(), "content-type": "application/json" },
        body: JSON.stringify({ negocio_id: $("aNegocio").value, tipo: tipoElegido, visitas: pasos, premio: $("aPremio").value,
          unidad_singular: $("aSingular").value, unidad_plural: $("aPlural").value, programa: $("aPrograma").value, ...extra }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { m.className = "msg ancho error"; m.textContent = MENSAJES[d.error] || "No se pudo guardar: " + (d.error || r.status); return; }
      m.textContent = "";
      aviso(`Guardado. ${d.tarjetas} ${d.tarjetas === 1 ? "tarjeta actualizada" : "tarjetas actualizadas"} en los móviles de tus clientes.`, "ok");
      await cargarAjustes(); pintar();
    } catch (e) { m.className = "msg ancho error"; m.textContent = "Sin conexión: " + e.message; }
    finally { $("guardarAjustes").disabled = false; }
  });

  // ── Negocio con el que se trabaja (cuentas con varios negocios) ──
  // Se elige al entrar y todo el panel enseña solo ese: clientes, regalos, socios, puerta, Tarjeta y Plan.
  const CLAVE_NEGOCIO_ACTIVO = "oncemore-negocio-activo";
  let negocioActivoId = null;
  const filtroNegocio = () => (negocioActivoId ? `&negocio_id=eq.${negocioActivoId}` : "");
  async function cargarNegocios() {
    const filas = await leer("miembros?select=rol,negocio:negocios(id,nombre,funciones,plan,linea,tipo_negocio)");
    const porId = new Map();
    for (const f of filas) {
      if (!f.negocio) continue;
      const previo = porId.get(f.negocio.id);
      porId.set(f.negocio.id, Object.assign({}, f.negocio, { rol: previo && previo.rol === "dueno" ? "dueno" : f.rol }));
    }
    if (filas.some((f) => esPersonal(f.rol) && !f.negocio)) {
      for (const n of await rpc("mis_puertas")) if (!porId.has(n.id)) porId.set(n.id, Object.assign({}, n, { rol: n.rol || "taquilla" }));
    }
    todosNegocios = Array.from(porId.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    $("cambiarNegocio").hidden = todosNegocios.length < 2;
    document.body.classList.toggle("varios-negocios", todosNegocios.length > 1);
    return todosNegocios;
  }
  // En un club de OnceMore Socios quien lo lleva es «Administrador» (suele ser un directivo); en fidelización, «Dueño»
  const nombreRol = (r, n) => (r === "dueno" ? (n && lineaDe(n) === "socios" ? "Administrador" : "Dueño") : r === "taquilla" ? "Taquilla" : r === "camarero" ? "Camarero" : "Trabajador");
  // Personal sin acceso a los datos: taquilla (puerta) y, en eventos y ocio, camarero (barra)
  function esPersonal(r) { return r === "taquilla" || r === "camarero"; }
  const rolEn = (id) => (todosNegocios.find((x) => x.id === id) || {}).rol || null;
  // ¿El negocio con el que trabaja es uno en el que solo lleva la taquilla?
  const esTaquilla = () => { const n = todosNegocios.find((x) => x.id === negocioActivoId); return !!(n && esPersonal(n.rol)); };
  function fijarActivo(id) {
    if (id !== negocioActivoId) haySocios = false;   // el botón de la puerta se vuelve a comprobar para este negocio
    negocioActivoId = id;
    guardarLocal(CLAVE_NEGOCIO_ACTIVO, id ? { usuario: usuarioActual(), id } : null);
    misNegocios = misNegociosTodos.filter((n) => n.id === id);
    comprobarCondiciones(misNegocios[0] || null);
  }
  // ¿Ya se sabe con qué negocio trabaja? Si no, se le pregunta (y no se carga nada hasta que elija)
  function negocioListo(negocios) {
    if (!negocios.length) { negocioActivoId = null; return true; }
    if (negocios.length === 1) { if (negocioActivoId !== negocios[0].id) fijarActivo(negocios[0].id); return true; }
    if (!negocioActivoId) {
      const g = leerLocal(CLAVE_NEGOCIO_ACTIVO, null);
      if (g && g.usuario === usuarioActual() && negocios.some((n) => n.id === g.id)) fijarActivo(g.id);
    }
    if (negocioActivoId && negocios.some((n) => n.id === negocioActivoId)) return true;
    negocioActivoId = null; mostrarElegirNegocio(); return false;
  }
  function mostrarElegirNegocio() {
    if (configurando) return;
    cerrarPuerta();
    const caja = $("listaElegirNegocio"); caja.textContent = "";
    for (const n of todosNegocios) {
      const b = document.createElement("button"); b.type = "button";
      if (n.id === negocioActivoId) b.setAttribute("aria-current", "true");
      b.append(Object.assign(document.createElement("b"), { textContent: n.nombre }),
        Object.assign(document.createElement("span"), { textContent: nombreRol(n.rol, n) + (n.id === negocioActivoId ? " · estás aquí" : "") }));
      b.addEventListener("click", () => cambiarNegocio(n.id));
      caja.appendChild(b);
    }
    document.body.classList.add("eligiendo"); $("elegirNegocio").hidden = false;
    $("negocio").textContent = negocioActivoId ? nombresNegocio : "Elige un negocio";
    $("cambiarNegocioNombre").textContent = negocioActivoId ? nombresNegocio : "Elige un negocio";
    window.scrollTo({ top: 0 });
    const primero = caja.querySelector("[aria-current]") || caja.firstChild; if (primero) primero.focus();
  }
  function cambiarNegocio(id) {
    const cambia = id !== negocioActivoId;
    fijarActivo(id);
    document.body.classList.remove("eligiendo"); $("elegirNegocio").hidden = true;
    if (cambia) {
      cerrarPuerta(); haySocios = false; pagoComprobado = false; $("avisoPago").hidden = true;
      $("ficha").hidden = true; $("buscar").value = ""; elegirModoLista("clientes");
    }
    aplicarAjustes(); aplicarFuncionesClientes();
    if (!configurando) verVista("clientes");
    pintar(); abrirPendiente();
  }
  $("cambiarNegocio").addEventListener("click", mostrarElegirNegocio);

  // ── Funciones del panel: cada negocio ve solo lo que usa ──
  // Es orden, no permisos: lo que se oculta no se borra y lo que ya existe se sigue escaneando.
  const FUNCIONES = [
    ["fidelidad", "Tarjeta de fidelidad", "Sellos por cada visita con un premio al completarla, bonos de sesiones o puntos por lo que gastan."],
    ["promociones", "Promociones", "Avisos al móvil de tus clientes y socios que tienen la tarjeta o el carnet guardado (2 al mes)."],
    ["regalos", "Tarjetas regalo", "Tarjetas con saldo que vendes en tu caja y descuentas cuando las usan."],
    ["socios", "Carnets de socio", "Carnet con número y cuota, modo puerta para controlar la entrada y partidos o eventos."],
  ];
  const FUNCIONES_TODAS = FUNCIONES.map((f) => f[0]);
  const DE_SIEMPRE = ["fidelidad", "promociones", "regalos"];
  // Lo que se propone la primera vez, según la línea del negocio
  const PROPUESTA_LINEA = { fidelizacion: DE_SIEMPRE, socios: ["promociones", "socios"] };
  // La línea (la elige OnceMore al dar de alta el negocio, también en la prueba gratis) manda:
  // OnceMore Socios lleva siempre los carnets y OnceMore Fidelización no los tiene (ni el modo puerta)
  const lineaFija = (n) => (n ? lineaDe(n) : null);
  function segunLinea(n, lista) {
    const fija = lineaFija(n);
    if (fija === "fidelizacion") {
      const f = lista.filter((x) => x !== "socios");
      return f.some((x) => x === "fidelidad" || x === "regalos") ? f : ["fidelidad", ...f.filter((x) => x !== "fidelidad")];
    }
    // OnceMore Socios: carnets y avisos. Los sellos, puntos y tarjetas regalo son de OnceMore Fidelización
    if (fija === "socios") return ["socios", ...lista.filter((x) => x === "promociones")];
    return lista;
  }
  const funcionesDe = (n) => segunLinea(n, n && Array.isArray(n.funciones) && n.funciones.length ? n.funciones : FUNCIONES_TODAS);
  let todosNegocios = [], funcionesTodas = FUNCIONES_TODAS.slice(), configurando = false;
  const negocioElegido = () => misNegocios.find((x) => x.id === $("aNegocio").value) || misNegocios[0];

  // Clientes: pestañas, texto del escáner y modo puerta según las funciones de sus negocios
  function aplicarFuncionesClientes() {
    const activo = todosNegocios.find((n) => n.id === negocioActivoId) || misNegocios[0];
    funcionesTodas = activo ? funcionesDe(activo).slice() : FUNCIONES_TODAS.slice();
    const usa = (f) => funcionesTodas.includes(f);
    const modos = { clientes: usa("fidelidad"), regalos: usa("regalos"), socios: usa("socios") };
    const visibles = Object.keys(modos).filter((m) => modos[m]);
    document.querySelectorAll("#pestanasClientes button").forEach((b) => { b.hidden = !modos[b.dataset.modo]; });
    $("pestanasClientes").hidden = !misNegocios.length || visibles.length < 2;
    if (misNegocios.length && !modos[modoLista] && visibles.length) { elegirModoLista(visibles[0]); pintar(); }
    const p = document.querySelector(".escanear p");
    p.textContent = !usa("fidelidad") && usa("socios") ? "Escanea el carnet del socio para ver si está al día y registrar su entrada."
      : !usa("fidelidad") && usa("regalos") ? "Escanea la tarjeta regalo para ver su saldo y descontar lo que gasten."
      : "Escanea el QR de la tarjeta del cliente para sellar su visita.";
    if (!usa("socios")) { $("btnPuerta").hidden = true; unBotonSocios(); } else comprobarBotonPuerta();
    aplicarLinea();
  }
  // OnceMore Socios: Inicio (dueños) · Socios · Eventos. Fidelización: Clientes · Tarjeta, como siempre
  const ICONO_TARJETA = $("navTarjetaIcono").innerHTML;
  const ICONO_PUERTA = '<path d="M6 20.5V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16M3.5 20.5h17"/><circle cx="14.5" cy="12" r="1"/>';
  const ICONO_EVENTOS = '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>';
  let inicioVisto = false;
  const esClubSocios = (n) => !!n && lineaDe(n) === "socios";
  // OnceMore Socios para gimnasios: cuotas y puerta, sin partidos, taquilla ni entradas (lo que es solo de club lleva .solo-club)
  const esGimnasio = (n) => esClubSocios(n) && n.tipo_negocio === "gimnasio";
  const entraVariasVeces = (n) => !!n && (!!n.puerta_varias_entradas || esGimnasio(n));
  // Eventos y ocio (discotecas, ferias): pases con días y copas que se descuentan en la barra
  const esOcio = (n) => esClubSocios(n) && n.tipo_negocio === "ocio";
  const esPase = (t) => !!t && t.clase === "socio" && t.copas != null;
  // Con saldo negativo, el pase «debe» copas (servidas sin conexión en dos barras a la vez)
  const textoCopas = (c) => Number(c) < 0 ? `debe ${fmtNum(-c)} ${Number(c) === -1 ? "copa" : "copas"}` : `${fmtNum(c)} ${Number(c) === 1 ? "copa" : "copas"}`;
  const diaMesES = (d, año) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", ...(año ? { year: "numeric" } : {}), timeZone: "UTC" }).replace(".", "");
  function diasPaseES(desde, hasta) {
    const a = desde || hasta || "", b = hasta || a;
    if (!a) return "";
    if (a === b) return diaMesES(a, true);
    if (a.slice(0, 7) === b.slice(0, 7)) return `del ${Number(a.slice(8))} al ${diaMesES(b, true)}`;
    return `del ${diaMesES(a)} al ${diaMesES(b, true)}`;
  }
  function aplicarLinea() {
    const activo = todosNegocios.find((n) => n.id === negocioActivoId) || misNegocios[0];
    const club = esClubSocios(activo), f = funcionesDe(activo), dueno = misNegocios.length > 0;
    const ocio = esOcio(activo), gym = esGimnasio(activo) || ocio;
    document.body.classList.toggle("es-gimnasio", esGimnasio(activo));
    document.body.classList.toggle("es-ocio", ocio);
    $("tabSociosTexto").textContent = gym ? "Entradas" : "Eventos";
    $("tituloSocios").textContent = ocio ? "Entradas y copas" : gym ? "Entradas en la puerta" : "Partidos y eventos";
    $("tituloGestion").textContent = ocio ? "Dar pases" : "Dar de alta socios";
    $("tabSocioAlta").textContent = ocio ? "Un pase" : "Un socio";
    $("crearSocio").textContent = ocio ? "Dar el pase" : "Dar de alta al socio";
    $("sNombre").placeholder = ocio ? "Nombre del cliente" : "Nombre del socio";
    $("btnAltaSocioTexto").textContent = ocio ? "Dar pases" : "Dar de alta socios";
    $("sCorreo").placeholder = ocio ? "Le enviamos el pase aquí" : "Le enviamos el carnet aquí";
    $("socioListaTitulo").textContent = ocio ? "Últimos pases" : "Últimas altas";
    $("resCerrar").textContent = gym ? "← Volver" : "← Volver a los eventos";
    $("lModalidad").placeholder = gym ? "Cuota mensual" : "Abono temporada";
    const soloSocios = club && !f.includes("fidelidad") && !f.includes("regalos");
    $("navClientes").textContent = ocio ? "Pases" : club && !f.includes("fidelidad") ? "Socios" : "Clientes";
    $("navTarjeta").textContent = !club ? "Tarjeta" : gym ? (soloSocios ? "Entradas" : "Gimnasio") : soloSocios ? "Eventos" : "Club";
    $("navTarjetaIcono").innerHTML = !club ? ICONO_TARJETA : gym ? ICONO_PUERTA : ICONO_EVENTOS;
    iconosTrazables();
    $("tabPromoTexto").textContent = club ? "Avisos" : "Promociones";
    $("enlaceGuia").href = club ? "guia.html#socios" : "guia.html#fidelizacion";
    $("secciones").querySelector('[data-vista="inicio"]').hidden = !(club && dueno);
    // «Entradas»: solo el administrador de un club con un plan que las incluye (Socios, Plus, Pro o la prueba)
    $("navEntradas").hidden = !(club && !gym && dueno && planConEntradas(activo));
    if (ocio && subSocioActual === "lista") subSocioActual = "alta";
    if (vistaActual === "entradas" && $("navEntradas").hidden) verVista("tarjeta");
    $("btnAltaSocio").hidden = !(dueno && f.includes("socios"));
    if (!dueno || !f.includes("socios")) { cerrarGestion(); $("avisoEnvio").hidden = true; }
    else if (negocioAvisado !== (negocioPromo() || {}).id) { negocioAvisado = (negocioPromo() || {}).id; comprobarEnvios(); }
    // En un club, Eventos va primero en su vista
    const tab = $("tabSocios"), barra = tab.parentElement;
    if (club && barra.firstElementChild !== tab) barra.insertBefore(tab, barra.firstElementChild);
    if (club && !apartadoElegido) apartadoActual = "socios";
    if (!club && barra.lastElementChild !== tab) barra.appendChild(tab);
    if (club && dueno && !inicioVisto && vistaActual === "clientes" && !vistaPendiente && !configurando) { inicioVisto = true; verVista("inicio"); }
  }
  const gestionAbierta = () => !$("gestionSocios").hidden;
  var negocioAvisado = null; // negocio cuyo envío pendiente ya se ha comprobado al entrar
  function abrirGestion() {
    $("gestionSocios").hidden = false; $("vistaClientes").classList.add("gestionando"); $("ficha").hidden = true;
    fichaSerie = null; document.querySelectorAll("li.cliente.activo").forEach((li) => li.classList.remove("activo"));
    $("msgSocio").textContent = "";
    $("avisoEnvio").hidden = true;
    verSubSocio(subSocioActual); comprobarEnvios();
    if (!pantallaGrande()) $("gestionSocios").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function cerrarGestion() { $("gestionSocios").hidden = true; $("vistaClientes").classList.remove("gestionando"); $("avisoEnvio").hidden = $("envioCorreos").hidden; }
  $("avisoEnvioVer").addEventListener("click", () => abrirGestion());
  $("btnAltaSocio").addEventListener("click", abrirGestion);
  $("cerrarGestion").addEventListener("click", () => { cerrarGestion(); $("btnAltaSocio").focus(); });

  // ── Inicio del club: socios y cuotas, próximo evento y asistencia ──
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  async function pintarInicio() {
    const n = negocioPromo(); if (!n) return;
    const m = $("msgInicio"); m.className = "msg"; m.textContent = "Cargando…";
    let d;
    try { d = await rpcDatos("resumen_socios", { p_negocio: n.id }); }
    catch (e) { m.className = "msg error"; m.textContent = MENSAJES[e.message] || "No se pudo cargar el resumen. Revisa la conexión."; return; }
    if ((negocioPromo() || {}).id !== n.id || vistaActual !== "inicio") return;
    m.textContent = "";
    $("tituloInicio").textContent = n.nombre;
    $("inicioHoy").textContent = masUno(diaMadridLargo(d.hoy + "T12:00:00Z"));
    // Socios y cuotas
    const cif = $("inicioCifras"); cif.textContent = "";
    const fin = new Date(d.hoy + "T12:00:00Z"); fin.setUTCMonth(fin.getUTCMonth() + 1, 0);
    const cifra = (k, v, nota, clase) => {
      const c = document.createElement("div"); c.className = "cifra" + (clase ? " " + clase : "");
      c.append(Object.assign(document.createElement("span"), { textContent: k }), Object.assign(document.createElement("b"), { textContent: fmtNum(v) }));
      if (nota) c.append(Object.assign(document.createElement("small"), { textContent: nota }));
      cif.appendChild(c);
    };
    const ocio = esOcio(n);
    cifra(ocio ? "Pases" : "Socios", d.socios, ocio ? "dados" : "con carnet");
    cifra(ocio ? "En vigor" : "Al día", d.al_dia, d.socios ? `${pct(d.al_dia, d.socios)} % de ${ocio ? "los pases" : "tus socios"}` : "");
    cifra(ocio ? "Terminados" : "Cuota vencida", d.vencidos, ocio ? "ya pasaron sus días" : d.vencidos ? "sin renovar" : "ninguno", d.vencidos && !ocio ? "ojo" : "");
    cifra(ocio ? "Terminan este mes" : "Vencen este mes", d.vencen_mes, `hasta el ${fin.getUTCDate()} de ${new Intl.DateTimeFormat("es-ES", { month: "long", timeZone: "UTC" }).format(fin)}`);
    cifra(ocio ? "Pases este mes" : "Altas este mes", d.altas_mes, ocio ? "dados este mes" : "socios nuevos");
    if (ocio) {
      // Hoy en la puerta y en las barras
      try {
        const o = await rpcDatos("resumen_ocio", { p_negocio: n.id });
        if ((negocioPromo() || {}).id !== n.id || vistaActual !== "inicio") return;
        const porBarra = (k) => (o.barras || []).filter((b) => b[k] > 0).map((b) => `${b.barra}: ${fmtNum(b[k])}`).join(" · ");
        cifra("Pueden entrar hoy", o.pases_validos, "pases válidos hoy");
        cifra("Entradas hoy", o.entradas, "escaneadas en la puerta");
        cifra("Copas servidas hoy", o.servidas, porBarra("servidas") || "ninguna todavía");
        cifra("Copas recargadas hoy", o.recargadas, porBarra("recargadas") || "ninguna todavía");
        if (o.deben > 0) cifra("Pases que deben copas", o.deben, "se sirvieron sin conexión en dos barras: que recarguen antes de pedir más");
      } catch { /* el resumen de hoy es un extra: si falla, se ve el resto */ }
    }
    const alDia = cif.children[1]; if (alDia && d.socios) { alDia.classList.add("anillo"); alDia.style.setProperty("--p", pct(d.al_dia, d.socios)); }
    contarCifras(cif);
    // Próximo evento
    const pr = $("inicioProximo"); pr.textContent = "";
    if (d.proximo) {
      const dias = Math.round((Date.parse(diaMadrid(new Date(d.proximo.empieza_en)) + "T12:00:00Z") - Date.parse(d.hoy + "T12:00:00Z")) / 864e5);
      const cuando = dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : `En ${dias} días`;
      pr.append(Object.assign(document.createElement("b"), { textContent: d.proximo.nombre }),
        Object.assign(document.createElement("span"), { textContent: `${cuando} · ${masUno(diaMadridLargo(d.proximo.empieza_en))} · ${horaMadrid(d.proximo.empieza_en)}${d.proximo.lugar ? ` · ${d.proximo.lugar}` : ""}` }));
      $("inicioVerEventos").textContent = "Ver los eventos";
    } else {
      pr.append(Object.assign(document.createElement("span"), { textContent: "No hay ningún evento programado. Crea el próximo partido y aparecerá solo en el carnet de tus socios." }));
      $("inicioVerEventos").textContent = "Crear un evento";
    }
    // Asistencia: los últimos eventos (o, sin eventos, los últimos 14 días)
    const g = $("inicioGrafica"), tb = $("inicioTabla").tBodies[0], txt = $("inicioAsisTexto"), btn = $("inicioVerResumen");
    g.textContent = ""; tb.textContent = ""; btn.hidden = true;
    const evs = d.eventos || [], dias = d.dias || [], totalDias = dias.reduce((a, x) => a + Number(x.entradas), 0);
    if (evs.length) {
      const ult = evs[evs.length - 1];
      txt.textContent = `${ult.en_curso ? "Ahora, en" : "En"} ${ult.nombre}: ${ult.en_curso ? "han entrado" : "entraron"} ${fmtNum(ult.entradas)} de ${fmtNum(ult.socios)} socios al día (${pct(ult.entradas, ult.socios)} %).${evs.length > 1 ? " Cada barra es el porcentaje de socios que entró en cada evento." : ""}`;
      $("inicioTablaTitulo").textContent = "Socios que entraron en los últimos eventos";
      evs.forEach((e, i) => {
        const p = pct(e.entradas, e.socios), texto = `${e.nombre}, ${diaCorto(e.empieza_en)}: ${fmtNum(e.entradas)} de ${fmtNum(e.socios)} socios (${p} %)`;
        const col = barra(g, p, 100, texto); col.title = texto;
        if (i === evs.length - 1) col.classList.add("ultimo");
        if (!e.entradas) col.classList.add("cero");
        const b = Object.assign(document.createElement("b"), { textContent: `${p} %` }); b.setAttribute("aria-hidden", "true"); b.style.bottom = `calc(${p}% + 3px)`; col.appendChild(b);
        col.appendChild(Object.assign(document.createElement("small"), { textContent: diaCorto(e.empieza_en) }));
        tb.appendChild(filaTabla(`${e.nombre} (${diaCorto(e.empieza_en)})`, e.entradas));
      });
      g.hidden = false;
      btn.hidden = false; btn.textContent = ult.en_curso ? "Ver cómo va la entrada" : "Ver el resumen del último";
      btn.onclick = () => { verVista("tarjeta"); verApartado("socios", false); abrirResumen({ evento: ult.id }); };
    } else if (totalDias) {
      txt.textContent = `Entradas de los últimos 14 días: ${fmtNum(totalDias)}.${esGimnasio(n) ? "" : " Si creas eventos (partidos, clases), aquí verás la asistencia de cada uno."}`;
      $("inicioTablaTitulo").textContent = "Entradas de los últimos 14 días";
      const max = Math.max(1, ...dias.map((x) => Number(x.entradas)));
      dias.forEach((x, i) => {
        const nE = Number(x.entradas), texto = `${diaCorto(x.dia + "T12:00:00Z")}: ${fmtNum(nE)} ${nE === 1 ? "entrada" : "entradas"}`;
        const col = barra(g, nE, max, texto); col.title = texto;
        if (!nE) col.classList.add("cero");
        if (i === dias.length - 1) col.classList.add("ultimo");
        if (nE === max) etiquetaValor(col, nE, max);
        if (i % 7 === 0 || i === dias.length - 1) col.appendChild(Object.assign(document.createElement("small"), { textContent: diaCorto(x.dia + "T12:00:00Z") }));
        tb.appendChild(filaTabla(diaCorto(x.dia + "T12:00:00Z"), nE));
      });
      g.hidden = false;
      btn.hidden = false; btn.textContent = "Ver el resumen de hoy";
      btn.onclick = () => { verVista("tarjeta"); verApartado("socios", false); abrirResumen({ dia: d.hoy }); };
    } else {
      g.hidden = true;
      txt.textContent = `Aún no hay entradas. Cuando abras el modo puerta y escanees los carnets, aquí verás cuántos socios vienen ${esGimnasio(n) ? "cada día" : "a cada evento"}.`;
    }
  }
  $("inicioVerSocios").addEventListener("click", () => { verVista("clientes"); elegirModoLista("socios"); pintar(); });
  $("inicioVerEventos").addEventListener("click", () => { verVista("tarjeta"); verApartado("socios", false); });

  // Tarjeta: pestañas del negocio elegido; con una sola, sin barra de pestañas
  const PESTANA_FUNCION = { ajustes: "fidelidad", promociones: "promociones", regalos: "regalos", socios: "socios" };
  function aplicarFuncionesTarjeta() {
    const f = funcionesDe(negocioElegido());
    for (const b of pestanasApartado()) { const req = PESTANA_FUNCION[b.dataset.panel]; b.hidden = !!req && !f.includes(req); }
    $("subTarjeta").hidden = pestanasApartado().filter((b) => !b.hidden).length < 2;
  }

  // Formulario de Funciones (también es la primera pantalla de un negocio nuevo)
  // Las promociones llegan a las tarjetas de fidelidad y a los carnets de socio: sin ninguno, no hay a quién
  function ajustarPromociones() {
    const promo = $("fn-promociones"), hay = $("fn-fidelidad").checked || $("fn-socios").checked;
    promo.disabled = !hay; if (!hay) promo.checked = false;
  }
  // Carnets de socio según el plan: fijos en OnceMore Socios, fuera en OnceMore Fidelización
  function ajustarLinea() {
    const fija = lineaFija(negocioElegido()), soc = $("fn-socios"), nota = $("notaLinea");
    soc.closest("label").hidden = fija === "fidelizacion";
    for (const id of ["fidelidad", "regalos"]) { const c = $("fn-" + id); c.closest("label").hidden = fija === "socios"; if (fija === "socios") c.checked = false; }
    const lp = $("fn-promociones").closest("label");
    lp.querySelector("b").textContent = fija === "socios" ? "Avisos a los socios" : "Promociones";
    lp.querySelector("span").textContent = fija === "socios" ? "Mensajes al móvil de todos los socios que tienen el carnet guardado (2 al mes)." : FUNCIONES[1][2];
    soc.disabled = fija === "socios";
    if (fija) soc.checked = fija === "socios";
    nota.hidden = !fija;
    nota.textContent = fija === "socios"
      ? "Tienes OnceMore Socios: los carnets de socio y el modo puerta van siempre incluidos. Elige si quieres enviar avisos a tus socios."
      : fija === "fidelizacion" ? "Los carnets de socio y el modo puerta vienen en OnceMore Socios. Si los necesitas, escríbenos y te cambiamos." : "";
  }
  function marcarFunciones(lista) {
    for (const [id] of FUNCIONES) $("fn-" + id).checked = lista.includes(id);
    ajustarLinea();
    ajustarPromociones();
  }
  (function montarFunciones() {
    const campo = $("listaFunciones");
    for (const [id, nombre, texto] of FUNCIONES) {
      const l = document.createElement("label"); l.className = "funcion"; l.htmlFor = "fn-" + id;
      const c = document.createElement("input"); c.type = "checkbox"; c.id = "fn-" + id; c.value = id;
      c.addEventListener("change", () => { ajustarPromociones(); $("msgFunciones").textContent = ""; });
      l.append(c, Object.assign(document.createElement("b"), { textContent: nombre }), Object.assign(document.createElement("span"), { textContent: texto }));
      campo.appendChild(l);
    }
  })();
  function pintarFunciones() {
    const n = negocioElegido(); if (!n) return;
    $("msgFunciones").textContent = ""; $("msgFunciones").className = "msg ancho";
    marcarFunciones(segunLinea(n, Array.isArray(n.funciones) && n.funciones.length ? n.funciones : PROPUESTA_LINEA[lineaDe(n)]));
  }
  function empezarConfiguracion(n) {
    configurando = true; document.body.classList.add("configurando");
    $("aNegocio").value = n.id;
    $("tituloFunciones").textContent = todosNegocios.length > 1 ? `Prepara el panel de ${n.nombre}` : "Prepara tu panel";
    $("ayudaFunciones").textContent = "Marca lo que vas a usar y te dejamos a mano solo eso. Podrás cambiarlo cuando quieras en Cuenta › Funciones de tu panel.";
    $("guardarFunciones").textContent = "Guardar y empezar";
    verVista("cuenta");
  }
  function terminarConfiguracion() {
    configurando = false; document.body.classList.remove("configurando");
    $("tituloFunciones").textContent = "Funciones de tu panel";
    $("ayudaFunciones").textContent = "Elige qué usa tu negocio y el panel solo te enseñará eso. Puedes cambiarlo cuando quieras: lo que ocultes no se borra, y las tarjetas que ya tengan tus clientes siguen funcionando al escanearlas.";
    $("guardarFunciones").textContent = "Guardar";
  }
  $("formFunciones").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgFunciones"), n = negocioElegido(); m.className = "msg ancho";
    const elegidas = FUNCIONES.map(([id]) => id).filter((id) => $("fn-" + id).checked);
    if (!elegidas.length) { m.className = "msg ancho error"; m.textContent = "Elige al menos una función."; return; }
    if (!n) return;
    $("guardarFunciones").disabled = true; m.textContent = "Guardando…";
    try {
      await rpcDatos("elegir_funciones", { p_negocio: n.id, p_tipo: null, p_funciones: elegidas });
      n.funciones = elegidas;
      const otro = todosNegocios.find((x) => x.id === n.id); if (otro) otro.funciones = elegidas;
      m.textContent = "";
      const eraPrimeraVez = configurando;
      aplicarFuncionesClientes(); aplicarFuncionesTarjeta();
      const falta = misNegocios.find((x) => !Array.isArray(x.funciones) || !x.funciones.length);
      if (falta) { empezarConfiguracion(falta); return; }
      terminarConfiguracion();
      if (eraPrimeraVez) { verVista("clientes"); aviso("Listo. Tu panel ya muestra solo lo que vas a usar.", "ok"); }
      else aviso("Guardado. El panel ya muestra solo las funciones que has elegido.", "ok");
    } catch (e) {
      m.className = "msg ancho error";
      m.textContent = e.message === "no_autorizado" ? "Solo el dueño del negocio puede cambiar sus funciones."
        : e.message === "funcion_de_otra_linea" ? "Los carnets de socio vienen en los planes de OnceMore Socios. Escríbenos y te cambiamos de plan." : e.message === "sin_sesion" ? "Tu sesión ha caducado. Vuelve a entrar." : "No se pudo guardar. Revisa la conexión e inténtalo de nuevo.";
    } finally { $("guardarFunciones").disabled = false; }
  });

  // ── Promociones (solo dueños): como mucho 2 al mes; el límite lo pone la base de datos ──
  const TEXTO_PROMO = {
    limite_promociones: "Ya has enviado las 2 promociones de este mes. El mes que viene podrás enviar otras 2.",
    promocion_repetida: "Es el mismo texto que la última promoción: cámbialo un poco para que el aviso llegue.",
    texto_no_valido: "Escribe entre 5 y 120 caracteres.",
    suscripcion_inactiva: "No se pueden enviar promociones con un pago pendiente o la suscripción pausada. Revisa «Plan y pagos».",
    no_autorizado: "Solo el dueño del negocio puede enviar promociones.",
    sin_sesion: "Tu sesión ha caducado. Vuelve a entrar.",
  };
  let promoQuedan = 0;
  const negocioPromo = () => misNegocios.find((x) => x.id === $("aNegocio").value) || misNegocios[0];
  // A quién llega: tarjetas de fidelidad, carnets de socio o las dos cosas, según las funciones del negocio
  function destinoPromo() {
    const f = funcionesDe(negocioPromo()), fid = f.includes("fidelidad"), soc = f.includes("socios");
    if (soc && !fid) return { quien: "socios", guardada: "el carnet guardado", ej: "«Este domingo, partido a las 17:00: ven con tu carnet» o «Renueva tu carnet antes del día 30»", hint: "Este domingo, partido a las 17:00: ven con tu carnet" };
    if (soc) return { quien: "clientes y socios", guardada: "la tarjeta o el carnet guardado", ej: "«Doble sello este viernes» o «Clase abierta para socios el sábado»", hint: "Doble sello este viernes en cualquier servicio" };
    return { quien: "clientes", guardada: "la tarjeta guardada", ej: "«Doble sello este viernes» o «2×1 en arreglo de barba hasta el domingo»", hint: "Doble sello este viernes en cualquier servicio" };
  }
  function vistaPromo() {
    const t = $("pTexto").value.trim().replace(/\s+/g, " "), d = destinoPromo();
    $("pContador").textContent = `${$("pTexto").value.length}/120`;
    $("pVistaNegocio").textContent = (negocioPromo() || {}).nombre || "Tu negocio";
    $("pVistaTexto").textContent = t || `Así verán el aviso tus ${d.quien}.`;
    $("pTexto").placeholder = d.hint;
    $("enviarPromo").textContent = `Enviar a todos mis ${d.quien}`;
    const a = $("promoAyuda"); a.textContent = "";
    a.append(`Llega como aviso al móvil de todos tus ${d.quien} que tienen ${d.guardada} y se queda escrita en ${d.quien === "socios" ? "el carnet" : d.quien === "clientes" ? "la tarjeta" : "la tarjeta o el carnet"}. Puedes enviar `,
      Object.assign(document.createElement("b"), { textContent: "2 al mes" }), `: úsalas para algo que les haga volver, como ${d.ej}.`);
  }
  async function pintarPromo() {
    const n = negocioPromo(); if (!n) return;
    vistaPromo();
    $("promoCupo").textContent = ""; $("promoUltima").hidden = true; $("enviarPromo").disabled = true;
    let e;
    try { [e] = await leer(`rpc/estado_promociones?p_negocio=${encodeURIComponent(n.id)}`); } catch { $("promoCupo").textContent = "—"; return; }
    if (!e || (negocioPromo() || {}).id !== n.id) return;
    promoQuedan = Math.max(0, e.limite - e.usadas);
    $("promoCupo").textContent = promoQuedan ? `Te ${promoQuedan === 1 ? "queda 1" : `quedan ${promoQuedan}`} este mes` : "Sin envíos este mes";
    if (e.ultima_texto && e.ultima_en) {
      const f = new Date(e.ultima_en).toLocaleDateString("es-ES", { day: "numeric", month: "long" });
      $("promoUltima").textContent = `Última promoción (${f}): «${e.ultima_texto}»`; $("promoUltima").hidden = false;
    }
    $("enviarPromo").disabled = !promoQuedan;
    if (!promoQuedan) { $("msgPromo").className = "msg"; $("msgPromo").textContent = TEXTO_PROMO.limite_promociones; }
  }
  $("pTexto").addEventListener("input", vistaPromo);
  $("formPromo").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgPromo"), n = negocioPromo(); m.className = "msg";
    const texto = $("pTexto").value.trim().replace(/\s+/g, " ");
    if (!n) return;
    if (texto.length < 5 || texto.length > 120) { m.className = "msg error"; m.textContent = TEXTO_PROMO.texto_no_valido; $("pTexto").focus(); return; }
    const despues = promoQuedan - 1;
    const d = destinoPromo();
    if (!confirm(`Vas a enviar esta promoción a todos los ${d.quien} de ${n.nombre} que tienen ${d.guardada}:\n\n«${texto}»\n\n${despues > 0 ? "Después te quedará 1 envío este mes." : "Es tu último envío de este mes."} ¿Enviarla?`)) return;
    $("enviarPromo").disabled = true; m.textContent = "Enviando la promoción…";
    try {
      const r = await llamarFuncion("promocion", { negocio_id: n.id, texto });
      m.textContent = "";
      $("pTexto").value = "";
      const cosa = d.quien === "socios" ? ["carnet", "carnets"] : d.quien === "clientes" ? ["tarjeta", "tarjetas"] : ["tarjeta o carnet", "tarjetas y carnets"];
      aviso(`Promoción enviada a ${r.tarjetas} ${r.tarjetas === 1 ? cosa[0] : cosa[1]}.`, "ok");
    } catch (e) {
      m.className = "msg error"; m.textContent = TEXTO_PROMO[e.message] || "No se pudo enviar: " + e.message;
    }
    await pintarPromo();
  });

  // ── Tarjetas regalo (solo dueños): crear, resumen y últimas creadas ──
  async function pintarRegalos() {
    const n = negocioPromo(); if (!n) return;
    const cif = $("regaloCifras"), ul = $("regaloUl");
    try {
      const [[r], lista] = await Promise.all([
        leer(`rpc/resumen_regalo?p_negocio=${encodeURIComponent(n.id)}`),
        leer(`tarjetas?select=serie,nombre_cliente,saldo_centimos,importe_centimos,caduca_en,baja_en,creado_en&negocio_id=eq.${encodeURIComponent(n.id)}&clase=eq.regalo&order=creado_en.desc&limit=6`),
      ]);
      if ((negocioPromo() || {}).id !== n.id) return;
      cif.textContent = ""; cif.hidden = !r || !r.emitidas;
      if (r && r.emitidas) {
        const cifra = (k, v, nota) => { const d = document.createElement("div"); d.className = "cifra"; d.append(Object.assign(document.createElement("span"), { textContent: k }), Object.assign(document.createElement("b"), { textContent: v })); if (nota) d.append(Object.assign(document.createElement("small"), { textContent: nota })); cif.appendChild(d); };
        cifra("Vendidas", String(r.emitidas), euros(r.emitido_centimos));
        cifra("Saldo pendiente", euros(r.pendiente_centimos), "por gastar en tu negocio");
        cifra("Ya gastado", euros(r.cobrado_centimos), r.caducadas ? `${r.caducadas} ${r.caducadas === 1 ? "caducada" : "caducadas"}` : "");
      }
      ul.textContent = ""; $("regaloLista").hidden = !lista.length; $("regaloTodas").hidden = lista.length <= 5;
      for (const t of lista.slice(0, 5)) {
        const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
        const estado = t.baja_en ? "anulada" : regaloCaducado(t) ? "caducada" : t.saldo_centimos === 0 ? "gastada" : "";
        if (estado) li.className = "gastada";
        const f = new Date(t.creado_en).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
        b.append(Object.assign(document.createElement("span"), { className: "nom", textContent: t.baja_en || t.nombre_cliente === "Tarjeta regalo" ? "Tarjeta regalo" : `Para ${t.nombre_cliente}` }),
          Object.assign(document.createElement("span"), { className: "saldo", textContent: euros(t.saldo_centimos) }),
          Object.assign(document.createElement("span"), { className: "sub", textContent: `${f} · de ${euros(t.importe_centimos)}${estado ? ` · ${estado}` : ""} · ${t.serie.slice(0, 8).toUpperCase()}` }));
        b.onclick = () => mostrarFicha(t.serie);
        li.appendChild(b); ul.appendChild(li);
      }
    } catch { cif.hidden = true; }
  }
  $("rDedicatoria").addEventListener("input", () => { $("rContador").textContent = `${$("rDedicatoria").value.length}/120`; });
  $("formRegalo").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = negocioPromo(), m = $("msgRegalo"); if (!n) return;
    const c = centimos($("rImporte").value);
    m.className = "msg ancho error";
    if (!c || c < 100 || c > 100000) { m.textContent = MENSAJES.importe_no_valido; $("rImporte").focus(); return; }
    const para = $("rPara").value.trim().replace(/\s+/g, " "), ded = $("rDedicatoria").value.trim();
    const meses = $("rValidez").value ? Number($("rValidez").value) : null;
    if (!confirm(`¿Crear una tarjeta regalo de ${euros(c)}${para ? ` para ${para}` : ""}?\n\nCóbrala antes en tu caja: OnceMore no cobra el dinero, solo guarda el saldo.`)) return;
    $("crearRegalo").disabled = true; m.className = "msg ancho"; m.textContent = "Creando la tarjeta regalo…";
    try {
      const d = await llamarFuncion("regalo", { accion: "emitir", negocio_id: n.id, importe_centimos: c, para: para || null, dedicatoria: ded || null, meses });
      m.textContent = ""; $("rImporte").value = ""; $("rPara").value = ""; $("rDedicatoria").value = ""; $("rContador").textContent = "0/120";
      await mostrarEnlaceRegalo({ ...d, para, negocio: n.nombre }, true);
      pintarRegalos();
    } catch (e) { m.className = "msg ancho error"; m.textContent = MENSAJES[e.message] || "No se pudo crear: " + e.message; }
    finally { $("crearRegalo").disabled = false; }
  });
  // Diálogo con el QR y el enlace para que quien la recibe la guarde en su móvil
  // (tarjetas regalo y, con d.socio, carnets de socio)
  let enlaceRegalo = null, focoAntesRegalo = null;
  async function mostrarEnlaceRegalo(d, nueva) {
    await cargarQRLib();
    const qr = qrcode(0, "M"); qr.addData(d.url); qr.make();
    const caja = $("qrRegalo"); caja.innerHTML = qr.createImgTag(6, 0);
    const expira = new Date(d.expira_en).toLocaleDateString("es-ES", { day: "numeric", month: "long" });
    if (d.socio) {
      caja.querySelector("img").alt = d.pase ? "Código QR para guardar el pase" : "Código QR para guardar el carnet de socio";
      $("tituloCapaRegalo").textContent = d.pase ? (nueva ? "Pase listo" : "Enviar el pase") : nueva ? "Carnet de socio listo" : "Enviar el carnet";
      $("textoRegalo").textContent = `${d.para}, ${d.pase ? "pase" : "socio"} nº ${numSocio(d.numero_socio)}. Que lo escanee con su móvil o envíale el enlace para guardarlo en Apple Wallet o Google Wallet.`;
      $("caducaEnlace").textContent = `El enlace vale hasta el ${expira}. Sirve para un solo móvil: en cuanto lo guarde, deja de funcionar. Si creas otro desde su ficha, este deja de valer.`;
    } else {
      caja.querySelector("img").alt = "Código QR para guardar la tarjeta regalo";
      $("tituloCapaRegalo").textContent = nueva ? "Tarjeta regalo lista" : "Enviar la tarjeta regalo";
      $("textoRegalo").textContent = `${euros(d.saldo_centimos)}${d.para ? ` para ${d.para}` : ""}. Que la escaneen con su móvil o envíales el enlace para guardarla en Apple Wallet o Google Wallet.`;
      $("caducaEnlace").textContent = `El enlace vale hasta el ${expira}. Sirve para un solo móvil: en cuanto la guarden, deja de funcionar. Si creas otro desde su ficha, este deja de valer.`;
    }
    $("msgCapaRegalo").textContent = "";
    enlaceRegalo = d; focoAntesRegalo = document.activeElement;
    $("capaRegalo").hidden = false; $("compartirRegalo").focus();
  }
  const textoEnlaceRegalo = () => enlaceRegalo.socio
    ? `Hola, ${enlaceRegalo.para.split(" ")[0]}. Aquí tienes tu carnet de socio de ${enlaceRegalo.negocio}. Ábrelo en tu móvil para guardarlo:`
    : `${enlaceRegalo.para ? `${enlaceRegalo.para.split(" ")[0]}, t` : "T"}e han regalado una tarjeta de ${euros(enlaceRegalo.saldo_centimos)} en ${enlaceRegalo.negocio}. Ábrela en tu móvil para guardarla:`;
  $("compartirRegalo").onclick = async () => {
    if (!enlaceRegalo) return;
    const m = $("msgCapaRegalo"); m.className = "msg";
    if (navigator.share) {
      try { await navigator.share({ title: enlaceRegalo.socio ? "Tu carnet de socio" : "Tu tarjeta regalo", text: textoEnlaceRegalo(), url: enlaceRegalo.url }); m.textContent = "Enlace enviado."; return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    $("copiarRegalo").click();
  };
  $("copiarRegalo").onclick = async () => {
    if (!enlaceRegalo) return;
    const m = $("msgCapaRegalo");
    try { await navigator.clipboard.writeText(`${textoEnlaceRegalo()} ${enlaceRegalo.url}`); m.className = "msg ok"; m.textContent = "Enlace copiado: pégalo en WhatsApp o en un correo."; }
    catch { m.className = "msg"; m.textContent = enlaceRegalo.url; }
  };
  const cerrarCapaRegalo = () => { $("capaRegalo").hidden = true; enlaceRegalo = null; if (focoAntesRegalo && focoAntesRegalo.focus) focoAntesRegalo.focus(); };
  $("cerrarRegalo").onclick = cerrarCapaRegalo;
  $("capaRegalo").addEventListener("keydown", (ev) => { if (ev.key === "Escape") cerrarCapaRegalo(); });

  // ── Carnets de socio (solo dueños): dar de alta y últimas altas ──
  async function pintarSocios() {
    const n = negocioPromo(); if (!n) return;
    const ul = $("socioUl");
    try {
      const lista = await leer(`tarjetas?select=serie,nombre_cliente,numero_socio,modalidad,caduca_en,baja_en,creado_en,correo_estado&negocio_id=eq.${encodeURIComponent(n.id)}&clase=eq.socio&order=creado_en.desc&limit=6`);
      if ((negocioPromo() || {}).id !== n.id) return;
      ul.textContent = ""; $("socioLista").hidden = !lista.length; $("socioTodas").hidden = lista.length <= 5;
      for (const t of lista.slice(0, 5)) {
        const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
        const estado = t.baja_en ? "baja" : cuotaVencida(t) ? "vencida" : "al día";
        if (estado !== "al día") li.className = "gastada";
        b.append(Object.assign(document.createElement("span"), { className: "nom", textContent: t.baja_en ? "Socio dado de baja" : t.nombre_cliente }),
          Object.assign(document.createElement("span"), { className: "estado-socio", textContent: estado }),
          Object.assign(document.createElement("span"), { className: "sub", textContent: `nº ${numSocio(t.numero_socio)}${t.modalidad ? ` · ${t.modalidad}` : ""} · hasta ${fechaCortaES(t.caduca_en)}${ESTADO_CORREO[t.correo_estado] ? ` · ${ESTADO_CORREO[t.correo_estado]}` : ""}` }));
        b.onclick = () => mostrarFicha(t.serie);
        li.appendChild(b); ul.appendChild(li);
      }
    } catch { $("socioLista").hidden = true; }
  }
  // ── Eventos y ocio: tipos de pase (nombre, días, copas y si se entra una vez por día) ──
  let editandoTipoPase = null;
  function limpiarTipoPase() {
    editandoTipoPase = null; $("tpNombre").value = ""; $("tpCopas").value = "0"; $("tpEntrada").value = "dia";
    $("tpGuardar").textContent = "Crear tipo de pase"; $("tpCancelar").hidden = true;
  }
  // Copas que cada móvil de barra puede servir de un mismo pase mientras no tiene conexión: 1 o ninguna
  let topeGuardado = 1;
  function pintarTope(tope) {
    topeGuardado = tope; $("topeSinRed").value = String(tope);
    $("topeAyuda").textContent = tope === 0 ? "Sin conexión no se sirve ninguna copa: la barra espera a que vuelva la red. Así nadie puede gastar dos veces la misma copa."
      : "Si se va la red, cada móvil sirve una sola copa de cada pase hasta que vuelva. Con dos barras sin conexión, un mismo pase puede sacar como mucho una en cada una.";
  }
  async function cargarTope(n) {
    try { const t = await rpcDatos("barra_tope", { p_negocio: n.id }); if ((negocioPromo() || {}).id !== n.id) return; pintarTope(Number(t)); $("msgTope").textContent = ""; $("topeCaja").hidden = false; }
    catch { $("topeCaja").hidden = true; }
  }
  $("topeSinRed").addEventListener("change", async () => {
    const n = negocioPromo(), sel = $("topeSinRed"), m = $("msgTope"), antes = topeGuardado, tope = Number(sel.value); if (!n) return;
    sel.disabled = true; m.className = "msg"; m.textContent = "Guardando…";
    try { await rpcDatos("ajustar_barra_tope", { p_negocio: n.id, p_tope: tope }); pintarTope(tope); m.className = "msg ok"; m.textContent = "Guardado. Los móviles de barra lo reciben en unos 5 minutos, cuando tengan conexión."; }
    catch (e) { pintarTope(antes); m.className = "msg error"; m.textContent = MENSAJES[e.message] || "No se pudo guardar: " + e.message; }
    finally { sel.disabled = false; }
  });
  async function pintarTiposPase() {
    const n = negocioPromo(); if (!n || !esOcio(n)) return;
    cargarTope(n);
    const ul = $("tiposPaseUl"), sel = $("sTipoPase");
    let tipos;
    try { tipos = (await rpcDatos("tipos_pase", { p_negocio: n.id })) || []; }
    catch (e) { $("msgTipoPase").className = "msg ancho error"; $("msgTipoPase").textContent = MENSAJES[e.message] || "No se pudieron cargar los tipos de pase: " + e.message; return; }
    if ((negocioPromo() || {}).id !== n.id) return;
    const previo = sel.value; ul.textContent = ""; sel.textContent = "";
    if (!tipos.length) sel.append(new Option("Primero crea un tipo de pase", ""));
    const hoy = hoyLocal();
    for (const p of tipos) {
      const resumen = `${diasPaseES(p.desde, p.hasta)} · ${textoCopas(p.copas)} · ${p.una_por_dia ? "una entrada por día" : "entra y sale"}`;
      if (p.hasta >= hoy) sel.append(new Option(`${p.nombre} (${resumen})`, String(p.id)));
      const li = document.createElement("li");
      li.append(Object.assign(document.createElement("span"), { className: "nom", textContent: p.nombre }),
        Object.assign(document.createElement("span"), { className: "sub", textContent: `${resumen}${p.hasta < hoy ? " · ya terminó" : ""} · ${fmtNum(p.emitidos)} dados` }));
      const cambiar = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Cambiar" });
      cambiar.onclick = () => {
        editandoTipoPase = p.id; $("tpNombre").value = p.nombre; $("tpDesde").value = p.desde; $("tpHasta").value = p.hasta;
        $("tpCopas").value = String(p.copas); $("tpEntrada").value = p.una_por_dia ? "dia" : "libre";
        $("tpGuardar").textContent = `Guardar «${p.nombre}»`; $("tpCancelar").hidden = false; $("msgTipoPase").textContent = ""; $("tpNombre").focus();
      };
      const quitar = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Quitar" });
      quitar.onclick = async () => {
        if (!confirm(`¿Quitar el tipo «${p.nombre}»?\n\nNo podrás dar más pases de este tipo. Los que ya has dado siguen valiendo igual.`)) return;
        try { await rpcDatos("archivar_tipo_pase", { p_negocio: n.id, p_id: p.id }); if (editandoTipoPase === p.id) limpiarTipoPase(); pintarTiposPase(); }
        catch (e) { aviso(MENSAJES[e.message] || "No se pudo quitar: " + e.message, "error"); }
      };
      li.append(cambiar, quitar); ul.appendChild(li);
    }
    if (!sel.options.length) sel.append(new Option("No hay pases a la venta: crea un tipo nuevo", ""));
    if (previo && [...sel.options].some((o) => o.value === previo)) sel.value = previo;
  }
  $("tpCancelar").addEventListener("click", () => { limpiarTipoPase(); $("msgTipoPase").textContent = ""; });
  $("formTipoPase").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = negocioPromo(), m = $("msgTipoPase"); if (!n) return;
    const nombre = $("tpNombre").value.trim().replace(/\s+/g, " "), desde = $("tpDesde").value, hasta = $("tpHasta").value, copas = Number($("tpCopas").value);
    m.className = "msg ancho error";
    if (!nombre) { m.textContent = "Ponle un nombre al pase (por ejemplo «Abono feria»)."; $("tpNombre").focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !/^\d{4}-\d{2}-\d{2}$/.test(hasta)) { m.textContent = "Elige el primer y el último día del pase."; $("tpDesde").focus(); return; }
    if (hasta < desde) { m.textContent = "El último día no puede ser antes que el primero."; $("tpHasta").focus(); return; }
    if (hasta < hoyLocal()) { m.textContent = "Ese pase ya habría terminado: elige días a partir de hoy."; $("tpHasta").focus(); return; }
    if (!Number.isInteger(copas) || copas < 0 || copas > 999) { m.textContent = "Las copas tienen que ser un número entre 0 y 999."; $("tpCopas").focus(); return; }
    $("tpGuardar").disabled = true; m.className = "msg ancho"; m.textContent = "Guardando…";
    try {
      const id = await rpcDatos("guardar_tipo_pase", { p_negocio: n.id, p_id: editandoTipoPase, p_nombre: nombre, p_desde: desde, p_hasta: hasta, p_copas: copas, p_una_por_dia: $("tpEntrada").value === "dia" });
      const nuevo = !editandoTipoPase; limpiarTipoPase();
      m.className = "msg ancho ok"; m.textContent = nuevo ? `Listo: «${nombre}». Ya puedes darlo abajo.` : `«${nombre}» guardado. Los pases que ya diste no cambian.`;
      await pintarTiposPase(); if (nuevo && id != null) $("sTipoPase").value = String(id);
    } catch (e) {
      m.className = "msg ancho error";
      m.textContent = e.message === "fecha_no_valida" ? "Revisa los días: el pase puede durar como mucho un año y no puede haber terminado." : MENSAJES[e.message] || "No se pudo guardar: " + e.message;
    } finally { $("tpGuardar").disabled = false; }
  });
  async function darPase(n) {
    const m = $("msgSocio"), tipo = Number($("sTipoPase").value);
    const nombre = $("sNombre").value.trim().replace(/\s+/g, " "), correo = $("sCorreo").value.trim().toLowerCase();
    m.className = "msg ancho error";
    if (!tipo) { m.textContent = "Elige el tipo de pase (o crea uno arriba)."; $("sTipoPase").focus(); return; }
    if (nombre.length < 2) { m.textContent = MENSAJES.falta_nombre; $("sNombre").focus(); return; }
    if (correo && !RE_CORREO.test(correo)) { m.textContent = TEXTO_SOCIOS.correo_no_valido; $("sCorreo").focus(); return; }
    $("crearSocio").disabled = true; m.className = "msg ancho"; m.textContent = "Preparando el pase…";
    try {
      const d = await llamarFuncion("socio", { accion: "emitir_pase", negocio_id: n.id, tipo_id: tipo, nombre, correo: correo || null });
      const tipoTxt = ($("sTipoPase").selectedOptions[0] || {}).textContent || "";
      m.className = "msg ancho ok"; m.textContent = `${nombre} tiene el pase nº ${numSocio(d.numero_socio)}: ${tipoTxt}.${d.correo ? ` Le enviamos el pase a ${correo}.` : ""}`;
      $("sNombre").value = ""; $("sCorreo").value = "";
      if (d.correo) enviarCorreos(n); else await mostrarEnlaceRegalo({ ...d, socio: true, pase: true, para: nombre, negocio: n.nombre }, true);
      pintarSocios(); pintarTiposPase();
      haySocios = true; $("btnPuerta").hidden = false;
      if (modoLista === "socios") pintar();
    } catch (e) {
      m.className = "msg ancho error";
      m.textContent = e.message === "suscripcion_inactiva" ? "No se pueden dar pases con un pago pendiente o la suscripción pausada. Revisa «Plan y pagos»."
        : e.message === "fecha_no_valida" ? "Ese tipo de pase ya ha terminado." : TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "No se pudo dar el pase: " + e.message;
    } finally { $("crearSocio").disabled = false; }
  }
  $("formSocio").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = negocioPromo(), m = $("msgSocio"); if (!n) return;
    if (esOcio(n)) return darPase(n);
    const nombre = $("sNombre").value.trim().replace(/\s+/g, " "), modalidad = $("sModalidad").value.trim().replace(/\s+/g, " "), zona = $("sZona").value.trim().replace(/\s+/g, " ");
    const cuota = leerCuota("sMeses", "sHasta"), correo = $("sCorreo").value.trim().toLowerCase();
    m.className = "msg ancho error";
    if (nombre.length < 2) { m.textContent = MENSAJES.falta_nombre; $("sNombre").focus(); return; }
    if (cuota.error) { m.textContent = cuota.error; $("sHasta").focus(); return; }
    if (correo && !RE_CORREO.test(correo)) { m.textContent = TEXTO_SOCIOS.correo_no_valido; $("sCorreo").focus(); return; }
    $("crearSocio").disabled = true; m.className = "msg ancho"; m.textContent = "Dando de alta al socio…";
    try {
      const d = await llamarFuncion("socio", { accion: "emitir", negocio_id: n.id, nombre, modalidad: modalidad || null, ...cuota.datos, correo: correo || null });
      // La zona se guarda justo después del alta (si falla, el socio queda sin zona y se pone desde su ficha)
      let sinZona = false;
      if (zona) { try { await rpcDatos("cambiar_zona_socio", { p_serie: d.serie, p_zona: zona }); } catch { sinZona = true; } }
      m.className = "msg ancho ok"; m.textContent = `${nombre} es el socio nº ${numSocio(d.numero_socio)}, al día hasta el ${fechaLargaES(d.caduca_en)}${zona && !sinZona ? `, y entra por ${zona}` : ""}.${d.correo ? ` Le enviamos el carnet a ${correo}.` : ""}${sinZona ? " No se pudo guardar la zona: ponla desde su ficha." : ""}`;
      $("sNombre").value = ""; $("sCorreo").value = ""; $("sModalidad").value = modalidad; $("sZona").value = zona;
      if (d.correo) enviarCorreos(n); else await mostrarEnlaceRegalo({ ...d, socio: true, para: nombre, negocio: n.nombre }, true);
      pintarSocios();
      haySocios = true; $("btnPuerta").hidden = false;
      if (modoLista === "socios") pintar();
    } catch (e) {
      m.className = "msg ancho error";
      m.textContent = e.message === "suscripcion_inactiva" ? "No se pueden dar de alta socios con un pago pendiente o la suscripción pausada. Revisa «Plan y pagos»."
        : TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "No se pudo dar de alta: " + e.message;
    }
    finally { $("crearSocio").disabled = false; }
  });

  // ── Carnets de socio: sub-apartados (un socio · una lista · partidos y eventos) ──
  const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // Cuota por meses o «hasta una fecha» (abonos de temporada: valen hasta que acaba la temporada).
  // La última fecha de fin de temporada se recuerda en este móvil para proponerla en las altas y al renovar.
  const CLAVE_TEMPORADA = "oncemore-fin-temporada";
  const finTemporada = (id) => { try { return (JSON.parse(localStorage.getItem(CLAVE_TEMPORADA) || "{}") || {})[id] || ""; } catch { return ""; } };
  const guardarTemporada = (id, f) => { try { const m = JSON.parse(localStorage.getItem(CLAVE_TEMPORADA) || "{}") || {}; m[id] = f; localStorage.setItem(CLAVE_TEMPORADA, JSON.stringify(m)); } catch { /* sin almacenamiento */ } };
  const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fechaDMA = (iso) => iso.split("-").reverse().join("/");
  // «30/06/2027», «30-6-27» o «2027-06-30» → «2027-06-30» (null si no es una fecha que exista)
  function fechaDeTexto(v) {
    let a, m, d, x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
    if (x) { a = +x[1]; m = +x[2]; d = +x[3]; }
    else if ((x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(v))) { d = +x[1]; m = +x[2]; a = x[3].length === 2 ? 2000 + +x[3] : +x[3]; }
    else return null;
    const f = new Date(Date.UTC(a, m - 1, d));
    if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
    return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  function leerCuota(idSelect, idFecha) {
    const v = $(idSelect).value;
    if (v !== "fecha") { const meses = Number(v); return { datos: { meses }, texto: `cuota de ${meses === 12 ? "1 año" : `${meses} ${meses === 1 ? "mes" : "meses"}`}` }; }
    const hasta = $(idFecha).value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta)) return { error: "Elige hasta qué día vale el abono (el fin de la temporada)." };
    if (hasta < hoyLocal()) return { error: "Esa fecha ya ha pasado: elige el día en que termina la temporada." };
    return { datos: { hasta }, texto: `hasta el ${fechaLargaES(hasta)}` };
  }
  ["sMeses", "lMeses"].forEach((id) => {
    const sel = $(id), campo = $(sel.dataset.hasta), fecha = campo.querySelector("input");
    sel.addEventListener("change", () => {
      campo.hidden = sel.value !== "fecha";
      if (!campo.hidden) { fecha.min = hoyLocal(); const n = negocioPromo(); if (!fecha.value && n && finTemporada(n.id) >= hoyLocal()) fecha.value = finTemporada(n.id); }
    });
    fecha.addEventListener("change", () => { const n = negocioPromo(); if (n && fecha.value >= hoyLocal()) guardarTemporada(n.id, fecha.value); });
  });
  const ESTADO_CORREO = { pendiente: "correo por enviar", enviando: "enviando correo", enviado: "carnet enviado", error: "correo no enviado" };
  const TEXTO_SOCIOS = {
    correo_no_valido: "Ese correo no parece válido. Revísalo.",
    demasiadas_listas: "Ya has subido 3 listas hoy. Si falta alguien, dalo de alta en «Un socio» o prueba mañana.",
    suscripcion_inactiva: "No se pueden dar de alta socios con un pago pendiente o la suscripción pausada. Revisa «Plan y pagos».",
    smtp_sin_configurar: "El envío de correos no está disponible ahora mismo. Escríbenos a caserojavier3@gmail.com.",
    demasiados_enlaces: "A este socio ya se le han enviado 5 enlaces hoy. Prueba mañana.",
    fecha_no_valida: "Pon un día y una hora de hoy en adelante (como mucho dentro de un año).",
    demasiados_eventos: "Has creado muchos eventos hoy. Prueba mañana.",
    evento_no_encontrado: "Ese evento ya no existe: puede que se haya anulado.",
    falta_nombre: "Escribe el nombre (al menos 2 letras).",
    texto_demasiado_largo: "El texto es demasiado largo (como mucho 60 letras).",
  };
  // RPC que devuelve el motivo del error de la base de datos (y su detalle, p. ej. «caben 12»)
  async function rpcDatos(fn, args) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify(args) });
    const d = await r.json().catch(() => null);
    if (r.status === 401) throw new Error("sin_sesion");
    if (!r.ok) { const e = new Error((d && d.message) || `HTTP ${r.status}`); e.detalle = d && d.details; throw e; }
    return d;
  }

  let subSocioActual = "alta";
  try { const a = sessionStorage.getItem("oncemore-sub-socio"); if (["alta", "lista", "impresos"].includes(a)) subSocioActual = a; } catch { /* sin almacenamiento */ }
  const pestanasSocio = () => Array.from(document.querySelectorAll("#pestanasSocio [role=tab]"));
  function verSubSocio(sub, foco) {
    subSocioActual = sub;
    try { sessionStorage.setItem("oncemore-sub-socio", sub); } catch { /* sin almacenamiento */ }
    for (const b of pestanasSocio()) {
      const si = b.dataset.sub === sub;
      b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1;
      $(b.getAttribute("aria-controls")).hidden = !si;
      if (si && foco) b.focus();
    }
    if (sub === "alta") { pintarSocios(); pintarTiposPase(); }
    if (sub === "impresos") cargarImpresos();
  }
  pestanasSocio().forEach((b, i, todas) => {
    b.addEventListener("click", () => { if (b.dataset.sub !== subSocioActual) verSubSocio(b.dataset.sub); });
    b.addEventListener("keydown", (ev) => {
      const paso = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      const destino = paso ? todas[(i + paso + todas.length) % todas.length] : ev.key === "Home" ? todas[0] : ev.key === "End" ? todas[todas.length - 1] : null;
      if (destino) { ev.preventDefault(); verSubSocio(destino.dataset.sub, true); }
    });
  });

  // ── Carnets impresos: el club marca a los socios que no usan el móvil y nos pide los carnets de plástico
  // (los primeros 100 son gratis con un plan de pago), o descarga el PDF para imprimirlos él. Lo que se puede lo decide la base de datos.
  const imp = { negocio: null, datos: null, socios: [], marcados: new Map(), con: new Set(), busqueda: 0, limite: 200 };
  const ESTADO_PEDIDO = { pendiente: "Recibido", en_produccion: "Imprimiéndose", enviado: "Enviado", cancelado: "Cancelado" };
  const ERR_IMP = {
    falta_envio: "Escribe la dirección completa a la que os enviamos los carnets.",
    cupo_superado: "Con estos os pasáis de los carnets gratis. Quita algunos o escríbenos para pedir más.",
    ya_pedido: "Alguno de los socios marcados ya está en un pedido que todavía no os ha llegado.",
    socios_no_validos: "Alguno de los socios marcados ya no está dado de alta. Vuelve a abrir esta pestaña.",
    plan_de_pago: "Los carnets de plástico gratis necesitan un plan de pago. El PDF lo podéis descargar siempre.",
    pago_pendiente: "Hay un pago pendiente: en cuanto esté al día podréis pedir carnets de plástico. El PDF lo podéis descargar siempre.",
    no_disponible: "Los carnets impresos son para clubes y gimnasios de OnceMore Socios.",
    ya_en_produccion: "Ese pedido ya se está imprimiendo y no se puede cancelar. Escríbenos si hay algún problema.",
    sin_socios: "Ninguno de los socios marcados sigue dado de alta.",
    datos_no_validos: "Marca entre 1 y 100 socios.",
    no_autorizado: "Solo la persona responsable del club puede hacer esto.",
  };
  const errImp = (e) => { const k = Object.keys(ERR_IMP).find((c) => String(e.message).includes(c)); return k ? ERR_IMP[k] : MENSAJES[e.message] || "No se pudo: " + e.message; };
  const gratisQuedan = () => imp.datos ? Math.max(0, imp.datos.gratis - imp.datos.usados) : 0;

  async function cargarImpresos() {
    const n = negocioPromo(); if (!n || esOcio(n)) return;
    if (imp.negocio !== n.id) { imp.marcados.clear(); $("impBuscar").value = ""; }
    imp.negocio = n.id;
    const m = $("impMsgCarga"); m.className = "msg"; m.textContent = imp.datos ? "" : "Cargando…";
    try {
      const datos = await rpcDatos("carnets_impresos", { p_negocio: n.id });
      if ((negocioPromo() || {}).id !== n.id) return;
      imp.datos = datos; imp.con = new Set(datos.con_carnet || []);
      m.textContent = "";
      pintarCupoImp(); pintarPedidosImp();
      await buscarSociosImp();
    } catch (e) { m.className = "msg error"; m.textContent = errImp(e); $("impElegir").hidden = true; $("impCupo").hidden = true; }
  }
  function pintarCupoImp() {
    const d = imp.datos, c = $("impCupo"); c.textContent = ""; c.hidden = false;
    const quedan = gratisQuedan();
    const sinPlan = d.situacion !== "pagado";
    if (sinPlan) c.append(d.situacion === "gratis" ? `Con cualquier plan de pago, los primeros ${d.maximo} carnets de plástico son gratis. En el plan gratis podéis descargar el PDF e imprimirlos vosotros.` : ERR_IMP.pago_pendiente);
    else if (quedan > 0) c.append("Los primeros ", Object.assign(document.createElement("b"), { textContent: String(d.gratis) }), " carnets impresos son gratis. ", d.usados ? `Lleváis ${d.usados}: os quedan ` : "Os quedan ", Object.assign(document.createElement("b"), { textContent: String(quedan) }), ".");
    else c.append(`Ya habéis pedido los ${d.gratis} carnets impresos gratis. Para pedir más, escríbenos y lo vemos. Podéis seguir descargando el PDF para imprimirlos vosotros.`);
    $("impSoloDueno").hidden = d.puede_pedir;
    for (const id of ["impEnvio", "impNota", "impPedir"]) $(id).disabled = !d.puede_pedir || quedan === 0 || sinPlan;
    $("impPedirCaja").hidden = sinPlan || (quedan === 0 && d.puede_pedir);
  }
  // Busca en el servidor (por número o por nombre): un club puede tener miles de socios
  async function buscarSociosImp() {
    const n = negocioPromo(); if (!n) return;
    const v = $("impBuscar").value.trim(), texto = v.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    const filtro = /^\d{1,6}$/.test(v) ? `&numero_socio=eq.${Number(v)}` : texto ? `&nombre_cliente=ilike.${encodeURIComponent(`*${texto}*`)}` : "";
    const turno = ++imp.busqueda;
    try {
      const socios = await leer(`tarjetas?select=serie,nombre_cliente,numero_socio,modalidad&negocio_id=eq.${encodeURIComponent(n.id)}&clase=eq.socio&copas=is.null&baja_en=is.null${filtro}&order=numero_socio.asc.nullslast&limit=${imp.limite + 1}`);
      if (turno !== imp.busqueda) return;
      imp.socios = socios; imp.filtro = !!filtro;
      $("impElegir").hidden = false; pintarListaImp();
    } catch (e) { if (turno === imp.busqueda) { $("impMsgCarga").className = "msg error"; $("impMsgCarga").textContent = errImp(e); } }
  }
  function pintarListaImp() {
    const ul = $("impLista"); ul.textContent = "";
    const lista = imp.socios.slice(0, imp.limite);
    $("impMas").hidden = imp.socios.length <= imp.limite;
    if (!lista.length) {
      ul.append(Object.assign(document.createElement("li"), { className: "vacio", textContent: imp.filtro ? "No hay ningún socio con ese nombre o número." : "Todavía no hay socios. Dalos de alta primero en «Un socio» o «Lista»." }));
    }
    for (const t of lista) {
      const li = document.createElement("li"), lab = document.createElement("label"), c = document.createElement("input");
      c.type = "checkbox"; c.checked = imp.marcados.has(t.serie);
      c.addEventListener("change", () => { if (c.checked) imp.marcados.set(t.serie, t); else imp.marcados.delete(t.serie); contarImp(); });
      const nom = document.createElement("span"); nom.textContent = t.nombre_cliente;
      if (imp.con.has(t.serie)) nom.append(Object.assign(document.createElement("span"), { className: "ya", textContent: "Ya tiene un carnet impreso pedido" }));
      else if (t.modalidad) nom.append(Object.assign(document.createElement("span"), { className: "ya", textContent: t.modalidad }));
      lab.append(c, nom, Object.assign(document.createElement("span"), { className: "num", textContent: `nº ${numSocio(t.numero_socio)}` }));
      li.append(lab); ul.append(li);
    }
    contarImp();
  }
  function contarImp() {
    const k = imp.marcados.size;
    $("impContador").textContent = k ? `${k} ${k === 1 ? "socio marcado" : "socios marcados"}` : "Ningún socio marcado";
    $("impQuitar").hidden = !k;
    $("impPedir").textContent = k ? `Pedir ${k === 1 ? "1 carnet" : `${k} carnets`}` : "Pedir los carnets";
    $("impDescargar").textContent = k ? `Descargar el PDF (${k === 1 ? "1 carnet" : `${k} carnets`})` : "Descargar el PDF para imprimirlos";
  }
  let esperaBuscarImp = null;
  $("impBuscar").addEventListener("input", () => { clearTimeout(esperaBuscarImp); esperaBuscarImp = setTimeout(buscarSociosImp, 250); });
  $("impMas").addEventListener("click", () => { imp.limite += 200; buscarSociosImp(); });
  $("impQuitar").addEventListener("click", () => { imp.marcados.clear(); pintarListaImp(); });

  // Descarga (o comparte en el móvil) el PDF de unos socios o de un pedido
  async function descargarCarnets(cuerpo, btn) {
    const texto = btn.textContent; btn.disabled = true; btn.textContent = "Preparando el PDF…";
    try {
      if (!(await asegurarSesion())) throw new Error("sin_sesion");
      const r = await fetch(`${SUPABASE_URL}/functions/v1/carnets`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ formato: "hojas", ...cuerpo }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `HTTP ${r.status}`); }
      const nombre = (r.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "carnets.pdf";
      const archivo = new File([await r.blob()], nombre, { type: "application/pdf" });
      if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo], title: nombre }); return; } catch (e) { if (e.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(archivo);
      const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      aviso("PDF descargado. Imprímelo al 100 %, recorta por la línea de puntos y dobla cada carnet por la mitad.", "ok");
    } catch (e) { aviso(errImp(e), "error"); }
    finally { btn.disabled = false; btn.textContent = texto; }
  }
  $("impDescargar").addEventListener("click", (ev) => {
    const m = $("impMsg");
    if (!imp.marcados.size) { m.className = "msg ancho error"; m.textContent = "Marca primero a los socios que quieren el carnet impreso."; return; }
    m.textContent = "";
    descargarCarnets({ negocio: imp.negocio, series: [...imp.marcados.keys()] }, ev.currentTarget);
  });
  $("formImpresos").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("impMsg"), k = imp.marcados.size, envio = $("impEnvio").value.trim().replace(/\s+/g, " "), nota = $("impNota").value.trim();
    m.className = "msg ancho error";
    if (!k) { m.textContent = "Marca primero a los socios que quieren el carnet impreso."; return; }
    if (k > gratisQuedan()) { m.textContent = `Os quedan ${gratisQuedan()} carnets gratis y has marcado ${k}. Quita algunos o escríbenos para pedir más.`; return; }
    if (envio.length < 10) { m.textContent = ERR_IMP.falta_envio; $("impEnvio").focus(); return; }
    // Los que ya están en un pedido que no ha llegado no se pueden volver a pedir; los ya enviados, sí (se pierden, se rompen…)
    const abiertos = new Set(((imp.datos && imp.datos.pedidos) || []).filter((p) => p.estado === "pendiente" || p.estado === "en_produccion").flatMap((p) => (p.socios || []).map((s) => s.serie)));
    const enCamino = [...imp.marcados.values()].filter((s) => abiertos.has(s.serie));
    if (enCamino.length) { m.textContent = `${enCamino.map((s) => s.nombre_cliente).slice(0, 3).join(", ")}${enCamino.length > 3 ? " y otros" : ""} ya ${enCamino.length === 1 ? "está" : "están"} en un pedido que todavía no os ha llegado. Quítalo${enCamino.length === 1 ? "" : "s"} de la lista.`; return; }
    const repetidos = [...imp.marcados.keys()].filter((s) => imp.con.has(s)).length;
    if (!confirm(`¿Pedir ${k === 1 ? "1 carnet impreso" : `${k} carnets impresos`}?${repetidos ? `\n\n${repetidos === 1 ? "Uno ya tenía" : `${repetidos} ya tenían`} un carnet impreso pedido: se le${repetidos === 1 ? "" : "s"} hará otro.` : ""}\n\nLos enviamos a: ${envio}`)) return;
    $("impPedir").disabled = true; m.className = "msg ancho"; m.textContent = "Enviando el pedido…";
    try {
      const d = await rpcDatos("pedir_carnets_impresos", { p_negocio: imp.negocio, p_series: [...imp.marcados.keys()], p_envio: envio, p_nota: nota || null });
      m.className = "msg ancho ok";
      m.textContent = `Pedido hecho: ${d.total === 1 ? "1 carnet" : `${d.total} carnets`}. Os avisamos cuando salgan. Mientras llegan, pueden entrar con su carnet en PDF.`;
      imp.marcados.clear(); $("impNota").value = "";
      await cargarImpresos();
    } catch (e) { m.className = "msg ancho error"; m.textContent = errImp(e); }
    finally { $("impPedir").disabled = !(imp.datos && imp.datos.puede_pedir) || gratisQuedan() === 0; }
  });
  function pintarPedidosImp() {
    const pedidos = (imp.datos && imp.datos.pedidos) || [], ul = $("impPedidosUl");
    $("impPedidos").hidden = !pedidos.length; ul.textContent = "";
    // Propone la última dirección usada
    const ultimo = pedidos.find((p) => p.estado !== "cancelado");
    if (ultimo && !$("impEnvio").value) $("impEnvio").value = ultimo.envio;
    for (const p of pedidos) {
      const li = document.createElement("li");
      const tit = document.createElement("span");
      tit.append(Object.assign(document.createElement("b"), { textContent: p.total === 1 ? "1 carnet" : `${p.total} carnets` }), ` · ${fechaLargaES(String(p.creado_en).slice(0, 10))}`);
      const est = Object.assign(document.createElement("span"), { className: `estado ${p.estado}`, textContent: ESTADO_PEDIDO[p.estado] || p.estado });
      const nombres = (p.socios || []).map((s) => s.nombre);
      const det = Object.assign(document.createElement("span"), { className: "det", textContent: (nombres.slice(0, 4).join(", ") + (nombres.length > 4 ? ` y ${nombres.length - 4} más` : "")) + (p.estado === "enviado" && p.enviado_en ? `. Enviado el ${fechaLargaES(String(p.enviado_en).slice(0, 10))}.` : "") });
      li.append(tit, est, det);
      if (p.estado !== "cancelado") {
        const acc = document.createElement("span"); acc.className = "acciones";
        const pdf = Object.assign(document.createElement("button"), { type: "button", className: "enlace-texto", textContent: "Descargar en PDF" });
        pdf.onclick = (ev) => descargarCarnets({ pedido: p.id }, ev.currentTarget);
        acc.append(pdf);
        if (p.estado === "pendiente" && imp.datos.puede_pedir) {
          const cancelar = Object.assign(document.createElement("button"), { type: "button", className: "enlace-texto", textContent: "Cancelar el pedido" });
          cancelar.onclick = async () => {
            if (!confirm("¿Cancelar este pedido? Los carnets vuelven a contar como gratis.")) return;
            cancelar.disabled = true;
            try { await rpcDatos("cancelar_pedido_carnets", { p_pedido: p.id }); aviso("Pedido cancelado.", "ok"); await cargarImpresos(); }
            catch (e) { aviso(errImp(e), "error"); cancelar.disabled = false; }
          };
          acc.append(cancelar);
        }
        li.append(acc);
      }
      ul.append(li);
    }
  }

  // ── Alta por lista: pegar o subir un CSV, revisar y confirmar ──
  // Cada línea: lo que va antes del correo es el nombre (aunque venga en dos columnas: nombre y apellidos)
  // y lo primero que va después, la modalidad. Las líneas de cabecera («Nombre;Correo») se saltan.
  function partirLinea(l, sep) {
    const celdas = []; let cur = "", comillas = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (comillas) { if (c === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else comillas = false; } else cur += c; }
      else if (c === '"' && !cur.trim()) { comillas = true; cur = ""; }
      else if (c === sep) { celdas.push(cur); cur = ""; }
      else cur += c;
    }
    celdas.push(cur);
    return celdas.map((x) => x.replace(/\s+/g, " ").trim());
  }
  const CABECERA = /^(n[uú]mero|n[º°o]\.?|nombre|nombres?\s+y\s+apellidos|apellidos|name|socio|correo|e-?mail|mail|modalidad|cuota|tipo)$/i;
  function leerLista(texto) {
    const lineas = texto.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
    const filas = [], vistos = new Set();
    lineas.forEach((l, n) => {
      const sep = l.includes("\t") ? "\t" : l.includes(";") ? ";" : ",";
      const celdas = partirLinea(l, sep);
      const iC = celdas.findIndex((c) => c.includes("@"));
      if (iC < 0 && celdas.filter(Boolean).every((c) => CABECERA.test(c))) return;
      let nombre, correo = null, modalidad = null, zona = null;
      if (iC >= 0) {
        nombre = celdas.slice(0, iC).filter(Boolean).join(" ");
        correo = celdas[iC].replace(/^mailto:/i, "").replace(/^<|>$/g, "").trim().toLowerCase();
        const resto = celdas.slice(iC + 1).filter(Boolean); modalidad = resto[0] || null; zona = resto[1] || null;
      } else {
        const llenas = celdas.filter(Boolean); nombre = llenas[0] || ""; modalidad = llenas[1] || null; zona = llenas[2] || null;
      }
      const f = { linea: n + 1, nombre, correo, modalidad, zona, motivo: "" };
      if (nombre.length < 2) f.motivo = "Falta el nombre";
      else if (nombre.length > 60) f.motivo = "Nombre de más de 60 letras";
      else if (modalidad && modalidad.length > 40) f.motivo = "Modalidad de más de 40 letras";
      else if (zona && zona.length > 40) f.motivo = "Zona de más de 40 letras";
      else if (correo && (correo.length > 200 || !RE_CORREO.test(correo))) f.motivo = "Correo no válido";
      else if (correo && vistos.has(correo)) f.motivo = "Correo repetido en la lista";
      if (correo && !f.motivo) vistos.add(correo);
      filas.push(f);
    });
    return filas;
  }
  let listaRevisada = null;
  const contarLineas = () => { const n = $("lTexto").value.split(/\r\n|\r|\n/).filter((l) => l.trim()).length; $("lContador").textContent = n ? `${n} ${n === 1 ? "línea" : "líneas"}` : ""; };
  $("lTexto").addEventListener("input", () => { contarLineas(); $("revision").hidden = true; listaRevisada = null; });
  $("lArchivo").addEventListener("change", async () => {
    const f = $("lArchivo").files && $("lArchivo").files[0]; if (!f) return;
    const m = $("msgLista");
    if (f.size > 1024 * 1024) { m.className = "msg ancho error"; m.textContent = "El archivo es demasiado grande (más de 1 MB)."; return; }
    const bytes = new Uint8Array(await f.arrayBuffer());
    // Excel en Windows guarda los CSV en «ANSI» (Windows-1252), no en UTF-8: si no es UTF-8 válido, se lee así
    let texto;
    try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { texto = new TextDecoder("windows-1252").decode(bytes); }
    $("lTexto").value = texto; contarLineas(); $("revision").hidden = true; listaRevisada = null;
    $("lArchivoNombre").textContent = f.name; m.className = "msg ancho"; m.textContent = "";
    $("lArchivo").value = "";
  });
  function celda(tr, texto, motivo) { const td = document.createElement("td"); td.textContent = texto || "—"; if (motivo) td.append(Object.assign(document.createElement("span"), { className: "motivo", textContent: motivo })); tr.appendChild(td); }
  $("formLista").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const m = $("msgLista"); m.className = "msg ancho error";
    const filas = leerLista($("lTexto").value);
    if (!filas.length) { m.textContent = "Pega la lista o sube un archivo: una persona por línea, con su nombre y su correo."; $("lTexto").focus(); return; }
    if (filas.length > 2000) { m.textContent = `La lista tiene ${filas.length} líneas: como mucho 2000 cada vez. Pártela en varias.`; return; }
    if (!$("lPermiso").checked) { m.textContent = "Marca la casilla para confirmar que tienes permiso para enviarles el carnet."; $("lPermiso").focus(); return; }
    m.className = "msg ancho"; m.textContent = "";
    const buenas = filas.filter((f) => !f.motivo), malas = filas.filter((f) => f.motivo), sinCorreo = buenas.filter((f) => !f.correo).length;
    listaRevisada = buenas;
    const res = $("revResumen"); res.textContent = "";
    res.append(Object.assign(document.createElement("b"), { textContent: `${buenas.length} ${buenas.length === 1 ? "socio listo" : "socios listos"} para dar de alta.` }));
    if (buenas.length) res.append(` ${buenas.length - sinCorreo} ${buenas.length - sinCorreo === 1 ? "recibirá" : "recibirán"} el carnet por correo.`);
    if (sinCorreo) res.append(` ${sinCorreo} sin correo: tendrás que pasarles el enlace tú desde su ficha.`);
    if (malas.length) res.append(" ", Object.assign(document.createElement("span"), { className: "error-texto", textContent: `${malas.length} ${malas.length === 1 ? "línea tiene" : "líneas tienen"} fallos y no se ${malas.length === 1 ? "dará" : "darán"} de alta (en rojo).` }));
    const tb = $("revFilas"); tb.textContent = "";
    const mostrar = malas.concat(buenas).slice(0, 200);
    for (const f of mostrar) {
      const tr = document.createElement("tr"); if (f.motivo) tr.className = "mal";
      celda(tr, String(f.linea)); celda(tr, f.nombre, f.motivo); celda(tr, f.correo || "sin correo"); celda(tr, [f.modalidad || $("lModalidad").value.trim(), f.zona || $("lZona").value.trim()].filter(Boolean).join(" · "));
      tb.appendChild(tr);
    }
    $("revMas").hidden = filas.length <= mostrar.length; $("revMas").textContent = `Y ${filas.length - mostrar.length} más.`;
    const cuota = leerCuota("lMeses", "lHasta");
    if (cuota.error) { $("revision").hidden = true; listaRevisada = null; m.className = "msg ancho error"; m.textContent = cuota.error; $("lHasta").focus(); return; }
    $("confirmarLista").textContent = buenas.length ? `Dar de alta a ${buenas.length} ${buenas.length === 1 ? "socio" : "socios"} (${cuota.texto})` : "No hay nadie que dar de alta";
    $("confirmarLista").disabled = !buenas.length; $("msgConfirmar").textContent = "";
    $("revision").hidden = false; $("revision").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("cambiarLista").addEventListener("click", () => { $("revision").hidden = true; listaRevisada = null; $("lTexto").focus(); });
  $("confirmarLista").addEventListener("click", async () => {
    const n = negocioPromo(), m = $("msgConfirmar"); if (!n || !listaRevisada || !listaRevisada.length) return;
    const btn = $("confirmarLista"); btn.disabled = true; $("cambiarLista").disabled = true;
    m.className = "msg"; m.textContent = "Dando de alta…";
    try {
      const filas = listaRevisada.map((f) => ({ nombre: f.nombre, correo: f.correo, modalidad: f.modalidad, zona: f.zona }));
      const cuota = leerCuota("lMeses", "lHasta");
      if (cuota.error) throw new Error("cuota_no_valida");
      const res = await rpcDatos("importar_socios", { p_negocio: n.id, p_filas: filas, p_meses: cuota.datos.meses || null, p_modalidad: $("lModalidad").value.trim() || null, p_hasta: cuota.datos.hasta || null, p_zona: $("lZona").value.trim() || null });
      const ok = res.filter((r) => r.resultado === "ok"), no = res.filter((r) => r.resultado !== "ok");
      const conCorreo = ok.filter((r) => r.correo).length;
      haySocios = haySocios || ok.length > 0; if (ok.length) $("btnPuerta").hidden = false;
      $("lTexto").value = ""; contarLineas(); $("lPermiso").checked = false; $("lArchivoNombre").textContent = "En Excel: Archivo › Guardar como › CSV.";
      $("revision").hidden = true; listaRevisada = null;
      const ml = $("msgLista"); ml.className = "msg ancho ok";
      ml.textContent = `${ok.length} ${ok.length === 1 ? "socio dado de alta" : "socios dados de alta"}${ok.length ? ` (nº ${numSocio(Math.min(...ok.map((r) => r.numero_socio)))} a ${numSocio(Math.max(...ok.map((r) => r.numero_socio)))})` : ""}.`
        + (no.length ? ` ${no.length} no: ${no.slice(0, 5).map((r) => `${r.nombre || "línea " + r.fila} (${r.resultado === "correo_repetido" ? "su correo ya es de otro socio" : "datos no válidos"})`).join(", ")}${no.length > 5 ? "…" : ""}.` : "");
      if (modoLista === "socios") pintar();
      if (conCorreo) enviarCorreos(n);
    } catch (e) {
      m.className = "msg error";
      if (e.message === "limite_tarjetas") {
        const caben = Number(String(e.detalle || "").replace(/\D/g, "")) || 0;
        m.textContent = `No caben en tu plan: ${caben ? `solo puedes dar de alta ${caben} ${caben === 1 ? "socio" : "socios"} más` : "no te quedan tarjetas libres"}. Sube de plan en «Plan y pagos» o quita líneas. No se ha dado de alta a nadie.`;
      } else m.textContent = TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "No se pudo dar de alta la lista: " + e.message;
    } finally { btn.disabled = false; $("cambiarLista").disabled = false; }
  });

  // ── Envío de los carnets por correo: el panel va pidiendo tandas al servidor y enseña el progreso ──
  let enviando = false;
  function pintarEnvio(titulo, detalle, progreso, mal) {
    const caja = $("envioCorreos"); caja.hidden = false; caja.classList.toggle("mal", !!mal);
    $("envioTitulo").textContent = titulo; $("envioDetalle").textContent = detalle || "";
    $("envioBarra").style.width = `${Math.round(Math.max(0, Math.min(1, progreso)) * 100)}%`;
    $("envioBarra").parentElement.hidden = progreso == null;
    // El mismo estado, resumido, encima de la lista de socios: se ve aunque el formulario esté cerrado
    const av = $("avisoEnvio"); av.classList.toggle("mal", !!mal);
    $("avisoEnvioTitulo").textContent = titulo; $("avisoEnvioDetalle").textContent = detalle || "";
    av.hidden = gestionAbierta();
  }
  const ocultarEnvio = () => { $("envioCorreos").hidden = true; $("avisoEnvio").hidden = true; };
  // Cuánto falta, con el ritmo de envío que da el servidor («Tardarán unas 6 horas»)
  async function tiempoEnvio(n, pend) {
    let ritmo = 0;
    try { ritmo = Number(await rpcDatos("envio_correo_ritmo", { p_negocio: n.id })); } catch { /* sin dato: no se dice */ }
    if (!(ritmo > 0)) return "";
    const h = Math.ceil(pend / ritmo);
    return h <= 1 ? " Suelen tardar menos de una hora." : ` Salen unos ${ritmo} a la hora: tardarán unas ${h} horas.`;
  }
  const horaCorta = (iso) => new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  async function comprobarEnvios() {
    const n = negocioPromo(); if (!n || enviando) return;
    try {
      const [r] = await rpcDatos("resumen_correos", { p_negocio: n.id });
      if ((negocioPromo() || {}).id !== n.id || enviando) return;
      const pend = Number(r.pendientes), err = Number(r.errores);
      $("envioSeguir").hidden = !pend; $("envioErrores").hidden = !err;
      let pausa = null;
      if (pend) { try { pausa = await rpcDatos("envio_correo_pausa", { p_negocio: n.id }); } catch { /* sin dato: como si no hubiera pausa */ } }
      if ((negocioPromo() || {}).id !== n.id || enviando) return;
      if (pausa) $("envioSeguir").hidden = true;
      if (pend && pausa) pintarEnvio(`Quedan ${pend} ${pend === 1 ? "carnet" : "carnets"} por enviar`, `El correo ha llegado a su límite de envíos por ahora. Saldrán solos a partir de las ${horaCorta(pausa)}. No tienes que hacer nada.`, null, false);
      else if (pend) pintarEnvio(`Quedan ${pend} ${pend === 1 ? "carnet" : "carnets"} por enviar`, `Están saliendo solos poco a poco, aunque cierres el panel.${await tiempoEnvio(n, pend)}`, null, false);
      else if (err) pintarEnvio(`${err} ${err === 1 ? "carnet no se pudo enviar" : "carnets no se pudieron enviar"}`, "Pulsa «Ver los que fallaron» para ver el motivo y volver a enviarlos.", null, true);
      else ocultarEnvio();
    } catch { /* sin conexión: no se enseña nada */ }
  }
  async function enviarCorreos(n) {
    if (enviando) return;
    enviando = true;
    $("envioSeguir").hidden = true; $("envioErrores").hidden = true;
    let total = 0, hechos = 0, fallos = 0, final = null;
    try {
      const [r] = await rpcDatos("resumen_correos", { p_negocio: n.id });
      total = Number(r.pendientes);
      pintarEnvio("Enviando carnets por correo", `0 de ${total}`, 0);
      for (let vuelta = 0; vuelta < 1000; vuelta++) {
        // Si una vuelta falla (conexión o servidor), se reintenta dos veces antes de parar
        let d = null;
        for (let intento = 0; ; intento++) {
          try { d = await llamarFuncion("socio", { accion: "enviar_correos", negocio_id: n.id }); break; }
          catch (e) {
            if (e.message === "smtp_sin_configurar" || intento >= 2) throw e;
            pintarEnvio("Enviando carnets por correo", `${hechos + fallos} de ${total} · reintentando…`, (hechos + fallos) / (total || 1));
            await new Promise((r) => setTimeout(r, 4000 * (intento + 1)));
          }
        }
        hechos += d.enviados; fallos += d.errores; total = Math.max(total, hechos + fallos + d.pendientes);
        pintarEnvio("Enviando carnets por correo", `${hechos + fallos} de ${total}${fallos ? ` · ${fallos} con error` : ""} · si cierras el panel, seguirán saliendo solos (más despacio)`, (hechos + fallos) / (total || 1));
        final = d;
        if (d.limite || d.parado || !d.pendientes || (d.enviados === 0 && d.errores === 0)) break;
      }
      if (final && final.limite) {
        pintarEnvio(hechos ? `Enviados ${hechos}. Los ${final.pendientes} que faltan saldrán solos` : `Los ${final.pendientes} carnets saldrán solos`,
          `El correo ha llegado a su límite de envíos por ahora. Seguirán saliendo automáticamente${final.reanuda ? ` a partir de las ${horaCorta(final.reanuda)}` : " en un rato"}, aunque cierres el panel. No tienes que hacer nada.`, (hechos + fallos) / (total || 1), false);
      } else if (final && final.parado) {
        pintarEnvio("El servidor de correo está rechazando los envíos", `Enviados ${hechos}. Quedan ${final.pendientes}. Prueba a seguir dentro de un rato.`, (hechos + fallos) / (total || 1), true);
        $("envioSeguir").hidden = false;
      } else if (final && final.pendientes) {
        pintarEnvio(`Enviados ${hechos}. Quedan ${final.pendientes}`, `Siguen saliendo solos poco a poco, aunque cierres el panel.${await tiempoEnvio(n, final.pendientes)}`, (hechos + fallos) / (total || 1), false);
      } else {
        const err = final ? final.total_errores : fallos;
        pintarEnvio(hechos ? `Carnets enviados: ${hechos}` : "No había carnets por enviar", err ? `${err} ${err === 1 ? "no se pudo enviar" : "no se pudieron enviar"}: pulsa «Ver los que fallaron» para ver el motivo.` : "Cada socio tiene en su correo el enlace para guardar el carnet (vale 30 días).", 1, !!err);
        $("envioErrores").hidden = !err;
        if (!err) setTimeout(() => { if (!enviando) $("avisoEnvio").hidden = true; }, 15000);
        if (!gestionAbierta()) aviso(hechos ? `Carnet enviado por correo${hechos > 1 ? ` a ${hechos} socios` : ""}.` : "No se pudo enviar el carnet por correo.", hechos ? "ok" : "error");
      }
    } catch (e) {
      const txt = TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "Se ha cortado la conexión.";
      // Lo que de verdad queda, contado en el servidor: así el dueño sabe que no se ha perdido ninguno
      let quedan = null, yaEnviados = null;
      try { const [r] = await rpcDatos("resumen_correos", { p_negocio: n.id }); quedan = Number(r.pendientes); yaEnviados = Number(r.enviados); } catch { /* sin conexión */ }
      const cuenta = quedan != null ? `${yaEnviados ? `Ya han salido ${yaEnviados}. ` : ""}Quedan ${quedan} por enviar. ` : (hechos ? `Enviados ${hechos}. ` : "");
      const consejo = e.message === "smtp_sin_configurar" ? "" : " Los socios ya están dados de alta y no se pierde ningún carnet: los que faltan seguirán saliendo solos en unos minutos, o pulsa «Seguir enviando».";
      pintarEnvio(quedan ? "El envío se ha parado a medias" : "El envío se ha parado", `${cuenta}${txt}${consejo}`, total ? (hechos + fallos) / total : null, true);
      $("envioSeguir").hidden = e.message === "smtp_sin_configurar";
      if (!gestionAbierta()) aviso(`No se pudo enviar el carnet por correo: ${txt}`, "error");
    } finally {
      enviando = false;
      if (subSocioActual === "alta" && gestionAbierta()) pintarSocios();
    }
  }
  $("envioSeguir").addEventListener("click", () => { const n = negocioPromo(); if (n) enviarCorreos(n); });
  // El servidor de correo responde en inglés y con códigos: se traduce a algo que el club entienda
  function motivoCorreo(e) {
    const t = String(e || "");
    if (!t) return "";
    if (/mailbox.{0,20}(full|quota)|over ?quota|insufficient|[45]\.2\.2/i.test(t)) return "su buzón está lleno";
    if (/quota|l[ií]mite|limit|too many|\brate\b|4\.7\.0|\b421\b/i.test(t)) return "el correo ha llegado a su límite de envíos; espera un rato y vuelve a enviarlos";
    if (/user unknown|no such user|does not exist|not exist|mailbox unavailable|recipient.*(rejected|invalid)|address rejected|5\.1\.1|550/i.test(t)) return "ese correo no existe; revisa que esté bien escrito";
    if (/(^|[^\d.])4\d\d[ -]|4\.\d\.\d/.test(t)) return "su servidor de correo no lo aceptó después de 3 intentos; prueba más tarde";
    if (/auth|535|credential|password|login/i.test(t)) return "el usuario o la contraseña del correo del club no son correctos (Cuenta › Correo)";
    if (/smtp_sin_configurar/i.test(t)) return "falta configurar el correo del club (Cuenta › Correo)";
    if (/timeout|timed out|connection|ECONN|network/i.test(t)) return "no se pudo conectar con el servidor de correo; vuelve a intentarlo";
    if (/spam|blocked|blacklist|policy|5\.7\./i.test(t)) return "el servidor de correo lo ha rechazado";
    return "el servidor de correo no lo aceptó";
  }
  // Los que fallaron: se abren en Clientes › Socios con el buscador puesto en sus nombres no sirve para varios,
  // así que se listan aquí mismo con botón para reintentar
  $("envioErrores").addEventListener("click", async () => {
    const n = negocioPromo(); if (!n) return;
    try {
      const filas = await leer(`tarjetas?select=serie,nombre_cliente,correo,correo_error&negocio_id=eq.${encodeURIComponent(n.id)}&clase=eq.socio&baja_en=is.null&correo_estado=eq.error&order=numero_socio&limit=100`);
      const caja = $("envioCorreos"); let ul = caja.querySelector("ul.fallidos");
      if (!ul) { ul = document.createElement("ul"); ul.className = "fallidos lista-regalos"; caja.appendChild(ul); }
      ul.textContent = "";
      for (const t of filas) {
        const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
        b.append(Object.assign(document.createElement("span"), { className: "nom", textContent: t.nombre_cliente }),
          Object.assign(document.createElement("span"), { className: "sub", textContent: `${t.correo}${t.correo_error ? ` · ${motivoCorreo(t.correo_error)}` : ""}`, title: t.correo_error || "" }));
        b.onclick = () => mostrarFicha(t.serie);
        li.appendChild(b); ul.appendChild(li);
      }
      const reintentar = document.createElement("button"); reintentar.type = "button"; reintentar.className = "btn principal ver-todas"; reintentar.textContent = filas.length === 1 ? "Volver a enviarlo" : "Volver a enviarlos todos";
      reintentar.onclick = async () => {
        reintentar.disabled = true;
        for (const t of filas) { try { await rpcDatos("enviar_carnet_correo", { p_serie: t.serie, p_correo: null }); } catch { /* ese se queda con error */ } }
        ul.remove(); enviarCorreos(n);
      };
      const li = document.createElement("li"); li.className = "fila-reintentar"; li.appendChild(reintentar); ul.appendChild(li);
      $("envioDetalle").textContent = "Toca un socio para abrir su ficha y corregir el correo.";
      $("envioErrores").hidden = true;
    } catch (e) { aviso("No se pudo cargar la lista: " + e.message, "error"); }
  });
  // Desde la ficha: enviar (o reenviar) el carnet por correo, con la posibilidad de corregir el correo
  function enviarCarnetPorCorreo(t) { pintarCorreoFicha(t, true, true); }

  // Recuadro «Correo» de la ficha (carnets de socio y pases, en clubes, gimnasios y ocio): a qué correo se envió,
  // cómo fue el envío y, para el dueño, corregirlo y volver a enviarlo sin salir de la ficha
  function pintarCorreoFicha(t, esDueno, editando) {
    let caja = $("fichaCorreo");
    if (!caja) { caja = document.createElement("div"); caja.id = "fichaCorreo"; caja.className = "correo-ficha"; $("fichaPuntos").before(caja); }
    caja.hidden = false; caja.textContent = "";
    const palabra = esPase(t) ? "pase" : "carnet";
    const el = (tag, cls, txt) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, txt != null ? { textContent: txt } : {});
    if (!editando) {
      const datos = el("div", "datos");
      datos.append(el("span", "etq", "Correo"), el("strong", "dir", t.correo || "Sin correo"));
      let estado = "", tipo = "";
      if (!t.correo) estado = `No se ha enviado el ${palabra} por correo.`;
      else if (t.correo_estado === "enviado") { estado = `${palabra === "pase" ? "Pase enviado" : "Carnet enviado"}${t.correo_enviado_en ? ` el ${new Date(t.correo_enviado_en).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(/\./g, "")}` : ""}.`; tipo = "ok"; }
      else if (t.correo_estado === "error") { estado = t.correo_error && motivoCorreo(t.correo_error) ? `No se pudo enviar: ${motivoCorreo(t.correo_error)}.` : "No se pudo enviar. Revisa el correo y vuelve a enviarlo."; tipo = "error"; }
      else if (t.correo_estado === "pendiente" || t.correo_estado === "enviando") estado = "Enviándose…";
      const est = el("span", `estado ${tipo}`, estado); est.title = t.correo_error || "";
      datos.append(est);
      caja.append(datos);
      if (esDueno && !t.baja_en) {
        const b = el("button", "btn", t.correo ? "Cambiar correo" : "Añadir correo"); b.type = "button";
        b.onclick = () => pintarCorreoFicha(t, true, true);
        caja.append(b);
      }
      return;
    }
    // Editor: corregir el correo y enviarlo de nuevo
    const f = el("form", "editar"); f.noValidate = true;
    const id = "correoFichaInput";
    const lab = el("label", "etq", `Correo al que enviamos el ${palabra} de ${t.nombre_cliente}`); lab.htmlFor = id;
    const inp = el("input"); inp.id = id; inp.type = "email"; inp.autocomplete = "off"; inp.inputMode = "email"; inp.value = t.correo || ""; inp.placeholder = "nombre@correo.com";
    const ok = el("button", "btn principal", "Guardar y enviar"); ok.type = "submit";
    const no = el("button", "btn", "Cancelar"); no.type = "button"; no.onclick = () => pintarCorreoFicha(t, esDueno);
    const msg = el("p", "msg"); msg.setAttribute("role", "status");
    const fila = el("div", "fila"); fila.append(inp, ok, no);
    f.append(lab, fila, msg);
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const correo = inp.value.trim().toLowerCase();
      if (!RE_CORREO.test(correo)) { msg.className = "msg error"; msg.textContent = TEXTO_SOCIOS.correo_no_valido; inp.focus(); return; }
      ok.disabled = true; msg.className = "msg"; msg.textContent = `Enviando el ${palabra} a ${correo}…`;
      try {
        await rpcDatos("enviar_carnet_correo", { p_serie: t.serie, p_correo: correo });
        await enviarCorreos({ id: t.negocio_id });
        mostrarFicha(t.serie);
      } catch (e) {
        msg.className = "msg error"; msg.textContent = TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "No se pudo enviar: " + e.message;
        ok.disabled = false;
      }
    };
    caja.append(f);
    inp.focus(); inp.select();
    caja.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // ── Partidos y eventos: el carnet enseña el próximo; en la puerta, una entrada por evento ──
  let eventoEditando = null, resumenAbierto = null, eventosConPuerta = true;
  const fmtDia = (d) => d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  const fmtHora = (d) => d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const dosCifras = (x) => String(x).padStart(2, "0");
  const fechaInput = (d) => `${d.getFullYear()}-${dosCifras(d.getMonth() + 1)}-${dosCifras(d.getDate())}`;
  function filaEvento(e, ul, pasado) {
    const d = new Date(e.empieza_en), li = document.createElement("li"); if (e.en_curso) li.className = "curso";
    const f = document.createElement("span"); f.className = "fecha";
    f.append(Object.assign(document.createElement("b"), { textContent: String(d.getDate()) }), d.toLocaleDateString("es-ES", { month: "short" }).replace(/\./g, ""));
    const nom = Object.assign(document.createElement("span"), { className: "nom", textContent: e.nombre });
    if (e.en_curso) nom.append(Object.assign(document.createElement("span"), { className: "ahora", textContent: "ahora" }));
    const entradas = Number(e.entradas);
    const sub = Object.assign(document.createElement("span"), { className: "sub", textContent: `${fmtDia(d)} · ${fmtHora(d)}${e.lugar ? ` · ${e.lugar}` : ""}${entradas || pasado || e.en_curso ? ` · ${entradas} ${entradas === 1 ? "entrada" : "entradas"}` : ""}` });
    li.append(f, nom, sub);
    const acc = document.createElement("span"); acc.className = "acc";
    if ((pasado || e.en_curso) && eventosConPuerta) {
      const rs = Object.assign(document.createElement("button"), { type: "button", className: "btn res", textContent: "Resumen" });
      rs.setAttribute("aria-label", `Resumen de ${e.nombre}`); rs.onclick = () => abrirResumen({ evento: e.id });
      acc.appendChild(rs);
    }
    const neg = negocioPromo();
    if (eventosConPuerta && neg && planConEntradas(neg)) {
      const en = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Entradas" });
      en.setAttribute("aria-label", `Entradas de ${e.nombre}`); en.onclick = () => { verVista("entradas"); abrirHojaEntradas(e); };
      acc.appendChild(en);
    }
    if (!pasado) {
      const ed = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Cambiar" });
      ed.setAttribute("aria-label", `Cambiar ${e.nombre}`); ed.onclick = () => editarEvento(e);
      const an = Object.assign(document.createElement("button"), { type: "button", className: "btn peligro", textContent: "Anular" });
      an.setAttribute("aria-label", `Anular ${e.nombre}`); an.onclick = () => anularEvento(e, an);
      acc.append(ed, an);
    }
    if (acc.childNodes.length === 1) li.classList.add("solo-resumen");
    if (acc.childNodes.length) li.appendChild(acc);
    ul.appendChild(li);
  }
  async function pintarEventos() {
    const n = negocioPromo(); if (!n) return;
    $("eDia").min = fechaInput(new Date());
    $("diaPuerta").max = fechaInput(new Date());
    if (resumenAbierto && resumenAbierto.negocio !== n.id) cerrarResumen();
    if (hojaAbierta && hojaAbierta.negocio !== n.id) cerrarHojaEntradas();
    // Sin un plan con puerta no hay resumen: se dice en qué planes viene
    eventosConPuerta = !n.plan || planConPuerta(n);
    $("formDiaPuerta").hidden = !eventosConPuerta; $("avisoPlanPuerta").hidden = eventosConPuerta;
    $("puertaVariasCaja").hidden = !eventosConPuerta || n.linea !== "socios" || esGimnasio(n); $("puertaVarias").checked = !!n.puerta_varias_entradas; $("puertaVariasMsg").textContent = "";
    if (!eventosConPuerta) cerrarResumen();
    try {
      const lista = await rpcDatos("eventos_negocio", { p_negocio: n.id });
      if ((negocioPromo() || {}).id !== n.id) return;
      const corte = Date.now() - 6 * 3600 * 1000;
      const proximos = lista.filter((e) => Date.parse(e.empieza_en) > corte || e.en_curso);
      const pasados = lista.filter((e) => !(Date.parse(e.empieza_en) > corte || e.en_curso)).reverse();
      // De 5 en 5: en el móvil no hay que bajar sin fin
      pintarPorTandas(proximos, $("eventosUl"), $("eventosMasProx"), false);
      pintarPorTandas(pasados, $("eventosPasadosUl"), $("eventosMas"), true);
      $("eventosLista").hidden = !lista.length;
      $("eventosUl").previousElementSibling.hidden = !proximos.length;
      $("eventosPasados").hidden = !pasados.length;
      $("eventosPasados").querySelector("summary").textContent = `Pasados (${pasados.length})`;
    } catch { $("eventosLista").hidden = true; }
  }
  function pintarPorTandas(lista, ul, mas, pasado) {
    let vistos = 0;
    ul.textContent = "";
    const otra = () => {
      lista.slice(vistos, vistos + 5).forEach((e) => filaEvento(e, ul, pasado)); vistos += 5;
      const quedan = lista.length - vistos;
      mas.hidden = quedan <= 0; mas.textContent = `Ver ${Math.min(5, quedan)} más`;
    };
    mas.onclick = otra; otra();
  }
  function editarEvento(e) {
    const d = new Date(e.empieza_en);
    eventoEditando = e.id;
    $("eNombre").value = e.nombre; $("eLugar").value = e.lugar || ""; $("eDia").value = fechaInput(d); $("eHora").value = `${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}`;
    $("guardarEvento").textContent = "Guardar los cambios"; $("cancelarEvento").hidden = false; $("msgEvento").textContent = "";
    formEventoAbierto(true);
    $("formEvento").scrollIntoView({ behavior: "smooth", block: "start" }); $("eNombre").focus();
  }
  function limpiarEvento() {
    eventoEditando = null; $("eNombre").value = ""; $("eLugar").value = ""; $("eDia").value = "";
    $("guardarEvento").textContent = "Crear el evento"; $("cancelarEvento").hidden = true;
  }
  $("cancelarEvento").addEventListener("click", () => { limpiarEvento(); $("msgEvento").textContent = ""; formEventoAbierto(false); });
  // El formulario de evento se abre con «Nuevo evento»; con la lista vacía se ve siempre
  const botonNuevoEvento = Object.assign(document.createElement("button"), { type: "button", className: "btn nuevo-evento", id: "nuevoEvento" });
  botonNuevoEvento.setAttribute("aria-controls", "formEvento");
  $("socios").querySelector(".cab").appendChild(botonNuevoEvento);
  function formEventoAbierto(si) {
    $("eventosInicio").classList.toggle("con-form", si);
    botonNuevoEvento.setAttribute("aria-expanded", String(si));
    botonNuevoEvento.innerHTML = si ? '<span>Cerrar</span>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Nuevo<span class="solo-ancho"> evento</span></span>';
    botonNuevoEvento.setAttribute("aria-label", si ? "Cerrar el formulario" : "Nuevo evento");
  }
  botonNuevoEvento.addEventListener("click", () => {
    const abrir = !$("eventosInicio").classList.contains("con-form");
    if (!abrir) { limpiarEvento(); $("msgEvento").textContent = ""; }
    formEventoAbierto(abrir); if (abrir) $("eNombre").focus();
  });
  formEventoAbierto(false);
  $("formEvento").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = negocioPromo(), m = $("msgEvento"); if (!n) return;
    const nombre = $("eNombre").value.trim().replace(/\s+/g, " "), lugar = $("eLugar").value.trim().replace(/\s+/g, " ");
    const dia = $("eDia").value, hora = $("eHora").value;
    m.className = "msg ancho error";
    if (nombre.length < 2) { m.textContent = TEXTO_SOCIOS.falta_nombre; $("eNombre").focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) { m.textContent = "Elige el día."; $("eDia").focus(); return; }
    if (!/^\d{2}:\d{2}$/.test(hora)) { m.textContent = "Pon la hora a la que empieza."; $("eHora").focus(); return; }
    const [a, me, di] = dia.split("-").map(Number), [h, mi] = hora.split(":").map(Number);
    const cuando = new Date(a, me - 1, di, h, mi);
    if (cuando.getTime() < Date.now() - 6 * 3600 * 1000) { m.textContent = TEXTO_SOCIOS.fecha_no_valida; $("eDia").focus(); return; }
    $("guardarEvento").disabled = true; m.className = "msg ancho"; m.textContent = "Guardando…";
    const editando = eventoEditando;
    try {
      await llamarFuncion("socio", editando
        ? { accion: "evento", op: "editar", id: editando, nombre, empieza_en: cuando.toISOString(), lugar: lugar || null }
        : { accion: "evento", op: "crear", negocio_id: n.id, nombre, empieza_en: cuando.toISOString(), lugar: lugar || null });
      limpiarEvento();
      m.className = "msg ancho ok";
      m.textContent = `${editando ? "Evento cambiado" : "Evento creado"}: ${nombre}, ${fmtDia(cuando)} a las ${fmtHora(cuando)}. Los carnets de tus socios se actualizan solos en unos minutos.`;
      aviso(m.textContent, "ok"); formEventoAbierto(false);
      await pintarEventos();
    } catch (e) { m.className = "msg ancho error"; m.textContent = TEXTO_SOCIOS[e.message] || MENSAJES[e.message] || "No se pudo guardar: " + e.message; }
    finally { $("guardarEvento").disabled = false; }
  });
  async function anularEvento(e, btn) {
    const n = Number(e.entradas) || 0;
    const entradas = n
      ? `\n\nYa ${n === 1 ? "ha entrado 1 socio" : `han entrado ${n} socios`}: sus entradas se quedan en el historial, pero no contarán en la puerta (podrán volver a entrar).`
      : "";
    if (!confirm(`¿Anular «${e.nombre}»?\n\nDeja de salir en los carnets.${entradas}`)) return;
    btn.disabled = true;
    try {
      await llamarFuncion("socio", { accion: "evento", op: "anular", id: e.id });
      if (eventoEditando === e.id) limpiarEvento();
      aviso(`«${e.nombre}» anulado.`, "ok");
      await pintarEventos();
    } catch (err) { btn.disabled = false; aviso(TEXTO_SOCIOS[err.message] || MENSAJES[err.message] || "No se pudo anular: " + err.message, "error"); }
  }

  // ── Entradas de partido: tipos con precio y cantidad, venta en taquilla con ticket, «+1» en la puerta y caja ──
  // Solo el dueño (los eventos solo los ve el dueño). Desde el plan Socios (55 €) y en la prueba gratis.
  const eurosCortos = (c) => euros(c).replace(",00 €", " €");
  const TEXTO_ENTRADAS = {
    no_autorizado: "Solo el administrador del club puede hacer esto.",
    plan_sin_entradas: "Las entradas de partido vienen desde el plan Socios (55 €). El administrador del club puede cambiarlo en «Plan y pagos».",
    sin_cupo: "Ya están todas las entradas de ese tipo. Sube la cantidad en «Cambiar tipos, precios y cantidades» si quieres vender más.",
    evento_pasado: "Ese partido ya ha terminado: no se pueden sacar más entradas.",
    evento_anulado: "Ese evento está anulado.",
    tipo_repetido: "Hay dos tipos de entrada con el mismo nombre y zona. Cambia uno de los dos.",
    tipo_con_entradas: "No se puede quitar un tipo del que ya hay entradas impresas o vendidas. Pon la cantidad que quieras, pero no lo borres.",
    cantidad_menor_que_emitidas: "La cantidad no puede ser menor que las entradas que ya has impreso o vendido de ese tipo.",
    venta_puerta_desactivada: "La venta en la puerta está apagada. Actívala en la hoja de entradas («También cobramos en la misma puerta»).",
    nada_que_anular: "No hay ninguna venta en la puerta de ese tipo que deshacer (de las últimas 12 horas).",
    tipo_no_encontrado: "Ese tipo de entrada ya no existe. Vuelve a abrir la hoja.",
    sin_entradas: "No queda ninguna entrada de ese tipo sin usar para volver a imprimir.",
    evento_no_encontrado: "Ese evento ya no existe.",
    datos_no_validos: "Revisa los datos: cada tipo necesita un nombre, un precio y una cantidad entre 1 y 20.000.",
  };
  const textoEntradas = (e) => TEXTO_ENTRADAS[e.message] || MENSAJES[e.message] || "No se pudo hacer: " + e.message;
  let hojaAbierta = null;   // { negocio, evento, datos }
  function cerrarHojaEntradas() {
    const estaba = !$("hojaEntradas").hidden;
    hojaAbierta = null; $("hojaEntradas").hidden = true; $("entInicio").hidden = false;
    if (estaba) $("entradas").scrollIntoView({ block: "start" });
  }
  $("entCerrar").addEventListener("click", () => { cerrarHojaEntradas(); pintarPartidosEntradas(); });
  $("entIrEventos").addEventListener("click", () => { verVista("tarjeta"); $("eNombre").focus(); });

  // Sección «Entradas»: los partidos con el resumen de sus entradas; cada uno abre su hoja
  async function pintarPartidosEntradas() {
    const n = negocioPromo(); if (!n) return;
    if (hojaAbierta && hojaAbierta.negocio !== n.id) cerrarHojaEntradas();
    cargarTaquilla(n, "admin");
    const m = $("entListaMsg");
    if ($("entListas").hidden && $("entSinPartidos").hidden) { m.className = "msg"; m.textContent = "Cargando los partidos…"; }
    try {
      const filas = await rpcDatos("entradas_partidos", { p_negocio: n.id });
      if ((negocioPromo() || {}).id !== n.id) return;
      m.textContent = "";
      const prox = filas.filter((x) => !x.pasado), pas = filas.filter((x) => x.pasado).reverse();
      const ulP = $("entProxUl"), ulA = $("entPasadosUl"); ulP.textContent = ""; ulA.textContent = "";
      for (const x of prox) filaPartidoEntradas(x, ulP);
      for (const x of pas) filaPartidoEntradas(x, ulA);
      $("entListas").hidden = !filas.length; $("entSinPartidos").hidden = !!filas.length;
      $("entSinProx").hidden = !!prox.length; $("entPasados").hidden = !pas.length; $("entPasados").querySelector("summary").textContent = `Pasados (${pas.length})`;
    } catch (e) {
      if ((negocioPromo() || {}).id !== n.id) return;
      m.className = "msg error"; m.textContent = e.message === "red" ? "Sin conexión: no se pudieron cargar los partidos." : textoEntradas(e);
    }
  }
  function filaPartidoEntradas(x, ul) {
    const d = new Date(x.empieza_en), li = document.createElement("li"); if (x.en_curso) li.className = "curso";
    const f = document.createElement("span"); f.className = "fecha";
    f.append(Object.assign(document.createElement("b"), { textContent: String(d.getDate()) }), d.toLocaleDateString("es-ES", { month: "short" }).replace(/\./g, ""));
    const nom = Object.assign(document.createElement("span"), { className: "nom", textContent: x.nombre });
    if (x.en_curso) nom.append(Object.assign(document.createElement("span"), { className: "ahora", textContent: "ahora" }));
    const sub = Object.assign(document.createElement("span"), { className: "sub", textContent: `${fmtDia(d)} · ${fmtHora(d)}${x.lugar ? ` · ${x.lugar}` : ""}` });
    const tipos = Number(x.tipos) || 0, vendidas = Number(x.vendidas) || 0;
    const caja = Object.assign(document.createElement("span"), { className: "sub" + (tipos ? " caja" : "") });
    caja.textContent = !tipos ? (x.pasado ? "Sin entradas" : "Sin entradas todavía")
      : [`${fmtNum(vendidas)} ${vendidas === 1 ? "ha entrado" : "han entrado"} · ${eurosCortos(x.importe_cent)} en caja`, `${fmtNum(x.cantidad)} a la venta`].join(" · ");
    li.append(f, nom, sub, caja);
    if (tipos || !x.pasado) {
      const acc = document.createElement("span"); acc.className = "acc";
      const b = Object.assign(document.createElement("button"), { type: "button", className: "btn" + (!tipos ? " principal" : ""), textContent: tipos ? "Ver" : "Preparar" });
      b.setAttribute("aria-label", `${tipos ? "Ver las entradas de" : "Preparar las entradas de"} ${x.nombre}`);
      b.onclick = () => abrirHojaEntradas(x);
      acc.appendChild(b); li.classList.add("solo-resumen"); li.appendChild(acc);
    }
    ul.appendChild(li);
  }
  async function abrirHojaEntradas(e) {
    const n = negocioPromo(); if (!n) return;
    const pedido = hojaAbierta = { negocio: n.id, evento: e.id, datos: null };
    const caja = $("hojaEntradas"), m = $("entMsg");
    elegirTabEntradas("partidos", true);
    $("entInicio").hidden = true; caja.hidden = false; $("entCuerpo").hidden = true;
    $("entTitulo").textContent = `Entradas · ${e.nombre}`; $("entSub").textContent = "";
    m.className = "msg"; m.textContent = "Cargando las entradas…"; m.hidden = false;
    caja.scrollIntoView({ block: "start" }); caja.focus({ preventScroll: true });
    try {
      const d = await rpcDatos("entradas_evento", { p_negocio: n.id, p_evento: e.id });
      if (hojaAbierta !== pedido) return;
      m.textContent = ""; m.hidden = true;
      pintarHojaEntradas(d, !d.tipos.length);
    } catch (err) {
      if (hojaAbierta !== pedido) return;
      m.className = "msg error"; m.textContent = textoEntradas(err);
    }
  }
  async function recargarHoja() {
    const h = hojaAbierta; if (!h) return;
    const d = await rpcDatos("entradas_evento", { p_negocio: h.negocio, p_evento: h.evento });
    if (hojaAbierta === h) pintarHojaEntradas(d, false);
  }
  function pintarHojaEntradas(d, editar) {
    const h = hojaAbierta; if (!h) return;
    h.datos = d;
    const ev = d.evento, t = d.totales, vendible = d.disponible && !ev.pasado && !ev.anulado;
    $("entSub").textContent = `${masUno(diaMadridLargo(ev.empieza_en))} · ${horaMadrid(ev.empieza_en)}${ev.lugar ? ` · ${ev.lugar}` : ""}${ev.anulado ? " · anulado" : ev.pasado ? " · terminado" : ""}`;
    $("entCuerpo").hidden = false;
    // Caja: lo vendido en taquilla, más lo que ha entrado por el talonario antiguo o el «+1»
    $("entCaja").hidden = !d.tipos.length;
    $("entVendidas").textContent = fmtNum(t.vendidas);
    $("entImporte").textContent = eurosCortos(t.importe_cent);
    $("entImporteSub").textContent = `de ${eurosCortos(t.posible_cent)} si se venden las ${fmtNum(t.cantidad)}`;
    // Tipos con su recuento y sus botones
    const ul = $("entTipos"); ul.textContent = "";
    for (const x of d.tipos) {
      const li = document.createElement("li");
      const cab = Object.assign(document.createElement("div"), { className: "ent-cab" });
      cab.append(Object.assign(document.createElement("b"), { textContent: [x.nombre, x.zona].filter(Boolean).join(" · ") }),
        Object.assign(document.createElement("span"), { className: "ent-precio", textContent: eurosCortos(x.precio_cent) }));
      const partes = [`${fmtNum(x.cantidad)} en total`];
      if (x.talonario) partes.push(`${fmtNum(x.talonario)} impresas, ${fmtNum(x.talonario_entradas)} han entrado`);
      if (x.puerta) partes.push(`${fmtNum(x.puerta)} vendida${x.puerta === 1 ? "" : "s"} en la puerta`);
      if (x.taquilla) partes.push(`${fmtNum(x.taquilla)} en taquilla, ${fmtNum(x.taquilla_entradas)} ${Number(x.taquilla_entradas) === 1 ? "ha entrado" : "han entrado"}`);
      partes.push(`quedan ${fmtNum(x.quedan)}`);
      const cuenta = Object.assign(document.createElement("p"), { className: "ent-cuenta", textContent: partes.join(" · ") });
      const barra = Object.assign(document.createElement("div"), { className: "ent-barra" });
      barra.setAttribute("aria-hidden", "true");
      const usadas = Number(x.vendidas) || 0, impresas = (Number(x.talonario) || 0) - (Number(x.talonario_entradas) || 0) + (Number(x.taquilla) || 0) - (Number(x.taquilla_entradas) || 0);
      barra.append(Object.assign(document.createElement("i"), { className: "usadas" }), Object.assign(document.createElement("i"), { className: "impresas" }));
      barra.children[0].style.width = `${Math.min(100, usadas / x.cantidad * 100)}%`;
      barra.children[1].style.width = `${Math.min(100, impresas / x.cantidad * 100)}%`;
      li.append(cab, barra, cuenta);
      if (vendible) {
        const bs = Object.assign(document.createElement("div"), { className: "botones-fila" });
        const etiqueta = [x.nombre, x.zona].filter(Boolean).join(", ");
        const boton = (txt, aria, fn, clase) => {
          const b = Object.assign(document.createElement("button"), { type: "button", className: "btn" + (clase ? " " + clase : ""), textContent: txt });
          b.setAttribute("aria-label", aria); b.onclick = () => fn(x, b); bs.appendChild(b); return b;
        };
        if (vendible && d.venta_en_puerta && x.quedan > 0) boton("+1 en la puerta", `Apuntar una entrada de ${etiqueta} vendida en la puerta`, ventaPuerta);
        if (vendible && x.puerta > 0) boton("−1", `Deshacer la última venta en la puerta de ${etiqueta}`, anularVentaPuerta);
        if (bs.childNodes.length) li.appendChild(bs);
      }
      ul.appendChild(li);
    }
    $("entAviso").hidden = d.disponible;
    $("entEditarBtn").hidden = !vendible || editar || !d.tipos.length;
    $("entAyuda").hidden = !d.tipos.length;
    $("entOpcion").hidden = !d.tipos.length || !d.disponible;
    $("entVentaPuerta").checked = !!d.venta_en_puerta;
    $("entVacio").hidden = !!d.tipos.length || vendible;
    if (editar && vendible) abrirEditorEntradas(); else $("entEditor").hidden = true;
  }

  // Venta «+1» en la puerta: opcional, para clubes que cobran en la misma puerta (ajuste del club, no del partido)
  $("entVentaPuerta").addEventListener("change", async (ev) => {
    const h = hojaAbierta, c = ev.target, activa = c.checked; if (!h) return;
    c.disabled = true; $("entVentaPuertaMsg").textContent = "";
    try {
      await rpcDatos("ajustar_venta_en_puerta", { p_negocio: h.negocio, p_activa: activa });
      if (hojaAbierta !== h) return;
      $("entVentaPuertaMsg").textContent = activa ? "Activada: ya puedes apuntar ventas con «+1»." : "Apagada: las entradas se venden solo en la taquilla.";
      await recargarHoja();
    } catch (e) { c.checked = !activa; $("entVentaPuertaMsg").textContent = textoEntradas(e); }
    finally { c.disabled = false; }
  });

  // Editor de la hoja: una fila por tipo (nombre, zona, precio, cantidad)
  const filasEditor = () => Array.from($("entFilas").querySelectorAll(".ent-fila"));
  function filaEditor(x) {
    const f = Object.assign(document.createElement("fieldset"), { className: "ent-fila" });
    if (x && x.id) f.dataset.id = x.id;
    const n = filasEditor().length + 1;
    f.append(Object.assign(document.createElement("legend"), { textContent: `Tipo ${n}` }));
    const campo = (clase, txt, attrs, valor) => {
      const l = Object.assign(document.createElement("label"), { className: "campo " + clase });
      const i = Object.assign(document.createElement("input"), attrs); i.value = valor ?? "";
      i.addEventListener("input", totalEditor);
      l.append(txt, i); f.appendChild(l); return i;
    };
    campo("e-nom", "Tipo", { maxLength: 40, placeholder: "General", autocomplete: "off" }, x ? x.nombre : "").dataset.c = "nombre";
    campo("e-zona", "Zona (opcional)", { maxLength: 40, placeholder: "Tribuna", autocomplete: "off" }, x ? x.zona || "" : "").dataset.c = "zona";
    campo("e-precio", "Precio (€)", { type: "text", inputMode: "decimal", placeholder: "10" }, x ? String(x.precio_cent / 100).replace(".", ",") : "").dataset.c = "precio";
    campo("e-cant", "Cantidad", { type: "number", min: 1, max: 20000, step: 1, inputMode: "numeric", placeholder: "200" }, x ? x.cantidad : "").dataset.c = "cantidad";
    const q = Object.assign(document.createElement("button"), { type: "button", className: "btn peligro e-quitar", textContent: "Quitar" });
    q.setAttribute("aria-label", `Quitar el tipo ${n}`);
    if (x && (x.talonario || x.puerta || x.taquilla)) { q.disabled = true; q.title = "Ya hay entradas de este tipo"; }
    q.onclick = () => { f.remove(); renumerarEditor(); totalEditor(); const u = filasEditor().pop(); (u ? u.querySelector("input") : $("entAnadir")).focus(); };
    f.appendChild(q);
    $("entFilas").appendChild(f);
    return f;
  }
  function renumerarEditor() {
    filasEditor().forEach((f, i) => { f.querySelector("legend").textContent = `Tipo ${i + 1}`; f.querySelector(".e-quitar").setAttribute("aria-label", `Quitar el tipo ${i + 1}`); });
  }
  const leerPrecio = (s) => { const v = String(s).trim().replace(/\s|€/g, "").replace(",", "."); return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : null; };
  function leerEditor() {
    return filasEditor().map((f) => {
      const v = (c) => f.querySelector(`[data-c="${c}"]`).value;
      return { id: f.dataset.id ? Number(f.dataset.id) : null, nombre: v("nombre").trim().replace(/\s+/g, " "), zona: v("zona").trim().replace(/\s+/g, " ") || null,
        precio_cent: leerPrecio(v("precio")), cantidad: /^\d+$/.test(v("cantidad").trim()) ? Number(v("cantidad")) : null, fila: f };
    });
  }
  function totalEditor() {
    const tipos = leerEditor().filter((x) => x.cantidad && x.precio_cent != null);
    const cant = tipos.reduce((s, x) => s + x.cantidad, 0), dinero = tipos.reduce((s, x) => s + x.cantidad * x.precio_cent, 0);
    $("entTotal").textContent = cant ? `${fmtNum(cant)} entrada${cant === 1 ? "" : "s"} en total · ${eurosCortos(dinero)} si se venden todas` : "";
  }
  function abrirEditorEntradas() {
    const d = hojaAbierta && hojaAbierta.datos; if (!d) return;
    $("entFilas").textContent = ""; $("entMsgEditor").textContent = "";
    d.tipos.forEach((x) => filaEditor(x));
    const ant = !d.tipos.length && d.anterior && d.anterior.tipos && d.anterior.tipos.length ? d.anterior : null;
    $("entCopiar").hidden = !ant;
    if (ant) $("entCopiarTexto").textContent = `¿Las mismas entradas que en «${ant.evento}»? ${ant.tipos.length} tipo${ant.tipos.length === 1 ? "" : "s"}, con sus precios y cantidades.`;
    if (!d.tipos.length && !ant) { filaEditor({ nombre: "General", zona: "", precio_cent: 1000, cantidad: 200 }); }
    $("entCancelar").hidden = !d.tipos.length;
    $("entEditor").hidden = false; $("entEditarBtn").hidden = true;
    totalEditor();
  }
  $("entEditarBtn").addEventListener("click", () => { abrirEditorEntradas(); const i = $("entFilas").querySelector("input"); if (i) i.focus(); });
  $("entCancelar").addEventListener("click", () => { $("entEditor").hidden = true; $("entEditarBtn").hidden = false; $("entEditarBtn").focus(); });
  $("entAnadir").addEventListener("click", () => { const f = filaEditor(null); renumerarEditor(); totalEditor(); f.querySelector("input").focus(); });
  $("entCopiarBtn").addEventListener("click", () => {
    const ant = hojaAbierta && hojaAbierta.datos && hojaAbierta.datos.anterior; if (!ant) return;
    $("entFilas").textContent = ""; ant.tipos.forEach((x) => filaEditor(x)); $("entCopiar").hidden = true; totalEditor();
    $("entMsgEditor").className = "msg"; $("entMsgEditor").textContent = "Copiadas. Revisa los precios y las cantidades y guarda.";
    const i = $("entFilas").querySelector("input"); if (i) i.focus();
  });
  $("entEditor").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const h = hojaAbierta, m = $("entMsgEditor"); if (!h) return;
    const tipos = leerEditor(); m.className = "msg error";
    if (!tipos.length) { m.textContent = "Añade al menos un tipo de entrada."; $("entAnadir").focus(); return; }
    for (const x of tipos) {
      const foco = (c) => x.fila.querySelector(`[data-c="${c}"]`).focus();
      if (!x.nombre) { m.textContent = "Cada tipo necesita un nombre, por ejemplo «General» o «Niño»."; return foco("nombre"); }
      if (x.precio_cent == null || x.precio_cent > 100000) { m.textContent = `Pon el precio de «${x.nombre}» en euros, por ejemplo 10 o 3,50.`; return foco("precio"); }
      if (!x.cantidad || x.cantidad > 20000) { m.textContent = `Pon cuántas entradas de «${x.nombre}» quieres vender (de 1 a 20.000).`; return foco("cantidad"); }
    }
    $("entGuardar").disabled = true; m.className = "msg"; m.textContent = "Guardando…";
    try {
      const d = await rpcDatos("guardar_tipos_entrada", { p_negocio: h.negocio, p_evento: h.evento, p_tipos: tipos.map(({ fila, ...x }) => x) });
      if (hojaAbierta !== h) return;
      pintarHojaEntradas(d, false);
      aviso("Entradas guardadas. Durante el partido se venden en la «Taquilla», arriba.", "ok");
      $("entTipos").scrollIntoView({ block: "nearest" });
    } catch (e) { m.className = "msg error"; m.textContent = textoEntradas(e); }
    finally { $("entGuardar").disabled = false; }
  });

  async function ventaPuerta(x, btn) {
    const h = hojaAbierta; if (!h) return;
    btn.disabled = true;
    try {
      const r = await rpcDatos("venta_puerta", { p_negocio: h.negocio, p_tipo: x.id });
      if (navigator.vibrate) navigator.vibrate(35);
      aviso(`+1 ${x.nombre}: ${fmtNum(r.puerta)} vendida${r.puerta === 1 ? "" : "s"} en la puerta.`, "ok");
      await recargarHoja();
    } catch (e) { aviso(textoEntradas(e), "error"); btn.disabled = false; }
  }
  async function anularVentaPuerta(x, btn) {
    const h = hojaAbierta; if (!h) return;
    if (!confirm(`¿Deshacer la última entrada de «${x.nombre}» vendida en la puerta?`)) return;
    btn.disabled = true;
    try {
      await rpcDatos("anular_venta_puerta", { p_negocio: h.negocio, p_tipo: x.id });
      aviso(`Deshecha la última venta de ${x.nombre}.`, "ok");
      await recargarHoja();
    } catch (e) { aviso(textoEntradas(e), "error"); btn.disabled = false; }
  }
  $("entVerPlanes").addEventListener("click", () => verVista("plan"));

  // ── Resumen de la puerta: un evento o un día (entradas, hora punta, rechazos, modalidades, evolución) ──
  const MOTIVOS_PUERTA = [
    ["ya_entro", "Ya había entrado", "Puede ser una copia o una captura del carnet.", "aviso"],
    ["vencida", "Cuota vencida", "Socios que tienen que renovar.", ""],
    ["baja", "Carnet dado de baja", "", ""],
    ["no_es_socio", "No era un carnet de socio", "Una tarjeta de sellos o de regalo.", ""],
    ["no_encontrada", "Carnet no encontrado", "De otro negocio, borrado o un QR que no es de OnceMore.", ""],
    ["otra_zona", "Puerta equivocada", "Socios de otra zona que tenían que entrar por su puerta.", "aviso"]
  ];
  const diaMadridLargo = (iso) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
  const diaCorto = (iso) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short" }).format(new Date(iso)).replace(/\./g, "");
  const diaNumero = (iso) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "numeric" }).format(new Date(iso));
  const masUno = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function cerrarResumen() {
    const estaba = !$("resumenPuerta").hidden;
    resumenAbierto = null; $("resumenPuerta").hidden = true; $("resTip").hidden = true; $("eventosInicio").hidden = false;
    if (estaba) $("socios").scrollIntoView({ block: "start" });
  }
  // Pestañas del resumen: una cosa cada vez
  const pestanasRes = () => Array.from(document.querySelectorAll("#pestanasRes [role=tab]")).filter((b) => !b.hidden);
  function verPestanaRes(nombre, foco) {
    $("resTip").hidden = true;
    for (const b of document.querySelectorAll("#pestanasRes [role=tab]")) {
      const si = b.dataset.res === nombre;
      b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1;
      $(b.getAttribute("aria-controls")).hidden = !si;
      if (si && foco) b.focus();
    }
  }
  document.querySelectorAll("#pestanasRes [role=tab]").forEach((b) => {
    b.addEventListener("click", () => verPestanaRes(b.dataset.res));
    b.addEventListener("keydown", (ev) => {
      const todas = pestanasRes(), i = todas.indexOf(b);
      const paso = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      const destino = paso ? todas[(i + paso + todas.length) % todas.length] : ev.key === "Home" ? todas[0] : ev.key === "End" ? todas[todas.length - 1] : null;
      if (destino) { ev.preventDefault(); verPestanaRes(destino.dataset.res, true); }
    });
  });
  $("resCerrar").addEventListener("click", cerrarResumen);
  $("verPlanesPuerta").addEventListener("click", () => verVista("plan"));
  // Gimnasios: el socio puede entrar varias veces al día (mañana y tarde). Ajuste del dueño, por negocio
  $("puertaVarias").addEventListener("change", async (ev) => {
    const n = negocioPromo(), c = ev.target, activa = c.checked; if (!n) return;
    c.disabled = true; $("puertaVariasMsg").textContent = "";
    try {
      await rpcDatos("ajustar_puerta_varias_entradas", { p_negocio: n.id, p_activa: activa });
      n.puerta_varias_entradas = activa;
      $("puertaVariasMsg").textContent = activa
        ? "Activado: cada socio puede entrar las veces que quiera en el día. La puerta solo avisa si el mismo carnet pasa dos veces en menos de 30 minutos. Vuelve a abrir el modo puerta en los móviles de la entrada."
        : "Apagado: cada socio entra una vez al día (o una vez por evento).";
    } catch (e) { c.checked = !activa; $("puertaVariasMsg").textContent = MENSAJES[e.message] || "No se pudo guardar el ajuste: " + e.message; }
    finally { c.disabled = false; }
  });
  $("formDiaPuerta").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const d = $("diaPuerta").value || fechaInput(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > fechaInput(new Date())) { aviso("Elige un día de hoy hacia atrás.", "error"); $("diaPuerta").focus(); return; }
    abrirResumen({ dia: d });
  });
  async function abrirResumen(q) {
    const n = negocioPromo(); if (!n) return;
    const pedido = { negocio: n.id, evento: q.evento || null, dia: q.dia || null };
    resumenAbierto = pedido;
    const caja = $("resumenPuerta"), m = $("resMsg");
    $("eventosInicio").hidden = true; caja.hidden = false; $("resCuerpo").hidden = true; $("resTip").hidden = true;
    verPestanaRes("llegadas");
    $("resTitulo").textContent = "Resumen"; $("resSub").textContent = "";
    m.className = "msg"; m.textContent = "Cargando el resumen…"; m.hidden = false;
    caja.scrollIntoView({ block: "start" }); caja.focus({ preventScroll: true });
    try {
      const d = await rpcDatos("resumen_puerta", { p_negocio: n.id, p_evento: pedido.evento, p_dia: pedido.dia });
      if (resumenAbierto !== pedido) return;
      pintarResumen(d);
      m.textContent = ""; m.hidden = true;
      caja.scrollIntoView({ block: "start" });
    } catch (e) {
      if (resumenAbierto !== pedido) return;
      m.className = "msg error";
      m.textContent = e.message === "evento_no_encontrado" ? TEXTO_SOCIOS.evento_no_encontrado
        : e.message === "fecha_no_valida" ? "Elige un día de los últimos 400 días."
        : MENSAJES[e.message] || "No se pudo cargar el resumen. Vuelve a intentarlo.";
    }
  }
  function pintarResumen(d) {
    const p = d.periodo || {}, entradas = Number(d.entradas) || 0, socios = Number(d.socios) || 0;
    // Entradas de partido (taquilla, «+1» o talonario antiguo): cuentan como gente que ha entrado, aparte de los socios
    const conEntrada = Number(d.con_entrada) || 0, total = entradas + conEntrada;
    const esEvento = p.tipo === "evento";
    if (esEvento) {
      $("resTitulo").textContent = p.nombre;
      $("resSub").textContent = `${masUno(diaMadridLargo(p.empieza_en))} · ${horaMadrid(p.empieza_en)}${p.lugar ? ` · ${p.lugar}` : ""}${p.anulado ? " · anulado" : ""}`;
    } else {
      $("resTitulo").textContent = masUno(diaMadridLargo(p.dia + "T12:00:00Z"));
      $("resSub").textContent = "Todas las entradas de ese día, haya evento o no.";
    }
    // Cifras
    const pct = socios ? `${Math.round((entradas / socios) * 100)} % de ${fmtNum(socios)} socios` : "sin socios al día";
    $("resEntradas").textContent = fmtNum(total);
    $("resEntradasSub").textContent = conEntrada ? `${fmtNum(entradas)} ${entradas === 1 ? "socio" : "socios"} · ${fmtNum(conEntrada)} con entrada` : pct;
    $("resEntradasSub").title = socios ? `Socios: ${pct} al día en esa fecha` : "";
    // Caja de las entradas de partido (la taquilla no la recibe)
    const caja = $("resCaja"); caja.textContent = ""; caja.hidden = !conEntrada;
    if (conEntrada) {
      caja.append(Object.assign(document.createElement("span"), { textContent: `${fmtNum(conEntrada)} ${conEntrada === 1 ? "persona ha entrado" : "personas han entrado"} con entrada del partido${d.caja_cent != null ? ` · ${eurosCortos(d.caja_cent)} en caja` : ""}` }));
      if (esEvento && misNegocios.length && !$("navEntradas").hidden) {
        const b = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Ver las entradas" });
        b.onclick = () => { verVista("entradas"); abrirHojaEntradas({ id: p.id, nombre: p.nombre }); };
        caja.appendChild(b);
      }
    }
    $("resPrimera").textContent = fmtNum(d.primera_vez);
    const franjas = (d.franjas || []).map((f) => ({ t: Date.parse(f.t), s: Number(f.n) || 0, e: Number(f.e) || 0 })).map((f) => Object.assign(f, { n: f.s + f.e }));
    const punta = franjas.reduce((a, f) => (!a || f.n > a.n ? f : a), null);
    $("resPunta").textContent = punta ? horaMadrid(punta.t) : "—";
    $("resPuntaSub").textContent = punta ? `${fmtNum(punta.n)} en 15 min` : "nadie entró";
    $("resPuntaSub").title = punta ? `${fmtNum(punta.n)} ${punta.n === 1 ? "entrada" : "entradas"} de ${horaMadrid(punta.t)} a ${horaMadrid(punta.t + 15 * 60000)}` : "";
    const rech = d.rechazos || {};
    const totalNo = MOTIVOS_PUERTA.reduce((s, [k]) => s + (Number(rech[k]) || 0), 0);
    $("resNo").textContent = fmtNum(totalNo);
    // Llegadas cada 15 minutos: de la primera a la última franja con un margen, sin huecos
    const g = $("resFranjas"); g.textContent = "";
    const tabla = $("resTablaFranjas"); tabla.textContent = "";
    if (franjas.length) {
      const Q = 15 * 60000, porT = new Map(franjas.map((f) => [f.t, f]));
      let desde = franjas[0].t - Q, hasta = franjas[franjas.length - 1].t + Q;
      const inicio = esEvento ? Math.floor(Date.parse(p.empieza_en) / Q) * Q : null;
      if (inicio !== null) { desde = Math.min(desde, inicio - Q); hasta = Math.max(hasta, inicio); }
      while ((hasta - desde) / Q > 95) desde += Q;
      const cols = []; for (let t = desde; t <= hasta; t += Q) { const f = porT.get(t); cols.push({ t, n: f ? f.n : 0, s: f ? f.s : 0, e: f ? f.e : 0 }); }
      const max = Math.max(1, ...cols.map((c) => c.n));
      // Número encima de cada barra con gente si caben (unos 17 px por columna); si no, solo en la hora punta
      const todas = ($("resumenPuerta").clientWidth || 320) / cols.length >= 17;
      cols.forEach((c, i) => {
        const fin = horaMadrid(c.t + Q), ini = horaMadrid(c.t);
        const col = barra(g, c.n, max, `${ini}–${fin}: ${fmtNum(c.n)} ${c.n === 1 ? "entrada" : "entradas"}${c.e ? ` (${fmtNum(c.s)} ${c.s === 1 ? "socio" : "socios"}, ${fmtNum(c.e)} con entrada)` : ""}`);
        if (!c.n) col.classList.add("cero");
        if (punta && c.t === punta.t) { col.classList.add("destaca"); etiquetaValor(col, c.n, max); }
        else if (c.n && todas) etiquetaValor(col, c.n, max);
        // Hora debajo de cada hora en punto (y en la primera columna)
        const mins = Number(new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", minute: "2-digit" }).format(new Date(c.t)));
        const cada = cols.length > 40 ? 2 : 1, hora = Number(ini.slice(0, 2));
        if (mins === 0 && hora % cada === 0) col.appendChild(Object.assign(document.createElement("small"), { textContent: ini }));
        if (c.n) tabla.appendChild(filaTabla(`${ini}–${fin}`, c.n));
        if (inicio !== null && c.t === inicio) {
          const marca = Object.assign(document.createElement("span"), { className: "inicio" });
          marca.style.left = `${(i / cols.length) * 100}%`;
          if (i / cols.length > 0.7) marca.classList.add("fin");
          marca.appendChild(Object.assign(document.createElement("span"), { textContent: `empieza ${horaMadrid(p.empieza_en)}` }));
          g.appendChild(marca);
        }
      });
    } else {
      g.appendChild(Object.assign(document.createElement("p"), { className: "res-nota", textContent: "Todavía no ha entrado nadie." }));
    }
    g.hidden = false;
    // Motivos
    const ul = $("resMotivos"); ul.textContent = "";
    MOTIVOS_PUERTA.forEach(([k, titulo, expl, tipo]) => {
      const v = Number(rech[k]) || 0; if (!v) return;
      const li = document.createElement("li"); if (tipo) li.className = tipo;
      li.append(Object.assign(document.createElement("strong"), { textContent: titulo }), Object.assign(document.createElement("b"), { textContent: fmtNum(v) }));
      if (expl) li.appendChild(Object.assign(document.createElement("span"), { textContent: expl }));
      ul.appendChild(li);
    });
    if (!totalNo) ul.appendChild(Object.assign(document.createElement("li"), { className: "vacio", textContent: "Ningún carnet rechazado." }));
    // Modalidades (solo si hay más de una)
    const mods = d.modalidades || [], um = $("resModalidades"); um.textContent = "";
    $("tabResModalidad").hidden = mods.length < 2;
    const maxM = Math.max(1, ...mods.map((x) => Number(x.n)));
    mods.forEach((x) => {
      const li = document.createElement("li"), pista = Object.assign(document.createElement("span"), { className: "pista" }), i = document.createElement("i");
      i.style.width = `${(Number(x.n) / maxM) * 100}%`; pista.appendChild(i);
      li.append(Object.assign(document.createElement("span"), { textContent: x.modalidad }), Object.assign(document.createElement("b"), { textContent: fmtNum(x.n) }), pista);
      um.appendChild(li);
    });
    // Evolución: eventos anteriores o los últimos 14 días
    const evo = d.evolucion || [], ge = $("resEvolucion"), te = $("resTablaEvo"); ge.textContent = ""; te.textContent = "";
    $("resEvoTitulo").textContent = esEvento ? "Este evento y los anteriores" : "Los últimos 14 días";
    $("resTablaEvoCol").textContent = esEvento ? "Evento" : "Día";
    evo.forEach((x) => { x.n = (Number(x.n) || 0) + (Number(x.e) || 0); });   // socios + entradas de partido
    const maxE = Math.max(1, ...evo.map((x) => Number(x.n)));
    evo.forEach((x, i) => {
      const nombre = esEvento ? `${x.nombre} (${diaCorto(x.cuando)})` : masUno(diaMadridLargo(x.cuando + "T12:00:00Z"));
      const col = barra(ge, Number(x.n), maxE, `${nombre}: ${fmtNum(x.n)} ${Number(x.n) === 1 ? "entrada" : "entradas"}`);
      if (x.actual) col.classList.add("activa");
      if (!Number(x.n)) col.classList.add("cero");
      if (esEvento || x.actual || evo.length <= 7) etiquetaValor(col, Number(x.n), maxE);
      const etiqueta = esEvento ? diaNumero(x.cuando) : String(Number(String(x.cuando).slice(8, 10)));
      if (esEvento || i % 2 === evo.length % 2 || x.actual) col.appendChild(Object.assign(document.createElement("small"), { textContent: x.actual && esEvento ? "este" : etiqueta }));
      te.appendChild(filaTabla(nombre, Number(x.n)));
    });
    $("resCuerpo").hidden = false;
  }
  function barra(g, n, max, texto) {
    const col = Object.assign(document.createElement("div"), { className: "col" });
    col.setAttribute("role", "img"); col.setAttribute("aria-label", texto); col.dataset.tip = texto;
    const i = document.createElement("i"); i.style.height = `${(n / max) * 100}%`;
    col.appendChild(i); g.appendChild(col);
    return col;
  }
  function etiquetaValor(col, n, max) {
    const b = Object.assign(document.createElement("b"), { textContent: fmtNum(n) });
    b.setAttribute("aria-hidden", "true");
    b.style.bottom = `calc(${(n / max) * 100}% + 3px)`;
    col.appendChild(b);
  }
  function filaTabla(a, b) {
    const tr = document.createElement("tr");
    tr.append(Object.assign(document.createElement("td"), { textContent: a }), Object.assign(document.createElement("td"), { textContent: fmtNum(b) }));
    return tr;
  }
  // Ventanita con el dato al pasar el dedo o el ratón por una barra
  function verTip(ev) {
    const col = ev.target.closest && ev.target.closest(".grafica .col"), tip = $("resTip");
    if (!col) { tip.hidden = true; return; }
    const caja = $("resumenPuerta").getBoundingClientRect(), r = col.getBoundingClientRect();
    tip.textContent = col.dataset.tip; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(6, Math.min(caja.width - w - 6, r.left - caja.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${Math.max(6, r.top - caja.top + r.height - (r.height * (parseFloat(col.firstChild.style.height) || 0)) / 100 - h - 8)}px`;
  }
  $("resumenPuerta").addEventListener("pointermove", verTip);
  $("resumenPuerta").addEventListener("pointerdown", verTip);
  $("resumenPuerta").addEventListener("pointerleave", () => { $("resTip").hidden = true; });

  // ── Bienvenida con sello ──
  function bienvenida() {
    const b = $("bienvenida");
    $("saludoTitulo").textContent = "¡Bienvenido!";
    $("saludoTexto").textContent = nombresNegocio ? `Panel de ${nombresNegocio}` : "Listo para sellar";
    b.hidden = true; void b.offsetWidth; b.hidden = false;
    if (navigator.vibrate) setTimeout(() => navigator.vibrate(35), 480);
    setTimeout(() => { b.hidden = true; }, 2400);
  }

  let corteTimer;
  function animarCorte(serie, data) {
    const capa = $("corte"), n = colores[serie] || {};
    // Matasellos: negocio arriba, fecha y hora abajo
    const ahora = new Date(), nombreN = (n.nombre || nombresNegocio || "OnceMore").toUpperCase();
    $("matNegocio").textContent = nombreN.length > 18 ? nombreN.slice(0, 17) + "…" : nombreN;
    $("matFecha").textContent = ahora.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", "").toUpperCase() + " · " + ahora.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    $("sobreNombre").textContent = data.cliente || "";
    $("sobreNegocio").textContent = n.nombre || nombresNegocio || "";
    setTimeout(() => { try { navigator.vibrate && navigator.vibrate(35); } catch {} }, 500);
    const bono = data.tipo === "bono", u = data.unidad_plural || "";
    $("corteTitulo").textContent = bono ? (data.quedan === 0 ? "Bono terminado" : "¡Sesión registrada!") : data.quedan === 0 ? "¡Premio conseguido!" : `¡Sellado! ${data.sellos}/${data.visitas_para_premio}`;
    $("corteTexto").textContent = bono
      ? (data.quedan === 0 ? `A ${data.cliente} ya no le quedan ${u}` : `A ${data.cliente} le quedan ${data.quedan} ${u}`)
      : data.quedan === 0 ? `${data.cliente} ya puede canjearlo` : `A ${data.cliente} le quedan ${data.quedan}`;
    capa.hidden = true; void capa.offsetWidth; // reinicia la animación
    capa.hidden = false;
    clearTimeout(corteTimer); corteTimer = setTimeout(() => { capa.hidden = true; }, 2900);
  }

  // ── Tarjeta abierta desde el QR (?t=serie) ──
  const serieDeTexto = (texto) => {
    let v = texto.trim();
    try { const u = new URL(v); v = u.searchParams.get("t") || ""; } catch {}
    v = v.toLowerCase();
    return /^[0-9a-f]{16,64}$/.test(v) ? v : null;
  };
  // Entrada de partido: https://www.oncemore.es/entrada.html?c=<12 hex>
  const codigoEntradaDeTexto = (texto) => {
    try { const u = new URL(texto.trim()); if (!/\/entrada(\.html)?$/.test(u.pathname)) return null; const c = (u.searchParams.get("c") || "").toLowerCase(); return /^[0-9a-f]{12}$/.test(c) ? c : null; }
    catch { return null; }
  };
  let pendiente = serieDeTexto(new URLSearchParams(location.search).get("t") || "");
  if (pendiente) history.replaceState(null, "", location.pathname);
  function abrirPendiente() {
    if (document.body.classList.contains("eligiendo")) return;   // se abre al elegir el negocio
    if (esTaquilla()) { pendiente = null; return; }
    if (pendiente && sesion && sesionOk) { const s = pendiente; pendiente = null; mostrarFicha(s, { escaneada: true }); }
    else if (pendiente) $("loginMsg").textContent = "Entra para sellar la tarjeta que has escaneado.";
  }

  // ── Escáner de QR ──
  let flujo = null, buscando = false;
  function cargarJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = "vendor/jsqr-1.4.0.js";
      s.onload = ok; s.onerror = () => ko(new Error("no se pudo cargar el lector de QR"));
      document.head.appendChild(s);
    });
  }
  // Lector de QR: BarcodeDetector si el navegador lo tiene; si no, jsQR. Devuelve leer(video) → texto o null.
  async function crearLectorQR() {
    let detector = null;
    if ("BarcodeDetector" in window) {
      try { if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code")) detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch {}
    }
    if (detector) return async (v) => { try { const r = await detector.detect(v); return r.length ? r[0].rawValue : null; } catch { return null; } };
    await cargarJsQR();
    const lienzo = document.createElement("canvas"), ctx = lienzo.getContext("2d", { willReadFrequently: true });
    return async (v) => {
      const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
      lienzo.width = w; lienzo.height = h; ctx.drawImage(v, 0, 0, w, h);
      const r = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
      return r ? r.data : null;
    };
  }
  const errorCamara = (e) => e.name === "NotAllowedError"
    ? "No hay permiso para usar la cámara. Actívalo en los ajustes del navegador para esta página."
    : e.name === "NotFoundError" ? "Este dispositivo no tiene cámara." : "No se pudo abrir la cámara: " + e.message;
  async function abrirEscaner() {
    $("ficha").hidden = true;
    $("escaner").hidden = false; $("escanerMsg").textContent = "Abriendo la cámara…";
    try {
      const leerQR = await crearLectorQR();
      flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      const v = $("video"); v.srcObject = flujo; await v.play();
      $("escanerMsg").textContent = "Apunta al QR de la tarjeta del cliente";
      buscando = true;
      const paso = async () => {
        if (!buscando) return;
        if (v.readyState >= 2 && v.videoWidth) {
          const texto = await leerQR(v);
          if (texto) {
            const serie = serieDeTexto(texto);
            if (serie) { cerrarEscaner(); if (navigator.vibrate) navigator.vibrate(60); mostrarFicha(serie, { escaneada: true }); return; }
            $("escanerMsg").textContent = "Ese QR no es una tarjeta de sellos. Prueba con el de la tarjeta del cliente.";
          }
        }
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    } catch (e) {
      $("escanerMsg").textContent = errorCamara(e);
    }
  }
  function cerrarEscaner() {
    buscando = false;
    if (flujo) flujo.getTracks().forEach((t) => t.stop());
    flujo = null; $("video").srcObject = null; $("escaner").hidden = true;
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && flujo) cerrarEscaner(); });

  // ── Modo puerta (carnets de socio) ──
  // La cámara se queda abierta: cada carnet escaneado registra la entrada con una sola petición y la
  // pantalla entera se pone verde (adelante), ámbar (ya ha entrado hoy) o roja (no puede pasar).
  // La puerta es de un negocio (si trabajas en varios, se elige al abrir).
  // Si se cae la red, valida con la lista de socios descargada al abrir y guarda las entradas en este
  // móvil para subirlas en cuanto vuelva la conexión. En el móvil solo se guarda el código del carnet,
  // la hora, el número de socio y hasta cuándo está al día: nunca los nombres.
  const CLAVE_PUERTA = "oncemore-puerta-pendientes", CLAVE_PUERTA_NEGOCIO = "oncemore-puerta-negocio", CLAVE_PUERTA_LISTA = "oncemore-puerta-lista", CLAVE_PUERTA_ZONA = "oncemore-puerta-zona";
  let puerta = null, haySocios = false, sincronizando = false;
  // Fecha (AAAA-MM-DD) en Madrid, montada por partes: no depende de cómo formatee cada navegador
  const diaMadrid = (d) => {
    const p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(d || new Date()).forEach((x) => { p[x.type] = x.value; });
    return `${p.year}-${p.month}-${p.day}`;
  };
  // Con un partido o evento en curso (de 6 h antes a 6 h después de su hora), cada socio entra una vez
  // en ese evento; sin evento, una vez al día. «Periodo» es eso: el evento en curso o el día.
  const eventoActivo = () => { const e = puerta && puerta.evento, t = Date.now(); return e && Date.parse(e.desde) <= t && t <= Date.parse(e.hasta) ? e : null; };
  // En eventos y ocio el día va de 8:00 a 8:00: a las 2 de la madrugada sigue siendo la noche anterior
  const diaPuerta = (d = new Date()) => puerta && esOcio(puerta.negocio) ? diaMadrid(new Date(d.getTime() - 8 * 3600e3)) : diaMadrid(d);
  const clavePeriodo = () => { const e = eventoActivo(); return e ? `e${e.id}` : diaPuerta(); };
  // ¿Cuenta esta entrada en el periodo actual? Las de un evento solo cuentan en ese evento; la entrada
  // del día solo cuenta las que no eran de ningún evento (así un evento anulado no bloquea el resto del día).
  // «ev» es el evento de la entrada: un número, null (sin evento) o undefined (entradas antiguas: se mira la hora).
  const mismoPeriodo = (iso, ev) => {
    const e = eventoActivo(), t = Date.parse(iso);
    if (e) return ev !== undefined ? ev === e.id : Date.parse(e.desde) <= t && t <= Date.parse(e.hasta);
    return !ev && diaPuerta(new Date(iso)) === diaPuerta();
  };
  // «sáb 19 dic, 21:00» (hora de Madrid)
  const cuandoEvento = (iso) => {
    const d = new Date(iso);
    const dia = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "short", day: "numeric", month: "short" }).format(d).replace(/[.,]/g, "");
    return `${dia}, ${new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(d)}`;
  };
  const horaMadrid = (iso) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const usuarioActual = () => { try { return JSON.parse(atob(sesion.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || null; } catch { return null; } };
  const leerLocal = (clave, defecto) => { try { const v = JSON.parse(localStorage.getItem(clave) || "null"); return v == null ? defecto : v; } catch { return defecto; } };
  const guardarLocal = (clave, valor) => { try { if (valor == null) localStorage.removeItem(clave); else localStorage.setItem(clave, JSON.stringify(valor)); } catch {} };

  // ── Taquilla: venta con número y entrada impresa con QR ─────────────────
  // Se vende para el partido en curso. La entrada lleva el número (4 cifras) y un QR con ese número y el partido;
  // en la puerta se escanea (o se teclea el número) y entra el grupo entero. OnceMore no cobra: el club cobra como siempre.
  const taq = { datos: null, negocio: null, marcado: new Map(), ultima: null, tab: null, donde: "admin" };
  // Pestañas de Entradas (solo administrador): «Taquilla» o «Partidos y caja»
  function elegirTabEntradas(cual, elegida) {
    if (elegida) taq.tab = cual;
    const v = $("vistaEntradas"); v.dataset.tab = cual;
    for (const b of document.querySelectorAll("#subEntradas [role=tab]")) { const si = b.dataset.tab === cual; b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1; }
  }
  function ajustarTabsEntradas() {
    const hay = !$("taqVenta").hidden && $("taqVenta").parentElement === $("vistaEntradas");
    $("subEntradas").hidden = !hay;
    if (!hay) return elegirTabEntradas("partidos");
    elegirTabEntradas(taq.tab || (hojaAbierta || !taq.datos ? "partidos" : "taq"));
  }
  for (const b of document.querySelectorAll("#subEntradas [role=tab]")) {
    b.addEventListener("click", () => elegirTabEntradas(b.dataset.tab, true));
    b.addEventListener("keydown", (ev) => { if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return; const o = b.dataset.tab === "taq" ? "partidos" : "taq"; elegirTabEntradas(o, true); document.querySelector(`#subEntradas [data-tab="${o}"]`).focus(); ev.preventDefault(); });
  }
  $("taqVRecargar").addEventListener("click", async () => {
    const b = $("taqVRecargar"); if (b.disabled || !taq.negocio) return; b.disabled = true;
    try { await cargarTaquilla(taq.negocio, taq.donde); } finally { b.disabled = false; }
  });
  const TEXTO_TAQUILLA = {
    otro_evento: "El partido ya no está en curso. Recarga la página.",
    sin_cupo: "No quedan tantas entradas de ese tipo.",
    demasiadas_entradas: "Como mucho 50 entradas en una misma venta.",
    sin_numeros: "No quedan números libres para este partido.",
    venta_usada: "No se puede anular: ya han entrado con esa entrada.",
    anular_solo_admin: "Pasados 30 minutos, solo el administrador del club puede anularla.",
    venta_anulada: "Esa venta ya estaba anulada.",
    venta_no_encontrada: "No se encuentra esa venta.",
  };
  const textoTaquilla = (e) => TEXTO_TAQUILLA[e && e.message] || textoEntradas(e);
  const papelTicket = () => (String(leerLocal("punch-papel-ticket", "80")) === "58" ? "58" : "80");
  const urlEntradaTaquilla = (codigo, evento) => `https://www.oncemore.es/entrada.html?v=${codigo}&e=${evento}`;
  // Ticket de taquilla en el QR: https://www.oncemore.es/entrada.html?v=<4 cifras>&e=<partido>
  const ventaDeTexto = (texto) => {
    try {
      const u = new URL(texto.trim()); if (!/\/entrada(\.html)?$/.test(u.pathname)) return null;
      const v = u.searchParams.get("v") || "", e = u.searchParams.get("e") || "";
      return /^(\d{4}|\d{6})$/.test(v) && /^\d{1,18}$/.test(e) ? { codigo: v, evento: Number(e) } : null;
    } catch { return null; }
  };

  // donde: "admin" (arriba de la sección Entradas) o "taquilla" (pantalla de la cuenta de taquilla); sin él, solo recarga
  // Sin partido a la venta (o sin red): la taquilla se queda con un aviso y el botón de actualizar
  function taquillaVacia(texto, error) {
    taq.datos = null; $("taqVEvento").textContent = ""; $("taqVCuerpo").hidden = true;
    const p = $("taqVVacio"); p.hidden = false; p.textContent = texto; p.className = error ? "msg error" : "ayuda";
  }
  async function cargarTaquilla(n, donde) {
    const s = $("taqVenta");
    if (donde) taq.donde = donde;
    if (donde === "admin") $("vistaEntradas").insertBefore(s, $("entradas"));
    else if (donde === "taquilla") $("vistaTaquilla").appendChild(s);
    if (!n || !planConEntradas(n)) { s.hidden = true; taq.datos = null; ajustarTabsEntradas(); return; }
    taq.negocio = n;
    try {
      const d = await rpcDatos("taquilla_hoy", { p_negocio: n.id });
      if (negocioActivoId && negocioActivoId !== n.id) return;
      s.hidden = false;
      if (!d.evento) taquillaVacia("Ahora no hay ningún partido a la venta. La taquilla se abre sola 6 horas antes de cada partido que tenga entradas.");
      else if (!d.tipos.length) taquillaVacia(`«${d.evento.nombre}» no tiene entradas preparadas. Ponlas en «Partidos y caja» y pulsa actualizar.`);
      else {
        if (!taq.datos || taq.datos.evento.id !== d.evento.id) { taq.marcado.clear(); taq.ultima = null; }
        taq.datos = d; $("taqVVacio").hidden = true; $("taqVCuerpo").hidden = false;
        pintarVentaTaquilla();
      }
    } catch (e) {
      s.hidden = false;
      const t = e.message === "red" ? "Sin conexión: la taquilla necesita internet para vender. Pulsa actualizar cuando vuelva." : textoTaquilla(e);
      if (!taq.datos) taquillaVacia(t, true);
      else { $("taqVMsg").className = "msg error"; $("taqVMsg").textContent = t; }
    }
    ajustarTabsEntradas();
  }
  function pintarVentaTaquilla() {
    const d = taq.datos; if (!d) return;
    $("taqVEvento").textContent = $("taqVEvento").title = `${d.evento.nombre} · ${horaMadrid(d.evento.empieza_en)}`;
    const ul = $("taqVTipos"); ul.textContent = "";
    let personas = 0, importe = 0;
    for (const t of d.tipos) {
      const k = taq.marcado.get(t.id) || 0, quedan = Number(t.quedan) || 0, etiqueta = [t.nombre, t.zona].filter(Boolean).join(" · ");
      personas += k; importe += k * t.precio_cent;
      const li = document.createElement("li"); if (k) li.className = "marcado";
      const nom = Object.assign(document.createElement("span"), { className: "t-nom" });
      nom.append(Object.assign(document.createElement("b"), { textContent: etiqueta }),
        Object.assign(document.createElement("span"), { textContent: `${eurosCortos(t.precio_cent)} · ${quedan ? `quedan ${fmtNum(quedan)}` : "agotadas"}` }));
      const paso = Object.assign(document.createElement("span"), { className: "taq-paso" });
      const menos = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "−", disabled: !k });
      const mas = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "+", disabled: k >= quedan || personas >= 50 });
      menos.setAttribute("aria-label", `Una ${etiqueta} menos`); mas.setAttribute("aria-label", `Una ${etiqueta} más`);
      const out = Object.assign(document.createElement("output"), { textContent: String(k) }); out.setAttribute("aria-label", `${k} de ${etiqueta}`);
      menos.onclick = () => cambiarTaquilla(t.id, -1, "menos"); mas.onclick = () => cambiarTaquilla(t.id, 1, "mas");
      menos.dataset.tipo = mas.dataset.tipo = t.id; menos.dataset.lado = "menos"; mas.dataset.lado = "mas";
      paso.append(menos, out, mas); li.append(nom, paso); ul.appendChild(li);
    }
    $("taqVTotal").textContent = personas ? `${fmtNum(personas)} ${personas === 1 ? "entrada" : "entradas"} · ${euros(importe)}` : "Nada marcado";
    $("taqVVender").disabled = !personas; $("taqVBorrar").hidden = !personas;
    const u = taq.ultima; $("taqVUltima").hidden = !u;
    if (u) {
      $("taqVNum").textContent = u.codigo;
      $("taqVUltimaTxt").textContent = `${u.resumen} · ${euros(u.total_cent)} · ${u.personas === 1 ? "entra 1 persona" : `entran ${u.personas} personas`}`;
    }
    // Ventas del partido (la cuenta de taquilla solo ve las suyas)
    const c = d.caja || {};
    $("taqVCaja").textContent = `${d.todas ? "" : "Tuyas: "}${fmtNum(c.ventas || 0)} · ${euros(c.total_cent || 0)}`;
    const lista = $("taqVLista"); lista.textContent = "";
    if (!d.ventas.length) lista.appendChild(Object.assign(document.createElement("li"), { className: "vacio", textContent: "Todavía no hay ventas." }));
    for (const v of d.ventas) {
      const li = document.createElement("li"); if (v.anulada) li.className = "anulada";
      const txt = Object.assign(document.createElement("span"), { className: "v-txt" });
      const estado = v.anulada ? "anulada" : v.entraron >= v.personas ? `entró a las ${horaMadrid(v.entrada_en)}`
        : v.entraron ? `han entrado ${v.entraron} de ${v.personas}` : "sin usar";
      txt.append(Object.assign(document.createElement("span"), { textContent: v.resumen }),
        Object.assign(document.createElement("small"), { textContent: `${horaMadrid(v.creado_en)} · ${euros(v.total_cent)} · ${estado}` }));
      const acc = Object.assign(document.createElement("span"), { className: "v-acc" });
      if (!v.anulada && !v.entraron) {
        const r = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "Imprimir" });
        r.setAttribute("aria-label", `Volver a imprimir la entrada ${v.codigo}`); r.onclick = () => imprimirTicket(v);
        acc.appendChild(r);
        if (d.todas || (v.mia && Date.now() - Date.parse(v.creado_en) < 30 * 60000)) {
          const a = Object.assign(document.createElement("button"), { type: "button", className: "btn peligro", textContent: "Anular" });
          a.setAttribute("aria-label", `Anular la venta ${v.codigo}`); a.onclick = () => anularVentaTaquilla(v, a);
          acc.appendChild(a);
        }
      }
      li.append(Object.assign(document.createElement("b"), { textContent: v.codigo }), txt, acc);
      lista.appendChild(li);
    }
  }
  function cambiarTaquilla(tipo, delta, lado) {
    const t = taq.datos && taq.datos.tipos.find((x) => x.id === tipo); if (!t) return;
    const k = Math.max(0, Math.min(Number(t.quedan) || 0, (taq.marcado.get(tipo) || 0) + delta));
    if (k) taq.marcado.set(tipo, k); else taq.marcado.delete(tipo);
    $("taqVMsg").textContent = "";
    pintarVentaTaquilla();
    // El foco se queda en el mismo botón (o en el otro si este se ha desactivado)
    const b = $("taqVTipos").querySelector(`button[data-tipo="${tipo}"][data-lado="${lado}"]`);
    const otro = $("taqVTipos").querySelector(`button[data-tipo="${tipo}"][data-lado="${lado === "mas" ? "menos" : "mas"}"]`);
    ((b && !b.disabled) ? b : otro || $("taqVVender")).focus();
  }
  $("taqVBorrar").addEventListener("click", () => { taq.marcado.clear(); $("taqVMsg").textContent = ""; pintarVentaTaquilla(); $("taqVTipos").querySelector("button:not([disabled])")?.focus(); });
  $("taqVVender").addEventListener("click", async () => {
    const d = taq.datos, n = taq.negocio; if (!d || !n) return;
    const lineas = Array.from(taq.marcado, ([tipo, k]) => ({ tipo, n: k })).filter((x) => x.n > 0);
    if (!lineas.length) return;
    const b = $("taqVVender"), m = $("taqVMsg");
    b.disabled = true; m.className = "msg"; m.textContent = "Preparando la entrada…";
    try {
      const [v] = await Promise.all([rpcDatos("vender_taquilla", { p_negocio: n.id, p_evento: d.evento.id, p_lineas: lineas }), cargarQRLib()]);
      taq.marcado.clear(); taq.ultima = v; m.textContent = "";
      pintarVentaTaquilla();
      await imprimirTicket(v);
      cargarTaquilla(n);
    } catch (e) {
      m.className = "msg error"; m.textContent = e.message === "red" ? "Sin conexión: no se ha vendido. Vuelve a intentarlo." : textoTaquilla(e);
      b.disabled = false;
      if (e.message === "sin_cupo") cargarTaquilla(n);
    }
  });
  $("taqVReimprimir").addEventListener("click", () => { if (taq.ultima) imprimirTicket(taq.ultima); });
  $("taqVPapel").value = papelTicket();
  $("taqVPapel").addEventListener("change", (e) => guardarLocal("punch-papel-ticket", e.target.value));
  async function anularVentaTaquilla(v, boton) {
    const n = taq.negocio; if (!n) return;
    if (!confirm(`¿Anular la venta ${v.codigo} (${v.resumen})? La entrada impresa dejará de valer en la puerta.`)) return;
    boton.disabled = true;
    try {
      await rpcDatos("anular_venta_taquilla", { p_negocio: n.id, p_venta: v.id });
      if (taq.ultima && taq.ultima.id === v.id) taq.ultima = null;
      $("taqVMsg").className = "msg ok"; $("taqVMsg").textContent = `Venta ${v.codigo} anulada.`;
      await cargarTaquilla(n);
    } catch (e) { boton.disabled = false; $("taqVMsg").className = "msg error"; $("taqVMsg").textContent = textoTaquilla(e); }
  }
  // Recarga la lista cada minuto mientras se ve (para ver qué ventas han entrado ya)
  setInterval(() => { if (taq.negocio && !$("taqVenta").hidden && !document.hidden && $("taqVenta").offsetParent) cargarTaquilla(taq.negocio); }, 60000);

  // Entrada impresa para la impresora de tickets (térmica de 80 o 58 mm): se imprime con el diálogo del navegador
  async function imprimirTicket(v) {
    const d = taq.datos, n = taq.negocio; if (!d || !n) return;
    await cargarQRLib();
    const papel = papelTicket(), caja = $("ticketImpresion"); caja.textContent = "";
    const t = Object.assign(document.createElement("div"), { className: `ticket p${papel}` });
    const ev = d.evento;
    t.append(Object.assign(document.createElement("h1"), { textContent: n.nombre }),
      Object.assign(document.createElement("p"), { className: "t-ev", textContent: `${ev.nombre}\n${masUno(diaMadridLargo(ev.empieza_en))} · ${horaMadrid(ev.empieza_en)}${ev.lugar ? ` · ${ev.lugar}` : ""}` }),
      Object.assign(document.createElement("p"), { className: "t-tit", textContent: "ENTRADA" }));
    t.querySelector(".t-ev").style.whiteSpace = "pre-line";
    const tabla = document.createElement("table");
    const fila = (a, b, clase) => { const tr = tabla.insertRow(); if (clase) tr.className = clase; tr.insertCell().textContent = a; tr.insertCell().textContent = b; };
    for (const l of v.lineas || []) fila(`${l.n} × ${[l.nombre, l.zona].filter(Boolean).join(" ")}`, euros(l.n * l.precio_cent));
    if (!(v.lineas || []).length) fila(v.resumen, "");
    fila("Total", euros(v.total_cent), "t-tot");
    const qr = qrcode(0, "M"); qr.addData(urlEntradaTaquilla(v.codigo, ev.id)); qr.make();
    const img = Object.assign(document.createElement("img"), { src: qr.createDataURL(8, 0), alt: "" });
    t.append(tabla, img,
      Object.assign(document.createElement("p"), { className: "t-num", textContent: v.codigo }),
      Object.assign(document.createElement("p"), { className: "t-pers", textContent: `${v.personas === 1 ? "Entra 1 persona" : `Entran ${v.personas} personas`}. Vale solo para este partido.` }),
      Object.assign(document.createElement("p"), { className: "t-pie", textContent: `Vendida a las ${horaMadrid(v.creado_en)} · Justificante de acceso, no es factura.` }));
    caja.appendChild(t);
    try { await img.decode(); } catch {}
    document.body.classList.add("imprimiendo-ticket");
    const quitar = () => document.body.classList.remove("imprimiendo-ticket");
    window.addEventListener("afterprint", quitar, { once: true });
    window.print();
    setTimeout(quitar, 1500);
  }
  // Cola de entradas sin subir: [{ serie, cuando, negocio, usuario }]
  const pendientesPuerta = () => { const p = leerLocal(CLAVE_PUERTA, []); return Array.isArray(p) ? p : []; };
  const guardarPendientes = (p) => guardarLocal(CLAVE_PUERTA, p.length ? p : null);
  const misPendientes = () => { const u = usuarioActual(); return pendientesPuerta().filter((x) => x.usuario === u); };

  async function comprobarBotonPuerta() {
    if (!haySocios && !negocioActivoId) haySocios = !!leerLocal(CLAVE_PUERTA_NEGOCIO, null);   // aún sin elegir negocio (o sin red)
    else if (!haySocios) {
      try { haySocios = (await leer(`tarjetas?select=serie&clase=eq.socio&baja_en=is.null${filtroNegocio()}&limit=1`)).length > 0; }
      catch { haySocios = !!leerLocal(CLAVE_PUERTA_NEGOCIO, null); }   // sin red: si ya se usó aquí, se puede abrir
    }
    $("btnPuerta").hidden = !haySocios || !funcionesTodas.includes("socios");
    unBotonSocios();
  }
  // Solo carnets de socio (con o sin avisos) y con la puerta en su plan: «Escanear tarjeta» sobra (la ficha se abre desde la lista),
  // así que queda un único botón principal, el de la puerta. Con sellos o regalos se necesitan los dos.
  function unBotonSocios() {
    const activo = todosNegocios.find((n) => n.id === negocioActivoId);
    const solo = !$("btnPuerta").hidden && funcionesTodas.every((f) => f === "socios" || f === "promociones") && (!activo || planConPuerta(activo));
    $("btnEscanear").hidden = solo;
    $("btnPuerta").classList.toggle("principal", solo);
    if (solo) document.querySelector(".escanear p").textContent = "Abre el modo puerta y escanea el carnet de cada socio al entrar. Para ver o renovar a un socio, búscalo en la lista.";
  }

  // Llamada a la base de datos con tiempo máximo. "red": sin conexión o no contesta a tiempo.
  // Con el token caducado (401) renueva la sesión una vez y repite.
  async function rpcPuerta(fn, args, ms, repetida) {
    await asegurarSesion();
    if (!sesion) throw new Error("sin_sesion");
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const reloj = ctl ? setTimeout(() => ctl.abort(), ms || 4000) : 0;
    let r;
    try {
      r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: Object.assign({}, cabeceras(), { "content-type": "application/json" }), body: JSON.stringify(args), signal: ctl ? ctl.signal : undefined });
    } catch { throw new Error("red"); }
    finally { clearTimeout(reloj); }
    if (r.status === 401) {
      if (!repetida) { const ok = await renovar(); if (ok) return rpcPuerta(fn, args, ms, true); if (ok === null) throw new Error("red"); }
      throw new Error("sin_sesion");
    }
    if (r.status >= 500 || r.status === 429) throw new Error("red");
    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Error((d && d.message) || `HTTP ${r.status}`);
    return d;
  }

  function pintarPuertaEstado() {
    if (!puerta) return;
    $("puerta").classList.toggle("sin-plan", !!puerta.sinPlan);
    const n = misPendientes().length + miColaBarra().length, red = $("puertaRed");
    const aviso = puerta.sinSesion ? "Sesión caducada" : puerta.pagoPendiente ? "Pago pendiente" : "";
    red.classList.toggle("sin-red", !!aviso || !puerta.enLinea || n > 0);
    red.textContent = aviso || (puerta.enLinea ? (n ? `Subiendo ${n} ${puerta.modoBarra ? (n === 1 ? "copa" : "copas") : (n === 1 ? "entrada" : "entradas")}…` : "En línea") : `Sin conexión${n ? ` · ${n} pendiente${n === 1 ? "" : "s"}` : ""}`);
    const ev = eventoActivo();
    $("puertaCuenta").textContent = `${puerta.hoy} entrada${puerta.hoy === 1 ? "" : "s"} ${ev ? "en este evento" : "hoy"}`;
    pintarZonaPuerta(); pintarModoPuerta();
  }
  // Franja con la regla que se aplica ahora: una entrada por evento o una por día (y cuándo abre el próximo)
  function pintarModoPuerta() {
    const m = $("puertaModo"); if (!puerta) return;
    const ev = eventoActivo(); m.textContent = ""; m.classList.toggle("evento", !!ev);
    if (puerta.sinPlan || !puerta.negocio || !puerta.lista || !puerta.lista.size) { m.hidden = true; return; }
    m.hidden = false;
    if (ev) {
      m.append(Object.assign(document.createElement("b"), { textContent: `Evento: ${ev.nombre}` }),
        Object.assign(document.createElement("small"), { textContent: `${cuandoEvento(ev.empieza_en)} · ${puerta.entradas && puerta.entradas.size ? "cada carnet y cada entrada pasan una vez" : "una entrada por socio en este evento"}${zonaPuerta() ? ` · puerta de ${zonaPuerta()}` : ""}` }));
      return;
    }
    m.append(Object.assign(document.createElement("b"), { textContent: "Sin evento ahora: una entrada por socio y día" }));
    const px = puerta.proximo && Date.parse(puerta.proximo.empieza_en) > Date.now() ? puerta.proximo : null;
    if (px) {
      const abre = new Date(Date.parse(px.empieza_en) - 6 * 3600 * 1000).toISOString();
      m.append(Object.assign(document.createElement("small"), { textContent: `Próximo: ${px.nombre} · la puerta lo cuenta desde el ${cuandoEvento(abre)}` }));
    }
  }
  const textoPuerta = (t) => { if (puerta && !puerta.resultadoVisible) $("puertaMsg").textContent = t; };
  // Mensaje de reposo: los avisos importantes (sesión, pago, lista guardada) no se pisan con «Apunta al QR»
  const MSG_SESION = "Tu sesión ha caducado. Sal del modo puerta y vuelve a entrar con tu contraseña.";
  const MSG_PAGO = "Hay un pago de OnceMore pendiente: no se pueden registrar entradas. Revisa «Plan y pagos».";
  const MSG_PLAN_PUERTA = "El modo puerta viene en los planes de OnceMore Socios. El dueño del negocio puede cambiarse en «Plan y pagos».";
  const mensajeReposo = (yo) => yo.sinPlan ? MSG_PLAN_PUERTA : yo.sinSesion ? MSG_SESION : yo.pagoPendiente ? MSG_PAGO : yo.avisoLista ? yo.avisoLista
    : yo.modoBarra ? "Apunta al QR del pase para ver sus copas"
    : yo.lista.size ? (yo.entradas && yo.entradas.size ? "Apunta al QR del carnet o de la entrada" : yo.negocio && esOcio(yo.negocio) ? "Apunta al QR del pase" : "Apunta al QR del carnet") : "Descargando la lista de socios…";

  // Cuenta las entradas de hoy de la lista y añade las que están en la cola sin subir
  function prepararLista(mapa) {
    for (const p of misPendientes()) {
      const s = p.negocio === puerta.negocio.id && mapa.get(p.serie);
      if (s && !s.entrada && mismoPeriodo(p.cuando, p.evento)) { s.entrada = p.cuando; s.ev = p.evento; }
    }
    let entradas = 0;
    mapa.forEach((s) => { if (s.entrada && mismoPeriodo(s.entrada, s.ev)) entradas++; else { s.entrada = null; s.ev = undefined; } });
    // Entradas de partido (solo las del evento en curso): las usadas cuentan, y las pendientes de subir también
    const ev = eventoActivo();
    if (!ev || !puerta.entradas || puerta.entradasEvento !== ev.id) puerta.entradas = new Map();
    for (const p of misPendientes()) {
      const e = p.codigo && p.negocio === puerta.negocio.id && puerta.entradas.get(p.codigo);
      if (e && !e.usado) e.usado = p.cuando;
    }
    puerta.entradas.forEach((e) => { if (e.usado) entradas++; });
    puerta.lista = mapa; puerta.hoy = entradas; puerta.diaLista = clavePeriodo();
  }

  // El servidor entrega como mucho 1.000 filas por petición: la lista se pide por partes, en orden, hasta tenerla entera
  async function listaPuertaCompleta(negocio) {
    const PARTE = 1000, filas = [];
    for (let desde = 0; ; desde += PARTE) {
      const parte = await rpcPuerta(`puerta_lista?order=serie.asc&limit=${PARTE}&offset=${desde}`, { p_negocio: negocio }, 20000);
      filas.push(...parte);
      if (parte.length < PARTE || desde >= 100000) return filas;
    }
  }

  async function listaEntradasCompleta(negocio) {
    const PARTE = 1000, filas = [];
    for (let desde = 0; ; desde += PARTE) {
      const parte = await rpcPuerta(`puerta_entradas_lista?order=codigo.asc&limit=${PARTE}&offset=${desde}`, { p_negocio: negocio }, 20000);
      filas.push(...parte);
      if (parte.length < PARTE || desde >= 100000) return filas;
    }
  }
  const mapaEntradas = (filas) => { const m = new Map(); for (const f of filas) m.set(f[0], { tipo: f[1], zona: f[2], numero: f[3], usado: f[4] || null }); return m; };

  // Descarga la lista de socios (al día y vencidos) y quién ha entrado hoy, para validar sin conexión
  async function cargarListaPuerta() {
    const yo = puerta; if (!yo) return;
    try {
      const [filas, eventos, proximos, entradas] = await Promise.all([
        listaPuertaCompleta(yo.negocio.id),
        rpcPuerta("puerta_evento", { p_negocio: yo.negocio.id }, 8000),
        // Solo para la franja («Próximo: …»): si falla, la puerta funciona igual
        rpcPuerta("eventos_negocio", { p_negocio: yo.negocio.id }, 8000).catch(() => null),
        // Entradas de partido del evento en curso (si no hay evento, viene vacía)
        listaEntradasCompleta(yo.negocio.id),
      ]);
      // Zonas del partido (Tribuna, Fondo…), para elegir la puerta. Si falla, se sigue con las que había
      const zonas = await rpcPuerta("puerta_zonas", { p_negocio: yo.negocio.id }, 8000).catch(() => null);
      if (puerta !== yo) return;
      if (Array.isArray(zonas)) yo.zonas = zonas;
      if (puerta !== yo) return;
      yo.evento = (eventos && eventos[0]) || null;
      if (proximos) yo.proximo = proximos.find((e) => !e.en_curso && Date.parse(e.empieza_en) > Date.now()) || null;
      const mapa = new Map();
      // La lista ya trae solo las entradas del periodo actual (del evento en curso o del día sin evento)
      for (const f of filas) mapa.set(f.serie, { nombre: f.nombre, numero: f.numero_socio, caduca: f.caduca_en, zona: f.zona || null, desde: f.valido_desde || null, libre: f.una_por_dia === false, entrada: f.entrada_hoy || null, ev: f.entrada_hoy ? (yo.evento ? yo.evento.id : null) : undefined });
      yo.enLinea = true; yo.sinSesion = false; yo.pagoPendiente = false; yo.avisoLista = null;
      const filasEnt = (entradas || []).map((e) => [e.codigo, e.tipo, e.zona, e.numero, e.usado_en]);
      yo.entradas = mapaEntradas(filasEnt); yo.entradasEvento = yo.evento ? yo.evento.id : null;
      prepararLista(mapa);
      // Copia sin nombres por si el móvil recarga la página sin cobertura
      const copia = []; mapa.forEach((s, serie) => { copia.push([serie, s.numero, s.caduca, s.zona || null, s.desde || null, s.libre ? 1 : 0]); });
      guardarLocal(CLAVE_PUERTA_LISTA, { usuario: usuarioActual(), negocio: yo.negocio.id, dia: diaMadrid(), evento: yo.evento, proximo: yo.proximo || null, socios: copia, entradas: filasEnt, zonas: yo.zonas });
      const ev = eventoActivo();
      const conEnt = yo.entradas.size ? ` y ${fmtNum(yo.entradas.size)} entrada${yo.entradas.size === 1 ? "" : "s"} del partido` : "";
      textoPuerta(`Lista de ${mapa.size} socio${mapa.size === 1 ? "" : "s"}${conEnt} descargada${ev ? ` para ${ev.nombre}` : ""}. Apunta al QR del carnet o de la entrada.`);
      pintarVentaPuerta();
    } catch (e) {
      if (puerta !== yo) return;
      if (e.message === "red") yo.enLinea = false;
      else if (e.message === "sin_sesion" || e.message === "no_autorizado") { yo.sinSesion = true; textoPuerta(MSG_SESION); }
      else if (e.message === "pago_pendiente") { yo.pagoPendiente = true; textoPuerta(MSG_PAGO); }
      else if (e.message === "plan_sin_puerta") { yo.sinPlan = true; apagarCamaraPuerta(); pintarPuertaEstado(); textoPuerta(MSG_PLAN_PUERTA); return; }
      if (!yo.lista.size && e.message === "red") {
        // Sin red: se usa la copia guardada (sin nombres) si es de este usuario, este negocio y de hoy o ayer
        const c = leerLocal(CLAVE_PUERTA_LISTA, null);
        if (c && c.usuario === usuarioActual() && c.negocio === yo.negocio.id && Array.isArray(c.socios)) {
          const mapa = new Map(); c.socios.forEach((x) => mapa.set(x[0], { nombre: "", numero: x[1], caduca: x[2], zona: x[3] || null, desde: x[4] || null, libre: x[5] === 1, entrada: null }));
          if (c.evento && c.evento.id && c.evento.desde && c.evento.hasta) yo.evento = c.evento;
          if (c.proximo && c.proximo.empieza_en) yo.proximo = c.proximo;
          if (Array.isArray(c.entradas) && yo.evento) { yo.entradas = mapaEntradas(c.entradas); yo.entradasEvento = yo.evento.id; }
          if (Array.isArray(c.zonas)) yo.zonas = c.zonas.filter((z) => typeof z === "string");
          prepararLista(mapa);
          yo.avisoLista = `Sin conexión: se valida con la lista guardada (${mapa.size} socios, sin nombres).`;
        } else yo.avisoLista = "Sin conexión y sin lista de socios: los carnets no se pueden validar hasta que vuelva la red.";
        textoPuerta(yo.avisoLista);
      }
    }
    pintarPuertaEstado();
  }

  // Lo que el servidor no acepta no se puede recuperar: se avisa hasta que alguien lo cierre, también con la puerta cerrada
  const avisarPerdidas = (n, que, horas) => setTimeout(() => alert(`${fmtNum(n)} ${que} sin conexión no se ${n === 1 ? "ha podido" : "han podido"} subir.\n\nPasa cuando son de hace más de ${horas} horas o de un carnet, pase o entrada que ya no vale.`), 0);

  // Sube las entradas hechas sin conexión (las de este usuario), por negocio y en lotes de 500
  async function sincronizarPuerta() {
    if (sincronizando || !sesion || !misPendientes().length) { pintarPuertaEstado(); return; }
    sincronizando = true;
    let perdidas = 0;
    try {
      const u = usuarioActual(), limite = Date.now() - 23.5 * 3600 * 1000;
      // Las de hace más de 24 horas ya no se aceptan: se descartan y se avisa
      const viejas = pendientesPuerta().filter((x) => x.usuario === u && Date.parse(x.cuando) < limite);
      if (viejas.length) { perdidas += viejas.length; guardarPendientes(pendientesPuerta().filter((x) => !(x.usuario === u && Date.parse(x.cuando) < limite))); }
      let p = misPendientes();
      while (p.length) {
        // Un lote es de un negocio y de una clase: carnets (serie) o entradas de partido (codigo)
        const negocio = p[0].negocio, esEnt = !!p[0].codigo, lote = p.filter((x) => x.negocio === negocio && !!x.codigo === esEnt).slice(0, 500);
        const clave = (x) => x.negocio + "|" + (x.codigo || x.serie) + "|" + x.cuando, subidas = {};
        lote.forEach((x) => { subidas[clave(x)] = true; });
        try {
          const [res] = esEnt
            ? await rpcPuerta("puerta_entradas_sincronizar", { p_negocio: negocio, p_entradas: lote.map((x) => ({ codigo: x.codigo, cuando: x.cuando })) }, 20000)
            : await rpcPuerta("puerta_sincronizar", { p_negocio: negocio, p_entradas: lote.map((x) => ({ serie: x.serie, cuando: x.cuando })) }, 20000);
          if (res) perdidas += res.rechazadas;
        } catch (e) {
          if (e.message !== "no_autorizado") throw e;
          // Con la sesión caducada el servidor responde lo mismo: las entradas se guardan hasta volver a entrar.
          // Solo se descartan si la sesión vale, porque entonces ya no eres de ese negocio.
          const s = await estadoSesion();
          if (s !== "ok") throw new Error(s === "sin_red" ? "red" : "sin_sesion");
          perdidas += lote.length;
        }
        guardarPendientes(pendientesPuerta().filter((x) => !(x.usuario === u && subidas[clave(x)])));
        p = misPendientes();
      }
      if (puerta) { puerta.enLinea = true; puerta.sinSesion = false; }
    } catch (e) {
      if (puerta) {
        if (e.message === "red") puerta.enLinea = false;
        else if (e.message === "sin_sesion") puerta.sinSesion = true;
        else if (e.message === "pago_pendiente") puerta.pagoPendiente = true;
      }
    } finally {
      sincronizando = false; pintarPuertaEstado();
      if (perdidas) avisarPerdidas(perdidas, perdidas === 1 ? "entrada" : "entradas", "24");
    }
  }
  setInterval(() => { if (navigator.onLine !== false && misPendientes().length) sincronizarPuerta(); }, 15000);
  window.addEventListener("online", () => { if (puerta) puerta.enLinea = true; sincronizarPuerta(); });
  window.addEventListener("offline", () => { if (puerta) { puerta.enLinea = false; pintarPuertaEstado(); } });

  // Sonido corto: agudo si pasa, dos graves si no (el AudioContext se crea al pulsar «Modo puerta»)
  function pitar(bien) {
    const ac = puerta && puerta.audio; if (!ac) return;
    try {
      const tonos = bien ? [[880, 0]] : [[220, 0], [220, 0.22]];
      for (const [f, t] of tonos) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f; o.type = bien ? "sine" : "square";
        g.gain.setValueAtTime(0.0001, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.18);
        o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.2);
      }
    } catch {}
  }

  function mostrarResultadoPuerta(tipo, titulo, nombre, detalle) {
    if (!puerta) return;
    const r = $("puertaResultado");
    r.dataset.tipo = tipo; $("puertaTitulo").textContent = titulo; $("puertaNombre").textContent = nombre || ""; $("puertaDetalle").textContent = detalle || "";
    r.hidden = false; puerta.resultadoVisible = true;
    pitar(tipo === "ok");
    if (navigator.vibrate) navigator.vibrate(tipo === "ok" ? 80 : [120, 80, 120]);
    clearTimeout(puerta.relojResultado);
    puerta.relojResultado = setTimeout(ocultarResultadoPuerta, tipo === "ok" ? 1300 : tipo === "aviso" ? 2600 : 3200);
  }
  function ocultarResultadoPuerta() {
    if (!puerta) return;
    clearTimeout(puerta.relojResultado);
    const r = $("puertaResultado"), conFoco = document.activeElement === r;
    r.hidden = true; puerta.resultadoVisible = false;
    if (conFoco) $("puertaSalir").focus();
    textoPuerta(mensajeReposo(puerta));
  }

  const datoSocio = (numero, modalidad) => [numero ? `${puerta && esOcio(puerta.negocio) ? "Pase" : "Socio"} nº ${numSocio(numero)}` : "", modalidad || ""].filter(Boolean).join(" · ");
  function pintarRespuestaPuerta(d, sinRed) {
    const nom = d.nombre || "";
    switch (d.resultado) {
      case "ok": return mostrarResultadoPuerta("ok", "Adelante", nom, datoSocio(d.numero_socio, d.modalidad) + (sinRed ? " · sin conexión, se subirá luego" : ""));
      // Eventos y ocio: en rojo y con el día y la hora a la vista, para que no entre otra persona con el mismo pase
      case "ya_entro": if (esOcio(puerta.negocio)) {
        const cuando = d.entrada_en ? `${new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "short", day: "numeric", month: "short" }).format(new Date(d.entrada_en)).replace(/\./g, "")} · ${horaMadrid(d.entrada_en)}` : "";
        return mostrarResultadoPuerta("error", cuando ? `Ya entró: ${cuando}` : "Este pase ya ha entrado", nom || datoSocio(d.numero_socio),
          `${datoSocio(d.numero_socio)}. ${cuando ? `Entró el ${fechaLargaES(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(d.entrada_en)))} a las ${horaMadrid(d.entrada_en)}. ` : ""}No dejes pasar: si es otra persona, es una copia del pase.`);
      }
      return mostrarResultadoPuerta("aviso", d.evento ? "Ya ha entrado en este evento" : entraVariasVeces(puerta.negocio) ? "Acaba de entrar" : "Ya ha entrado hoy", nom || datoSocio(d.numero_socio), `Entró a las ${horaMadrid(d.entrada_en)}. Si es otra persona, puede ser una copia del carnet.`);
      case "vencida": return mostrarResultadoPuerta("error", "Cuota vencida", nom || datoSocio(d.numero_socio), `Estaba al día hasta el ${fechaLargaES(d.caduca_en)}. ${esTaquilla() ? "Que hable con el club para renovarla." : "Se renueva desde la ficha del socio."}`);
      case "aun_no": {
        const desde = d.valido_desde || ((puerta.lista.get(d.serie) || {}).desde);
        return mostrarResultadoPuerta("error", "Su pase aún no vale", nom || datoSocio(d.numero_socio), desde ? `Vale ${diasPaseES(desde, d.caduca_en)}.` : "Su pase todavía no ha empezado.");
      }
      case "otra_zona": return mostrarResultadoPuerta("error", `Socio de ${d.zona || "otra zona"}`, nom || datoSocio(d.numero_socio), `Esta es la puerta de ${zonaPuerta()}: que entre por la de ${d.zona || "su zona"}.`);
      case "baja": return mostrarResultadoPuerta("error", "Carnet dado de baja", "", "Este carnet ya no es válido.");
      case "no_es_socio": return mostrarResultadoPuerta("error", "No es un carnet de socio", nom, "Es una tarjeta de sellos o de regalo.");
      case "pago_pendiente": return mostrarResultadoPuerta("error", "Pago de OnceMore pendiente", "", "No se pueden registrar entradas hasta resolverlo en «Plan y pagos».");
      case "plan_sin_puerta": return mostrarResultadoPuerta("error", "Tu plan no incluye la puerta", "", MSG_PLAN_PUERTA);
      case "sin_lista": return mostrarResultadoPuerta("error", "Sin conexión", "", "No hay lista de socios para comprobar el carnet. Espera a que vuelva la red.");
      default: return mostrarResultadoPuerta("error", "Carnet no encontrado", "", sinRed ? `No está en la lista de socios de ${puerta.negocio.nombre}.` : `No es de ${puerta.negocio.nombre} o ya no existe.`);
    }
  }

  // Validación sin conexión con la lista descargada; si pasa, la entrada queda pendiente de subir
  function entradaSinRed(serie) {
    if (!puerta.lista.size) return { resultado: "sin_lista" };
    const s = puerta.lista.get(serie);
    if (!s) return { resultado: "no_encontrada" };
    const base = { nombre: s.nombre, numero_socio: s.numero, caduca_en: s.caduca }, hoy = diaPuerta();
    if (s.caduca && s.caduca < hoy) return Object.assign(base, { resultado: "vencida" });
    if (s.desde && s.desde > hoy) return Object.assign(base, { resultado: "aun_no", valido_desde: s.desde });
    if (!mismaZona(s.zona)) return Object.assign(base, { resultado: "otra_zona", zona: s.zona });
    // Gimnasios («Varias entradas al día») y pases de «entrar y salir», sin evento en curso: solo se avisa si el carnet pasó hace menos de 30 minutos
    const varias = (s.desde ? s.libre : entraVariasVeces(puerta.negocio)) && !eventoActivo();
    if (s.entrada && (varias ? Date.now() - Date.parse(s.entrada) < 30 * 60 * 1000 : mismoPeriodo(s.entrada, s.ev))) { const ev = eventoActivo(); return Object.assign(base, { resultado: "ya_entro", entrada_en: s.entrada, evento: ev ? ev.nombre : null }); }
    const cuando = new Date().toISOString();
    const evAhora = eventoActivo();
    s.entrada = cuando; s.ev = evAhora ? evAhora.id : null; puerta.hoy++;
    const p = pendientesPuerta(); p.push({ serie, cuando, negocio: puerta.negocio.id, usuario: usuarioActual(), evento: s.ev }); guardarPendientes(p);
    return Object.assign(base, { resultado: "ok" });
  }

  async function procesarCarnet(serie) {
    const yo = puerta;
    yo.ocupado = true; textoPuerta("Comprobando el carnet…");
    try {
      let d = null, sinRed = false;
      // Pasó la medianoche o empezó/acabó un evento: se recuentan las entradas y, con red, se recarga la lista
      if (yo.diaLista && yo.diaLista !== clavePeriodo()) { prepararLista(yo.lista); pintarPuertaEstado(); if (yo.enLinea) cargarListaPuerta(); }
      try {
        const filas = await rpcPuerta("puerta_entrada", Object.assign({ p_negocio: yo.negocio.id, p_serie: serie }, zonaPuerta() ? { p_zona: zonaPuerta() } : {}));
        d = (filas && filas[0]) || { resultado: "no_encontrada" }; yo.enLinea = true;
      } catch (e) {
        if (e.message !== "red" && e.message !== "sin_sesion") throw e;
        if (e.message === "sin_sesion") yo.sinSesion = true; else yo.enLinea = false;
        sinRed = true;
      }
      if (puerta !== yo) return;
      if (sinRed) d = entradaSinRed(serie);
      else {
        if (d.resultado === "aun_no" && !d.valido_desde) d.serie = serie;
        const s = yo.lista.get(serie);
        if (d.resultado === "ok") { yo.hoy++; if (s) s.entrada = d.entrada_en; }
        if (d.resultado === "ya_entro" && s) s.entrada = d.entrada_en;
        // Un socio de la lista que el servidor no encuentra: puede que la sesión haya dejado de valer
        if (d.resultado === "no_encontrada" && s && (await estadoSesion()) !== "ok") {
          if (puerta !== yo) return;
          yo.sinSesion = true; d = entradaSinRed(serie); sinRed = true;
        }
      }
      pintarRespuestaPuerta(d, sinRed);
    } catch (e) {
      if (puerta !== yo) return;
      mostrarResultadoPuerta("error", "No se pudo comprobar", "", "Vuelve a escanear el carnet.");
    } finally { if (puerta === yo) { yo.ocupado = false; pintarPuertaEstado(); } }
  }

  // ── Barra (eventos y ocio): ver las copas del pase, servirlas y recargarlas ──
  // Sin conexión también sirve: cada móvil de barra guarda la lista de pases con sus copas, descuenta en local
  // y sube las copas al volver la señal (cada una con su identificador, para no contarla dos veces).
  // Recargar necesita conexión. Si dos barras sirvieron sin red al mismo pase, puede quedar debiendo copas.
  const CLAVE_BARRA_LISTA = "oncemore-barra-lista", CLAVE_BARRA_COLA = "oncemore-barra-cola";
  const idCopa = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const colaBarra = () => { const c = leerLocal(CLAVE_BARRA_COLA, []); return Array.isArray(c) ? c : []; };
  const miColaBarra = () => { const u = usuarioActual(), id = puerta && puerta.negocio ? puerta.negocio.id : null; return colaBarra().filter((x) => x.usuario === u && x.negocio === id); };
  const listaBarra = () => { const l = leerLocal(CLAVE_BARRA_LISTA, null); return l && puerta && puerta.negocio && l.negocio === puerta.negocio.id && l.usuario === usuarioActual() ? l : null; };
  // Copas de un pase según el móvil: las de la lista menos las servidas aquí que aún no han subido
  const copasLocales = (serie) => { const l = listaBarra(), p = l && l.pases[serie]; if (!p) return null; return p.copas + miColaBarra().filter((x) => x.serie === serie).reduce((s, x) => s + x.cambio, 0); };
  // Tope del negocio: copas de un pase que este móvil puede servir sin red hasta que suba las que tiene en la cola
  const TOPE_SIN_RED = 1;
  const topeBarra = () => { const l = listaBarra(); return l && Number.isInteger(l.tope) ? l.tope : TOPE_SIN_RED; };
  const servidasSinRed = (serie) => -miColaBarra().filter((x) => x.serie === serie).reduce((s, x) => s + x.cambio, 0);
  const margenSinRed = (serie) => Math.max(0, topeBarra() - servidasSinRed(serie));
  function apuntarCopasLista(serie, copas) {
    const l = listaBarra(); if (!l || !l.pases[serie] || typeof copas !== "number") return;
    l.pases[serie].copas = copas; guardarLocal(CLAVE_BARRA_LISTA, l);
  }
  async function cargarListaBarra() {
    const yo = puerta; if (!yo || !yo.negocio || !esOcio(yo.negocio) || rolEn(yo.negocio.id) === "taquilla") return;
    try {
      // Si el tope no llega, vale el último que tenía este móvil
      const [filas, t] = await Promise.all([rpcPuerta("barra_lista", { p_negocio: yo.negocio.id }, 20000), rpcPuerta("barra_tope", { p_negocio: yo.negocio.id }, 20000).catch(() => undefined)]);
      if (puerta !== yo) return;
      const tope = Number.isInteger(t) ? t : topeBarra();
      const pases = {};
      for (const f of filas || []) pases[f.serie] = { nombre: f.nombre, numero: f.numero_socio, modalidad: f.modalidad, desde: f.valido_desde, caduca: f.caduca_en, copas: Number(f.copas) || 0 };
      // Las copas que este móvil aún no ha subido se siguen restando (copasLocales), así que la lista guarda las del servidor
      guardarLocal(CLAVE_BARRA_LISTA, { negocio: yo.negocio.id, usuario: usuarioActual(), cuando: new Date().toISOString(), tope, pases });
    } catch { /* sin red: se queda la lista anterior */ }
  }
  // Llamada a la función con tiempo límite: con mala cobertura no se queda colgada
  async function funcionBarra(cuerpo, ms) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    const ctl = new AbortController(), reloj = setTimeout(() => ctl.abort(), ms || 8000);
    let r;
    try { r = await fetch(`${SUPABASE_URL}/functions/v1/socio`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify(cuerpo), signal: ctl.signal }); }
    catch { throw new Error("red"); } finally { clearTimeout(reloj); }
    if (r.status >= 500 || r.status === 429) throw new Error("red");
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); return d;
  }
  let subiendoBarra = false;
  async function sincronizarBarra() {
    if (subiendoBarra || !puerta || !puerta.negocio) return;
    const mias = miColaBarra(); if (!mias.length) return;
    subiendoBarra = true;
    const lote = mias.slice(0, 500), ids = new Set(lote.map((x) => x.id));
    try {
      const res = await funcionBarra({ accion: "copas_sin_red", negocio_id: puerta.negocio.id, copas: lote.map((x) => ({ id: x.id, serie: x.serie, cambio: x.cambio, cuando: x.cuando, barra: x.barra })) }, 20000);
      // Ya están en el servidor: pasan de la cola a la lista
      const l = listaBarra();
      if (l) { for (const x of lote) if (l.pases[x.serie]) l.pases[x.serie].copas += x.cambio; guardarLocal(CLAVE_BARRA_LISTA, l); }
      guardarLocal(CLAVE_BARRA_COLA, colaBarra().filter((x) => !ids.has(x.id)));
      if (puerta) puerta.enLinea = true;
      const no = Number(res && res.rechazadas) || 0;
      if (no) avisarPerdidas(no, no === 1 ? "copa o grupo de copas" : "copas o grupos de copas", "48");
      cargarListaBarra();
    } catch (e) {
      if (e.message === "red" && puerta) puerta.enLinea = false;
      // Si el servidor las rechaza por permisos o plan, se quedan en la cola para que el dueño lo resuelva
    } finally { subiendoBarra = false; pintarPuertaEstado(); }
  }
  setInterval(() => { if (navigator.onLine !== false && miColaBarra().length) sincronizarBarra(); }, 15000);
  window.addEventListener("online", () => sincronizarBarra());
  function servirSinRed(d, cambio, ref) {
    const yo = puerta;
    if (-cambio > margenSinRed(d.serie)) { pitar(false); return pintarCopas(Object.assign({}, d, { sinRed: true })); }
    const c = colaBarra(); c.push({ id: ref, usuario: usuarioActual(), negocio: yo.negocio.id, serie: d.serie, cambio, cuando: new Date().toISOString(), barra: nombreBarra() }); guardarLocal(CLAVE_BARRA_COLA, c);
    pitar(true); if (navigator.vibrate) navigator.vibrate(60);
    pintarCopas(Object.assign({}, d, { copas: copasLocales(d.serie) ?? (Number(d.copas) || 0) + cambio, sinRed: true }), `${cambio === -1 ? "Copa servida" : `${-cambio} copas servidas`} sin conexión. Le quedan`);
    pintarPuertaEstado();
  }
  const CLAVE_BARRA = "oncemore-barra";
  const nombreBarra = () => { try { return (JSON.parse(localStorage.getItem(CLAVE_BARRA) || "{}") || {})[puerta && puerta.negocio ? puerta.negocio.id : ""] || "Barra"; } catch { return "Barra"; } };
  function pintarBotonesBarra() {
    const yo = puerta, ocio = !!(yo && yo.negocio && esOcio(yo.negocio)), rol = yo && yo.negocio ? rolEn(yo.negocio.id) : null;
    if (!ocio && yo) yo.modoBarra = false;
    // Camarero: siempre barra. Taquilla: siempre puerta. Dueño y trabajadores eligen
    if (ocio && yo) { if (rol === "camarero") yo.modoBarra = true; else if (rol === "taquilla") yo.modoBarra = false; }
    $("puertaModoBarra").hidden = !ocio || esPersonal(rol); $("puertaBarraNombre").hidden = !ocio || !(yo && yo.modoBarra);
    $("copasRecargar").hidden = rol !== "dueno";
    const barra = !!(yo && yo.modoBarra);
    $("puertaModoBarra").textContent = barra ? "Usar como puerta (entradas)" : "Usar como barra (copas)"; $("puertaModoBarra").setAttribute("aria-pressed", String(barra));
    $("puerta").classList.toggle("barra", barra);
    $("puertaBarraNombre").textContent = `Nombre de esta barra: ${nombreBarra()}`;
    $("puertaNegocio").textContent = yo && yo.negocio ? (barra ? `${nombreBarra()} · ${yo.negocio.nombre}` : yo.negocio.nombre) : "Modo puerta";
    if (yo && yo.negocio && !yo.resultadoVisible && $("puertaCopas").hidden) textoPuerta(barra ? "Apunta al QR del pase para ver sus copas" : mensajeReposo(yo));
  }
  // Cada móvil recuerda si es la puerta o una barra de cada negocio
  const CLAVE_BARRA_MODO = "oncemore-barra-modo";
  const modoBarraGuardado = (id) => { try { return !!(JSON.parse(localStorage.getItem(CLAVE_BARRA_MODO) || "{}") || {})[id]; } catch { return false; } };
  $("puertaModoBarra").addEventListener("click", () => {
    if (!puerta || !puerta.negocio) return;
    puerta.modoBarra = !puerta.modoBarra;
    try { const m = JSON.parse(localStorage.getItem(CLAVE_BARRA_MODO) || "{}") || {}; m[puerta.negocio.id] = puerta.modoBarra; localStorage.setItem(CLAVE_BARRA_MODO, JSON.stringify(m)); } catch { /* sin almacenamiento */ }
    abrirMenuPuerta(false); cerrarCopas(); pintarBotonesBarra();
    if (puerta.modoBarra) { sincronizarBarra(); cargarListaBarra(); }
  });
  $("puertaBarraNombre").addEventListener("click", () => {
    if (!puerta || !puerta.negocio) return;
    const txt = prompt("¿Cómo se llama esta barra? (por ejemplo Barra 1, Terraza o Vip)\nSale en el historial de cada copa y en el resumen de copas por barra.", nombreBarra());
    if (txt == null) return;
    const nombre = String(txt).trim().replace(/\s+/g, " ").slice(0, 40) || "Barra";
    try { const m = JSON.parse(localStorage.getItem(CLAVE_BARRA) || "{}") || {}; m[puerta.negocio.id] = nombre; localStorage.setItem(CLAVE_BARRA, JSON.stringify(m)); } catch { /* sin almacenamiento */ }
    abrirMenuPuerta(false); pintarBotonesBarra();
  });
  function cerrarCopas() {
    const c = $("puertaCopas"), conFoco = c.contains(document.activeElement);
    c.hidden = true; if (puerta) { puerta.copas = null; puerta.copaSinConfirmar = null; }
    if (conFoco) $("puertaSalir").focus();
    if (puerta) pintarBotonesBarra();
  }
  $("copasCerrar").addEventListener("click", cerrarCopas);
  function pintarCopas(d, titulo) {
    const c = $("puertaCopas"), copas = Number(d.copas) || 0, hoy = diaPuerta(), espera = d.valido_desde && d.valido_desde > hoy;
    // Sin conexión y con el tope gastado: quedan copas, pero este móvil no puede servir más hasta que vuelva la red
    const margen = d.sinRed ? margenSinRed(d.serie) : Infinity, tope = topeBarra(), parado = !!d.sinRed && !espera && copas > 0 && margen === 0;
    puerta.copas = d;
    c.dataset.tipo = espera || (parado && !titulo) ? "espera" : copas > 0 ? "ok" : "vacio";
    // Debe copas: se sirvieron sin conexión en dos barras a la vez
    $("copasTitulo").textContent = copas < 0 ? `Debe ${textoCopas(-copas)}` : titulo || (parado ? "Sin conexión no se pueden servir más. Le quedan" : espera ? "Su pase aún no ha empezado" : copas > 0 ? "Le quedan" : "No le quedan copas");
    $("copasNombre").textContent = d.nombre || datoSocio(d.numero_socio);
    $("copasNumero").textContent = fmtNum(Math.max(copas, 0));
    $("copasDetalle").textContent = [d.modalidad, diasPaseES(d.valido_desde, d.caduca_en), espera ? "no se pueden servir copas hasta entonces" : "",
      copas < 0 ? "se sirvieron sin conexión en otra barra: que recargue antes de pedir más" : "", parado ? (tope === 0 ? "sin conexión, este negocio no sirve copas: espera a que vuelva la red" : `tope sin conexión: ${textoCopas(tope)} por pase en este móvil. Espera a que vuelva la red para servir más`) : d.sinRed ? "sin conexión: las copas se subirán al volver la red" : ""].filter(Boolean).join(" · ");
    c.querySelectorAll("[data-copas]").forEach((b) => { const k = Number(b.dataset.copas); b.disabled = (k < 0 && (espera || copas + k < 0 || (d.sinRed && -k > margen))) || (k > 0 && !!d.sinRed); });
    c.hidden = false;
    const primero = c.querySelector("[data-copas]:not(:disabled)"); (primero || $("copasCerrar")).focus();
  }
  function pintarRespuestaBarra(d) {
    switch (d.resultado) {
      case "ok": case "sin_copas": return pintarCopas(d);
      case "vencida": return mostrarResultadoPuerta("error", "Pase terminado", d.nombre || "", `Valía ${diasPaseES(d.valido_desde, d.caduca_en)}. Las copas que no gastó ya no valen.`);
      case "baja": return mostrarResultadoPuerta("error", "Pase dado de baja", "", "Este pase ya no es válido.");
      case "no_es_pase": return mostrarResultadoPuerta("error", "No es un pase con copas", d.nombre || "", "Es otro tipo de tarjeta: en la barra solo se leen los pases.");
      case "pago_pendiente": return mostrarResultadoPuerta("error", "Pago de OnceMore pendiente", "", "No se pueden servir copas hasta resolverlo en «Plan y pagos».");
      default: return mostrarResultadoPuerta("error", "Pase no encontrado", "", `No es de ${puerta.negocio.nombre} o ya no existe.`);
    }
  }
  const SIN_RED_BARRA = "Este móvil no tiene todavía la lista de pases para trabajar sin conexión. Conéctalo a la red un momento y vuelve a escanear.";
  async function procesarCopas(serie) {
    const yo = puerta;
    yo.ocupado = true; textoPuerta("Mirando las copas…");
    try {
      const filas = await rpcPuerta("barra_copas", { p_negocio: yo.negocio.id, p_serie: serie, p_cambio: 0, p_barra: nombreBarra() }, 8000);
      if (puerta !== yo) return;
      yo.enLinea = true;
      const f = (filas && filas[0]) || { resultado: "no_encontrada" };
      if (f.copas != null) apuntarCopasLista(serie, Number(f.copas));
      // Lo servido en este móvil sin red y aún no subido también cuenta
      const pend = miColaBarra().filter((x) => x.serie === serie).reduce((s, x) => s + x.cambio, 0);
      pintarRespuestaBarra(pend && f.copas != null ? Object.assign({}, f, { copas: Number(f.copas) + pend }) : f);
    } catch (e) {
      if (puerta !== yo) return;
      if (e.message === "red") { yo.enLinea = false; return copasSinRed(serie); }
      mostrarResultadoPuerta("error", "No se pudo comprobar", "", MENSAJES[e.message] || "Vuelve a escanear el pase.");
    } finally { if (puerta === yo) { yo.ocupado = false; pintarPuertaEstado(); } }
  }
  // Sin conexión: con la lista guardada en el móvil
  function copasSinRed(serie) {
    const l = listaBarra();
    if (!l) return mostrarResultadoPuerta("error", "Sin conexión", "", SIN_RED_BARRA);
    const p = l.pases[serie];
    if (!p) return mostrarResultadoPuerta("error", "Pase no encontrado", "", `No está en la lista de pases de ${puerta.negocio.nombre} guardada en este móvil.`);
    const d = { resultado: "ok", serie, nombre: p.nombre, numero_socio: p.numero, modalidad: p.modalidad, valido_desde: p.desde, caduca_en: p.caduca, copas: copasLocales(serie), sinRed: true };
    if (p.caduca && p.caduca < diaPuerta()) return pintarRespuestaBarra(Object.assign(d, { resultado: "vencida" }));
    pintarCopas(d);
  }
  $("puertaCopas").querySelectorAll("[data-copas]").forEach((b) => b.addEventListener("click", async () => {
    const yo = puerta, d = yo && yo.copas, cambio = Number(b.dataset.copas); if (!d || yo.ocupado) return;
    if (cambio > 0 && !confirm(`¿Recargar ${textoCopas(cambio)} a ${d.nombre || "este pase"}?\n\nCóbralas antes: OnceMore solo apunta las copas.`)) return;
    // Si la vez anterior no llegó la respuesta, se repite con el mismo identificador: no se aplica dos veces
    const previa = yo.copaSinConfirmar, ref = previa && previa.serie === d.serie && previa.cambio === cambio ? previa.ref : idCopa();
    // Sin conexión: servir se apunta en el móvil; recargar tiene que esperar a la red
    if (d.sinRed && cambio < 0) return servirSinRed(d, cambio, ref);
    yo.ocupado = true; $("puertaCopas").querySelectorAll("button").forEach((x) => { x.disabled = true; });
    try {
      const r = await funcionBarra({ accion: "copas", negocio_id: yo.negocio.id, serie: d.serie, cambio, barra: nombreBarra(), ref });
      yo.copaSinConfirmar = null;
      if (puerta !== yo) return;
      yo.enLinea = true;
      if (r.copas != null) apuntarCopasLista(d.serie, Number(r.copas));
      const pend = miColaBarra().filter((x) => x.serie === d.serie).reduce((s, x) => s + x.cambio, 0);
      if (pend && r.copas != null) r.copas = Number(r.copas) + pend;
      if (r.resultado !== "ok") { pintarRespuestaBarra(r); if (r.resultado === "sin_copas") pitar(false); return; }
      pitar(true); if (navigator.vibrate) navigator.vibrate(60);
      pintarCopas(r, cambio < 0 ? `${cambio === -1 ? "Copa servida" : `${-cambio} copas servidas`}. Le quedan` : `Recargadas ${textoCopas(cambio)}. Ahora tiene`);
    } catch (e) {
      if (puerta !== yo) return;
      if (e.message === "red") {
        yo.enLinea = false;
        // Se apunta con el mismo identificador: si en realidad llegó, al subirla no se descuenta dos veces
        if (cambio < 0 && listaBarra() && -cambio <= margenSinRed(d.serie)) { yo.ocupado = false; return servirSinRed(d, cambio, ref); }
        yo.copaSinConfirmar = { serie: d.serie, cambio, ref };
        if (cambio < 0 && listaBarra()) { pitar(false); return pintarCopas(d, "Sin conexión: no la sirvas. Repite cuando vuelva la red"); }
        pintarCopas(d, "Sin conexión: no sabemos si se ha guardado. Repite o vuelve a escanear");
      } else pintarCopas(d, `No se pudo: ${MENSAJES[e.message] || e.message}`);
    } finally { if (puerta === yo) { yo.ocupado = false; $("copasCerrar").disabled = false; } }
  }));

  // ── Entradas de partido en la puerta ──
  const nombreEntrada = (d) => [d.tipo, d.zona].filter(Boolean).join(" · ") || "Entrada";
  const numEntrada = (n) => (n ? `Entrada nº ${String(n).padStart(3, "0")}` : "Entrada");
  function pintarRespuestaEntrada(d, sinRed) {
    switch (d.resultado) {
      case "ok": return mostrarResultadoPuerta("ok", "Adelante", nombreEntrada(d), [numEntrada(d.numero), d.evento].filter(Boolean).join(" · ") + (sinRed ? " · sin conexión, se subirá luego" : ""));
      case "ya_entro": return mostrarResultadoPuerta("aviso", "Esta entrada ya ha entrado", nombreEntrada(d), `${numEntrada(d.numero)}. Entró a las ${horaMadrid(d.entrada_en)}. Si es otra persona, es una copia de la entrada.`);
      case "otro_evento": return mostrarResultadoPuerta("error", "Entrada de otro partido", d.evento || "", d.evento_empieza_en ? `Es para el ${cuandoEvento(d.evento_empieza_en)}. No vale para hoy.` : "No vale para este partido.");
      case "otra_zona": return mostrarResultadoPuerta("error", `Entrada de ${d.zona || "otra zona"}`, nombreEntrada(d), `${numEntrada(d.numero)}. Esta es la puerta de ${zonaPuerta()}: que entre por la de ${d.zona || "su zona"}.`);
      case "pago_pendiente": return mostrarResultadoPuerta("error", "Pago de OnceMore pendiente", "", "No se pueden registrar entradas hasta resolverlo en «Plan y pagos».");
      case "plan_sin_puerta": return mostrarResultadoPuerta("error", "Tu plan no incluye la puerta", "", MSG_PLAN_PUERTA);
      case "sin_lista": return mostrarResultadoPuerta("error", "Sin conexión", "", "No hay lista de entradas de este partido para comprobarla. Espera a que vuelva la red.");
      default: return mostrarResultadoPuerta("error", "Entrada no válida", "", sinRed ? "No es una entrada de este partido." : `No es una entrada de ${puerta.negocio.nombre} o no existe.`);
    }
  }
  // Puertas por zona: cada móvil elige la suya (o «Todas») y solo pasan las entradas de su zona. Los carnets, por cualquiera
  const zonaPuerta = () => (puerta && puerta.zona && (puerta.zonas || []).some((z) => z.toLowerCase() === puerta.zona.toLowerCase()) ? puerta.zona : null);
  const mismaZona = (z) => !zonaPuerta() || !z || z.toLowerCase() === zonaPuerta().toLowerCase();
  const listaZonas = (zs) => { const l = (Array.isArray(zs) ? zs : []).filter(Boolean); return l.length ? l.join(" y ") : "otra zona"; };
  function pintarZonaPuerta() {
    const yo = puerta, b = $("puertaZonaBtn");
    const zonas = (yo && yo.negocio && !yo.sinPlan && yo.zonas) || [];
    b.hidden = zonas.length < 2;
    if (b.hidden) { $("puertaZona").hidden = true; return; }
    b.textContent = zonaPuerta() ? `Puerta: ${zonaPuerta()}` : "Puerta: todas";
  }
  function abrirZonaPuerta(abrir) {
    const yo = puerta, caja = $("puertaZonaLista"); if (!yo) return;
    $("puertaZona").hidden = !abrir; $("puertaZonaBtn").setAttribute("aria-expanded", String(abrir));
    if (!abrir) return;
    caja.textContent = "";
    [null].concat(yo.zonas || []).forEach((z) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "btn ancho" + ((zonaPuerta() || null) === z ? " principal" : "") });
      b.append(Object.assign(document.createElement("b"), { textContent: z ? `Puerta de ${z}` : "Todas las zonas" }),
        Object.assign(document.createElement("span"), { textContent: z ? `Solo pasan los socios y las entradas de ${z}, y los que no tienen zona` : "Pasan todos: una sola puerta" }));
      b.setAttribute("aria-pressed", String((zonaPuerta() || null) === z));
      b.onclick = () => {
        yo.zona = z; guardarLocal(CLAVE_PUERTA_ZONA, { negocio: yo.negocio.id, zona: z });
        abrirZonaPuerta(false); pintarPuertaEstado(); pintarListaVenta();
        textoPuerta(z ? `Puerta de ${z}: los socios y las entradas de otras zonas saldrán en rojo.` : "Todas las zonas: pasan todos.");
        $("puertaMas").focus();
      };
      caja.appendChild(b);
    });
    caja.querySelector('[aria-pressed="true"]')?.focus();
  }
  $("puertaZonaBtn").addEventListener("click", () => abrirZonaPuerta($("puertaZona").hidden));
  $("puertaZonaCerrar").addEventListener("click", () => { abrirZonaPuerta(false); $("puertaMas").focus(); });
  function entradaPartidoSinRed(codigo) {
    const ev = eventoActivo();
    if (!ev) return { resultado: "otro_evento" };
    if (!puerta.entradas || puerta.entradasEvento !== ev.id) return { resultado: "sin_lista" };
    const e = puerta.entradas.get(codigo);
    if (!e) return { resultado: puerta.entradas.size || puerta.lista.size ? "no_encontrada" : "sin_lista" };
    const base = { tipo: e.tipo, zona: e.zona, numero: e.numero, evento: ev.nombre };
    if (e.usado) return Object.assign(base, { resultado: "ya_entro", entrada_en: e.usado });
    if (!mismaZona(e.zona)) return Object.assign(base, { resultado: "otra_zona" });
    const cuando = new Date().toISOString();
    e.usado = cuando; puerta.hoy++;
    const p = pendientesPuerta(); p.push({ codigo, cuando, negocio: puerta.negocio.id, usuario: usuarioActual(), evento: ev.id }); guardarPendientes(p);
    return Object.assign(base, { resultado: "ok" });
  }
  // Ticket de taquilla: por QR (con su partido) o tecleando el número. Entra el grupo entero. Necesita conexión.
  async function procesarVentaTaquilla(codigo, evento) {
    const yo = puerta; if (!yo || yo.ocupado) return;
    yo.ocupado = true; textoPuerta("Comprobando la entrada…");
    try {
      let d;
      try {
        d = await rpcPuerta("puerta_venta_taquilla", Object.assign({ p_negocio: yo.negocio.id, p_codigo: codigo, p_evento: evento || null }, zonaPuerta() ? { p_zona: zonaPuerta() } : {}));
        yo.enLinea = true;
      } catch (e) {
        if (e.message !== "red" && e.message !== "sin_sesion") throw e;
        if (e.message === "sin_sesion") yo.sinSesion = true; else yo.enLinea = false;
        if (puerta === yo) mostrarResultadoPuerta("error", "Sin conexión", `Nº ${codigo}`, "Las entradas de taquilla se comprueban con internet. Vuelve a probar cuando vuelva la red.");
        return;
      }
      if (puerta !== yo) return;
      if (d.resultado === "ok") yo.hoy += Number(d.entran) || 0;
      pintarRespuestaVenta(d || { resultado: "no_encontrada" }, codigo);
    } catch (e) {
      if (puerta !== yo) return;
      mostrarResultadoPuerta("error", "No se pudo comprobar", "", "Vuelve a escanear la entrada o escribe su número.");
    } finally { if (puerta === yo) { yo.ocupado = false; pintarPuertaEstado(); } }
  }
  function pintarRespuestaVenta(d, codigo) {
    const num = `Nº ${d.codigo || codigo}`;
    switch (d.resultado) {
      case "ok": {
        const entran = Number(d.entran) || 0, faltan = Number(d.faltan) || 0, antes = (Number(d.personas) || 0) - entran - faltan;
        return mostrarResultadoPuerta("ok", entran === 1 ? "Adelante" : `Entran ${entran}`, d.resumen,
          [num, antes > 0 ? `${antes} ya ${antes === 1 ? "había entrado" : "habían entrado"}` : "",
            faltan > 0 ? `${faltan} ${faltan === 1 ? "es" : "son"} de ${listaZonas(d.zonas)}: por su puerta` : "", d.evento].filter(Boolean).join(" · "));
      }
      case "otra_zona": {
        const faltan = Number(d.faltan) || 0;
        return mostrarResultadoPuerta("error", `Entrada de ${listaZonas(d.zonas)}`, d.resumen,
          `${num}. Esta es la puerta de ${zonaPuerta()}: ${faltan === 1 ? "que entre" : `que entren (${faltan})`} por la de ${listaZonas(d.zonas)}.`);
      }
      case "ya_entro": return mostrarResultadoPuerta("aviso", "Esta entrada ya ha entrado", d.resumen, `${num}. Entró a las ${horaMadrid(d.entrada_en)}. Si son otras personas, es una copia de la entrada.`);
      case "anulada": return mostrarResultadoPuerta("error", "Entrada anulada", d.resumen, `${num}. La taquilla la anuló: no vale.`);
      case "otro_evento": return mostrarResultadoPuerta("error", "Entrada de otro partido", d.evento || "", d.evento_empieza_en ? `Es para el ${cuandoEvento(d.evento_empieza_en)}. No vale para hoy.` : "No vale para este partido.");
      case "sin_evento": return mostrarResultadoPuerta("error", "No hay ningún partido ahora", "", "Las entradas de taquilla valen durante su partido.");
      case "pago_pendiente": return mostrarResultadoPuerta("error", "Pago de OnceMore pendiente", "", "No se pueden registrar entradas hasta resolverlo en «Plan y pagos».");
      case "plan_sin_puerta": return mostrarResultadoPuerta("error", "Tu plan no incluye la puerta", "", MSG_PLAN_PUERTA);
      default: return mostrarResultadoPuerta("error", "Número no válido", num, `No es una entrada de la taquilla de hoy de ${puerta.negocio.nombre}.`);
    }
  }
  function abrirNumeroPuerta(abrir) {
    const f = $("puertaNumero"); f.hidden = !abrir;
    $("puertaNumeroBtn").setAttribute("aria-expanded", String(abrir));
    if (abrir) { $("puertaVenta").hidden = true; $("puertaVender").setAttribute("aria-expanded", "false"); $("puertaNumeroIn").value = ""; $("puertaNumeroIn").focus(); }
  }
  $("puertaNumeroBtn").addEventListener("click", () => abrirNumeroPuerta($("puertaNumero").hidden));
  $("puertaNumeroCerrar").addEventListener("click", () => { abrirNumeroPuerta(false); $("puertaMas").focus(); });
  $("puertaNumeroIn").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4); });
  $("puertaNumero").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = $("puertaNumeroIn").value.trim();
    if (!/^(\d{4}|\d{6})$/.test(v)) { $("puertaNumeroIn").focus(); return; }
    abrirNumeroPuerta(false);
    await procesarVentaTaquilla(v, null);
  });

  async function procesarEntradaPartido(codigo) {
    const yo = puerta;
    yo.ocupado = true; textoPuerta("Comprobando la entrada…");
    try {
      let d = null, sinRed = false;
      if (yo.diaLista && yo.diaLista !== clavePeriodo()) { prepararLista(yo.lista); pintarPuertaEstado(); if (yo.enLinea) cargarListaPuerta(); }
      try {
        const filas = await rpcPuerta("puerta_entrada_partido", Object.assign({ p_negocio: yo.negocio.id, p_codigo: codigo }, zonaPuerta() ? { p_zona: zonaPuerta() } : {}));
        d = (filas && filas[0]) || { resultado: "no_encontrada" }; yo.enLinea = true;
      } catch (e) {
        if (e.message !== "red" && e.message !== "sin_sesion") throw e;
        if (e.message === "sin_sesion") yo.sinSesion = true; else yo.enLinea = false;
        sinRed = true;
      }
      if (puerta !== yo) return;
      if (sinRed) d = entradaPartidoSinRed(codigo);
      else {
        const e = yo.entradas && yo.entradas.get(codigo);
        if (d.resultado === "ok") { yo.hoy++; if (e) e.usado = d.entrada_en; }
        if (d.resultado === "ya_entro" && e) e.usado = d.entrada_en;
      }
      pintarRespuestaEntrada(d, sinRed);
    } catch (e) {
      if (puerta !== yo) return;
      mostrarResultadoPuerta("error", "No se pudo comprobar", "", "Vuelve a escanear la entrada.");
    } finally { if (puerta === yo) { yo.ocupado = false; pintarPuertaEstado(); } }
  }

  // Venta en la puerta («+1»): solo el dueño, con un partido en curso que tenga tipos de entrada
  async function pintarVentaPuerta() {
    const yo = puerta, b = $("puertaVender");
    // «Número»: para teclear la entrada de taquilla si su QR no se lee (cualquier cuenta de la puerta)
    $("puertaNumeroBtn").hidden = !(yo && yo.negocio && planConEntradas(yo.negocio) && eventoActivo());
    if ($("puertaNumeroBtn").hidden) abrirNumeroPuerta(false);
    if (!yo || !yo.negocio) { b.hidden = true; return; }
    const ev = eventoActivo(), dueno = misNegocios.find((x) => x.id === yo.negocio.id);
    if (!ev || !dueno || !planConEntradas(dueno) || !yo.enLinea) { b.hidden = true; $("puertaVenta").hidden = true; return; }
    try {
      const d = await rpcPuerta("entradas_evento", { p_negocio: yo.negocio.id, p_evento: ev.id }, 8000);
      if (puerta !== yo) return;
      yo.venta = { evento: ev.id, tipos: d.tipos || [] };
      // Solo si el club la ha activado: casi siempre la taquilla está en otro sitio
      b.hidden = !d.venta_en_puerta || !yo.venta.tipos.length;
      if (b.hidden) $("puertaVenta").hidden = true;
      if (!$("puertaVenta").hidden) pintarListaVenta();
    } catch { b.hidden = true; }
  }
  function pintarListaVenta() {
    const yo = puerta; if (!yo || !yo.venta) return;
    const caja = $("puertaVentaLista"); caja.textContent = "";
    let total = 0;
    for (const x of yo.venta.tipos) {
      total += Number(x.puerta) || 0;
      if (!mismaZona(x.zona)) continue;
      const fila = Object.assign(document.createElement("div"), { className: "venta-fila" });
      const mas = Object.assign(document.createElement("button"), { type: "button", className: "btn principal" });
      mas.append(Object.assign(document.createElement("b"), { textContent: `+1 ${[x.nombre, x.zona].filter(Boolean).join(" · ")}` }),
        Object.assign(document.createElement("span"), { textContent: `${eurosCortos(x.precio_cent)} · ${fmtNum(x.puerta)} en la puerta · quedan ${fmtNum(x.quedan)}` }));
      mas.disabled = x.quedan <= 0;
      mas.onclick = () => venderEnPuerta(x, mas, false);
      const menos = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: "−1" });
      menos.setAttribute("aria-label", `Deshacer la última venta de ${x.nombre}`);
      menos.disabled = !(x.puerta > 0);
      menos.onclick = () => venderEnPuerta(x, menos, true);
      fila.append(mas, menos); caja.appendChild(fila);
    }
    $("puertaVentaTotal").textContent = `${fmtNum(total)} vendida${total === 1 ? "" : "s"} en la puerta en este partido`;
  }
  async function venderEnPuerta(x, btn, deshacer) {
    const yo = puerta; if (!yo) return;
    btn.disabled = true;
    try {
      const r = await rpcPuerta(deshacer ? "anular_venta_puerta" : "venta_puerta", { p_negocio: yo.negocio.id, p_tipo: x.id }, 8000);
      if (puerta !== yo) return;
      Object.assign(x, r);
      if (!deshacer) { yo.hoy++; pitar(true); if (navigator.vibrate) navigator.vibrate(60); }
      else yo.hoy = Math.max(0, yo.hoy - 1);
      pintarListaVenta(); pintarPuertaEstado();
      $("puertaVentaMsg").textContent = deshacer ? `Deshecha la última de ${x.nombre}.` : `Apuntada: ${x.nombre}, ${eurosCortos(x.precio_cent)}. Que pase.`;
    } catch (e) {
      if (puerta !== yo) return;
      $("puertaVentaMsg").textContent = e.message === "red" ? "Sin conexión: la venta no se ha apuntado. Apúntala cuando vuelva la red." : textoEntradas(e);
      pintarListaVenta();
    }
  }
  $("puertaVender").addEventListener("click", () => {
    const v = $("puertaVenta"); v.hidden = !v.hidden;
    $("puertaVender").setAttribute("aria-expanded", String(!v.hidden));
    if (!v.hidden) { $("puertaVentaMsg").textContent = ""; pintarListaVenta(); const b = v.querySelector("button:not([disabled])"); if (b) b.focus(); }
  });
  $("puertaVentaCerrar").addEventListener("click", () => { $("puertaVenta").hidden = true; $("puertaVender").setAttribute("aria-expanded", "false"); $("puertaMas").focus(); });

  // «Opciones»: zona, número y venta en un solo botón, para que la barra no se corte en el móvil
  const MENU_PUERTA = ["puertaModoBarra", "puertaBarraNombre", "puertaZonaBtn", "puertaNumeroBtn", "puertaVender"];
  function abrirMenuPuerta(abrir) {
    $("puertaMenu").hidden = !abrir; $("puertaMas").setAttribute("aria-expanded", String(abrir));
    if (abrir) { const b = MENU_PUERTA.map($).find((x) => !x.hidden); if (b) b.focus(); }
  }
  function pintarMasPuerta() {
    const hay = MENU_PUERTA.some((id) => !$(id).hidden);
    $("puertaMas").hidden = !hay; if (!hay) abrirMenuPuerta(false);
  }
  const vigilaMenu = new MutationObserver(pintarMasPuerta);
  MENU_PUERTA.forEach((id) => vigilaMenu.observe($(id), { attributes: true, attributeFilter: ["hidden"] }));
  $("puertaMas").addEventListener("click", () => abrirMenuPuerta($("puertaMenu").hidden));
  $("puertaMenuCerrar").addEventListener("click", () => { abrirMenuPuerta(false); $("puertaMas").focus(); });
  // Al elegir una opción se cierra el menú y se abre su cuadro (el botón ya ha hecho su trabajo)
  $("puertaMenu").addEventListener("click", (e) => { if (MENU_PUERTA.some((id) => e.target.closest("#" + id))) abrirMenuPuerta(false); });

  async function encenderCamaraPuerta() {
    const yo = puerta;
    if (!yo || yo.flujo || yo.encendiendo || document.hidden || !yo.negocio) return;
    yo.encendiendo = true;
    const v = $("puertaVideo");
    try {
      if (!yo.leerQR) yo.leerQR = await crearLectorQR();
      const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      // Si mientras tanto se cerró la puerta o se ocultó la página, se apaga sin usarla
      if (puerta !== yo || document.hidden) { f.getTracks().forEach((t) => t.stop()); return; }
      yo.flujo = f; v.srcObject = f; await v.play();
      if (navigator.wakeLock) { try { yo.bloqueo = await navigator.wakeLock.request("screen"); } catch {} }
      textoPuerta(mensajeReposo(yo));
      const vuelta = yo.vuelta = {};
      const paso = async () => {
        if (puerta !== yo || yo.vuelta !== vuelta) return;
        // Con la venta en la puerta abierta no se lee nada: el dueño está cobrando
        if (!yo.ocupado && !yo.resultadoVisible && $("puertaVenta").hidden && $("puertaNumero").hidden && $("puertaCopas").hidden && v.readyState >= 2 && v.videoWidth) {
          const texto = await yo.leerQR(v);
          if (puerta === yo && texto) {
            const serie = serieDeTexto(texto), codigo = serie ? null : codigoEntradaDeTexto(texto), ahora = Date.now();
            const venta = serie || codigo ? null : ventaDeTexto(texto);
            // El mismo carnet sigue delante de la cámara: no se vuelve a leer en unos segundos
            const clave = serie || codigo || texto;
            if (!(clave === yo.ultima && ahora - yo.ultimaEn < 4000)) {
              yo.ultima = clave; yo.ultimaEn = ahora;
              if (serie) await (yo.modoBarra ? procesarCopas(serie) : procesarCarnet(serie));
              else if (codigo) await procesarEntradaPartido(codigo);
              else if (venta) await procesarVentaTaquilla(venta.codigo, venta.evento);
              else mostrarResultadoPuerta("error", "Ese QR no es un carnet ni una entrada", "", "Pide el carnet del móvil (Apple Wallet o Google Wallet) o la entrada del partido.");
            }
          }
        }
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    } catch (e) {
      if (puerta === yo) textoPuerta(errorCamara(e));
    } finally { yo.encendiendo = false; }
  }
  function apagarCamaraPuerta() {
    if (!puerta) return;
    puerta.vuelta = null;
    if (puerta.flujo) puerta.flujo.getTracks().forEach((t) => t.stop());
    puerta.flujo = null; $("puertaVideo").srcObject = null;
    if (puerta.bloqueo) { try { puerta.bloqueo.release(); } catch {} puerta.bloqueo = null; }
  }

  async function empezarPuerta(negocio) {
    const yo = puerta; if (!yo) return;
    yo.negocio = negocio; guardarLocal(CLAVE_PUERTA_NEGOCIO, negocio);
    const zg = leerLocal(CLAVE_PUERTA_ZONA, null);
    yo.zona = zg && zg.negocio === negocio.id && typeof zg.zona === "string" ? zg.zona : null; yo.zonas = [];
    $("puertaElegir").hidden = true; $("puertaNegocio").textContent = negocio.nombre;
    yo.modoBarra = esOcio(negocio) && (rolEn(negocio.id) === "camarero" || (rolEn(negocio.id) !== "taquilla" && modoBarraGuardado(negocio.id))); pintarBotonesBarra();
    if (negocio.plan && !planConPuerta(negocio)) { yo.sinPlan = true; pintarPuertaEstado(); return textoPuerta(MSG_PLAN_PUERTA); }
    pintarPuertaEstado(); textoPuerta("Abriendo la cámara…");
    encenderCamaraPuerta();
    await sincronizarPuerta();
    await cargarListaPuerta();
    sincronizarBarra(); await cargarListaBarra();
    if (puerta === yo) yo.relojLista = setInterval(() => { cargarListaPuerta(); cargarListaBarra(); }, 5 * 60 * 1000);
  }
  async function abrirPuerta() {
    if (puerta) return;
    $("ficha").hidden = true;
    let audio = null;
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { audio = new AC(); if (audio.resume) audio.resume().catch(() => {}); } } catch {}
    const yo = puerta = { lista: new Map(), hoy: 0, enLinea: navigator.onLine !== false, audio, negocio: null };
    $("puertaNegocio").textContent = "Modo puerta"; $("puertaResultado").hidden = true; $("puertaElegir").hidden = true;
    $("puerta").hidden = false; pintarPuertaEstado(); textoPuerta("Preparando la puerta…");
    $("puertaSalir").focus();
    let negocios = null;
    try { negocios = await Promise.race([leer("negocios?select=id,nombre,plan,linea,puerta_varias_entradas,tipo_negocio&order=nombre"), new Promise((ok, ko) => setTimeout(() => ko(new Error("red")), 6000))]); } catch {}
    if (puerta !== yo) return;
    // Clubes en los que lleva la taquilla (llegan por mis_puertas, no por la tabla negocios)
    if (negocios) negocios = negocios.concat(todosNegocios.filter((t) => esPersonal(t.rol) && !negocios.some((x) => x.id === t.id)).map(({ id, nombre, plan, linea, tipo_negocio }) => ({ id, nombre, plan, linea, tipo_negocio })));
    if (!negocios) {
      const guardado = leerLocal(CLAVE_PUERTA_NEGOCIO, null);
      if (guardado && guardado.id) { yo.enLinea = false; return empezarPuerta(guardado); }
      return textoPuerta("Sin conexión. Abre el modo puerta con conexión la primera vez.");
    }
    if (!negocios.length) return textoPuerta("No tienes ningún negocio.");
    if (negocios.length === 1) return empezarPuerta(negocios[0]);
    const activo = negocios.find((n) => n.id === negocioActivoId);
    if (activo) return empezarPuerta(activo);
    // Trabajas en varios negocios: la puerta es de uno
    const caja = $("puertaElegirLista"); caja.textContent = "";
    negocios.forEach((n) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "btn ancho"; b.textContent = n.nombre;
      b.onclick = () => empezarPuerta(n);
      caja.appendChild(b);
    });
    textoPuerta("Elige de qué negocio es esta puerta.");
    $("puertaElegir").hidden = false; caja.firstChild.focus();
  }
  function cerrarPuerta() {
    if (!puerta) return;
    apagarCamaraPuerta();
    clearTimeout(puerta.relojResultado); clearInterval(puerta.relojLista);
    if (puerta.audio) { try { puerta.audio.close(); } catch {} }
    puerta = null;
    $("puerta").hidden = true; $("puertaResultado").hidden = true; $("puertaElegir").hidden = true; $("puertaVenta").hidden = true; $("puertaVender").hidden = true; $("puertaZona").hidden = true; $("puertaCopas").hidden = true; $("puertaModoBarra").hidden = true; $("puertaBarraNombre").hidden = true; $("puertaZonaBtn").hidden = true; $("puertaMenu").hidden = true;
    if (esTaquilla()) { pintarTaquilla(); $("taqAbrir").focus(); }
    else if (!$("btnPuerta").hidden) $("btnPuerta").focus();
  }
  $("btnPuerta").onclick = abrirPuerta;
  $("puertaSalir").onclick = cerrarPuerta;
  $("puertaResultado").onclick = ocultarResultadoPuerta;
  document.addEventListener("keydown", (ev) => { if (puerta && ev.key === "Escape") cerrarPuerta(); });
  document.addEventListener("visibilitychange", () => {
    if (!puerta) return;
    if (document.hidden) apagarCamaraPuerta();
    else { encenderCamaraPuerta(); if (puerta.negocio && puerta.diaLista && puerta.diaLista !== clavePeriodo()) cargarListaPuerta(); }
  });

  let fichaSerie = null;
  const pantallaGrande = () => matchMedia("(min-width:1280px)").matches;
  var fichaEscaneada = false; // (var: la ficha se puede abrir antes de llegar a esta línea)
  async function mostrarFicha(serie, opciones = {}) {
    if (vistaActual !== "clientes") verVista("clientes");
    cerrarGestion();
    const f = $("ficha"), nom = $("fichaNombre"), det = $("fichaDetalle"), bt = $("fichaBotones");
    f.hidden = false; nom.textContent = "Buscando la tarjeta…"; det.textContent = ""; bt.textContent = ""; $("fichaCuenta").textContent = ""; $("fichaPuntos").textContent = "";
    // «Escanear otra» solo si la ficha se abrió escaneando (desde la lista no aporta); al repintar la misma ficha se mantiene
    if (serie !== fichaSerie || opciones.escaneada) fichaEscaneada = !!opciones.escaneada;
    fichaSerie = serie; document.querySelectorAll("li.cliente").forEach((li) => li.classList.toggle("activo", li.dataset.serie === serie));
    $("fichaHistorial").hidden = true; if ($("fichaCorreo")) $("fichaCorreo").hidden = true; $("fichaCobro").hidden = true; $("fichaSumar").hidden = true; $("fichaPremios").hidden = true; puntosAbierta = null; $("fichaCuenta").title = ""; $("fichaCuenta").className = "cuenta"; $("fichaPuntos").hidden = false; $("fichaTituloHist").textContent = "Visitas";
    if (!pantallaGrande()) f.scrollIntoView({ behavior: "smooth", block: "center" });
    const boton = (txt, fn, principal) => { const b = document.createElement("button"); b.className = principal ? "btn principal" : "btn"; b.textContent = txt; b.onclick = fn; bt.appendChild(b); };
    const otra = () => { if (fichaEscaneada) boton("Escanear otra", abrirEscaner); };
    try {
      const r = await leer(`tarjetas?select=serie,nombre_cliente,sellos,puntos,baja_en,negocio_id,clase,saldo_centimos,importe_centimos,caduca_en,dedicatoria,numero_socio,modalidad,zona,valido_desde,copas,una_por_dia,correo,correo_estado,correo_error,correo_enviado_en,negocio:negocios(nombre,tipo,premio,unidad_singular,unidad_plural,visitas_para_premio,color_etiquetas,color_fondo,puntos_por_euro,premios_puntos)&serie=eq.${encodeURIComponent(serie)}`);
      if (!r.length) { nom.textContent = "Tarjeta no encontrada"; det.textContent = "No es de tu negocio o se ha borrado."; otra(); return; }
      const t = r[0], total = t.negocio.visitas_para_premio;
      if (negocioActivoId && t.negocio_id !== negocioActivoId) {
        const suyo = todosNegocios.find((n) => n.id === t.negocio_id);
        nom.textContent = "Es de otro negocio";
        det.textContent = `Esta tarjeta es de ${t.negocio.nombre} y ahora estás trabajando en ${nombresNegocio || "otro negocio"}.`;
        if (suyo) boton(`Cambiar a ${suyo.nombre}`, () => { cambiarNegocio(suyo.id); mostrarFicha(t.serie); }, true);
        otra(); return;
      }
      if (t.clase === "regalo") { fichaRegalo(t, boton, otra); return; }
      if (t.clase === "socio") { fichaSocio(t, boton, otra); return; }
      if (t.baja_en) { nom.textContent = "Cliente dado de baja"; det.textContent = `Esta tarjeta de ${t.negocio.nombre} se anuló el ${new Date(t.baja_en).toLocaleDateString("es-ES")} y ya no se puede usar.`; otra(); return; }
      if (t.negocio.tipo === "puntos") { fichaPuntosCliente(t, boton, otra, opciones); return; }
      colores[t.serie] = t.negocio;
      nom.textContent = t.nombre_cliente;
      const bono = t.negocio.tipo === "bono", quedan = Math.max(0, total - t.sellos);
      det.textContent = `${t.negocio.nombre} · ` + (bono ? (quedan ? `${quedan} ${unidad(t.negocio, quedan)} disponibles` : "bono terminado") : t.sellos >= total ? "¡tiene el premio!" : `le quedan ${quedan}`);
      $("fichaCuenta").innerHTML = "";
      if (bono) $("fichaCuenta").append(String(quedan), Object.assign(document.createElement("small"), { textContent: ` de ${total}` }));
      else $("fichaCuenta").append(String(t.sellos), Object.assign(document.createElement("small"), { textContent: `/${total}` }));
      puntos($("fichaPuntos"), t.sellos, total, t.negocio.color_etiquetas, bono);
      const hacer = (accion) => async (ev) => { const btn = ev.currentTarget; if (await accionar(t.serie, accion, btn)) { if (pantallaGrande()) setTimeout(() => mostrarFicha(t.serie), 400); else f.hidden = true; } };
      if (bono) {
        if (t.sellos >= total) boton("Renovar bono", hacer("canje"), true); else boton(`Usar ${t.negocio.unidad_singular}`, hacer("sello"), true);
        if (t.sellos > 0 && t.sellos < total) boton("Renovar bono", hacer("canje"));
      } else if (t.sellos >= total) boton("Canjear premio", hacer("canje"), true); else boton("Sellar visita", hacer("sello"), true);
      if (t.sellos > 0) boton(bono ? "Devolver una sesión" : "Quitar un sello", hacer("anulacion"));
      boton("Pasar a otro móvil", () => pasarAOtroMovil(t.serie, t.nombre_cliente));
      boton("Tarjeta en PDF", (ev) => descargarPdf(t, ev.currentTarget));
      otra();
      if (misNegocios.some((n) => n.id === t.negocio_id)) {
        const b = document.createElement("button"); b.className = "btn peligro"; b.textContent = "Dar de baja";
        b.onclick = () => darDeBaja(t.serie, t.nombre_cliente); bt.appendChild(b);
      }
      cargarHistorial(t.serie, t.negocio);
    } catch (e) {
      nom.textContent = "No se pudo leer la tarjeta"; det.textContent = MENSAJES[e.message] || e.message; otra();
    }
  }

  // ── Ficha de una tarjeta de puntos: sumar por el importe del ticket, canjear premios y deshacer ──
  let puntosAbierta = null;
  const MENSAJES_PUNTOS = {
    importe_no_valido: "Escribe el importe del ticket, por ejemplo 23,50 (como mucho 10.000 €).",
    importe_sin_puntos: "Ese importe no llega a 1 punto.",
    cobro_repetido: "Acabas de sumar ese mismo importe. Si de verdad es otro ticket, espera unos segundos.",
    canje_repetido: "Acabas de canjear ese premio. Si de verdad es otro, espera unos segundos.",
    puntos_maximos: "La tarjeta ha llegado al máximo de puntos.",
    puntos_insuficientes: "No tiene puntos suficientes para ese premio.",
    premio_no_encontrado: "Ese premio ya no está en el catálogo. Vuelve a abrir la ficha.",
    puntos_ya_gastados: "No se puede deshacer: ya ha gastado esos puntos en un premio. Deshaz primero el canje.",
    ya_devuelto: "Ese movimiento ya se había deshecho.",
    devolucion_solo_dueno: "Han pasado más de 30 minutos: solo el dueño puede deshacerlo.",
    movimiento_no_encontrado: "No se encontró ese movimiento.",
    programa_sin_puntos: "El negocio ya no tiene programa de puntos.",
    no_es_de_puntos: "Esta tarjeta no es de puntos.",
    pago_pendiente: "No se pueden sumar puntos: la suscripción tiene un pago pendiente. Escríbenos a caserojavier3@gmail.com para renovarla.",
  };
  const msgPuntos = (e) => MENSAJES_PUNTOS[e.message] || MENSAJES[e.message] || e.message;
  async function accionPuntos(cuerpo) {
    const d = await llamarFuncion("puntos", cuerpo);
    const partes = [];
    if (d.dispositivos > 0) partes.push(d.avisos && d.avisos.enviados ? "iPhone actualizado." : "No se pudo avisar al iPhone.");
    if (d.google && d.google.estado === 200) partes.push("Android actualizado.");
    else if (d.google && d.google.estado !== 404) partes.push("No se pudo actualizar Google Wallet.");
    return { d, partes: partes.join(" ") };
  }
  function fichaPuntosCliente(t, boton, otra, opciones) {
    const n = t.negocio, saldo = t.puntos || 0, esDueno = misNegocios.some((x) => x.id === t.negocio_id);
    puntosAbierta = t; colores[t.serie] = n;
    $("fichaNombre").textContent = t.nombre_cliente;
    $("fichaPuntos").hidden = true; $("fichaTituloHist").textContent = "Movimientos";
    const ppe = n.puntos_por_euro || 1;
    $("fichaDetalle").textContent = `${n.nombre} · ${ppe === 1 ? "1 punto" : `${ppe} puntos`} por cada euro`;
    const cuenta = $("fichaCuenta"); cuenta.textContent = "";
    cuenta.append(saldo.toLocaleString("es-ES"), Object.assign(document.createElement("small"), { textContent: saldo === 1 ? " punto" : " puntos" }));
    cuenta.title = "Puntos disponibles";
    $("fichaSumar").hidden = false; $("sumarImporte").value = ""; $("sumarMsg").textContent = ""; $("sumarMsg").className = "msg"; $("sumarVista").textContent = "";
    if (pantallaGrande() || opciones.foco === "importe") $("sumarImporte").focus();
    // Catálogo: se puede canjear lo que le llega con sus puntos
    const caja = $("fichaPremios"), ul = $("fichaPremiosLista"); ul.textContent = ""; caja.hidden = false;
    const cat = catalogo(n);
    if (!cat.length) {
      ul.append(Object.assign(document.createElement("li"), { className: "vacio", textContent: esDueno ? "Todavía no hay premios. Añádelos en «Programa»." : "Todavía no hay premios en el catálogo." }));
    }
    for (const p of cat) {
      const li = document.createElement("li");
      const nomP = Object.assign(document.createElement("span"), { className: "nom-premio", textContent: p.nombre });
      const faltan = p.puntos - saldo;
      const coste = Object.assign(document.createElement("span"), { className: "coste", textContent: textoPuntos(p.puntos) + (faltan > 0 ? ` · le faltan ${faltan.toLocaleString("es-ES")}` : "") });
      const b = document.createElement("button"); b.type = "button"; b.className = faltan > 0 ? "btn" : "btn principal"; b.textContent = "Canjear";
      b.disabled = faltan > 0;
      b.setAttribute("aria-label", `Canjear ${p.nombre} por ${textoPuntos(p.puntos)}`);
      b.onclick = () => canjearPremioPuntos(t, p, b);
      li.append(nomP, b, coste); ul.appendChild(li);
    }
    boton("Pasar a otro móvil", () => pasarAOtroMovil(t.serie, t.nombre_cliente));
    boton("Tarjeta en PDF", (ev) => descargarPdf(t, ev.currentTarget));
    otra();
    if (esDueno) {
      const b = document.createElement("button"); b.className = "btn peligro"; b.textContent = "Dar de baja";
      b.onclick = () => darDeBaja(t.serie, t.nombre_cliente); $("fichaBotones").appendChild(b);
    }
    cargarHistorial(t.serie, n, "puntos");
  }
  $("sumarImporte").addEventListener("input", () => {
    const t = puntosAbierta; $("sumarMsg").textContent = ""; if (!t) return;
    const c = centimos($("sumarImporte").value), v = $("sumarVista"); v.textContent = "";
    if (!c) return;
    const p = puntosDe(c, t.negocio.puntos_por_euro);
    if (p < 1) { v.textContent = "No llega a 1 punto."; return; }
    v.append("Sumará ", Object.assign(document.createElement("strong"), { textContent: textoPuntos(p) }), ` · tendrá ${textoPuntos((t.puntos || 0) + p)}`);
  });
  $("fichaSumar").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = puntosAbierta, m = $("sumarMsg"); if (!t) return;
    const c = centimos($("sumarImporte").value);
    m.className = "msg error";
    if (!c || c <= 0 || c > 1000000) { m.textContent = MENSAJES_PUNTOS.importe_no_valido; $("sumarImporte").focus(); return; }
    if (puntosDe(c, t.negocio.puntos_por_euro) < 1) { m.textContent = MENSAJES_PUNTOS.importe_sin_puntos; return; }
    const b = $("sumarBoton"); b.disabled = true; m.className = "msg"; m.textContent = "Sumando…";
    try {
      const { d, partes } = await accionPuntos({ accion: "sumar", serie: t.serie, centimos: c });
      m.className = "msg ok"; m.textContent = "";
      aviso(`+${textoPuntos(d.cantidad)} por ${euros(c)}. Ahora tiene ${textoPuntos(d.puntos)}. ${partes}`.trim(), "ok");
      if (navigator.vibrate) navigator.vibrate(35);
      mostrarFicha(t.serie);
      if (vistaActual === "clientes") pintar();
    } catch (e) { m.className = "msg error"; m.textContent = msgPuntos(e); }
    finally { b.disabled = false; }
  });
  async function canjearPremioPuntos(t, p, b) {
    const saldo = t.puntos || 0;
    if (!confirm(`¿Canjear «${p.nombre}» por ${textoPuntos(p.puntos)}?\n\nPuntos ahora: ${saldo.toLocaleString("es-ES")}\nQuedarán: ${(saldo - p.puntos).toLocaleString("es-ES")}`)) return;
    b.disabled = true;
    try {
      const { d, partes } = await accionPuntos({ accion: "canjear", serie: t.serie, premio: p.id });
      aviso(`Canjeado: ${d.premio}. Le quedan ${textoPuntos(d.puntos)}. ${partes}`.trim(), "ok");
      if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    } catch (e) { aviso(msgPuntos(e), "error"); }
    mostrarFicha(t.serie);
    if (vistaActual === "clientes") pintar();
  }
  async function deshacerPuntos(f, serie) {
    const que = f.tipo === "canje_puntos" ? `el canje de «${f.concepto || "premio"}» (se le devuelven ${textoPuntos(f.puntos)})` : `la suma de ${textoPuntos(f.puntos)}`;
    if (!confirm(`¿Deshacer ${que}?`)) return;
    try {
      const { d, partes } = await accionPuntos({ accion: "deshacer", serie, movimiento: f.id });
      aviso(`Deshecho. Ahora tiene ${textoPuntos(d.puntos)}. ${partes}`.trim(), "ok");
    } catch (e) { aviso(msgPuntos(e), "error"); }
    mostrarFicha(serie);
    if (vistaActual === "clientes") pintar();
  }
  // Movimientos de una tarjeta de puntos: sumas, canjes y correcciones
  function pintarMovimientosPuntos(filas, serie) {
    const ol = $("fichaLista");
    const fmt = (d) => d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const sumas = filas.filter((f) => f.tipo === "puntos" && !f.devuelto);
    const canjes = filas.filter((f) => f.tipo === "canje_puntos" && !f.devuelto);
    const gastado = sumas.reduce((a, f) => a + (f.importe_centimos || 0), 0);
    $("fichaResumen").textContent = sumas.length
      ? `${sumas.length} ${sumas.length === 1 ? "compra" : "compras"} · ${euros(gastado)} en total` + (canjes.length ? ` · ${canjes.length} ${canjes.length === 1 ? "premio canjeado" : "premios canjeados"}` : "")
      : "Todavía no ha sumado puntos.";
    for (const f of filas) {
      let texto;
      if (f.tipo === "puntos") texto = `+${textoPuntos(f.puntos)}` + (f.importe_centimos ? ` · ticket de ${euros(f.importe_centimos)}` : "");
      else if (f.tipo === "canje_puntos") texto = `${f.concepto || "Premio"} · −${textoPuntos(f.puntos)}`;
      else if (f.tipo === "devolucion_puntos") texto = `Deshecho${f.concepto ? ` (${f.concepto})` : ""}`;
      else if (f.tipo === "alta") texto = "Se dio de alta";
      else continue;
      const li = document.createElement("li"); li.className = `${f.tipo} regalo`;
      const dia = document.createElement("span"); dia.className = "dia"; dia.textContent = fmt(new Date(f.fecha));
      const que = document.createElement("span"); que.className = "que"; que.textContent = texto + (f.devuelto ? " · deshecho" : "");
      if (f.tipo !== "alta") que.append(Object.assign(document.createElement("small"), { className: "autor", textContent: f.autor || f.quien || "" }));
      const num = document.createElement("span"); num.className = "n"; num.textContent = f.saldo_tras != null ? textoPuntos(f.saldo_tras) : "";
      li.append(dia, que, num);
      if ((f.tipo === "puntos" || f.tipo === "canje_puntos") && !f.devuelto) {
        const b = document.createElement("button"); b.type = "button"; b.className = "btn devolver"; b.textContent = "Deshacer";
        b.setAttribute("aria-label", f.tipo === "puntos" ? `Deshacer la suma de ${textoPuntos(f.puntos)}` : `Deshacer el canje de ${f.concepto || "premio"}`);
        b.onclick = () => deshacerPuntos(f, serie);
        num.append(b);
      }
      ol.appendChild(li);
    }
  }

  // ── Ficha de una tarjeta regalo: saldo, cobrar, recargar y movimientos ──
  let regaloAbierta = null;
  function fichaRegalo(t, boton, otra) {
    const nom = $("fichaNombre"), det = $("fichaDetalle"), esDueno = misNegocios.some((n) => n.id === t.negocio_id);
    regaloAbierta = t; colores[t.serie] = t.negocio;
    $("fichaPuntos").hidden = true; $("fichaTituloHist").textContent = "Movimientos";
    nom.textContent = t.nombre_cliente === "Tarjeta regalo" ? "Tarjeta regalo" : `Regalo para ${t.nombre_cliente}`;
    if (t.baja_en) { nom.textContent = "Tarjeta regalo anulada"; det.textContent = `Esta tarjeta regalo de ${t.negocio.nombre} se anuló el ${new Date(t.baja_en).toLocaleDateString("es-ES")} y ya no se puede usar.`; otra(); cargarHistorial(t.serie, t.negocio, true); return; }
    const caducada = regaloCaducado(t);
    const hasta = t.caduca_en ? new Date(t.caduca_en + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";
    det.textContent = `${t.negocio.nombre} · tarjeta regalo de ${euros(t.importe_centimos)}` + (caducada ? ` · caducó el ${hasta}` : hasta ? ` · válida hasta el ${hasta}` : " · sin caducidad");
    $("fichaCuenta").textContent = "";
    $("fichaCuenta").append(euros(t.saldo_centimos).replace(" €", ""), Object.assign(document.createElement("small"), { textContent: " €" }));
    $("fichaCuenta").title = "Saldo disponible";
    if (!caducada && t.saldo_centimos > 0) {
      $("fichaCobro").hidden = false; $("cobroImporte").value = ""; $("cobroMsg").textContent = ""; $("cobroMsg").className = "msg";
      if (pantallaGrande()) $("cobroImporte").focus();
    } else if (!caducada) {
      det.textContent += " · saldo gastado";
    }
    if (esDueno) boton("Recargar saldo", () => recargarRegalo(t));
    boton("Enviar enlace", () => enviarEnlaceRegalo(t));
    boton("Tarjeta en PDF", (ev) => descargarPdf(t, ev.currentTarget));
    otra();
    if (esDueno) {
      const b = document.createElement("button"); b.className = "btn peligro"; b.textContent = "Anular tarjeta";
      b.onclick = () => darDeBaja(t.serie, "esta tarjeta regalo", true); $("fichaBotones").appendChild(b);
    }
    cargarHistorial(t.serie, t.negocio, true);
  }
  // ── Ficha de un carnet de socio: si está al día, registrar entrada, renovar y movimientos ──
  function fichaSocio(t, boton, otra) {
    const nom = $("fichaNombre"), det = $("fichaDetalle"), cuenta = $("fichaCuenta"), esDueno = misNegocios.some((n) => n.id === t.negocio_id);
    colores[t.serie] = t.negocio;
    if (esPase(t)) return fichaPase(t, boton, otra, esDueno);
    $("fichaPuntos").hidden = true; $("fichaTituloHist").textContent = "Entradas y cuotas";
    if (t.baja_en) { nom.textContent = "Socio dado de baja"; det.textContent = `Este carnet de ${t.negocio.nombre} se anuló el ${new Date(t.baja_en).toLocaleDateString("es-ES")} y ya no se puede usar.`; otra(); cargarHistorial(t.serie, t.negocio, "socio"); return; }
    const vencida = cuotaVencida(t);
    nom.textContent = t.nombre_cliente;
    det.textContent = `${t.negocio.nombre} · socio nº ${numSocio(t.numero_socio)}${t.modalidad ? ` · ${t.modalidad}` : ""}${t.zona ? ` · entra por ${t.zona}` : ""} · ${vencida ? `la cuota venció el ${fechaLargaES(t.caduca_en)}` : `al día hasta el ${fechaLargaES(t.caduca_en)}`}`;
    pintarCorreoFicha(t, esDueno);
    cuenta.textContent = vencida ? "Vencida" : "Al día"; cuenta.className = `cuenta ${vencida ? "vencida" : "al-dia"}`;
    cuenta.title = vencida ? "La cuota está vencida" : "La cuota está pagada";
    if (!vencida) boton("Registrar entrada", (ev) => entradaSocio(t, ev.currentTarget), true);
    if (esDueno) boton("Renovar cuota", () => renovarSocio(t), vencida);
    boton("Enviar enlace", () => enviarEnlaceSocio(t));
    boton("Carnet en PDF", (ev) => descargarPdf(t, ev.currentTarget));
    if (esDueno) boton(t.correo ? "Reenviar por correo" : "Enviar por correo", () => enviarCarnetPorCorreo(t));
    if (esDueno) boton(t.modalidad ? "Cambiar modalidad" : "Poner modalidad", () => cambiarModalidadSocio(t));
    if (esDueno) boton(t.zona ? "Cambiar zona" : "Poner zona", () => cambiarZonaSocio(t));
    otra();
    if (esDueno) {
      const b = document.createElement("button"); b.className = "btn peligro"; b.textContent = "Dar de baja";
      b.onclick = () => darDeBaja(t.serie, t.nombre_cliente, "socio"); $("fichaBotones").appendChild(b);
    }
    cargarHistorial(t.serie, t.negocio, "socio");
  }
  // Pase de eventos y ocio: copas que le quedan, días, entrada, recargar copas y añadir días
  function fichaPase(t, boton, otra, esDueno) {
    const nom = $("fichaNombre"), det = $("fichaDetalle"), cuenta = $("fichaCuenta");
    $("fichaPuntos").hidden = true; $("fichaTituloHist").textContent = "Entradas y copas";
    if (t.baja_en) { nom.textContent = "Pase dado de baja"; det.textContent = `Este pase de ${t.negocio.nombre} se anuló el ${new Date(t.baja_en).toLocaleDateString("es-ES")} y ya no se puede usar.`; otra(); cargarHistorial(t.serie, t.negocio, "socio"); return; }
    const terminado = cuotaVencida(t), hoy = hoyLocal(), espera = t.valido_desde && t.valido_desde > hoy;
    nom.textContent = t.nombre_cliente;
    det.textContent = `${t.negocio.nombre} · pase nº ${numSocio(t.numero_socio)}${t.modalidad ? ` · ${t.modalidad}` : ""} · vale ${diasPaseES(t.valido_desde, t.caduca_en)} · ${t.una_por_dia === false ? "puede entrar y salir" : "una entrada por día"}${terminado ? " · ya terminó" : espera ? " · aún no ha empezado" : ""}`;
    pintarCorreoFicha(t, esDueno);
    cuenta.textContent = textoCopas(t.copas); cuenta.className = `cuenta ${terminado || !t.copas ? "vencida" : "al-dia"}`;
    cuenta.title = terminado ? "El pase ya terminó: las copas que quedan no valen" : "Copas que le quedan";
    if (!terminado && !espera) boton("Registrar entrada", (ev) => entradaSocio(t, ev.currentTarget), true);
    if (!terminado && !espera && t.copas > 0) boton("Servir una copa", (ev) => copasDesdeFicha(t, -1, ev.currentTarget));
    if (!terminado && esDueno) boton("Recargar copas", (ev) => recargarCopasFicha(t, ev.currentTarget));
    if (esDueno) boton("Añadir días", () => ampliarPase(t));
    boton("Enviar enlace", () => enviarEnlaceSocio(t));
    boton("Pase en PDF", (ev) => descargarPdf(t, ev.currentTarget));
    if (esDueno) boton(t.correo ? "Reenviar por correo" : "Enviar por correo", () => enviarCarnetPorCorreo(t));
    otra();
    if (esDueno) {
      const b = document.createElement("button"); b.className = "btn peligro"; b.textContent = "Dar de baja";
      b.onclick = () => darDeBaja(t.serie, t.nombre_cliente, "socio"); $("fichaBotones").appendChild(b);
    }
    cargarHistorial(t.serie, t.negocio, "socio");
  }
  async function copasDesdeFicha(t, cambio, btn) {
    if (btn) btn.disabled = true;
    try {
      const r = await llamarFuncion("socio", { accion: "copas", negocio_id: t.negocio_id, serie: t.serie, cambio, barra: "Panel" });
      if (r.resultado !== "ok") throw new Error(r.resultado);
      aviso(cambio < 0 ? `Copa servida a ${t.nombre_cliente}: le ${r.copas === 1 ? "queda 1 copa" : `quedan ${fmtNum(r.copas)} copas`}. Su pase se actualiza solo.` : `Recargadas ${textoCopas(cambio)} a ${t.nombre_cliente}: ahora ${r.copas < 0 ? "" : "tiene "}${textoCopas(r.copas)}. Su pase se actualiza solo.`, "ok");
      if (navigator.vibrate) navigator.vibrate(35);
    } catch (e) {
      aviso(e.message === "aun_no" ? "Su pase aún no ha empezado: todavía no se pueden servir copas." : e.message === "vencida" ? "El pase ya terminó." : MENSAJES[e.message] || "No se pudo: " + e.message, "error");
    }
    mostrarFicha(t.serie); if (modoLista === "socios") pintar();
  }
  function recargarCopasFicha(t, btn) {
    const txt = prompt(`¿Cuántas copas recargas a ${t.nombre_cliente}? (de 1 a 100)\nAhora tiene ${textoCopas(t.copas)}. Cóbralas antes: OnceMore solo apunta las copas.`, "1");
    if (txt == null) return;
    const n = Number(String(txt).trim());
    if (!Number.isInteger(n) || n < 1 || n > 100) { aviso("Escribe un número de copas entre 1 y 100.", "error"); return; }
    copasDesdeFicha(t, n, btn);
  }
  async function ampliarPase(t) {
    const txt = prompt(`¿Hasta qué día vale ahora el pase de ${t.nombre_cliente}? (por ejemplo ${fechaDMA(t.caduca_en)})\nAhora vale ${diasPaseES(t.valido_desde, t.caduca_en)}. Las copas que le quedan valen también los días nuevos.`, "");
    if (txt == null) return;
    const hasta = fechaDeTexto(String(txt).trim());
    if (!hasta) { aviso("Escribe una fecha, por ejemplo 25/06/2027.", "error"); return; }
    if (hasta <= t.caduca_en) { aviso(`Tiene que ser después del ${fechaLargaES(t.caduca_en)}, que es su último día ahora.`, "error"); return; }
    try {
      const d = await llamarFuncion("socio", { accion: "dias", serie: t.serie, hasta });
      aviso(`Listo: el pase de ${t.nombre_cliente} vale hasta el ${fechaLargaES(d.caduca_en)}. Se actualiza solo en su móvil.`, "ok");
    } catch (e) { aviso(e.message === "fecha_no_valida" ? "Esa fecha no vale: el pase puede durar como mucho un año." : MENSAJES[e.message] || "No se pudo: " + e.message, "error"); }
    mostrarFicha(t.serie); if (modoLista === "socios") pintar();
  }
  // Tarjeta, carnet o tarjeta regalo en PDF (para quien no usa Wallet): en el móvil se comparte (WhatsApp,
  // correo, imprimir…); en el ordenador se descarga.
  async function descargarPdf(t, btn) {
    const texto = btn.textContent; btn.disabled = true; btn.textContent = "Preparando el PDF…";
    try {
      if (!(await asegurarSesion())) throw new Error("sin_sesion");
      const r = await fetch(`${SUPABASE_URL}/functions/v1/pdf`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ serie: t.serie }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `HTTP ${r.status}`); }
      const nombre = (r.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "tarjeta.pdf";
      const archivo = new File([await r.blob()], nombre, { type: "application/pdf" });
      const quien = t.clase === "regalo" && t.nombre_cliente === "Tarjeta regalo" ? "la tarjeta regalo" : t.nombre_cliente;
      if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo], title: nombre }); return; }
        catch (e) { if (e.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(archivo);
      const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      aviso(`PDF descargado: ${quien}. Imprímelo o envíaselo; la segunda página es para recortar.`, "ok");
    } catch (e) {
      aviso(MENSAJES[e.message] || "No se pudo crear el PDF: " + e.message, "error");
    } finally { btn.disabled = false; btn.textContent = texto; }
  }
  async function entradaSocio(t, btn) {
    if (btn) btn.disabled = true;
    try {
      await llamarFuncion("socio", { accion: "entrada", serie: t.serie });
      aviso(`Entrada registrada: ${t.nombre_cliente}, socio nº ${numSocio(t.numero_socio)}.`, "ok");
      if (navigator.vibrate) navigator.vibrate(35);
      if (pantallaGrande()) mostrarFicha(t.serie); else $("ficha").hidden = true;
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo registrar la entrada: " + e.message, "error"); if (btn) btn.disabled = false; }
  }
  // Altas: el campo «Zona» va escondido detrás de un enlace (se confundía con «Modalidad»).
  // Se abre al pulsarlo o si ya tiene algo escrito
  function verZona(boton, abrir) {
    const campo = $(boton.dataset.zona); campo.hidden = !abrir; boton.hidden = abrir; boton.setAttribute("aria-expanded", String(abrir));
  }
  document.querySelectorAll("[data-zona]").forEach((b) => {
    b.addEventListener("click", () => { verZona(b, true); $(b.dataset.zona).querySelector("input").focus(); });
    if ($(b.dataset.zona).querySelector("input").value.trim()) verZona(b, true);
  });

  // Modalidad del socio («Abono General», «Abono Oro»…): sale en su carnet, que se actualiza solo en el móvil
  async function cambiarModalidadSocio(t) {
    const txt = prompt(`Modalidad de ${t.nombre_cliente} (por ejemplo Abono General, Abono Oro o Cuota mensual).\nSale en su carnet, que se actualiza solo en el móvil.\n\nDéjalo vacío para quitarla.`, t.modalidad || "");
    if (txt == null) return;
    const modalidad = String(txt).trim().replace(/\s+/g, " ");
    if (modalidad === (t.modalidad || "")) return;
    if (modalidad.length > 40) { aviso("La modalidad puede tener como mucho 40 letras.", "error"); return; }
    try {
      await llamarFuncion("socio", { accion: "modalidad", serie: t.serie, modalidad: modalidad || null });
      aviso(modalidad ? `${t.nombre_cliente}: ${modalidad}. Su carnet se actualiza solo.` : `${t.nombre_cliente} ya no tiene modalidad.`, "ok");
      mostrarFicha(t.serie); if (modoLista === "socios") pintar();
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo cambiar la modalidad: " + e.message, "error"); }
  }

  // Zona del socio (Tribuna, Fondo…): solo entra por la puerta de su zona. Vacía: por cualquier puerta
  async function cambiarZonaSocio(t) {
    const txt = prompt(`¿Por qué zona entra ${t.nombre_cliente}? (por ejemplo Tribuna o Fondo)\nSi la puerta del campo está puesta en otra zona, su carnet saldrá en rojo.\n\nDéjalo vacío para que entre por cualquier puerta.`, t.zona || "");
    if (txt == null) return;
    const zona = String(txt).trim().replace(/\s+/g, " ");
    if (zona.length > 40) { aviso("La zona puede tener como mucho 40 letras.", "error"); return; }
    try {
      await rpcDatos("cambiar_zona_socio", { p_serie: t.serie, p_zona: zona || null });
      aviso(zona ? `${t.nombre_cliente} entra por ${zona}.` : `${t.nombre_cliente} entra por cualquier puerta.`, "ok");
      mostrarFicha(t.serie); if (modoLista === "socios") pintar();
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo cambiar la zona: " + e.message, "error"); }
  }
  async function renovarSocio(t) {
    const temporada = finTemporada(t.negocio_id), propuesta = temporada && temporada > (t.caduca_en || "") ? fechaDMA(temporada) : "1";
    const txt = prompt(`¿Cuántos meses de cuota ha pagado ${t.nombre_cliente}? (de 1 a 24)\nSi es un abono de temporada, escribe hasta qué día vale (por ejemplo 30/06/2027).\n\nCóbrala antes como siempre: OnceMore solo guarda la fecha.`, propuesta);
    if (txt == null) return;
    const valor = String(txt).trim(), hasta = fechaDeTexto(valor), meses = Number(valor);
    if (!hasta && (!Number.isInteger(meses) || meses < 1 || meses > 24)) { aviso(MENSAJES.cuota_no_valida, "error"); return; }
    if (hasta && hasta < hoyLocal()) { aviso("Esa fecha ya ha pasado: escribe la fecha en la que termina el abono.", "error"); return; }
    try {
      if (hasta) guardarTemporada(t.negocio_id, hasta);
      const d = await llamarFuncion("socio", hasta ? { accion: "renovar", serie: t.serie, hasta } : { accion: "renovar", serie: t.serie, meses });
      const partes = [];
      if (d.dispositivos > 0) partes.push(d.avisos && d.avisos.enviados ? "iPhone actualizado." : "No se pudo avisar al iPhone.");
      if (d.google && d.google.estado === 200) partes.push("Android actualizado.");
      else if (d.google && d.google.estado !== 404) partes.push("No se pudo actualizar Google Wallet.");
      aviso(`Cuota renovada: al día hasta el ${fechaLargaES(d.caduca_en)}. ${partes.join(" ")}`.trim(), "ok");
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo renovar: " + e.message, "error"); }
    mostrarFicha(t.serie);
    if (gestionAbierta()) pintarSocios();
    if (modoLista === "socios") pintar();
  }
  async function enviarEnlaceSocio(t) {
    try {
      const d = await llamarFuncion("socio", { accion: "enlace", serie: t.serie });
      await mostrarEnlaceRegalo({ ...d, socio: true, numero_socio: t.numero_socio, para: t.nombre_cliente, negocio: t.negocio.nombre }, false);
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo preparar el enlace: " + e.message, "error"); }
  }

  // Llamada a la función «regalo» y aviso de cómo han ido los avisos a los móviles
  async function accionRegalo(cuerpo) {
    const d = await llamarFuncion("regalo", cuerpo);
    if (modoLista === "regalos") pintar(); // saldo nuevo en la pestaña «Regalos»
    const partes = [];
    if (d.dispositivos > 0) partes.push(d.avisos && d.avisos.enviados ? "iPhone actualizado." : "No se pudo avisar al iPhone.");
    if (d.google && d.google.estado === 200) partes.push("Android actualizado.");
    else if (d.google && d.google.estado !== 404) partes.push("No se pudo actualizar Google Wallet.");
    return { d, partes: partes.join(" ") };
  }
  $("cobroImporte").addEventListener("input", () => { $("cobroMsg").textContent = ""; });
  $("fichaCobro").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = regaloAbierta, m = $("cobroMsg"); if (!t) return;
    const c = centimos($("cobroImporte").value);
    m.className = "msg error";
    if (!c || c <= 0) { m.textContent = "Escribe el importe que quieres cobrar, por ejemplo 18,90."; $("cobroImporte").focus(); return; }
    if (c > t.saldo_centimos) { m.textContent = `Solo le quedan ${euros(t.saldo_centimos)}. Cobra ${euros(t.saldo_centimos)} con la tarjeta regalo y el resto por otro medio.`; return; }
    if (!confirm(`¿Cobrar ${euros(c)} de la tarjeta regalo?\n\nSaldo ahora: ${euros(t.saldo_centimos)}\nQuedará: ${euros(t.saldo_centimos - c)}`)) return;
    const b = $("cobroBoton"); b.disabled = true; m.className = "msg"; m.textContent = "Cobrando…";
    try {
      const { d, partes } = await accionRegalo({ accion: "cobrar", serie: t.serie, importe_centimos: c });
      m.className = "msg ok"; m.textContent = "";
      aviso(`Cobrado ${euros(d.cobrado_centimos)}. Le quedan ${euros(d.saldo_centimos)}. ${partes}`.trim(), "ok");
      if (navigator.vibrate) navigator.vibrate(35);
      mostrarFicha(t.serie);
    } catch (e) { m.className = "msg error"; m.textContent = MENSAJES[e.message] || "No se pudo cobrar: " + e.message; }
    finally { b.disabled = false; }
  });
  async function devolverCobro(mov, importe, serie) {
    if (!confirm(`¿Devolver el cobro de ${euros(importe)}? El importe vuelve al saldo de la tarjeta regalo.`)) return;
    try {
      const { d, partes } = await accionRegalo({ accion: "devolver", movimiento_id: mov });
      aviso(`Devuelto ${euros(d.devuelto_centimos)}. Saldo: ${euros(d.saldo_centimos)}. ${partes}`.trim(), "ok");
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo devolver: " + e.message, "error"); }
    mostrarFicha(serie);
  }
  async function recargarRegalo(t) {
    const txt = prompt(`¿Cuánto saldo quieres añadir? (saldo actual: ${euros(t.saldo_centimos)}, máximo 1.000 €)\n\nCóbralo antes en tu caja.`, "");
    if (txt == null) return;
    const c = centimos(txt);
    if (!c || c < 100) { aviso("Escribe un importe de al menos 1 €, por ejemplo 20.", "error"); return; }
    // Si estaba caducada o caduca pronto, se alarga 1 año desde hoy
    const meses = regaloCaducado(t) || (t.caduca_en && new Date(t.caduca_en) - Date.now() < 180 * 864e5) ? 12 : null;
    if (!confirm(`¿Añadir ${euros(c)}? Quedará con ${euros(t.saldo_centimos + c)}.${meses ? "\n\nSu validez se alargará hasta dentro de 1 año." : ""}`)) return;
    try {
      const { d, partes } = await accionRegalo({ accion: "recargar", serie: t.serie, importe_centimos: c, meses });
      aviso(`Recargada con ${euros(d.recargado_centimos)}. Saldo: ${euros(d.saldo_centimos)}. ${partes}`.trim(), "ok");
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo recargar: " + e.message, "error"); }
    mostrarFicha(t.serie);
    if (vistaActual === "tarjeta") pintarRegalos();
  }
  async function enviarEnlaceRegalo(t) {
    try {
      const d = await llamarFuncion("regalo", { accion: "enlace", serie: t.serie });
      await mostrarEnlaceRegalo({ ...d, saldo_centimos: t.saldo_centimos, para: t.nombre_cliente === "Tarjeta regalo" ? "" : t.nombre_cliente, negocio: t.negocio.nombre }, false);
    } catch (e) { aviso(MENSAJES[e.message] || "No se pudo preparar el enlace: " + e.message, "error"); }
  }

  // ── Historial de visitas del cliente (fecha, día y hora de cada sello) ──
  async function cargarHistorial(serie, n, regalo = false) {
    const caja = $("fichaHistorial"), ol = $("fichaLista"); ol.textContent = ""; $("fichaResumen").textContent = "Cargando…"; caja.hidden = false;
    try {
      const filas = await rpc("historial_tarjeta", { p_serie: serie });
      if (regalo === "socio") { pintarMovimientosSocio(filas); return; }
      if (regalo === "puntos") { pintarMovimientosPuntos(filas, serie); return; }
      if (regalo) { pintarMovimientos(filas, serie); return; }
      const bono = n.tipo === "bono";
      const nombreTipo = { sello: bono ? "Sesión usada" : "Sello", canje: bono ? "Bono renovado" : "Premio canjeado", anulacion: bono ? "Sesión devuelta" : "Sello quitado", alta: "Se dio de alta" };
      const visitas = filas.filter((f) => f.tipo === "sello");
      const fmtDia = (d) => d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      const fmtHora = (d) => d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
      $("fichaResumen").textContent = visitas.length
        ? `${visitas.length} ${visitas.length === 1 ? "visita" : "visitas"} · última el ${fmtDia(new Date(visitas[0].fecha))} a las ${fmtHora(new Date(visitas[0].fecha))}`
        : "Todavía no tiene visitas selladas.";
      for (const f of filas) {
        const d = new Date(f.fecha), li = document.createElement("li"); li.className = f.tipo;
        const dia = document.createElement("span"); dia.className = "dia"; dia.textContent = `${fmtDia(d)}, ${fmtHora(d)}`;
        const que = document.createElement("span"); que.className = "que"; que.textContent = nombreTipo[f.tipo] + (f.tipo !== "alta" ? ` · ${f.quien}` : "");
        const num = document.createElement("span"); num.className = "n";
        num.textContent = f.tipo === "alta" ? "" : bono ? `quedan ${Math.max(0, n.visitas_para_premio - f.sellos_tras)}` : `${f.sellos_tras}/${n.visitas_para_premio}`;
        li.append(dia, que, num); ol.appendChild(li);
      }
    } catch (e) { $("fichaResumen").textContent = "No se pudo cargar el historial."; }
  }

  // Movimientos de una tarjeta regalo: emisión, cobros, recargas y devoluciones
  function pintarMovimientos(filas, serie) {
    const ol = $("fichaLista");
    const fmt = (d) => d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const nombre = { emision: "Creada", cobro: "Cobro", recarga: "Recarga", devolucion: "Devolución", enlace: "Enlace enviado", anulada: "Anulada" };
    const cobros = filas.filter((f) => f.tipo === "cobro" && !f.devuelto);
    // Los cobros devueltos no cuentan como gastado
    const gastado = cobros.reduce((a, f) => a + (f.importe_centimos || 0), 0);
    $("fichaResumen").textContent = cobros.length ? `${cobros.length} ${cobros.length === 1 ? "cobro" : "cobros"} · gastado ${euros(gastado)}` : "Todavía no se ha usado.";
    for (const f of filas) {
      if (!nombre[f.tipo]) continue;
      const li = document.createElement("li"); li.className = `${f.tipo} regalo`;
      const dia = document.createElement("span"); dia.className = "dia"; dia.textContent = fmt(new Date(f.fecha));
      const que = document.createElement("span"); que.className = "que";
      que.textContent = nombre[f.tipo] + (f.importe_centimos ? ` ${f.tipo === "cobro" ? "−" : "+"}${euros(f.importe_centimos)}` : "") + (f.devuelto ? " · devuelto" : "");
      // Quién lo hizo (correo y papel, guardados en el momento)
      que.append(Object.assign(document.createElement("small"), { className: "autor", textContent: f.autor || f.quien || "" }));
      const num = document.createElement("span"); num.className = "n"; num.textContent = f.saldo_tras != null ? euros(f.saldo_tras) : "";
      li.append(dia, que, num);
      if (f.tipo === "cobro" && !f.devuelto) {
        const b = document.createElement("button"); b.type = "button"; b.className = "btn devolver"; b.textContent = "Devolver";
        b.setAttribute("aria-label", `Devolver el cobro de ${euros(f.importe_centimos)}`);
        b.onclick = () => devolverCobro(f.id, f.importe_centimos, serie);
        num.append(b);
      }
      ol.appendChild(li);
    }
  }

  // Movimientos de un carnet de socio: alta, entradas, renovaciones, enlaces y baja
  function pintarMovimientosSocio(filas) {
    const ol = $("fichaLista");
    const fmt = (d) => d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const nombre = { emision: "Alta de socio", entrada: "Entrada", renovacion: "Cuota renovada", enlace: "Enlace enviado", anulada: "Baja", copa: "Copa servida", recarga_copas: "Copas recargadas", ampliacion: "Días añadidos" };
    const entradas = filas.filter((f) => f.tipo === "entrada"), pase = filas.some((f) => f.tipo === "copa" || f.tipo === "recarga_copas" || f.tipo === "ampliacion" || (f.tipo === "emision" && / · hasta \d{4}-/.test(f.concepto || "")));
    if (pase) nombre.emision = "Pase dado";
    const servidas = filas.filter((f) => f.tipo === "copa").reduce((s, f) => s + (Number(f.puntos) || 0), 0);
    $("fichaResumen").textContent = (entradas.length
      ? `${entradas.length} ${entradas.length === 1 ? "entrada" : "entradas"} · última el ${fmt(new Date(entradas[0].fecha))}`
      : "Todavía no tiene entradas registradas.") + (pase ? ` · ${textoCopas(servidas)} ${servidas === 1 ? "servida" : "servidas"}` : "");
    for (const f of filas) {
      if (!nombre[f.tipo]) continue;
      const li = document.createElement("li"); li.className = `${f.tipo} regalo`;
      const dia = document.createElement("span"); dia.className = "dia"; dia.textContent = fmt(new Date(f.fecha));
      const que = document.createElement("span"); que.className = "que"; que.textContent = nombre[f.tipo];
      // Alta y renovaciones: hasta cuándo quedó pagada la cuota (las anteriores a enero de 2027 no lo guardaban)
      const hasta = (f.tipo === "emision" || f.tipo === "renovacion") && /^hasta \d{4}-\d{2}-\d{2}$/.test(f.concepto || "") ? f.concepto.slice(6) : null;
      if (hasta) que.textContent += f.tipo === "renovacion" || !pase ? ` · pagada hasta el ${fechaLargaES(hasta)}` : "";
      const pasePor = f.tipo === "emision" && /^(.+) · hasta (\d{4}-\d{2}-\d{2})$/.exec(f.concepto || "");
      if (pasePor) que.textContent += ` · ${pasePor[1]}, hasta el ${fechaLargaES(pasePor[2])}${f.saldo_tras ? ` · ${textoCopas(f.saldo_tras)}` : ""}`;
      if (f.tipo === "ampliacion" && /^hasta \d{4}-\d{2}-\d{2}$/.test(f.concepto || "")) que.textContent += ` · ahora vale hasta el ${fechaLargaES(f.concepto.slice(6))}`;
      if (f.tipo === "copa" || f.tipo === "recarga_copas") que.textContent += `${f.tipo === "copa" ? (Number(f.puntos) > 1 ? ` · ${f.puntos}` : "") : ` · +${f.puntos}`} · quedan ${fmtNum(f.saldo_tras)}${f.concepto ? ` · ${f.concepto}` : ""}`;
      que.append(Object.assign(document.createElement("small"), { className: "autor", textContent: f.autor || f.quien || "" }));
      li.append(dia, que, Object.assign(document.createElement("span"), { className: "n" }));
      ol.appendChild(li);
    }
  }

  // ── Dar de baja a un cliente (solo dueños) ──
  async function darDeBaja(serie, nombre, regalo = false) {
    const ok = confirm(regalo === "socio"
      ? `¿Dar de baja a ${nombre} como socio?\n\nSe borrará su nombre y su carnet quedará anulado en el móvil. No se puede deshacer.`
      : regalo
      ? "¿Anular esta tarjeta regalo?\n\nQuedará anulada en el móvil y no se podrá usar el saldo que le quede. No se puede deshacer."
      : `¿Dar de baja a ${nombre}?\n\nSe borrará su nombre, su tarjeta quedará anulada en el móvil y dejará de contar en tu plan. No se puede deshacer.`);
    if (!ok) return;
    if (!(await asegurarSesion())) { pintar(); return; }
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/baja`, { method: "POST", headers: { ...cabeceras(), "content-type": "application/json" }, body: JSON.stringify({ serie }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { aviso(MENSAJES[d.error] || "No se pudo dar de baja: " + (d.error || r.status), "error"); return; }
      $("ficha").hidden = true;
      aviso(regalo === "socio" ? `${nombre} se ha dado de baja como socio. Su carnet queda anulado.` : regalo ? "Tarjeta regalo anulada." : `${nombre} se ha dado de baja. Su tarjeta queda anulada.`, "ok");
      if (regalo === "socio" && gestionAbierta()) pintarSocios();
      pintar(); if (misNegocios.length) rellenarAjustes();
    } catch (e) { aviso("Sin conexión: " + e.message, "error"); }
  }

  // Botón en espera: círculo girando y el resto de botones de la tarjeta bloqueados (evita dobles sellos)
  const ocupadas = new Set();
  function enEspera(boton, accion) {
    if (!boton) return () => {};
    const grupo = [...(boton.parentElement ? boton.parentElement.querySelectorAll("button") : [boton])];
    const antes = boton.innerHTML, ancho = boton.offsetWidth;
    grupo.forEach((b) => (b.disabled = true));
    boton.style.minWidth = ancho + "px"; boton.classList.add("cargando"); boton.setAttribute("aria-busy", "true");
    const txt = accion === "canje" ? "Canjeando…" : accion === "anulacion" ? "Deshaciendo…" : "Sellando…";
    boton.innerHTML = `<span class="giro" aria-hidden="true"></span>${txt}`;
    return () => { grupo.forEach((b) => (b.disabled = false)); boton.innerHTML = antes; boton.classList.remove("cargando"); boton.removeAttribute("aria-busy"); boton.style.minWidth = ""; };
  }

  async function accionar(serie, accion, boton) {
    if (ocupadas.has(serie)) return false;
    if (!(await asegurarSesion())) { pintar(); return false; }
    ocupadas.add(serie);
    const listo = enEspera(boton, accion);
    let data;
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/sellar`, {
        method: "POST", headers: { ...cabeceras(), "content-type": "application/json" },
        body: JSON.stringify({ serie, accion }),
      });
      data = await r.json().catch(() => ({}));
      if (!r.ok) { aviso(MENSAJES[data.error] || "No se pudo completar: " + (data.error || data.message || r.status), "error"); return false; }
    } catch (err) { aviso("Sin conexión con el servidor: " + err.message, "error"); return false; }
    finally { ocupadas.delete(serie); listo(); }

    const av = data.avisos, g = data.google;
    const partes = [];
    if (data.dispositivos > 0) partes.push(av.enviados ? "iPhone actualizado." : `Falló el aviso a iPhone: ${JSON.stringify(av.detalle)}`);
    if (g && g.estado === 200) partes.push("Android actualizado.");
    else if (g && g.estado !== 404) partes.push(`Falló Google Wallet: ${g.motivo || g.estado}`);
    if (!partes.length) partes.push("La tarjeta aún no está guardada en ningún móvil.");
    const fallo = (data.dispositivos > 0 && !av.enviados) || (g && g.estado !== 200 && g.estado !== 404);
    const bonoA = data.tipo === "bono";
    const que = accion === "canje" ? (bonoA ? "bono renovado" : "premio canjeado") : accion === "anulacion" ? (bonoA ? "sesión devuelta" : "sello anulado")
      : bonoA ? `le quedan ${data.quedan} ${data.unidad_plural || ""}` : `${data.sellos}/${data.visitas_para_premio}`;
    aviso(`${data.cliente}: ${que}. ${partes.join(" ")}`, fallo ? "error" : "ok");
    if (accion === "sello") animarCorte(serie, data);
    pintar();
    return true;
  }

  $("entrar").onclick = async () => {
    const m = $("loginMsg"); m.className = "msg"; m.textContent = "Entrando…"; $("entrar").disabled = true;
    try {
      await entrar($("email").value.trim(), $("pass").value);
      m.textContent = ""; $("pass").value = "";
      await empezarVerificacion();
    } catch (err) {
      m.className = "msg error";
      m.textContent = err.message === "invalid_credentials" ? "Email o contraseña incorrectos." : "No se pudo entrar: " + err.message;
    } finally { $("entrar").disabled = false; }
  };
  $("pass").addEventListener("keydown", (ev) => { if (ev.key === "Enter") $("entrar").click(); });
  $("email").addEventListener("keydown", (ev) => { if (ev.key === "Enter") $("pass").focus(); });
  function reiniciarPanel() { cerrarPuerta(); haySocios = false; todosNegocios = []; negocioActivoId = null; misNegociosTodos = []; guardarLocal(CLAVE_NEGOCIO_ACTIVO, null); document.body.classList.remove("eligiendo"); $("elegirNegocio").hidden = true; $("cambiarNegocio").hidden = true; document.body.classList.remove("varios-negocios"); funcionesTodas = FUNCIONES_TODAS.slice(); terminarConfiguracion(); $("btnPuerta").hidden = true; $("btnPuerta").classList.remove("principal"); $("btnEscanear").hidden = false; $("ficha").hidden = true; misNegocios = []; elegirModoLista("clientes"); $("pestanasClientes").hidden = true; pagoComprobado = false; $("avisoPago").hidden = true; document.querySelectorAll("#secciones [data-dueno]").forEach((b) => { b.hidden = true; }); $("navEntradas").hidden = true; $("taqVenta").hidden = true; taq.datos = null; taq.negocio = null; taq.ultima = null; taq.marcado.clear(); taq.tab = null; verVista("clientes"); }
  // Al salir se borran las listas de socios y pases de este móvil. Lo que falta por subir se queda: se sube al volver a entrar
  const borrarListas = () => { guardarLocal(CLAVE_PUERTA_LISTA, null); guardarLocal(CLAVE_BARRA_LISTA, null); };
  function salirConPendientes() {
    const u = usuarioActual(), n = pendientesPuerta().filter((x) => x.usuario === u).length + colaBarra().filter((x) => x.usuario === u).length;
    return !n || confirm(`Hay ${fmtNum(n)} ${n === 1 ? "lectura" : "lecturas"} sin subir en este dispositivo.\n\nSi sales ahora, vuelve a entrar aquí con la misma cuenta antes de 24 horas para no ${n === 1 ? "perderla" : "perderlas"}. ¿Salir?`);
  }
  $("salir").onclick = async () => { if (!salirConPendientes()) return; await cerrarSesion(); borrarListas(); reiniciarPanel(); pintar(); };
  $("salirCuenta").onclick = () => $("salir").click();
  $("verificar").onclick = verificar;
  $("codigo").addEventListener("keydown", (ev) => { if (ev.key === "Enter") verificar(); });
  $("reenviar").onclick = pedirCodigoCorreo;
  $("otraCuenta").onclick = async () => { await cerrarSesion(); mostrarPaso("clave"); $("email").focus(); };
  // ── Seguridad de la cuenta ──

  $("cerrarTodas").onclick = async () => {
    if (!confirm("Se cerrará la sesión en todos los móviles y ordenadores donde se haya entrado con tu cuenta, también en este. ¿Continuar?")) return;
    await cerrarSesion(true); reiniciarPanel();
    mostrarPaso("clave"); $("loginMsg").className = "msg ok"; $("loginMsg").textContent = "Listo: se ha cerrado la sesión en todos los dispositivos.";
  };
  $("recargar").onclick = pintar;
  $("corte").onclick = () => { $("corte").hidden = true; };
  $("bienvenida").onclick = () => { $("bienvenida").hidden = true; };
  $("btnEscanear").onclick = abrirEscaner;

  // Pantallas grandes: los botones de la puerta, escanear y dar de alta viven en el menú lateral (siempre a mano).
  // Se mueven, no se copian: conservan su estado (ocultos o no) y lo que hacen. En el móvil vuelven a su sitio.
  (() => {
    const caja = $("accionesMenu"), origen = document.querySelector("#vistaClientes .escanear");
    const botones = ["btnPuerta", "btnEscanear", "btnAltaSocio"].map($);
    const grande = matchMedia("(min-width:1200px)");
    const colocar = () => {
      if (grande.matches) botones.forEach((b) => { if (!b.title) b.title = b.textContent.trim(); caja.appendChild(b); });
      else botones.forEach((b) => origen.appendChild(b));
      caja.hidden = !grande.matches || esTaquilla();
    };
    // Desde otra sección, primero se va a Socios y después actúa el botón
    caja.addEventListener("click", (e) => { if (e.target.closest("button") && vistaActual !== "clientes") verVista("clientes"); }, true);
    grande.addEventListener("change", colocar);
    colocar();
    window.colocarAccionesMenu = colocar;
  })();
  // Cuenta como en una app: arriba tu cuenta, debajo un menú; cada opción abre su pantalla con una flecha para volver.
  // En el ordenador, el menú a la izquierda y la opción abierta a la derecha.
  var cuentaApp = (() => {
    const vista = $("vistaCuenta"), perfil = vista.querySelector('section[aria-labelledby="tituloCuenta"]');
    const ayuda = vista.querySelector('section[aria-labelledby="tituloAyuda"]'); if (!ayuda.id) ayuda.id = "ayudaCuenta";
    const ICONO = {
      funciones: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><path d="M17 13.5v7M13.5 17h7"/>',
      equipoTaquilla: '<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5V10a2 2 0 0 0 0 4v2.5A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5V14a2 2 0 0 0 0-4z"/><path d="M15 6.5v2M15 11v2M15 15.5v2"/>',
      seguridad: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><circle cx="12" cy="15.5" r="1.3"/>',
      ayudaCuenta: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 2-2.4 3.6"/><path d="M12 17.2h.01"/>',
    };
    const OPCIONES = [
      ["funciones", "Funciones del panel", "Qué usa tu negocio y qué ves en el panel"],
      ["equipoTaquilla", "Taquilla", "Quién lleva la puerta en los partidos"],
      ["seguridad", "Seguridad", "Sesiones abiertas y contraseña"],
      ["ayudaCuenta", "Ayuda", "Guía de uso y contacto"],
    ];
    const menu = Object.assign(document.createElement("nav"), { className: "menu-cuenta vidrio" }); menu.setAttribute("aria-label", "Ajustes de la cuenta");
    const volver = Object.assign(document.createElement("button"), { type: "button", className: "volver-cuenta" });
    volver.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>Cuenta</span>';
    perfil.after(menu); menu.after(volver);
    const filas = OPCIONES.map(([id, titulo, sub]) => {
      const sec = $(id); sec.classList.add("cuenta-sub");
      const b = Object.assign(document.createElement("button"), { type: "button", className: "fila-cuenta" }); b.dataset.sec = id;
      b.innerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[id]}</svg><span><b></b><small></small></span><svg class="flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
      b.querySelector("b").textContent = titulo; b.querySelector("small").textContent = sub;
      b.addEventListener("click", () => abrir(id, true));
      menu.appendChild(b);
      return [b, sec];
    });
    const escritorio = matchMedia("(min-width:1200px)");
    const visibles = () => filas.filter(([, s]) => !s.hidden);
    function sincronizar() {
      for (const [b, s] of filas) if (b.hidden !== s.hidden) b.hidden = s.hidden;
      const abierta = vista.dataset.abierta;
      if (abierta && $(abierta).hidden) delete vista.dataset.abierta;
      // En el ordenador, mientras no elija, se ve la primera opción disponible
      if (escritorio.matches && (!vista.dataset.abierta || vista.dataset.auto) && visibles().length && vista.dataset.abierta !== visibles()[0][1].id) abrir(visibles()[0][1].id, false, true);
    }
    function abrir(id, foco, auto) {
      vista.dataset.abierta = id;
      if (auto) vista.dataset.auto = "1"; else delete vista.dataset.auto;
      for (const [b, s] of filas) { const si = s.id === id; s.classList.toggle("abierta", si); if (si) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
      if (!escritorio.matches) { window.scrollTo({ top: 0 }); if (foco) volver.focus(); }
    }
    function alMenu() {
      const id = vista.dataset.abierta; delete vista.dataset.abierta; delete vista.dataset.auto;
      filas.forEach(([b, s]) => { s.classList.remove("abierta"); b.removeAttribute("aria-current"); });
      window.scrollTo({ top: 0 });
      const b = menu.querySelector(`[data-sec="${id}"]`); if (b) b.focus();
    }
    volver.addEventListener("click", alMenu);
    new MutationObserver(sincronizar).observe(vista, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
    escritorio.addEventListener("change", () => { if (!escritorio.matches) alMenu(); sincronizar(); });
    // Al entrar en Cuenta: en el móvil, siempre el menú
    return { reiniciar() { if (!escritorio.matches) { delete vista.dataset.auto; delete vista.dataset.abierta; filas.forEach(([b, s]) => { s.classList.remove("abierta"); b.removeAttribute("aria-current"); }); } sincronizar(); } };
  })();
  // Menú de abajo en el móvil: si no caben todas las secciones, las últimas van a «Más».
  // Quien solo escanea (trabajadores y taquilla) tiene en el centro un botón con la cámara.
  (() => {
    const nav = $("secciones"), estrecho = matchMedia("(max-width:999px)"), conMenuLateral = matchMedia("(min-width:1200px)");
    const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const CAMARA = '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2h5.8l1.4 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.4"/>';
    const mas = Object.assign(document.createElement("button"), { type: "button", className: "nav-mas", hidden: true });
    mas.innerHTML = svg('<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>') + "<span>Más</span>";
    mas.setAttribute("aria-haspopup", "true"); mas.setAttribute("aria-expanded", "false"); mas.setAttribute("aria-controls", "hojaMas");
    const camara = Object.assign(document.createElement("button"), { type: "button", className: "nav-camara", hidden: true });
    camara.innerHTML = '<i>' + svg(CAMARA) + '</i><span>Escanear</span>';
    nav.append(camara, mas);
    const hoja = Object.assign(document.createElement("div"), { className: "hoja-mas", id: "hojaMas", hidden: true });
    hoja.setAttribute("role", "dialog"); hoja.setAttribute("aria-label", "Más secciones");
    const fondo = Object.assign(document.createElement("div"), { className: "hoja-mas-fondo", hidden: true });
    document.body.append(fondo, hoja);
    // Taquilla: barra propia con el botón de escanear
    const barraTaq = Object.assign(document.createElement("div"), { className: "barra-taquilla", hidden: true });
    const camTaq = Object.assign(document.createElement("button"), { type: "button", className: "btn principal" });
    camTaq.innerHTML = svg(CAMARA).replace("<svg", '<svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + "<span>Escanear</span>";
    camTaq.addEventListener("click", () => { verVista("taquilla"); $("taqAbrir").click(); });
    barraTaq.appendChild(camTaq); $("app").appendChild(barraTaq);
    // Mientras «Abrir la puerta» se ve en pantalla, la barra sobra (los dos hacen lo mismo): solo sale al bajar
    if (window.IntersectionObserver) new IntersectionObserver(([e]) => { barraTaq.classList.toggle("sobra", e.isIntersecting); }).observe($("taqAbrir"));

    const cerrar = (foco) => { hoja.hidden = fondo.hidden = true; mas.setAttribute("aria-expanded", "false"); if (foco) mas.focus(); };
    mas.addEventListener("click", () => {
      if (!hoja.hidden) return cerrar(true);
      hoja.hidden = fondo.hidden = false; mas.setAttribute("aria-expanded", "true");
      const primero = hoja.querySelector("button"); if (primero) primero.focus();
    });
    fondo.addEventListener("click", () => cerrar(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !hoja.hidden) cerrar(true); });
    camara.addEventListener("click", () => {
      verVista("clientes");
      if (!$("btnPuerta").hidden) $("btnPuerta").click(); else $("btnEscanear").click();
    });
    function repartir() {
      const secciones = [...nav.querySelectorAll(":scope > button[data-vista]")].filter((b) => !b.hidden);
      const soloEscanea = !misNegocios.length && !esTaquilla() && (!$("btnPuerta").hidden || !$("btnEscanear").hidden);
      const conCamara = soloEscanea && !conMenuLateral.matches;
      if (camara.hidden === conCamara) camara.hidden = !conCamara;
      const huecos = conCamara ? 4 : 5;
      const sobran = estrecho.matches && secciones.length > huecos ? secciones.slice(huecos - 1) : [];
      for (const b of secciones) { const va = sobran.includes(b); if (b.classList.contains("en-mas") !== va) b.classList.toggle("en-mas", va); }
      if (mas.hidden === !!sobran.length) mas.hidden = !sobran.length;
      const activa = sobran.some((b) => b.getAttribute("aria-current") === "page");
      if (mas.classList.contains("activo") !== activa) mas.classList.toggle("activo", activa);
      // La cámara en el centro del menú
      const visibles = secciones.filter((b) => !sobran.includes(b)).length + (sobran.length ? 1 : 0);
      // (solo en el menú de abajo del móvil; en el ordenador, el orden de siempre)
      const mitad = Math.floor(visibles / 2), abajo = estrecho.matches;
      secciones.forEach((b, i) => { const o = abajo ? String(i < mitad ? 0 : 2) : ""; if (b.style.order !== o) b.style.order = o; });
      const oc = abajo ? "1" : "", om = abajo ? "3" : "";
      if (camara.style.order !== oc) camara.style.order = oc; if (mas.style.order !== om) mas.style.order = om;
      // Contenido de «Más»
      const firma = sobran.map((b) => b.dataset.vista + (b.getAttribute("aria-current") || "")).join();
      if (hoja.dataset.firma !== firma) {
        hoja.dataset.firma = firma; hoja.textContent = "";
        for (const b of sobran) {
          const op = Object.assign(document.createElement("button"), { type: "button", className: "op-mas" });
          op.append(b.querySelector("svg").cloneNode(true), Object.assign(document.createElement("span"), { textContent: b.textContent.trim() }));
          if (b.getAttribute("aria-current") === "page") op.setAttribute("aria-current", "page");
          op.addEventListener("click", () => { cerrar(false); b.click(); });
          hoja.appendChild(op);
        }
        if (!sobran.length) cerrar(false);
      }
      const taq = esTaquilla();
      if (barraTaq.hidden === taq) barraTaq.hidden = !taq;
    }
    const obs = new MutationObserver(repartir);
    obs.observe(nav, { subtree: true, attributes: true, attributeFilter: ["hidden", "aria-current"] });
    obs.observe($("btnPuerta"), { attributes: true, attributeFilter: ["hidden"] });
    obs.observe($("btnEscanear"), { attributes: true, attributeFilter: ["hidden"] });
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    estrecho.addEventListener("change", repartir); conMenuLateral.addEventListener("change", repartir);
    repartir();
  })();
  // Plan y pagos en el móvil: la explicación larga de los planes, plegada con «Leer más»
  // Cuenta: un círculo de perfil delante del correo (lo dibuja el CSS en el móvil)
  { const s = $("cuentaEmail").closest("section"); const a = document.createElement("span"); a.className = "avatar-cuenta"; a.setAttribute("aria-hidden", "true"); s.prepend(a); }
  [$("ayudaPlanes"), document.querySelector("#entInicio > p.ayuda"), document.querySelector("#taqVCuerpo > p.ayuda")].forEach((p, n) => {
    if (!p) return; if (!p.id) p.id = "ayudaPlegable" + n; p.classList.add("plegable");
    const b = Object.assign(document.createElement("button"), { type: "button", className: "enlace-texto leer-mas", textContent: "Leer más" });
    b.setAttribute("aria-controls", p.id); b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => { const si = !p.classList.contains("abierta"); p.classList.toggle("abierta", si); b.setAttribute("aria-expanded", String(si)); b.textContent = si ? "Leer menos" : "Leer más"; });
    p.after(b);
    // Si el texto ya cabe entero, «Leer más» sobra
    const medir = () => { if (!p.classList.contains("abierta")) b.hidden = p.scrollHeight <= p.clientHeight + 2; };
    if (window.ResizeObserver) new ResizeObserver(medir).observe(p);
  });
  // Ficha a pantalla completa en el ordenador: la flecha vuelve a la lista
  $("fichaVolver").addEventListener("click", () => {
    const serie = fichaSerie;
    $("ficha").hidden = true; fichaSerie = null;
    document.querySelectorAll("li.cliente.activo").forEach((li) => li.classList.remove("activo"));
    window.scrollTo({ top: 0 });
    const li = serie && document.querySelector(`li.cliente[data-serie="${CSS.escape(serie)}"] > div:first-child`);
    if (li) li.focus();
  });
  $("cerrarEscaner").onclick = cerrarEscaner;
  // ── ¿Has olvidado tu contraseña? ──
  $("btnOlvido").onclick = () => {
    const p = $("panelOlvido"), abrir = p.hidden; p.hidden = !abrir; $("btnOlvido").setAttribute("aria-expanded", String(abrir));
    if (abrir) { $("emailOlvido").value = $("email").value.trim(); $("emailOlvido").focus(); }
  };
  $("pedirEnlace").onclick = async () => {
    const email = $("emailOlvido").value.trim(), m = $("msgOlvido"); m.className = "msg";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { m.className = "msg error"; m.textContent = "Escribe un email válido."; return; }
    $("pedirEnlace").disabled = true; m.textContent = "Enviando…";
    try {
      // Supabase envía el correo con el enlace (servidor de correo propio); vuelve a restablecer.html
      const vuelta = new URL("restablecer.html", location.href).href.startsWith("http") ? new URL("restablecer.html", location.href).href : "https://javicas20.github.io/punchweb/restablecer.html";
      const r = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(vuelta)}`, { method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" }, body: JSON.stringify({ email }) });
      if (r.status === 429) { m.className = "msg error"; m.textContent = "Has pedido varios enlaces seguidos. Espera un minuto y vuelve a intentarlo."; return; }
      if (!r.ok) throw new Error();
      m.textContent = "Listo. Si el email está registrado, te llegará un correo con un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.";
    } catch { m.className = "msg error"; m.textContent = "No se pudo enviar. Revisa tu conexión e inténtalo de nuevo."; }
    finally { $("pedirEnlace").disabled = false; }
  };
  (async () => {
    const vieneDeActivar = location.hash === "#bienvenida";
    if (vieneDeActivar) history.replaceState(null, "", location.pathname + location.search);
    await pintar();
    if (vieneDeActivar && sesionOk) { bienvenida(); setTimeout(abrirPendiente, 2000); } else if (sesionOk || !sesion) abrirPendiente();
  })();
