/* Exercice de posture : portrait individuel, portrait général du groupe et formation des équipes.
   Deux vues : la personne participante (adresse #CODE) et l'animation (adresse #animer, non affichée aux participants). */
(() => {
const C = window.CONTENT, DOCS = window.DOCS, IC = window.ICONS || {};
/* Contexte de l'établissement, choisi par l'animation pour sa séance. Il remplace les mots entre accolades
   ({outil}, {plateforme}, {cadre}) dans tous les contenus; une majuscule ({Outil}) met la première lettre en majuscule. */
const CTX_DEF = { outil: "l'outil d'IAg de votre établissement", plateforme: "la plateforme d'apprentissage", cadre: "le cadre de votre établissement sur l'IAg", cadreUrl: "", animation: "" };
let CTX = { ...CTX_DEF };
const capFirst = v => v ? v.charAt(0).toUpperCase() + v.slice(1) : v;
const X = s => typeof s !== "string" ? s : s.replace(/\{(Outil|outil|Plateforme|plateforme|Cadre|cadre)\}/g, (m, k) => { const v = CTX[k.toLowerCase()] || ""; return k[0] === k[0].toUpperCase() ? capFirst(v) : v; });
window.ATELIER_X = X;
const tplOf = o => Array.isArray(o) ? o.map(tplOf) : (o && typeof o === "object" && !(o instanceof RegExp)) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tplOf(v)])) : o;
const TPL = { C: tplOf(window.CONTENT), J: tplOf(window.JEU) };
/* Les cartes, variantes et défis viennent du paquet de la séance (voir applyDeck) */
TPL.P = TPL.J.PAQUETS; ["CARTES", "VARIANTES", "DEFIS", "PAQUETS"].forEach(k => delete TPL.J[k]);
function fillInto(target, tpl) { for (const k of Object.keys(tpl)) { const v = tpl[k]; if (typeof v === "string") target[k] = X(v); else if (v && typeof v === "object" && !(v instanceof RegExp) && target[k] && typeof target[k] === "object") fillInto(target[k], v); } }
let ctxSig = "";
function applyCtx(session) {
  const c = (session && session.ctx) || {}, next = { ...CTX_DEF };
  Object.entries(c).forEach(([k, v]) => { if (k in CTX_DEF && v && String(v).trim()) next[k] = String(v).trim(); });
  const sig = JSON.stringify(next); if (sig === ctxSig) return false;
  CTX = next; ctxSig = sig; fillInto(window.CONTENT, TPL.C); fillInto(window.JEU, TPL.J); return true;
}
applyCtx(null);
/* Les parties de l'atelier que l'animation choisit d'offrir (les trois par défaut) */
const PARTIES = [["p1", "Partie 1 | Mon portrait", "Chaque personne dresse son portrait de personne utilisatrice de l'IAg, puis le groupe se voit en miroir."], ["p2", "Partie 2 | Le jeu des cartes d’usage", "En équipe, on classe des usages selon leur valeur ajoutée et la vigilance qu'ils demandent."], ["p3", "Partie 3 | Notre compétence d’agent IA", "En équipe, on transforme un usage prometteur en procédure réutilisable (CAIA)."]];
const partOn = n => !(ST.session && ST.session.parts && ST.session.parts["p" + n] === false);
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (k, cls = "") => `<span class="ico ${cls}" aria-hidden="true">${IC[k] || ""}</span>`;
const rid = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
const pick = a => a[Math.floor(Math.random() * a.length)];
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const filled = v => !!(v && String(v).trim());
const nOn = o => Object.values(o || {}).filter(Boolean).length;
const pct = (a, n) => n ? Math.round(a / n * 100) : 0;
const MIN_GROUP = 5; // le portrait du groupe n'apparaît qu'à partir de 5 portraits terminés
const IN_PREVIEW = !!(window.claude && typeof window.claude.use === "function") || /claudeusercontent|claude\.ai/.test(location.hostname);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

window.toast = (msg, ms = 3200) => { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(window.toast.h); window.toast.h = setTimeout(() => { t.hidden = true; }, ms); };
async function busy(btn, label, fn, done) {
  const old = btn.innerHTML; btn.disabled = true; btn.textContent = label;
  try { await fn(); toast("Document prêt. Vérifiez vos téléchargements."); if (done) done(); }
  catch (e) { if (e && e.quiet) toast("Téléchargement annulé."); else { console.warn(e); toast(e && e.why ? e.why : "Le document n'a pas pu être créé (" + ((e && (e.message || e.code)) || "erreur inconnue") + "). Réessayez."); } }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
function copyText(txt) {
  try { navigator.clipboard.writeText(txt).then(() => toast("Lien copié."), () => prompt("Copiez ce lien :", txt)); } catch (e) { prompt("Copiez ce lien :", txt); }
}

/* ======================= État et synchronisation ======================= */
const ST = { store: null, me: null, code: null, admin: false, session: null, people: {}, pst: null, sitIdx: null, flagged: false, built: null, tab: "portrait" };
const P = path => `sessions/${ST.code}${path ? "/" + path : ""}`;
const isOwner = () => !!(ST.admin && ST.session && ST.session.owner === ST.me);
const me = () => ST.people[ST.me] || {};
const people = () => Object.entries(ST.people).filter(([id]) => ST.session && id !== ST.session.owner);
const TEAM = Object.fromEntries(C.TEAMS.map(t => [t.id, t]));
const tName = t => TEAM[t] ? TEAM[t].nm : t;
const teamOf = uid => (ST.session && ST.session.assign && ST.session.assign[uid]) || null;
const allTeams = () => ((ST.session && ST.session.teams) || []).filter(t => TEAM[t]);
const members = t => people().filter(([id]) => teamOf(id) === t);
const queues = {};
function write(path, data) {
  const q = queues[path] || Promise.resolve();
  queues[path] = q.then(() => ST.store.merge(path, data)).catch(e => {
    console.warn(e, path, data);
    const c = (e && e.code) || "";
    toast(/permission-denied/.test(c) ? "Firebase a refusé l’enregistrement (permission-denied). Republiez les règles du fichier firestore.rules dans Firebase et animez depuis le navigateur qui a créé la séance."
      : /invalid-argument/.test(c) || /Unsupported|invalid data|refusée/i.test(String(e && e.message)) ? "L’enregistrement a été refusé (donnée invalide : " + String(e.message || c).slice(0, 120) + ")."
      : "L’enregistrement n’a pas fonctionné (" + (c || "réseau") + "). Vérifiez la connexion.", 9000);
  });
  return queues[path];
}
const savePerson = patch => { ST.saving = (ST.saving || 0) + 1; paintSave(); ST.people[ST.me] = deep(me(), patch); return write(P("people/" + ST.me), { ...patch, seen: Date.now() }).finally(() => { ST.saving = Math.max(0, ST.saving - 1); ST.savedAt = Date.now(); paintSave(); }); };
function deep(base, patch) { const o = { ...(base || {}) }; for (const k of Object.keys(patch)) { const v = patch[k]; if (v === ST.store.DEL) delete o[k]; else if (v && typeof v === "object" && !Array.isArray(v)) o[k] = deep(o[k], v); else o[k] = v; } return o; }

(async function boot() {
  const cfg = window.ATELIER_CONFIG && window.ATELIER_CONFIG.firebase;
  ST.store = await window.makeStore(cfg);
  ST.me = await ST.store.me();
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => { if (ST.built && ST.built.startsWith("p:")) paintHelp(); });
  bindJeuOnce(); bindCaiaOnce(); bindGlobalOnce(); bindProjOnce(); bindChoixOnce();
  route();
  setInterval(simTick, 1300);
})();

let subscribed = null, unsub = [];
function parseHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (/^animer\b/i.test(h)) { const c = h.split("/")[1]; return { admin: true, code: c && /^[A-Z0-9]{4,6}$/i.test(c) ? c.toUpperCase() : null }; }
  return { admin: false, code: /^[A-Z0-9]{4,6}$/i.test(h) ? h.toUpperCase() : null };
}
function route() {
  const r = parseHash();
  ST.admin = r.admin;
  document.body.classList.toggle("is-admin", r.admin);
  if (!r.code) { subscribed = null; ST.code = null; ST.session = null; ST.built = null; r.admin ? renderAdminHome() : renderLanding(); return; }
  if (subscribed === r.code + r.admin) return;
  subscribed = r.code + r.admin; ST.code = r.code; ST.session = null; ST.people = {}; ST.built = null; ST.peopleSub = false;
  ST.tsub = null; ST.tdoc = null; ST.tdocs = {}; ST.jsel = null; ST.cstep = null;
  $("main").innerHTML = `<div class="loading">Connexion à la séance…</div>`;
  ST.store.onDoc(P(""), d => {
    if (subscribed !== r.code + r.admin) return;
    ST.session = d;
    // Termes de l'établissement ou parties modifiés : on redessine la vue participante (l'animation se met à jour sur place).
    if (d) { const a = applyCtx(d), b = applyDeck(d); if ((a || b) && !r.admin) ST.built = null; if (b && r.admin && $("mec")) $("mec").dataset.h = ""; }
    const psig = JSON.stringify((d && d.parts) || {}); if (psig !== ST.psig) { ST.psig = psig; if (!r.admin) ST.built = null; }
    if (!d) { $("main").innerHTML = `<section class="card narrow center-card"><h1>Séance introuvable</h1><p>Aucune séance ne porte le code <b>${esc(r.code)}</b>. Vérifiez-le auprès de la personne qui anime.</p><a class="btn ghost" href="#">Entrer un autre code</a></section>`; return; }
    if (!ST.peopleSub) {
      ST.peopleSub = true;
      // L'animation lit toutes les fiches; une personne participante ne lit que la sienne.
      if (r.admin && d.owner === ST.me) { ST.store.onCol(P("people"), l => { ST.people = Object.fromEntries(l.map(x => [x.id, x])); render(); });
        ST.store.onCol(P("equipes"), l => { ST.tdocs = Object.fromEntries(l.map(x => [x.id, x])); render(); }); }
      else ST.store.onDoc(P("people/" + ST.me), doc => { ST.people = doc ? { [ST.me]: doc } : {}; render(); });
    }
    render();
  });
}
let raf = null;
function render() { if (raf) return; raf = setTimeout(() => { raf = null; if (!ST.session) return; if (ST.admin) renderAdmin(); else renderPart(); }, 0); }
function topbar(right, sub) {
  $("topr").innerHTML = right || "";
  $("topsub").textContent = sub || "Apprivoiser les iA";
}

/* ======================= Bandeau d'ouverture et silhouette ======================= */
const hero = (inner, cls = "") => `<section class="hero ${cls}"><div class="hero-in">${inner}</div></section>`;
/* La silhouette du portrait : une forme lissée qui passe par les six réponses.
   ex = true : version pour le Word (couleurs et polices écrites en dur, fond blanc). */
/* Un nom long passe sur deux lignes, avant « et », sinon après 18 caractères au plus */
const splitName = nm => {
  if (nm.length <= 18) return [nm];
  if (nm.includes(" et ")) { const i = nm.indexOf(" et "); return [nm.slice(0, i), nm.slice(i + 1)]; }
  const w = nm.split(" "); let i = 1;
  while (i < w.length - 1 && w.slice(0, i + 1).join(" ").length <= 18) i++;
  return [w.slice(0, i).join(" "), w.slice(i).join(" ")];
};
function silhouetteSVG(F, hot = [], opt = {}) {
  const N = C.FACETS.length, R = 135, rad = d => d * Math.PI / 180, ang = i => rad(i * 360 / N - 90), ex = !!opt.ex;
  const e = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const val = f => F[f.k] == null ? 0 : F[f.k];
  const pts = C.FACETS.map((f, i) => { const k = Math.max(0.08, val(f) / 100); return [Math.cos(ang(i)) * R * k, Math.sin(ang(i)) * R * k]; });
  let d = "";
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N], t = 0.19;
    if (!i) d += `M${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * t).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) * t).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) * t).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const ink = ex ? "#1A221D" : "var(--fg)", gold = ex ? "#9A6C12" : "var(--gold-ink)", line = ex ? "#E3E8E0" : "var(--line)", bg = ex ? "#FFFFFF" : "var(--surface)";
  const font = ex ? 'font-family="Arial, Helvetica, sans-serif"' : 'class="lab"';
  let s = `<svg ${ex ? 'xmlns="http://www.w3.org/2000/svg" width="1920" height="1230"' : `class="silhouette${opt.still ? " still" : ""}"`} viewBox="${ex ? "-320 -205 640 410" : "-280 -200 560 400"}" role="img" aria-label="Ma silhouette. ${e(C.FACETS.map(f => `${f.nm} : ${F[f.k] == null ? "sans réponse" : F[f.k] + " sur 100"}`).join(", "))}">`;
  if (ex) s += `<rect x="-320" y="-205" width="640" height="410" fill="#FFFFFF"/>`;
  s += `<defs><radialGradient id="sg" cx="0" cy="0" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00A759" stop-opacity=".95"/><stop offset="1" stop-color="#805186" stop-opacity=".92"/></radialGradient>
    <filter id="ssh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#805186" flood-opacity=".32"/></filter></defs>`;
  [0.25, 0.5, 0.75, 1].forEach(k => { s += `<circle r="${R * k}" fill="none" stroke="${line}" stroke-width="1" ${k < 1 ? 'stroke-dasharray="1 5"' : ""}/>`; });
  C.FACETS.forEach((f, i) => { s += `<line x2="${(Math.cos(ang(i)) * R).toFixed(1)}" y2="${(Math.sin(ang(i)) * R).toFixed(1)}" stroke="${line}" stroke-opacity=".6"/>`; });
  s += `<g class="shape"><path d="${d} Z" fill="url(#sg)" filter="url(#ssh)"/></g>`;
  pts.forEach((p, i) => { const h = hot.includes(C.FACETS[i].k); s += `<circle class="pt" style="--i:${i}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${h ? 7 : 5}" fill="${h ? "#E5A938" : bg}" stroke="${h ? bg : "#805186"}" stroke-width="2.5"/>`; });
  C.FACETS.forEach((f, i) => {
    const lines = splitName(f.nm), x = Math.cos(ang(i)) * (R + 26), y0 = Math.sin(ang(i)) * (R + 26);
    const y = y0 + (y0 < -10 ? -2 - (lines.length - 1) * 19 : y0 > 10 ? 14 : 6 - (lines.length - 1) * 9.5);
    const anchor = Math.abs(x) < 10 ? "middle" : x > 0 ? "start" : "end", h = hot.includes(f.k);
    s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" ${font} font-weight="700" font-size="17" fill="${h ? gold : ink}">${lines.map((l, j) => `<tspan x="${x.toFixed(1)}" dy="${j ? 19 : 0}">${e(l)}</tspan>`).join("")}</text>`;
  });
  return s + "</svg>";
}
const ringsSVG = () => `<svg class="rings" viewBox="0 0 200 200" aria-hidden="true">${[30, 52, 74, 96].map((r, i) => `<circle cx="160" cy="40" r="${r}" style="--i:${i}"/>`).join("")}</svg>`;

