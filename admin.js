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
    faltan_datos: "Faltan datos obligatorios.", factura_repetida: "Ya hay una factura con ese número.", factura_no_encontrada: "No se encuentra esa factura (las de Stripe no se cambian aquí).",
    gasto_no_encontrado: "No se encuentra ese gasto (las comisiones de Stripe no se cambian aquí).", trimestre_no_valido: "El trimestre no es válido.",
    faltan_datos_emisor: "Antes de la primera factura, rellena «Mis datos de factura» (nombre, NIF y domicilio fiscal).", faltan_datos_cliente: "Escribe el nombre, el NIF y la dirección del cliente.",
    fecha_no_valida: "La fecha no es válida (no puede ser de días que aún no han llegado).", fecha_anterior: "La fecha no puede ser anterior a la de la última factura: las facturas van en orden.",
    lineas_no_validas: "Revisa las líneas: cada una necesita concepto, cantidad y precio.", falta_motivo: "Escribe el motivo de la rectificación.",
    ya_rectificada: "Esa factura ya tiene una rectificativa.", email_no_valido: "El correo no es válido.", correo_sin_configurar: "El correo de salida no está configurado.", correo_no_enviado: "No se pudo enviar el correo. Prueba otra vez en un rato.",
    estado_no_valido: "Elige un estado válido.", contacto_repetido: "Ya hay un contacto con ese nombre en Ventas.",
    contacto_no_encontrado: "Ese contacto ya no existe.", falta_texto: "Escribe la nota.", lista_no_valida: "La lista no es válida (como mucho 2.000 filas).",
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
    cargarImpresos();
  }
  // ── Carnets impresos: pedidos de los clubes ──
  const ESTADO_IMP = { pendiente: "Recibido", en_produccion: "Imprimiéndose", enviado: "Enviado", cancelado: "Cancelado" };
  async function cargarImpresos() {
    let pedidos;
    try { pedidos = await rpc("admin_pedidos_carnets"); } catch (e) { aviso(textoError(e), "error"); return; }
    const ul = $("impresosAdmin"); ul.textContent = "";
    $("seccionImpresos").hidden = !pedidos.length;
    const abiertos = pedidos.filter((p) => p.estado === "pendiente" || p.estado === "en_produccion");
    $("impresosSub").textContent = abiertos.length ? `${abiertos.length} por hacer · ${abiertos.reduce((s, p) => s + Number(p.total), 0)} carnets` : "Nada pendiente";
    for (const p of pedidos) {
      const li = document.createElement("li");
      const izq = document.createElement("div");
      izq.append(Object.assign(document.createElement("b"), { textContent: p.negocio }),
        Object.assign(document.createElement("span"), { className: "que", textContent: `${p.total} ${Number(p.total) === 1 ? "carnet" : "carnets"} · pedido nº ${p.id} · ${fechaES(String(p.creado_en).slice(0, 10))} · el club lleva ${p.usados} de ${p.cupo} gratis` }));
      const sel = document.createElement("select"); sel.setAttribute("aria-label", `Estado del pedido ${p.id}`);
      for (const [k, v] of Object.entries(ESTADO_IMP)) sel.append(new Option(v, k, false, k === p.estado));
      sel.addEventListener("change", async () => {
        const antes = p.estado; sel.disabled = true;
        try { await rpc("admin_estado_pedido_carnets", { p_pedido: p.id, p_estado: sel.value }); p.estado = sel.value; aviso(`Pedido nº ${p.id}: ${ESTADO_IMP[sel.value].toLowerCase()}.`, "ok"); cargarImpresos(); }
        catch (e) { sel.value = antes; aviso(textoError(e), "error"); }
        finally { sel.disabled = false; }
      });
      const envio = Object.assign(document.createElement("span"), { className: "envio", textContent: `Enviar a: ${p.envio}${p.nota ? `\nNota: ${p.nota}` : ""}${p.enviado_en ? `\nEnviado el ${fechaES(String(p.enviado_en).slice(0, 10))}` : ""}` });
      const bot = document.createElement("div"); bot.className = "botones";
      if (p.estado !== "cancelado") for (const [formato, texto] of [["imprenta", "PDF imprenta"], ["hojas", "PDF en A4"]]) {
        const b = Object.assign(document.createElement("button"), { type: "button", className: "btn", textContent: texto });
        b.addEventListener("click", () => descargarCarnetsAdmin(p.id, formato, b));
        bot.append(b);
      }
      bot.append(sel);
      li.append(izq, Object.assign(document.createElement("span"), { className: "que", textContent: ESTADO_IMP[p.estado] }), envio, bot);
      ul.append(li);
    }
  }
  async function descargarCarnetsAdmin(pedido, formato, btn) {
    const texto = btn.textContent; btn.disabled = true; btn.textContent = "Preparando…";
    try {
      if (!(await asegurarSesion())) throw new Error("sin_sesion");
      const r = await fetch(`${SUPABASE_URL}/functions/v1/carnets`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ pedido, formato }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `HTTP ${r.status}`); }
      const nombre = (r.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "carnets.pdf";
      const url = URL.createObjectURL(await r.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { btn.disabled = false; btn.textContent = texto; }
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
  const VISTAS = { resumen: "vistaResumen", negocios: "vistaNegocios", nuevo: "vistaNuevo", ficha: "vistaFicha", cobros: "vistaCobros", ventas: "vistaVentas", cuentas: "vistaCuentas" };
  let vistaActual = "resumen";
  function verVista(v) {
    vistaActual = v;
    for (const [k, id] of Object.entries(VISTAS)) $(id).hidden = k !== v;
    const nav = v === "nuevo" || v === "ficha" ? "negocios" : v;
    document.querySelectorAll("#secciones button").forEach((b) => { if (b.dataset.vista === nav) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll("#secciones button").forEach((b) => b.addEventListener("click", () => { verVista(b.dataset.vista); if (b.dataset.vista === "negocios") { actual = null; pintarLista(); } if (b.dataset.vista === "ventas") cargarCRM(); if (b.dataset.vista === "cuentas") cargarCuentas(); }));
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
  // OnceMore Socios: club deportivo o gimnasio (un gimnasio no ve partidos, taquilla ni entradas)
  const planDeSocios = (sel) => { const o = sel.selectedOptions[0]; return !!o && /Socios/.test((o.parentElement && o.parentElement.label) || o.value); };
  const verTipoNuevo = () => { $("nTipoSociosCampo").hidden = !planDeSocios($("nPlan")); };
  $("nPlan").addEventListener("change", verTipoNuevo); verTipoNuevo();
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
      if (planDeSocios($("nPlan"))) await rpc("admin_tipo_socios", { p_negocio: n.id, p_tipo: $("nTipoSocios").value });
      m.textContent = ""; $("formNegocio").reset(); elegirTipo("nuevo", "premio"); verTipoNuevo();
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
    $("formTipoSocios").hidden = actual.linea !== "socios"; $("dTipoSocios").value = ["gimnasio", "ocio"].includes(actual.tipo_negocio) ? actual.tipo_negocio : "club";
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

  $("formTipoSocios").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const tipo = $("dTipoSocios").value;
    if (tipo === (["gimnasio", "ocio"].includes(actual.tipo_negocio) ? actual.tipo_negocio : "club")) return;
    $("guardarTipoSocios").disabled = true;
    try {
      await rpc("admin_tipo_socios", { p_negocio: actual.id, p_tipo: tipo });
      aviso(tipo === "ocio" ? "Ahora es de eventos y ocio: crea tipos de pase con días y copas, y en la puerta hay modo barra para descontar copas." : tipo === "gimnasio" ? "Ahora es un gimnasio: su panel ya no enseña partidos, taquilla ni entradas, y sus socios pueden entrar varias veces al día." : "Ahora es un club deportivo: su panel enseña partidos, taquilla y entradas.", "ok");
      const id = actual.id; await cargarNegocios(); abrir(id);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { $("guardarTipoSocios").disabled = false; }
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
  // ── Ventas: CRM de clubes y negocios a los que se vende OnceMore ──
  const ESTADOS_CRM = { pendiente: "Por contactar", contactado: "Contactado", demo: "Demo hecha", prueba: "En prueba", cliente: "Cliente", descartado: "Descartado" };
  const EMBUDO = ["pendiente", "contactado", "demo", "prueba", "cliente"];
  const AZUL = "#2b7fb8", OCRE = "#b07a1e", GRIS = "#d5ddd8";
  let contactos = [], crmFiltro = "todos", crmActual = null, crmModo = "panel", crmZona = "", crmEst = null;
  const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const masDias = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const fechaCorta = (iso) => new Date(iso + (iso.length === 10 ? "T12:00:00" : "")).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const telLimpio = (t) => String(t || "").replace(/[^\d+]/g, "");
  const enlaceWhatsApp = (t) => { let d = telLimpio(t).replace(/^\+/, ""); if (/^[6789]\d{8}$/.test(d)) d = "34" + d; return d.length >= 10 ? `https://wa.me/${d}` : null; };
  const enlaceInstagram = (i) => { const u = String(i || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, ""); return /^[\w.]{1,30}$/.test(u) ? `https://www.instagram.com/${u}/` : null; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const abiertoCRM = (c) => !["cliente", "descartado"].includes(c.estado);
  const el = (tag, props, ...hijos) => { const e = document.createElement(tag); if (props) Object.assign(e, props); e.append(...hijos.filter((h) => h != null)); return e; };
  const SVG = "http://www.w3.org/2000/svg";
  const sv = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };

  async function cargarCRM() {
    try {
      const [c, est] = await Promise.all([rpc("admin_crm_contactos"), rpc("admin_crm_estadisticas").catch(() => null)]);
      contactos = c; crmEst = est;
    } catch (e) { aviso(textoError(e), "error"); return; }
    pintarCRM();
  }
  function pintarCRM() {
    pintarZonas();
    if (crmModo === "panel") pintarPanelCRM();
    else if (crmModo === "lista") pintarListaCRM();
    else pintarTablero();
  }

  // Pestañas Resumen · Lista · Tablero
  const MODOS = { panel: "crmPanel", lista: "crmListaCaja", tablero: "crmTablero" };
  function verModo(m) {
    crmModo = m;
    document.querySelectorAll(".crm-modos button").forEach((b) => { const on = b.dataset.modo === m; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    for (const [k, id] of Object.entries(MODOS)) $(id).hidden = k !== m;
    pintarCRM();
  }
  document.querySelectorAll(".crm-modos button").forEach((b, i, todos) => {
    b.addEventListener("click", () => verModo(b.dataset.modo));
    b.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      const s = todos[(i + d + todos.length) % todos.length]; s.focus(); verModo(s.dataset.modo);
    });
  });
  function irALista(estado, zona) {
    crmFiltro = estado || "todos"; crmZona = zona || "";
    document.querySelectorAll("#crmFiltros button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.estado === crmFiltro)));
    $("crmBuscar").value = ""; verModo("lista"); $("crmZona").value = crmZona;
  }

  // Globo con el dato al pasar por encima (también con el teclado)
  const tip = $("crmTip");
  function conTip(nodo, texto) {
    const ver = (ev) => {
      tip.textContent = ""; for (const [i, l] of texto().split("\n").entries()) tip.append(i ? el("span", { textContent: l }) : el("b", { textContent: l }));
      tip.hidden = false;
      const r = nodo.getBoundingClientRect(), t = tip.getBoundingClientRect();
      const x = ev && ev.clientX != null && ev.type !== "focus" ? ev.clientX : r.left + r.width / 2;
      const y = ev && ev.clientY != null && ev.type !== "focus" ? ev.clientY : r.top;
      tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, x - t.width / 2)) + "px";
      tip.style.top = Math.max(8, y - t.height - 12) + "px";
    };
    const fuera = () => { tip.hidden = true; };
    nodo.addEventListener("pointermove", ver); nodo.addEventListener("pointerleave", fuera);
    nodo.addEventListener("focus", ver); nodo.addEventListener("blur", fuera);
  }

  function pintarPanelCRM() {
    const total = contactos.length, hoy = hoyISO();
    const n = (e) => contactos.filter((c) => c.estado === e).length;
    const trabajados = contactos.filter((c) => c.estado !== "pendiente").length;
    const clientes = n("cliente"), conversacion = n("contactado") + n("demo"), prueba = n("prueba");
    const atrasados = contactos.filter((c) => abiertoCRM(c) && c.proxima_fecha && c.proxima_fecha < hoy).length;
    const cuota = cuotaClientesCRM();
    const k = $("crmKpis"); k.textContent = "";
    const kpi = (titulo, valor, nota, cls, accion) => {
      const d = el(accion ? "button" : "div", { className: "crm-kpi" + (cls ? " " + cls : "") }, el("span", { textContent: titulo }), el("b", { textContent: valor }), nota ? el("small", { textContent: nota }) : null);
      if (accion) { d.type = "button"; d.onclick = accion; }
      k.appendChild(d);
    };
    kpi("En la lista", fmt(total), `${fmt(n("pendiente"))} sin contactar todavía`, "", () => irALista("todos"));
    kpi("Trabajados", `${pct(trabajados, total)} %`, `${fmt(trabajados)} de ${fmt(total)} contactados`, "", null);
    kpi("En conversación", fmt(conversacion + prueba), `${fmt(prueba)} en prueba`, "", () => irALista("prueba"));
    kpi("Clientes", fmt(clientes), trabajados ? `${pct(clientes, trabajados)} % de los trabajados` : "aún ninguno", "verde", () => irALista("cliente"));
    kpi("Cuotas de clientes", `${fmt(cuota.euros)} €/mes`, cuota.sinNegocio ? `${fmt(cuota.sinNegocio)} sin negocio vinculado` : "sin IVA", "", null);
    kpi("Atrasados", fmt(atrasados), atrasados ? "acciones con fecha pasada" : "todo al día", atrasados ? "alerta" : "", atrasados ? () => { verModo("panel"); $("crmAgenda").scrollIntoView({ behavior: "smooth", block: "center" }); } : null);
    pintarEmbudo(); pintarAgenda(); pintarActividad(); pintarRegiones(); pintarDinero();
  }

  function cuotaClientesCRM() {
    let euros = 0, sinNegocio = 0, conNegocio = 0;
    for (const c of contactos.filter((x) => x.estado === "cliente")) {
      const neg = c.negocio_id && negocios.find((x) => x.id === c.negocio_id);
      if (!neg) { sinNegocio++; continue; }
      conNegocio++; if (neg.plan !== "gratis" && !neg.suscripcion_pausada) euros += PRECIO_PLAN[neg.plan] || 0;
    }
    return { euros, sinNegocio, conNegocio };
  }

  // Embudo: barras horizontales, una por paso. La anchura es el número de contactos en ese paso.
  function pintarEmbudo() {
    const caja = $("crmEmbudo"); caja.textContent = "";
    const total = contactos.length;
    const filas = EMBUDO.map((e) => [e, contactos.filter((c) => c.estado === e).length]);
    const desc = contactos.filter((c) => c.estado === "descartado").length;
    // Cuántos han llegado al menos a cada paso (para la conversión entre pasos)
    const alcanzan = EMBUDO.map((_, i) => filas.slice(i).reduce((t, [, v]) => t + v, 0));
    $("crmEmbudoNota").textContent = total ? `${fmt(total)} contactos${desc ? ` · ${fmt(desc)} descartados` : ""}` : "";
    if (!total) { caja.append(el("p", { className: "vacio", textContent: "Cuando añadas contactos, aquí verás en qué paso está cada uno." })); return; }
    const max = Math.max(...filas.map(([, v]) => v), 1);
    const lista = el("div", { className: "crm-embudo" });
    filas.forEach(([e, v], i) => {
      const fila = el("button", { type: "button", className: "crm-fila" });
      fila.setAttribute("aria-label", `${ESTADOS_CRM[e]}: ${fmt(v)} contactos. Ver la lista`);
      const barra = el("span", { className: "crm-barra" }); barra.style.width = Math.max(v ? 1.5 : 0, (v / max) * 100) + "%"; barra.dataset.paso = String(i);
      const paso = i ? pct(alcanzan[i], alcanzan[i - 1]) : null;
      fila.append(el("span", { className: "crm-etq", textContent: ESTADOS_CRM[e] }), el("span", { className: "crm-pista" }, barra), el("span", { className: "crm-num", textContent: fmt(v) }));
      fila.onclick = () => irALista(e);
      conTip(fila, () => `${ESTADOS_CRM[e]}\n${fmt(v)} contactos · ${pct(v, total)} % de la lista` + (paso != null ? `\n${paso} % de los del paso anterior han llegado hasta aquí` : ""));
      lista.appendChild(fila);
    });
    caja.appendChild(lista);
    const trab = total - filas[0][1] - desc, gan = filas[4][1];
    const resumen = el("div", { className: "crm-conversion" });
    const dato = (v, txt) => resumen.append(el("div", {}, el("b", { textContent: v }), el("span", { textContent: txt })));
    dato(`${pct(trab + desc, total)} %`, "de la lista ya contactada");
    dato(trab + desc ? `${pct(gan, trab + desc)} %` : "—", "de los contactados acaban de cliente");
    dato(fmt(desc), "descartados");
    caja.appendChild(resumen);
  }

  function pintarAgenda() {
    const ul = $("crmAgenda"); ul.textContent = "";
    const hoy = hoyISO(), semana = masDias(hoy, 7);
    const lista = contactos.filter((c) => abiertoCRM(c) && c.proxima_fecha && c.proxima_fecha <= semana).sort((x, y) => x.proxima_fecha.localeCompare(y.proxima_fecha));
    const tarde = lista.filter((c) => c.proxima_fecha < hoy).length, deHoy = lista.filter((c) => c.proxima_fecha === hoy).length;
    $("crmAgendaNota").textContent = lista.length ? [tarde && `${fmt(tarde)} atrasadas`, deHoy && `${fmt(deHoy)} para hoy`, `${fmt(lista.length - tarde - deHoy)} esta semana`].filter(Boolean).join(" · ") : "";
    if (!lista.length) {
      const sinFecha = contactos.filter((c) => c.estado === "pendiente").length;
      ul.append(el("li", { className: "vacio" }, sinFecha ? `Nada apuntado para esta semana. Tienes ${fmt(sinFecha)} clubes por contactar: abre uno y ponle una próxima acción con fecha.` : "Nada apuntado para esta semana."));
      return;
    }
    for (const c of lista.slice(0, 6)) {
      const cuando = c.proxima_fecha < hoy ? "tarde" : c.proxima_fecha === hoy ? "hoy" : "";
      const li = el("li", { className: cuando });
      const fecha = el("span", { className: "crm-dia" }, el("b", { textContent: new Date(c.proxima_fecha + "T12:00:00").getDate() }), el("span", { textContent: new Date(c.proxima_fecha + "T12:00:00").toLocaleDateString("es-ES", { month: "short" }).replace(".", "") }));
      const info = el("div", { className: "crm-que" }, el("b", { textContent: c.nombre }), el("span", { textContent: (cuando === "tarde" ? "Atrasado · " : cuando === "hoy" ? "Hoy · " : "") + (c.proxima_accion || "Sin apuntar qué hacer") }));
      const b = el("button", { type: "button", className: "btn", textContent: "Abrir" }); b.setAttribute("aria-label", `Abrir ${c.nombre}`); b.onclick = () => abrirContacto(c.id);
      li.append(fecha, info, b); ul.appendChild(li);
    }
    if (lista.length > 6) { const b = el("button", { type: "button", className: "enlace-texto", textContent: `Ver las ${fmt(lista.length)} en el tablero` }); b.onclick = () => verModo("tablero"); ul.append(el("li", { className: "vacio" }, `Y ${fmt(lista.length - 6)} más. `, b)); }
  }

  // Seguimiento: barras apiladas por semana (notas y cambios de estado). Las altas e importaciones van aparte en la nota.
  function pintarActividad() {
    const caja = $("crmActividad"); caja.textContent = "";
    const sem = (crmEst && crmEst.semanas) || [];
    const altas = sem.reduce((t, s) => t + s.altas, 0), ganados = sem.reduce((t, s) => t + s.ganados, 0);
    const toques = sem.reduce((t, s) => t + s.notas + s.cambios, 0);
    $("crmActividadNota").textContent = [`${fmt(toques)} seguimientos`, ganados && `${fmt(ganados)} clientes ganados`, altas && `${fmt(altas)} contactos nuevos`].filter(Boolean).join(" · ");
    if (!sem.length) { caja.append(el("p", { className: "vacio", textContent: "No se pudo cargar la actividad." })); return; }
    const W = Math.max(320, Math.round(caja.clientWidth || 640)), H = W < 500 ? 190 : 220, iz = 30, ab = 26, ar = 10, de = 6;
    const max = Math.max(4, ...sem.map((s) => s.notas + s.cambios));
    const paso = Math.ceil(max / 4), tope = paso * 4;
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "crm-svg", role: "img", "aria-label": `Seguimientos por semana en las últimas 12 semanas: ${sem.map((s) => `semana del ${fechaCorta(s.semana)}, ${s.notas} notas y ${s.cambios} cambios de estado`).join("; ")}` });
    const y = (v) => H - ab - (v / tope) * (H - ab - ar);
    for (let v = 0; v <= tope; v += paso) {
      svg.append(sv("line", { x1: iz, x2: W - de, y1: y(v), y2: y(v), class: v ? "crm-reja" : "crm-base" }));
      const t = sv("text", { x: iz - 6, y: y(v) + 4, class: "crm-eje", "text-anchor": "end" }); t.textContent = v; svg.append(t);
    }
    const ancho = (W - iz - de) / sem.length, barra = Math.min(28, ancho * 0.6);
    sem.forEach((s, i) => {
      const x = iz + i * ancho + (ancho - barra) / 2;
      const g = sv("g", { tabindex: "0", class: "crm-col", role: "img", "aria-label": `Semana del ${fechaCorta(s.semana)}: ${s.notas} notas, ${s.cambios} cambios de estado` });
      g.append(sv("rect", { x: iz + i * ancho, y: ar, width: ancho, height: H - ab - ar, class: "crm-golpe" }));
      let base = 0;
      for (const [v, color] of [[s.notas, AZUL], [s.cambios, OCRE]]) {
        if (!v) continue;
        const y1 = y(base + v), alto = y(base) - y1 - (base ? 2 : 0);
        g.append(sv("rect", { x, y: y1, width: barra, height: Math.max(1, alto), rx: 3, fill: color }));
        base += v;
      }
      if (i % (W < 500 ? 3 : 2) === 0 || sem.length <= 6) { const t = sv("text", { x: x + barra / 2, y: H - 8, class: "crm-eje", "text-anchor": "middle" }); t.textContent = fechaCorta(s.semana); svg.append(t); }
      svg.append(g);
      conTip(g, () => `Semana del ${fechaCorta(s.semana)}\nNotas y llamadas: ${fmt(s.notas)}\nCambios de estado: ${fmt(s.cambios)}` + (s.ganados ? `\nClientes ganados: ${fmt(s.ganados)}` : "") + (s.altas ? `\nContactos nuevos: ${fmt(s.altas)}` : ""));
    });
    caja.appendChild(svg);
  }

  // Por zona: barras apiladas, trabajados y sin contactar
  function pintarRegiones() {
    const caja = $("crmRegiones"); caja.textContent = "";
    const zonas = new Map();
    for (const c of contactos) {
      const z = (c.localidad || "Sin zona").trim();
      const v = zonas.get(z) || { total: 0, trabajados: 0, clientes: 0 };
      v.total++; if (c.estado !== "pendiente") v.trabajados++; if (c.estado === "cliente") v.clientes++;
      zonas.set(z, v);
    }
    if (!zonas.size) { caja.append(el("p", { className: "vacio", textContent: "Sin contactos todavía." })); return; }
    const filas = [...zonas].sort((a, b) => b[1].trabajados - a[1].trabajados || b[1].total - a[1].total || a[0].localeCompare(b[0], "es"));
    const max = Math.max(...filas.map(([, v]) => v.total));
    const lista = el("div", { className: "crm-zonas" });
    for (const [z, v] of filas.slice(0, 20)) {
      const fila = el("button", { type: "button", className: "crm-fila" });
      fila.setAttribute("aria-label", `${z}: ${v.trabajados} de ${v.total} trabajados. Ver la lista`);
      const pista = el("span", { className: "crm-pista" });
      const a = el("span", { className: "crm-tramo azul" }); a.style.width = (v.trabajados / max) * 100 + "%";
      const b = el("span", { className: "crm-tramo gris" }); b.style.width = ((v.total - v.trabajados) / max) * 100 + "%";
      if (v.trabajados) pista.append(a); if (v.total - v.trabajados) pista.append(b);
      fila.append(el("span", { className: "crm-etq", textContent: z }), pista, el("span", { className: "crm-num", textContent: `${fmt(v.trabajados)}/${fmt(v.total)}` }));
      fila.onclick = () => irALista("todos", z);
      conTip(fila, () => `${z}\n${fmt(v.trabajados)} trabajados de ${fmt(v.total)}` + (v.clientes ? `\n${fmt(v.clientes)} clientes` : ""));
      lista.appendChild(fila);
    }
    caja.appendChild(lista);
    if (filas.length > 20) caja.append(el("p", { className: "sub", textContent: `Y ${fmt(filas.length - 20)} zonas más en la lista.` }));
  }

  function pintarDinero() {
    const caja = $("crmDinero"); caja.textContent = "";
    const c = cuotaClientesCRM();
    const prueba = contactos.filter((x) => x.estado === "prueba").length;
    const minimo = PRECIO_PLAN.socios_base;
    const fila = (t, v, nota) => caja.append(el("div", { className: "crm-euros" }, el("span", { textContent: t }), el("b", { textContent: v }), nota ? el("small", { textContent: nota }) : null));
    fila("Cobras ahora", `${fmt(c.euros)} €/mes`, `${fmt(c.euros * 12)} € al año, sin IVA`);
    fila("Si se quedan los que están en prueba", `+${fmt(prueba * minimo)} €/mes`, prueba ? `${fmt(prueba)} en prueba, contando el plan más barato (${minimo} €)` : "nadie en prueba ahora");
    if (c.sinNegocio) caja.append(el("p", { className: "sub", textContent: `${fmt(c.sinNegocio)} clientes no tienen su negocio vinculado: ábrelos y elige su negocio para que cuenten aquí.` }));
  }

  // Lista
  function pintarZonas() {
    const s = $("crmZona"), antes = crmZona;
    const zonas = [...new Set(contactos.map((c) => (c.localidad || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    s.textContent = ""; s.append(new Option("Todas las zonas", ""));
    for (const z of zonas) s.append(new Option(z, z));
    s.value = zonas.includes(antes) ? antes : "";
  }
  function filtrarCRM() {
    const q = $("crmBuscar").value.trim().toLowerCase();
    const lista = contactos.filter((c) => (crmFiltro === "todos" || c.estado === crmFiltro) && (!crmZona || (c.localidad || "").trim() === crmZona)
      && (!q || [c.nombre, c.persona, c.localidad, c.origen, c.instagram].some((x) => (x || "").toLowerCase().includes(q))));
    const o = $("crmOrden").value;
    const cmp = {
      nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
      fecha: (a, b) => (a.proxima_fecha || "9999").localeCompare(b.proxima_fecha || "9999"),
      zona: (a, b) => (a.localidad || "").localeCompare(b.localidad || "", "es") || a.nombre.localeCompare(b.nombre, "es"),
      reciente: (a, b) => String(b.ultima_actividad || b.actualizado_en).localeCompare(String(a.ultima_actividad || a.actualizado_en)),
    }[o];
    return lista.sort(cmp);
  }
  const inicial = (nombre) => nombre.replace(/^((c\.?\s?[dfep]\.?|u\.?\s?d\.?|e\.?\s?f\.?|a\.?\s?d\.?|s\.?\s?d\.?|club|real|atl[eé]tico)\s*)+/i, "").charAt(0).toUpperCase() || nombre.charAt(0).toUpperCase();
  function pintarListaCRM() {
    const lista = filtrarCRM(), hoy = hoyISO();
    $("crmCuenta").textContent = contactos.length ? `${fmt(lista.length)} de ${fmt(contactos.length)} contactos` : "";
    const cont = $("crmLista"); cont.textContent = "";
    if (!lista.length) { cont.append(el("p", { className: "vacio", textContent: contactos.length ? "Ningún contacto coincide con la búsqueda." : "Todavía no hay contactos. Añade el primero con «Nuevo contacto» o pega una lista con «Importar lista»." })); return; }
    for (const c of lista.slice(0, 300)) {
      const fila = el("div", { className: "negocio" + (crmActual && crmActual.id === c.id ? " activo" : "") });
      const m = el("div", { className: "muestra crm e-" + c.estado, textContent: inicial(c.nombre) }); m.setAttribute("aria-hidden", "true");
      const d = el("div", { className: "datos" }, el("span", { className: "pill e-" + c.estado, textContent: ESTADOS_CRM[c.estado] }));
      const accion = c.proxima_fecha ? `${c.proxima_accion || "Seguir"} · ${c.proxima_fecha < hoy ? "atrasado, " : ""}${fechaCorta(c.proxima_fecha)}` : "";
      d.append([c.localidad, c.persona, accion || c.instagram || c.origen].filter(Boolean).join(" · "));
      const b = el("button", { type: "button", className: "btn", textContent: "Abrir" }); b.setAttribute("aria-label", `Abrir ${c.nombre}`); b.onclick = () => abrirContacto(c.id);
      fila.append(m, el("div", { style: "min-width:0" }, el("div", { className: "nom", textContent: c.nombre }), d), b);
      cont.appendChild(fila);
    }
    if (lista.length > 300) cont.append(el("p", { className: "vacio", textContent: `Se ven 300 de ${fmt(lista.length)}: usa el buscador, la zona o los filtros.` }));
  }
  $("crmBuscar").addEventListener("input", pintarListaCRM);
  $("crmOrden").addEventListener("change", pintarListaCRM);
  $("crmZona").addEventListener("change", () => { crmZona = $("crmZona").value; pintarListaCRM(); });
  document.querySelectorAll("#crmFiltros button").forEach((b) => b.addEventListener("click", () => {
    crmFiltro = b.dataset.estado; document.querySelectorAll("#crmFiltros button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pintarListaCRM();
  }));

  // Tablero: una columna por estado; se arrastra una tarjeta para cambiarla de estado
  async function cambiarEstado(c, estado) {
    if (c.estado === estado) return;
    try {
      await rpc("admin_crm_guardar", {
        p_id: c.id, p_nombre: c.nombre, p_tipo: c.tipo, p_estado: estado, p_persona: c.persona, p_telefono: c.telefono, p_email: c.email,
        p_instagram: c.instagram, p_localidad: c.localidad, p_origen: c.origen, p_notas: c.notas, p_proxima_accion: c.proxima_accion,
        p_proxima_fecha: c.proxima_fecha, p_negocio: c.negocio_id,
      });
      aviso(`«${c.nombre}» pasa a ${ESTADOS_CRM[estado]}.`, "ok");
      await cargarCRM(); if (crmActual && crmActual.id === c.id) abrirContacto(c.id, true);
    } catch (e) { aviso(textoError(e), "error"); }
  }
  function pintarTablero() {
    const cont = $("crmColumnas"); cont.textContent = "";
    for (const e of Object.keys(ESTADOS_CRM)) {
      const de = contactos.filter((c) => c.estado === e).sort((a, b) => String(b.ultima_actividad || b.actualizado_en).localeCompare(String(a.ultima_actividad || a.actualizado_en)));
      const col = el("section", { className: "crm-columna e-" + e });
      col.setAttribute("aria-label", `${ESTADOS_CRM[e]}: ${de.length}`);
      col.append(el("h4", {}, el("span", { className: "pill e-" + e, textContent: ESTADOS_CRM[e] }), el("small", { textContent: fmt(de.length) })));
      const ul = el("ul");
      for (const c of de.slice(0, 40)) {
        const li = el("li", { draggable: true, tabIndex: 0 }, el("b", { textContent: c.nombre }), el("small", { textContent: [c.localidad, c.proxima_fecha && fechaCorta(c.proxima_fecha)].filter(Boolean).join(" · ") }));
        li.dataset.id = c.id; li.setAttribute("role", "button"); li.setAttribute("aria-label", `${c.nombre}, ${ESTADOS_CRM[e]}. Abrir`);
        li.addEventListener("dragstart", (ev) => { ev.dataTransfer.setData("text/plain", c.id); li.classList.add("arrastra"); });
        li.addEventListener("dragend", () => li.classList.remove("arrastra"));
        li.addEventListener("click", () => abrirContacto(c.id));
        li.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrirContacto(c.id); } });
        ul.appendChild(li);
      }
      if (de.length > 40) ul.append(el("li", { className: "mas", textContent: `Y ${fmt(de.length - 40)} más: búscalos en la lista.` }));
      col.append(ul);
      col.addEventListener("dragover", (ev) => { ev.preventDefault(); col.classList.add("encima"); });
      col.addEventListener("dragleave", () => col.classList.remove("encima"));
      col.addEventListener("drop", (ev) => {
        ev.preventDefault(); col.classList.remove("encima");
        const c = contactos.find((x) => x.id === ev.dataTransfer.getData("text/plain")); if (c) cambiarEstado(c, e);
      });
      cont.appendChild(col);
    }
  }

  // Ficha de un contacto (nuevo si id es nulo)
  const CAMPOS_CRM = { cNombre: "nombre", cTipo: "tipo", cEstado: "estado", cPersona: "persona", cTelefono: "telefono", cEmail: "email", cInstagram: "instagram", cLocalidad: "localidad", cOrigen: "origen", cAccion: "proxima_accion", cFecha: "proxima_fecha", cNotas: "notas" };
  function rellenarNegociosCRM(sel) {
    const s = $("cNegocio"); s.textContent = "";
    s.append(new Option("Todavía no tiene", ""));
    for (const n of [...negocios].sort((x, y) => x.nombre.localeCompare(y.nombre, "es"))) s.append(new Option(n.nombre, n.id));
    s.value = sel || ""; infoNegocioCRM();
  }
  function infoNegocioCRM() {
    const n = negocios.find((x) => x.id === $("cNegocio").value);
    $("cNegocioInfo").textContent = n ? `${nombreConLinea(n)} · ${fmt(n.tarjetas)} tarjetas${estadoPagoTexto(n).corto ? " · " + estadoPagoTexto(n).corto : ""}` : "";
  }
  $("cNegocio").addEventListener("change", infoNegocioCRM);
  function pintarAtajos(c) {
    const cont = $("crmAtajos"); cont.textContent = "";
    const enlace = (texto, href, nuevo) => { const a = document.createElement("a"); a.className = "btn"; a.href = href; a.textContent = texto; if (nuevo) { a.target = "_blank"; a.rel = "noopener"; } cont.appendChild(a); };
    if (!c) return;
    if (telLimpio(c.telefono)) enlace("Llamar", "tel:" + telLimpio(c.telefono));
    const wa = enlaceWhatsApp(c.telefono); if (wa) enlace("WhatsApp", wa, true);
    if (c.email) enlace("Correo", "mailto:" + c.email);
    const ig = enlaceInstagram(c.instagram); if (ig) enlace("Instagram", ig, true);
    const n = c.negocio_id && negocios.find((x) => x.id === c.negocio_id);
    if (n) { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = "Ver su negocio"; b.onclick = () => abrir(n.id); cont.appendChild(b); }
  }
  function pintarPasos(c) {
    const cont = $("crmPasos"); cont.textContent = ""; cont.hidden = !c;
    $("crmFichaEstado").textContent = c ? `${c.tipo === "negocio" ? "Negocio" : "Club"}${c.origen ? " · " + c.origen : ""}${c.ultima_actividad ? " · último movimiento el " + fechaCorta(c.ultima_actividad.slice(0, 10)) : ""}` : "";
    if (!c) return;
    for (const e of Object.keys(ESTADOS_CRM)) {
      const b = el("button", { type: "button", className: "e-" + e, textContent: ESTADOS_CRM[e] });
      b.setAttribute("aria-pressed", String(c.estado === e));
      b.onclick = () => cambiarEstado(c, e);
      cont.appendChild(b);
    }
  }
  function abrirContacto(id, sinMover) {
    crmActual = id ? contactos.find((c) => c.id === id) || null : null;
    pintarPasos(crmActual);
    $("crmImportar").hidden = true; $("crmFicha").hidden = false;
    $("crmFichaTitulo").textContent = crmActual ? crmActual.nombre : "Nuevo contacto";
    for (const [campo, k] of Object.entries(CAMPOS_CRM)) $(campo).value = crmActual ? (crmActual[k] || "") : "";
    if (!crmActual) { $("cTipo").value = "club"; $("cEstado").value = "pendiente"; }
    rellenarNegociosCRM(crmActual && crmActual.negocio_id);
    $("crmBorrar").hidden = !crmActual; $("crmHistorialCaja").hidden = !crmActual;
    pintarAtajos(crmActual);
    if (crmActual) cargarHistorial(); else $("crmHistorial").textContent = "";
    if (crmModo === "lista") pintarListaCRM();
    if (!sinMover) $("crmFicha").scrollIntoView({ behavior: "smooth", block: "start" });
    if (!crmActual) $("cNombre").focus({ preventScroll: true });
  }
  async function cargarHistorial() {
    const id = crmActual && crmActual.id; if (!id) return;
    const ul = $("crmHistorial");
    try {
      const filas = await rpc("admin_crm_actividad", { p_id: id });
      if (!crmActual || crmActual.id !== id) return;
      ul.textContent = "";
      for (const a of filas) {
        const li = document.createElement("li");
        const t = document.createElement("time"); t.dateTime = a.creado_en;
        t.textContent = new Date(a.creado_en).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
        li.append(t, Object.assign(document.createElement("span"), { textContent: a.texto })); ul.appendChild(li);
      }
    } catch (e) { aviso(textoError(e), "error"); }
  }
  $("crmNuevo").addEventListener("click", () => abrirContacto(null));
  $("crmCerrar").addEventListener("click", () => { $("crmFicha").hidden = true; crmActual = null; if (crmModo === "lista") pintarListaCRM(); });
  $("crmForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!$("cNombre").value.trim()) { aviso("Escribe el nombre del club o negocio.", "error"); $("cNombre").focus(); return; }
    const b = $("crmGuardar"); b.disabled = true;
    try {
      const v = (id) => $(id).value.trim() || null;
      const id = await rpc("admin_crm_guardar", {
        p_id: crmActual ? crmActual.id : null, p_nombre: $("cNombre").value, p_tipo: $("cTipo").value, p_estado: $("cEstado").value,
        p_persona: v("cPersona"), p_telefono: v("cTelefono"), p_email: v("cEmail"), p_instagram: v("cInstagram"), p_localidad: v("cLocalidad"),
        p_origen: v("cOrigen"), p_notas: v("cNotas"), p_proxima_accion: v("cAccion"), p_proxima_fecha: v("cFecha"), p_negocio: v("cNegocio"),
      });
      aviso(crmActual ? "Contacto guardado." : "Contacto añadido.", "ok");
      await cargarCRM(); abrirContacto(id, true);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { b.disabled = false; }
  });
  $("crmBorrar").addEventListener("click", async () => {
    if (!crmActual || !confirm(`¿Borrar «${crmActual.nombre}» y todo su historial de Ventas? Su negocio en OnceMore, si lo tiene, no se toca.`)) return;
    try { await rpc("admin_crm_borrar", { p_id: crmActual.id }); aviso("Contacto borrado.", "ok"); $("crmFicha").hidden = true; crmActual = null; await cargarCRM(); }
    catch (e) { aviso(textoError(e), "error"); }
  });
  $("crmAnotar").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = $("crmNota").value.trim(); if (!t || !crmActual) return;
    try { await rpc("admin_crm_anotar", { p_id: crmActual.id, p_texto: t }); $("crmNota").value = ""; cargarHistorial(); }
    catch (e) { aviso(textoError(e), "error"); }
  });

  // Importar una lista pegada o un CSV de Excel
  const COLUMNAS_CRM = { nombre: "nombre", club: "nombre", negocio: "nombre", equipo: "nombre", telefono: "telefono", "teléfono": "telefono", movil: "telefono", "móvil": "telefono",
    correo: "email", email: "email", "e-mail": "email", instagram: "instagram", localidad: "localidad", pueblo: "localidad", ciudad: "localidad", municipio: "localidad",
    persona: "persona", contacto: "persona", responsable: "persona", liga: "origen", liga_en_la_lista: "origen", origen: "origen", grupo: "grupo" };
  function partirLinea(l) {
    const sep = l.includes("\t") ? "\t" : l.includes(";") ? ";" : ",";
    const out = []; let cur = "", com = false;
    for (const ch of l) { if (ch === '"') com = !com; else if (ch === sep && !com) { out.push(cur.trim()); cur = ""; } else cur += ch; }
    out.push(cur.trim()); return out;
  }
  function leerListaCRM(texto, tipo, origen) {
    const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) return [];
    const cab = partirLinea(lineas[0]).map((x) => x.toLowerCase());
    const mapa = cab.map((h) => COLUMNAS_CRM[h] || null);
    const conCabecera = mapa.includes("nombre");
    const iFilial = cab.indexOf("filial");
    const filas = [];
    for (const l of conCabecera ? lineas.slice(1) : lineas) {
      const c = partirLinea(l), f = { tipo };
      if (conCabecera) {
        if (iFilial >= 0 && /^s[ií]$/i.test(c[iFilial] || "")) continue; // los filiales van con su club
        mapa.forEach((k, i) => { if (k && c[i]) f[k] = c[i]; });
        if (f.grupo) { f.origen = [f.origen, "grupo " + f.grupo].filter(Boolean).join(", "); delete f.grupo; }
      } else {
        // nombre; teléfono; correo; localidad (si el segundo dato es un correo, va al correo)
        const [nombre, ...resto] = c; f.nombre = nombre;
        for (const x of resto) {
          if (!x) continue;
          if (x.includes("@") && !f.email) f.email = x;
          else if (/^[+\d][\d\s.-]{6,}$/.test(x) && !f.telefono) f.telefono = x;
          else if (!f.localidad) f.localidad = x;
        }
      }
      if (!f.origen && origen) f.origen = origen;
      if (f.nombre) filas.push(f);
    }
    return filas;
  }
  $("crmImportarAbrir").addEventListener("click", () => { $("crmFicha").hidden = true; crmActual = null; $("crmImportar").hidden = false; $("crmImportar").scrollIntoView({ behavior: "smooth", block: "start" }); $("crmImportarTexto").focus({ preventScroll: true }); });
  $("crmImportarCerrar").addEventListener("click", () => { $("crmImportar").hidden = true; });
  $("crmImportarBoton").addEventListener("click", async () => {
    const filas = leerListaCRM($("crmImportarTexto").value, $("crmImportarTipo").value, $("crmImportarOrigen").value.trim());
    if (!filas.length) { aviso("Pega al menos una línea con el nombre.", "error"); return; }
    const b = $("crmImportarBoton"); b.disabled = true;
    try {
      const n = await rpc("admin_crm_importar", { p_filas: filas });
      const rep = filas.length - n;
      aviso(`Añadidos ${fmt(n)}${rep ? ` · ${fmt(rep)} ya estaban` : ""}.`, "ok");
      $("crmImportarTexto").value = ""; $("crmImportar").hidden = true; await cargarCRM();
    } catch (e) { aviso(textoError(e), "error"); }
    finally { b.disabled = false; }
  });

  // ── Cuentas: facturas, cobros de Stripe, gastos y borradores del 303 y el 130 ──
  const CATEGORIAS = { software: "Programas y servidores", comisiones: "Comisiones", publicidad: "Publicidad", telefono: "Teléfono e internet", material: "Material y equipos", gestoria: "Gestoría", cuota_autonomo: "Cuota de autónomo", viajes: "Viajes", formacion: "Formación", otros: "Otros" };
  const TIPOS_STRIPE = { cobro: "Cobro", devolucion: "Devolución", banco: "Al banco", comision: "Comisión", ajuste: "Ajuste" };
  const ESTADOS_FACTURA = { cobrada: "Cobrada", pendiente: "Pendiente", anulada: "Anulada" };
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  let ctaAnio, ctaTrim, ctaDatos = null, ctaTri = null, ctaTab = "trimestre", ctaFactura = null, ctaGasto = null, ctaSincronizando = false;
  const eur = (x) => Number(x || 0).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  const eurRedondo = (x) => Math.round(Number(x || 0)).toLocaleString("es-ES") + " €";
  const leerImporte = (t) => { const s = String(t || "").trim().replace(/\s|€/g, ""); const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s); return s && Number.isFinite(n) ? Math.round(n * 100) / 100 : null; };
  const enTrimestre = (fecha) => { const m = Number(fecha.slice(5, 7)); return Number(fecha.slice(0, 4)) === ctaAnio && Math.ceil(m / 3) === ctaTrim; };
  const fechaLarga = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

  (function prepararPeriodos() {
    const hoy = new Date(), anio = hoy.getFullYear(), trim = Math.ceil((hoy.getMonth() + 1) / 3);
    const s = $("ctaPeriodo");
    const anios = [anio + (hoy.getMonth() === 11 ? 1 : 0), anio, anio - 1];
    for (const a of [...new Set(anios)]) for (let t = 4; t >= 1; t--) {
      if (a > anio && t > 1) continue;
      s.append(new Option(`${t}.º trimestre de ${a}`, `${a}-${t}`));
    }
    s.value = `${anio}-${trim}`; ctaAnio = anio; ctaTrim = trim;
    s.addEventListener("change", () => { const [a, t] = s.value.split("-").map(Number); const cambiaAnio = a !== ctaAnio; ctaAnio = a; ctaTrim = t; cargarCuentas(!cambiaAnio); });
  })();

  document.querySelectorAll("[data-cta]").forEach((b, i, todos) => {
    const ver = () => {
      ctaTab = b.dataset.cta;
      todos.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; $(x.getAttribute("aria-controls")).hidden = !on; });
      pintarCuentas();
    };
    b.addEventListener("click", ver);
    b.addEventListener("keydown", (ev) => { const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0; if (!d) return; const s = todos[(i + d + todos.length) % todos.length]; s.focus(); s.click(); });
  });

  async function cargarCuentas(soloTrimestre) {
    try {
      const pide = [rpc("admin_contab_trimestre", { p_anio: ctaAnio, p_trim: ctaTrim })];
      if (!soloTrimestre || !ctaDatos) pide.push(rpc("admin_contab_datos", { p_desde: `${ctaAnio}-01-01`, p_hasta: `${ctaAnio}-12-31` }));
      const [tri, datos] = await Promise.all(pide);
      ctaTri = tri; if (datos) ctaDatos = datos;
    } catch (e) { aviso(textoError(e), "error"); return; }
    pintarCuentas();
    // La primera vez del día, trae lo nuevo de Stripe sin que haya que pulsar
    const ultima = ctaDatos.estado && ctaDatos.estado.stripe_sincronizado;
    if (!ctaSincronizando && (!ultima || Date.now() - new Date(ultima).getTime() > 6 * 3600e3)) traerStripe(true);
  }

  async function traerStripe(solo) {
    if (ctaSincronizando) return;
    ctaSincronizando = true; const b = $("ctaStripe"); b.disabled = true; b.textContent = "Trayendo de Stripe…";
    try {
      const nunca = !(ctaDatos && ctaDatos.estado && ctaDatos.estado.stripe_sincronizado);
      const desde = nunca ? `${new Date().getFullYear() - 1}-01-01` : new Date(Date.now() - 62 * 864e5).toISOString().slice(0, 10);
      const r = await fetch(`${SUPABASE_URL}/functions/v1/contabilidad-stripe`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ desde }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error({ stripe_sin_configurar: "Stripe todavía no está conectado.", stripe_no_responde: "Stripe no ha respondido. Prueba otra vez en un rato.", no_autorizado: "Solo los administradores pueden traer los datos." }[d.error] || `No se pudo traer de Stripe (${r.status}).`);
      if (!solo) aviso(d.facturas || d.movimientos ? `Traído de Stripe: ${fmt(d.facturas || 0)} facturas y ${fmt(d.movimientos || 0)} movimientos.` : "Stripe no tiene nada nuevo.", "ok");
      ctaDatos = null; ctaSincronizando = false; await cargarCuentas();
    } catch (e) { if (!solo) aviso(e.message, "error"); else $("ctaEstado").textContent = e.message; }
    finally { ctaSincronizando = false; b.disabled = false; b.textContent = "Traer de Stripe"; }
  }
  $("ctaStripe").addEventListener("click", () => traerStripe(false));

  function pintarCuentas() {
    if (!ctaDatos || !ctaTri) return;
    const e = ctaDatos.estado || {};
    $("ctaEstado").textContent = e.stripe_sincronizado
      ? `Stripe${e.stripe_modo === "pruebas" ? " (en modo de pruebas)" : ""}: datos traídos el ${new Date(e.stripe_sincronizado).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`
      : "Todavía no se han traído datos de Stripe.";
    if (ctaTab === "trimestre") pintarTrimestre();
    else if (ctaTab === "facturas") pintarFacturas();
    else if (ctaTab === "gastos") pintarGastos();
    else pintarMovimientos();
  }

  // Cálculos del borrador a partir de lo que devuelve la base de datos
  function cuentasTrimestre() {
    const iva = ctaTri.iva, irpf = ctaTri.irpf;
    const dev = (iva.devengado || []).filter((x) => Number(x.tipo) > 0);
    const devCuota = dev.reduce((t, x) => t + Number(x.cuota), 0) + Number(iva.intra_cuota);
    const dedCuota = Number(iva.deducible_cuota) + Number(iva.intra_cuota);
    const rend = Number(irpf.ingresos) - Number(irpf.gastos);
    const pago130 = Math.max(0, Math.round((Math.max(0, rend) * 0.2 - Number(irpf.retenciones || 0) - Number(irpf.pagos_anteriores)) * 100) / 100);
    return { dev, devCuota, dedCuota, resultado303: Math.round((devCuota - dedCuota) * 100) / 100, rend, pago130 };
  }

  function pintarTrimestre() {
    const fac = ctaDatos.facturas.filter((f) => enTrimestre(f.fecha) && f.estado !== "anulada");
    const gas = ctaDatos.gastos.filter((g) => enTrimestre(g.fecha));
    const ingresos = fac.reduce((t, f) => t + Number(f.base), 0);
    const gastos = gas.reduce((t, g) => t + Number(g.base) * g.deducible / 100, 0);
    const c = cuentasTrimestre();
    const dias = Math.ceil((new Date(ctaTri.plazo + "T23:59:59") - new Date()) / 864e5);
    const k = $("ctaKpis"); k.textContent = "";
    const kpi = (t, v, n, cls) => k.append(el("div", { className: "crm-kpi" + (cls ? " " + cls : "") }, el("span", { textContent: t }), el("b", { textContent: v }), n ? el("small", { textContent: n }) : null));
    kpi("Ingresos", eurRedondo(ingresos), `${fmt(fac.length)} facturas, sin IVA`);
    kpi("Gastos", eurRedondo(gastos), `${fmt(gas.length)} apuntados, parte del negocio`);
    kpi("Beneficio", eurRedondo(ingresos - gastos), "del trimestre", ingresos - gastos >= 0 ? "verde" : "alerta");
    kpi("IVA", c.resultado303 >= 0 ? eurRedondo(c.resultado303) : "−" + eurRedondo(-c.resultado303), c.resultado303 >= 0 ? "a pagar (303)" : "a compensar (303)");
    kpi("IRPF", eurRedondo(c.pago130), "a pagar (130)");
    kpi("Plazo", fechaCorta(ctaTri.plazo), dias < 0 ? "ya ha pasado" : dias === 0 ? "es hoy" : `quedan ${fmt(dias)} días`, dias >= 0 && dias <= 15 ? "alerta" : "");
    $("cta303Plazo").textContent = `Del ${fechaCorta(ctaTri.desde)} al ${fechaCorta(ctaTri.hasta)} · se presenta hasta el ${fechaLarga(ctaTri.plazo)}`;
    pintarMeses(); pintar303(c); pintar130(c);
  }

  function filaModelo(tabla, casilla, texto, valor, cls) {
    const tr = el("tr", { className: cls || "" }, el("td", { className: "cas", textContent: casilla || "" }), el("td", { textContent: texto }), el("td", { className: "num", textContent: valor }));
    tabla.appendChild(tr);
  }
  function pintar303(c) {
    const t = $("cta303"), iva = ctaTri.iva; t.textContent = "";
    const CAS = { 4: ["01", "03"], 10: ["04", "06"], 21: ["07", "09"] };
    const cab = el("tr", {}, el("th", { textContent: "Casilla", scope: "col" }), el("th", { textContent: "Concepto", scope: "col" }), el("th", { textContent: "Importe", scope: "col", className: "num" }));
    t.append(el("thead", {}, cab)); const tb = el("tbody"); t.append(tb);
    filaModelo(tb, "", "IVA de tus facturas", "", "titulo");
    if (!c.dev.length) filaModelo(tb, "", "Sin facturas con IVA este trimestre", "—");
    for (const x of c.dev) { const cs = CAS[Number(x.tipo)] || ["", ""]; filaModelo(tb, cs[0], `Base al ${fmt(x.tipo)} %`, eur(x.base)); filaModelo(tb, cs[1], `Cuota al ${fmt(x.tipo)} %`, eur(x.cuota)); }
    if (Number(iva.intra_base)) { filaModelo(tb, "10", "Servicios de proveedores de la UE: base", eur(iva.intra_base)); filaModelo(tb, "11", "Servicios de proveedores de la UE: cuota", eur(iva.intra_cuota)); }
    filaModelo(tb, "27", "Total IVA devengado", eur(c.devCuota), "suma");
    filaModelo(tb, "", "IVA de tus gastos", "", "titulo");
    filaModelo(tb, "28", "Gastos en España: base", eur(iva.deducible_base));
    filaModelo(tb, "29", "Gastos en España: cuota", eur(iva.deducible_cuota));
    if (Number(iva.intra_base)) { filaModelo(tb, "36", "Proveedores de la UE: base", eur(iva.intra_base)); filaModelo(tb, "37", "Proveedores de la UE: cuota", eur(iva.intra_cuota)); }
    filaModelo(tb, "45", "Total a deducir", eur(c.dedCuota), "suma");
    filaModelo(tb, "46", c.resultado303 >= 0 ? "Resultado: a pagar" : "Resultado: a compensar", eur(c.resultado303), "resultado");
  }
  function pintar130(c) {
    const t = $("cta130"), irpf = ctaTri.irpf; t.textContent = "";
    t.append(el("thead", {}, el("tr", {}, el("th", { textContent: "Casilla", scope: "col" }), el("th", { textContent: "Concepto (desde el 1 de enero)", scope: "col" }), el("th", { textContent: "Importe", scope: "col", className: "num" }))));
    const tb = el("tbody"); t.append(tb);
    filaModelo(tb, "01", "Ingresos", eur(irpf.ingresos));
    filaModelo(tb, "02", "Gastos", eur(irpf.gastos));
    filaModelo(tb, "03", "Rendimiento neto", eur(c.rend), "suma");
    filaModelo(tb, "04", "20 % del rendimiento", eur(Math.max(0, c.rend) * 0.2));
    filaModelo(tb, "05", "Pagado en trimestres anteriores", eur(irpf.pagos_anteriores));
    if (Number(irpf.retenciones)) filaModelo(tb, "06", "Retenciones que te han hecho los clientes", eur(irpf.retenciones));
    filaModelo(tb, "07", "Resultado: a pagar", eur(c.pago130), "resultado");
  }

  // Ingresos y gastos de cada mes del año: barras agrupadas
  function pintarMeses() {
    const caja = $("ctaMeses"); caja.textContent = "";
    const ing = Array(12).fill(0), gas = Array(12).fill(0);
    for (const f of ctaDatos.facturas) if (f.estado !== "anulada") ing[Number(f.fecha.slice(5, 7)) - 1] += Number(f.base);
    for (const g of ctaDatos.gastos) gas[Number(g.fecha.slice(5, 7)) - 1] += Number(g.base) * g.deducible / 100;
    const tIng = ing.reduce((a, b) => a + b, 0), tGas = gas.reduce((a, b) => a + b, 0);
    $("ctaMesesNota").textContent = `${ctaAnio}: ${eurRedondo(tIng)} de ingresos · ${eurRedondo(tGas)} de gastos`;
    const W = Math.max(320, Math.round(caja.clientWidth || 640)), H = W < 500 ? 190 : 220, iz = 44, ab = 26, ar = 10, de = 6;
    const max = Math.max(...ing, ...gas, 1);
    const mag = 10 ** Math.floor(Math.log10(max)), paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p * 4 >= max), tope = paso * 4;
    const y = (v) => H - ab - (v / tope) * (H - ab - ar);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "crm-svg", role: "img", "aria-label": `Ingresos y gastos por mes de ${ctaAnio}: ${MESES.map((m, i) => `${m}, ${eurRedondo(ing[i])} de ingresos y ${eurRedondo(gas[i])} de gastos`).join("; ")}` });
    for (let v = 0; v <= tope + 1e-9; v += paso) {
      svg.append(sv("line", { x1: iz, x2: W - de, y1: y(v), y2: y(v), class: v ? "crm-reja" : "crm-base" }));
      const t = sv("text", { x: iz - 6, y: y(v) + 4, class: "crm-eje", "text-anchor": "end" }); t.textContent = v >= 1000 ? `${fmt(v / 1000)} mil` : fmt(v); svg.append(t);
    }
    const ancho = (W - iz - de) / 12, barra = Math.min(16, ancho * 0.3);
    MESES.forEach((m, i) => {
      const x0 = iz + i * ancho + ancho / 2 - barra - 1;
      const dentro = Math.ceil((i + 1) / 3) === ctaTrim;
      const g = sv("g", { tabindex: "0", class: "crm-col", role: "img", "aria-label": `${m}: ${eurRedondo(ing[i])} de ingresos y ${eurRedondo(gas[i])} de gastos` });
      g.append(sv("rect", { x: iz + i * ancho, y: ar, width: ancho, height: H - ab - ar, class: "crm-golpe" + (dentro ? " cta-dentro" : "") }));
      [[ing[i], AZUL, 0], [gas[i], OCRE, barra + 2]].forEach(([v, color, dx]) => { if (v > 0) g.append(sv("rect", { x: x0 + dx, y: y(v), width: barra, height: Math.max(1, y(0) - y(v)), rx: 3, fill: color })); });
      const t = sv("text", { x: iz + i * ancho + ancho / 2, y: H - 8, class: "crm-eje" + (dentro ? " cta-mes-on" : ""), "text-anchor": "middle" }); t.textContent = m; svg.append(t);
      svg.append(g);
      conTip(g, () => `${m.charAt(0).toUpperCase() + m.slice(1)} de ${ctaAnio}\nIngresos: ${eur(ing[i])}\nGastos: ${eur(gas[i])}\nDiferencia: ${eur(ing[i] - gas[i])}`);
    });
    caja.appendChild(svg);
  }

  // Tablas
  function tabla(t, columnas, filas, vacio) {
    t.textContent = "";
    t.append(el("thead", {}, el("tr", {}, ...columnas.map(([txt, num]) => el("th", { textContent: txt, scope: "col", className: num ? "num" : "" })))));
    const tb = el("tbody"); t.append(tb);
    if (!filas.length) { tb.append(el("tr", {}, Object.assign(el("td", { className: "vacio", textContent: vacio }), { colSpan: columnas.length }))); return tb; }
    for (const f of filas) tb.append(f);
    return tb;
  }
  const celda = (txt, cls, etiqueta) => { const td = el("td", { className: cls || "" }); if (txt instanceof Node) td.append(txt); else td.textContent = txt; if (etiqueta) td.dataset.etq = etiqueta; return td; };

  function pintarFacturas() {
    const lista = ctaDatos.facturas.filter((f) => enTrimestre(f.fecha));
    const filas = lista.map((f) => {
      const tr = el("tr", { className: f.estado === "anulada" ? "tachada" : "" });
      const rectificada = ctaDatos.facturas.some((o) => o.rectifica_id === f.id);
      const num = f.pdf_url ? el("a", { href: f.pdf_url, target: "_blank", rel: "noopener", textContent: f.numero }) : el("span", { textContent: f.numero });
      tr.append(celda(fechaCorta(f.fecha), "", "Fecha"), celda(num, "", "Número"), celda(f.negocio || f.cliente, "", "Cliente"), celda(eur(f.base), "num", "Base"), celda(eur(f.cuota_iva), "num", "IVA"), celda(eur(f.total), "num", "Total"),
        celda(el("span", { className: "pill f-" + (rectificada ? "rectificada" : f.rectifica_id ? "cobrada" : f.estado), textContent: rectificada ? "Rectificada" : f.rectifica_id ? "Rectificativa" : ESTADOS_FACTURA[f.estado] }), "", "Estado"), celda({ stripe: "Stripe", gestor: "Gestor", panel: "Panel" }[f.origen], "suave", "Origen"));
      if (f.origen === "panel") { tr.classList.add("editable"); tr.tabIndex = 0; tr.setAttribute("aria-label", `Ver la factura ${f.numero}`); tr.onclick = () => abrirDetalle(f); tr.onkeydown = (ev) => { if (ev.key === "Enter") abrirDetalle(f); }; }
      if (f.origen === "gestor") { tr.classList.add("editable"); tr.tabIndex = 0; tr.setAttribute("aria-label", `Cambiar la factura ${f.numero}`); tr.onclick = () => abrirFactura(f); tr.onkeydown = (ev) => { if (ev.key === "Enter") abrirFactura(f); }; }
      return tr;
    });
    const tb = tabla($("ctaTablaFacturas"), [["Fecha"], ["Número"], ["Cliente"], ["Base", 1], ["IVA", 1], ["Total", 1], ["Estado"], ["Origen"]], filas, "No hay facturas en este trimestre.");
    if (lista.length) {
      const v = lista.filter((f) => f.estado !== "anulada"), s = (k) => v.reduce((t, f) => t + Number(f[k]), 0);
      tb.append(el("tr", { className: "total" }, celda("Total", "", ""), celda(""), celda(`${fmt(v.length)} facturas`), celda(eur(s("base")), "num", "Base"), celda(eur(s("cuota_iva")), "num", "IVA"), celda(eur(s("total")), "num", "Total"), celda(""), celda("")));
    }
  }
  function rellenarNegociosFactura(sel) {
    const s = $("fNegocio"); s.textContent = ""; s.append(new Option("Ninguno", ""));
    for (const n of [...negocios].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) s.append(new Option(n.nombre, n.id));
    s.value = sel || "";
  }
  function totalFactura() { const b = leerImporte($("fBase").value), t = Number($("fIva").value); $("fTotal").textContent = b != null ? `Total: ${eur(b + Math.round(b * t) / 100)}` : ""; }
  ["fBase", "fIva"].forEach((id) => $(id).addEventListener("input", totalFactura));
  $("fNegocio").addEventListener("change", () => { const n = negocios.find((x) => x.id === $("fNegocio").value); if (n && !$("fCliente").value.trim()) $("fCliente").value = n.nombre; });
  function abrirFactura(f) {
    ctaFactura = f || null; const form = $("ctaFormFactura"); form.hidden = false;
    $("fNumero").value = f ? f.numero : ""; $("fFecha").value = f ? f.fecha : hoyISO(); $("fCliente").value = f ? f.cliente : ""; $("fNif").value = f ? f.cliente_nif || "" : "";
    $("fConcepto").value = f ? f.concepto || "" : ""; $("fBase").value = f ? String(f.base).replace(".", ",") : ""; $("fIva").value = f ? String(Number(f.tipo_iva)) : "21"; $("fEstado").value = f ? f.estado : "cobrada";
    rellenarNegociosFactura(f && f.negocio_id); $("fBorrar").hidden = !f; totalFactura();
    form.scrollIntoView({ behavior: "smooth", block: "nearest" }); $("fNumero").focus({ preventScroll: true });
  }
  $("ctaNuevaFactura").addEventListener("click", () => { cerrarFormsFactura(); abrirFactura(null); });
  $("fCancelar").addEventListener("click", () => { $("ctaFormFactura").hidden = true; ctaFactura = null; });
  $("ctaFormFactura").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const base = leerImporte($("fBase").value);
    if (!$("fNumero").value.trim() || !$("fCliente").value.trim() || !$("fFecha").value) { aviso("Escribe el número, la fecha y el cliente.", "error"); return; }
    if (base == null) { aviso("Escribe la base, sin IVA (por ejemplo 55,00).", "error"); $("fBase").focus(); return; }
    try {
      await rpc("admin_contab_factura_guardar", { p_id: ctaFactura ? ctaFactura.id : null, p_numero: $("fNumero").value, p_fecha: $("fFecha").value, p_cliente: $("fCliente").value, p_cliente_nif: $("fNif").value, p_concepto: $("fConcepto").value, p_base: base, p_tipo_iva: Number($("fIva").value), p_estado: $("fEstado").value, p_negocio: $("fNegocio").value || null });
      aviso(ctaFactura ? "Factura guardada." : "Factura apuntada.", "ok"); $("ctaFormFactura").hidden = true; ctaFactura = null; ctaDatos = null; await cargarCuentas();
    } catch (e) { aviso(textoError(e), "error"); }
  });
  $("fBorrar").addEventListener("click", async () => {
    if (!ctaFactura || !confirm(`¿Borrar la factura ${ctaFactura.numero}? Si solo se ha anulado, mejor cambia su estado a «Anulada».`)) return;
    try { await rpc("admin_contab_factura_borrar", { p_id: ctaFactura.id }); aviso("Factura borrada.", "ok"); $("ctaFormFactura").hidden = true; ctaFactura = null; ctaDatos = null; await cargarCuentas(); }
    catch (e) { aviso(textoError(e), "error"); }
  });


  // Facturas hechas en el panel: mis datos, nueva factura, PDF, correo y rectificativa
  let ctaEmisor = null, ctaDetalleF = null;
  const cerrarFormsFactura = () => { ["ctaFormEmisor", "ctaFormEmitir", "ctaFormFactura", "ctaDetalle"].forEach((id) => { $(id).hidden = true; }); ctaFactura = null; ctaDetalleF = null; };
  const CAMPOS_EMISOR = { eNombre: "nombre", eNif: "nif", eDireccion: "direccion", eCp: "cp", eLocalidad: "localidad", eProvincia: "provincia", eEmail: "email", eTelefono: "telefono", eIban: "iban", ePie: "pie" };
  const emisorCompleto = () => !!(ctaEmisor && ctaEmisor.nombre && ctaEmisor.nif && ctaEmisor.direccion);
  async function cargarEmisor() { if (!ctaEmisor) ctaEmisor = (await rpc("admin_contab_emisor")) || {}; return ctaEmisor; }
  async function abrirEmisor() {
    cerrarFormsFactura();
    try { await cargarEmisor(); } catch (e) { aviso(textoError(e), "error"); return; }
    for (const [id, k] of Object.entries(CAMPOS_EMISOR)) $(id).value = ctaEmisor[k] || "";
    $("ctaFormEmisor").hidden = false; $("eNombre").focus();
  }
  $("ctaMisDatos").addEventListener("click", abrirEmisor);
  $("eCancelar").addEventListener("click", () => { $("ctaFormEmisor").hidden = true; });
  $("ctaFormEmisor").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!$("eNombre").value.trim() || !$("eNif").value.trim() || !$("eDireccion").value.trim()) { aviso("Escribe al menos el nombre, el NIF y el domicilio fiscal.", "error"); return; }
    const args = {}; for (const [id, k] of Object.entries(CAMPOS_EMISOR)) args["p_" + k] = $(id).value;
    try { await rpc("admin_contab_emisor_guardar", args); ctaEmisor = null; await cargarEmisor(); aviso("Datos de factura guardados.", "ok"); $("ctaFormEmisor").hidden = true; }
    catch (e) { aviso(textoError(e), "error"); }
  });

  function siguienteNumero(fecha) {
    const serie = (fecha || hoyISO()).slice(0, 4);
    const usados = ctaDatos ? ctaDatos.facturas.filter((f) => f.origen === "panel" && f.serie === serie).map((f) => Number(f.numero.split("/")[1]) || 0) : [];
    return `${serie}/${String((usados.length ? Math.max(...usados) : 0) + 1).padStart(3, "0")}`;
  }
  function filaLinea(l = {}) {
    const tr = el("tr");
    const concepto = el("input", { maxLength: 300, value: l.concepto || "", placeholder: "Plan Socios, enero", autocomplete: "off" });
    const cantidad = el("input", { inputMode: "decimal", value: l.cantidad != null ? String(l.cantidad).replace(".", ",") : "1", autocomplete: "off" });
    const precio = el("input", { inputMode: "decimal", value: l.precio != null ? String(l.precio).replace(".", ",") : "", placeholder: "0,00", autocomplete: "off" });
    concepto.setAttribute("aria-label", "Concepto"); cantidad.setAttribute("aria-label", "Cantidad"); precio.setAttribute("aria-label", "Precio sin IVA");
    const importe = el("td", { className: "num" });
    const quitar = el("button", { type: "button", className: "cta-quitar", textContent: "×" }); quitar.setAttribute("aria-label", "Quitar esta línea");
    quitar.onclick = () => { if ($("xLineas").children.length > 1) { tr.remove(); resumenEmitir(); } else { concepto.value = ""; precio.value = ""; resumenEmitir(); } };
    [concepto, cantidad, precio].forEach((i) => i.addEventListener("input", resumenEmitir));
    tr.append(el("td", {}, concepto), el("td", { className: "num" }, cantidad), el("td", { className: "num" }, precio), importe, el("td", {}, quitar));
    tr._leer = () => ({ concepto: concepto.value.trim(), cantidad: leerImporte(cantidad.value), precio: leerImporte(precio.value) });
    tr._importe = importe;
    $("xLineas").append(tr); return concepto;
  }
  function leerEmitir() {
    const lineas = [...$("xLineas").children].map((tr) => tr._leer()).filter((l) => l.concepto || l.precio != null);
    const base = Math.round(lineas.reduce((t, l) => t + (l.cantidad > 0 && l.precio >= 0 ? Math.round(l.cantidad * l.precio * 100) / 100 : 0), 0) * 100) / 100;
    const iva = Number($("xIva").value), ret = Number($("xRetencion").value);
    const cuota = Math.round(base * iva) / 100, cRet = Math.round(base * ret) / 100;
    return { lineas, base, iva, ret, cuota, cRet, total: Math.round((base + cuota - cRet) * 100) / 100 };
  }
  function resumenEmitir() {
    for (const tr of $("xLineas").children) { const l = tr._leer(); tr._importe.textContent = l.cantidad > 0 && l.precio >= 0 ? eur(Math.round(l.cantidad * l.precio * 100) / 100) : ""; }
    const r = leerEmitir(), caja = $("xResumen"); caja.textContent = "";
    const par = (k, v, fin) => caja.append(el("span", { textContent: k, className: fin ? "fin" : "" }), el("span", { textContent: v, className: fin ? "fin" : "" }));
    par("Base imponible", eur(r.base)); par(r.iva ? `IVA ${r.iva} %` : "IVA", eur(r.cuota));
    if (r.ret) par(`Retención IRPF ${r.ret} %`, eur(-r.cRet));
    par("Total", eur(r.total), true);
    $("xSiguiente").textContent = siguienteNumero($("xFecha").value);
  }
  ["xIva", "xRetencion", "xFecha"].forEach((id) => $(id).addEventListener("input", resumenEmitir));
  $("xMasLinea").addEventListener("click", () => { filaLinea().focus(); resumenEmitir(); });
  $("xNegocio").addEventListener("change", () => { const n = negocios.find((x) => x.id === $("xNegocio").value); if (n && !$("xCliente").value.trim()) $("xCliente").value = n.nombre; if (n && n.email && !$("xEmail").value.trim()) $("xEmail").value = n.email; });
  async function abrirEmitir() {
    cerrarFormsFactura();
    try { await cargarEmisor(); } catch (e) { aviso(textoError(e), "error"); return; }
    if (!emisorCompleto()) { aviso("Antes de la primera factura, rellena tus datos de factura.", "error"); abrirEmisor(); return; }
    const s = $("xNegocio"); s.textContent = ""; s.append(new Option("Ninguno", ""));
    for (const n of [...negocios].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) s.append(new Option(n.nombre, n.id));
    ["xCliente", "xNif", "xDireccion", "xEmail", "xNotas", "xVence"].forEach((id) => { $(id).value = ""; });
    $("xFecha").value = hoyISO(); $("xIva").value = "21"; $("xRetencion").value = "0"; $("xPago").value = "Transferencia bancaria";
    $("xLineas").textContent = ""; filaLinea();
    resumenEmitir(); $("ctaFormEmitir").hidden = false; $("ctaFormEmitir").scrollIntoView({ behavior: "smooth", block: "nearest" }); $("xNegocio").focus({ preventScroll: true });
  }
  $("ctaEmitirFactura").addEventListener("click", abrirEmitir);
  $("xCancelar").addEventListener("click", () => { $("ctaFormEmitir").hidden = true; });
  $("ctaFormEmitir").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const r = leerEmitir();
    if (!$("xCliente").value.trim() || !$("xNif").value.trim() || !$("xDireccion").value.trim()) { aviso("Escribe el nombre, el NIF y la dirección del cliente.", "error"); return; }
    if (!r.lineas.length || r.lineas.some((l) => !l.concepto || !(l.cantidad > 0) || l.precio == null || l.precio < 0)) { aviso("Revisa las líneas: cada una necesita concepto, cantidad y precio.", "error"); return; }
    if (!(r.base > 0)) { aviso("La factura tiene que tener algún importe.", "error"); return; }
    const correo = $("xEmail").value.trim();
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) { aviso("El correo del cliente no es válido.", "error"); $("xEmail").focus(); return; }
    if (!confirm(`¿Emitir la factura ${siguienteNumero($("xFecha").value)} a ${$("xCliente").value.trim()} por ${eur(r.total)}?\n\nUna vez emitida no se puede cambiar ni borrar.`)) return;
    $("xEmitir").disabled = true;
    try {
      const d = await rpc("admin_contab_factura_emitir", {
        p_fecha: $("xFecha").value, p_cliente: $("xCliente").value, p_cliente_nif: $("xNif").value, p_cliente_direccion: $("xDireccion").value, p_cliente_email: correo || null,
        p_negocio: $("xNegocio").value || null, p_lineas: r.lineas, p_tipo_iva: r.iva, p_retencion: r.ret, p_forma_pago: $("xPago").value, p_vencimiento: $("xVence").value || null, p_notas: $("xNotas").value,
      });
      aviso(`Factura ${d.numero} emitida.`, "ok"); $("ctaFormEmitir").hidden = true;
      await recargarYVer(d.id);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { $("xEmitir").disabled = false; }
  });

  async function recargarYVer(id) {
    const [a, t] = [ctaAnio, ctaTrim]; ctaDatos = null; await cargarCuentas();
    let f = ctaDatos && ctaDatos.facturas.find((x) => x.id === id);
    if (f && !enTrimestre(f.fecha)) { const m = Number(f.fecha.slice(5, 7)); ctaAnio = Number(f.fecha.slice(0, 4)); ctaTrim = Math.ceil(m / 3); }
    if (f && (a !== ctaAnio || t !== ctaTrim)) { $("ctaPeriodo").value = `${ctaAnio}-${ctaTrim}`; ctaDatos = null; await cargarCuentas(); f = ctaDatos.facturas.find((x) => x.id === id); }
    if (f) abrirDetalle(f);
  }
  function abrirDetalle(f) {
    cerrarFormsFactura(); ctaDetalleF = f;
    const rect = ctaDatos.facturas.find((o) => o.rectifica_id === f.id), original = f.rectifica_id && ctaDatos.facturas.find((o) => o.id === f.rectifica_id);
    $("dTitulo").textContent = `${f.rectifica_id ? "Factura rectificativa" : "Factura"} ${f.numero} · ${eur(f.total)}`;
    $("dSub").textContent = `${f.cliente}${f.cliente_nif ? " (" + f.cliente_nif + ")" : ""} · ${fechaLarga(f.fecha)}${f.vencimiento && !f.rectifica_id ? " · vence el " + fechaLarga(f.vencimiento) : ""}${original ? " · rectifica la " + original.numero : ""}${f.motivo ? ". Motivo: " + f.motivo : ""}`;
    const est = rect ? ["rectificada", `Rectificada con la ${rect.numero}`] : f.rectifica_id ? ["cobrada", "Rectificativa"] : [f.estado, ESTADOS_FACTURA[f.estado]];
    $("dEstado").className = "pill f-" + est[0]; $("dEstado").textContent = est[1];
    $("dEnvio").textContent = f.enviada_en ? `Enviada a ${f.enviada_a} el ${new Date(f.enviada_en).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" })}.` : "Aún no se ha enviado por correo.";
    $("dEmail").value = f.enviada_a || f.cliente_email || "";
    $("dCobro").hidden = !!(rect || f.rectifica_id); $("dCobro").textContent = f.estado === "cobrada" ? "Marcar pendiente" : "Marcar cobrada";
    $("dRectificar").hidden = !!(rect || f.rectifica_id);
    $("ctaDetalle").hidden = false; $("ctaDetalle").scrollIntoView({ behavior: "smooth", block: "nearest" }); $("ctaDetalle").focus({ preventScroll: true });
  }
  $("dCerrar").addEventListener("click", () => { $("ctaDetalle").hidden = true; ctaDetalleF = null; });
  async function llamarFactura(cuerpo) {
    if (!(await asegurarSesion())) throw new Error("sin_sesion");
    return fetch(`${SUPABASE_URL}/functions/v1/factura`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
  }
  $("dPdf").addEventListener("click", async () => {
    const f = ctaDetalleF; if (!f) return; const b = $("dPdf"); b.disabled = true;
    try {
      const r = await llamarFactura({ id: f.id, accion: "pdf" });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `HTTP ${r.status}`); }
      const url = URL.createObjectURL(await r.blob());
      const a = el("a", { href: url, download: `factura-${f.numero.replace(/[^A-Za-z0-9]+/g, "-")}.pdf` }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { b.disabled = false; }
  });
  $("dEnviar").addEventListener("click", async () => {
    const f = ctaDetalleF; if (!f) return; const correo = $("dEmail").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) { aviso("Escribe el correo al que mandar la factura.", "error"); $("dEmail").focus(); return; }
    if (f.enviada_en && !confirm(`Esta factura ya se envió a ${f.enviada_a}. ¿Mandarla otra vez a ${correo}?`)) return;
    const b = $("dEnviar"); b.disabled = true; b.textContent = "Enviando…";
    try {
      const r = await llamarFactura({ id: f.id, accion: "enviar", email: correo }); const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      aviso(`Factura enviada a ${d.enviada_a}.`, "ok"); await recargarYVer(f.id);
    } catch (e) { aviso(textoError(e), "error"); }
    finally { b.disabled = false; b.textContent = "Enviar por correo"; }
  });
  $("dCobro").addEventListener("click", async () => {
    const f = ctaDetalleF; if (!f) return;
    try { await rpc("admin_contab_factura_cobro", { p_id: f.id, p_cobrada: f.estado !== "cobrada" }); aviso(f.estado !== "cobrada" ? "Marcada como cobrada." : "Marcada como pendiente.", "ok"); await recargarYVer(f.id); }
    catch (e) { aviso(textoError(e), "error"); }
  });
  $("dRectificar").addEventListener("click", async () => {
    const f = ctaDetalleF; if (!f) return;
    const motivo = prompt(`Se hará una factura rectificativa que anula la ${f.numero} entera (${eur(-f.total)}). Después, si hace falta, haz una nueva con los datos buenos.\n\n¿Cuál es el motivo?`, "Error en los datos de la factura");
    if (motivo == null) return;
    if (!motivo.trim()) { aviso("Escribe el motivo de la rectificación.", "error"); return; }
    try { const d = await rpc("admin_contab_factura_rectificar", { p_id: f.id, p_motivo: motivo }); aviso(`Rectificativa ${d.numero} emitida.`, "ok"); await recargarYVer(d.id); }
    catch (e) { aviso(textoError(e), "error"); }
  });

  async function verJustificante(ruta) {
    try {
      const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/justificantes/${ruta}`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 300 }) });
      const d = await r.json(); if (!r.ok || !d.signedURL) throw new Error();
      window.open(`${SUPABASE_URL}/storage/v1${d.signedURL}`, "_blank", "noopener");
    } catch { aviso("No se pudo abrir el justificante.", "error"); }
  }
  function pintarGastos() {
    const lista = ctaDatos.gastos.filter((g) => enTrimestre(g.fecha));
    const filas = lista.map((g) => {
      const tr = el("tr");
      const prov = el("span", {}, el("b", { textContent: g.proveedor }), g.concepto ? el("small", { textContent: g.concepto }) : null);
      const just = g.justificante ? el("button", { type: "button", className: "enlace-texto", textContent: "Ver" }) : el("span", { className: "suave", textContent: g.origen === "stripe" ? "Stripe" : "—" });
      if (g.justificante) just.onclick = (ev) => { ev.stopPropagation(); verJustificante(g.justificante); };
      tr.append(celda(fechaCorta(g.fecha), "", "Fecha"), celda(prov, "prov", "Proveedor"), celda(CATEGORIAS[g.categoria] || g.categoria, "suave", "Tipo"), celda(eur(g.base), "num", "Base"),
        celda(g.intracomunitario ? "UE" : eur(g.cuota_iva), "num", "IVA"), celda(eur(g.total), "num", "Total"), celda(g.deducible === 100 ? "Todo" : `${g.deducible} %`, "num", "Del negocio"), celda(just, "", "Factura"));
      if (g.origen === "manual") { tr.classList.add("editable"); tr.tabIndex = 0; tr.setAttribute("aria-label", `Cambiar el gasto de ${g.proveedor}`); tr.onclick = () => abrirGasto(g); tr.onkeydown = (ev) => { if (ev.key === "Enter") abrirGasto(g); }; }
      return tr;
    });
    const tb = tabla($("ctaTablaGastos"), [["Fecha"], ["Proveedor"], ["Tipo"], ["Base", 1], ["IVA", 1], ["Total", 1], ["Del negocio", 1], ["Factura"]], filas, "No hay gastos apuntados en este trimestre.");
    if (lista.length) { const s = (k) => lista.reduce((t, g) => t + Number(g[k]), 0); tb.append(el("tr", { className: "total" }, celda("Total"), celda(`${fmt(lista.length)} gastos`), celda(""), celda(eur(s("base")), "num", "Base"), celda(eur(s("cuota_iva")), "num", "IVA"), celda(eur(s("total")), "num", "Total"), celda(""), celda(""))); }
  }
  function totalGasto() {
    const b = leerImporte($("gBase").value), intra = $("gIntra").checked;
    $("gCuota").disabled = intra; $("gIva").disabled = intra;
    const c = intra ? 0 : (leerImporte($("gCuota").value) ?? (b != null ? Math.round(b * Number($("gIva").value)) / 100 : null));
    $("gCuota").placeholder = intra ? "Sin IVA en la factura" : b != null ? String(Math.round(b * Number($("gIva").value)) / 100).replace(".", ",") : "Se calcula sola";
    $("gTotal").textContent = b != null ? `Total: ${eur(b + (c || 0))}${intra ? " · el IVA se apunta solo en el 303 (sale a cero)" : ""}` : "";
  }
  ["gBase", "gIva", "gCuota", "gIntra"].forEach((id) => $(id).addEventListener("input", totalGasto));
  $("gArchivo").addEventListener("change", () => { const f = $("gArchivo").files[0]; $("gArchivoInfo").textContent = f ? `${f.name} · ${Math.ceil(f.size / 1024)} KB` : (ctaGasto && ctaGasto.justificante ? "Ya tiene un justificante guardado." : ""); });
  function abrirGasto(g) {
    ctaGasto = g || null; const form = $("ctaFormGasto"); form.hidden = false;
    $("gFecha").value = g ? g.fecha : hoyISO(); $("gCategoria").value = g ? g.categoria : "software"; $("gProveedor").value = g ? g.proveedor : ""; $("gNif").value = g ? g.proveedor_nif || "" : "";
    $("gNumero").value = g ? g.numero || "" : ""; $("gConcepto").value = g ? g.concepto || "" : ""; $("gBase").value = g ? String(g.base).replace(".", ",") : "";
    $("gIva").value = g ? String(Number(g.tipo_iva)) : "21"; $("gCuota").value = g && !g.intracomunitario ? String(g.cuota_iva).replace(".", ",") : ""; $("gDeducible").value = g ? String(g.deducible) : "100";
    if (g && ![0, 30, 50, 100].includes(g.deducible)) $("gDeducible").append(new Option(`${g.deducible} %`, String(g.deducible), true, true));
    $("gIntra").checked = !!(g && g.intracomunitario); $("gArchivo").value = ""; $("gArchivoInfo").textContent = g && g.justificante ? "Ya tiene un justificante guardado." : "";
    $("gBorrar").hidden = !g; totalGasto();
    form.scrollIntoView({ behavior: "smooth", block: "nearest" }); $("gProveedor").focus({ preventScroll: true });
  }
  $("ctaNuevoGasto").addEventListener("click", () => abrirGasto(null));
  $("gCancelar").addEventListener("click", () => { $("ctaFormGasto").hidden = true; ctaGasto = null; });
  async function subirJustificante(archivo) {
    if (archivo.size > 10 * 1024 * 1024) throw new Error("La foto o el PDF pasa de 10 MB.");
    const limpio = archivo.name.normalize("NFD").replace(/[^\w.-]+/g, "-").slice(-60);
    const ruta = `${$("gFecha").value.slice(0, 4)}/${Date.now()}-${limpio}`;
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/justificantes/${ruta}`, { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}`, "content-type": archivo.type || "application/octet-stream" }, body: archivo });
    if (!r.ok) throw new Error("No se pudo guardar la foto de la factura. Usa una foto (JPG, PNG) o un PDF.");
    return ruta;
  }
  $("ctaFormGasto").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const base = leerImporte($("gBase").value), cuota = leerImporte($("gCuota").value);
    if (!$("gProveedor").value.trim() || !$("gFecha").value) { aviso("Escribe la fecha y el proveedor.", "error"); return; }
    if (base == null) { aviso("Escribe la base, sin IVA (por ejemplo 12,40).", "error"); $("gBase").focus(); return; }
    const b = $("gGuardar"); b.disabled = true;
    try {
      let just = ctaGasto ? ctaGasto.justificante : null;
      const archivo = $("gArchivo").files[0]; if (archivo) just = await subirJustificante(archivo);
      await rpc("admin_contab_gasto_guardar", { p_id: ctaGasto ? ctaGasto.id : null, p_fecha: $("gFecha").value, p_proveedor: $("gProveedor").value, p_proveedor_nif: $("gNif").value, p_numero: $("gNumero").value, p_concepto: $("gConcepto").value, p_categoria: $("gCategoria").value, p_base: base, p_tipo_iva: Number($("gIva").value), p_cuota_iva: cuota, p_deducible: Number($("gDeducible").value), p_intracomunitario: $("gIntra").checked, p_justificante: just });
      aviso(ctaGasto ? "Gasto guardado." : "Gasto apuntado.", "ok"); $("ctaFormGasto").hidden = true; ctaGasto = null; ctaDatos = null; await cargarCuentas();
    } catch (e) { aviso(e.message && !e.message.startsWith("HTTP") ? textoError(e) : "No se pudo guardar el gasto.", "error"); }
    finally { b.disabled = false; }
  });
  $("gBorrar").addEventListener("click", async () => {
    if (!ctaGasto || !confirm(`¿Borrar el gasto de ${ctaGasto.proveedor} (${eur(ctaGasto.total)})?`)) return;
    try {
      const just = await rpc("admin_contab_gasto_borrar", { p_id: ctaGasto.id });
      if (just) fetch(`${SUPABASE_URL}/storage/v1/object/justificantes/${just}`, { method: "DELETE", headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${sesion.access_token}` } }).catch(() => {});
      aviso("Gasto borrado.", "ok"); $("ctaFormGasto").hidden = true; ctaGasto = null; ctaDatos = null; await cargarCuentas();
    } catch (e) { aviso(textoError(e), "error"); }
  });

  function pintarMovimientos() {
    const lista = ctaDatos.stripe.filter((m) => enTrimestre(m.fecha));
    const suma = (f, k) => lista.filter(f).reduce((t, m) => t + Number(m[k]), 0);
    const cobrado = suma((m) => m.tipo === "cobro", "importe"), comis = suma((m) => m.tipo === "cobro", "comision") - suma((m) => m.tipo === "comision", "importe");
    const devuelto = -suma((m) => m.tipo === "devolucion", "importe"), banco = -suma((m) => m.tipo === "banco", "importe");
    const hoy = hoyISO(), pendiente = ctaDatos.stripe.filter((m) => m.tipo !== "banco" && m.disponible && m.disponible > hoy).reduce((t, m) => t + Number(m.neto), 0);
    const k = $("ctaStripeKpis"); k.textContent = "";
    for (const [t, v, n] of [["Cobrado", eur(cobrado), "con IVA"], ["Comisiones", eur(comis), cobrado ? `${(comis / cobrado * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })} % de lo cobrado` : ""], ["Devoluciones", eur(devuelto), ""], ["Al banco", eur(banco), "transferido a tu cuenta"], ["Por llegar", eur(pendiente), "Stripe lo transfiere en unos días"]])
      k.append(el("div", { className: "crm-kpi" }, el("span", { textContent: t }), el("b", { className: "pequeno", textContent: v }), n ? el("small", { textContent: n }) : null));
    const filas = lista.map((m) => el("tr", {}, celda(fechaCorta(m.fecha), "", "Fecha"), celda(el("span", { className: "pill s-" + m.tipo, textContent: TIPOS_STRIPE[m.tipo] }), "", "Tipo"), celda(m.descripcion || "", "suave", "Detalle"),
      celda(eur(m.importe), "num", "Importe"), celda(m.comision ? "−" + eur(m.comision) : "—", "num", "Comisión"), celda(eur(m.neto), "num", "Neto")));
    tabla($("ctaTablaStripe"), [["Fecha"], ["Tipo"], ["Detalle"], ["Importe", 1], ["Comisión", 1], ["Neto", 1]], filas, ctaDatos.estado && ctaDatos.estado.stripe_sincronizado ? "No hay movimientos de Stripe en este trimestre." : "Pulsa «Traer de Stripe» para ver los cobros.");
  }

  // CSV para el gestor (punto y coma y coma decimal, como lo abre Excel en español)
  function descargarCSV(nombre, filas) {
    const txt = (v) => { const s = v == null ? "" : typeof v === "number" ? v.toFixed(2).replace(".", ",") : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const blob = new Blob(["\ufeff" + filas.map((f) => f.map(txt).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = el("a", { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const sufijo = () => `${ctaAnio}-${ctaTrim}T`;
  $("ctaCsvFacturas").addEventListener("click", () => descargarCSV(`facturas-${sufijo()}.csv`, [["Fecha", "Número", "Cliente", "NIF", "Concepto", "Base", "Tipo IVA", "Cuota IVA", "Total", "Estado", "Origen"],
    ...ctaDatos.facturas.filter((f) => enTrimestre(f.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((f) => [f.fecha, f.numero, f.cliente, f.cliente_nif, f.concepto, Number(f.base), `${Number(f.tipo_iva)} %`, Number(f.cuota_iva), Number(f.total), ESTADOS_FACTURA[f.estado], f.origen === "stripe" ? "Stripe" : "Gestor"])]));
  $("ctaCsvGastos").addEventListener("click", () => descargarCSV(`gastos-${sufijo()}.csv`, [["Fecha", "Proveedor", "NIF", "Número", "Concepto", "Tipo", "Base", "Tipo IVA", "Cuota IVA", "Total", "% del negocio", "Proveedor de la UE"],
    ...ctaDatos.gastos.filter((g) => enTrimestre(g.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((g) => [g.fecha, g.proveedor, g.proveedor_nif, g.numero, g.concepto, CATEGORIAS[g.categoria], Number(g.base), `${Number(g.tipo_iva)} %`, Number(g.cuota_iva), Number(g.total), `${g.deducible} %`, g.intracomunitario ? "Sí" : "No"])]));
  $("ctaCsvResumen").addEventListener("click", () => {
    const c = cuentasTrimestre(), iva = ctaTri.iva, irpf = ctaTri.irpf;
    descargarCSV(`resumen-${sufijo()}.csv`, [["Modelo", "Casilla", "Concepto", "Importe"],
      ...c.dev.flatMap((x) => [["303", "", `Base al ${x.tipo} %`, Number(x.base)], ["303", "", `Cuota al ${x.tipo} %`, Number(x.cuota)]]),
      ["303", "10", "Servicios de proveedores de la UE: base", Number(iva.intra_base)], ["303", "11", "Servicios de proveedores de la UE: cuota", Number(iva.intra_cuota)],
      ["303", "27", "Total IVA devengado", c.devCuota], ["303", "28", "Gastos en España: base", Number(iva.deducible_base)], ["303", "29", "Gastos en España: cuota", Number(iva.deducible_cuota)],
      ["303", "36", "Proveedores de la UE: base", Number(iva.intra_base)], ["303", "37", "Proveedores de la UE: cuota", Number(iva.intra_cuota)], ["303", "45", "Total a deducir", c.dedCuota], ["303", "46", "Resultado", c.resultado303],
      ["130", "01", "Ingresos desde el 1 de enero", Number(irpf.ingresos)], ["130", "02", "Gastos desde el 1 de enero", Number(irpf.gastos)], ["130", "03", "Rendimiento neto", c.rend],
      ["130", "04", "20 % del rendimiento", Math.max(0, c.rend) * 0.2], ["130", "05", "Pagado en trimestres anteriores", Number(irpf.pagos_anteriores)], ["130", "06", "Retenciones", Number(irpf.retenciones || 0)], ["130", "07", "Resultado", c.pago130]]);
  });

  $("salir").onclick = () => { guardar(null); actual = null; verVista("resumen"); pintar(); };
  pintar();
