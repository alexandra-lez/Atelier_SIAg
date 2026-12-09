/* Stockage synchronisé : mode démonstration (onglets d'un même navigateur) ou Firebase Firestore. */

window.makeStore = (() => {
  const rid = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

  function deepMerge(base, patch, DEL) {
    const out = Object.assign({}, base || {});
    for (const k of Object.keys(patch)) {
      const v = patch[k];
      if (v === DEL) delete out[k];
      else if (v && typeof v === "object" && !Array.isArray(v)) out[k] = deepMerge(out[k] && typeof out[k] === "object" && !Array.isArray(out[k]) ? out[k] : {}, v, DEL);
      else out[k] = v;
    }
    return out;
  }

  /* Le mode démonstration refuse les mêmes valeurs que Firestore, pour repérer les erreurs avant la mise en ligne */
  function checkLikeFirestore(v, DEL, path, where = "", inArr = false) {
    const bad = why => { const e = new Error("Valeur refusée par Firestore (" + why + ") : " + path + " " + where); console.error(e.message); throw e; };
    if (v === undefined) bad("undefined");
    if (typeof v === "function") bad("fonction");
    if (typeof v === "number" && !isFinite(v) && !isNaN(v)) return;
    if (v === DEL) { if (inArr) bad("suppression dans une liste"); return; }
    if (Array.isArray(v)) { if (inArr) bad("liste dans une liste"); v.forEach((x, i) => checkLikeFirestore(x, DEL, path, where + "[" + i + "]", true)); return; }
    if (v && typeof v === "object") { if (!inArr || true) Object.keys(v).forEach(k => { if (!k) bad("clé vide"); if (/^__.*__$/.test(k)) bad("clé réservée " + k); checkLikeFirestore(v[k], DEL, path, where + "." + k, false); }); }
  }
  function demoStore() {
    const KEY = "atelier-iag-demo-v2";
    const DEL = { __del: true };
    let me;
    try { me = sessionStorage.getItem("atelier-me"); if (!me) { me = "u" + rid(10); sessionStorage.setItem("atelier-me", me); } } catch (e) { me = "u" + rid(10); }
    let mem = {};
    const load = () => { try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
    load();
    const subs = [];
    let bc = null;
    try { bc = new BroadcastChannel(KEY); bc.onmessage = () => { load(); fire(); }; } catch (e) {}
    window.addEventListener("storage", e => { if (e.key === KEY) { load(); fire(); } });
    const clone = o => JSON.parse(JSON.stringify(o));
    function fire() { subs.forEach(s => s()); }
    function changed() { save(); try { bc && bc.postMessage(1); } catch (e) {} fire(); }
    const kids = col => { const depth = col.split("/").length + 1; return Object.keys(mem).filter(k => k.startsWith(col + "/") && k.split("/").length === depth); };
    return {
      kind: "demo", DEL, me: async () => me,
      onDoc(path, cb) { const f = () => cb(mem[path] ? clone(mem[path]) : null); subs.push(f); setTimeout(f, 0); },
      onCol(path, cb) { const f = () => cb(kids(path).map(k => ({ id: k.split("/").pop(), ...clone(mem[k]) }))); subs.push(f); setTimeout(f, 0); },
      async merge(path, data) { checkLikeFirestore(data, DEL, path); mem[path] = deepMerge(mem[path], data, DEL); changed(); },
      async add(col, data) { const id = rid(12); mem[col + "/" + id] = clone(data); changed(); return id; },
      async del(path) { delete mem[path]; changed(); },
      async list(col) { return kids(col).map(k => k.split("/").pop()); }
    };
  }

  async function firebaseStore(cfg) {
    const V = "10.12.2";
    const appM = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
    const authM = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
    const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
    const app = appM.initializeApp(cfg);
    /* Dans le navigateur qui anime une séance, l'onglet participant reçoit sa propre identité (gardée le temps de l'onglet).
       Sans cela, l'animation et la personne participante seraient la même personne pour Firebase. */
    const h = decodeURIComponent(location.hash.replace(/^#/, "")), isAdmin = /^animer\b/i.test(h), code = isAdmin ? "" : h.toUpperCase();
    let owned = []; try { owned = (JSON.parse(localStorage.getItem("ep-admin-sessions")) || []).map(x => x.code); } catch (e) {}
    let tabId = false; try { tabId = !isAdmin && (sessionStorage.getItem("atelier-tab-id") === "1" || (code && owned.includes(code))); if (tabId) sessionStorage.setItem("atelier-tab-id", "1"); } catch (e) {}
    const auth = tabId ? authM.initializeAuth(app, { persistence: authM.browserSessionPersistence }) : authM.getAuth(app);
    const db = fs.getFirestore(app);
    const user = await new Promise((res, rej) => {
      const un = authM.onAuthStateChanged(auth, u => { if (u) { un(); res(u); } });
      authM.signInAnonymously(auth).catch(rej);
    });
    const DEL = fs.deleteField();
    return {
      kind: "firebase", DEL, tabId, me: async () => user.uid,
      onDoc(path, cb, onErr) { fs.onSnapshot(fs.doc(db, path), s => cb(s.exists() ? s.data() : null), e => { console.warn(e); if (onErr) onErr(e); else window.toast && window.toast("Connexion perdue avec la séance. Rechargez la page."); }); },
      onCol(path, cb) { fs.onSnapshot(fs.collection(db, path), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => console.warn(e)); },
      async merge(path, data) { await fs.setDoc(fs.doc(db, path), data, { merge: true }); },
      async add(col, data) { const r = await fs.addDoc(fs.collection(db, col), data); return r.id; },
      async del(path) { await fs.deleteDoc(fs.doc(db, path)); },
      async list(col) { const s = await fs.getDocs(fs.collection(db, col)); return s.docs.map(d => d.id); }
    };
  }

  return async function makeStore(cfg) {
    if (cfg) {
      try { return await Promise.race([firebaseStore(cfg), new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("délai dépassé"), { code: "timeout" })), 15000))]); }
      catch (e) {
        console.warn(e);
        const code = (e && e.code) || "", msg = String((e && e.message) || "");
        const why =
          /configuration-not-found/.test(code) ? "Dans Firebase, ouvrez Authentication et cliquez sur « Commencer », puis activez « Anonyme »." :
          /operation-not-allowed|admin-restricted-operation/.test(code) ? "Dans Firebase, Authentication › Mode de connexion : activez « Anonyme »." :
          /unauthorized-domain/.test(code) ? "Dans Firebase, Authentication › Paramètres › Domaines autorisés : ajoutez " + location.hostname + "." :
          /api-key-not-valid|invalid-api-key/.test(code) ? "La clé apiKey de config.js est incorrecte : recopiez-la depuis Firebase." :
          /network-request-failed/.test(code) || /import|fetch|module/i.test(msg) ? "Le réseau bloque Firebase (pare-feu, VPN ou bloqueur de contenu). Essayez un autre réseau." :
          code === "timeout" ? "Firebase ne répond pas : vérifiez la connexion Internet." : "Erreur : " + (code || msg || "inconnue") + ".";
        window.FIREBASE_ERROR = why;
        window.toast && window.toast("Connexion à Firebase impossible. " + why, 15000);
      }
    }
    return demoStore();
  };
})();