/* ======================= Accueil (sans code) ======================= */
function renderLanding() {
  topbar("");
  $("main").innerHTML = hero(`<div class="land-l"><h1 class="display"><span class="part">ATELIER |</span> Apprivoiser l’IA générative</h1>
      <p class="lead">Situer sa posture, juger la valeur ajoutée des usages en équipe, puis en faire une pratique partagée. Entrez le code que vous donne la personne qui anime.</p></div>
    <form class="card join" id="joinForm"><label class="f"><span>Code de la séance</span><small>La personne qui anime vous le donne.</small>
      <input type="text" id="joinCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ex. : K7QM" aria-describedby="joinErr"></label>
      <p class="err" id="joinErr" role="alert"></p><button class="btn big block" type="submit">Entrer ${ico("arrowR")}</button>
      ${ST.store.kind === "demo" ? `<p class="note">${IN_PREVIEW ? "Aperçu : seules les séances créées dans ce navigateur sont accessibles." : (window.FIREBASE_ERROR ? "Connexion à Firebase impossible. " + window.FIREBASE_ERROR + " " : "") + "Mode démonstration : seules les séances créées dans ce navigateur sont accessibles."}</p>` : ""}</form>
      ${IN_PREVIEW ? `<p class="note preview-link">Aperçu seulement : <a href="#animer">ouvrir la vue d'animation</a>. Ce lien n'existe pas dans la version déployée.</p>` : ""}`, "hero-land");
  $("joinForm").onsubmit = e => { e.preventDefault(); const c = $("joinCode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4,6}$/.test(c)) { $("joinErr").textContent = "Le code compte 4 caractères, lettres et chiffres."; $("joinCode").focus(); return; } location.hash = c; };
  $("joinCode").focus();
}

/* ======================= Portrait : calculs ======================= */
const L5 = x => x == null ? null : (x - 1) * 25;
const avg = arr => { const v = arr.filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const R4 = [0, 33, 67, 100];
function seeded(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
const optOrder = (s, uid) => { const r = seeded(uid + s.id); return s.o.slice().sort(() => r() - 0.5); };
const SIT = Object.fromEntries(C.SITUATIONS.map(s => [s.id, s]));
const RULE = Object.fromEntries(C.RULES.map(r => [r.k, r]));
const chosen = (p, s) => s.o.find(o => o.k === ((p && p.sit) || {})[s.id]) || null;
const known = (p, r) => ((p && p.known) || {})[r.k];
const BELIEFS = ["b_comprend", "b_ecrit", "b_sources", "b_neutre", "b_confiance"];
/* Sous-scores internes, pour les tensions seulement (jamais affichés) */
const utilite = a => avg(["p_temps", "p_qualite", "p_reflexion"].map(k => L5(a[k]))), confiance = a => avg(BELIEFS.map(k => L5(a[k])));
function facets(p) {
  const a = (p && p.a) || {};
  return {
    usages: p && p.u_freq != null ? R4[p.u_freq] : null,
    croyances: avg(["p_temps", "p_qualite", "p_reflexion", ...BELIEFS].map(k => L5(a[k]))),
    emotions: p && p.emo != null ? p.emo : null,
    competence: avg(["c_formuler", "c_ajuster", "c_erreur", "c_choisir", "c_expliquer"].map(k => L5(a[k]))),
    valeurs: avg(["v_souhaitable", "v_transparence", "v_humain", "v_equite", "v_environnement"].map(k => L5(a[k]))),
    attentes: avg(C.SITUATIONS.map(s => { const o = chosen(p, s); return o ? o.d : null; }))
  };
}
const PENSE = ["p_temps", "p_qualite", "p_reflexion", "p_habitude", "p_social", "b_comprend", "b_ecrit", "b_sources", "b_neutre", "b_confiance"], REPERES = ["c_formuler", "c_ajuster", "c_erreur", "c_choisir", "c_expliquer", "v_souhaitable", "v_transparence", "v_humain", "v_equite", "v_environnement"];
const REQ = {
  usages: p => [{ id: "q-freq", nm: "la fréquence", ok: p.u_freq != null }, { id: "q-tasks", nm: "les tâches", ok: p.u_freq === 0 || nOn(p.tasks) > 0 }, { id: "q-tools", nm: "les outils", ok: nOn(p.tools) > 0 }],
  pense: p => PENSE.map(k => ({ id: "lk-" + k, nm: "aff", ok: (p.a || {})[k] != null })),
  ressens: p => [{ id: "q-emo", nm: "le curseur", ok: p.emo != null }, { id: "q-worries", nm: "ce qui vous inquiète", ok: nOn(p.worries) > 0 }, { id: "q-preocc", nm: "la question qui vous occupe", ok: !!p.preocc }],
  reperes: p => [...REPERES.map(k => ({ id: "lk-" + k, nm: "aff", ok: (p.a || {})[k] != null })), { id: "q-values", nm: "ce qui compte pour vous", ok: nOn(p.values) > 0 }],
  situations: p => [{ id: "sitB", nm: "votre choix", ok: !!chosen(p, C.SITUATIONS[ST.sitIdx || 0]) }],
  portrait: () => []
};
const SCREEN_DONE = {
  usages: p => REQ.usages(p).every(x => x.ok), pense: p => REQ.pense(p).every(x => x.ok), ressens: p => REQ.ressens(p).every(x => x.ok), reperes: p => REQ.reperes(p).every(x => x.ok),
  situations: p => C.SITUATIONS.every(s => chosen(p, s)), portrait: p => !!p.seenPortrait
};
const SIT_I = C.PSCREENS.findIndex(x => x.k === "situations"), POR_I = C.PSCREENS.findIndex(x => x.k === "portrait");
const screenDone = (p, i) => SCREEN_DONE[C.PSCREENS[i].k](p || {});
const firstOpen = p => { const i = C.PSCREENS.findIndex((_, k) => !screenDone(p, k)); return i < 0 ? C.PSCREENS.length - 1 : i; };
const canOpen = (p, i) => i <= firstOpen(p);
const portraitDone = p => C.PSCREENS.slice(0, POR_I).every((_, i) => screenDone(p, i));
function missingText(list) {
  const miss = list.filter(x => !x.ok); if (!miss.length) return "";
  const aff = miss.filter(x => x.nm === "aff").length, others = [...new Set(miss.filter(x => x.nm !== "aff").map(x => x.nm))];
  const parts = [...(aff ? [aff > 1 ? aff + " affirmations" : "une affirmation"] : []), ...others];
  return "Il manque " + (parts.length > 1 ? parts.slice(0, -1).join(", ") + " et " + parts.at(-1) : parts[0]) + ".";
}
function tensions(p) {
  const F = facets(p), a = p.a || {}, out = [];
  const gaps = C.RULES.map(r => { const o = chosen(p, SIT[r.sit]); return known(p, r) === 2 && o && o.d < 50 ? { r, o } : null; }).filter(Boolean);
  if (gaps.length) { const g = gaps[0]; out.push({ k: "regle", piste: "Avant d'envoyer un travail fait avec l'IAg, reprenez ce principe comme liste de vérification.", nm: "Connu, mais pas appliqué", txt: `Vous connaissiez le principe « ${g.r.nm.toLowerCase()} », mais votre choix dans la situation « ${SIT[g.r.sit].nm} » va dans l'autre sens.`, q: "Qu'est-ce qui fait qu'un principe connu passe à la trappe un jour chargé?", src: "Tankelevitch et al. (2024)", c: "var(--gold)" }); }
  if (confiance(a) != null && confiance(a) >= 70 && a.c_erreur != null && a.c_erreur <= 3) out.push({ k: "confiance", piste: "Pour votre prochaine réponse importante, vérifiez deux affirmations dans une source officielle avant de l'utiliser.", nm: "La confiance et la compétence", txt: "Vous faites confiance aux réponses de l'IAg, mais vous ne vous sentez pas tout à fait capable d'y repérer une erreur.", q: "Qu'est-ce qui vous aiderait à repérer une erreur dans une réponse convaincante?", src: "Lee et al. (2025)", c: "var(--emerald)" });
  const s4 = chosen(p, SIT.s4);
  if ((p.tools || {}).public && s4 && s4.d < 50) out.push({ k: "public", piste: X("Pour le travail, privilégiez {outil}, avec votre compte de l'établissement, et retirez toute donnée personnelle avant de soumettre un texte."), nm: "Un outil grand public et les données", txt: "Vous utilisez un outil grand public avec un compte personnel, et dans la situation des commentaires d'appréciation, les renseignements personnels n'étaient pas protégés.", q: "Savez-vous ce qu'il advient de ce que vous entrez dans un outil grand public?", src: "CSE et CEST (2024)", c: "var(--copper)" });
  const vg = C.VALUES.filter(v => v.sit && (p.values || {})[v.k]).map(v => ({ v, o: chosen(p, SIT[v.sit]) })).filter(x => x.o && x.o.d < 50);
  if (vg.length) out.push({ k: "valeur", piste: "Nommez ce qui compte pour vous au début de votre requête, puis vérifiez que le résultat le respecte.", nm: "Ce qui compte et ce que je fais", txt: `Vous dites tenir à « ${vg[0].v.nm.toLowerCase()} », mais votre choix dans la situation « ${SIT[vg[0].v.sit].nm} » ne le reflète pas.`, q: "Ce qui compte pour vous se retrouve-t-il dans vos choix?", src: "Miao et Cukurova (2024)", c: "var(--plum)" });
  if (utilite(a) != null && utilite(a) >= 70 && F.emotions != null && F.emotions <= 35) out.push({ k: "ambivalence", piste: "Notez une inquiétude précise et cherchez la règle ou la pratique qui y répond.", nm: "Utile, mais inquiétante", txt: "Vous trouvez l'IAg utile, et elle vous inquiète en même temps.", q: "Qu'est-ce qui vous inquiète dans un outil que vous trouvez utile?", src: "Schepman et Rodway (2020)", c: "var(--plum)" });
  if ((a.p_habitude >= 4 || a.p_social >= 4) && utilite(a) != null && utilite(a) <= 50) out.push({ k: "habitude", piste: "Avant d'ouvrir l'outil, posez-vous la question : quelle valeur ajoutée pour cette tâche et ce but?", nm: "L'habitude plutôt que l'utilité", txt: "Vous l'utilisez par habitude ou parce que d'autres le font, plus que pour ce qu'elle vous apporte.", q: "Pour quelles tâches l'IAg vous apporte-t-elle vraiment quelque chose?", src: "Venkatesh et al. (2012)", c: "var(--forest)" });
  if (a.b_sources >= 4) out.push({ k: "sources", piste: "Demandez toujours les références, puis ouvrez-les et lisez-les avant de les citer.", nm: "Des sources à vérifier", txt: "Vous pensez que l'IAg s'appuie sur des sources fiables. Elle peut pourtant produire des références plausibles qui n'existent pas.", q: "Comment vérifiez-vous les références et les faits qu'elle avance?", src: "Ng et al. (2021)", c: "var(--forest)" });
  if (a.b_neutre >= 4) out.push({ k: "neutre", piste: "Demandez à l'outil d'autres points de vue, puis comparez-les à vos connaissances et à celles des personnes concernées.", nm: "Une neutralité à questionner", txt: "Vous pensez que les réponses de l'IAg sont neutres. Elles reflètent pourtant les biais des données qui ont servi à l'entraîner.", q: "Dans votre travail, quels biais pourraient avoir un effet sur les personnes que vous servez?", src: "Miao et Cukurova (2024)", c: "var(--plum)" });
  if (a.b_comprend >= 4) out.push({ k: "comprend", piste: "Traitez chaque réponse comme un premier jet à valider, jamais comme une explication qui fait autorité.", nm: "Une IA qui « comprend »", txt: "Vous pensez que l'IAg comprend ce qu'elle écrit. Elle prédit plutôt les mots les plus probables.", q: "Si elle prédit des mots plutôt qu'elle ne comprend, comment vérifiez-vous ce qu'elle produit?", src: "Long et Magerko (2020)", c: "var(--forest)" });
  if (F.usages != null && F.usages <= 33 && F.attentes != null && F.attentes >= 70) out.push({ k: "prudence", piste: "Choisissez une tâche sans risque, comme reformuler un texte déjà public, et essayez-la avec une vérification.", nm: "La prudence qui retient", txt: "Vous l'utilisez peu, et vos choix en situation montrent un bon discernement.", q: "Quelle tâche sans risque pourriez-vous essayer, avec des garde-fous?", src: "Parasuraman et Riley (1997)", c: "var(--emerald)" });
  const unk = C.RULES.filter(r => known(p, r) === 0);
  if (unk.length) out.push({ k: "decouvrir", piste: X("Prenez dix minutes pour lire {cadre} et le comparer à ces principes."), nm: unk.length > 1 ? "Des principes à découvrir" : "Un principe à découvrir", txt: `Vous ne connaissiez pas « ${unk.map(r => r.nm.toLowerCase()).join(" », « ")} ».`, q: "Lequel aimeriez-vous mieux comprendre?", src: "CSE et CEST (2024)", c: "var(--gold)" });
  return out.slice(0, 3);
}
function analyse(p) {
  return {
    F: facets(p), tensions: tensions(p), preocc: C.PREOCC.find(x => x.k === p.preocc),
    tasks: C.TASKS.filter(t => (p.tasks || {})[t.k]).map(t => t.nm), tools: C.TOOLS.filter(t => (p.tools || {})[t.k]).map(t => t.nm),
    worries: C.WORRIES.filter(w => (p.worries || {})[w.k]).map(w => w.nm), values: C.VALUES.filter(v => (p.values || {})[v.k]).map(v => v.nm),
    rules: C.RULES.map(r => ({ nm: r.nm, lev: known(p, r) != null ? C.KNOWN[known(p, r)] : "Non précisé" })),
    sits: C.SITUATIONS.map(s => { const o = chosen(p, s); return o ? { nm: s.nm, rule: RULE[s.rule].nm, choix: o.t, lec: o.lec, averti: s.averti } : null; }).filter(Boolean),
    freq: p.u_freq != null ? C.FREQ[p.u_freq] : null
  };
}
/* Les continuums : chaque facette entre ses deux pôles */
function continuumsHTML(F, hot = []) {
  return `<div class="conts">${C.FACETS.map(f => { const v = F[f.k], h = hot.includes(f.k);
    return `<div class="cont${h ? " hot" : ""}"><span class="cn">${esc(f.nm)}</span><div class="ct" role="img" aria-label="${esc(f.nm)} : ${v == null ? "sans réponse" : v + " sur 100, entre « " + f.l + " » et « " + f.r + " »"}">${v == null ? "" : `<span class="cm" style="left:${v}%"></span>`}</div><span class="ce"><span>${esc(f.l)}</span><span>${esc(f.r)}</span></span></div>`; }).join("")}</div>`;
}
function hotFacets(A) { const hot = [];
  A.tensions.forEach(t => ({ confiance: ["croyances", "competence"], sources: ["croyances"], neutre: ["croyances"], regle: ["attentes"], public: ["attentes"], decouvrir: ["attentes"], ambivalence: ["croyances", "emotions"], habitude: ["croyances"], comprend: ["croyances"], valeur: ["valeurs"], prudence: ["usages"] }[t.k] || []).forEach(x => hot.push(x)));
  return [...new Set(hot)]; }
/* Les deux images pour le portrait Word (couleurs et polices écrites en dur) */
function continuumsSVG(F, hot = []) {
  const e = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), W = 560, H = 26 + C.FACETS.length * 54;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/><defs><linearGradient id="gd" x1="0" x2="1"><stop offset="0" stop-color="#E9DFEB"/><stop offset=".5" stop-color="#E3F5EA"/><stop offset="1" stop-color="#C9E9D6"/></linearGradient></defs>`;
  C.FACETS.forEach((f, i) => {
    const y = 26 + i * 54, x0 = 150, w = 390, v = F[f.k], h = hot.includes(f.k);
    const ln = splitName(f.nm);
    s += `<text x="0" y="${y + 6 - (ln.length - 1) * 8}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="14" fill="${h ? "#9A6C12" : "#1A221D"}">${ln.map((l, j) => `<tspan x="0" dy="${j ? 17 : 0}">${e(l)}</tspan>`).join("")}</text>`;
    s += `<rect x="${x0}" y="${y - 5}" width="${w}" height="10" rx="5" fill="url(#gd)"/>`;
    s += `<text x="${x0}" y="${y + 24}" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#6B756F">${e(f.l)}</text><text x="${x0 + w}" y="${y + 24}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#6B756F">${e(f.r)}</text>`;
    if (v != null) s += `<circle cx="${x0 + w * v / 100}" cy="${y}" r="10" fill="${h ? "#E5A938" : "#805186"}" stroke="#FFFFFF" stroke-width="3"/>`;
  });
  return s + "</svg>";
}
function svgToPNG(svg, w, h) {
  return new Promise(res => {
    setTimeout(() => res(null), 6000); // si l'image ne se charge jamais, le document se crée sans elle
    const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); cv.toBlob(b => b ? b.arrayBuffer().then(x => res({ data: new Uint8Array(x), w, h })) : res(null), "image/png"); };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}
async function portraitImages(F, hot) {
  const H = 26 + C.FACETS.length * 54;
  return { silhouette: await svgToPNG(silhouetteSVG(F, hot, { ex: true }), 1920, 1230), continuums: await svgToPNG(continuumsSVG(F, hot), 1680, H * 3) };
}
const ITEM = Object.fromEntries(C.ITEMS.map(x => [x.k, x]));
const lkHead = () => `<div class="lkhead" aria-hidden="true"><span></span>${C.LIKERT.map(l => `<span>${esc(l)}</span>`).join("")}</div>`;
const likertRow = (k, cur) => `<div class="lk" id="lk-${k}" data-item="${k}"><p id="lkt-${k}">${esc(ITEM[k].t)}</p><div class="lks" role="group" aria-labelledby="lkt-${k}">${C.LIKERT.map((l, i) => `<button type="button" class="lkb" data-v="${i + 1}" aria-pressed="${cur === i + 1}" aria-label="${esc(l)}"><span class="dot"></span><span class="lbl">${esc(l)}</span></button>`).join("")}</div></div>`;
const chipSet = (id, list, sel, max) => `<div class="chips" id="${id}" data-max="${max || 99}">${list.map(x => `<button type="button" class="chip" data-k="${x.k}" aria-pressed="${!!(sel || {})[x.k]}">${esc(x.nm)}</button>`).join("")}</div>`;
const fmtDec = x => String(x).replace(".", ",");
const minLeft = i => Math.max(1, Math.round(C.PSCREENS.slice(Math.max(0, i)).reduce((a, s) => a + s.min, 0)));

/* ======================= Vue participante ======================= */
function renderPart() {
  const p = me();
  topbar(`${p.prenom ? `<span class="who">${ico("person")}${esc(p.prenom)}</span>` : ""}<span class="save" id="saveInd" role="status" aria-live="polite"></span>`, "Séance " + ST.code);
  paintSave();
  if (ST.session.owner === ST.me && ST.store.kind === "firebase") {
    ls.set("ep-admin-sessions", [{ code: ST.code, at: Date.now() }, ...adminList().filter(x => x.code !== ST.code)].slice(0, 12));
    $("main").innerHTML = `<section class="card narrow center-card"><h1>Vue participante</h1><p>Cet onglet utilise l’identité de l’animation. Rechargez-le pour obtenir une identité de personne participante propre à cet onglet.</p><button class="btn" type="button" id="tabReload">Recharger comme personne participante</button></section>`;
    $("tabReload").onclick = () => { try { sessionStorage.setItem("atelier-tab-id", "1"); } catch (e) {} location.reload(); };
    return;
  }
  if (p.started) followStep();
  if (!p.started) { brand(partOn(1) ? "PARTIE 1 | Mon portrait de personne utilisatrice" : "Atelier | Apprivoiser les iA"); return renderWelcome(); }
  if (teamOf(ST.me) && (partOn(2) || partOn(3))) ensureTeamSub();
  const t = teamOf(ST.me), jeuT = !!(t && partOn(2) && jeuOpen()), caiaT = !!(t && partOn(3) && caiaOpen()), pdone = !partOn(1) || portraitDone(p);
  // Une phase qui s'ouvre : on le signale une fois. Une personne qui n'a pas fini son portrait y est conduite directement.
  const phKey = "ep-phase-" + ST.code + "-" + ST.me, seenPh = ls.get(phKey, {});
  [["jeu", jeuT, "Le jeu des cartes d’usage est ouvert : onglet « Le jeu »."], ["caia", caiaT, "L’assistant CAIA est ouvert : onglet « Notre CAIA »."]].forEach(([k, on, msg]) => {
    if (on && !seenPh[k]) { seenPh[k] = true; ls.set(phKey, seenPh); toast(msg, 6000); if (!pdone || ST.tab === "jeu" || ST.tab === "equipe") { ST.tab = k; ST.built = null; } }
  });
  if ((ST.tab === "jeu" && jeuT) || (ST.tab === "caia" && caiaT)) return renderTabs();
  if (!partOn(1)) { if (!t) return renderWaiting(); if (ST.tab === "portrait" || ST.tab === "groupe") ST.tab = "equipe"; return renderTabs(); }
  brand("PARTIE 1 | Mon portrait de personne utilisatrice");
  if (!portraitDone(p) || ST.pst != null && ST.pst < POR_I && ST.tab === "portrait") return renderScreens();
  return renderTabs();
}
/* ---------- En attente des équipes (atelier sans la partie 1) ---------- */
function renderWaiting() {
  brand("Atelier | Apprivoiser les iA");
  const et = etapeOf(), key = "wait:" + partOn(2) + partOn(3) + ctxSig + (et ? et.id : "") + choixSig();
  if (ST.built === key) return; ST.built = key;
  const parts = PARTIES.filter(([k]) => partOn(+k.slice(1)));
  $("main").innerHTML = hero(`<h1 class="display sm">Bienvenue, ${esc(me().prenom || "")}</h1><p class="lead">${choixOpen() ? "Choisissez votre équipe ci-dessous. Les activités s’ouvriront ensuite au fil de l’atelier." : "L’animation va bientôt former les équipes. Votre équipe apparaîtra ici, puis les activités s’ouvriront au fil de l’atelier."}</p>`, "welcome-hero") + (et ? `<div class="stepnow" role="status">${ico("play")}<span><b>Étape en cours : ${esc(DK[et.k].nm)}.</b> ${choixOpen() ? "Choisissez votre équipe ci-dessous; votre écran changera ensuite" : "L’animation vous ajoute à une équipe; votre écran changera"} tout seul.</span></div>` : "")
    + (choixOpen() && allTeams().length ? choixTeamsHTML() : "")
    + `<section class="card narrow"><h2>${ico("hourglass")}Au programme</h2><ol class="plain">${parts.map(([, nm, d]) => `<li><b>${esc(nm)}</b><br><span class="note">${esc(d)}</span></li>`).join("")}</ol>
      ${C.BESOINS.length ? `<h3 class="ch3">À avoir sous la main</h3><ul class="plain">${C.BESOINS.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}</section>`;
}
/* ---------- Bienvenue ---------- */
const MODES = [["presence", "En présence", "groups"], ["distance", "À distance", "device"]];
const MODE_NM = { presence: "En présence", distance: "À distance" };
const modeOf = p => (p && p.mode === "distance") ? "distance" : "presence";
const teamMode = t => ((ST.session && ST.session.teamMode) || {})[t] || null;
const PRINCIPES = [["person", "En individuel", "Vous répondez de façon individuelle, à votre rythme."], ["privacy", "Privé", "Personne d'autre ne voit votre portrait. Le groupe ne voit qu'un portrait général."], ["bulb", "Pas un test", "Ni bonne ni mauvaise réponse. Répondez ce que vous feriez vraiment."]];
function renderWelcome() {
  const wkey = "welcome:" + partOn(1) + partOn(2) + partOn(3) + ctxSig;
  if (ST.built !== wkey) {
    ST.built = wkey;
    const p1 = partOn(1), parts = PARTIES.filter(([k]) => partOn(+k.slice(1)));
    $("main").innerHTML = hero((p1 ? `<h1 class="display"><span class="part">PARTIE 1 |</span> Mon portrait de personne utilisatrice</h1>
        <p class="lead">En ${minLeft(0)} minutes environ, vous faites le point sur votre façon d'utiliser l'IAg aujourd'hui. Vous découvrirez ensuite le portrait général du groupe et votre équipe.</p>`
      : `<h1 class="display"><span class="part">ATELIER |</span> Apprivoiser l’IA générative</h1><p class="lead">Un atelier en équipe pour juger la valeur ajoutée des usages de l’IAg et en faire une pratique partagée.</p>`) + (CTX.animation ? `<p class="note">Animation : ${esc(CTX.animation)}</p>` : ""), "welcome-hero") + `<section class="welcome">
      <div class="w-intro">
        ${p1 ? `<ul class="princ">${PRINCIPES.map(([i, t, d]) => `<li>${ico(i)}<div><b>${t}</b><span>${d}</span></div></li>`).join("")}</ul>
        <ol class="steps-mini">${C.PSCREENS.map((s, k) => `<li><span>${k + 1}</span>${esc(s.nm)}</li>`).join("")}</ol>`
        : `<ol class="steps-mini">${parts.map(([, nm], k) => `<li><span>${k + 1}</span>${esc(nm)}</li>`).join("")}</ol>`}</div>
      <form class="card w-form" id="wForm" novalidate><h2>Avant de commencer</h2>
        <label class="f" id="f-prenom"><span>Votre prénom</span><small>Il sert seulement à former les équipes.</small><input type="text" id="prenom" maxlength="30" autocomplete="given-name"></label>
        <fieldset class="f" id="f-profil"><legend>Votre fonction</legend><div class="seg" id="profil">${C.PROFILS.map(x => `<button type="button" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div></fieldset>
        <fieldset class="f" id="f-mode"><legend>Vous participez…</legend><small>Les équipes réunissent des personnes qui participent de la même façon.</small><div class="seg mode" id="mode">${MODES.map(([k, nm, ic]) => `<button type="button" data-v="${k}">${ico(ic)}${nm}</button>`).join("")}</div></fieldset>
        <p class="err" id="wErr" role="alert"></p>
        <button class="btn big block" type="submit">${partOn(1) ? "Commencer mon portrait" : "Rejoindre la séance"} ${ico("arrowR")}</button></form></section>`;
    const p0 = me(); $("prenom").value = p0.prenom || "";
    $("prenom").addEventListener("change", e => savePerson({ prenom: e.target.value.trim().slice(0, 30) }));
    $("profil").querySelectorAll("button").forEach(b => b.onclick = () => { savePerson({ profil: b.dataset.v }); paintWelcome(); });
    $("mode").querySelectorAll("button").forEach(b => b.onclick = () => { savePerson({ mode: b.dataset.v }); paintWelcome(); });
    $("wForm").onsubmit = e => {
      e.preventDefault(); const nm = $("prenom").value.trim(), p = me(), miss = [];
      if (!nm) miss.push(["f-prenom", "votre prénom"]); if (!p.profil) miss.push(["f-profil", "votre fonction"]); if (!p.mode) miss.push(["f-mode", "votre façon de participer"]);
      document.querySelectorAll(".w-form .f").forEach(f => f.classList.toggle("missing", miss.some(m => m[0] === f.id)));
      if (miss.length) { $("wErr").textContent = "Il manque " + miss.map(m => m[1]).join(", ").replace(/, ([^,]*)$/, " et $1") + "."; const el = $(miss[0][0]).querySelector("input, button"); if (el) el.focus(); return; }
      savePerson({ prenom: nm.slice(0, 30), started: true }); ST.built = null; ST.pst = 0; render(); window.scrollTo(0, 0);
    };
  }
  paintWelcome();
}
function paintWelcome() { const p = me(); $("profil").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(p.profil === b.dataset.v))); $("mode").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(p.mode === b.dataset.v))); }

/* ---------- Les écrans du portrait ---------- */
function goScreen(i) { ST.pst = Math.max(0, Math.min(C.PSCREENS.length - 1, i)); ST.flagged = false; ST.built = null; if (ST.pst === SIT_I && ST.sitIdx == null) ST.sitIdx = Math.max(0, C.SITUATIONS.findIndex(s => !chosen(me(), s))); render(); window.scrollTo(0, 0); }
function shell(i, title, lead, inner, next) {
  return `<section class="ps" id="ps"><header class="ps-h"><div><span class="eyebrow">Étape ${i + 1} sur ${C.PSCREENS.length}</span><h1>${esc(title)}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</div><span class="cnt" id="psCount"></span></header>
    <div class="ps-b">${inner}</div>
    <footer class="ps-f"><button type="button" class="btn ghost" id="psPrev">${ico("arrowL")}<span>Précédent</span></button><p class="msg" id="psMsg" role="status" aria-live="polite"></p>${next === false ? "<span></span>" : `<button type="button" class="btn" id="psNext"><span id="psNextL">${next || "Suivant"}</span>${ico("arrowR")}</button>`}</footer></section>`;
}
const SCR = {};
SCR.usages = (p, i) => shell(i, "Mes usages", "Pensez au dernier mois, au travail.", `
    <fieldset class="q" id="q-freq"><legend>Ce mois-ci, j'ai utilisé l'IAg au travail…</legend><div class="scale" id="uFreq">${C.FREQ.map((f, k) => `<button type="button" class="tile sc" data-v="${k}" aria-pressed="${p.u_freq === k}"><span class="lvl" aria-hidden="true">${[1, 2, 3].map(b => `<i class="${b <= k ? "on" : ""}"></i>`).join("")}</span><span class="sct">${esc(f)}</span></button>`).join("")}</div></fieldset>
    <fieldset class="q" id="q-tools"><legend>Avec quels outils? <small>Choisissez « Aucun » si c'est le cas</small></legend>${chipSet("uTools", C.TOOLS, p.tools).replace('class="chips"', 'class="chips boxes"')}</fieldset>
    <fieldset class="q" id="q-tasks"><legend>Pour quelles tâches? <small>Plusieurs choix possibles</small></legend>${chipSet("uTasks", C.TASKS, p.tasks)}<small class="hint" id="tasksOff" hidden>Vous n'avez pas utilisé l'IAg ce mois-ci : vous pouvez passer cette question.</small></fieldset>`);
SCR.pense = (p, i) => shell(i, "Ce que j'en pense", "Indiquez votre degré d'accord avec chaque affirmation.", `<div class="lkgroup"><h2>Ce que l'IAg m'apporte</h2>${lkHead()}${PENSE.slice(0, 5).map(k => likertRow(k, (p.a || {})[k])).join("")}</div>
  <div class="lkgroup"><h2>Ce que je crois ou ce que je sais de son fonctionnement</h2>${lkHead()}${PENSE.slice(5).map(k => likertRow(k, (p.a || {})[k])).join("")}</div>`);
SCR.ressens = (p, i) => shell(i, "Ce que je ressens", "", `<fieldset class="q" id="q-emo"><legend>Face à l'IAg, je ressens surtout…</legend><input type="range" min="0" max="100" step="5" id="emo" class="${p.emo == null ? "untouched" : ""}" aria-label="De l'inquiétude à l'enthousiasme" aria-describedby="emoHint"><span class="ends"><span>De l'inquiétude</span><span>Un mélange</span><span>De l'enthousiasme</span></span><small class="hint" id="emoHint"></small></fieldset>
    <fieldset class="q" id="q-worries"><legend>Ce qui m'inquiète <small>Trois choix au plus</small></legend>${chipSet("worries", C.WORRIES, p.worries, 3)}</fieldset>
    <fieldset class="q" id="q-preocc"><legend>La question qui m'occupe le plus en ce moment</legend><div class="tiles grid3" id="preocc">${C.PREOCC.map(x => `<button type="button" class="tile two-line" data-v="${x.k}" aria-pressed="${p.preocc === x.k}"><b>${esc(x.nm)}</b><span>${esc(x.q)}</span></button>`).join("")}</div></fieldset>`);
SCR.reperes = (p, i) => shell(i, "Ma compétence et mes valeurs", "Indiquez votre degré d'accord, en pensant à votre pratique actuelle.", `<div class="lkgroup"><h2>Ce que je me sens capable de faire</h2>${lkHead()}${REPERES.slice(0, 5).map(k => likertRow(k, (p.a || {})[k])).join("")}</div>
  <div class="lkgroup"><h2>Ce qui compte pour moi</h2>${lkHead()}${REPERES.slice(5).map(k => likertRow(k, (p.a || {})[k])).join("")}</div>
  <fieldset class="q" id="q-values"><legend>Ce qui compte le plus quand j'utilise l'IAg <small>Deux choix au plus</small></legend>${chipSet("values", C.VALUES, p.values, 2)}</fieldset>`);
SCR.situations = (p, i) => {
  const k = ST.sitIdx || 0, s = C.SITUATIONS[k], cur = chosen(p, s), last = k === C.SITUATIONS.length - 1;
  return shell(i, "Quatre situations", "Répondez ce que vous feriez vraiment, un jour chargé, pas ce qu'il faudrait faire.", `
    <div class="sitbar"><span class="eyebrow">Situation ${k + 1} sur ${C.SITUATIONS.length}</span><span class="sitdots">${C.SITUATIONS.map((x, j) => `<button type="button" class="sd${j === k ? " cur" : ""}${chosen(p, x) ? " done" : ""}" data-k="${j}" aria-label="Situation ${j + 1}${chosen(p, x) ? " (faite)" : ""}" ${chosen(p, x) || j === k || j <= C.SITUATIONS.findIndex(y => !chosen(p, y)) ? "" : "disabled"}></button>`).join("")}</span></div>
    <section class="sitcard q" id="sitB"><h2>${esc(s.nm)}</h2><p class="sittext">${esc(s.t)}</p>
      <p class="qq" id="sitQ">Que feriez-vous?</p><div class="opts" role="group" aria-labelledby="sitQ" id="sitOpts">${optOrder(s, ST.me).map(o => `<button type="button" class="tile opt" data-o="${o.k}" aria-pressed="${!!cur && cur.k === o.k}">${esc(o.t)}</button>`).join("")}</div></section>`,
    last ? "Voir mon portrait" : "Situation suivante");
};
SCR.portrait = (p, i) => {
  const A = analyse(p), hot = hotFacets(A);

  return shell(i, "Mon portrait", "Une photo du moment, pas une étiquette.", `<div class="pt-top">
    <figure class="sil-wrap">${silhouetteSVG(A.F, hot, { still: !!ST.bloomed })}<figcaption>La forme est unique à chaque personne : il n'y a pas de bonne forme. Plus un point s'éloigne du centre, plus vous êtes près de la fin du continuum.${hot.length ? ' <span class="hotkey">Point or : facette liée à une tension.</span>' : ""}</figcaption></figure>
    <section class="tcol"><h2>${A.tensions.length ? (A.tensions.length > 1 ? A.tensions.length + " tensions à explorer" : "Une tension à explorer") : "Aucune tension marquée"}</h2>
      ${A.tensions.length ? `<div class="tens">${A.tensions.map(t => `<div class="ten" style="--tc:${t.c}"><b>${esc(t.nm)}</b><p>${esc(t.txt)}</p><p class="tq">${esc(t.q)}</p>${t.piste ? `<p class="tp"><b>Piste :</b> ${esc(t.piste)}</p>` : ""}</div>`).join("")}</div>` : "<p>Vos réponses sont cohérentes entre elles. Pour quelle tâche votre posture serait-elle différente?</p>"}
      ${A.preocc ? `<p class="pre"><b>Ce qui vous occupe : ${esc(A.preocc.nm.toLowerCase())}.</b> ${esc(A.preocc.note)}</p>` : ""}</section></div>
    <section class="cwrap" aria-labelledby="cwT"><h2 id="cwT">Mes six facettes, une à une</h2><p class="note">Chaque ligne va d'un pôle à l'autre. Aucun des deux n'est meilleur.</p>${continuumsHTML(A.F, hot)}</section>
    <section class="reveal" id="reveal"><div class="rv-h">${ico("flag")}<div><p class="kicker">Ce que les quatre situations avaient en commun</p><h2>Quatre principes d’usage averti</h2>
      <p>Chaque situation correspondait à un de quatre principes qu’on retrouve dans la plupart des cadres sur l’IA générative en enseignement supérieur. Pour chacun, dites si vous le connaissiez.</p></div></div>
      <div class="rv">${C.RULES.map((r, ri) => { const s = SIT[r.sit], o = chosen(p, s), kv = known(p, r);
        return `<article class="rvc" id="rv-${r.k}"><div class="rvt"><span class="no">${ri + 1}</span><div><b>${esc(r.nm)}</b><span>${esc(r.d)}</span></div></div>
          <div class="rvq"><span id="rq-${r.k}">Le connaissiez-vous?</span><div class="seg small" role="group" aria-labelledby="rq-${r.k}" data-rule="${r.k}">${C.KNOWN.map((l, v) => `<button type="button" data-v="${v}" aria-pressed="${kv === v}">${l}</button>`).join("")}</div></div>
          ${o ? `<details><summary>Dans la situation « ${esc(s.nm)} », vous avez choisi : <b>${esc(o.t)}</b></summary><p>${esc(o.lec)}</p><p class="averti"><b>Piste d'usage averti.</b> ${esc(s.averti)}</p></details>` : ""}</article>`; }).join("")}</div>
      <p class="src">Repères : Conseil supérieur de l’éducation et CEST (2024); ministère de l’Enseignement supérieur (2025); UNESCO (Miao et Holmes, 2023).${CTX.cadreUrl ? ` Pour votre établissement : <a href="${esc(CTX.cadreUrl)}" target="_blank" rel="noopener">${esc(capFirst(CTX.cadre))}</a>.` : ` Comparez-les avec ${esc(CTX.cadre)}.`}</p></section>
    <section class="card flat keep">      <div class="row"><button class="btn" id="dlPortrait" type="button">${ico("download")}<span>Télécharger mon portrait (Word)</span></button><button class="btn ghost" id="toGroup" type="button">Voir le groupe et mon équipe ${ico("arrowR")}</button></div></section>`, false);
};
function helpHTML(s) {
  return `<aside class="phelp" id="phelp"><button type="button" class="helpbtn" id="helpBtn" aria-controls="phbody"></button>
    <div class="ph-b" id="phbody"><h2>Ce que vous faites ici</h2><p>${esc(s.quoi)}</p><h2>Comment répondre</h2><ul>${s.comment.map(c => `<li>${esc(c)}</li>`).join("")}</ul><h2>Pourquoi?</h2><p>${esc(s.pourquoi)}</p>
      <p class="ph-safe">${ico("lock")}<span>Votre portrait est privé. Vos réponses s'enregistrent toutes seules : vous pouvez revenir en arrière à tout moment.</span></p></div></aside>`;
}
const narrow = () => window.innerWidth < 980;
const onPortrait = () => ST.pst === POR_I;
function helpOpen() { if (narrow()) return !!ST.helpN; return onPortrait() ? !!ST.helpP : !ls.get("ep-aide-off", false); }
function toggleHelp() { if (narrow()) ST.helpN = !ST.helpN; else if (onPortrait()) ST.helpP = !ST.helpP; else ls.set("ep-aide-off", !ls.get("ep-aide-off", false)); paintHelp(); }
function paintHelp() {
  const a = $("phelp"); if (!a) return; const on = helpOpen();
  a.classList.toggle("open", on); $("pmain").classList.toggle("helpoff", !on);
  $("helpBtn").setAttribute("aria-expanded", String(on)); $("helpBtn").innerHTML = on ? `${ico("close")}<span>Masquer l'aide</span>` : `${ico("help")}<span>Aide</span>`;
}
function stepperHTML(p) {
  return `<nav class="stepper" aria-label="Étapes du portrait"><ol>${C.PSCREENS.map((s, i) => { const d = screenDone(p, i), on = i === ST.pst, ok = canOpen(p, i);
    return `<li class="${on ? "on" : ""}${d ? " done" : ""}"><button type="button" data-i="${i}" ${ok ? "" : "disabled"} ${on ? 'aria-current="step"' : ""} aria-label="Étape ${i + 1} : ${esc(s.nm)}${d ? " (faite)" : ""}"><span class="dot">${d && !on ? IC.check || "✓" : i + 1}</span><span class="lb">${esc(s.nm)}</span></button></li>`; }).join("")}</ol>
    <span class="left">${ico("timer")}Encore ${minLeft(ST.pst)} min environ</span></nav>`;
}
function renderScreens() {
  const p = me();
  if (ST.pst == null) ST.pst = firstOpen(p);
  if (!canOpen(p, ST.pst)) ST.pst = firstOpen(p);
  if (ST.pst === SIT_I && ST.sitIdx == null) ST.sitIdx = Math.max(0, C.SITUATIONS.findIndex(s => !chosen(p, s)));
  const k = C.PSCREENS[ST.pst].k, key = "p:" + k + ":" + (k === "situations" ? ST.sitIdx : "");
  if (ST.built !== key) {
    ST.built = key;
    $("main").innerHTML = `<div class="pp">${stepperHTML(p)}<div class="pp-main" id="pmain">${SCR[k](p, ST.pst)}${helpHTML(C.PSCREENS[ST.pst])}</div></div>`;
    $("main").querySelectorAll(".stepper [data-i]").forEach(b => b.onclick = () => { if (+b.dataset.i === SIT_I) ST.sitIdx = null; ST.tab = "portrait"; goScreen(+b.dataset.i); });
    bindScreen(k); $("helpBtn").onclick = toggleHelp; paintHelp();
    if (!reduced()) $("ps").classList.add("enter");
  }
  paintScreen(k);
}
function bindScreen(k) {
  const ps = $("ps");
  $("psPrev").onclick = () => { if (k === "situations" && ST.sitIdx > 0) { ST.sitIdx--; ST.built = null; ST.flagged = false; render(); } else if (ST.pst > 0) goScreen(ST.pst - 1); else { savePerson({ started: false }); ST.built = null; render(); } };
  if ($("psNext")) $("psNext").onclick = () => {
    const p = me(), req = REQ[k](p);
    if (req.some(x => !x.ok)) { ST.flagged = true; paintScreen(k); const first = $(req.find(x => !x.ok).id); if (first) { first.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); const b = first.querySelector("button:not([disabled]), input"); if (b) b.focus({ preventScroll: true }); } return; }
    if (k === "situations") { const nx = C.SITUATIONS.findIndex((x, j) => j > ST.sitIdx && !chosen(p, x)), any = C.SITUATIONS.findIndex(x => !chosen(p, x));
      if (nx >= 0 || any >= 0) { ST.sitIdx = nx >= 0 ? nx : any; ST.built = null; ST.flagged = false; render(); window.scrollTo(0, 0); return; } }
    goScreen(ST.pst + 1);
  };
  ps.querySelectorAll(".lk").forEach(row => row.querySelectorAll(".lkb").forEach(b => b.onclick = () => { savePerson({ a: { [row.dataset.item]: +b.dataset.v } }); row.querySelectorAll(".lkb").forEach(x => x.setAttribute("aria-pressed", String(x === b))); paintScreen(k); }));
  const LISTS = { tasks: C.TASKS, tools: C.TOOLS, worries: C.WORRIES, values: C.VALUES };
  const multi = (id, field, exclusive) => { const el = $(id); if (!el) return; el.querySelectorAll(".chip").forEach(b => b.onclick = () => {
    let cur = { ...(me()[field] || {}) }; const kk = b.dataset.k, max = +el.dataset.max;
    if (exclusive && kk === exclusive) cur = cur[kk] ? {} : { [kk]: true };
    else { if (exclusive) delete cur[exclusive]; if (cur[kk]) delete cur[kk]; else { if (nOn(cur) >= max) { toast(`${max === 3 ? "Trois" : "Deux"} choix au plus. Retirez-en un d'abord.`); return; } cur[kk] = true; } }
    savePerson({ [field]: Object.fromEntries(LISTS[field].map(x => [x.k, cur[x.k] ? true : ST.store.DEL])) });
    el.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", String(!!cur[x.dataset.k]))); paintScreen(k);
  }); };
  if (k === "usages") { $("uFreq").querySelectorAll(".tile").forEach(t => t.onclick = () => { savePerson({ u_freq: +t.dataset.v }); paintScreen(k); }); multi("uTasks", "tasks"); multi("uTools", "tools", "aucun"); }
  if (k === "ressens") {
    const e = $("emo"); e.value = me().emo == null ? 50 : me().emo;
    const set = () => { e.classList.remove("untouched"); ST.people[ST.me] = { ...me(), emo: +e.value }; paintScreen(k); };
    e.addEventListener("input", set); e.addEventListener("change", () => { set(); savePerson({ emo: +e.value }); });
    multi("worries", "worries", "rien"); $("preocc").querySelectorAll(".tile").forEach(t => t.onclick = () => { savePerson({ preocc: t.dataset.v }); paintScreen(k); });
  }
  if (k === "reperes") multi("values", "values");
  if (k === "situations") {
    const s = C.SITUATIONS[ST.sitIdx || 0];
    $("sitOpts").querySelectorAll("[data-o]").forEach(t => t.onclick = () => { savePerson({ sit: { [s.id]: t.dataset.o } }); $("sitOpts").querySelectorAll("[data-o]").forEach(x => x.setAttribute("aria-pressed", String(x === t))); paintScreen(k); });
    ps.querySelectorAll(".sitdots [data-k]").forEach(d => d.onclick = () => { ST.sitIdx = +d.dataset.k; ST.built = null; ST.flagged = false; render(); });
  }
  if (k === "portrait") bindPortrait();
}
function bindPortrait() {
  setTimeout(() => { ST.bloomed = true; }, 50);
  if (!me().seenPortrait) savePerson({ seenPortrait: true });
  document.querySelectorAll(".rvq .seg").forEach(g => g.querySelectorAll("button").forEach(b => b.onclick = () => {
    savePerson({ known: { [g.dataset.rule]: +b.dataset.v } }); g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); ST.built = null; ST.keepScroll = window.scrollY; render();
  }));
  $("dlPortrait").onclick = () => busy($("dlPortrait"), "Création du document…", async () => { const pp = me(); const A = analyse(pp); await DOCS.portrait(pp, A, await portraitImages(A.F, hotFacets(A))); }, () => savePerson({ dlPortrait: true }));
  if ($("toGroup")) $("toGroup").onclick = () => { ST.tab = "groupe"; ST.pst = POR_I; ST.built = null; render(); window.scrollTo(0, 0); };
  if (ST.keepScroll != null) { const y = ST.keepScroll; ST.keepScroll = null; requestAnimationFrame(() => window.scrollTo(0, y)); }
}
function paintScreen(k) {
  const p = me();
  if (k === "portrait") return;
  const req = REQ[k](p), ok = req.filter(x => x.ok).length, all = ok === req.length;
  req.forEach(x => { const e = $(x.id); if (e) e.classList.toggle("missing", ST.flagged && !x.ok); });
  const cnt = $("psCount");
  if (k === "situations") { const d = C.SITUATIONS.filter(s => chosen(p, s)).length; cnt.textContent = `${d} sur ${C.SITUATIONS.length}`; cnt.classList.toggle("ok", d === C.SITUATIONS.length); }
  else { cnt.textContent = `${ok} sur ${req.length}`; cnt.classList.toggle("ok", all); }
  cnt.setAttribute("aria-label", k === "situations" ? "Situations faites" : "Réponses données");
  const msg = $("psMsg");
  if (ST.flagged && !all) { msg.className = "msg warn"; msg.innerHTML = `${ico("info")}<span>${esc(missingText(req))} C'est surligné.</span>`; }
  else if (all) { msg.className = "msg ok"; msg.innerHTML = `${ico("check")}<span>${k === "situations" ? "Choix enregistré." : "Tout est rempli."}</span>`; }
  else { msg.className = "msg"; msg.innerHTML = ""; }
  if (k === "usages") { $("q-tasks").classList.toggle("off", p.u_freq === 0); $("tasksOff").hidden = p.u_freq !== 0; $("uFreq").querySelectorAll(".tile").forEach(t => t.setAttribute("aria-pressed", String(p.u_freq === +t.dataset.v))); }
  if (k === "ressens") { $("preocc").querySelectorAll(".tile").forEach(t => t.setAttribute("aria-pressed", String(p.preocc === t.dataset.v))); const v = p.emo; $("emoHint").textContent = v == null ? "Glissez le curseur ou utilisez les flèches du clavier." : v <= 30 ? "Surtout de l'inquiétude." : v >= 70 ? "Surtout de l'enthousiasme." : "Un mélange des deux."; }
}
function paintSave() {
  const el = $("saveInd"); if (!el) return;
  const h = ST.saving ? `<span class="spin"></span><span>Enregistrement…</span>` : ST.savedAt ? `${ico("save")}<span>Enregistré</span>` : "";
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}

