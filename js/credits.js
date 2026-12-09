/* Crédits affichés au bas de chaque écran et dans le pied de page des documents Word.
   Pour les modifier, changez seulement les valeurs entre guillemets. */
window.ATELIER_CREDIT = {
  creation: "Apprivoiser les iA",
  autrice: "Alexandra Lez",
  version: "Version 2.0 (décembre 2026)",
  courriel: "alexandra.lez@usherbrooke.ca"
};
window.ATELIER_CREDIT_TEXTE = (() => { const c = window.ATELIER_CREDIT; return c.creation + " | Conception : " + c.autrice + " | " + c.version + " | " + c.courriel; })();
document.addEventListener("DOMContentLoaded", () => {
  const c = window.ATELIER_CREDIT, f = document.getElementById("credit"); if (!f) return;
  const e = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  f.innerHTML = `<span><b>${e(c.creation)}</b></span><span>Conception : ${e(c.autrice)}</span><span>${e(c.version)}</span><a href="mailto:${e(c.courriel)}">${e(c.courriel)}</a>`;
});
