// Utilidades comunes de la portada y las páginas legales
const $id = (id) => document.getElementById(id);
try { if (localStorage.getItem("oncemore-reducir-animaciones") === "1") document.documentElement.classList.add("reducir"); } catch {}
(() => {
  const anio = $id("anio");
  if (anio) anio.textContent = new Date().getFullYear();
  // Aviso informativo: solo se usa almacenamiento técnico, no hace falta consentimiento
  const aviso = $id("avisoCookies");
  if (!aviso) return;
  let visto = false;
  try { visto = localStorage.getItem("punch-aviso-cookies") === "1"; } catch {}
  if (!visto) aviso.hidden = false;
  const cerrarCookies = $id("cerrarCookies");
  if (cerrarCookies) cerrarCookies.addEventListener("click", () => {
    aviso.hidden = true;
    try { localStorage.setItem("punch-aviso-cookies", "1"); } catch {}
  });
})();