/* ---------- Après le portrait : trois onglets ---------- */
function renderTabs() {
  const p = me(), pub = ST.session.pub || {}, t = teamOf(ST.me);
  const groupReady = !!(ST.session.showGroup && pub.ready), teamReady = !!t;
  const jeuReady = !!(t && partOn(2) && jeuOpen()), caiaReady = !!(t && partOn(3) && caiaOpen());
  const tabs = [["portrait", "Mon portrait", "person", true, 1], ["groupe", "Le groupe", "chart", groupReady, 1], ["equipe", "Mon équipe", "users", teamReady, 0], ["jeu", "Le jeu", "cards", jeuReady, 2], ["caia", "Notre CAIA", "sparkles", caiaReady, 3]].filter(x => !x[4] || partOn(x[4]));
  const READY = { equipe: teamReady }; if (partOn(1)) Object.assign(READY, { portrait: true, groupe: groupReady }); if (partOn(2)) READY.jeu = jeuReady; if (partOn(3)) READY.caia = caiaReady;
  if (!READY[ST.tab] && (ST.tab === "jeu" || ST.tab === "caia")) ST.tab = teamReady ? "equipe" : "portrait";
  if (!partOn(1) && (ST.tab === "portrait" || ST.tab === "groupe")) ST.tab = "equipe";
  if (!(ST.tab in READY)) ST.tab = partOn(1) ? "portrait" : "equipe";
  const seen = ls.get("ep-seen-" + ST.code, {}), fresh = { groupe: groupReady && !seen.groupe, equipe: teamReady && !seen.equipe, jeu: jeuReady && !seen.jeu, caia: caiaReady && !seen.caia };
  if (ST.tab !== "portrait" && READY[ST.tab] && !seen[ST.tab]) { seen[ST.tab] = true; ls.set("ep-seen-" + ST.code, seen); fresh[ST.tab] = false; }
  if (ST.tab === "jeu") { delete $("main").dataset.tabs; return renderJeu(tabsHTML(tabs, fresh)); }
  if (ST.tab === "caia") { delete $("main").dataset.tabs; return renderCaia(tabsHTML(tabs, fresh)); }
  brand(partOn(1) ? "PARTIE 1 | Mon portrait de personne utilisatrice" : "Atelier | Mon équipe");
  const key = "t:" + ST.tab + ":" + groupReady + ":" + teamReady + ":" + (ST.tab === "groupe" ? JSON.stringify(pub) : ST.tab === "equipe" ? t + JSON.stringify(pub.roster || {}) + choixSig() : "") + ":" + fresh.groupe + fresh.equipe;
  if (ST.tab === "portrait") {
    if (!(ST.built || "").startsWith("p:portrait")) { ST.pst = POR_I; ST.built = null; }
    $("main").dataset.tabs = "1";
    renderScreensWithTabs(tabs, fresh); return;
  }
  if (ST.built === key) return;
  ST.built = key;
  const body = ST.tab === "groupe" ? (groupReady ? groupHTML(pub) : `<div class="empty">${ico("hourglass")}<p>Le portrait du groupe apparaîtra quand l'animation le partagera.</p></div>`)
    : (teamReady ? teamHTML(t, pub) + (choixOpen() ? choixTeamsHTML() : "") : choixOpen() && allTeams().length ? choixTeamsHTML() : `<div class="empty">${ico("hourglass")}<p>Votre équipe apparaîtra ici quand l'animation formera les équipes.</p></div>`);
  $("main").innerHTML = tabsHTML(tabs, fresh) + `<div class="tabbody">${body}</div>`;
  bindTabs();
}
function tabsHTML(tabs, fresh) {
  return `<nav class="tabs" role="tablist" aria-label="Sections">${tabs.map(([k, nm, ic, ok]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${ST.tab === k}" class="${ok ? "" : "wait"}">${ico(ic)}<span>${nm}</span>${fresh[k] ? '<i class="new">Nouveau</i>' : ok ? "" : '<small>Bientôt</small>'}</button>`).join("")}</nav>`;
}
function bindTabs() { $("main").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { ST.tab = b.dataset.tab; ST.built = null; render(); window.scrollTo(0, 0); }); }
function renderScreensWithTabs(tabs, fresh) {
  const p = me(), key = "p:portrait:tabs:" + JSON.stringify(p.known || {}) + fresh.groupe + fresh.equipe;
  if (ST.built !== key) {
    ST.built = key;
    $("main").innerHTML = tabsHTML(tabs, fresh) + `<div class="pp"><div class="pp-main helpoff" id="pmain">${SCR.portrait(p, POR_I)}${helpHTML(C.PSCREENS[POR_I])}</div></div>`;
    bindTabs(); $("psPrev").onclick = () => { ST.tab = "portrait"; goScreen(SIT_I); }; $("helpBtn").onclick = toggleHelp; paintHelp(); bindPortrait();
  }
}

/* ======================= Portrait général du groupe ======================= */
/* Les données publiées sont des comptes par zone (bas, milieu, haut), jamais des réponses individuelles,
   et seulement quand au moins 5 portraits sont terminés. */
const ZONE = v => v == null ? null : v < 34 ? 0 : v < 67 ? 1 : 2;
function groupHTML(pub) {
  const n = pub.n;
  const facetRows = C.FACETS.map(f => {
    const z = pub.zones[f.k] || [0, 0, 0], tot = z.reduce((a, b) => a + b, 0) || 1;
    const dom = z.indexOf(Math.max(...z)), share = z[dom] / tot;
    const lab = [f.l, "entre les deux", f.r];
    const sum = share >= 0.6 ? `Surtout « ${lab[dom]} »` : "Le groupe est partagé";
    return `<div class="gz"><div class="gz-h"><b>${esc(f.nm)}</b><span>${esc(sum)}</span></div>
      <div class="zbar" role="img" aria-label="${esc(f.nm)} : ${lab.map((l, i) => l + " " + pct(z[i], tot) + " %").join(", ")}">${z.map((c, i) => `<span class="z z${i}" style="flex:${Math.max(c, 0.0001)}">${pct(c, tot) >= 12 ? pct(c, tot) + " %" : ""}</span>`).join("")}</div>
      <div class="gz-e"><span>${esc(f.l)}</span><span>${esc(f.r)}</span></div></div>`;
  }).join("");
  const top = (counts, list, lim = 3) => Object.entries(counts || {}).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]).slice(0, lim).map(([k, c]) => { const x = list.find(y => y.k === k); return x ? `<div class="hrow"><span>${esc(x.nm)}</span><div class="hb"><i style="width:${pct(c, n)}%"></i></div><b>${pct(c, n)} %</b></div>` : ""; }).join("") || '<p class="note">Rien à signaler.</p>';
  const rules = C.RULES.map((r, i) => { const k = (pub.known || {})[r.k] || [0, 0, 0], kt = k.reduce((a, b) => a + b, 0), al = (pub.aligned || {})[r.k] || 0;
    return `<div class="gr"><div class="gr-h"><span class="no">${i + 1}</span><b>${esc(r.nm)}</b></div>
      <div class="kbar" role="img" aria-label="Le connaissaient : oui ${pct(k[2], kt)} %, vaguement ${pct(k[1], kt)} %, non ${pct(k[0], kt)} %">${[2, 1, 0].map(v => `<span class="k k${v}" style="flex:${Math.max(k[v], 0.0001)}">${pct(k[v], kt) >= 15 ? pct(k[v], kt) + " %" : ""}</span>`).join("")}</div>
      <p class="note">En situation, ${pct(al, n)} % des choix ont suivi la piste d'usage averti.</p></div>`; }).join("");
  return `<section class="group"><header class="panel-dark">${ringsSVG()}<div><p class="kicker">Le portrait de notre groupe</p><h1 class="display sm">Où en sommes-nous, ensemble?</h1>
      <p class="lead">Un portrait général, à partir de ${n} portraits. Aucune réponse individuelle n'est affichée.</p></div></header>
    <div class="g-two"><section class="card"><h2>Ce qui nous occupe</h2>${top(pub.preocc, C.PREOCC)}</section>
      <section class="card"><h2>Ce qui nous inquiète</h2>${top(pub.worries, C.WORRIES.filter(w => w.k !== "rien"))}</section></div>
    <section class="card"><h2>Nos six facettes</h2><p class="note">Part du groupe dans chaque zone du continuum.</p><div class="gzs">${facetRows}</div>
        <p class="zleg"><span><i class="z0"></i>Début du continuum</span><span><i class="z1"></i>Entre les deux</span><span><i class="z2"></i>Fin du continuum</span></p></section>
    <section class="card"><h2>Quatre principes d’usage averti</h2><p class="kleg"><span><i class="k2"></i>Je le connaissais</span><span><i class="k1"></i>Vaguement</span><span><i class="k0"></i>Non</span></p><div class="grs">${rules}</div></section>
    <section class="card discuss">${ico("forum")}<div><h2>Pour la discussion</h2><p>Qu'est-ce qui vous surprend dans ce portrait? Où vous reconnaissez-vous, où pas du tout?</p></div></section></section>`;
}
function teamHTML(t, pub) {
  const r = (pub.roster || {})[t] || [], col = TEAM[t] ? TEAM[t].c : "var(--plum)", myName = me().prenom || "", dist = (teamMode(t) || modeOf(me())) === "distance";
  return `<section class="team-view"><div class="myteam" style="--tc:${col}">${ringsSVG()}<span>Votre équipe, ${dist ? "à distance" : "en présence"}</span><b>Équipe ${esc(tName(t))}</b>
      <ul>${r.map(nm => `<li>${esc(nm)}${nm === myName ? " <small>(vous)</small>" : ""}</li>`).join("")}</ul></div>
    <section class="card"><h2>Pourquoi cette équipe?</h2><p>L'outil a réuni des personnes aux fonctions, aux usages et aux points de vue différents. Rien n'indique qui pense quoi : à vous d'en parler si vous le souhaitez.</p>
      <h2>Pour commencer</h2><p>${dist ? "Retrouvez les membres de votre équipe dans l'espace virtuel indiqué par l'animation (par exemple, une salle de sous-groupe Teams)." : "Retrouvez les membres de votre équipe dans la salle."}</p></section></section>`;
}

/* ======================= Vue de l'animation ======================= */
function adminList() { return ls.get("ep-admin-sessions", []); }
function renderAdminHome() {
  topbar(`<span class="role">Animation</span>`, "Animation");
  const list = adminList();
  $("main").innerHTML = hero(`<div class="land-l"><p class="kicker">Animation</p><h1 class="display"><span class="part">ATELIER |</span> Apprivoiser l’IA générative</h1><p class="lead">Créez une séance, choisissez les parties à faire et adaptez les termes à votre établissement, puis donnez aux personnes participantes le lien ou le code. Gardez cet onglet ouvert pendant l'atelier : c'est lui qui calcule le portrait du groupe et les équipes.</p></div>
    <div class="card join"><h2>Nouvelle séance</h2><button class="btn big block" id="createBtn" type="button">${ico("play")}<span>Créer une séance</span></button>
      ${ST.store.kind === "demo" ? `<p class="note">${IN_PREVIEW ? "Aperçu : les appareils de la salle ne peuvent pas rejoindre cet aperçu. Utilisez les participants fictifs pour vous exercer." : (window.FIREBASE_ERROR ? "Connexion à Firebase impossible. " + window.FIREBASE_ERROR + " " : "") + "Mode démonstration : la séance n'est accessible que dans ce navigateur. Pour la salle, configurez Firebase (voir le guide)."}</p>` : ""}
      ${list.length ? `<h2 class="sub">Mes séances récentes</h2><ul class="recent">${list.slice(0, 5).map(x => `<li><a href="#animer/${esc(x.code)}"><b>${esc(x.code)}</b><span>${new Date(x.at).toLocaleString("fr-CA", { dateStyle: "medium", timeStyle: "short" })}</span></a></li>`).join("")}</ul>` : ""}</div>`, "hero-land");
  $("createBtn").onclick = async () => {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");
    await ST.store.merge(`sessions/${code}`, { owner: ST.me, created: Date.now(), showGroup: false, teams: [], assign: {} });
    ls.set("ep-admin-sessions", [{ code, at: Date.now() }, ...adminList().filter(x => x.code !== code)].slice(0, 12));
    location.hash = "animer/" + code;
  };
}
const joinURL = () => location.href.split("#")[0] + "#" + ST.code;
function renderAdmin() {
  if (ST.session.owner !== ST.me) {
    $("main").innerHTML = `<section class="card narrow center-card"><h1>Accès réservé</h1><p>Cette séance a été créée dans un autre navigateur. Seul le navigateur qui l'a créée peut l'animer.</p><a class="btn ghost" href="#animer">Retour</a></section>`; return;
  }
  topbar(`<span class="role">Animation</span><span class="codechip">${esc(ST.code)}</span>`, "Animation, séance " + ST.code);
  brand("Atelier | Animation");
  if (ST.built !== "admin") {
    ST.built = "admin";
    $("main").innerHTML = `<section class="adm">
      <section class="invite panel-dark">${ringsSVG()}<div class="inv-t"><p class="kicker">Code de la séance</p><h1 class="code">${esc(ST.code)}</h1>
          <p>Les personnes participantes vont à l'adresse ci-dessous, ou balaient le code QR. L'adresse de l'animation n'est jamais affichée de leur côté.</p>
          <div class="linkrow"><input type="text" readonly value="${esc(joinURL())}" aria-label="Lien pour les participants" id="joinLink"><button class="btn ghost" id="copyLink" type="button">${ico("copy")}<span>Copier</span></button></div>
          <a class="btn ghost small" href="${esc(joinURL())}" target="_blank" rel="noopener">${ico("open")}<span>Ouvrir la vue participante</span></a></div>
        <div class="qr" id="qr" aria-label="Code QR du lien de la séance"></div></section>
      ${setupHTML()}
      ${timerAdminHTML()}
      <section class="card"><h2>${ico("users")}Avancement</h2><div class="kpis"><div><b id="k-in">0</b><span id="k-in-l">personnes</span></div><div id="k-done-w"><b id="k-done">0</b><span>portraits terminés</span></div><div><b id="k-team">0</b><span>dans une équipe</span></div></div><p class="note" id="k-mode"></p><div id="funnel"></div></section>
      <section class="card" id="admGroup"><div class="row between"><h2>${ico("chart")}Portrait du groupe</h2><label class="switch"><input type="checkbox" id="showGroup"><span>Visible par les participants</span></label></div><div id="gstat"></div></section>
      <section class="card wide"><div class="row between"><h2>${ico("group")}Les équipes</h2><div class="tctl"><label>Équipes de <select id="tsize"><option>3</option><option selected>4</option><option>5</option><option>6</option></select> personnes</label>
          <button class="btn" id="formBtn" type="button">${ico("shuffle")}<span id="formL">Former les équipes</span></button><button class="btn ghost" id="dlTeams" type="button" hidden>${ico("download")}<span>Liste en Word</span></button></div></div>
        <p class="note">Les personnes en présence et à distance sont réparties séparément, sans jamais être mélangées. Dans chaque groupe, l'outil mélange les fonctions, les niveaux d'usage et les niveaux de confiance; ces informations ne sont jamais affichées, seulement les prénoms. Les équipes apparaissent aussitôt sur l'appareil des personnes.</p>
        <div id="teams"></div><p class="note" id="moveHelp"></p>${choixAdminHTML()}</section>
      ${partiesAdminHTML()}
      <details class="card wide sim"><summary><h2>${ico("science")}S'exercer avec des participants fictifs</h2></summary><p class="note">Ajoutez des participants fictifs : ils remplissent leur portrait peu à peu, ce qui vous permet de voir l'avancement, le portrait du groupe et la formation des équipes.</p>
        <div class="row"><button class="btn ghost" id="simAdd" type="button">Ajouter 8 participants fictifs</button><button class="btn ghost" id="simDel" type="button">Retirer les participants fictifs</button><span class="note" id="simCount"></span></div></details>
      <details class="card wide danger"><summary><h2>${ico("delete")}Fin de séance</h2></summary><p class="note">Les portraits Word restent sur les appareils des personnes. Effacez ensuite toutes les données de la séance : les fiches, le portrait du groupe et les équipes.</p>
        <div class="row"><button class="btn danger" id="wipe1" type="button">Effacer les données de la séance</button><button class="btn danger solid" id="wipe2" type="button" hidden>Confirmer l'effacement définitif</button></div></details></section>`;
    try { if (window.qrcode) { const q = qrcode(0, "M"); q.addData(joinURL()); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 5, margin: 1, scalable: true }); } } catch (e) {}
    if (!$("qr").innerHTML) { $("qr").hidden = true; $("qr").parentElement.classList.add("noqr"); }
    $("copyLink").onclick = () => copyText(joinURL());
    $("showGroup").onchange = e => write(P(""), { showGroup: e.target.checked });
    bindChoixAdmin();
    $("formBtn").onclick = () => { if (allTeams().length && !ST.reform) { ST.reform = true; $("formL").textContent = "Confirmer : tout reformer"; setTimeout(() => { ST.reform = false; paintAdmin(); }, 4000); return; } ST.reform = false; formTeams(+$("tsize").value || 4); };
    $("dlTeams").onclick = () => busy($("dlTeams"), "…", () => DOCS.teams(allTeams().map(t => ({ nm: tName(t), mode: MODE_NM[teamMode(t) || "presence"], m: members(t).map(([, p]) => p.prenom || "Sans prénom") })), ST.code));
    $("simAdd").onclick = () => simAdd(8); $("simDel").onclick = simDel;
    bindPartiesAdmin(); bindSetup();
    $("wipe1").onclick = () => { $("wipe2").hidden = false; $("wipe2").focus(); }; $("wipe2").onclick = wipe;
  }
  paintAdmin(); publish(); autoTeams(); applyChoix();
}
function paintAdmin() {
  const ppl = people().map(([, p]) => p), n = ppl.length, done = ppl.filter(portraitDone).length;
  $("k-in").textContent = n; $("k-mode").textContent = n ? `${ppl.filter(p => p.mode === "presence").length} en présence et ${ppl.filter(p => p.mode === "distance").length} à distance.` : ""; $("k-done").textContent = done; $("k-team").textContent = people().filter(([id]) => teamOf(id)).length;
  const rows = [["Ont commencé", ppl.filter(p => p.started).length], ...C.PSCREENS.slice(0, POR_I).map((s, i) => [s.nm, ppl.filter(p => screenDone(p, i)).length]), ["Ont lu leur portrait", ppl.filter(p => p.seenPortrait).length]];
  const fh = `<div class="funnel">${rows.map(([nm, c]) => `<div class="hrow"><span>${esc(nm)}</span><div class="hb"><i style="width:${pct(c, Math.max(1, n))}%"></i></div><b>${c}</b></div>`).join("")}</div>`;
  if ($("funnel").dataset.h !== fh) { $("funnel").dataset.h = fh; $("funnel").innerHTML = fh; }
  $("showGroup").checked = !!ST.session.showGroup;
  const pub = ST.session.pub || {};
  const gs = pub.ready ? `<p>${pub.n} portraits terminés. ${ST.session.showGroup ? "Les participants voient le portrait du groupe dans l'onglet « Le groupe »." : "Activez l'interrupteur pour le montrer aux participants."}</p><details class="gprev"><summary>Aperçu du portrait du groupe</summary>${groupHTML(pub, null)}</details>`
    : `<p class="note">Le portrait du groupe sera prêt quand au moins ${MIN_GROUP} portraits seront terminés (${done} pour l'instant). Ce seuil évite qu'on puisse reconnaître une personne.</p>`;
  if ($("gstat").dataset.h !== gs) { const open = $("gstat").querySelector("details[open]"); $("gstat").dataset.h = gs; $("gstat").innerHTML = gs; if (open && $("gstat").querySelector("details")) $("gstat").querySelector("details").open = true; }
  const has = allTeams().length;
  if (!ST.reform) $("formL").textContent = has ? "Reformer les équipes" : "Former les équipes";
  $("dlTeams").hidden = !has;
  const th = teamsAdminHTML();
  if ($("teams").dataset.h !== th) { $("teams").dataset.h = th; $("teams").innerHTML = th;
    $("teams").querySelectorAll(".mem").forEach(b => b.onclick = () => { ST.moveSel = ST.moveSel === b.dataset.id ? null : b.dataset.id; paintAdmin(); });
    $("teams").querySelectorAll("[data-to]").forEach(b => b.onclick = () => moveTo(ST.moveSel, b.dataset.to)); }
  const wait = people().filter(([id, p]) => p.started && !teamOf(id)).length;
  $("moveHelp").textContent = has ? (ST.moveSel ? "Choisissez l'équipe de destination, ou cliquez de nouveau sur le prénom pour annuler." : `Pour déplacer une personne, cliquez sur son prénom.${wait ? ` ${wait} personne(s) arrivée(s) après la formation : cliquez sur leur prénom dans « Sans équipe » pour les placer.` : ""}`) : "";
  paintParties(); paintSetup();
  const nsim = people().filter(([, p]) => p.sim).length; $("simCount").textContent = nsim ? nsim + " participant(s) fictif(s)." : ""; $("simDel").disabled = !nsim;
}
function teamsAdminHTML() {
  const ts = allTeams(), sel = ST.moveSel;
  const cnt = m => people().filter(([, p]) => p.started && modeOf(p) === m).length;
  if (!ts.length) return `<div class="empty">${people().length < 2 ? "Il faut au moins deux personnes dans la séance pour former des équipes." : `${cnt("presence")} personne(s) en présence et ${cnt("distance")} à distance. Choisissez la taille des équipes, puis cliquez sur « Former les équipes ». Les deux groupes ne sont jamais mélangés.`}</div>`;
  const card = (t, list, nm, col) => `<div class="tcard${sel && teamOf(sel) !== t && t ? " target" : ""}" style="--tc:${col}"><div class="th"><b>${esc(nm)}</b><span class="n">${list.length}</span></div>
    <ul>${list.map(([id, p]) => `<li><button type="button" class="mem${sel === id ? " sel" : ""}" data-id="${id}" aria-pressed="${sel === id}">${esc(p.prenom || "Sans prénom")}${p.sim ? ' <small>fictif</small>' : ""}</button></li>`).join("") || '<li class="note">Personne</li>'}</ul>
    ${sel && t && teamOf(sel) !== t ? `<button type="button" class="btn small" data-to="${t}">Déplacer ici${teamMode(t) && modeOf(ST.people[sel]) !== teamMode(t) ? ` (${MODE_NM[teamMode(t)].toLowerCase()})` : ""}</button>` : ""}</div>`;
  return ["presence", "distance"].map(m => {
    const mt = ts.filter(t => (teamMode(t) || "presence") === m), loose = people().filter(([id, p]) => !teamOf(id) && modeOf(p) === m);
    if (!mt.length && !loose.length) return "";
    return `<section class="tmode"><h3>${ico(m === "presence" ? "groups" : "device")}${MODE_NM[m]} <span class="n">${mt.reduce((a, t) => a + members(t).length, 0)} personne(s), ${mt.length} équipe(s)</span></h3>
      <div class="tgrid">${mt.map(t => card(t, members(t), "Équipe " + tName(t), TEAM[t].c)).join("")}${loose.length ? card(null, loose, "Sans équipe", "var(--muted)") : ""}</div></section>`;
  }).join("");
}
/* Formation des équipes : on répartit d'abord les fonctions les plus rares, puis chaque personne va dans l'équipe
   où sa fonction, son niveau de confiance et son niveau d'usage sont le moins représentés. */
