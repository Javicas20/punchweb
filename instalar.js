// Aviso para instalar el panel en la pantalla de inicio del móvil.
// Solo aparece en móviles, con la sesión iniciada, si el panel no está ya instalado
// y la persona no lo ha cerrado antes.
(() => {
  "use strict";
  const CLAVE = "oncemore-instalar-oculto";
  const caja = document.getElementById("instalarApp");
  if (!caja) return;
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const movil = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
  let oculto = false;
  try { oculto = localStorage.getItem(CLAVE) === "1"; } catch { /* sin almacenamiento */ }
  if (instalado || !movil || oculto) return;

  const texto = document.getElementById("instalarTexto");
  const boton = document.getElementById("instalarBoton");
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let peticion = null;

  const mostrar = () => { caja.hidden = false; };
  const cerrar = () => { caja.hidden = true; try { localStorage.setItem(CLAVE, "1"); } catch { /* sin almacenamiento */ } };

  document.getElementById("instalarCerrar").addEventListener("click", cerrar);
  window.addEventListener("appinstalled", () => { caja.hidden = true; try { localStorage.setItem(CLAVE, "1"); } catch { /* sin almacenamiento */ } });

  if (ios) {
    texto.textContent = "Toca el botón Compartir del navegador y después «Añadir a pantalla de inicio». Tendrás OnceMore como una app más.";
    mostrar();
    return;
  }
  // Chrome, Edge y Samsung Internet en Android ofrecen instalar con un botón.
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); peticion = e;
    texto.textContent = "Ponlo en la pantalla de inicio y ábrelo de un toque, a pantalla completa, como una app más.";
    boton.hidden = false; mostrar();
  });
  boton.addEventListener("click", async () => {
    if (!peticion) return;
    peticion.prompt();
    const { outcome } = await peticion.userChoice.catch(() => ({ outcome: "" }));
    peticion = null; boton.hidden = true;
    if (outcome === "accepted") cerrar(); else caja.hidden = true;
  });
  // Otros navegadores: explicar dónde está la opción.
  setTimeout(() => {
    if (peticion || !caja.hidden) return;
    texto.textContent = "Abre el menú del navegador (⋮) y toca «Instalar aplicación» o «Añadir a pantalla de inicio». Tendrás OnceMore como una app más.";
    mostrar();
  }, 4000);
})();
