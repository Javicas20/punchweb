// Código de admin.html (fuera de la página para que la CSP no permita scripts en línea)
"use strict";
  const SUPABASE_URL = "https://pifswbumwcuqpvneqtbh.supabase.co";
  const SUPABASE_KEY = "sb_publishable_OQ9uJBW5zEBbXsKB0O0kmQ_gxDer4CP";
  const WEB = new URL("./", location.href).href.startsWith("http") ? new URL("./", location.href).href : "https://javicas20.github.io/punchweb/";
  const $ = (id) => document.getElementById(id);
  $("arranque").hidden = true;

  const ERRORES = {
    no_autorizado: "Esta cuenta no tiene permisos de administración.",
    falta_nombre: "Escribe el nombre del negocio.", falta_premio: "Escribe el premio.",
    visitas_no_validas: "El número de pasos debe estar entre 1 y 50.", tipo_no_valido: "Elige el tipo de tarjeta.", color_no_valido: "Algún color no es válido.",
    email_no_valido: "El email no parece correcto.", rol_no_valido: "Elige un rol.", negocio_no_encontrado: "Ese negocio ya no existe.",
    sin_sesion: "Tu sesión ha caducado. Vuelve a entrar.",
    usuario_no_encontrado: "No hay ninguna cuenta con ese email.",
    ubicacion_no_valida: "Esas coordenadas no son válidas. En Google Maps, mantén pulsado el local y copia los dos números (latitud, longitud).",
    radio_no_valido: "Elige un radio válido.",
    limite_equipo: "Cada negocio tiene como mucho un dueño y un empleado (contando invitaciones pendientes). Quita a quien ya está o anula su invitación.",
    limite_taquilla: "Este club ya tiene 10 personas en la taquilla (contando invitaciones pendientes). Quita a alguien o anula una invitación.",
    miembro_no_encontrado: "Esa persona ya no está en el equipo.",
    confirmacion_no_valida: "El nombre escrito no coincide: no se ha eliminado nada.",
    plan_no_valido: "Elige un plan válido.",
    meses_no_validos: "Elige cuántos meses se pagan.", importe_no_valido: "El importe no es válido.",
  };
  let avisoT;
  function aviso(t, tipo = "") { const e = $("estado"); e.textContent = t; e.className = `toast vidrio ver ${tipo}`; clearTimeout(avisoT); avisoT = setTimeout(() => e.classList.remove("ver"), tipo === "error" ? 7000 : 4000); }

  // ── Sesión (compartida con el panel del negocio) ──
  let sesion = null;
  try { sesion = JSON.parse(localStorage.getItem("punch-sesion") || "null"); } catch {}
  const guardar = (s) => { sesion = s; try { s ? localStorage.setItem("punch-sesion", JSON.stringify(s)) : localStorage.removeItem("punch-sesion"); } catch {} };
  async function asegurarSesion() {
    if (sesion && Date.now() / 1000 > sesion.expires_at - 30) {
      try {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: sesion.refresh_token }) });
        if (!r.ok) throw 0; const d = await r.json();
        guardar({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
      } catch { guardar(null); }
    }
    return !!sesion;
  }
  async function rpc(fn, args = {}) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify(args) });
    const d = await r.json().catch(() => null);
    if (r.status === 401) { guardar(null); throw new Error("sin_sesion"); }
    if (!r.ok) throw new Error((d && d.message) || `HTTP ${r.status}`);
    return d;
  }
  const textoError = (e) => ERRORES[e.message] || "No se pudo completar: " + e.message;
  const NOMBRE_PLAN = { gratis: "Gratis", semilla: "Semilla", tallo: "Tallo", brote: "Brote", raiz: "Raíz",
    socios_base: "Socios Base", socios_medio: "Socios", socios_plus: "Socios Plus", socios_pro: "Socios Pro" };
  const PRECIO_PLAN = { gratis: 0, semilla: 20, tallo: 49, brote: 70, raiz: 99, socios_base: 32, socios_medio: 55, socios_plus: 75, socios_pro: 120 };
  // El selector de plan lleva la línea en el gratis («gratis:socios»); en los de pago la fija el plan
  const valorPlan = (n) => (n.plan === "gratis" ? `gratis:${n.linea || "fidelizacion"}` : n.plan);
  const leerPlan = (v) => { const [plan, linea] = v.split(":"); return { p_plan: plan, p_linea: linea || null }; };
  const nombreConLinea = (n) => (NOMBRE_PLAN[n.plan] || n.plan) + (n.plan === "gratis" && n.linea === "socios" ? " (Socios)" : "");
  const fechaES = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
  // Estado del pago para mostrar (la regla real está en la base de datos: estado_suscripcion)
  function estadoPagoTexto(n) {
    const e = n.estado_pago, hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    const dias = n.pagado_hasta ? Math.round((new Date(n.pagado_hasta + "T12:00:00") - hoy) / 864e5) : null;
    if (e === "gratis") return { clase: "gratis", corto: "Gratis", largo: "Plan Gratis: no necesita pago.", aviso: false };
    if (e === "pausada") return { clase: "pausada", corto: "Pausado", largo: "Pausado a mano: no admite tarjetas nuevas.", aviso: true };
    if (e === "bloqueada") return { clase: "bloqueada", corto: "Bloqueado", largo: `Venció el ${fechaES(n.pagado_hasta)} (más de 15 días): no puede sellar ni admitir tarjetas nuevas. Las tarjetas de sus clientes siguen intactas.`, aviso: true };
    if (e === "impagada") return { clase: "impagada", corto: "Impagado", largo: n.pagado_hasta ? `Venció el ${fechaES(n.pagado_hasta)}: no admite tarjetas nuevas. Le quedan ${Math.max(0, 16 + dias)} días antes de bloquear el sellado.` : "Sin pagos registrados: no admite tarjetas nuevas.", aviso: true };
    if (e === "gracia") return { clase: "gracia", corto: "En gracia", largo: `Venció el ${fechaES(n.pagado_hasta)}. Le quedan ${Math.max(0, 8 + dias)} días de gracia antes de bloquear altas nuevas.`, aviso: true };
    if (dias !== null && dias <= 10) return { clase: "vence", corto: `Vence en ${dias} d`, largo: `Pagado hasta el ${fechaES(n.pagado_hasta)}.`, aviso: true };
    return { clase: "activa", corto: "Al día", largo: `Pagado hasta el ${fechaES(n.pagado_hasta)}.`, aviso: false };
  }
  const fmt = (x) => Number(x).toLocaleString("es-ES");
  const limiteTexto = (usado, limite) => limite == null ? `${fmt(usado)} · sin límite` : `${fmt(usado)} de ${fmt(limite)}`;

  // ── Colores ──
  const hexARgb = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16},${(n >> 8) & 255},${n & 255})`; };
  const rgbAHex = (r) => { const m = String(r).match(/(\d+)\D+(\d+)\D+(\d+)/); return m ? "#" + m.slice(1).map((x) => (+x).toString(16).padStart(2, "0")).join("") : "#777777"; };
  const claro = (h) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160; };

  // ── Pantallas ──
  let negocios = [], actual = null;
  // ── Verificación en dos pasos (TOTP de Supabase Auth) ──
  const cargaJWT = (t) => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; } };
  const nivelSesion = () => (sesion ? cargaJWT(sesion.access_token).aal : null);
  let factorMFA = null;
  async function auth(ruta, metodo = "GET", cuerpo) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/${ruta}`, { method: metodo, headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error_code || d.msg || d.message || `HTTP ${r.status}`);
    return d;
  }
  async function mostrarMFA() {
    $("login").hidden = true; $("app").hidden = true; $("mfa").hidden = false;
    $("mfaMsg").className = "msg"; $("mfaMsg").textContent = ""; $("mfaCodigo").value = "";
    try {
      const u = await auth("user");
      const totp = (u.factors || []).filter((f) => f.factor_type === "totp");
      const verificado = totp.find((f) => f.status === "verified");
      if (verificado) { factorMFA = verificado.id; $("mfaAlta").hidden = true; $("mfaPide").hidden = false; $("mfaVerificar").textContent = "Verificar"; }
      else {
        // Primera vez: se borran intentos anteriores sin terminar y se da de alta uno nuevo
        for (const f of totp) await auth(`factors/${f.id}`, "DELETE").catch(() => {});
        const f = await auth("factors", "POST", { factor_type: "totp", friendly_name: `OnceMore ${new Date().toISOString().slice(0, 16)}`, issuer: "OnceMore" });
        factorMFA = f.id;
        // Supabase entrega el QR como SVG: se convierte en imagen
        $("mfaQR").src = f.totp.qr_code.startsWith("data:") ? f.totp.qr_code : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(f.totp.qr_code); $("mfaSecreto").textContent = f.totp.secret;
        $("mfaAlta").hidden = false; $("mfaPide").hidden = true; $("mfaVerificar").textContent = "Activar y entrar";
      }
      $("mfaCodigo").focus();
    } catch (e) { $("mfaMsg").className = "msg error"; $("mfaMsg").textContent = "No se pudo preparar la verificación: " + e.message; }
  }
  async function verificarMFA() {
    const codigo = $("mfaCodigo").value.replace(/\D/g, ""), m = $("mfaMsg");
    if (codigo.length !== 6) { m.className = "msg error"; m.textContent = "Escribe las 6 cifras del código."; return; }
    $("mfaVerificar").disabled = true; m.className = "msg"; m.textContent = "Comprobando…";
    try {
      const reto = await auth(`factors/${factorMFA}/challenge`, "POST", {});
      const d = await auth(`factors/${factorMFA}/verify`, "POST", { challenge_id: reto.id, code: codigo });
      guardar({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
      m.textContent = ""; $("mfa").hidden = true; await pintar();
    } catch (e) {
      m.className = "msg error";
      m.textContent = /ip_address/i.test(e.message) ? "Ha cambiado tu conexión mientras verificabas. Escribe el código de nuevo."
        : /invalid|code|mfa_verification/i.test(e.message) ? "Código incorrecto o caducado. Espera al siguiente código y comprueba que la hora del móvil es automática." : "No se pudo verificar: " + e.message;
      $("mfaCodigo").select();
    } finally { $("mfaVerificar").disabled = false; }
  }
  $("mfaVerificar").onclick = verificarMFA;
  $("mfaCodigo").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6); if (e.target.value.length === 6) verificarMFA(); });
  $("mfaSalir").onclick = () => { guardar(null); $("mfa").hidden = true; pintar(); };

  async function pintar() {
    await asegurarSesion();
    if (!sesion) { $("login").hidden = false; $("app").hidden = true; $("mfa").hidden = true; return; }
    if (nivelSesion() !== "aal2") {
      // Solo las cuentas de administrador pasan a la verificación en dos pasos
      let registrado = false;
      try { registrado = await rpc("es_admin_registrado"); } catch {}
      if (!registrado) {
        guardar(null); $("mfa").hidden = true; $("app").hidden = true; $("login").hidden = false;
        $("loginMsg").className = "msg error"; $("loginMsg").textContent = ERRORES.no_autorizado + " Entra con tu cuenta de administrador.";
        return;
      }
      await mostrarMFA(); return;
    }
    $("mfa").hidden = true;
    try {
      const esAdmin = await rpc("es_admin");
      if (!esAdmin) { $("login").hidden = false; $("app").hidden = true; $("loginMsg").className = "msg error"; $("loginMsg").textContent = ERRORES.no_autorizado; return; }
    } catch (e) { $("login").hidden = false; $("app").hidden = true; $("loginMsg").textContent = textoError(e); return; }
    $("login").hidden = true; $("app").hidden = false;
    await cargarNegocios();
  }

  async function cargarNegocios() {
    try { negocios = await rpc("admin_negocios"); } catch (e) { aviso(textoError(e), "error"); return; }
    // Primero los que necesitan atención: impagados, pausados, en gracia y los que vencen pronto
    const prioridad = (n) => { const p = { bloqueada: 0, impagada: 1, pausada: 2, gracia: 3 }[n.estado_pago]; return p !== undefined ? p : (estadoPagoTexto(n).clase === "vence" ? 4 : 5); };
    negocios.sort((x, y) => prioridad(x) - prioridad(y));
    pintarResumen(); pintarCobros(); pintarLista();
  }
  // ── Lista de negocios con búsqueda y filtro ──
  let filtro = "todos";
  const necesitaAtencion = (n) => motivosAtencion(n).length > 0;
  function pintarLista() {
    const c = $("negocios"); c.textContent = "";
    const q = $("buscarNeg").value.trim().toLowerCase();
    const lista = negocios.filter((n) => (!q || n.nombre.toLowerCase().includes(q))
      && (filtro === "todos" || (filtro === "atencion" && necesitaAtencion(n)) || (filtro === "pago" && n.plan !== "gratis") || (filtro === "gratis" && n.plan === "gratis")));
    if (!lista.length) { const p = document.createElement("p"); p.className = "vacio"; p.textContent = negocios.length ? "Ningún negocio coincide con la búsqueda." : "Todavía no hay negocios. Crea el primero con «Nuevo negocio»."; c.appendChild(p); }
    for (const n of lista) {
      const el = document.createElement("div"); el.className = "negocio" + (actual && actual.id === n.id ? " activo" : "");
      const m = document.createElement("div"); m.className = "muestra"; m.style.background = n.color_fondo; m.style.color = n.color_etiquetas; m.textContent = n.nombre.charAt(0).toUpperCase();
      const info = document.createElement("div"); info.style.minWidth = "0";
      const nom = document.createElement("div"); nom.className = "nom"; nom.textContent = n.nombre;
      const d = document.createElement("div"); d.className = "datos";
      const pl = document.createElement("span"); pl.className = "pill plan"; pl.textContent = nombreConLinea(n);
      const ep = estadoPagoTexto(n); if (ep.aviso) { const a = document.createElement("span"); a.className = "pill " + ep.clase; a.textContent = ep.corto; d.append(a); }
      d.append(pl, `${limiteTexto(n.tarjetas, n.limite_tarjetas)} tarjetas · ${limiteTexto(n.personal, n.limite_equipo)} en el equipo` + (n.invitaciones_pendientes > 0 ? ` · ${n.invitaciones_pendientes} invitación pendiente` : ""));
      info.append(nom, d);
      const b = document.createElement("button"); b.className = "btn"; b.textContent = "Gestionar"; b.setAttribute("aria-label", `Gestionar ${n.nombre}`); b.onclick = () => abrir(n.id);
      el.append(m, info, b); c.appendChild(el);
    }
  }
  $("buscarNeg").addEventListener("input", pintarLista);
  document.querySelectorAll(".chips button").forEach((b) => b.addEventListener("click", () => {
    filtro = b.dataset.filtro; document.querySelectorAll(".chips button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pintarLista();
  }));

  // ── Resumen: cifras y lo que necesita atención ──
  function motivosAtencion(n) {
    const m = [], ep = estadoPagoTexto(n);
    if (["bloqueada", "impagada", "gracia", "pausada", "vence"].includes(ep.clase)) m.push({ texto: ep.largo, tab: "tabPago", accion: ep.clase === "pausada" ? "Ver pago" : "Registrar pago" });
    if (n.limite_tarjetas && n.tarjetas / n.limite_tarjetas >= 0.85) m.push({ texto: `${n.tarjetas >= n.limite_tarjetas ? "Ha llegado al límite" : "Cerca del límite"} de tarjetas (${limiteTexto(n.tarjetas, n.limite_tarjetas)}): ofrécele un plan mayor.`, tab: "tabGeneral", accion: "Cambiar plan" });
    if (!Number(n.personal) && !Number(n.invitaciones_pendientes)) m.push({ texto: "No tiene a nadie en el equipo: invita al dueño.", tab: "tabEquipo", accion: "Invitar" });
    else if (!Number(n.personal) && Number(n.invitaciones_pendientes)) m.push({ texto: "La invitación al dueño sigue sin aceptar.", tab: "tabEquipo", accion: "Ver equipo" });
    return m;
  }
  const cuotaMes = (lista) => lista.filter((n) => n.plan !== "gratis" && !n.suscripcion_pausada).reduce((t, n) => t + (PRECIO_PLAN[n.plan] || 0), 0);
  function cifras(cont, datos) {
    cont.textContent = "";
    for (const [k, v, nota] of datos) {
      const d = document.createElement("div"); d.className = "cifra";
      d.append(Object.assign(document.createElement("span"), { textContent: k }), Object.assign(document.createElement("b"), { textContent: v }));
      if (nota) d.append(Object.assign(document.createElement("small"), { textContent: nota }));
      cont.appendChild(d);
    }
  }
  function pintarResumen() {
    $("resumenFecha").textContent = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    const tarjetas = negocios.reduce((t, n) => t + Number(n.tarjetas || 0), 0), dePago = negocios.filter((n) => n.plan !== "gratis").length;
    const atencion = negocios.filter(necesitaAtencion);
    cifras($("cifras"), [
      ["Negocios", fmt(negocios.length), `${dePago} de pago · ${negocios.length - dePago} gratis`],
      ["Tarjetas activas", fmt(tarjetas), "clientes de los últimos 6 meses"],
      ["Cuotas al mes", `${fmt(cuotaMes(negocios))} €`, "planes de pago, sin IVA"],
      ["Necesitan atención", fmt(atencion.length), atencion.length ? "mira la lista de abajo" : "todo en orden"],
    ]);
    const ul = $("atencion"); ul.textContent = "";
    if (!atencion.length) { const li = document.createElement("li"); li.className = "ok"; li.textContent = "Nada pendiente: todos los negocios están al día y con su equipo."; ul.appendChild(li); return; }
    for (const n of atencion) for (const m of motivosAtencion(n)) {
      const li = document.createElement("li");
      const info = document.createElement("div"); info.style.minWidth = "0";
      info.append(Object.assign(document.createElement("b"), { textContent: n.nombre }), Object.assign(document.createElement("span"), { className: "que", textContent: m.texto }));
      const b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = m.accion; b.setAttribute("aria-label", `${m.accion}: ${n.nombre}`);
      b.onclick = () => abrir(n.id, m.tab);
      li.append(info, b); ul.appendChild(li);
    }
  }

  // ── Cobros: estado de pago de todos los negocios ──
  function pintarCobros() {
    const dePago = negocios.filter((n) => n.plan !== "gratis");
    const cuenta = (f) => dePago.filter(f).length;
    cifras($("cifrasCobros"), [
      ["Al día", fmt(cuenta((n) => n.estado_pago === "activa")), "de " + fmt(dePago.length) + " de pago"],
      ["Con retraso", fmt(cuenta((n) => ["gracia", "impagada"].includes(n.estado_pago))), "en gracia o impagados"],
      ["Bloqueados", fmt(cuenta((n) => n.estado_pago === "bloqueada")), "no pueden sellar"],
      ["Cuotas al mes", `${fmt(cuotaMes(negocios))} €`, "sin IVA"],
    ]);
    $("cobrosNota").textContent = "Las transferencias se apuntan en la ficha de cada negocio (Pago). Los pagos con tarjeta se apuntan solos.";
    const tb = $("tablaCobros").querySelector("tbody"); tb.textContent = "";
    const orden = [...negocios].sort((a, b) => (a.plan === "gratis") - (b.plan === "gratis") || String(a.pagado_hasta || "0").localeCompare(String(b.pagado_hasta || "0")));
    for (const n of orden) {
      const ep = estadoPagoTexto(n), tr = document.createElement("tr");
      const td = (txt, k) => { const c = document.createElement("td"); if (k) c.dataset.k = k; if (txt instanceof Node) c.append(txt); else c.textContent = txt; tr.appendChild(c); return c; };
      td(n.nombre);
      td(`${nombreConLinea(n)}${PRECIO_PLAN[n.plan] ? ` · ${PRECIO_PLAN[n.plan]} €` : ""}`, "Plan");
      td(Object.assign(document.createElement("span"), { className: "pill " + ep.clase, textContent: ep.corto }), "Estado");
      td(n.plan === "gratis" ? "—" : n.pagado_hasta ? fechaES(n.pagado_hasta) : "sin pagos", "Pagado hasta");
      td(n.plan === "gratis" ? "—" : n.metodo_pago === "stripe" ? "Tarjeta" : "Transferencia", "Forma");
      const b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = n.plan === "gratis" ? "Ver" : "Pago"; b.setAttribute("aria-label", `Ver el pago de ${n.nombre}`);
      b.onclick = () => abrir(n.id, "tabPago"); td(b);
      tb.appendChild(tr);
    }
  }

  // ── Secciones de administración ──
  const VISTAS = { resumen: "vistaResumen", negocios: "vistaNegocios", nuevo: "vistaNuevo", ficha: "vistaFicha", cobros: "vistaCobros" };
  let vistaActual = "resumen";
  function verVista(v) {
    vistaActual = v;
    for (const [k, id] of Object.entries(VISTAS)) $(id).hidden = k !== v;
    const nav = v === "nuevo" || v === "ficha" ? "negocios" : v;
    document.querySelectorAll("#secciones button").forEach((b) => { if (b.dataset.vista === nav) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll("#secciones button").forEach((b) => b.addEventListener("click", () => { verVista(b.dataset.vista); if (b.dataset.vista === "negocios") { actual = null; pintarLista(); } }));
  document.querySelectorAll("[data-volver]").forEach((b) => b.addEventListener("click", () => { actual = null; verVista("negocios"); pintarLista(); }));

  // ── Tipo de tarjeta (premio o bono) ──
  const tipos = { nuevo: "premio", prog: "premio" };
  function elegirTipo(grupo, t, sugerir) {
    const antes = tipos[grupo]; tipos[grupo] = t;
    document.querySelectorAll(`.tipos[data-grupo="${grupo}"] button`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tipo === t)));
    const [fila, texto, s, p] = grupo === "nuevo" ? ["filaNPremio", "nVisitasTexto", "nSingular", "nPlural"] : ["filaGPremio", "gPasosTexto", "gSingular", "gPlural"];
    $(fila).hidden = t !== "premio";
    if (grupo === "prog") {
      ["filaGPasos", "filaGSingular", "filaGPlural"].forEach((id) => { if ($(id)) $(id).hidden = t === "puntos"; });
      $("notaPuntos").hidden = t !== "puntos";
    }
    $(texto).textContent = t === "bono" ? "Sesiones del bono" : "Visitas para el premio";
    if (sugerir && antes !== t) {
      if (t === "bono" && ($(s).value === "visita" || !$(s).value)) { $(s).value = "sesión"; $(p).value = "sesiones"; }
      if (t === "premio" && ($(s).value === "sesión" || !$(s).value)) { $(s).value = "visita"; $(p).value = "visitas"; }
    }
    if (grupo === "nuevo") previa();
  }
  document.querySelectorAll(".tipos button").forEach((b) => b.addEventListener("click", () => elegirTipo(b.closest(".tipos").dataset.grupo, b.dataset.tipo, true)));

  // ── Nuevo negocio ──
  function previa() {
    const f = $("cFondo").value, t = $("cTexto").value, a = $("cAcento").value, total = Math.max(1, Math.min(50, +$("nVisitas").value || 1));
    const bono = tipos.nuevo === "bono", usados = Math.min(3, total);
    const p = $("previa"); p.style.background = f; p.style.color = t;
    ["pK1", "pK2", "pK3"].forEach((id) => ($(id).style.color = a));
    $("pNombre").textContent = $("nNombre").value.trim() || "Tu negocio";
    $("pK1").textContent = bono ? "Usadas" : "Sellos";
    $("pCuenta").textContent = `${usados}/${total}`;
    const quedan = total - usados, plural = $("nPlural").value.trim() || (bono ? "sesiones" : "visitas"), singular = $("nSingular").value.trim() || (bono ? "sesión" : "visita");
    $("pQuedan").textContent = quedan ? `${quedan} ${quedan === 1 ? singular : plural}` : bono ? "Bono terminado" : "¡Premio listo!";
    $("pK3").textContent = bono ? "Bono" : "Premio";
    $("pPremio").textContent = bono ? `${total} ${plural}` : $("nPremio").value.trim() || "Premio";
    const tinta = claro(f) ? "rgb(30,34,32)" : "rgb(255,255,255)";
    const s = $("pSellos"); s.textContent = "";
    const n = bono ? total : total + 1, cols = n <= 6 ? n : n <= 14 ? Math.ceil(n / 2) : n <= 20 ? Math.ceil(n / 3) : n;
    s.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("i"); d.style.borderColor = tinta;
      if (n > 20) { d.style.width = "100%"; d.style.height = "16px"; d.style.borderRadius = "3px"; }
      const lleno = bono ? i >= usados : i < usados && i < total;
      if (lleno) { d.className = "on"; d.style.borderColor = a; d.style.background = a + "38"; }
      s.appendChild(d);
    }
  }
  ["nNombre", "nPremio", "nVisitas", "nSingular", "nPlural", "cFondo", "cTexto", "cAcento"].forEach((id) => $(id).addEventListener("input", previa));
  $("btnNuevo").onclick = () => { verVista("nuevo"); previa(); $("nNombre").focus(); };
  $("cancelarNuevo").onclick = () => verVista("negocios");
  $("formNegocio").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgNuevo"); m.className = "msg";
    if (!$("nNombre").value.trim()) { m.className = "msg error"; m.textContent = ERRORES.falta_nombre; return; }
    if (tipos.nuevo === "premio" && !$("nPremio").value.trim()) { m.className = "msg error"; m.textContent = ERRORES.falta_premio; return; }
    const pasosN = Number($("nVisitas").value);
    if (!Number.isInteger(pasosN) || pasosN < 1 || pasosN > 50) { m.className = "msg error"; m.textContent = ERRORES.visitas_no_validas; return; }
    $("crear").disabled = true; m.textContent = "Creando…";
    try {
      const [n] = await rpc("admin_crear_negocio", {
        p_nombre: $("nNombre").value, p_tipo: tipos.nuevo, p_programa: $("nPrograma").value, p_premio: $("nPremio").value, p_visitas: pasosN,
        p_unidad_singular: $("nSingular").value, p_unidad_plural: $("nPlural").value,
        p_color_fondo: hexARgb($("cFondo").value), p_color_texto: hexARgb($("cTexto").value), p_color_etiquetas: hexARgb($("cAcento").value),
        p_telefono: $("nTelefono").value, p_direccion: $("nDireccion").value,
      });
      if ($("nPlan").value !== "gratis:fidelizacion") await rpc("admin_cambiar_plan", { p_negocio: n.id, ...leerPlan($("nPlan").value) });
      m.textContent = ""; $("formNegocio").reset(); elegirTipo("nuevo", "premio");
      aviso(`Negocio creado. Ahora invita a su dueño.`, "ok");
      await cargarNegocios(); abrir(n.id, "tabEquipo");
    } catch (e) { m.className = "msg error"; m.textContent = textoError(e); }
    finally { $("crear").disabled = false; }
  });

  // ── Detalle de un negocio ──
  function pestana(cual) {
    for (const [tab, pan] of PESTANAS) {
      $(tab).setAttribute("aria-selected", String(tab === cual)); $(tab).tabIndex = tab === cual ? 0 : -1; $(pan).hidden = tab !== cual;
    }
    if (cual === "tabQR") { if (!soloSocios(actual)) pintarQR(); cargarBienvenida(); }
    if (cual === "tabEquipo") { cargarEquipo(); cargarInvitaciones(); }
    if (cual === "tabProg") {
      elegirTipo("prog", actual.tipo || "premio");
      $("gPasos").value = actual.visitas_para_premio; $("gPremio").value = actual.premio || "";
      $("gSingular").value = actual.unidad_singular; $("gPlural").value = actual.unidad_plural; $("gPrograma").value = actual.programa || ""; $("msgProg").textContent = "";
      pintarTarjeta();
    }
  }
  $("formProg").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgProg"); m.className = "msg";
    const pasos = tipos.prog === "puntos" ? (Number($("gPasos").value) || 10) : Number($("gPasos").value);
    if (!Number.isInteger(pasos) || pasos < 1 || pasos > 50) { m.className = "msg error"; m.textContent = ERRORES.visitas_no_validas; return; }
    if (tipos.prog === "premio" && !$("gPremio").value.trim()) { m.className = "msg error"; m.textContent = ERRORES.falta_premio; return; }
    if (!(await asegurarSesion())) { pintar(); return; }
    $("guardarProg").disabled = true; m.textContent = "Guardando y actualizando las tarjetas…";
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/ajustes`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({ negocio_id: actual.id, tipo: tipos.prog, visitas: pasos, premio: $("gPremio").value, unidad_singular: $("gSingular").value, unidad_plural: $("gPlural").value, programa: $("gPrograma").value }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { m.className = "msg error"; m.textContent = ERRORES[d.error] || "No se pudo guardar: " + (d.error || r.status); return; }
      m.textContent = ""; aviso(`Guardado. ${d.tarjetas} ${d.tarjetas === 1 ? "tarjeta actualizada" : "tarjetas actualizadas"}.`, "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabProg");
    } catch (e) { m.className = "msg error"; m.textContent = "Sin conexión: " + e.message; }
    finally { $("guardarProg").disabled = false; }
  });
  // Negocio que solo da carnets de socio (sin tarjeta de sellos): la pestaña «Tarjeta» enseña sus opciones
  const usaSocios = (n) => (n.funciones || []).includes("socios");
  const soloSocios = (n) => usaSocios(n) && !(n.funciones || []).includes("fidelidad");
  async function actualizarTarjetas(id) {
    if (!(await asegurarSesion())) return null;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/aplicar-diseno`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ negocio_id: id }) });
    const d = await r.json().catch(() => ({})); return r.ok ? d.tarjetas || 0 : null;
  }
  function pintarTarjeta() {
    const socio = usaSocios(actual), solo = soloSocios(actual);
    $("bloqueSocio").hidden = !socio; $("bloqueReglas").hidden = solo;
    $("sPrograma").value = actual.programa || ""; $("msgSocio").textContent = "";
    // Diseño: colores, nombre junto al logo e icono del sello (este no se usa en un carnet de socio)
    const propio = actual.imagenes === "propio" && !!actual.diseno_version;
    $("dFondo").value = rgbAHex(actual.color_fondo); $("dTexto").value = rgbAHex(actual.color_texto); $("dAcento").value = rgbAHex(actual.color_etiquetas);
    $("dIcono").value = actual.icono_sello || "check"; $("filaIcono").hidden = solo;
    $("dNombre").checked = actual.mostrar_nombre !== false; $("dNombre").disabled = !actual.diseno_logo;
    $("dEstado").textContent = propio
      ? `Versión ${actual.diseno_version || "—"} · ${actual.diseno_logo ? "con logo" : "sin logo"} · ${actual.diseno_fondo ? "con imagen central" : "sin imagen central"}.`
      : "Aún sin imágenes propias: lleva las genéricas de OnceMore hasta que subas su logo, iconos e imagen (scripts/subir-diseno.sh).";
    $("msgDiseno").textContent = "";
  }
  $("formSocio").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgSocio"); m.className = "msg ancho";
    if (!(await asegurarSesion())) { pintar(); return; }
    $("guardarSocio").disabled = true; m.textContent = "Guardando y actualizando los carnets…";
    try {
      // Las reglas de sellos no cambian: se mandan las que ya tiene el negocio
      const r = await fetch(`${SUPABASE_URL}/functions/v1/ajustes`, {
        method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" },
        body: JSON.stringify({ negocio_id: actual.id, tipo: actual.tipo || "premio", visitas: actual.visitas_para_premio, premio: actual.premio || "Carnet de socio", unidad_singular: actual.unidad_singular, unidad_plural: actual.unidad_plural, programa: $("sPrograma").value }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { m.className = "msg ancho error"; m.textContent = ERRORES[d.error] || "No se pudo guardar: " + (d.error || r.status); return; }
      m.textContent = ""; aviso(`Guardado. ${d.tarjetas} ${d.tarjetas === 1 ? "carnet actualizado" : "carnets actualizados"}.`, "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabProg");
    } catch (e) { m.className = "msg ancho error"; m.textContent = "Sin conexión: " + e.message; }
    finally { $("guardarSocio").disabled = false; }
  });
  $("formDiseno").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgDiseno"); m.className = "msg ancho";
    $("guardarDiseno").disabled = true; m.textContent = "Guardando y actualizando las tarjetas…";
    const propio = actual.imagenes === "propio" && !!actual.diseno_version;
    try {
      await rpc("admin_guardar_diseno", {
        p_negocio: actual.id, p_color_fondo: hexARgb($("dFondo").value), p_color_texto: hexARgb($("dTexto").value), p_color_etiquetas: hexARgb($("dAcento").value),
        p_icono_sello: $("dIcono").value, p_mostrar_nombre: $("dNombre").checked,
        // Sin imágenes propias, la versión va vacía: se guardan los colores y el negocio conserva las genéricas
        p_version: propio ? actual.diseno_version : null, p_logo: !!actual.diseno_logo, p_fondo: !!actual.diseno_fondo,
      });
      const n = await actualizarTarjetas(actual.id);
      m.textContent = "";
      aviso(n == null ? "Diseño guardado, pero no se pudieron avisar las tarjetas. Vuelve a guardar." : `Diseño guardado. ${n} ${n === 1 ? "tarjeta actualizada" : "tarjetas actualizadas"}.`, n == null ? "error" : "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabProg");
    } catch (e) { m.className = "msg ancho error"; m.textContent = textoError(e); }
    finally { $("guardarDiseno").disabled = false; }
  });
  const PESTANAS = [["tabGeneral", "panGeneral"], ["tabPago", "panPago"], ["tabEquipo", "panEquipo"], ["tabProg", "panProg"], ["tabQR", "panQR"]];
  PESTANAS.forEach(([tab], i) => {
    $(tab).onclick = () => pestana(tab);
    // Flechas izquierda/derecha para moverse entre pestañas
    $(tab).addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      ev.preventDefault(); const sig = PESTANAS[(i + d + PESTANAS.length) % PESTANAS.length][0]; pestana(sig); $(sig).focus();
    });
  });

  function abrir(id, tab = "tabGeneral") {
    actual = negocios.find((n) => n.id === id); if (!actual) return;
    verVista("ficha");
    const ep = estadoPagoTexto(actual); $("fichaEstado").className = "pill grande " + ep.clase; $("fichaEstado").textContent = `${nombreConLinea(actual)} · ${ep.corto}`;
    $("tituloDetalle").textContent = actual.nombre;
    $("detalleSub").textContent = soloSocios(actual) ? `Carnet de socio${actual.programa ? ` · ${actual.programa}` : ""}`
      : actual.tipo === "puntos" ? `Programa de puntos${actual.programa ? ` · ${actual.programa}` : ""}`
      : actual.tipo === "bono" ? `Bono de ${actual.visitas_para_premio} ${actual.unidad_plural}` : `${actual.premio} cada ${actual.visitas_para_premio} ${actual.unidad_plural}`;
    // OnceMore Socios: sin QR de alta (los carnets solo se dan desde el panel del club)
    const socios = soloSocios(actual);
    $("tabQR").textContent = socios ? "Bienvenida" : "QR de alta"; $("qrPartes").hidden = socios;
    $("bTexto").textContent = socios ? "Envíale al dueño su carnet con su diseño, su plan y los pasos para empezar. Mándalo cuando el diseño esté listo; puedes reenviarlo."
      : "Envíale al dueño su tarjeta con su diseño, su plan, este QR y los pasos para empezar. Mándalo cuando el diseño esté listo; puedes reenviarlo.";
    pintarUso();
    $("enlaceInv").hidden = true; $("msgInvitar").textContent = ""; $("iEmail").value = "";
    pestana(tab);
  }

  function pintarUso() {
    pintarUbic(); pintarPago();
    $("dPlan").value = valorPlan(actual);
    const c = $("usoPlan"); c.textContent = "";
    for (const [titulo, usado, limite] of [["Tarjetas activas", actual.tarjetas, actual.limite_tarjetas], ["Equipo", actual.personal, actual.limite_equipo]]) {
      const d = document.createElement("div");
      const b = document.createElement("b"); b.textContent = `${titulo} · plan ${nombreConLinea(actual)}`;
      const t = document.createElement("span"); t.textContent = limiteTexto(usado, limite);
      const barra = document.createElement("span"); barra.className = "barra-uso" + (limite != null && usado >= limite ? " lleno" : "");
      const i = document.createElement("i"); i.style.width = limite == null ? "6%" : `${Math.min(100, Math.max(3, (usado / limite) * 100))}%`; barra.appendChild(i);
      d.append(b, t, barra); c.appendChild(d);
    }
  }
  $("formPlan").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if ($("dPlan").value === valorPlan(actual)) return;
    $("guardarPlan").disabled = true;
    try {
      await rpc("admin_cambiar_plan", { p_negocio: actual.id, ...leerPlan($("dPlan").value) });
      aviso(`Plan cambiado a ${$("dPlan").selectedOptions[0].textContent.split(" · ")[0]}.`, "ok");
      const id = actual.id; await cargarNegocios(); abrir(id);
    } catch (e) { aviso(textoError(e), "error"); $("dPlan").value = valorPlan(actual); }
    finally { $("guardarPlan").disabled = false; }
  });

  // ── Ubicación del local ──
  function pintarUbic() {
    const hay = actual.latitud != null && actual.longitud != null;
    $("uCoords").value = hay ? `${actual.latitud}, ${actual.longitud}` : "";
    $("uRadio").value = String([10, 30, 50, 100].includes(actual.radio_metros) ? actual.radio_metros : 10);
    const e = $("uEstado"); e.textContent = "";
    if (hay) {
      e.append("Activa · radio " + actual.radio_metros + " m · ");
      const a = document.createElement("a"); a.href = `https://www.google.com/maps?q=${actual.latitud},${actual.longitud}`; a.target = "_blank"; a.rel = "noopener"; a.textContent = "ver en el mapa";
      e.append(a, " · deja el campo vacío y guarda para quitarla.");
    } else e.textContent = "Sin ubicación. En Google Maps, mantén pulsado el local y copia las coordenadas que aparecen.";
  }
  function leerCoords(txt) {
    // Acepta «40.4168, -3.7038», «40,4168 -3,7038» y «40.4168° N, 3.7038° W» (O = oeste)
    const m = txt.trim().match(/^(-?\d{1,3}(?:[.,]\d+)?)\s*°?\s*([NSns])?\s*[,; ]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*°?\s*([EeWwOo])?$/);
    if (!m) return null;
    let lat = Number(m[1].replace(",", ".")), lng = Number(m[3].replace(",", "."));
    if (/[Ss]/.test(m[2] || "")) lat = -Math.abs(lat);
    if (/[WwOo]/.test(m[4] || "")) lng = -Math.abs(lng);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
  }
  $("formUbic").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const txt = $("uCoords").value.trim(), c = txt ? leerCoords(txt) : [null, null];
    if (!c) { aviso(ERRORES.ubicacion_no_valida, "error"); return; }
    $("guardarUbic").disabled = true; $("uEstado").textContent = "Guardando y actualizando las tarjetas…";
    try {
      await rpc("admin_guardar_ubicacion", { p_negocio: actual.id, p_latitud: c[0], p_longitud: c[1], p_radio: Number($("uRadio").value) });
      let n = 0;
      if (await asegurarSesion()) {
        const r = await fetch(`${SUPABASE_URL}/functions/v1/aplicar-diseno`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ negocio_id: actual.id }) });
        const d = await r.json().catch(() => ({})); n = d.tarjetas || 0;
      }
      aviso(c[0] == null ? "Ubicación quitada." : `Ubicación guardada. ${n} ${n === 1 ? "tarjeta actualizada" : "tarjetas actualizadas"}.`, "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabProg");
    } catch (e) { aviso(textoError(e), "error"); pintarUbic(); }
    finally { $("guardarUbic").disabled = false; }
  });

  // ── Pago (transferencias) ──
  function importeSugerido() { return (PRECIO_PLAN[actual.plan] || 0) * Number($("pMeses").value); }
  async function pintarPago() {
    const ep = estadoPagoTexto(actual);
    $("pEstado").className = "pill " + ep.clase; $("pEstado").textContent = ep.corto; $("pResumen").textContent = ep.largo;
    const gratis = actual.plan === "gratis";
    $("formPago").hidden = gratis; $("pImporte").value = gratis ? "" : String(importeSugerido()); $("pRef").value = "";
    $("pausarPago").textContent = actual.suscripcion_pausada ? "Reactivar" : "Pausar";
    const ul = $("pLista"); ul.textContent = "";
    try {
      const pagos = await rpc("admin_pagos", { p_negocio: actual.id });
      if (!pagos.length) { const li = document.createElement("li"); li.textContent = "Todavía no hay pagos registrados."; ul.appendChild(li); }
      for (const pg of pagos) {
        const li = document.createElement("li");
        const a = document.createElement("span"); a.textContent = `${fechaES(pg.fecha)} · ${Number(pg.importe).toLocaleString("es-ES", { style: "currency", currency: "EUR" })} · ${pg.meses} ${pg.meses === 1 ? "mes" : "meses"}${pg.referencia ? " · " + pg.referencia : ""}`;
        const b = document.createElement("span"); b.className = "sub"; b.style.margin = "0"; b.textContent = `hasta ${fechaES(pg.hasta)}`;
        li.append(a, b); ul.appendChild(li);
      }
    } catch (e) { const li = document.createElement("li"); li.textContent = textoError(e); ul.appendChild(li); }
  }
  $("pMeses").addEventListener("change", () => { $("pImporte").value = String(importeSugerido()); });
  $("formPago").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const importe = Number(String($("pImporte").value).replace(",", "."));
    if (!Number.isFinite(importe) || importe < 0) { aviso(ERRORES.importe_no_valido, "error"); return; }
    const meses = Number($("pMeses").value);
    if (!confirm(`¿Registrar una transferencia de ${importe.toLocaleString("es-ES", { style: "currency", currency: "EUR" })} por ${meses} ${meses === 1 ? "mes" : "meses"} para ${actual.nombre}?`)) return;
    $("guardarPago").disabled = true;
    try {
      const [r] = await rpc("admin_registrar_pago", { p_negocio: actual.id, p_importe: importe, p_meses: meses, p_referencia: $("pRef").value });
      aviso(`Pago registrado. ${actual.nombre} queda pagado hasta el ${fechaES(r.pagado_hasta)}.`, "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabPago");
    } catch (e) { aviso(textoError(e), "error"); }
    finally { $("guardarPago").disabled = false; }
  });
  $("pausarPago").addEventListener("click", async () => {
    const pausar = !actual.suscripcion_pausada;
    if (pausar && !confirm(`¿Pausar ${actual.nombre}? No podrá dar de alta tarjetas nuevas (las de sus clientes siguen funcionando).`)) return;
    try {
      await rpc("admin_pausar_suscripcion", { p_negocio: actual.id, p_pausada: pausar });
      aviso(pausar ? "Suscripción pausada." : "Suscripción reactivada.", "ok");
      const id = actual.id; await cargarNegocios(); abrir(id, "tabPago");
    } catch (e) { aviso(textoError(e), "error"); }
  });

  $("formInvitar").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const m = $("msgInvitar"); m.className = "msg"; m.textContent = "Enviando la invitación…"; $("enviarInv").disabled = true;
    try {
      const [inv] = await rpc("admin_invitar", { p_negocio: actual.id, p_email: $("iEmail").value, p_rol: $("iRol").value });
      const url = `${WEB}activar.html?i=${inv.token}`;
      $("urlInv").textContent = url; $("enlaceInv").hidden = false; m.textContent = "";
      const email = $("iEmail").value.trim().toLowerCase();
      const asunto = `Tu panel de OnceMore para ${actual.nombre}`;
      const cuerpo = `Hola:\n\nYa tienes listo el panel de OnceMore para ${actual.nombre}, donde podrás sellar las visitas de tus clientes desde el móvil.\n\nPara activarlo, abre este enlace y crea tu contraseña (caduca en 7 días):\n${url}\n\nUn saludo`;
      $("correoInv").href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
      // Envío automático del correo (Supabase Auth con el servidor de correo propio)
      let envio = {};
      try {
        const r = await fetch(`${SUPABASE_URL}/functions/v1/invitar`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ token: inv.token }) });
        envio = await r.json().catch(() => ({}));
      } catch { envio = { error: "sin_conexion" }; }
      if (envio.enviado) {
        $("estadoInv").textContent = envio.cuenta === "existente"
          ? `✓ Correo enviado a ${email}. Ya tenía cuenta en OnceMore: al aceptar se le añadirá este negocio. Enlace de respaldo:`
          : `✓ Correo enviado a ${email}. Si no le llega, envíale este enlace (caduca en 7 días):`;
        aviso(`Invitación enviada por correo a ${email}.`, "ok");
      } else {
        $("estadoInv").textContent = (envio.error === "limite_correo" ? "Se ha alcanzado el límite de correos por hora." : "No se pudo enviar el correo.") + " Envíale este enlace a mano (caduca en 7 días):";
        aviso("La invitación está creada, pero el correo no salió. Usa «Copiar enlace» o «Abrir en el correo».", "error");
      }
      $("iEmail").value = ""; cargarNegocios();
    } catch (e) { m.className = "msg error"; m.textContent = textoError(e); }
    finally { $("enviarInv").disabled = false; }
  });
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); aviso("Copiado.", "ok"); }
    catch { aviso("No se pudo copiar: selecciónalo y cópialo a mano.", "error"); }
  }
  $("copiarInv").onclick = () => copiar($("urlInv").textContent);

  // ── QR de alta ──
  function cargarQRLib() {
    if (window.qrcode) return Promise.resolve();
    return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "vendor/qrcode-generator-1.4.4.js"; s.onload = ok; s.onerror = () => ko(new Error("no se pudo cargar el generador de QR")); document.head.appendChild(s); });
  }
  const urlAlta = () => `${WEB}alta.html?n=${actual.slug}&c=${actual.codigo_alta}`;
  async function pintarQR() {
    $("urlAlta").textContent = urlAlta();
    try { await cargarQRLib(); } catch (e) { $("qrAlta").textContent = e.message; return; }
    const qr = qrcode(0, "M"); qr.addData(urlAlta()); qr.make();
    $("qrAlta").innerHTML = qr.createImgTag(6, 0); $("qrAlta").querySelector("img").alt = `QR de alta de ${actual.nombre}`;
  }
  $("copiarAlta").onclick = () => copiar(urlAlta());
  $("descargarQR").onclick = async () => {
    await cargarQRLib();
    const qr = qrcode(0, "M"); qr.addData(urlAlta()); qr.make();
    const n = qr.getModuleCount(), escala = 24, borde = 4, lado = (n + borde * 2) * escala;
    const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, lado, lado); x.fillStyle = "#000";
    for (let f = 0; f < n; f++) for (let k = 0; k < n; k++) if (qr.isDark(f, k)) x.fillRect((k + borde) * escala, (f + borde) * escala, escala, escala);
    const a = document.createElement("a"); a.download = `qr-alta-${actual.slug}.png`; a.href = c.toDataURL("image/png"); a.click();
  };

  // ── Correo de bienvenida (función bienvenida) ──
  const ERR_BIENV = {
    smtp_sin_configurar: "Falta configurar el servidor de correo (secreto SMTP_PASS en Supabase).",
    correo_no_valido: "Escribe un correo válido.",
    correo_no_enviado: "El servidor de correo no aceptó el envío. Prueba de nuevo en unos minutos.",
    no_encontrado: "Este negocio ya no existe.",
  };
  async function llamarBienvenida(cuerpo) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    const r = await fetch(`${SUPABASE_URL}/functions/v1/bienvenida`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ negocio_id: actual.id, ...cuerpo }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "correo_no_enviado");
    return d;
  }
  const fechaHora = (t) => new Date(t).toLocaleString("es-ES", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  function estadoBienv(d) {
    const partes = [d.enviada_en ? `Enviado el ${fechaHora(d.enviada_en)}.` : "Aún no se ha enviado."];
    if (!d.dueno) partes.push("No hay dueño ni invitación de dueño: escribe el correo a mano.");
    if (d.smtp === false) partes.push("Falta configurar el servidor de correo (SMTP_PASS).");
    $("bEstado").textContent = partes.join(" ");
  }
  let bienvDe = null;
  async function cargarBienvenida() {
    const id = actual.id; bienvDe = id;
    $("bMarco").hidden = true; $("bMarco").removeAttribute("srcdoc"); $("bPara").value = ""; $("bEstado").textContent = "Cargando…";
    try {
      const d = await llamarBienvenida({ accion: "vista" });
      if (bienvDe !== id) return;
      $("bPara").value = d.para || ""; estadoBienv(d); $("bMarco").dataset.html = d.html;
    } catch (e) { if (bienvDe === id) $("bEstado").textContent = ERR_BIENV[e.message] || textoError(e); }
  }
  $("bVista").onclick = async () => {
    const m = $("bMarco");
    if (!m.dataset.html) await cargarBienvenida();
    if (!m.dataset.html) return;
    m.srcdoc = m.dataset.html; m.hidden = false; m.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  $("fBienv").onsubmit = async (ev) => {
    ev.preventDefault();
    const para = $("bPara").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) { aviso(ERR_BIENV.correo_no_valido, "error"); $("bPara").focus(); return; }
    if (!confirm(`¿Enviar el correo de bienvenida de ${actual.nombre} a ${para}?`)) return;
    $("bEnviar").disabled = true; $("bEstado").textContent = "Enviando…";
    try {
      const d = await llamarBienvenida({ accion: "enviar", para });
      estadoBienv({ ...d, dueno: true });
      aviso(`Correo de bienvenida enviado a ${d.para}.`, "ok");
    } catch (e) {
      $("bEstado").textContent = ERR_BIENV[e.message] || textoError(e);
      aviso(ERR_BIENV[e.message] || textoError(e), "error");
    } finally { $("bEnviar").disabled = false; }
  };

  // ── Invitaciones ──
  async function cargarInvitaciones() {
    const ul = $("listaInvs"); ul.textContent = "";
    let invs = [];
    try { invs = await rpc("admin_invitaciones", { p_negocio: actual.id }); } catch (e) { aviso(textoError(e), "error"); return; }
    if (!invs.length) { const li = document.createElement("li"); li.textContent = "Todavía no hay invitaciones."; ul.appendChild(li); return; }
    const fecha = (d) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    for (const i of invs) {
      const li = document.createElement("li");
      const info = document.createElement("div"); info.style.minWidth = "0";
      const mail = document.createElement("div"); mail.className = "mail"; mail.textContent = i.email;
      const est = document.createElement("div"); est.className = "est";
      const pill = document.createElement("span"); pill.className = "pill";
      const pendiente = !i.usada_en && new Date(i.expira_en) > new Date();
      if (i.usada_en) { pill.classList.add("usada"); pill.textContent = "Activada"; }
      else if (pendiente) { pill.classList.add("pend"); pill.textContent = "Pendiente"; }
      else { pill.classList.add("cad"); pill.textContent = "Caducada"; }
      est.append(pill, `${i.rol === "dueno" ? "Dueño" : i.rol === "taquilla" ? "Taquilla" : "Empleado"} · ` + (i.usada_en ? `activada el ${fecha(i.usada_en)}` : pendiente ? `caduca el ${fecha(i.expira_en)}` : `enviada el ${fecha(i.creada_en)}`));
      info.append(mail, est); li.appendChild(info);
      if (pendiente) {
        const b = document.createElement("button"); b.className = "btn"; b.textContent = "Anular";
        b.onclick = async () => { try { await rpc("admin_anular_invitacion", { p_id: i.id }); aviso("Invitación anulada.", "ok"); cargarInvitaciones(); cargarNegocios(); } catch (e) { aviso(textoError(e), "error"); } };
        li.appendChild(b);
      }
      ul.appendChild(li);
    }
  }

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
  // ── Restablecer contraseñas ──
  async function enlaceRestablecer(args) {
    const [r] = await rpc("admin_restablecer", args);
    return { url: `${WEB}restablecer.html?r=${r.token}`, email: r.email };
  }
  // Caja con el enlace, «Copiar» y «Abrir en el correo»
  function cajaEnlace(cont, email, url, alHacer) {
    cont.textContent = "";
    const caja = document.createElement("div"); caja.className = "enlace"; caja.style.gridColumn = "1/-1";
    const t = document.createElement("span"); t.className = "campo"; t.textContent = `Enlace para ${email} · caduca en 24 horas`;
    const code = document.createElement("code"); code.textContent = url;
    const acc = document.createElement("div"); acc.className = "acciones";
    const c = document.createElement("button"); c.className = "btn"; c.textContent = "Copiar enlace"; c.onclick = () => copiar(url);
    const a = document.createElement("a"); a.className = "btn principal"; a.style.textDecoration = "none"; a.textContent = "Abrir en el correo";
    const cuerpo = `Hola:\n\nHemos recibido una petición para cambiar tu contraseña de OnceMore.\n\nAbre este enlace y crea una contraseña nueva (caduca en 24 horas):\n${url}\n\nSi no lo has pedido tú, ignora este correo.\n\nUn saludo`;
    a.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Crea tu nueva contraseña de OnceMore")}&body=${encodeURIComponent(cuerpo)}`;
    if (alHacer) a.addEventListener("click", alHacer);
    acc.append(c, a); caja.append(t, code, acc); cont.appendChild(caja);
  }

  async function cargarEquipo() {
    const ul = $("listaEquipo"); ul.textContent = ""; $("enlaceEquipo").textContent = "";
    let equipo = [];
    try { equipo = await rpc("admin_equipo", { p_negocio: actual.id }); } catch (e) { aviso(textoError(e), "error"); return; }
    if (!equipo.length) { const li = document.createElement("li"); li.textContent = "Todavía no hay nadie en el equipo. Invita al dueño en «Invitar»."; ul.appendChild(li); return; }
    for (const m of equipo) {
      const li = document.createElement("li"); li.className = "miembro";
      const info = document.createElement("div"); info.style.minWidth = "0";
      const mail = document.createElement("div"); mail.className = "mail"; mail.textContent = m.email;
      const est = document.createElement("div"); est.className = "est";
      est.textContent = (m.rol === "dueno" ? "Dueño" : m.rol === "taquilla" ? "Taquilla" : "Empleado") + " · " + (m.ultimo_acceso ? `último acceso el ${new Date(m.ultimo_acceso).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}` : "todavía no ha entrado")
        + ` · ${m.sesiones} ${m.sesiones === 1 ? "sesión abierta" : "sesiones abiertas"}`;
      info.append(mail, est);
      const acc = document.createElement("div"); acc.className = "acciones";
      const mkb = (txt, fn) => { const x = document.createElement("button"); x.className = "btn"; x.textContent = txt; x.onclick = fn; acc.appendChild(x); };
      mkb("Restablecer contraseña", async () => {
        try { const e = await enlaceRestablecer({ p_user: m.user_id }); cajaEnlace($("enlaceEquipo"), e.email, e.url); $("enlaceEquipo").scrollIntoView({ behavior: "smooth", block: "nearest" }); }
        catch (err) { aviso(textoError(err), "error"); }
      });
      if (m.sesiones > 0) mkb("Cerrar sus sesiones", async () => {
        if (!confirm(`¿Cerrar todas las sesiones de ${m.email}? Tendrá que volver a entrar con contraseña y código.`)) return;
        try { const n = await rpc("admin_cerrar_sesiones", { p_user: m.user_id }); aviso(`Sesiones cerradas: ${n}.`, "ok"); cargarEquipo(); } catch (err) { aviso(textoError(err), "error"); }
      });
      mkb("Quitar del equipo", async () => {
        if (!confirm(`¿Quitar a ${m.email} del equipo de ${actual.nombre}? Dejará de poder entrar en su panel.`)) return;
        try { await rpc("admin_quitar_miembro", { p_negocio: actual.id, p_user: m.user_id }); aviso("Quitado del equipo.", "ok"); cargarEquipo(); cargarNegocios(); } catch (err) { aviso(textoError(err), "error"); }
      });
      li.append(info, acc); ul.appendChild(li);
    }
  }

  // ── Acceso ──
  $("entrar").onclick = async () => {
    const m = $("loginMsg"); m.className = "msg"; m.textContent = "Entrando…"; $("entrar").disabled = true;
    try {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" }, body: JSON.stringify({ email: $("email").value.trim(), password: $("pass").value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error_code === "invalid_credentials" ? "Email o contraseña incorrectos." : "No se pudo entrar.");
      guardar({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + d.expires_in });
      m.textContent = ""; await pintar();
    } catch (e) { m.className = "msg error"; m.textContent = e.message; }
    finally { $("entrar").disabled = false; }
  };
  $("pass").addEventListener("keydown", (ev) => { if (ev.key === "Enter") $("entrar").click(); });
  // ── Eliminar negocio (definitivo) ──
  $("eliminarNegocio").onclick = async () => {
    if (!actual) return;
    const escrito = prompt(`Vas a ELIMINAR «${actual.nombre}» para siempre.\n\n· Sus ${actual.tarjetas} tarjetas quedarán anuladas en los móviles.\n· Se borran los nombres de sus clientes.\n· Su equipo deja de poder entrar y su QR de alta deja de funcionar.\n\nNo se puede deshacer. Para confirmar, escribe: ${actual.slug}`);
    if (escrito === null) return;
    if (escrito.trim().toLowerCase() !== actual.slug) { aviso(ERRORES.confirmacion_no_valida, "error"); return; }
    const b = $("eliminarNegocio"); b.disabled = true; b.textContent = "Eliminando…";
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/eliminar-negocio`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ negocio_id: actual.id, confirmacion: escrito.trim().toLowerCase() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(ERRORES[d.error] || d.error || `HTTP ${r.status}`);
      aviso(`«${actual.nombre}» eliminado. Tarjetas anuladas: ${d.tarjetas} (avisados ${d.iphones} iPhone y ${d.google} en Google Wallet).`, "ok");
      actual = null; await cargarNegocios(); verVista("negocios");
    } catch (e) { aviso("No se pudo eliminar: " + e.message, "error"); }
    finally { b.disabled = false; b.textContent = "Eliminar negocio"; }
  };
  $("salir").onclick = () => { guardar(null); actual = null; verVista("resumen"); pintar(); };
  pintar();