async function formTeams(size) {
  const all = people().filter(([, p]) => p.started).map(([id, p]) => { const F = facets(p); return { id, mode: modeOf(p), prof: p.profil || "Autre", u: ZONE(F.usages), c: ZONE(F.croyances) }; });
  if (!all.length) { toast("Personne n’est encore arrivé : les équipes seront formées dès l’arrivée des personnes."); return; }
  const groups = ["presence", "distance"].map(m => all.filter(p => p.mode === m)).filter(g => g.length);
  // Nombre d'équipes par groupe, sans dépasser les couleurs disponibles
  let ks = groups.map(g => { let k = Math.max(1, Math.round(g.length / size)); while (g.length / k > size + 1) k++; return k; });
  while (ks.reduce((a, b) => a + b, 0) > C.TEAMS.length) { const i = ks.indexOf(Math.max(...ks)); ks[i]--; }
  const assign = {}, teamMode = {}, ids = []; let next = 0;
  groups.forEach((ppl, gi) => {
    const k = ks[gi], gids = C.TEAMS.slice(next, next + k).map(t => t.id); next += k;
    gids.forEach(t => { ids.push(t); teamMode[t] = ppl[0].mode; });
    const cap = Math.ceil(ppl.length / k), freq = {};
    ppl.forEach(p => { freq[p.prof] = (freq[p.prof] || 0) + 1; });
    ppl.sort((a, b) => freq[a.prof] - freq[b.prof] || Math.random() - 0.5);
    const teams = Object.fromEntries(gids.map(t => [t, []]));
    ppl.forEach(p => {
      let best = null, bestCost = Infinity;
      gids.forEach(t => { const m = teams[t]; if (m.length >= cap) return;
        const cost = m.length * 10 + m.filter(x => x.prof === p.prof).length * 6 + m.filter(x => x.c === p.c).length * 4 + m.filter(x => x.u === p.u).length * 3 + Math.random() * 0.5;
        if (cost < bestCost) { bestCost = cost; best = t; } });
      teams[best].push(p); assign[p.id] = best;
    });
  });
  ST.moveSel = null;
  await write(P(""), { teams: ids, assign: ST.store.DEL, teamMode: ST.store.DEL });
  await write(P(""), { assign, teamMode, formedAt: Date.now() });
  pubLast = ""; publish();
  const np = groups.find(g => g[0].mode === "presence"), nd = groups.find(g => g[0].mode === "distance");
  toast(ids.length + " équipes formées" + (np && nd ? ` : ${ks[0]} en présence, ${ks[1]} à distance.` : "."));
}
async function moveTo(id, t) { if (!id || !t) return; const p0 = ST.people[id]; if (teamMode(t) && modeOf(p0) !== teamMode(t)) await write(P("people/" + id), { mode: teamMode(t) }); await write(P(""), { assign: { [id]: t } }); ST.moveSel = null; pubLast = ""; publish(); const p = ST.people[id]; toast((p && p.prenom || "La personne") + " rejoint l'équipe " + tName(t) + "."); }

/* Ce que l'animation publie dans la séance : seulement des comptes, et la liste des prénoms par équipe. */
function pubData() {
  const done = people().map(([, p]) => p).filter(portraitDone), n = done.length;
  const roster = {}; Object.entries(ST.session.assign || {}).forEach(([id, t]) => { const p = ST.people[id]; if (p && TEAM[t]) (roster[t] = roster[t] || []).push(p.prenom || "Sans prénom"); });
  Object.values(roster).forEach(l => l.sort((a, b) => a.localeCompare(b, "fr")));
  const ex = pubExtra();
  if (n < MIN_GROUP) return { ready: false, n, roster, ...ex };
  const zones = Object.fromEntries(C.FACETS.map(f => [f.k, [0, 0, 0]]));
  const preocc = {}, worries = {}, kn = Object.fromEntries(C.RULES.map(r => [r.k, [0, 0, 0]])), aligned = Object.fromEntries(C.RULES.map(r => [r.k, 0]));
  done.forEach(p => {
    const F = facets(p); C.FACETS.forEach(f => { const z = ZONE(F[f.k]); if (z != null) zones[f.k][z]++; });
    if (p.preocc) preocc[p.preocc] = (preocc[p.preocc] || 0) + 1;
    Object.keys(p.worries || {}).forEach(w => { if (p.worries[w]) worries[w] = (worries[w] || 0) + 1; });
    C.RULES.forEach(r => { const kv = known(p, r); if (kv != null) kn[r.k][kv]++; const o = chosen(p, SIT[r.sit]); if (o && o.d >= 80) aligned[r.k]++; });
  });
  return { ready: true, n, zones, preocc, worries, known: kn, aligned, roster, ...ex };
}
let pubTimer = null, pubLast = "";
function publish() {
  if (!isOwner() || pubTimer) return;
  pubTimer = setTimeout(async () => { pubTimer = null; if (!ST.session || !isOwner()) return; const d = pubData(), j = JSON.stringify(d); if (j === pubLast) return; pubLast = j; await write(P(""), { pub: ST.store.DEL }); await write(P(""), { pub: d }); }, 900);
}
async function wipe() {
  try {
    const ids = await ST.store.list(P("people")); for (const id of ids) await ST.store.del(P("people/" + id));
    const eqs = await ST.store.list(P("equipes")); for (const id of eqs) await ST.store.del(P("equipes/" + id));
    await ST.store.del(P("")); ls.set("ep-admin-sessions", adminList().filter(x => x.code !== ST.code));
    toast("Les données de la séance ont été effacées."); location.hash = "animer";
  } catch (e) { console.warn(e); toast("L'effacement n'a pas fonctionné complètement. Réessayez."); }
}

/* ======================= Parties 2 et 3 : le jeu des cartes d'usage et l'assistant CAIA =======================
   Chaque équipe partage un document : sessions/CODE/equipes/ÉQUIPE. Tous les membres le lisent et l'écrivent,
   ce qui synchronise le plateau et la fiche CAIA sur leurs appareils. L'animation lit les documents de toutes les équipes. */
const J = window.JEU;
const jeuOpen = () => !!(ST.session && ST.session.jeu && ST.session.jeu.ouvert);
const etSiOpen = () => !!(ST.session && ST.session.jeu && ST.session.jeu.etSi);
const caiaOpen = () => !!(ST.session && ST.session.caia && ST.session.caia.ouvert);
const myTeam = () => teamOf(ST.me);
/* Sections du jeu que l'animation offre aux équipes (toutes offertes par défaut, sauf « Et si… ») */
const JSECTIONS = [["vote", "Vote éclair avant de placer"], ["defis", "Cartes défis"], ["vierges", "Cartes vierges (ajouter nos usages)"], ["pleniere", "Tâches pour la plénière"], ["tests", "Tests dans l’outil d’IAg"], ["criteres", "Nos critères"], ["feuille", "Feuille d’équipe"]];
const secOn = k => k === "plateau" ? true : k === "etsi" ? etSiOpen() : (((ST.session && ST.session.jeu) || {}).sections || {})[k] !== false;
const secSig = () => JSECTIONS.map(([k]) => secOn(k) ? 1 : 0).join("") + (etSiOpen() ? 1 : 0);
const TD = () => ST.tdoc || {};
const tcard = (id, d) => ((d || TD()).cartes || {})[id] || {};
const QN = q => q && J.QUADS[q] ? J.QUADS[q].nm : "";
const CARTE = Object.fromEntries(J.CARTES.map(c => [c.id, c]));
const DEFI = Object.fromEntries(J.DEFIS.map(d => [d.id, d]));
const RUB = Object.fromEntries(J.RUBRIQUES.map(r => [r.k, r]));
const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
function brand(t) { const b = document.querySelector(".brand b"); if (b && b.textContent !== t) b.textContent = t; }
/* ======================= Nouveautés : paquets de cartes, vote éclair, minuteur, avocat du diable, projection, galerie ======================= */

/* ---------- Paquets de cartes et cartes de la séance ---------- */
const CAT_CLS = ["cat0", "cat1", "cat2", "cat3", "cat4", "cat5"];
let deckSig = "";
const rawDeck = s => (s && s.deck && Array.isArray(s.deck.cartes)) ? s.deck : TPL.P.personnel;
function applyDeck(session) {
  const src = rawDeck(session), sig = JSON.stringify(src) + ctxSig;
  if (sig === deckSig) return false;
  deckSig = sig;
  const cats = []; src.cartes.forEach(c => { const k = String(c.cat || "USAGE").toUpperCase(); if (!cats.includes(k)) cats.push(k); });
  let vn = 0; const V = {};
  const cartes = src.cartes.map((c, i) => { const cat = String(c.cat || "USAGE").toUpperCase(); let v = null; if (c.v && String(c.v).trim()) { v = ++vn; V[v] = X(String(c.v).trim()); } return { id: String(c.id), n: i + 1, cat: X(cat), cls: CAT_CLS[cats.indexOf(cat) % CAT_CLS.length], t: X(c.t || ""), txt: X(c.txt || ""), v }; });
  J.CARTES.length = 0; J.CARTES.push(...cartes);
  Object.keys(J.VARIANTES).forEach(k => delete J.VARIANTES[k]); Object.assign(J.VARIANTES, V);
  J.DEFIS.length = 0; J.DEFIS.push(...(src.defis || []).map((d, i) => ({ id: String(d.id), n: i + 1, t: X(d.t || ""), txt: X(d.txt || ""), q: X(d.q || "") })));
  Object.keys(CARTE).forEach(k => delete CARTE[k]); J.CARTES.forEach(c => { CARTE[c.id] = c; });
  Object.keys(DEFI).forEach(k => delete DEFI[k]); J.DEFIS.forEach(d => { DEFI[d.id] = d; });
  return true;
}
const copyDeck = d => JSON.parse(JSON.stringify({ pack: d.pack || "", cartes: d.cartes || [], defis: d.defis || [] }));
function deckEditorHTML() {
  return `<details class="card wide" id="deckDet"><summary><h2>${ico("edit")}Les cartes du jeu</h2></summary>
    <p class="note">Choisissez un paquet adapté à votre public, puis modifiez, ajoutez ou retirez des cartes, des variantes « Et si… » et des défis. Vous pouvez écrire {outil}, {plateforme} ou {cadre} : ces mots seront remplacés par les termes de votre établissement. Préparez les cartes avant d’ouvrir le jeu : les cartes retirées disparaissent des plateaux.</p>
    <div class="row"><label class="f inl"><span>Paquet</span><select id="deckPack">${Object.entries(J.PAQUETS).map(([k, p]) => `<option value="${k}">${esc(p.nm)} (${p.cartes.length} cartes)</option>`).join("")}</select></label>
      <button class="btn ghost small" type="button" id="deckLoad">Charger ce paquet</button><button class="btn ghost small" type="button" id="deckEmpty">Partir d’un paquet vide</button><span style="flex:1"></span>
      <button class="btn ghost small" type="button" id="deckUndo">Annuler les modifications</button><button class="btn small" type="button" id="deckSave">${ico("check")}<span>Enregistrer pour la séance</span></button></div>
    <p class="note" id="deckMsg" role="status"></p>
    <div class="deckcols"><div id="deckEd"></div>
    <aside class="bank" aria-label="Banque de cartes"><h3 class="ch3">Banque de cartes</h3>
      <p class="note">Puisez des mises en situation dans tous les paquets et ajoutez-les à votre jeu. Pour créer une nouvelle catégorie, écrivez son nom ci-dessous : les cartes ajoutées la recevront.</p>
      <label class="f"><span>Catégorie des cartes ajoutées</span><input type="text" id="bankCat" list="deckCats" maxlength="40" placeholder="Vide : garder la catégorie d’origine"></label>
      <button class="btn ghost small" type="button" id="bankNew">+ Nouvelle carte dans cette catégorie</button>
      <div class="row"><label class="f inl"><span>Paquet</span><select id="bankPack"><option value="">Tous les paquets</option>${Object.entries(J.PAQUETS).map(([k, p]) => `<option value="${k}">${esc(p.nm)}</option>`).join("")}</select></label>
        <label class="f inl grow"><span>Chercher</span><input type="text" id="bankQ" placeholder="Mot-clé" autocomplete="off"></label></div>
      <div id="bankList"></div></aside></div></details>
    <section class="card wide" id="kitCard"><div class="row between"><h2>${ico("download")}Jouer sur table</h2></div>
      <p class="note">Téléchargez tout le jeu en Word, avec votre gabarit, pour le jouer sans appareil : les cartes recto verso (dans le bon ordre pour l’impression recto verso automatique), le plateau à quatre quadrants, les jetons, les cartes de vote éclair, la feuille d’équipe, la fiche CAIA à remplir et le guide d’animation. Le kit reprend les cartes de la séance, les termes de votre établissement et les durées du déroulement.</p>
      <div class="row"><label class="f inl"><span>Nombre d’équipes</span><input type="number" id="kitN" min="1" max="12" value="6"></label><span style="flex:1"></span><button class="btn" type="button" id="kitDl">${ico("download")}<span>Télécharger le kit (ZIP de 4 fichiers Word)</span></button></div></section>`;
}
function deckDraftFromSession() { const r = rawDeck(ST.session); ST.draft = copyDeck({ pack: (ST.session.deck && ST.session.deck.pack) || "personnel", cartes: r.cartes, defis: r.defis }); ST.draftDirty = false; }
function paintDeckEditor() {
  if (!ST.draft) deckDraftFromSession();
  const d = ST.draft, cats = [...new Set(d.cartes.map(c => c.cat).filter(Boolean))];
  $("deckPack").value = d.pack && J.PAQUETS[d.pack] ? d.pack : "personnel";
  $("deckEd").innerHTML = `<datalist id="deckCats">${cats.map(c => `<option value="${esc(c)}">`).join("")}</datalist>
    <h3 class="ch3">Cartes d’usage (${d.cartes.length})</h3><div class="ded">${d.cartes.map((c, i) => `<div class="dedrow"><span class="dedn">${i + 1}</span>
      <div class="dedf"><div class="row"><label class="f inl"><span>Catégorie</span><input type="text" list="deckCats" data-de="c|${i}|cat" value="${esc(c.cat || "")}" maxlength="40"></label><label class="f inl grow"><span>Titre</span><input type="text" data-de="c|${i}|t" value="${esc(c.t || "")}" maxlength="80"></label></div>
        <label class="f"><span>Situation</span><textarea rows="2" data-de="c|${i}|txt" maxlength="500">${esc(c.txt || "")}</textarea></label>
        <label class="f"><span>Variante « Et si… » (facultative, sans « Et si »)</span><input type="text" data-de="c|${i}|v" value="${esc(c.v || "")}" maxlength="300" placeholder="Par exemple : le document contenait des renseignements personnels?"></label></div>
      <div class="dedb"><button type="button" class="btn ghost small" data-demv="c|${i}|-1" ${i ? "" : "disabled"} aria-label="Monter la carte ${i + 1}">↑</button><button type="button" class="btn ghost small" data-demv="c|${i}|1" ${i < d.cartes.length - 1 ? "" : "disabled"} aria-label="Descendre la carte ${i + 1}">↓</button><button type="button" class="btn danger small" data-dedel="c|${i}" aria-label="Retirer la carte ${i + 1}">${ico("delete")}</button></div></div>`).join("")}</div>
    <button type="button" class="btn ghost small" data-deadd="c">+ Ajouter une carte</button>
    <h3 class="ch3">Cartes défis (${d.defis.length})</h3><div class="ded">${d.defis.map((x, i) => `<div class="dedrow"><span class="dedn">D${i + 1}</span>
      <div class="dedf"><label class="f"><span>Titre</span><input type="text" data-de="d|${i}|t" value="${esc(x.t || "")}" maxlength="80"></label>
        <label class="f"><span>Situation</span><textarea rows="2" data-de="d|${i}|txt" maxlength="600">${esc(x.txt || "")}</textarea></label>
        <label class="f"><span>Questions pour lancer la discussion</span><input type="text" data-de="d|${i}|q" value="${esc(x.q || "")}" maxlength="240"></label></div>
      <div class="dedb"><button type="button" class="btn danger small" data-dedel="d|${i}" aria-label="Retirer le défi ${i + 1}">${ico("delete")}</button></div></div>`).join("")}</div>
    <button type="button" class="btn ghost small" data-deadd="d">+ Ajouter un défi</button>`;
  paintBank();
}

/* Banque de cartes : toutes les mises en situation et tous les défis des paquets */
function bankItems() {
  const out = [];
  Object.entries(TPL.P).forEach(([pk, P0]) => {
    P0.cartes.forEach(c => out.push({ key: pk + ":" + c.id, type: "c", pk, cat: c.cat, t: c.t, txt: c.txt, v: c.v || "" }));
    (P0.defis || []).forEach(d => out.push({ key: pk + ":" + d.id, type: "d", pk, cat: "DÉFI", t: d.t, txt: d.txt, q: d.q || "" }));
  });
  return out;
}
function paintBank() {
  if (!$("bankList") || !ST.draft) return;
  const pk = $("bankPack").value, q = $("bankQ").value.trim().toLowerCase(), d = ST.draft;
  const used = new Set(d.cartes.map(c => c.src || "").concat(d.defis.map(x => x.src || "")).filter(Boolean));
  const usedT = new Set(d.cartes.map(c => (c.t || "").trim()).concat(d.defis.map(x => (x.t || "").trim())));
  const list = bankItems().filter(x => (!pk || x.pk === pk) && (!q || (x.t + " " + x.txt + " " + x.cat).toLowerCase().includes(q)));
  const groups = {}; list.forEach(x => { const g = J.PAQUETS[x.pk].nm + " | " + (x.type === "d" ? "Défis" : x.cat); (groups[g] = groups[g] || []).push(x); });
  setHTML($("bankList"), Object.entries(groups).map(([g, xs]) => `<h4 class="bankg">${esc(g)}</h4>${xs.map(x => { const has = used.has(x.key) || usedT.has(x.t.trim());
    return `<div class="banki${has ? " has" : ""}"><div><b>${esc(x.t)}</b><small>${esc(x.txt.length > 120 ? x.txt.slice(0, 118) + "…" : x.txt)}</small></div>
      <button type="button" class="btn ghost small" data-bank="${x.key}|${x.type}" ${has ? "disabled" : ""} aria-label="Ajouter ${esc(x.t)}">${has ? "Dans le jeu" : "+ Ajouter"}</button></div>`; }).join("")}`).join("") || `<p class="note">Aucune carte ne correspond.</p>`);
}
function bindDeckEditor() {
  $("deckDet").addEventListener("toggle", () => { if ($("deckDet").open) { if (!ST.draftDirty) deckDraftFromSession(); paintDeckEditor(); } });
  $("deckLoad").onclick = () => { const k = $("deckPack").value, pk = TPL.P[k]; ST.draft = copyDeck({ pack: k, cartes: pk.cartes, defis: pk.defis }); ST.draftDirty = true; paintDeckEditor(); $("deckMsg").textContent = "Paquet « " + J.PAQUETS[k].nm + " » chargé. Enregistrez pour l’offrir aux équipes."; };
  $("deckEmpty").onclick = () => { ST.draft = { pack: "", cartes: [], defis: [] }; ST.draftDirty = true; paintDeckEditor(); $("deckMsg").textContent = "Paquet vide : ajoutez des cartes de la banque ou écrivez les vôtres."; };
  $("bankPack").onchange = paintBank; $("bankQ").oninput = paintBank;
  const newId = (arr, pre) => pre + (Math.max(0, ...arr.map(c => +String(c.id).replace(/\D/g, "") || 0)) + 1);
  $("bankNew").onclick = () => { const cat = $("bankCat").value.trim().toUpperCase() || "NOUVELLE CATÉGORIE"; ST.draft.cartes.push({ id: newId(ST.draft.cartes, ""), cat, t: "", txt: "", v: "" }); ST.draftDirty = true; paintDeckEditor(); const ins = $("deckEd").querySelectorAll('[data-de$="|t"][data-de^="c|"]'); if (ins.length) ins[ins.length - 1].focus(); };
  $("bankList").addEventListener("click", e => {
    const b = e.target.closest("[data-bank]"); if (!b) return;
    const [pk, id, type] = b.dataset.bank.split(/[:|]/), x = bankItems().find(i => i.key === pk + ":" + id && i.type === type); if (!x) return;
    const cat = $("bankCat").value.trim().toUpperCase();
    if (type === "c") ST.draft.cartes.push({ id: newId(ST.draft.cartes, ""), cat: cat || x.cat, t: x.t, txt: x.txt, v: x.v, src: x.key });
    else ST.draft.defis.push({ id: newId(ST.draft.defis, "D"), t: x.t, txt: x.txt, q: x.q, src: x.key });
    ST.draftDirty = true; paintDeckEditor(); $("deckMsg").textContent = "« " + x.t + " » ajoutée" + (type === "c" ? " dans la catégorie " + (cat || x.cat) : " aux défis") + ". Enregistrez pour l’offrir aux équipes.";
  });
  $("deckUndo").onclick = () => { deckDraftFromSession(); paintDeckEditor(); $("deckMsg").textContent = "Modifications annulées."; };
  $("deckSave").onclick = async () => {
    const d = ST.draft; if (!d) return;
    d.cartes = d.cartes.filter(c => (c.t || "").trim() || (c.txt || "").trim()); d.defis = d.defis.filter(x => (x.t || "").trim() || (x.txt || "").trim());
    if (!d.cartes.length) { $("deckMsg").textContent = "Gardez au moins une carte."; return; }
    const placed = allTeams().some(t => Object.values(tdocOf(t).cartes || {}).some(c => c && c.q));
    await write(P(""), { deck: ST.store.DEL }); await write(P(""), { deck: d });
    ST.draftDirty = false; paintDeckEditor();
    $("deckMsg").textContent = "Cartes enregistrées : " + d.cartes.length + " cartes, " + d.defis.length + " défis." + (placed ? " Des équipes avaient déjà placé des cartes : vérifiez leurs plateaux." : "");
  };
  $("deckEd").addEventListener("input", e => { const t = e.target; if (!t.dataset.de) return; const [k, i, f] = t.dataset.de.split("|"); (k === "c" ? ST.draft.cartes : ST.draft.defis)[+i][f] = t.value; ST.draftDirty = true; });
  $("deckEd").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const d = ST.draft;
    if (b.dataset.deadd) { if (b.dataset.deadd === "c") { const n = Math.max(0, ...d.cartes.map(c => +c.id || 0)) + 1; d.cartes.push({ id: String(n), cat: (d.cartes[d.cartes.length - 1] || {}).cat || "USAGE", t: "", txt: "", v: "" }); } else { const n = Math.max(0, ...d.defis.map(x => +String(x.id).replace(/\D/g, "") || 0)) + 1; d.defis.push({ id: "D" + n, t: "", txt: "", q: "" }); } }
    else if (b.dataset.dedel) { const [k, i] = b.dataset.dedel.split("|"); (k === "c" ? d.cartes : d.defis).splice(+i, 1); }
    else if (b.dataset.demv) { const [, i, s] = b.dataset.demv.split("|"), a = d.cartes, j = +i + (+s); [a[+i], a[j]] = [a[j], a[+i]]; }
    else return;
    ST.draftDirty = true; paintDeckEditor();
  });
}

/* ---------- Vote éclair ---------- */
const teamSize = t => ((((ST.session || {}).pub || {}).roster || {})[t] || []).length || members(t).length || 0;
const votesOf = (id, d) => (((d || TD()).votes || {})[id]) || {};
const revealed = (id, d) => !!(((d || TD()).rev || {})[id]);
function voteSplit(id, d) { const V = Object.values(votesOf(id, d)).filter(v => v && v.q); return { n: V.length, qs: [...new Set(V.map(v => v.q))], V }; }
function voteHTML(id, c) {
  const V = votesOf(id), mine = V[ST.me], s = voteSplit(id), N = teamSize(myTeam());
  if (!revealed(id)) {
    return `<h3 class="jlab">Vote éclair</h3><p class="note">Chaque personne place d’abord la carte seule, en secret. Les votes se révèlent quand toute l’équipe a voté.</p>
      <div class="jqbtn">${J.QORDER.map(q => `<button type="button" class="${q}" data-jvote="${q}" aria-pressed="${!!(mine && mine.q === q)}">${esc(J.QUADS[q].nm)}</button>`).join("")}</div>
      <p class="note"><b>${s.n} sur ${N || "?"}</b> ont voté.${mine ? " Votre vote : « " + esc(QN(mine.q)) + " »." : ""}</p>
      <div class="row"><button type="button" class="btn small" data-jreveal ${s.n ? "" : "disabled"}>Révéler les votes</button><button type="button" class="linkbtn" data-jreveal>Placer sans voter</button></div>`;
  }
  if (!s.n) return "";
  const by = J.QORDER.filter(q => s.qs.includes(q)).map(q => `<span class="vchip ${q}"><b>${esc(J.QUADS[q].nm)}</b> ${s.V.filter(v => v.q === q).map(v => esc(v.nm || "?")).join(", ")}</span>`).join("");
  return `<div class="jvotes ${s.qs.length > 1 ? "dis" : "acc"}"><p><b>${s.qs.length > 1 ? "Désaccord au vote éclair" : "Accord au vote éclair"}</b> ${s.qs.length > 1 ? ": discutez avant de placer la carte." : ": tout le monde a choisi le même quadrant."}</p><div class="vchips">${by}</div></div>`;
}
function jVote(id, q) {
  const N = teamSize(myTeam());
  tw({ votes: { [id]: { [ST.me]: { q, nm: me().prenom || "" } } } });
  const n = Object.keys(votesOf(id)).length;
  if (N && n >= N) tw({ rev: { [id]: true } });
  paintJeu();
}

/* ---------- Minuteur partagé et « On a fini » ---------- */
const timerOf = () => (ST.session && ST.session.timer) || null;
function timerLeft(tm) { if (!tm) return 0; return tm.end ? Math.max(0, Math.round((tm.end - Date.now()) / 1000)) : Math.max(0, tm.left || 0); }
const mmss = s => Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
/* ---------- Déroulement : l'animation lance chaque étape. Lancer une étape ouvre l'activité, démarre le minuteur
   et conduit chaque personne participante au bon écran. ---------- */
