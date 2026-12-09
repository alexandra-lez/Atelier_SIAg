/* Crédits affichés au bas de chaque écran et dans le pied de page des documents Word.
   Pour les modifier, changez seulement les valeurs entre guillemets. */
window.ATELIER_CREDIT = {
  creation: "Apprivoiser les SIA",
  version: "Version 2.0 (décembre 2026)",
  courriel: "alexandra.lez@usherbrooke.ca"
};
window.ATELIER_CREDIT_TEXTE = (() => { const c = window.ATELIER_CREDIT; return [c.creation, c.version, c.courriel].filter(Boolean).join(" | "); })();
document.addEventListener("DOMContentLoaded", () => {
  const c = window.ATELIER_CREDIT, f = document.getElementById("credit"); if (!f) return;
  const e = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  f.innerHTML = [c.creation && `<span><b>${e(c.creation)}</b></span>`, c.version && `<span>${e(c.version)}</span>`, c.courriel && `<a href="mailto:${e(c.courriel)}">${e(c.courriel)}</a>`].filter(Boolean).join("");
});