const DEROULE = [
  { k: "portrait", p: 1, nm: "Mon portrait", min: 15, tab: "portrait", d: "Chaque personne remplit son portrait sur son appareil, seule.", table: "Tour de table : chaque personne dit en une phrase comment elle utilise l’IAg et ce qui la rend prudente.", anim: "Rappeler que le portrait est privé." },
  { k: "groupe", p: 1, nm: "Le groupe en miroir", min: 8, tab: "groupe", act: { showGroup: true }, d: "Le portrait du groupe s’affiche sur les appareils.", table: "On repère les points communs et les écarts dans le groupe.", anim: "Commenter deux ou trois tendances, sans viser personne." },
  { k: "equipes", nm: "Former les équipes", min: 3, tab: "equipe", form: true, d: "Chaque personne découvre son équipe.", table: "Les équipes s’installent à leur table, avec le kit.", anim: "Former les équipes (l’outil les forme au lancement s’il n’y en a pas encore)." },
  { k: "classer", p: 2, nm: "Classer les cartes", min: 20, tab: "jeu", jsub: "plateau", team: true, act: { jeu: { ouvert: true } }, d: "Vote éclair, discussion, puis la carte va dans un quadrant.", table: "À tour de rôle, une personne lit une carte. Vote éclair, discussion, puis la carte va dans un quadrant.", anim: "Circuler, relancer avec les trois critères." },
  { k: "etsi", p: 2, nm: "Et si…", min: 10, tab: "jeu", jsub: "plateau", team: true, act: { jeu: { ouvert: true, etSi: true } }, d: "Les équipes tournent les cartes « Et si… ».", table: "On retourne les cartes à variante : la carte reste ou bouge?", anim: "Annoncer le retournement des cartes." },
  { k: "defis", p: 2, nm: "Défis et cartes vierges", min: 10, tab: "jeu", jsub: "defis", team: true, act: { jeu: { ouvert: true, sections: { defis: true, vierges: true } } }, d: "Les équipes ouvrent des défis et ajoutent leurs usages.", table: "Défis pour les équipes rapides; chaque équipe ajoute deux usages de son travail.", anim: "Proposer un défi aux équipes qui ont fini." },
  { k: "choix", p: 2, nm: "Expliquer nos choix", min: 10, tab: "jeu", jsub: "choix", team: true, act: { jeu: { ouvert: true, sections: { pleniere: true, tests: true, criteres: true } } }, d: "Une tâche à éviter, une tâche à adopter, nos critères.", table: "L’équipe choisit une tâche à éviter et une à adopter, et note ses critères.", anim: "Annoncer la plénière dans cinq minutes." },
  { k: "pleniere", p: 2, nm: "Plénière", min: 10, tab: "jeu", jsub: "choix", team: true, proj: "heat", d: "Chaque équipe présente ses deux tâches; l’écran montre où chaque carte a été placée.", table: "Chaque équipe présente ses deux tâches en deux minutes.", anim: "Projeter la carte de chaleur, partir des cartes qui divisent." },
  { k: "diable", p: 2, nm: "Avocat du diable", min: 10, tab: "jeu", jsub: "plateau", team: true, diable: true, d: "Une équipe tirée au sort défend le quadrant opposé; le groupe vote.", table: "L’équipe tirée au sort défend le quadrant opposé pendant deux minutes; vote à main levée.", anim: "Tirer l’équipe au sort, ouvrir le vote." },
  { k: "caia", p: 3, nm: "Notre CAIA", min: 30, tab: "caia", team: true, act: { caia: { ouvert: true } }, d: "Chaque équipe remplit sa fiche CAIA avec l’assistant.", table: "Chaque équipe remplit la fiche CAIA à partir de l’usage marqué du jeton « Notre CAIA ».", anim: "Aider à préciser l’usage et les vérifications." },
  { k: "galerie", p: 3, nm: "Galerie des CAIA", min: 10, tab: "caia", csub: "gal", team: true, proj: "galerie", act: { caia: { ouvert: true, galerie: true } }, d: "On lit les CAIA des autres équipes, on commente et on vote.", table: "Fiches au mur, papillons « Je l’utiliserais pour… » et gommettes pour voter.", anim: "Annoncer les CAIA les plus adoptées." }
];
const DK = Object.fromEntries(DEROULE.map(s => [s.k, s]));
const steps = () => DEROULE.filter(s => !s.p || partOn(s.p));
const stepMin = s => { const m = (((ST.session || {}).durees) || {})[s.k]; return m > 0 ? m : s.min; };
const etapeOf = () => (ST.session && ST.session.etape && DK[ST.session.etape.k]) ? ST.session.etape : null;
/* Les personnes arrivées après la formation des équipes rejoignent la plus petite équipe de leur mode */
async function placeLate() {
  const ts = allTeams(); if (!ts.length) return 0;
  const late = people().filter(([id, p]) => p.started && !teamOf(id)); if (!late.length) return 0;
  const add = {}, cap = +($("tsize") || {}).value || 4, teams = ts.slice(), modes = {};
  const size = t => members(t).length + Object.values(add).filter(x => x === t).length;
  late.forEach(([id, p]) => {
    const m = modeOf(p), pool = teams.filter(t => (modes[t] || teamMode(t) || m) === m);
    let best = pool.slice().sort((a, b) => size(a) - size(b))[0];
    // Toutes les équipes de ce mode sont pleines : on ouvre une nouvelle équipe, s'il reste une couleur
    if (!best || size(best) >= cap) { const free = C.TEAMS.map(t => t.id).find(t => !teams.includes(t)); if (free) { teams.push(free); modes[free] = m; best = free; } else best = best || teams[0]; }
    add[id] = best;
  });
  const patch = { assign: add }; if (teams.length > ts.length) { patch.teams = teams; patch.teamMode = modes; }
  await write(P(""), patch); return late.length;
}
async function launchStep(k) {
  const s = DK[k]; if (!s) return;
  try {
    if (choixOpen()) { /* les personnes choisissent elles-mêmes leur équipe */ }
    else if ((s.form || s.team) && !allTeams().length) { if (people().some(([, p]) => p.started)) await formTeams(+($("tsize") || {}).value || 4); }
    else if (s.form || s.team) { const n = await placeLate(); if (n) toast(n + " personne(s) arrivée(s) en retard ajoutée(s) à une équipe."); }
  } catch (e) { console.warn(e); }
  const min = stepMin(s), id = rid(6), patch = { ...(s.act || {}), etape: { k, id, at: Date.now() }, timer: { id, label: s.nm, dur: min * 60, end: Date.now() + min * 60000, left: 0 } };
  if (s.act && s.act.showGroup && !(ST.session.pub || {}).ready) toast("Le portrait du groupe s’affichera dès que " + MIN_GROUP + " portraits seront terminés.");
  await write(P(""), { timer: ST.store.DEL }); await write(P(""), patch);
  if (s.diable && $("dvDraw")) $("dvDraw").click();
  if (s.proj) openProj(s.proj);
  toast("Étape lancée : " + s.nm + ".", 2500);
}
function timerAdminHTML() {
  return `<section class="card wide" id="admTimer"><div class="row between"><h2>${ico("play")}Déroulement de l’atelier</h2><span class="tbig" id="tmAdm">Aucune étape en cours</span></div>
    <p class="note">Lancez chaque étape au moment voulu : l’activité s’ouvre, le minuteur démarre sur tous les appareils et chaque personne est conduite au bon écran. Vous pouvez ajuster les durées.</p>
    <ol class="dsteps" id="tmSteps"></ol>
    <div class="row"><button class="btn small" type="button" id="tmNext">${ico("play")}<span>Lancer l’étape suivante</span></button><button class="btn ghost small" type="button" id="tmPause">Pause</button><button class="btn ghost small" type="button" id="tmPlus">+1 min</button><button class="btn ghost small" type="button" id="tmStop">Arrêter le minuteur</button></div>
    <div id="tmReady"></div>
    <details class="flat"><summary>Minuteur libre, sans changer d’écran</summary><div class="row"><label class="f inl grow"><span>Nom de l’étape</span><input type="text" id="tmLabel" maxlength="40" placeholder="Par exemple : Pause"></label><label class="f inl"><span>Minutes</span><input type="number" id="tmMin" min="1" max="120" value="10"></label><button class="btn ghost small" type="button" id="tmStart">Démarrer</button></div></details></section>`;
}
function bindTimer() {
  $("tmSteps").addEventListener("click", e => { const b = e.target.closest("[data-launch]"); if (b) { b.disabled = true; launchStep(b.dataset.launch).catch(err => { console.warn(err); toast("L’étape n’a pas pu être lancée."); }).finally(() => { b.disabled = false; }); } });
  $("tmSteps").addEventListener("change", e => { const i = e.target.closest("[data-dmin]"); if (i) write(P(""), { durees: { [i.dataset.dmin]: Math.max(1, Math.min(120, +i.value || DK[i.dataset.dmin].min)) } }); });
  $("tmNext").onclick = () => { const L = steps(), cur = etapeOf(), i = cur ? L.findIndex(s => s.k === cur.k) : -1, nx = L[i + 1]; if (nx) { $("tmNext").disabled = true; launchStep(nx.k).catch(err => { console.warn(err); toast("L’étape n’a pas pu être lancée."); }).finally(() => { $("tmNext").disabled = false; paintTimerAdmin(); }); } else toast("C’était la dernière étape."); };
  $("tmStart").onclick = () => { const min = Math.max(1, Math.min(120, +$("tmMin").value || 10)); write(P(""), { timer: { id: rid(6), label: $("tmLabel").value.trim() || "Minuteur", dur: min * 60, end: Date.now() + min * 60000, left: 0 } }); };
  $("tmPause").onclick = () => { const tm = timerOf(); if (!tm) return; if (tm.end) write(P(""), { timer: { end: null, left: timerLeft(tm) } }); else if (tm.left > 0) write(P(""), { timer: { end: Date.now() + tm.left * 1000 } }); };
  $("tmPlus").onclick = () => { const tm = timerOf(); if (!tm) return; if (tm.end) write(P(""), { timer: { end: tm.end + 60000 } }); else write(P(""), { timer: { left: (tm.left || 0) + 60 } }); };
  $("tmStop").onclick = () => write(P(""), { timer: ST.store.DEL });
}
function paintTimerAdmin() {
  if (!$("admTimer")) return;
  const tm = timerOf(), cur = etapeOf(), L = steps(), ci = cur ? L.findIndex(s => s.k === cur.k) : -1;
  const sh = L.map((s, i) => `<li class="${i === ci ? "cur" : i < ci ? "done" : ""}"><span class="dn">${i < ci ? "✓" : i + 1}</span><div class="dt"><b>${esc(s.nm)}</b><small>${esc(s.d)}</small></div>
    <label class="dmin"><input type="number" min="1" max="120" data-dmin="${s.k}" value="${stepMin(s)}" aria-label="Durée de l’étape ${esc(s.nm)}, en minutes"> min</label>
    <button type="button" class="btn small ${i === ci ? "" : "ghost"}" data-launch="${s.k}">${i === ci ? "Relancer" : "Lancer"}</button></li>`).join("");
  if (!focusedIn($("tmSteps"))) setHTML($("tmSteps"), sh);
  const nx = L[ci + 1]; $("tmNext").querySelector("span:last-child").textContent = nx ? "Lancer : " + nx.nm : "Dernière étape lancée"; $("tmNext").disabled = !nx;
  $("tmAdm").textContent = tm ? `${tm.label} : ${mmss(timerLeft(tm))}${tm.end ? "" : " (en pause)"}` : cur ? DK[cur.k].nm : "Aucune étape en cours";
  $("tmPause").textContent = tm && !tm.end ? "Reprendre" : "Pause";
  const ts = allTeams(), s = cur && DK[cur.k];
  let rh = "";
  if (s && !s.team && s.p === 1) { const ppl = people().map(([, p]) => p); rh = `<p><b>Portraits terminés : ${ppl.filter(portraitDone).length} sur ${ppl.length}.</b></p>`; }
  else if (tm && ts.length) { const ready = ts.filter(t => ((tdocOf(t).fini || {}).id) === tm.id);
    rh = `<p><b>Équipes prêtes : ${ready.length} sur ${ts.length}.</b></p><div class="chips">${ts.map(t => `<span class="chip${ready.includes(t) ? " on" : ""}"><span class="tdot" style="background:${TEAM[t].c}"></span>${esc(tName(t))}${ready.includes(t) ? " ✓" : ""}</span>`).join("")}</div>`; }
  const late = ts.length ? people().filter(([id, p]) => p.started && !teamOf(id)).length : 0;
  if (late) rh += `<p class="note">${late} personne(s) sans équipe : elles seront ajoutées à la plus petite équipe au prochain lancement d’étape.</p>`;
  setHTML($("tmReady"), rh);
}

/* ---------- Choix libre des équipes : chaque personne choisit son équipe (utile sans la partie 1) ---------- */
const choixOpen = () => !!(ST.session && ST.session.choixEq && ST.session.choixEq.ouvert);
const choixMax = () => ((ST.session && ST.session.choixEq) || {}).max || 6;
function choixSig() { return choixOpen() + ":" + allTeams().join(",") + ":" + JSON.stringify(((ST.session || {}).pub || {}).roster || {}) + ":" + (me().choixEquipe || "") + ":" + teamOf(ST.me); }
function choixTeamsHTML() {
  const roster = ((ST.session || {}).pub || {}).roster || {}, mine = teamOf(ST.me), want = me().choixEquipe, max = choixMax();
  const pending = want && want !== mine;
  return `<section class="card narrow" id="choixEq"><h2>${ico("group")}${mine ? "Changer d’équipe" : "Choisissez votre équipe"}</h2>
    <p class="note">${mine ? "Vous pouvez rejoindre une autre équipe tant que l’animation laisse le choix ouvert." : "Cliquez sur l’équipe que vous voulez rejoindre. Vous pourrez en changer tant que le choix reste ouvert."} Maximum ${max} personnes par équipe.</p>
    ${pending ? `<p class="choixwait" role="status">${ico("hourglass")}Demande envoyée pour l’équipe ${esc(tName(want))}. L’écran d’animation la confirme dans quelques secondes.</p>` : ""}
    <div class="choixgrid">${allTeams().map(t => { const m = roster[t] || [], full = m.length >= max && t !== mine, cur = t === mine;
      return `<button type="button" class="choixt${cur ? " cur" : ""}" data-choose="${t}" style="--tc:${TEAM[t].c}" ${full || cur ? "disabled" : ""} aria-pressed="${cur}">
        <span class="tdot" style="background:${TEAM[t].c}"></span><b>Équipe ${esc(tName(t))}</b><small>${cur ? "Votre équipe" : full ? "Complète" : m.length + " sur " + max}</small>
        <span class="choixm">${m.length ? m.map(esc).join(", ") : "Personne pour l’instant"}</span></button>`; }).join("")}</div></section>`;
}
function bindChoixOnce() {
  if (ST.choixBound) return; ST.choixBound = true;
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-choose]"); if (!b || b.disabled) return;
    savePerson({ choixEquipe: b.dataset.choose, choixAt: Date.now() }); ST.built = null; render();
  });
}
/* Côté animation : applique les choix des personnes (le navigateur de l'animation doit rester ouvert) */
async function applyChoix() {
  if (!isOwner() || !choixOpen() || ST.choixBusy) return;
  const done = ST.session.choixFait || {}, ts = allTeams(), max = choixMax(), add = {}, fait = {};
  const size = t => members(t).length + Object.values(add).filter(x => x === t).length - Object.keys(add).filter(id => teamOf(id) === t).length;
  people().forEach(([id, p]) => {
    const w = p.choixEquipe; if (!w || !ts.includes(w) || teamOf(id) === w || (done[id] || 0) >= (p.choixAt || 0)) return;
    if (size(w) >= max) { fait[id] = p.choixAt || Date.now(); return; }
    add[id] = w; fait[id] = p.choixAt || Date.now();
  });
  if (!Object.keys(fait).length) return;
  ST.choixBusy = true;
  try { await write(P(""), { assign: add, choixFait: fait }); } catch (e) { console.warn(e); } finally { setTimeout(() => { ST.choixBusy = false; }, 800); }
}
function choixAdminHTML() {
  return `<div class="choixadm" id="choixAdm"><h3 class="ch3">Ou laissez chaque personne choisir son équipe</h3>
    <p class="note">Utile surtout sans la partie 1. Les équipes s’affichent sur les appareils; chaque personne clique sur celle qu’elle veut rejoindre. Gardez cet écran ouvert : c’est lui qui confirme les choix.</p>
    <div class="row"><label class="f inl"><span>Nombre d’équipes</span><select id="chN">${[2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => n <= C.TEAMS.length).map(n => `<option ${n === 4 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="f inl"><span>Maximum par équipe</span><select id="chMax">${[3, 4, 5, 6, 7, 8].map(n => `<option ${n === 6 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <button class="btn" type="button" id="chOpen">${ico("group")}<span>Ouvrir le choix des équipes</span></button><button class="btn ghost" type="button" id="chClose" hidden>Fermer le choix</button></div>
    <p class="note" id="chMsg" role="status"></p></div>`;
}
function bindChoixAdmin() {
  $("chOpen").onclick = async () => {
    const n = +$("chN").value, max = +$("chMax").value, cur = allTeams();
    const ids = cur.length >= n ? cur : cur.concat(C.TEAMS.map(t => t.id).filter(t => !cur.includes(t)).slice(0, n - cur.length));
    await write(P(""), { teams: ids, teamMode: ST.store.DEL, choixEq: { ouvert: true, max } });
    toast("Choix des équipes ouvert : " + ids.length + " équipes.", 3000);
  };
  $("chClose").onclick = () => write(P(""), { choixEq: { ouvert: false } });
}
function paintChoixAdmin() {
  if (!$("choixAdm")) return;
  const open = choixOpen(); $("chOpen").hidden = open; $("chClose").hidden = !open;
  const sans = people().filter(([id, p]) => p.started && !teamOf(id)).length;
  $("chMsg").textContent = open ? "Choix ouvert (" + allTeams().length + " équipes, " + choixMax() + " personnes au plus)." + (sans ? " " + sans + " personne(s) n’ont pas encore choisi." : " Tout le monde a une équipe.") : "";
}

/* Pendant une étape d'équipe, les personnes qui arrivent sont placées automatiquement */
async function autoTeams() {
  if (!isOwner() || ST.autoBusy || choixOpen()) return;
  const et = etapeOf(), s = et && DK[et.k]; if (!s || !(s.team || s.form)) return;
  const waiting = people().filter(([id, p]) => p.started && !teamOf(id)); if (!waiting.length) return;
  ST.autoBusy = true;
  try { if (!allTeams().length) await formTeams(+($("tsize") || {}).value || 4); else { const n = await placeLate(); if (n) toast(n + " personne(s) arrivée(s) ajoutée(s) à une équipe.", 2500); } }
  catch (e) { console.warn(e); } finally { setTimeout(() => { ST.autoBusy = false; autoTeams(); }, 1500); }
}
/* Côté participant : une nouvelle étape conduit au bon écran, une seule fois */
function followStep() {
  const et = etapeOf(); if (!et || ST.etDone === et.id) return;
  const key = "ep-etape-" + ST.code + "-" + ST.me; if (ls.get(key, "") === et.id) { ST.etDone = et.id; return; }
  const s = DK[et.k], t = teamOf(ST.me); if (s.team && !t) return;
  ST.etDone = et.id; ls.set(key, et.id);
  const ph = "ep-phase-" + ST.code + "-" + ST.me, seen = ls.get(ph, {}); seen.jeu = seen.jeu || s.tab === "jeu"; seen.caia = seen.caia || s.tab === "caia"; ls.set(ph, seen);
  ST.tab = s.tab; if (s.jsub) ST.jsub = s.jsub; if (s.csub) ST.csub = s.csub; else if (s.tab === "caia") ST.csub = "fiche";
  if (s.tab === "portrait") ST.pst = null;
  ST.built = null; toast("Nouvelle étape : " + s.nm + ".", 4000); window.scrollTo(0, 0);
}

/* ---------- Barre commune à tous les appareils : minuteur, « On a fini », vote de l'avocat du diable ---------- */
function paintGlobal() {
  let g = $("gbar"); if (!g) { g = document.createElement("div"); g.id = "gbar"; g.className = "gbar"; g.setAttribute("aria-live", "polite"); document.body.appendChild(g); }
  if (!ST.session || !ST.code) { g.hidden = true; return; }
  const tm = timerOf(), t = ST.admin ? null : myTeam(), dv = ST.session.diable, parts = [];
  if (tm) {
    const left = timerLeft(tm), done = t && ((TD().fini || {}).id === tm.id);
    parts.push(`<div class="gtimer${left === 0 ? " out" : left < 60 ? " low" : ""}"><span class="gl">${esc(tm.label || "Étape")}</span><b data-gt>${left === 0 ? "Temps écoulé" : ""}</b>${tm.end ? "" : "<small>en pause</small>"}
      ${t && ST.tdoc ? `<button type="button" class="btn small ${done ? "ghost" : ""}" data-gfini="${done ? "0" : "1"}">${done ? "Nous avons fini ✓" : "On a fini"}</button>` : ""}</div>`);
  }
  if (dv && dv.phase === "vote" && !ST.admin && partOn(2)) {
    const mine = (me().dv || {}).id === dv.id ? me().dv.v : null, own = t === dv.team, c = jInfo(dv.card) || {};
    parts.push(`<div class="gdiable"><span class="gl">Avocat du diable</span><p>${own ? "Le groupe vote sur vos arguments." : `L’équipe ${esc(tName(dv.team))} vous a-t-elle convaincus que « ${esc(c.t || "")} » va dans « ${esc(QN(dv.to))} »?`}</p>
      ${own ? "" : `<div class="row">${[["oui", "Oui"], ["partie", "En partie"], ["non", "Non"]].map(([k, nm]) => `<button type="button" class="btn small ${mine === k ? "" : "ghost"}" data-gdv="${k}" aria-pressed="${mine === k}">${nm}</button>`).join("")}</div>`}</div>`);
  }
  const h = parts.join("");
  g.hidden = !h; document.body.classList.toggle("has-gbar", !!h);
  if (g.dataset.h !== h) { g.dataset.h = h; g.innerHTML = h; }
  const gt = g.querySelector("[data-gt]");
  if (gt && tm) { const left = timerLeft(tm), v = left === 0 ? "Temps écoulé" : mmss(left); if (gt.textContent !== v) gt.textContent = v; gt.setAttribute("aria-live", "off"); }
}
function bindGlobalOnce() {
  if (ST.globalBound) return; ST.globalBound = true;
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#gbar button"); if (!b) return;
    if (b.dataset.gfini) { const tm = timerOf(); if (!tm) return; tw({ fini: b.dataset.gfini === "1" ? { id: tm.id, at: Date.now(), by: me().prenom || "" } : ST.store.DEL }); paintGlobal(); if (b.dataset.gfini === "1") toast("L’animation sait que votre équipe a fini.", 2500); }
    if (b.dataset.gdv) { const dv = ST.session.diable; if (dv) { savePerson({ dv: { id: dv.id, v: b.dataset.gdv } }); paintGlobal(); } }
  });
  setInterval(() => { paintGlobal(); if (ST.admin && $("admTimer")) paintTimerAdmin(); if (ST.proj) paintProj(); }, 1000);
}

/* ---------- Défi « Avocat du diable » ---------- */
function diableAdminHTML() {
  return `<section class="card wide" id="admDiable"><div class="row between"><h2>${ico("balance")}Défi « Avocat du diable »</h2><div class="row"><button class="btn small" type="button" id="dvDraw">${ico("shuffle")}<span>Tirer au sort</span></button></div></div>
    <p class="note">Une équipe tirée au sort défend le quadrant opposé pour une carte qui divise le groupe. Elle prépare ses arguments sur son appareil, les présente, puis tout le groupe vote : a-t-elle convaincu?</p><div id="dvBox"></div></section>`;
}
function diableTally(dv) { const n = { oui: 0, partie: 0, non: 0 }; people().forEach(([, p]) => { if (p.dv && p.dv.id === dv.id && n[p.dv.v] != null) n[p.dv.v]++; }); return n; }
const diableArgs = dv => ((tdocOf(dv.team).diable || {})[dv.id] || {}).args || "";
function bindDiable() {
  $("dvDraw").onclick = () => {
    const S = synthData(), ts = allTeams().filter(t => J.CARTES.some(c => tcard(c.id, tdocOf(t)).q));
    if (!ts.length) { toast("Les équipes doivent d’abord placer des cartes."); return; }
    const team = pick(ts), rows = S.rows.filter(r => tcard(r.id, tdocOf(team)).q).sort((a, b) => (b.nbQ - a.nbQ) || Math.random() - 0.5);
    const top = rows.filter(r => r.nbQ === rows[0].nbQ), r = pick(top), from = tcard(r.id, tdocOf(team)).q;
    write(P(""), { diable: ST.store.DEL }).then(() => write(P(""), { diable: { id: rid(6), team, card: r.id, from, to: J.OPPOSE[from], phase: "prep", at: Date.now() } }));
  };
  $("dvBox").addEventListener("click", e => { const b = e.target.closest("[data-dvp]"); if (!b) return; const v = b.dataset.dvp; write(P(""), v === "clear" ? { diable: ST.store.DEL } : { diable: { phase: v } }); });
}
function paintDiable() {
  if (!$("dvBox")) return;
  const dv = ST.session.diable;
  if (!dv) { setHTML($("dvBox"), ""); return; }
  const c = jInfo(dv.card) || {}, n = diableTally(dv), tot = n.oui + n.partie + n.non;
  setHTML($("dvBox"), `<div class="dvcur"><p><b>Équipe ${esc(tName(dv.team))}</b> défend que <b>${esc(c.num || "")} : ${esc(c.t || "")}</b> va dans <b>« ${esc(QN(dv.to))} »</b> (elle l’avait placée dans « ${esc(QN(dv.from))} »).</p>
    <p class="note"><b>Arguments de l’équipe :</b> ${esc(diableArgs(dv)) || "en préparation…"}</p>
    ${dv.phase !== "prep" ? `<p><b>Vote du groupe (${tot}) :</b> oui ${n.oui}, en partie ${n.partie}, non ${n.non}</p>` : ""}
    <div class="row">${dv.phase === "prep" ? `<button class="btn small" type="button" data-dvp="vote">Ouvrir le vote du groupe</button>` : dv.phase === "vote" ? `<button class="btn small" type="button" data-dvp="done">Clore le vote</button>` : ""}<button class="btn ghost small" type="button" data-dvp="clear">Effacer</button></div></div>`);
}
function diableTeamHTML() {
  const dv = ST.session.diable; if (!dv || dv.team !== myTeam() || !partOn(2)) return "";
  const c = jInfo(dv.card) || {}, args = ((TD().diable || {})[dv.id] || {}).args || "";
  return `<section class="card jdiable"><h2>${ico("balance")}Avocat du diable : c’est votre tour!</h2>
    <p>Votre équipe défend que <b>${esc(c.num || "")} : ${esc(c.t || "")}</b> va dans <b>« ${esc(QN(dv.to))} »</b>, et non dans « ${esc(QN(dv.from))} », où vous l’aviez placée. Préparez deux ou trois arguments solides, puis présentez-les au groupe.</p>
    <label class="f"><span>Nos arguments</span><textarea data-jdiable="${dv.id}" rows="3" maxlength="800">${esc(args)}</textarea></label>${dv.phase !== "prep" ? `<p class="note">Le groupe vote sur vos arguments.</p>` : ""}</section>`;
}

/* ---------- Galerie des CAIA ---------- */
const galOpen = () => !!(ST.session && ST.session.caia && ST.session.caia.galerie) && caiaOpen();
function galAgg() {
  const votes = {}, com = {};
  people().forEach(([id, p]) => { const g = p.gal || {}, from = teamOf(id); if (g.vote && g.vote !== from) votes[g.vote] = (votes[g.vote] || 0) + 1;
    Object.entries(g.com || {}).forEach(([t, txt]) => { if (txt && String(txt).trim() && t !== from) (com[t] = com[t] || []).push({ txt: String(txt).trim().slice(0, 300), from: from ? "Équipe " + tName(from) : "" }); }); });
  return { votes, com };
}
function pubExtra() {
  const out = {};
  if (partOn(3) && caiaOpen()) {
    const caias = allTeams().filter(t => filled_(cf("nom", tdocOf(t)))).map(t => { const c = caiaData(tdocOf(t)); return { t, team: tName(t), col: TEAM[t].c, nom: c.f.nom || "", phrase: c.phrase || "", desc: lines(c.f.desc)[0] || "", md: skillMd(c) }; });
    out.caias = caias;
    if (galOpen()) out.gal = galAgg();
  }
  return out;
}
function galRetours(t) { const G = galAgg(), used = Object.keys(G.votes).length || Object.keys(G.com).length; if (!used) return null; return { votes: G.votes[t] || 0, com: G.com[t] || [] }; }
function galerieHTML() {
  const pub = ST.session.pub || {}, list = pub.caias || [], g = pub.gal || { votes: {}, com: {} }, mine = me().gal || {}, t = myTeam();
  if (!list.length) return `<div class="empty">${ico("hourglass")}<p>Les CAIA apparaîtront ici dès que les équipes les auront nommées.</p></div>`;
  return `<p class="note">Lisez les CAIA des autres équipes. Dites comment vous l’utiliseriez, puis votez pour celle que vous adopteriez. Un seul vote par personne.</p>
    <div class="gal">${list.map(x => { const own = x.t === t, cm = (g.com || {})[x.t] || [];
      return `<article class="galc" style="--tc:${x.col}"><header><span class="jm-n">Équipe ${esc(x.team)}${own ? " | Votre CAIA" : ""}</span><h3>${esc(x.nom)}</h3></header>
        <p>${esc(x.phrase || x.desc)}</p><details><summary>Lire les instructions</summary><pre class="cmd">${esc(x.md)}</pre></details>
        <p class="gvotes">${ico("check")} ${(g.votes || {})[x.t] || 0} vote(s)</p>
        ${own ? `<h4>Ce que les autres en disent</h4>${cm.length ? `<ul class="gcom">${cm.map(c => `<li>${esc(c.txt)} <small>${esc(c.from)}</small></li>`).join("")}</ul>` : `<p class="note">Pas encore de commentaire.</p>`}`
        : `<label class="f"><span>Je l’utiliserais pour…</span><textarea rows="2" maxlength="300" data-gcom="${x.t}">${esc((mine.com || {})[x.t] || "")}</textarea></label>
          <button type="button" class="btn small ${mine.vote === x.t ? "" : "ghost"}" data-gvote="${x.t}" aria-pressed="${mine.vote === x.t}">${mine.vote === x.t ? "Mon vote ✓" : "Je l’adopterais"}</button>
          ${cm.length ? `<details><summary>${cm.length} commentaire(s)</summary><ul class="gcom">${cm.map(c => `<li>${esc(c.txt)} <small>${esc(c.from)}</small></li>`).join("")}</ul></details>` : ""}`}</article>`; }).join("")}</div>`;
}

/* ---------- Écran de projection (animation) ---------- */
function projScore(r, n) { const tot = Object.values(r.n).reduce((a, b) => a + b, 0) || 1, mx = Math.max(...Object.values(r.n)); return r.nbQ * 10 + (1 - mx / tot) * 5 + (r.voteDis || 0); }
function projRows() { const S = synthData(); return S.rows.filter(r => Object.values(r.n).some(Boolean)).sort((a, b) => projScore(b) - projScore(a)); }
function openProj(mode) { ST.proj = { mode, i: 0 }; paintProj(); const o = $("proj"); if (o) o.focus(); }
function paintProj() {
  let o = $("proj");
  if (!ST.proj || !ST.admin) { if (o) o.remove(); return; }
  if (!o) { o = document.createElement("div"); o.id = "proj"; o.className = "proj"; o.tabIndex = -1; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Écran de projection"); document.body.appendChild(o); }
  const P0 = ST.proj, ts = allTeams(), QC = { Ev: "var(--qEv)", En: "var(--qEn)", G: "var(--qG)", Ad: "var(--qAd)" };
  const nav = `<nav class="pnav">${[["heat", "Carte de chaleur"], ["one", "Une carte à la fois"], ["diable", "Avocat du diable"], ["galerie", "Galerie des CAIA"]].map(([k, nm]) => `<button type="button" data-pm="${k}" aria-pressed="${P0.mode === k}">${nm}</button>`).join("")}
    <span style="flex:1"></span>${timerOf() ? `<span class="ptimer">${esc(timerOf().label)} : ${mmss(timerLeft(timerOf()))}</span>` : ""}<button type="button" data-pfs>Plein écran</button><button type="button" data-pclose>Fermer</button></nav>`;
  let body = "";
  if (P0.mode === "heat") {
    const rows = projRows(), N = ts.length || 1;
    body = `<h1>Où les équipes ont-elles placé chaque carte?</h1><p class="psub">${ts.length} équipe(s). Les cartes qui divisent le plus sont en haut.</p>
      <table class="pheat"><thead><tr><th>Carte</th>${J.QORDER.map(q => `<th style="color:${QC[q]}">${esc(J.QUADS[q].nm)}</th>`).join("")}<th>Ont bougé</th><th>Désaccords au vote</th></tr></thead><tbody>
      ${rows.map((r, k) => `<tr data-pgo="${k}"><td><b>${esc(r.num)}</b> ${esc(r.t)}</td>${J.QORDER.map(q => `<td class="hc" style="--qc:${QC[q]};--a:${(r.n[q] / N).toFixed(2)};${r.n[q] / N > 0.55 ? "color:#fff" : ""}">${r.n[q] || ""}</td>`).join("")}<td class="c">${r.v ? r.bouge : "s. o."}</td><td class="c">${r.voteDis || ""}</td></tr>`).join("")}</tbody></table>`;
  } else if (P0.mode === "one") {
    const rows = projRows(); if (!rows.length) body = `<h1>Aucune carte placée pour l’instant.</h1>`;
    else {
      P0.i = Math.max(0, Math.min(rows.length - 1, P0.i)); const r = rows[P0.i], i = jInfo(r.id) || {};
      const chips = q => r.det.filter(x => x.q === q).map(x => `<span class="pchip" style="background:${TEAM[x.t] ? TEAM[x.t].c : "#666"}">${esc(x.team)}${x.q0 ? ` <small>(de ${esc(J.QUADS[x.q0].court)})</small>` : ""}</span>`).join("");
      body = `<p class="psub">Carte ${P0.i + 1} sur ${rows.length}, les cartes qui divisent en premier</p><div class="pone"><div class="pcard ${i.cls || ""}"><span class="jm-n">${esc(i.num || r.num)} | ${esc(i.cat || "")}</span><h1>${esc(r.t)}</h1><p>${esc(i.txt || "")}</p>${i.v ? `<p class="pvar"><b>Et si…</b> ${esc(J.VARIANTES[i.v])}</p>` : ""}${i.q ? `<p class="pvar"><b>Questions :</b> ${esc(i.q)}</p>` : ""}</div>
        <div class="pboard">${J.QORDER.map(q => `<div class="pq ${q}"><h3>${esc(J.QUADS[q].nm)} <span>${r.n[q] || 0}</span></h3><div>${chips(q)}</div></div>`).join("")}</div></div>
        <div class="pfoot"><button type="button" data-pstep="-1" ${P0.i ? "" : "disabled"}>← Précédente</button><span>${r.voteDis ? r.voteDis + " équipe(s) en désaccord au vote éclair. " : ""}${r.v && r.bouge ? r.bouge + " équipe(s) ont déplacé la carte après la variante." : ""}</span><button type="button" data-pstep="1" ${P0.i < rows.length - 1 ? "" : "disabled"}>Suivante →</button></div>`;
    }
  } else if (P0.mode === "diable") {
    const dv = ST.session.diable;
    if (!dv) body = `<h1>Aucun avocat du diable en cours.</h1><p class="psub">Lancez-le dans la carte « Avocat du diable » de l’écran d’animation.</p>`;
    else { const c = jInfo(dv.card) || {}, n = diableTally(dv), tot = n.oui + n.partie + n.non || 1;
      body = `<p class="psub">Avocat du diable</p><h1>L’équipe ${esc(tName(dv.team))} défend que « ${esc(c.t || "")} » va dans « ${esc(QN(dv.to))} »</h1><p class="psub">et non dans « ${esc(QN(dv.from))} », où elle l’avait placée.</p>
        ${diableArgs(dv) ? `<blockquote class="pargs">${esc(diableArgs(dv))}</blockquote>` : ""}
        ${dv.phase !== "prep" ? `<div class="pvote">${[["oui", "Convaincus", "var(--qAd)"], ["partie", "En partie", "var(--qEn)"], ["non", "Pas convaincus", "var(--qEv)"]].map(([k, nm, col]) => `<div><b style="color:${col}">${n[k]}</b><span>${nm}</span><i style="width:${Math.round(n[k] / tot * 100)}%;background:${col}"></i></div>`).join("")}</div>` : `<p class="psub">Préparation des arguments…</p>`}`; }
  } else {
    const pub = ST.session.pub || {}, list = pub.caias || [], g = pub.gal || { votes: {}, com: {} };
    body = `<h1>Galerie des CAIA</h1><p class="psub">${list.length} CAIA. Les votes et les commentaires arrivent en direct.</p><div class="pgal">${list.slice().sort((a, b) => ((g.votes || {})[b.t] || 0) - ((g.votes || {})[a.t] || 0)).map(x => `<article style="--tc:${x.col}"><span class="jm-n">Équipe ${esc(x.team)}</span><h3>${esc(x.nom)}</h3><p>${esc(x.phrase || x.desc)}</p><p class="gvotes">${(g.votes || {})[x.t] || 0} vote(s) | ${((g.com || {})[x.t] || []).length} commentaire(s)</p>${((g.com || {})[x.t] || []).slice(0, 3).map(c => `<p class="pcom">« ${esc(c.txt)} »</p>`).join("")}</article>`).join("") || "<p>Aucune CAIA pour l’instant.</p>"}</div>`;
  }
  const h = nav + `<div class="pbody">${body}</div>`;
  if (o.dataset.h !== h) { o.dataset.h = h; o.innerHTML = h; }
}
function bindProjOnce() {
  if (ST.projBound) return; ST.projBound = true;
  document.addEventListener("click", e => {
    const o = $("proj"); if (!o || !o.contains(e.target)) return;
    const b = e.target.closest("button, tr[data-pgo]"); if (!b) return;
    if (b.dataset.pm) { ST.proj.mode = b.dataset.pm; ST.proj.i = 0; }
    else if (b.dataset.pgo) { ST.proj.mode = "one"; ST.proj.i = +b.dataset.pgo; }
    else if (b.dataset.pstep) ST.proj.i += +b.dataset.pstep;
    else if (b.hasAttribute("data-pfs")) { try { document.fullscreenElement ? document.exitFullscreen() : o.requestFullscreen(); } catch (err) {} return; }
    else if (b.hasAttribute("data-pclose")) { ST.proj = null; try { if (document.fullscreenElement) document.exitFullscreen(); } catch (err) {} }
    paintProj();
  });
  document.addEventListener("keydown", e => {
    if (!ST.proj) return;
    if (e.key === "Escape" && !document.fullscreenElement) { ST.proj = null; paintProj(); }
    if (ST.proj && ST.proj.mode === "one" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { ST.proj.i += e.key === "ArrowRight" ? 1 : -1; paintProj(); }
  });
}

applyDeck(null);

/* Abonnement au document de mon équipe (participant) */
function teamLoading() {
  if (!ST.tdocErr) return `<div class="loading">Connexion à la fiche de l’équipe…</div>`;
  const perm = /permission/.test(ST.tdocErr);
  return `<section class="card narrow"><h2>${ico("lock")}La fiche de l’équipe ne s’ouvre pas</h2>
    <p>${perm ? "Firebase refuse l’accès aux fiches d’équipe (permission-denied). La personne qui anime doit publier les règles du fichier firestore.rules dans la console Firebase (Firestore Database, onglet Règles, puis Publier), attendre une minute, puis vous pourrez réessayer." : "La connexion a échoué (" + esc(ST.tdocErr) + "). Vérifiez la connexion Internet."}</p>
    <button class="btn" type="button" onclick="location.reload()">Réessayer</button></section>`;
}
function ensureTeamSub() {
  const t = myTeam();
  if (!t || ST.tsub === ST.code + "/" + t) return;
  const key = ST.code + "/" + t; ST.tsub = key; ST.tdoc = null;
  ST.tdocErr = null;
  ST.store.onDoc(P("equipes/" + t), d => { if (ST.tsub !== key) return; ST.tdocErr = null; ST.tdoc = d || {}; render(); },
    e => { if (ST.tsub !== key) return; ST.tdocErr = (e && e.code) || "erreur"; ST.tsub = null; render(); });
}
/* Écriture dans le document d'équipe, avec mise à jour immédiate de l'écran */
function tw(patch, team) {
  const t = team || myTeam(); if (!t) return Promise.resolve();
  const by = (me().prenom || "Une personne");
  if (!team) ST.tdoc = deep(ST.tdoc || {}, patch);
  return write(P("equipes/" + t), { ...patch, maj: { by, at: Date.now() } });
}
const timers = {};
function twLater(key, patch, ms = 700) { clearTimeout(timers[key]); ST.tdoc = deep(ST.tdoc || {}, patch); timers[key] = setTimeout(() => tw(patch), ms); }
const focusedIn = el => el && document.activeElement && el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);

/* ---------- Les cartes ---------- */
function jIds(d) {
  d = d || TD();
  return J.CARTES.map(c => c.id).concat(J.DEFIS.filter(x => (d.defis || {})[x.id]).map(x => x.id)).concat(J.VIERGES);
}
function jInfo(id, d) {
  d = d || TD();
  if (CARTE[id]) { const c = CARTE[id]; return { id, type: "usage", num: "Carte " + (c.n || id), cat: c.cat, cls: c.cls, t: c.t, txt: c.txt, v: c.v }; }
  if (DEFI[id]) { const x = DEFI[id]; return { id, type: "defi", num: "Défi " + (x.n || id.slice(1)), cat: "DÉFI", cls: "defi", t: x.t, txt: x.txt, q: x.q, v: null }; }
  const v = (d.vierges || {})[id] || {};
  return { id, type: "vierge", num: "Notre usage " + id, cat: "CARTE VIERGE", cls: "vierge", t: v.t || ("Notre usage " + id), txt: v.ctx || "", v: null, vide: !v.t };
}
function jBadges(id, d) {
  const c = tcard(id, d), i = jInfo(id, d), b = [];
  if (i.v && !c.vu) b.push(`<span class="jb var">Et si… n° ${i.v}</span>`);
  if (secOn("vote")) { const s = voteSplit(id, d); if (!c.q && s.n && !revealed(id, d)) b.push(`<span class="jb">${s.n} vote(s)</span>`); if (revealed(id, d) && s.qs.length > 1) b.push(`<span class="jb dis">Désaccord</span>`); }
  if (c.et === "bouge") b.push(`<span class="jb bouge">Elle a bougé</span>`);
  if (c.et === "reste") b.push(`<span class="jb">Reste</span>`);
  const j = c.j || {};
  if (j.divise) b.push(`<span class="jb divise">Ça nous divise</span>`);
  if (j.passe || c.et === "passe") b.push(`<span class="jb">On passe</span>`);
  if (j.test1) b.push(`<span class="jb test">Test 1</span>`);
  if (j.test2) b.push(`<span class="jb test">Test 2</span>`);
  if (j.caia) b.push(`<span class="jb caia">Notre CAIA</span>`);
  return b.join("");
}
const jMini = id => { const i = jInfo(id); return `<div role="button" tabindex="0" class="jm ${i.cls}" draggable="true" data-jcard="${id}" aria-pressed="${ST.jsel === id}"><span class="jm-n">${esc(i.num)}</span><span class="jm-t">${esc(i.t)}</span><span class="jm-b">${jBadges(id)}</span></div>`; };

function jProgress(d) {
  d = d || TD();
  const ids = J.CARTES.map(c => c.id), placed = ids.filter(id => tcard(id, d).q).length;
  const withV = J.CARTES.filter(c => c.v), decided = withV.filter(c => tcard(c.id, d).et).length;
  const added = J.VIERGES.filter(v => ((d.vierges || {})[v] || {}).t && tcard(v, d).q).length;
  const ch = d.choix || {}, chosen = ["eviter", "adopter"].filter(k => (ch[k] || {}).carte).length;
  const crits = J.NOTIONS.reduce((a, n) => a + Object.values(((d.crit || {})[n.k]) || {}).filter(Boolean).length, 0);
  const defis = J.DEFIS.filter(x => (d.defis || {})[x.id]).length;
  return { placed, total: ids.length, decided, totalV: withV.length, added, chosen, crits, defis };
}

/* ---------- Onglet « Le jeu » ---------- */
const JSUBS = [["plateau", "Plateau", "cards"], ["defis", "Défis", "flag"], ["choix", "Expliquer nos choix", "forum"], ["feuille", "Feuille d’équipe", "note"]];
function renderJeu(tabsTop) {
  ensureTeamSub();
  brand("PARTIE 2 | Le jeu des cartes d’usage");
  const t = myTeam(); ST.jsub = ST.jsub || "plateau";
  const subOn = { plateau: true, defis: secOn("defis"), choix: secOn("pleniere") || secOn("tests") || secOn("criteres"), feuille: secOn("feuille") };
  if (!subOn[ST.jsub]) ST.jsub = "plateau";
  const sig = secSig();
  if (ST.lastSig && ST.lastSig !== sig) {
    const added = JSECTIONS.filter(([k], i) => ST.lastSig[i] === "0" && sig[i] === "1").map(([, nm]) => nm);
    if (ST.lastSig.slice(-1) === "0" && sig.slice(-1) === "1") added.unshift("Tourner les cartes « Et si… »");
    if (added.length) { ST.secNew = (ST.secNew || []).concat(added.filter(x => !(ST.secNew || []).includes(x))); clearTimeout(ST.secT);
      ST.secT = setTimeout(() => { const l = ST.secNew || []; ST.secNew = []; if (l.length) toast((l.length > 1 ? "Nouvelles sections offertes : " : "Nouvelle section offerte : ") + l.join(", ") + ".", 6000); }, 900); }
  }
  ST.lastSig = sig;
  const key = "j:" + ST.jsub + ":" + t + ":" + !!ST.tdoc + ":" + ST.tdocErr + ":" + sig;
  if (ST.built !== key) {
    ST.built = key;
    const col = TEAM[t] ? TEAM[t].c : "var(--plum)";
    const head = `<section class="jhead" style="--tc:${col}"><div><p class="kicker">Partie 2 | Équipe ${esc(tName(t))}</p><h1>Le jeu des cartes d’usage</h1>
      <p class="lead">On classe un usage dans un contexte précis, pas l’outil en général. Il n’y a pas de bonne réponse, seulement de bons arguments.</p></div>
      <p class="jsync note" id="jsync"></p></section>
      <nav class="jsubs" aria-label="Sections du jeu">${JSUBS.filter(([k]) => subOn[k]).map(([k, nm, ic]) => `<button type="button" data-jsub="${k}" aria-current="${ST.jsub === k ? "page" : "false"}">${ico(ic)}<span>${nm}</span></button>`).join("")}</nav><div id="jdiable"></div>`;
    let body = "";
    if (!ST.tdoc) body = teamLoading();
    else if (ST.jsub === "plateau") body = `<div id="jsteps" class="jsteps"></div>
      <div class="jgrid"><section class="jcol"><h2 class="jh">Cartes à classer</h2><div class="jpioche" id="jpioche" data-drop="pioche"></div></section>
        <section class="jcol"><h2 class="jh">Plateau</h2><div class="jboard" id="jboard">
          <div class="jaxe v" style="grid-row:1">Vigilance élevée</div><div class="jq Ev" data-q="Ev" style="grid-row:1;grid-column:2"></div><div class="jq En" data-q="En" style="grid-row:1;grid-column:3"></div>
          <div class="jaxe v" style="grid-row:2">Vigilance faible</div><div class="jq G" data-q="G" style="grid-row:2;grid-column:2"></div><div class="jq Ad" data-q="Ad" style="grid-row:2;grid-column:3"></div>
          <div class="jaxe h" style="grid-row:3;grid-column:2">Peu de valeur ajoutée</div><div class="jaxe h" style="grid-row:3;grid-column:3">Valeur ajoutée pour la tâche</div></div></section>
        <aside class="jcol jdet card" id="jdet" aria-live="polite"></aside></div>`;
    else if (ST.jsub === "defis") body = `<section class="card"><h2>${ico("flag")}Cartes défis</h2><p class="note">Vous avez fini avant les autres? Choisissez des cartes défis et décidez ensemble où les placer. Une fois ouvert, le défi s’ajoute à vos cartes à classer.</p><div class="jdefis" id="jdefis"></div></section>`;
    else if (ST.jsub === "choix") body = choixHTML();
    else body = `<section class="card"><div class="row between"><h2>${ico("note")}Feuille d’équipe</h2><button class="btn ghost small" type="button" id="jdlFeuille">${ico("download")}<span>Télécharger en Word</span></button></div>
      <p class="note">La feuille se remplit toute seule pendant la partie.</p><div class="jtable-wrap" id="jfeuille"></div>
      <p class="note">G = Gadget | Ad = À adopter | En = À encadrer | Év = À éviter | Test = testée dans ${esc(CTX.outil)}</p></section>`;
    $("main").innerHTML = tabsTop + `<div class="tabbody jeu-root">${head}${body}</div>`;
    bindTabs();
    $("main").querySelectorAll("[data-jsub]").forEach(b => b.onclick = () => { ST.jsub = b.dataset.jsub; ST.built = null; render(); window.scrollTo(0, 0); });
    if ($("jdlFeuille")) $("jdlFeuille").onclick = () => busy($("jdlFeuille"), "…", () => DOCS.feuilleEquipe(feuilleData(TD()), "Équipe " + tName(t), teamNames(t), ST.code));
  }
  paintJeu();
}
const teamNames = t => (((ST.session.pub || {}).roster || {})[t] || members(t).map(([, p]) => p.prenom || "")).filter(Boolean);
function paintJeu() {
  if (!ST.tdoc) return;
  const d = TD(), m = d.maj;
  if ($("jsync")) $("jsync").textContent = m && m.at ? `Synchronisé avec votre équipe. Dernière modification : ${m.by}, ${new Date(m.at).toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })}.` : "Synchronisé avec votre équipe.";
  if ($("jdiable") && !focusedIn($("jdiable"))) setHTML($("jdiable"), diableTeamHTML());
  if (ST.jsub === "plateau") paintPlateau();
  else if (ST.jsub === "defis") paintDefis();
  else if (ST.jsub === "choix") paintChoix();
  else paintFeuille();
}
function setHTML(el, h) { if (el && el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; return true; } return false; }

function paintPlateau() {
  const d = TD(), pr = jProgress(d);
  const st = [pr.placed >= pr.total, etSiOpen() && pr.decided >= pr.totalV, pr.added >= 2, pr.chosen >= 2];
  const cur = st.findIndex((x, i) => !x && [true, true, secOn("vierges"), secOn("pleniere")][i]);
  const stepOn = [true, true, secOn("vierges"), secOn("pleniere")];
  $("jsteps").style.gridTemplateColumns = `repeat(${stepOn.filter(Boolean).length}, minmax(0, 1fr))`;
  setHTML($("jsteps"), J.ETAPES.map((e, i) => !stepOn[i] ? "" : `<div class="jstep${st[i] ? " done" : ""}${i === cur ? " cur" : ""}"><span class="n">${st[i] ? "✓" : i + 1}</span><div><b>${esc(e.nm)}</b><small>${esc(e.k === "classer" && !secOn("vote") ? e.d.replace(/Avec le vote éclair[^.]*\. /, "") : e.d)}</small>
    ${i === 0 ? `<em>${pr.placed} sur ${pr.total} cartes placées</em>` : i === 1 ? `<em>${etSiOpen() ? pr.decided + " sur " + pr.totalV + " variantes décidées" : "L’animation vous indiquera quand tourner les cartes."}</em>` : i === 2 ? `<em>${pr.added} usage(s) ajouté(s)</em>` : `<em>${pr.chosen} sur 2 choisies</em>`}</div></div>`).join(""));
  const rest = jIds(d).filter(id => !tcard(id).q);
  const grp = [["Cartes d’usage", rest.filter(id => CARTE[id])]].concat(secOn("defis") ? [["Défis ouverts", rest.filter(id => DEFI[id])]] : []).concat(secOn("vierges") ? [["Nos usages (cartes vierges)", rest.filter(id => J.VIERGES.includes(id))]] : []);
  setHTML($("jpioche"), grp.filter(g => g[1].length || g[0] !== "Défis ouverts").map(([nm, l]) => `<div class="jgrp"><h3>${nm} <span>${l.length}</span></h3>${l.length ? l.map(jMini).join("") : '<p class="note">Toutes placées.</p>'}</div>`).join("") + `<p class="note">Glissez une carte sur le plateau, ou cliquez dessus puis choisissez un quadrant.</p>`);
  J.QORDER.forEach(q => {
    const Q = J.QUADS[q], ids = jIds(d).filter(id => tcard(id).q === q);
    setHTML(document.querySelector(`.jq[data-q="${q}"]`), `<div class="jq-h"><h3>${esc(Q.nm)}</h3><span>${ids.length}</span></div><p class="jq-a">${esc(Q.axe)}</p><p class="jq-d">${esc(Q.desc)}</p><div class="jq-z">${ids.map(jMini).join("")}</div>${ST.jsel ? `<button type="button" class="jq-place" data-jplace="${q}">Placer ici</button>` : ""}`);
  });
  paintDetail();
}
function paintDetail() {
  const el = $("jdet"); if (!el) return;
  if (focusedIn(el)) { ST.detDirty = true; return; }
  ST.detDirty = false;
  const id = ST.jsel;
  if (!id) { setHTML(el, `<h2>Carte sélectionnée</h2><p class="note">Cliquez sur une carte pour la lire en entier, la placer, tourner sa variante « Et si… », ajouter des jetons et noter le critère qui a décidé.</p>`); return; }
  const i = jInfo(id), c = tcard(id), j = c.j || {};
  let h = `<h2>Carte sélectionnée</h2><div class="jbig ${i.cls}"><span class="jm-n">${esc(i.num)} | ${esc(i.cat)}</span>`;
  if (i.type === "vierge") {
    const v = (TD().vierges || {})[id] || {};
    h += `<label class="f"><span>Usage</span><input type="text" data-jv="t" value="${esc(v.t || "")}" maxlength="90" placeholder="Un usage tiré de votre travail"></label>
      <label class="f"><span>Contexte (qui, pour quoi)</span><textarea data-jv="ctx" rows="3" maxlength="300">${esc(v.ctx || "")}</textarea></label>`;
  } else {
    h += `<h3>${esc(i.t)}</h3><p>${esc(i.txt)}</p>${i.q ? `<p class="jq-q"><b>Questions :</b> ${esc(i.q)}</p>` : ""}`;
  }
  h += `</div>`;
  const vOn = secOn("vote") && !(i.type === "vierge" && i.vide);
  if (vOn && !c.q && !revealed(id)) h += voteHTML(id, c);
  else {
    if (vOn) h += voteHTML(id, c);
    h += `<h3 class="jlab">${c.q ? "Quadrant : " + esc(QN(c.q)) : "Placer la carte"}</h3><div class="jqbtn">${J.QORDER.map(q => `<button type="button" class="${q}" data-jplace="${q}" aria-pressed="${c.q === q}">${esc(J.QUADS[q].nm)}</button>`).join("")}</div>`;
    if (c.q) h += `<button type="button" class="btn ghost small" data-jretirer>Remettre dans les cartes à classer</button>`;
  }
  if (i.v) {
    h += `<h3 class="jlab">Variante « Et si… » n° ${i.v}</h3>`;
    if (!c.vu) h += !etSiOpen() ? `<p class="note">${ico("hourglass")} L’animation vous invitera à tourner les cartes « Et si… ». Placez d’abord la carte.</p>`
      : c.q ? `<button type="button" class="btn small" data-jetsi>${ico("cards")}<span>Tourner la carte</span></button>` : `<p class="note">Placez d’abord la carte : la variante se révèle ensuite.</p>`;
    else {
      const s = c.et === "bouge" ? `Elle a bougé : de « ${QN(c.q0)} » à « ${QN(c.q)} ».` : c.et === "reste" ? `Elle reste dans « ${QN(c.q)} ».` : c.et === "passe" ? "On passe." : "Décision à prendre.";
      h += `<div class="jvar"><p><b>Et si…</b> ${esc(J.VARIANTES[i.v])}</p><p class="jvar-s">${esc(s)}</p><button type="button" class="btn ghost small" data-jetsi>Revoir la décision</button></div>`;
    }
  }
  h += `<h3 class="jlab">Jetons</h3><div class="jjet">${J.JETONS.map(x => `<label class="check"><input type="checkbox" data-jjeton="${x.k}"${j[x.k] ? " checked" : ""}><span>${esc(x.nm)}</span></label>`).join("")}</div>
    <label class="f"><span>Critère qui a décidé</span><textarea data-jwhy rows="3" maxlength="400" placeholder="Par exemple : des données personnelles sont en jeu">${esc(c.why || "")}</textarea></label>`;
  setHTML(el, h);
}
function jSelect(id) { ST.jsel = ST.jsel === id ? null : id; paintPlateau(); const n = document.querySelector(`.jm[data-jcard="${CSS.escape(id)}"]`); if (n && ST.jsel) n.focus(); }
function jPlace(id, q) {
  const c = tcard(id);
  if (c.q === q) return;
  const patch = { q: q || ST.store.DEL };
  if (c.vu && c.et !== "passe" && q) patch.et = q === c.q0 ? "reste" : "bouge";
  tw({ cartes: { [id]: patch } });
  if (q && !ST.jsel) ST.jsel = id;
  paintJeu();
  toast(jInfo(id).num + (q ? " placée dans « " + QN(q) + " »." : " remise dans les cartes à classer."), 1800);
}
function jEtSi(id) {
  const i = jInfo(id), c = tcard(id);
  if (!c.vu) tw({ cartes: { [id]: { vu: true, q0: c.q } } });
  const q0 = c.vu ? c.q0 : c.q;
  let dlg = $("jdlg");
  if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "jdlg"; dlg.className = "jdlg"; document.body.appendChild(dlg); }
  dlg.innerHTML = `<div class="jdlg-in"><p class="kicker">Et si… n° ${i.v}</p><p class="note">${esc(i.num)} : ${esc(i.t)}</p>
    <p class="jdlg-v"><b>Et si…</b> ${esc(J.VARIANTES[i.v])}</p><p><b>La carte reste dans son quadrant (« ${esc(QN(q0))} ») ou se déplace?</b></p>
    <div class="jqbtn">${J.QORDER.map(q => `<button type="button" class="${q}" data-jdq="${q}">${q === q0 ? "Elle reste : " : "Vers "}${esc(J.QUADS[q].nm)}</button>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn ghost small" data-jdq="passe">On passe</button><button type="button" class="btn ghost small" data-jdq="later">Décider plus tard</button></div></div>`;
  dlg.querySelectorAll("[data-jdq]").forEach(b => b.onclick = () => {
    const v = b.dataset.jdq;
    if (v === "passe") tw({ cartes: { [id]: { et: "passe" } } });
    else if (v !== "later") tw({ cartes: { [id]: { q: v, q0, et: v === q0 ? "reste" : "bouge" } } });
    dlg.close(); paintJeu();
  });
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}

/* Défis */
function paintDefis() {
  const d = TD();
  setHTML($("jdefis"), J.DEFIS.map((x, k) => (d.defis || {})[x.id]
    ? `<div class="jdefi open"><span class="jm-n">Défi ${k + 1}</span><h3>${esc(x.t)}</h3><p>${esc(x.txt)}</p><p class="jq-q"><b>Questions :</b> ${esc(x.q)}</p>
       <button type="button" class="btn small" data-jgo="${x.id}">${tcard(x.id).q ? "Voir sur le plateau (« " + esc(QN(tcard(x.id).q)) + " »)" : "Placer ce défi"}</button></div>`
    : `<button type="button" class="jdefi" data-jdefi="${x.id}"><b>DÉFI</b><span>Un cas difficile à placer</span><small>Défi ${k + 1} | Ouvrir</small></button>`).join(""));
}

/* Expliquer nos choix : tâches pour la plénière, tests dans l'outil d'IAg, critères */
function choixHTML() {
  const opts = `<option value="">Choisir une carte…</option>` + jIds().map(id => { const i = jInfo(id); return `<option value="${id}">${esc(i.num)} : ${esc(i.t)}</option>`; }).join("");
  const task = (k, nm, q) => `<div class="jtask ${k}"><h3>${nm}</h3><p class="note">Le quadrant attendu : « ${q} ». Pourquoi?</p>
    <label class="f"><span>Carte</span><select data-jch="${k}.carte">${opts}</select></label>
    <label class="f"><span>Pourquoi</span><textarea data-jch="${k}.pourquoi" rows="3" maxlength="500"></textarea></label></div>`;
  const s1 = `<section class="card"><h2>${ico("forum")}Pour la plénière</h2><p class="note">Préparez une tâche à éviter et une tâche à adopter, avec vos raisons (2 minutes par équipe). La tâche à adopter pourra devenir votre CAIA à la partie 3.</p>
      <div class="jtasks">${task("eviter", "Tâche à éviter", "À éviter")}${task("adopter", "Tâche à adopter", "À adopter")}</div></section>`;
  const s2 = `<section class="card"><h2>${ico("science")}Notes : tests dans l’outil d’IAg</h2><p class="note">Vous avez fini avant les autres? Testez une ou deux cartes dans ${esc(CTX.outil)}, avec des exemples fictifs, puis posez les jetons « Test 1 » et « Test 2 ».</p>
      <div class="jtests">${["t1", "t2"].map((t, n) => `<div><h3>Test ${n + 1}</h3>${J.TESTS.map(f => f.short ? `<label class="f"><span>${esc(f.nm)}</span><select data-jte="${t}.${f.k}"><option value="">Choisir…</option>${jIds().map(id => `<option value="${id}">${esc(jInfo(id).num)}</option>`).join("")}</select></label>` : `<label class="f"><span>${esc(f.nm)}</span><textarea data-jte="${t}.${f.k}" rows="2" maxlength="600"></textarea></label>`).join("")}</div>`).join("")}</div></section>`;
  const s3 = `<section class="card"><h2>${ico("balance")}Nos critères</h2><p class="note">Quels critères ont guidé vos décisions? Un critère par note, dans la bonne colonne. Ils seront regroupés avec ceux des autres équipes.</p>
      <div class="jcrits">${J.NOTIONS.map(n => `<div class="jcrit ${n.k}"><h3>${esc(n.nm)}</h3><p class="note">${esc(n.q)}</p><ul id="jc-${n.k}"></ul>
        <form data-jcrit="${n.k}" class="row"><label class="sr-only" for="jci-${n.k}">Nouveau critère : ${esc(n.nm)}</label><input type="text" id="jci-${n.k}" maxlength="140" placeholder="Un critère"><button class="btn small" type="submit">Ajouter</button></form></div>`).join("")}</div></section>`;
  return [secOn("pleniere") && s1, secOn("tests") && s2, secOn("criteres") && s3].filter(Boolean).join("");
}
function paintChoix() {
  const d = TD();
  $("main").querySelectorAll("[data-jch]").forEach(el => { if (el === document.activeElement) return; const [k, f] = el.dataset.jch.split("."); const v = ((d.choix || {})[k] || {})[f] || ""; if (el.value !== v) el.value = v; });
  $("main").querySelectorAll("[data-jte]").forEach(el => { if (el === document.activeElement) return; const [k, f] = el.dataset.jte.split("."); const v = ((d.tests || {})[k] || {})[f] || ""; if (el.value !== v) el.value = v; });
  J.NOTIONS.forEach(n => { const items = Object.entries(((d.crit || {})[n.k]) || {}).filter(([, v]) => v).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    setHTML($("jc-" + n.k), items.map(([id, v]) => `<li>${esc(v.t)}<button type="button" data-jcdel="${n.k}.${id}" aria-label="Supprimer ce critère">${ico("close")}</button></li>`).join("") || `<li class="vide">Aucun critère pour l’instant.</li>`); });
}

/* Feuille d'équipe : calculée à partir du plateau */
function feuilleData(d) {
  return jIds(d).filter(id => !J.VIERGES.includes(id) || ((d.vierges || {})[id] || {}).t || tcard(id, d).q).map(id => {
    const i = jInfo(id, d), c = tcard(id, d), j = c.j || {};
    return { id, num: i.type === "usage" ? String(CARTE[id].n) : i.type === "defi" ? "D" + DEFI[id].n : id, t: i.t, ctx: i.type === "vierge" ? i.txt : "", q1: c.vu ? c.q0 : c.q, q: c.q, v: i.v, et: c.et || "",
      tests: [j.test1 ? "1" : "", j.test2 ? "2" : ""].filter(Boolean).join(", "), divise: !!j.divise, passe: !!(j.passe || c.et === "passe"), caia: !!j.caia, why: c.why || "" };
  });
}
function paintFeuille() {
  const L = feuilleData(TD());
  const rows = L.map(l => `<tr><td><b>${esc(l.num)}</b></td><td>${esc(l.t)}</td>${["G", "Ad", "En", "Ev"].map(q => `<td class="c">${l.q1 === q ? "X" : ""}</td>`).join("")}
    ${l.v ? `<td class="c">${l.et === "reste" ? "X" : ""}</td><td>${l.et === "bouge" ? esc(QN(l.q)) : ""}</td><td class="c">${l.et === "passe" ? "X" : ""}</td>` : `<td class="na" colspan="3">pas de variante</td>`}
    <td class="c">${esc(l.tests)}</td><td>${esc([l.divise ? "Ça nous divise" : "", l.caia ? "Notre CAIA" : ""].filter(Boolean).join(", "))}</td><td>${esc(l.why)}</td></tr>`).join("");
  setHTML($("jfeuille"), `<table class="jtable"><thead><tr><th rowspan="2">N°</th><th rowspan="2">Usage</th><th colspan="4">Quadrant choisi</th><th colspan="3">Après la variante « Et si… »</th><th rowspan="2">Test</th><th rowspan="2">Jetons</th><th rowspan="2">Critère qui a décidé</th></tr>
    <tr><th>G</th><th>Ad</th><th>En</th><th>Év</th><th>Reste</th><th>Déplacée vers</th><th>On passe</th></tr></thead><tbody>${rows}</tbody></table>`);
}

/* Écouteurs du jeu (une seule fois, par délégation) */
function bindJeuOnce() {
  if (ST.jeuBound) return; ST.jeuBound = true;
  const root = () => document.querySelector(".jeu-root");
  document.addEventListener("click", e => {
    if (!root() || !root().contains(e.target)) return;
    const card = e.target.closest("[data-jcard]"); if (card) { jSelect(card.dataset.jcard); return; }
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.jvote) { if (ST.jsel) jVote(ST.jsel, b.dataset.jvote); return; }
    if (b.hasAttribute("data-jreveal")) { if (ST.jsel) { tw({ rev: { [ST.jsel]: true } }); paintJeu(); } return; }
    if (b.dataset.jplace) { if (ST.jsel) jPlace(ST.jsel, b.dataset.jplace); return; }
    if (b.hasAttribute("data-jretirer")) { jPlace(ST.jsel, null); return; }
    if (b.hasAttribute("data-jetsi")) { jEtSi(ST.jsel); return; }
    if (b.dataset.jdefi) { tw({ defis: { [b.dataset.jdefi]: true } }); paintJeu(); toast("Défi ouvert. Il s’ajoute à vos cartes à classer.", 2200); return; }
    if (b.dataset.jgo) { ST.jsel = b.dataset.jgo; ST.jsub = "plateau"; ST.built = null; render(); return; }
    if (b.dataset.jcdel) { const [k, id] = b.dataset.jcdel.split("."); tw({ crit: { [k]: { [id]: ST.store.DEL } } }); paintJeu(); return; }
  });
  document.addEventListener("keydown", e => {
    const card = e.target.closest && e.target.closest("[data-jcard]");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); jSelect(card.dataset.jcard); }
    if (e.key === "Escape" && ST.jsel && root() && !$("jdlg")?.open) { ST.jsel = null; paintPlateau(); }
  });
  document.addEventListener("change", e => {
    if (!root() || !root().contains(e.target)) return;
    const t = e.target;
    if (t.dataset.jjeton && ST.jsel) { tw({ cartes: { [ST.jsel]: { j: { [t.dataset.jjeton]: t.checked } } } }); paintPlateau(); }
    if (t.tagName === "SELECT" && t.dataset.jch) { const [k, f] = t.dataset.jch.split("."); tw({ choix: { [k]: { [f]: t.value } } }); }
    if (t.tagName === "SELECT" && t.dataset.jte) { const [k, f] = t.dataset.jte.split("."); tw({ tests: { [k]: { [f]: t.value } } }); }
  });
  document.addEventListener("input", e => {
    if (!root() || !root().contains(e.target)) return;
    const t = e.target;
    if (t.dataset.jdiable) twLater("diable", { diable: { [t.dataset.jdiable]: { args: t.value } } });
    if (t.hasAttribute("data-jwhy") && ST.jsel) twLater("why" + ST.jsel, { cartes: { [ST.jsel]: { why: t.value } } });
    if (t.dataset.jv && ST.jsel) { twLater("v" + ST.jsel + t.dataset.jv, { vierges: { [ST.jsel]: { [t.dataset.jv]: t.value } } }); if (t.dataset.jv === "t") document.querySelectorAll(`.jm[data-jcard="${ST.jsel}"] .jm-t`).forEach(x => x.textContent = t.value || "Notre usage " + ST.jsel); }
    if (t.tagName === "TEXTAREA" && t.dataset.jch) { const [k, f] = t.dataset.jch.split("."); twLater("ch" + k + f, { choix: { [k]: { [f]: t.value } } }); }
    if (t.tagName === "TEXTAREA" && t.dataset.jte) { const [k, f] = t.dataset.jte.split("."); twLater("te" + k + f, { tests: { [k]: { [f]: t.value } } }); }
  });
  document.addEventListener("focusout", e => { if (root() && ST.detDirty && !focusedIn($("jdet"))) setTimeout(() => { if (!focusedIn($("jdet"))) paintDetail(); }, 50); });
  document.addEventListener("submit", e => {
    const f = e.target; if (!f.dataset || !f.dataset.jcrit) return;
    e.preventDefault(); const inp = f.querySelector("input"), v = inp.value.trim(); if (!v) return;
    tw({ crit: { [f.dataset.jcrit]: { [rid(8)]: { t: v.slice(0, 140), at: Date.now() } } } }); inp.value = ""; paintJeu(); inp.focus();
  });
  /* Glisser-déposer */
  document.addEventListener("dragstart", e => { const m = e.target.closest && e.target.closest("[data-jcard]"); if (m) { e.dataTransfer.setData("text/plain", m.dataset.jcard); e.dataTransfer.effectAllowed = "move"; } });
  const zone = e => e.target.closest && e.target.closest(".jq, [data-drop='pioche']");
  document.addEventListener("dragover", e => { const z = zone(e); if (!z) return; e.preventDefault(); document.querySelectorAll(".jover").forEach(x => x !== z && x.classList.remove("jover")); z.classList.add("jover"); });
  document.addEventListener("dragleave", e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove("jover"); });
  document.addEventListener("drop", e => { const z = zone(e); if (!z) return; e.preventDefault(); z.classList.remove("jover"); const id = e.dataTransfer.getData("text/plain"); if (!id || !jInfo(id)) return; ST.jsel = id; jPlace(id, z.dataset.q || null); });
}

/* ======================= Partie 3 : l'assistant CAIA ======================= */
const CA = d => (d || TD()).caia || {};
const cf = (k, d) => (CA(d).f || {})[k] || "";
const CSTEPS = ["usage", ...J.RUBRIQUES.map(r => r.k), "verifier", "exporter"];
const cstepName = k => k === "usage" ? "Point de départ" : k === "verifier" ? "Vérifier" : k === "exporter" ? "Partager et exporter" : RUB[k].n + ". " + RUB[k].nm;
function caiaProgress(d) {
  const filled = J.RUBRIQUES.filter(r => filled_(cf(r.k, d))).length;
  const ess = J.ESSENTIEL.map(x => x.f.every(k => filled_(cf(k, d))) && (!x.test || !!(CA(d).chk || {}).testOk)).filter(Boolean).length;
  return { filled, total: J.RUBRIQUES.length, ess };
}
function filled_(v) { return !!(v && String(v).trim()); }
function caiaAlerts(d) {
  const src = [((CA(d).src || {}).t) || "", ...J.RUBRIQUES.map(r => cf(r.k, d))].join(" ");
  return J.ALERTES.filter(a => a.re.test(src));
}
function renderCaia(tabsTop) {
  ensureTeamSub();
  brand("PARTIE 3 | Créer notre compétence d’agent IA");
  const t = myTeam(); if (ST.cstep == null) ST.cstep = 0;
  const k = CSTEPS[ST.cstep];
  if (!galOpen()) ST.csub = "fiche";
  const gv = ST.csub === "gal";
  const key = "c:" + k + ":" + t + ":" + !!ST.tdoc + ":" + ST.tdocErr + ":" + galOpen() + ":" + gv;
  if (ST.built !== key) {
    ST.built = key;
    const col = TEAM[t] ? TEAM[t].c : "var(--plum)";
    const gnav = galOpen() ? `<nav class="jsubs" aria-label="Vues de la partie 3"><button type="button" data-csub="fiche" aria-current="${gv ? "false" : "page"}">${ico("edit")}<span>Notre fiche</span></button><button type="button" data-csub="gal" aria-current="${gv ? "page" : "false"}">${ico("forum")}<span>Galerie des CAIA</span></button></nav>` : "";
    let body = gnav + (!ST.tdoc ? `${teamLoading()}` : gv ? `<section class="card" id="cgal"></section>` : `<div class="cgrid"><nav class="csteps card" id="csteps" aria-label="Étapes de la fiche"></nav><section class="cmain card" id="cmain">${caiaStepHTML(k)}</section></div>`);
    $("main").innerHTML = tabsTop + `<div class="tabbody caia-root"><section class="jhead" style="--tc:${col}"><div><p class="kicker">Partie 3 | Équipe ${esc(tName(t))}</p><h1>Créer notre compétence d’agent IA (CAIA)</h1>
      <p class="lead">Transformez un usage placé dans « À adopter » en procédure réutilisable. L’assistant vous guide rubrique par rubrique; toute l’équipe remplit la même fiche.</p></div><p class="jsync note" id="csync"></p></section>${body}</div>`;
    bindTabs(); if (!gv) bindCaiaStep(k);
  }
  if (gv) { const g = $("cgal"); if (g && !focusedIn(g)) setHTML(g, galerieHTML()); return; }
  paintCaia();
}
function caiaStepHTML(k) {
  const nav = `<footer class="cnav"><button type="button" class="btn ghost" data-cgo="-1" ${ST.cstep === 0 ? "disabled" : ""}>${ico("arrowL")}<span>Précédent</span></button>
    <span class="note">${ST.cstep + 1} sur ${CSTEPS.length}</span>${ST.cstep < CSTEPS.length - 1 ? `<button type="button" class="btn" data-cgo="1"><span>Suivant</span>${ico("arrowR")}</button>` : "<span></span>"}</footer>`;
  if (k === "usage") {
    const d = TD(), ad = partOn(2) ? jIds(d).filter(id => tcard(id, d).q === "Ad" || (tcard(id, d).j || {}).caia) : J.CARTES.map(c => c.id);
    return `<p class="eyebrow">Avant de remplir la fiche</p><h2 class="ch">L’usage de départ</h2>
      <p class="note">${partOn(2) ? "Choisissez un usage de votre plateau, placé dans « À adopter ». Les cartes marquées du jeton « Notre CAIA » apparaissent en premier." : "Choisissez un usage de votre travail. Les cartes ci-dessous peuvent vous inspirer, ou décrivez directement votre propre usage."}</p>
      <div class="cusage" id="cusage">${ad.sort((a, b) => ((tcard(b, d).j || {}).caia ? 1 : 0) - ((tcard(a, d).j || {}).caia ? 1 : 0)).map(id => { const i = jInfo(id, d); return `<button type="button" class="cu ${i.cls}" data-csrc="${id}"><span class="jm-n">${esc(i.num)}${(tcard(id, d).j || {}).caia ? " | Notre CAIA" : ""}</span><b>${esc(i.t)}</b></button>`; }).join("") || `<p class="note">Aucune carte n’est encore dans « À adopter ». Décrivez l’usage ci-dessous.</p>`}</div>
      <label class="f"><span>L’usage choisi, en une phrase</span><textarea data-csrc-t rows="2" maxlength="300" placeholder="Par exemple : reformuler en langage clair une procédure administrative"></textarea></label>
      <div class="cchk">${J.AVANT.map(x => chkHTML(x.k, x.t)).join("")}</div>
      <h3 class="ch3">En-tête de la fiche</h3>
      <div class="chead"><label class="f"><span>Personne(s) responsable(s)</span><input type="text" data-ch="resp" maxlength="120"></label>
        <label class="f"><span>Version de la CAIA</span><input type="text" data-ch="version" maxlength="20" placeholder="1"></label>
        <label class="f"><span>Version des documents joints</span><input type="text" data-ch="docs" maxlength="120" placeholder="Par exemple : cadre de l’établissement sur l’IAg, 2025"></label>
        <label class="f"><span>Dernière mise à jour</span><input type="text" data-ch="date" maxlength="40"></label></div>
      <div class="cchk">${J.ENTETE_CHK.map(x => chkHTML(x.k, x.t)).join("")}</div>${nav}`;
  }
  if (k === "verifier") return `<p class="eyebrow">Liste de vérification</p><h2 class="ch">Vérifier la fiche</h2><div id="cverif"></div>${nav}`;
  if (k === "exporter") return `<p class="eyebrow">Avant de partager</p><h2 class="ch">Partager et exporter</h2>
      <div class="cchk">${J.PARTAGER.map(x => chkHTML(x.k, x.t)).join("")}</div>
      <label class="f"><span>Notre CAIA en une phrase, pour la banque du groupe</span><small>Elle sera lue lors de la présentation des CAIA.</small><textarea data-cphrase rows="2" maxlength="280"></textarea></label>
      <div class="row"><button type="button" class="btn" id="cdlWord">${ico("download")}<span>Fiche CAIA en Word</span></button><button type="button" class="btn ghost" id="cdlMd">${ico("download")}<span>Fichier SKILL.md</span></button><button type="button" class="btn ghost" id="ccopy">${ico("copy")}<span>Copier les instructions</span></button></div>
      <details class="card flat"><summary><b>Comment l’utiliser dans ${esc(CTX.outil)}?</b></summary><p>Le fichier SKILL.md est le format habituel des compétences d’agent : un en-tête avec le nom et la description, puis les instructions en Markdown. Selon ce que votre outil permet, téléversez-le comme compétence, ou collez les instructions au début d’une conversation ou dans les instructions d’un agent. Testez-le d’abord avec vos trois situations, sur des documents fictifs.</p></details>
      <h3 class="ch3">Aperçu du fichier SKILL.md</h3><pre class="cmd" id="cmd"></pre>${nav}`;
  const r = RUB[k];
  return `<p class="eyebrow">Élément ${r.n} sur 13 | ${esc(J.RNOTIONS[r.notion])}</p><h2 class="ch">${esc(r.nm)}</h2><p class="cce">${esc(r.ce)}</p>
    ${r.short ? `<input type="text" data-cf="${k}" maxlength="90" placeholder="${esc(r.ph)}" class="cfield">` : `<textarea data-cf="${k}" rows="${["etapes", "exemple", "interaction", "tests"].includes(k) ? 8 : 5}" maxlength="3000" placeholder="${esc(r.ph)}" class="cfield"></textarea>`}
    <div id="csugg" class="csugg"></div>
    <div id="calerts"></div>
    <div class="cchk"><p class="note"><b>Pour vérifier cette rubrique</b></p>${r.chk.map((t, n) => chkHTML(k + n, t)).join("")}</div>
    <details class="cex"><summary>Voir l’exemple : « Vérifier les niveaux d’utilisation de l’IAg d’un plan de cours »</summary><div>${lines(r.ex).map(l => `<p>${esc(l)}</p>`).join("")}</div></details>${nav}`;
}
const chkHTML = (k, t) => `<label class="check"><input type="checkbox" data-cchk="${k}"><span>${esc(t)}</span></label>`;
function bindCaiaStep(k) {
  const root = document.querySelector(".caia-root"); if (!root) return;
  root.querySelectorAll("[data-cgo]").forEach(b => b.onclick = () => { ST.cstep = Math.max(0, Math.min(CSTEPS.length - 1, ST.cstep + (+b.dataset.cgo))); ST.built = null; render(); window.scrollTo(0, 0); });
  if ($("cdlWord")) $("cdlWord").onclick = () => busy($("cdlWord"), "…", () => DOCS.caiaFiche(caiaData(TD()), "Équipe " + tName(myTeam()), teamNames(myTeam())));
  if ($("cdlMd")) $("cdlMd").onclick = () => busy($("cdlMd"), "…", () => DOCS.saveText(skillMd(caiaData(TD())), "SKILL-" + DOCS.fileSafe(cf("nom") || "caia") + ".md"));
  if ($("ccopy")) $("ccopy").onclick = () => { const md = skillMd(caiaData(TD())); try { navigator.clipboard.writeText(md).then(() => toast("Instructions copiées."), () => prompt("Copiez le texte :", md)); } catch (e) { prompt("Copiez le texte :", md); } };
}
function bindCaiaOnce() {
  if (ST.caiaBound) return; ST.caiaBound = true;
  const inRoot = el => { const r = document.querySelector(".caia-root"); return r && r.contains(el); };
  document.addEventListener("input", e => {
    const t = e.target; if (!inRoot(t)) return;
    if (t.dataset.cf) twLater("cf" + t.dataset.cf, { caia: { f: { [t.dataset.cf]: t.value } } });
    if (t.dataset.ch) twLater("ch" + t.dataset.ch, { caia: { h: { [t.dataset.ch]: t.value } } });
    if (t.hasAttribute("data-csrc-t")) twLater("csrc", { caia: { src: { t: t.value } } });
    if (t.hasAttribute("data-cphrase")) twLater("cphrase", { caia: { phrase: t.value } });
    if (t.dataset.gcom) { const k2 = t.dataset.gcom, v = t.value; clearTimeout(timers["g" + k2]); timers["g" + k2] = setTimeout(() => savePerson({ gal: { com: { [k2]: v } } }), 700); }
  });
  document.addEventListener("change", e => {
    const t = e.target; if (!inRoot(t)) return;
    if (t.dataset.cchk) { tw({ caia: { chk: { [t.dataset.cchk]: t.checked } } }); paintCaia(); }
  });
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button"); if (!b || !inRoot(b)) return;
    if (b.dataset.csrc) { const i = jInfo(b.dataset.csrc); const t = i.t + (i.txt ? " : " + i.txt : ""); tw({ caia: { src: { id: b.dataset.csrc, t } } }); const ta = document.querySelector("[data-csrc-t]"); if (ta) ta.value = t; paintCaia(); return; }
    if (b.dataset.csub) { ST.csub = b.dataset.csub; ST.built = null; render(); window.scrollTo(0, 0); return; }
    if (b.dataset.gvote) { const cur = (me().gal || {}).vote; savePerson({ gal: { vote: cur === b.dataset.gvote ? "" : b.dataset.gvote } }); const g = $("cgal"); if (g) { g.dataset.h = ""; setHTML(g, galerieHTML()); } toast(cur === b.dataset.gvote ? "Vote retiré." : "Vote enregistré.", 1800); return; }
    if (b.dataset.cstep) { ST.cstep = +b.dataset.cstep; ST.built = null; render(); window.scrollTo(0, 0); return; }
    if (b.dataset.cadd) {
      const [f, n] = b.dataset.cadd.split("|"), txt = b.dataset.ctext, cur = cf(f);
      if (lines(cur).includes(txt)) return;
      const v = (cur.trim() ? cur.trim() + "\n" : "") + txt;
      tw({ caia: { f: { [f]: v } } });
      const ta = document.querySelector(`[data-cf="${f}"]`); if (ta) ta.value = v;
      toast("Ajouté à « " + RUB[f].nm + " ».", 1800); paintCaia();
    }
  });
}
function paintCaia() {
  if (!ST.tdoc) return;
  const d = TD(), c = CA(d), k = CSTEPS[ST.cstep], pr = caiaProgress(d), m = d.maj;
  if ($("csync")) $("csync").textContent = m && m.at ? `Toute l’équipe remplit la même fiche. Dernière modification : ${m.by}, ${new Date(m.at).toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })}.` : "Toute l’équipe remplit la même fiche.";
  setHTML($("csteps"), `<p class="cprog"><b>${pr.filled} sur 13</b> rubriques remplies</p><ol>${CSTEPS.map((s, i) => { const done = s === "usage" ? filled_((c.src || {}).t) : s === "verifier" ? pr.ess === 5 : s === "exporter" ? filled_(c.phrase) : filled_(cf(s, d));
    return `<li><button type="button" data-cstep="${i}" aria-current="${i === ST.cstep ? "step" : "false"}" class="${done ? "done" : ""}"><span class="cd">${done ? "✓" : ""}</span>${esc(cstepName(s))}</button></li>`; }).join("")}</ol>`);
  // valeurs des champs (sans toucher au champ en cours d'édition)
  document.querySelectorAll(".caia-root [data-cf]").forEach(el => { if (el !== document.activeElement && el.value !== cf(el.dataset.cf, d)) el.value = cf(el.dataset.cf, d); });
  document.querySelectorAll(".caia-root [data-ch]").forEach(el => { const v = (c.h || {})[el.dataset.ch] || (el.dataset.ch === "date" ? new Date().toLocaleDateString("fr-CA", { year: "numeric", month: "long", day: "numeric" }) : el.dataset.ch === "version" ? "1" : ""); if (el !== document.activeElement && el.value !== v) el.value = v; });
  const ts = document.querySelector("[data-csrc-t]"); if (ts && ts !== document.activeElement && ts.value !== ((c.src || {}).t || "")) ts.value = (c.src || {}).t || "";
  const ph = document.querySelector("[data-cphrase]"); if (ph && ph !== document.activeElement && ph.value !== (c.phrase || "")) ph.value = c.phrase || "";
  document.querySelectorAll(".caia-root [data-cchk]").forEach(el => { el.checked = !!(c.chk || {})[el.dataset.cchk]; });
  document.querySelectorAll(".caia-root [data-csrc]").forEach(el => el.setAttribute("aria-pressed", String((c.src || {}).id === el.dataset.csrc)));
  if (RUB[k]) {
    const r = RUB[k], al = caiaAlerts(d).filter(a => a.f === k);
    const sug = r.sugg.concat(al.map(a => a.add));
    setHTML($("csugg"), sug.length ? `<p class="note"><b>Suggestions à ajouter</b> (un clic les ajoute à la fin du texte)</p><div class="chips">${sug.map(s => `<button type="button" class="chip" data-cadd="${k}|0" data-ctext="${esc(s)}"${lines(cf(k, d)).includes(s) ? ' aria-pressed="true"' : ""}>${esc(s)}</button>`).join("")}</div>` : "");
    const others = caiaAlerts(d).filter(a => a.f !== k && !lines(cf(a.f, d)).includes(a.add));
    setHTML($("calerts"), al.length || others.length ? `<div class="calert">${ico("info")}<div><b>Points de vigilance repérés dans votre usage</b>${al.map(a => `<p><b>${esc(a.t)}.</b> ${esc(a.m)}</p>`).join("")}${others.length ? `<p class="note">Aussi à traiter dans d’autres rubriques : ${others.map(a => `<button type="button" class="linkbtn" data-cstep="${CSTEPS.indexOf(a.f)}">${esc(a.t)} (${esc(RUB[a.f].nm)})</button>`).join(", ")}.</p>` : ""}</div></div>` : "");
  }
  if (k === "verifier") {
    const ess = J.ESSENTIEL.map(x => ({ ...x, ok: x.f.every(f => filled_(cf(f, d))) }));
    setHTML($("cverif"), `<div class="cess"><h3>L’essentiel en 5 points</h3>${ess.map(x => `<p class="${x.ok && (!x.test || (c.chk || {}).testOk) ? "ok" : "ko"}">${x.ok && (!x.test || (c.chk || {}).testOk) ? "✓" : "○"} ${esc(x.t)}${!x.ok ? ` <button type="button" class="linkbtn" data-cstep="${CSTEPS.indexOf(x.f.find(f => !filled_(cf(f, d))))}">Compléter</button>` : ""}</p>`).join("")}
      <label class="check"><input type="checkbox" data-cchk="testOk"><span>Nous avons testé la CAIA sur nos trois situations, dans ${esc(CTX.outil)}, avec des documents fictifs.</span></label></div>
      <h3 class="ch3">Liste exhaustive, rubrique par rubrique</h3><table class="jtable cv"><thead><tr><th>Rubrique</th><th>Remplie</th><th>Critères cochés</th></tr></thead><tbody>
      ${J.RUBRIQUES.map(r => { const n = r.chk.filter((_, i) => (c.chk || {})[r.k + i]).length; return `<tr><td><button type="button" class="linkbtn" data-cstep="${CSTEPS.indexOf(r.k)}">${r.n}. ${esc(r.nm)}</button></td><td class="c">${filled_(cf(r.k, d)) ? "✓" : "<b>à remplir</b>"}</td><td class="c">${n} sur ${r.chk.length}</td></tr>`; }).join("")}</tbody></table>`);
    document.querySelectorAll(".caia-root [data-cchk]").forEach(el => { el.checked = !!(c.chk || {})[el.dataset.cchk]; });
  }
  if (k === "exporter" && $("cmd")) { const md = skillMd(caiaData(d)); if ($("cmd").textContent !== md) $("cmd").textContent = md; }
}
window.ATELIER_SKILLMD = c => skillMd(c);
function caiaData(d) { const c = CA(d); return { f: c.f || {}, h: c.h || {}, src: c.src || {}, chk: c.chk || {}, phrase: c.phrase || "" }; }

/* Le fichier SKILL.md : en-tête (nom, description) et instructions en Markdown */
function skillMd(c) {
  const f = c.f, L = s => lines(s).map(x => x.replace(/^\s*([-•*]|\d+[.)])\s*/, ""));
  const ul = s => L(s).map(x => "- " + x).join("\n"), ol = s => L(s).map((x, i) => (i + 1) + ". " + x).join("\n");
  const slug = String(f.nom || "caia").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "caia";
  const desc = L(f.desc).join(" ").replace(/"/g, "'").slice(0, 1000);
  let md = `---\nname: ${slug}\ndescription: "${desc || "À compléter."}"\n---\n\n# ${f.nom || "CAIA sans nom"}\n`;
  if (f.desc) md += `\n## Quand l’utiliser\n\n${L(f.desc).join("\n\n")}\n`;
  if (f.jamais) md += `\n## Avant de commencer\n\nNe traite jamais les éléments suivants. Si le contenu fourni en contient, arrête-toi et demande une version épurée.\n${ul(f.jamais)}\n`;
  if (f.fournit) md += `\n## Ce que la personne fournit et ce qui est joint\n\n${ul(f.fournit)}\n`;
  if (f.interaction) md += `\n## Interaction\n\n${ul(f.interaction)}\n`;
  if (f.etapes) md += `\n## Étapes\n\n${ol(f.etapes)}\n`;
  if (f.format) md += `\n## Format du résultat\n\n${L(f.format).join("\n\n")}\n`;
  if (f.exemple) md += `\n## Exemple de résultat attendu\n\n${L(f.exemple).join("\n\n")}\n`;
  if (f.criteres) md += `\n## Critères de qualité\n\nAvant de répondre, vérifie que ton résultat respecte chaque critère.\n${ul(f.criteres)}\n`;
  if (f.limites) md += `\n## Limites\n\n${ul(f.limites)}\n`;
  if (f.verifs || f.mention) md += `\n## À la fin\n\n${f.mention ? L(f.mention).join("\n\n") + "\n\n" : ""}${f.verifs ? "Rappelle à la personne les vérifications suivantes avant d’utiliser le résultat.\n" + ul(f.verifs) + "\n" : ""}`;
  return md;
}

/* ======================= Animation : parties 2 et 3 ======================= */
const tdocOf = t => (ST.tdocs || {})[t] || {};
const CTX_FIELDS = [
  ["outil", "Outil d’IAg offert par l’établissement", "Sans article. Par exemple : Copilot Chat"],
  ["plateforme", "Plateforme d’apprentissage", "Par exemple : Moodle, Brightspace, LÉA"],
  ["cadre", "Cadre de l’établissement sur l’IAg", "Avec l’article. Par exemple : la politique de l’établissement sur l’IA"],
  ["cadreUrl", "Lien vers ce cadre (facultatif)", "https://…"],
  ["animation", "Personne(s) qui animent (facultatif)", "Par exemple : Alex Martin et Sam Roy"]
];
function setupHTML() {
  return `<details class="card wide" id="admSetup"${allTeams().length ? "" : " open"}><summary><h2>${ico("edit")}Préparer la séance</h2></summary>
    <fieldset class="jsecs"><legend>Parties de l’atelier</legend><p class="note">Choisissez les parties à faire. Elles apparaissent ou disparaissent aussitôt sur les appareils. Sans la partie 1, les personnes rejoignent la séance, puis attendent leur équipe; les équipes mélangent alors les fonctions.</p>
      <div class="jsecs-l">${PARTIES.map(([k, nm, d]) => `<label class="switch" title="${esc(d)}"><input type="checkbox" data-part="${k}"><span>${esc(nm)}</span></label>`).join("")}</div></fieldset>
    <fieldset class="jsecs"><legend>Les termes de votre établissement</legend><p class="note">Ces termes remplacent les mots génériques dans les situations, les cartes, l’assistant et les documents Word. Laissez un champ vide pour garder le terme générique : « ${esc(CTX_DEF.outil)} », « ${esc(CTX_DEF.plateforme)} », « ${esc(CTX_DEF.cadre)} ».</p>
      <div class="ctxgrid">${CTX_FIELDS.map(([k, nm, ph]) => `<label class="f"><span>${esc(nm)}</span><input type="text"${k === "cadreUrl" ? ' inputmode="url"' : ""} data-ctx="${k}" maxlength="${k === "cadreUrl" ? 300 : 90}" placeholder="${esc(ph)}"></label>`).join("")}</div></fieldset></details>`;
}
function bindSetup() {
  document.querySelectorAll("[data-part]").forEach(c => c.onchange = () => write(P(""), { parts: { [c.dataset.part]: c.checked } }));
  document.querySelectorAll("[data-ctx]").forEach(i => i.onchange = () => { let v = i.value.trim(); if (i.dataset.ctx === "cadreUrl" && v && !/^https?:\/\//i.test(v)) v = "https://" + v; write(P(""), { ctx: { [i.dataset.ctx]: v } }); toast("Les termes sont mis à jour sur tous les appareils.", 2500); });
}
function paintSetup() {
  if (!$("admSetup")) return;
  document.querySelectorAll("[data-part]").forEach(c => { c.checked = partOn(+c.dataset.part.slice(1)); });
  const cx = (ST.session && ST.session.ctx) || {};
  document.querySelectorAll("[data-ctx]").forEach(i => { if (i !== document.activeElement && i.value !== (cx[i.dataset.ctx] || "")) i.value = cx[i.dataset.ctx] || ""; });
  if ($("admGroup")) $("admGroup").hidden = !partOn(1);
  if ($("k-done-w")) $("k-done-w").hidden = !partOn(1);
  if ($("funnel")) $("funnel").hidden = !partOn(1);
  if ($("admP2")) { $("admP2").hidden = !partOn(2); $("mecDet").hidden = !partOn(2); $("admDiable").hidden = !partOn(2); $("deckDet").hidden = !partOn(2) && !partOn(3); $("kitCard").hidden = !partOn(2); }
  if ($("admP3")) $("admP3").hidden = !partOn(3);
}
function partiesAdminHTML() {
  return `${deckEditorHTML()}<section class="card wide" id="admP2"><div class="row between"><h2>${ico("cards")}Partie 2 | Le jeu des cartes d’usage</h2>
      <label class="switch"><input type="checkbox" id="swJeu"><span>Ouvrir le jeu aux équipes</span></label></div>
      <p class="note">Chaque équipe joue sur un plateau partagé : tous ses membres voient les mêmes cartes, en direct, sur leur appareil.</p>
      <fieldset class="jsecs"><legend>Sections offertes aux équipes</legend><p class="note">Le plateau est toujours offert. Cochez les sections à offrir, au moment voulu : elles apparaissent aussitôt sur les appareils. Si vous retirez une section, ce que les équipes y ont écrit est conservé.</p>
        <div class="jsecs-l"><label class="switch"><input type="checkbox" id="swEtSi"><span>Tourner les cartes « Et si… »</span></label>
        ${JSECTIONS.map(([k, nm]) => `<label class="switch"><input type="checkbox" data-jsec="${k}"><span>${esc(nm)}</span></label>`).join("")}</div></fieldset>
      <div id="jadm"></div></section>
    <details class="card wide" id="mecDet"><summary><h2>${ico("chart")}Mise en commun du jeu</h2></summary>
      <div class="row"><label class="check"><input type="checkbox" id="mecTri"><span>Les cartes qui divisent en premier</span></label><span style="flex:1"></span><button class="btn small" type="button" id="projOpen">${ico("chart")}<span>Écran de projection</span></button><button class="btn ghost small" type="button" id="dlSynth">${ico("download")}<span>Synthèse en Word</span></button></div>
      <div id="mec"></div></details>
    ${diableAdminHTML()}
    <section class="card wide" id="admP3"><div class="row between"><h2>${ico("sparkles")}Partie 3 | Notre compétence d’agent IA</h2><label class="switch"><input type="checkbox" id="swCaia"><span>Ouvrir l’assistant CAIA</span></label></div>
      <p class="note">Chaque équipe remplit une fiche CAIA avec l’assistant, rubrique par rubrique, puis l’exporte en Word et en SKILL.md. La banque regroupe les CAIA de toutes les équipes.</p>
      <div class="row"><label class="switch"><input type="checkbox" id="swGal"><span>Ouvrir la galerie des CAIA</span></label><span class="note">Chaque équipe voit les CAIA des autres, commente (« Je l’utiliserais pour… ») et vote pour celle qu’elle adopterait.</span><span style="flex:1"></span><button class="btn ghost small" type="button" id="projGal">${ico("chart")}<span>Projeter la galerie</span></button></div>
      <div id="cadm"></div><div class="row"><button class="btn ghost small" type="button" id="dlBank">${ico("download")}<span>Banque de CAIA en Word</span></button></div></section>`;
}
function bindPartiesAdmin() {
  $("swJeu").onchange = e => write(P(""), { jeu: { ouvert: e.target.checked } });
  $("swEtSi").onchange = e => write(P(""), { jeu: { etSi: e.target.checked } });
  document.querySelectorAll("[data-jsec]").forEach(c => c.onchange = () => write(P(""), { jeu: { sections: { [c.dataset.jsec]: c.checked } } }));
  $("swCaia").onchange = e => write(P(""), { caia: { ouvert: e.target.checked } });
  $("swGal").onchange = e => write(P(""), { caia: { galerie: e.target.checked } });
  $("projOpen").onclick = () => openProj("heat"); $("projGal").onclick = () => openProj("galerie");
  bindTimer(); bindDiable(); bindDeckEditor();
  $("kitDl").onclick = () => busy($("kitDl"), "…", () => DOCS.kitTable({ titre: "Apprivoiser l’IA générative", nTeams: Math.max(1, Math.min(12, +$("kitN").value || 6)), deroule: steps().map(s => ({ nm: s.nm, min: stepMin(s), d: s.d, table: s.table, anim: s.anim })) }));
  $("dvBox").insertAdjacentHTML("afterend", `<div class="row"><button class="btn ghost small" type="button" id="projDv">${ico("chart")}<span>Projeter</span></button></div>`); $("projDv").onclick = () => openProj("diable");
  $("mecTri").onchange = () => { $("mec").dataset.h = ""; paintParties(); };
  $("dlSynth").onclick = () => busy($("dlSynth"), "…", () => DOCS.syntheseJeu(synthData(), ST.code));
  $("dlBank").onclick = () => busy($("dlBank"), "…", () => DOCS.banqueCaia(allTeams().filter(t => filled_(cf("nom", tdocOf(t)))).map(t => ({ team: "Équipe " + tName(t), members: members(t).map(([, p]) => p.prenom || ""), retours: galRetours(t), c: caiaData(tdocOf(t)), md: skillMd(caiaData(tdocOf(t))) })), ST.code));
}
function synthData() {
  const ts = allTeams();
  const ids = J.CARTES.map(c => ({ id: c.id, num: String(c.n), t: c.t, v: c.v })).concat(J.DEFIS.filter(x => ts.some(t => (tdocOf(t).defis || {})[x.id])).map(x => ({ id: x.id, num: "D" + x.n, t: x.t, v: null })));
  const rows = ids.map(c => {
    const n = { Ev: 0, En: 0, G: 0, Ad: 0 }; let bouge = 0, divise = 0, voteDis = 0; const det = [];
    ts.forEach(t => { const x = tcard(c.id, tdocOf(t)); if (voteSplit(c.id, tdocOf(t)).qs.length > 1) voteDis++; if (!x.q) return; n[x.q]++; if (x.et === "bouge") bouge++; if ((x.j || {}).divise) divise++; det.push({ t, team: tName(t), q: x.q, q0: x.et === "bouge" ? x.q0 : null }); });
    return { ...c, n, bouge, divise, voteDis, det, nbQ: J.QORDER.filter(q => n[q]).length };
  });
  const choix = ts.map(t => { const ch = tdocOf(t).choix || {}; const nm = id => id ? jInfo(id, tdocOf(t)).num + " : " + jInfo(id, tdocOf(t)).t : ""; return { team: tName(t), eviter: nm((ch.eviter || {}).carte), ev: (ch.eviter || {}).pourquoi || "", adopter: nm((ch.adopter || {}).carte), ad: (ch.adopter || {}).pourquoi || "" }; });
  const crits = Object.fromEntries(J.NOTIONS.map(n => [n.k, []]));
  ts.forEach(t => J.NOTIONS.forEach(n => Object.values(((tdocOf(t).crit || {})[n.k]) || {}).filter(Boolean).forEach(v => crits[n.k].push({ team: tName(t), t: v.t }))));
  const ajouts = []; ts.forEach(t => J.VIERGES.forEach(v => { const x = (tdocOf(t).vierges || {})[v]; if (x && x.t) ajouts.push({ team: tName(t), t: x.t, ctx: x.ctx || "", q: tcard(v, tdocOf(t)).q }); }));
  return { teams: ts.length, rows, choix, crits, ajouts };
}
function paintParties() {
  if (!$("jadm")) return;
  $("swJeu").checked = jeuOpen(); $("swEtSi").checked = etSiOpen(); $("swCaia").checked = caiaOpen(); $("swGal").checked = !!(ST.session.caia && ST.session.caia.galerie);
  paintTimerAdmin(); paintDiable(); paintChoixAdmin(); if (ST.proj) paintProj();
  if (allTeams().length && !ST.kitN && $("kitN") && document.activeElement !== $("kitN")) { $("kitN").value = allTeams().length; ST.kitN = true; }
  document.querySelectorAll("[data-jsec]").forEach(c => { c.checked = secOn(c.dataset.jsec); });
  const ts = allTeams();
  const jh = !ts.length ? `<div class="empty">Formez d’abord les équipes.</div>` : `<table class="jtable"><thead><tr><th>Équipe</th><th>Cartes placées</th><th>« Et si… » décidées</th><th>Usages ajoutés</th><th>Défis ouverts</th><th>Plénière</th><th>Critères</th></tr></thead><tbody>
    ${ts.map(t => { const p = jProgress(tdocOf(t)); return `<tr><td><span class="tdot" style="background:${TEAM[t].c}"></span>Équipe ${esc(tName(t))}</td><td class="c">${p.placed} / ${p.total}</td><td class="c">${p.decided} / ${p.totalV}</td><td class="c">${p.added}</td><td class="c">${p.defis}</td><td class="c">${p.chosen} / 2</td><td class="c">${p.crits}</td></tr>`; }).join("")}</tbody></table>`;
  setHTML($("jadm"), jh);
  if ($("mecDet").open || !$("mec").dataset.h) {
    const S = synthData(); let rows = S.rows.slice();
    if ($("mecTri").checked) rows.sort((a, b) => (b.nbQ + b.divise) - (a.nbQ + a.divise));
    const QC = { Ev: "var(--qEv)", En: "var(--qEn)", G: "var(--qG)", Ad: "var(--qAd)" };
    setHTML($("mec"), !ts.length ? `<div class="empty">Formez d’abord les équipes.</div>` : `<p class="note">Combien d’équipes ont placé chaque carte dans chaque quadrant (après la variante). Les lignes surlignées ont été placées dans des quadrants différents : de bonnes candidates pour la discussion.</p>
      <div class="jtable-wrap"><table class="jtable mec"><thead><tr><th>N°</th><th>Usage</th>${J.QORDER.map(q => `<th style="color:${QC[q]}">${esc(J.QUADS[q].nm)}</th>`).join("")}<th>Ont bougé</th><th>Ça nous divise</th><th>Par équipe</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${r.nbQ > 1 ? "div" : ""}"><td><b>${esc(r.num)}</b></td><td>${esc(r.t)}</td>${J.QORDER.map(q => `<td class="c">${r.n[q] ? `<span class="pill" style="background:${QC[q]}">${r.n[q]}</span>` : ""}</td>`).join("")}<td class="c">${r.v ? r.bouge : "s. o."}</td><td class="c">${r.divise || ""}</td><td class="sm">${r.det.map(x => esc(x.team) + " : " + (x.q0 ? J.QUADS[x.q0].court + " → " : "") + J.QUADS[x.q].court).join("<br>")}</td></tr>`).join("")}</tbody></table></div>
      <h3 class="ch3">Pour la plénière : une tâche à éviter, une tâche à adopter</h3><div class="jtable-wrap"><table class="jtable"><thead><tr><th>Équipe</th><th>Tâche à éviter</th><th>Pourquoi</th><th>Tâche à adopter</th><th>Pourquoi</th></tr></thead><tbody>${S.choix.map(c => `<tr><td>${esc(c.team)}</td><td>${esc(c.eviter)}</td><td>${esc(c.ev)}</td><td>${esc(c.adopter)}</td><td>${esc(c.ad)}</td></tr>`).join("")}</tbody></table></div>
      <h3 class="ch3">Nos critères, en groupe</h3><div class="jcrits">${J.NOTIONS.map(n => `<div class="jcrit ${n.k}"><h3>${esc(n.nm)}</h3><ul>${S.crits[n.k].map(c => `<li>${esc(c.t)} <small>(${esc(c.team)})</small></li>`).join("") || '<li class="vide">Aucun critère pour l’instant.</li>'}</ul></div>`).join("")}</div>
      <p class="bandeau">Un usage peut avoir de la valeur sans être responsable ni éthique. <b>La personne utilisatrice avertie repère ces écarts et ajuste ses usages.</b></p>
      ${S.ajouts.length ? `<h3 class="ch3">Usages ajoutés par les équipes</h3><ul class="plain">${S.ajouts.map(a => `<li><b>${esc(a.t)}</b>${a.ctx ? " : " + esc(a.ctx) : ""} <small>(${esc(a.team)}${a.q ? ", " + esc(QN(a.q)) : ""})</small></li>`).join("")}</ul>` : ""}`);
  }
  const ch = !ts.length ? `<div class="empty">Formez d’abord les équipes.</div>` : `<table class="jtable"><thead><tr><th>Équipe</th><th>Rubriques remplies</th><th>L’essentiel</th><th>Notre CAIA</th></tr></thead><tbody>
    ${ts.map(t => { const d = tdocOf(t), p = caiaProgress(d), c = CA(d); return `<tr><td><span class="tdot" style="background:${TEAM[t].c}"></span>Équipe ${esc(tName(t))}</td><td class="c">${p.filled} / 13</td><td class="c">${p.ess} / 5</td><td>${cf("nom", d) ? `<b>${esc(cf("nom", d))}</b><br><small>${esc(c.phrase || lines(cf("desc", d))[0] || "")}</small>` : '<span class="note">À venir</span>'}</td></tr>`; }).join("")}</tbody></table>`;
  setHTML($("cadm"), ch);
}

/* Participants fictifs : les équipes entièrement fictives jouent et remplissent leur fiche peu à peu */
async function simParties() {
  const dv = ST.session.diable, list = (ST.session.pub || {}).caias || [];
  for (const [id, p] of simPeople()) {
    const pt = {}, from = teamOf(id);
    if (dv && dv.phase === "vote" && from !== dv.team && (p.dv || {}).id !== dv.id && Math.random() < 0.5) pt.dv = { id: dv.id, v: pick(["oui", "oui", "partie", "non"]) };
    if (galOpen() && list.length > 1 && !(p.gal || {}).vote && Math.random() < 0.4) { const o = list.filter(x => x.t !== from); if (o.length) { const x = pick(o); pt.gal = { vote: x.t, com: { [x.t]: pick(["préparer mes rencontres d’équipe.", "gagner du temps sur les courriels répétitifs.", "le partager avec mes collègues du programme.", "former les nouvelles personnes de mon service."]) } }; } }
    if (Object.keys(pt).length) { ST.people[id] = deep(p, pt); await write(P("people/" + id), pt); }
  }
  if (!jeuOpen() && !caiaOpen()) return;
  for (const [n, t] of allTeams().entries()) {
    const m = members(t); if (!m.length || !m.every(([, p]) => p.sim)) continue;
    const d = tdocOf(t), S = J.SIM, patch = {};
    if (jeuOpen()) {
      const todo = J.CARTES.filter(c => !tcard(c.id, d).q).slice(0, 2);
      if (todo.length) {
        patch.cartes = Object.fromEntries(todo.map(c => { const alt = S.alt[c.id]; const q = (alt ? alt[n % alt.length] : S.quads[c.id]) || J.QORDER[(+c.id + n) % 4]; return [c.id, { q, why: S.whys[(+c.id + n) % S.whys.length], j: (+c.id + n) % 5 === 0 ? { divise: true } : {} }]; }));
        if (secOn("vote")) { patch.votes = {}; patch.rev = {}; todo.forEach(c => { const q = patch.cartes[c.id].q; patch.votes[c.id] = Object.fromEntries(m.map(([id, p], k) => [id, { q: (k + +c.id) % 3 === 0 ? J.QORDER[(J.QORDER.indexOf(q) + 1) % 4] : q, nm: p.prenom || "" }])); patch.rev[c.id] = true; }); }
      }
      else if (etSiOpen() && J.CARTES.some(c => c.v && !tcard(c.id, d).et)) {
        const c = J.CARTES.find(x => x.v && !tcard(x.id, d).et), q0 = tcard(c.id, d).q, mv = (n + +c.id) % 2 === 0 && (S.moves[c.v] || J.OPPOSE[q0]);
        patch.cartes = { [c.id]: { vu: true, q0, q: mv || q0, et: mv && mv !== q0 ? "bouge" : "reste" } };
      } else if (secOn("vierges") && !((d.vierges || {}).A || {}).t) { patch.vierges = { A: { t: S.extra[0][0], ctx: S.extra[0][1] }, B: { t: S.extra[1][0], ctx: S.extra[1][1] } }; patch.cartes = { A: { q: "Ad", j: { caia: true } }, B: { q: n % 2 ? "En" : "Ad" } }; }
      else if (secOn("pleniere") && !((d.choix || {}).adopter || {}).carte) { patch.choix = { eviter: { carte: "5", pourquoi: "Le résultat ne prouve rien et peut nuire à une personne." }, adopter: { carte: "A", pourquoi: "Gain de temps réel, sans donnée personnelle, facile à vérifier." } }; }
      else if (secOn("criteres") && !d.crit) { patch.crit = {}; S.crits.forEach(([t2, k], i) => { if ((i + n) % 2 === 0) (patch.crit[k] = patch.crit[k] || {})["s" + i] = { t: t2, at: Date.now() + i }; }); }
    }
    if (!Object.keys(patch).length && caiaOpen()) {
      const next = J.RUBRIQUES.filter(r => !cf(r.k, d)).slice(0, 2);
      if (!(CA(d).src || {}).t) patch.caia = { src: { id: "7", t: "Procédure en langage clair" }, h: { resp: m.map(([, p]) => p.prenom).join(", "), version: "1", docs: "Guide de rédaction en langage clair, 2025" } };
      else if (next.length) patch.caia = { f: Object.fromEntries(next.map(r => [r.k, S.caia[r.k]])) };
      else if (!CA(d).phrase) patch.caia = { phrase: "Reformule une procédure en langage clair sans jamais en changer les règles." };
    }
    const tm = timerOf(); if (tm && !patch.cartes && !patch.caia && (d.fini || {}).id !== tm.id && Math.random() < 0.4) patch.fini = { id: tm.id, at: Date.now(), by: "Participants fictifs" };
    const dv = ST.session.diable; if (dv && dv.team === t && !((d.diable || {})[dv.id] || {}).args) patch.diable = { [dv.id]: { args: "Si l’usage est déclaré et que les données sont protégées, le gain de temps devient réel. Une personne garde le contrôle du résultat final." } };
    if (Object.keys(patch).length) { ST.tdocs[t] = deep(d, patch); await write(P("equipes/" + t), { ...patch, maj: { by: "Participants fictifs", at: Date.now() } }); }
  }
}

/* ======================= Participants fictifs ======================= */
const simPeople = () => people().filter(([, p]) => p.sim);
function simParts() {
  const r5 = (lo = 1, hi = 5) => lo + Math.floor(Math.random() * (hi - lo + 1)), lean = Math.random();
  const some = (list, n) => Object.fromEntries(list.slice().sort(() => Math.random() - 0.5).slice(0, n).map(x => [x.k, true]));
  const A = Object.fromEntries(C.ITEMS.map(x => [x.k, r5()]));
  const sit = Object.fromEntries(C.SITUATIONS.map(x => { const o = x.o.slice().sort((a, b) => lean > 0.5 ? b.d - a.d : a.d - b.d); const r = Math.random(); return [x.id, (r < 0.45 ? o[0] : r < 0.75 ? o[1] : pick(o)).k]; }));
  return [
    { started: true, u_freq: r5(0, 3), tasks: some(C.TASKS.slice(0, 7), 2), tools: some(C.TOOLS.slice(0, 3), 1 + Math.floor(Math.random() * 2)) },
    { a: Object.fromEntries(PENSE.map(k => [k, A[k]])) },
    { emo: Math.round(10 + Math.random() * 80), worries: some(C.WORRIES.slice(0, 13), 1 + Math.floor(Math.random() * 3)), preocc: pick(C.PREOCC).k },
    { a: Object.fromEntries(REPERES.map(k => [k, A[k]])), values: some(C.VALUES, 2) },
    { sit },
    { seenPortrait: true, known: Object.fromEntries(C.RULES.map(r => [r.k, r5(0, 2)])) }
  ];
}
async function simAdd(n) {
  const used = new Set(people().map(([, p]) => p.prenom)), names = C.SIM.names.filter(x => !used.has(x));
  for (let i = 0; i < n; i++) await write(P("people/" + "sim-" + rid(8)), { prenom: names[i] || "Personne " + (used.size + i + 1), profil: C.PROFILS[i % 3], mode: i % 3 === 2 ? "distance" : "presence", sim: true, simStep: 0, seen: Date.now() });
  toast(n + " participants fictifs ont rejoint la séance. Ils remplissent leur portrait peu à peu.");
}
async function simDel() {
  const sims = simPeople().map(([id]) => id);
  if (sims.length) await write(P(""), { assign: Object.fromEntries(sims.map(id => [id, ST.store.DEL])) });
  for (const id of sims) await ST.store.del(P("people/" + id));
  toast("Participants fictifs retirés.");
}
let simBusy = false;
async function simTick() {
  if (!isOwner() || simBusy) return; simBusy = true;
  try {
    const todo = simPeople().filter(([, p]) => (p.simStep || 0) < 6).sort(() => Math.random() - 0.5).slice(0, 2);
    for (const [id, p] of todo) { const st = p.simStep || 0; const parts = ST.simPlan[id] || (ST.simPlan[id] = simParts()); await write(P("people/" + id), { ...parts[st], simStep: st + 1 }); }
    await simParties();
  } catch (e) { console.warn(e); } finally { simBusy = false; }
}
ST.simPlan = {};
})();
