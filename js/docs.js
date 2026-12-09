/* Génération des documents Word (.docx) dans le navigateur, avec la bibliothèque docx (licence MIT, dossier vendor). */

window.DOCS = (() => {
  const C = window.CONTENT;
  const PLUM = "805186", EMERALD = "00A759", FOREST = "447B5A", GOLD = "B9862A", INK = "1F2A24", MUTED = "5E5E5E", LINE = "D7DDD3", SOFT = "EEF2EB";

  let libPromise = null;
  function lib() {
    if (window.docx) return Promise.resolve(window.docx);
    if (!libPromise) libPromise = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "vendor/docx.iife.js";
      s.onload = () => window.docx ? res(window.docx) : rej(new Error("docx"));
      s.onerror = () => rej(new Error("docx"));
      document.head.appendChild(s);
    });
    return libPromise;
  }
  async function asset(path) { try { const r = await fetch(path); if (!r.ok) return null; return new Uint8Array(await r.arrayBuffer()); } catch (e) { return null; } }

  /* Dans un aperçu claude.ai, les téléchargements passent par la capacité « downloads ».
     Sur GitHub Pages ou ailleurs, un lien de téléchargement classique suffit. */
  let dlCap = null;
  function dlReady() {
    if (dlCap) return dlCap;
    dlCap = (window.claude && typeof window.claude.use === "function")
      ? Promise.race([window.claude.use("downloads").catch(() => null), new Promise(r => setTimeout(() => r(null), 4000))])
      : Promise.resolve(null);
    return dlCap;
  }
  dlReady();
  async function save(blob, filename) {
    const d = await dlReady();
    if (d) {
      try { await d.save({ filename, data: blob }); return; }
      catch (e) { if (e && e.code === "declined") throw Object.assign(new Error("declined"), { quiet: true }); console.warn("downloads", e); }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  }
  const saveText = (text, filename) => save(new Blob([text], { type: "text/markdown;charset=utf-8" }), filename);

  /* --------- Briques --------- */
  const today = () => new Date().toLocaleDateString("fr-CA", { year: "numeric", month: "long", day: "numeric" });
  const fileSafe = s => String(s || "document").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "document";

  /* --------- Documents Word du portrait et des équipes, dans le gabarit du cahier (sans page couverture) ---------
     Le portrait : la silhouette, les six facettes, les tensions et pistes, puis les références. */
  let zipPromise = null;
  function zipLib() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (!zipPromise) zipPromise = new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = "vendor/jszip.min.js";
      s.onload = () => window.JSZip ? res(window.JSZip) : rej(new Error("jszip")); s.onerror = () => rej(Object.assign(new Error("jszip"), { why: "La bibliothèque vendor/jszip.min.js est introuvable." }));
      document.head.appendChild(s);
    });
    return zipPromise;
  }
  const x = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const r = (t, o = {}) => `<w:r><w:rPr>${o.b ? "<w:b/><w:bCs/>" : ""}${o.i ? "<w:i/><w:iCs/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.sp ? `<w:spacing w:val="${o.sp}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ""}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const para = (runs, ppr = "") => `<w:p><w:pPr>${ppr}</w:pPr>${runs}</w:p>`;
  const box = (inner, fill) => `<w:tbl><w:tblPr><w:tblW w:w="10800" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="10" w:type="dxa"/><w:right w:w="10" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid><w:gridCol w:w="10800"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10800" w:type="dxa"/><w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/><w:tcMar><w:top w:w="140" w:type="dxa"/><w:left w:w="220" w:type="dxa"/><w:bottom w:w="140" w:type="dxa"/><w:right w:w="220" w:type="dxa"/></w:tcMar></w:tcPr>${inner}</w:tc></w:tr></w:tbl>${para("", '<w:spacing w:after="80"/>')}`;
  const image = (rid, cx, cy, alt, id, nm) => `<w:p><w:pPr><w:spacing w:before="120" w:after="60"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${nm}" descr="${x(alt)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${nm}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;

  /* Ouvre le gabarit Word (styles, en-tête « Apprivoiser les iA » et pied de page du cahier).
     finish(body, nom) remplace le paragraphe {{CONTENU}} par body, puis enregistre le document. */
  async function openTemplate() {
    const JSZip = await zipLib();
    // 1) le fichier assets/gabarit.docx (modifiable dans Word); 2) sinon, la copie intégrée js/gabarit.js
    let data = null;
    try { const res = await fetch("assets/gabarit.docx", { cache: "no-cache" }); if (res.ok) { const buf = await res.arrayBuffer(); if (new Uint8Array(buf, 0, 2)[0] === 0x50) data = buf; } } catch (e) {}
    if (!data && window.GABARIT_WORD) data = Uint8Array.from(atob(window.GABARIT_WORD), c => c.charCodeAt(0));
    if (!data) throw Object.assign(new Error("gabarit"), { why: "Le gabarit Word est introuvable. Vérifiez que assets/gabarit.docx et js/gabarit.js sont en ligne." });
    const zip = await JSZip.loadAsync(data);
    // Pied de page : crédits de la création (js/credits.js), suivis du numéro de page
    if (window.ATELIER_CREDIT_TEXTE) for (const nm of Object.keys(zip.files).filter(f => /^word\/footer\d*\.xml$/.test(f))) {
      const fx = await zip.file(nm).async("string"), t = x(window.ATELIER_CREDIT_TEXTE) + " ";
      zip.file(nm, fx.replace(/>Apprivoiser les iA <\/w:t>/, ">" + t + "</w:t>"));
    }
    let rels = await zip.file("word/_rels/document.xml.rels").async("string");
    const addRel = (type, target, ext) => { const id = "rIdP" + (rels.match(/rIdP\d+/g) || []).length; rels = rels.replace("</Relationships>", `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${x(target)}"${ext ? ' TargetMode="External"' : ""}/></Relationships>`); return id; };
    const finish = async (body, filename, opt = {}) => {
      let doc = await zip.file("word/document.xml").async("string");
      doc = doc.replace("<w:p><w:r><w:t>{{CONTENU}}</w:t></w:r></w:p>", body);
      zip.file("word/document.xml", doc);
      zip.file("word/_rels/document.xml.rels", rels);
      Object.keys(zip.files).forEach(n => { if (zip.files[n].dir) delete zip.files[n]; }); // pas d'entrées de dossier : Word en ligne les refuse
      const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
      if (opt.blob) return blob;
      await save(blob, filename);
    };
    return { zip, addRel, finish };
  }

  async function portrait(person, A, imgs = {}) {
    const { zip, addRel, finish } = await openTemplate();
    let body = "";
    // En-tête de la partie, comme dans le cahier
    body += para(r("PARTIE 1", { b: true, color: "808080", sz: 18, sp: 20 }), '<w:spacing w:after="40"/>');
    body += para(r("Mon portrait de personne utilisatrice"), '<w:pStyle w:val="Titre1"/>');
    body += para(r(((person.prenom ? person.prenom + ", " : "") + today()) + ". ", { b: true }) + r("Ce portrait est une photo du moment, pas une étiquette."), '<w:spacing w:after="120" w:line="288" w:lineRule="auto"/>');
    // La silhouette, puis les continuums
    const alt = C.FACETS.map(f => `${f.nm} : ${A.F[f.k] == null ? "sans réponse" : A.F[f.k] + " sur 100"}`).join(", ");
    const put = (img, nm, id, cx) => { zip.file(`word/media/${nm}.png`, img.data); const rid = addRel("image", `media/${nm}.png`); return image(rid, cx, Math.round(cx * img.h / img.w), (nm === "silhouette" ? "Ma silhouette. " : "Mes six facettes. ") + alt, id, nm); };
    if (imgs.silhouette) body += put(imgs.silhouette, "silhouette", 101, 5760720);
    body += para(r("La forme est unique à chaque personne, il n'y a pas de bonne forme. Plus un point s'éloigne du centre, plus vous êtes près de la fin du continuum." + (A.tensions.length ? " Un point couleur jaune signale une facette liée à une tension." : ""), { i: true, color: "5E5E5E", sz: 18 }), '<w:spacing w:after="200"/><w:jc w:val="center"/>');
    if (imgs.continuums) {
      body += para(r("Mes six facettes, une à une"), '<w:pStyle w:val="Titre2"/>');
      body += para(r("Chaque ligne va d'un pôle à l'autre. Aucun des deux n'est meilleur.", { i: true, color: "5E5E5E", sz: 18 }), '<w:keepNext/><w:spacing w:after="60"/>');
      body += put(imgs.continuums, "facettes", 102, 5486400);
    }
    // Tensions et pistes
    if (A.tensions.length) {
      body += para(r(A.tensions.length > 1 ? "Tensions à explorer et pistes" : "Une tension à explorer et une piste"), '<w:pStyle w:val="Titre2"/>');
      A.tensions.forEach(t => {
        body += box(
          para(r(t.nm, { b: true, sz: 23 }), '<w:spacing w:after="60"/>') +
          para(r(t.txt), '<w:spacing w:after="60" w:line="276" w:lineRule="auto"/>') +
          para(r("Question : ", { b: true }) + r(t.q, { i: true }), '<w:spacing w:after="60" w:line="276" w:lineRule="auto"/>') +
          (t.piste ? para(r("Piste : ", { b: true, color: "1F4E79" }) + r(t.piste), '<w:spacing w:after="0" w:line="276" w:lineRule="auto"/>') : ""),
          "F3F5F8");
      });
    } else {
      body += para(r("Pistes"), '<w:pStyle w:val="Titre2"/>');
      body += box(para(r("Aucune tension marquée ne ressort de vos réponses. ", { b: true }) + r("Pour quelle tâche votre posture serait-elle différente? Essayez de la décrire en une phrase."), '<w:spacing w:after="0" w:line="276" w:lineRule="auto"/>'), "DCEBF7");
    }
    // Références, présentées comme dans le cahier
    body += para(r("Références"), '<w:pStyle w:val="Titre2"/>');
    C.SOURCES.forEach(src => {
      const m = src.match(/^(.*?)(https?:\/\/\S+)\s*$/);
      const rp = '<w:sz w:val="19"/><w:szCs w:val="19"/>';
      let runs = `<w:r><w:rPr>${rp}</w:rPr><w:t xml:space="preserve">${x(m ? m[1] : src)}</w:t></w:r>`;
      if (m) { const id = addRel("hyperlink", m[2], true); runs += `<w:hyperlink r:id="${id}" w:history="1"><w:r><w:rPr><w:rStyle w:val="Lienhypertexte"/>${rp}</w:rPr><w:t>${x(m[2])}</w:t></w:r></w:hyperlink>`; }
      body += `<w:p><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/><w:ind w:left="360" w:hanging="360"/></w:pPr>${runs}</w:p>`;
    });
    await finish(body, "portrait-IAg-" + fileSafe(person.prenom || "anonyme") + ".docx");
  }

  /* --------- Travail d'équipe (partie 2) --------- */
  async function teams(list, code) {
    const { finish } = await openTemplate();
    const n = list.reduce((a, t) => a + t.m.length, 0);
    let body = para(r("PARTIE 1", { b: true, color: "808080", sz: 18, sp: 20 }), '<w:spacing w:after="40"/>');
    body += para(r("Les équipes"), '<w:pStyle w:val="Titre1"/>');
    body += para(r("Séance " + code + ", " + today() + ". ", { b: true }) + r(`${list.length} équipe${list.length > 1 ? "s" : ""}, ${n} personne${n > 1 ? "s" : ""}. Les personnes en présence et à distance sont réparties séparément. Dans chaque groupe, les équipes mélangent les fonctions et les points de vue; aucune information des portraits n'apparaît ici.`), '<w:spacing w:after="160" w:line="288" w:lineRule="auto"/>');
    ["En présence", "À distance"].forEach(mode => {
      const ts = list.filter(t => (t.mode || "En présence") === mode); if (!ts.length) return;
      body += para(r(mode), '<w:pStyle w:val="Titre2"/>');
      ts.forEach(t => {
        body += box(para(r("Équipe " + t.nm, { b: true, sz: 24 }) + r(`   ${t.m.length} personne${t.m.length > 1 ? "s" : ""}`, { color: "5E5E5E", sz: 19 }), '<w:spacing w:after="80"/>') +
          t.m.map((nm, k) => para(r(nm), `<w:spacing w:after="${k === t.m.length - 1 ? 0 : 40}"/>`)).join(""), "F3F5F8");
      });
    });
    await finish(body, "equipes-" + code + ".docx");
  }


  /* --------- Parties 2 et 3, dans le gabarit du cahier --------- */
  const J = () => window.JEU;
  const QN = q => q && J().QUADS[q] ? J().QUADS[q].nm : "";
  const txtLines = s => String(s == null ? "" : s).split(/\n+/).map(t => t.trim()).filter(Boolean);
  const pbreak = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  const mono = t => `<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="17"/><w:szCs w:val="17"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const label = t => para(r(t, { b: true, color: "808080", sz: 18, sp: 20 }), '<w:spacing w:after="40"/>');
  const bul = t => para(r("•  ") + (typeof t === "string" && !t.startsWith("<w:r>") ? r(t) : t), '<w:spacing w:after="40"/><w:ind w:left="300" w:hanging="200"/>');
  /* Tableau : rows = tableaux de cellules; une cellule = texte (lignes séparées par \n) ou { t, b, fill, color, xml } */
  function grid(widths, rows, head) {
    const W = widths.reduce((a, b) => a + b, 0), bd = `<w:top w:val="single" w:sz="4" w:color="C9D1C6"/><w:left w:val="single" w:sz="4" w:color="C9D1C6"/><w:bottom w:val="single" w:sz="4" w:color="C9D1C6"/><w:right w:val="single" w:sz="4" w:color="C9D1C6"/>`;
    const cell = (c, w, isHead) => {
      const o = (c && typeof c === "object") ? c : { t: c };
      const fill = o.fill || (isHead ? "EEF2EB" : null);
      const inner = o.xml || (txtLines(o.t).length ? txtLines(o.t) : [""]).map(l => para(r(l, { b: o.b || isHead, color: o.color, sz: o.sz || 19 }), '<w:spacing w:after="40" w:line="252" w:lineRule="auto"/>')).join("");
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcBorders>${bd}</w:tcBorders>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""}<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr>${inner}</w:tc>`;
    };
    const tr = (cells, isHead) => `<w:tr><w:trPr><w:cantSplit/>${isHead ? "<w:tblHeader/>" : ""}</w:trPr>${cells.map((c, i) => cell(c, widths[i], isHead)).join("")}</w:tr>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${head ? tr(head, true) : ""}${rows.map(rw => tr(rw, false)).join("")}</w:tbl>${para("", '<w:spacing w:after="120"/>')}`;
  }

  async function feuilleEquipe(L, teamName, names, code) {
    const { finish } = await openTemplate();
    let body = label("PARTIE 2") + para(r("Feuille d’équipe"), '<w:pStyle w:val="Titre1"/>');
    body += para(r(teamName + ", " + today() + ". ", { b: true }) + r(names.length ? "Membres : " + names.join(", ") + "." : ""), '<w:spacing w:after="160"/>');
    const after = l => !l.v ? { t: "pas de variante", color: "808080" } : l.et === "reste" ? "Reste" : l.et === "bouge" ? "Déplacée vers « " + QN(l.q) + " »" : l.et === "passe" ? "On passe" : "";
    body += grid([600, 2700, 1300, 1800, 700, 1400, 2300], L.map(l => [{ t: l.num, b: true }, l.t + (l.ctx ? "\n" + l.ctx : ""), QN(l.q1), after(l), l.tests, [l.divise ? "Ça nous divise" : "", l.caia ? "Notre CAIA" : ""].filter(Boolean).join(", "), l.why]),
      ["N°", "Usage", "Quadrant choisi", "Après la variante « Et si… »", "Test", "Jetons", "Critère qui a décidé"]);
    body += para(r("Test = testée dans " + (window.ATELIER_X ? window.ATELIER_X("{outil}") : "l’outil d’IAg") + ". Séance " + code + ".", { i: true, color: "5E5E5E", sz: 18 }));
    await finish(body, "feuille-" + fileSafe(teamName) + ".docx");
  }

  async function syntheseJeu(S, code) {
    const { finish } = await openTemplate();
    let body = label("PARTIE 2 | MISE EN COMMUN") + para(r("Le jeu des cartes d’usage : synthèse du groupe"), '<w:pStyle w:val="Titre1"/>');
    body += para(r("Séance " + code + ", " + today() + ". ", { b: true }) + r(S.teams + " équipe(s). Le nombre indique combien d’équipes ont placé la carte dans chaque quadrant, après la variante « Et si… ». Les lignes en couleur ont été placées dans des quadrants différents."), '<w:spacing w:after="160"/>');
    const Q = J().QORDER;
    body += grid([600, 3000, 1100, 1150, 1000, 1150, 1300, 1500], S.rows.map(rw => { const f = rw.nbQ > 1 ? "FCF3E2" : null; return [{ t: rw.num, b: true, fill: f }, { t: rw.t, fill: f }, ...Q.map(q => ({ t: rw.n[q] ? String(rw.n[q]) : "", b: true, fill: f })), { t: rw.v ? String(rw.bouge) : "s. o.", fill: f }, { t: rw.divise ? String(rw.divise) : "", fill: f }]; }),
      ["N°", "Usage", ...Q.map(q => J().QUADS[q].nm), "Ont bougé", "Ça nous divise"]);
    body += para(r("Une tâche à éviter, une tâche à adopter"), '<w:pStyle w:val="Titre2"/>');
    body += grid([1400, 2350, 2350, 2350, 2350], S.choix.map(c => [{ t: c.team, b: true }, c.eviter, c.ev, c.adopter, c.ad]), ["Équipe", "Tâche à éviter", "Pourquoi", "Tâche à adopter", "Pourquoi"]);
    body += para(r("Nos critères, en groupe"), '<w:pStyle w:val="Titre2"/>');
    J().NOTIONS.forEach(n => { body += para(r(n.nm, { b: true }), '<w:spacing w:before="120" w:after="40"/>'); (S.crits[n.k].length ? S.crits[n.k] : [{ t: "Aucun critère.", team: "" }]).forEach(c => { body += bul(r(c.t) + (c.team ? r("  (" + c.team + ")", { color: "5E5E5E", sz: 18 }) : "")); }); });
    if (S.ajouts.length) { body += para(r("Usages ajoutés par les équipes"), '<w:pStyle w:val="Titre2"/>'); S.ajouts.forEach(a => { body += bul(r(a.t, { b: true }) + r((a.ctx ? " : " + a.ctx : "") + "  (" + a.team + (a.q ? ", " + QN(a.q) : "") + ")")); }); }
    body += box(para(r("Un usage peut avoir de la valeur sans être responsable ni éthique. ") + r("La personne utilisatrice avertie repère ces écarts et ajuste ses usages.", { b: true }), '<w:spacing w:after="0"/>'), "F3F5F8");
    await finish(body, "synthese-jeu-" + code + ".docx");
  }

  function caiaBody(c, teamName, names, md) {
    const f = c.f || {}, h = c.h || {}, R = J().RUBRIQUES;
    let body = label("PARTIE 3 | FICHE CAIA") + para(r(f.nom || "CAIA sans nom"), '<w:pStyle w:val="Titre1"/>');
    body += para(r(teamName + (names && names.length ? " (" + names.join(", ") + ")" : "") + ". ", { b: true }) + r((c.src && c.src.t) ? "Usage de départ : " + c.src.t : ""), '<w:spacing w:after="80"/>');
    if (c.phrase) body += para(r("En une phrase : ", { b: true }) + r(c.phrase, { i: true }), '<w:spacing w:after="160"/>');
    body += grid([2700, 2700, 2700, 2700], [[h.resp || "", h.version || "1", h.docs || "", h.date || today()]], ["Personne responsable", "Version de la CAIA", "Version des documents joints", "Dernière mise à jour"]);
    body += grid([2900, 7900], R.map(rb => [{ t: rb.n + ". " + rb.nm + "\n" + J().RNOTIONS[rb.notion], b: true, fill: "F3ECF4" }, { xml: (txtLines(f[rb.k]).length ? txtLines(f[rb.k]) : ["À compléter."]).map(l => para(r(l, { sz: 19, color: f[rb.k] ? null : "808080", i: !f[rb.k] }), '<w:spacing w:after="50" w:line="252" w:lineRule="auto"/>')).join("") }]), ["Élément", "Composante"]);
    body += para(r("Liste de vérification"), '<w:pStyle w:val="Titre2"/>');
    J().ESSENTIEL.forEach(e => { const ok = e.f.every(k => (f[k] || "").trim()) && (!e.test || (c.chk || {}).testOk); body += para(r(ok ? "☒  " : "☐  ") + r(e.t), '<w:spacing w:after="40"/>'); });
    body += grid([6800, 2000, 2000], R.map(rb => [rb.n + ". " + rb.nm, (f[rb.k] || "").trim() ? "Remplie" : { t: "À remplir", b: true }, rb.chk.filter((_, i) => (c.chk || {})[rb.k + i]).length + " sur " + rb.chk.length]), ["Rubrique", "État", "Critères cochés"]);
    body += para(r("Fichier SKILL.md"), '<w:pStyle w:val="Titre2"/>');
    body += para(r("À téléverser comme compétence, ou à coller dans les instructions d’un agent ou au début d’une conversation. Testez-le d’abord avec vos trois situations, sur des documents fictifs.", { i: true, color: "5E5E5E", sz: 18 }));
    body += box(md.split("\n").map(l => para(mono(l || " "), '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>')).join(""), "F3F5F1");
    return body;
  }
  async function caiaFiche(c, teamName, names) {
    const { finish } = await openTemplate();
    await finish(caiaBody(c, teamName, names, window.ATELIER_SKILLMD(c)), "fiche-CAIA-" + fileSafe(c.f && c.f.nom || teamName) + ".docx");
  }
  async function banqueCaia(list, code) {
    if (!list.length) throw Object.assign(new Error("vide"), { why: "Aucune équipe n’a encore nommé sa CAIA." });
    const { finish } = await openTemplate();
    let body = label("PARTIE 3 | BANQUE") + para(r("Banque de compétences d’agent IA"), '<w:pStyle w:val="Titre1"/>');
    body += para(r("Séance " + code + ", " + today() + ". ", { b: true }) + r(list.length + " CAIA créée(s) pendant l’atelier. Chaque fiche présente ses 13 rubriques, sa liste de vérification et le texte du fichier SKILL.md."), '<w:spacing w:after="160"/>');
    const gal = list.some(x => x.retours);
    body += gal ? grid([1600, 2900, 4700, 1600], list.map(x => [{ t: x.team, b: true }, x.c.f.nom || "", x.c.phrase || txtLines(x.c.f.desc)[0] || "", String((x.retours || {}).votes || 0)]), ["Équipe", "CAIA", "En une phrase", "Votes de la galerie"])
      : grid([1800, 3600, 5400], list.map(x => [{ t: x.team, b: true }, x.c.f.nom || "", x.c.phrase || txtLines(x.c.f.desc)[0] || ""]), ["Équipe", "CAIA", "En une phrase"]);
    list.forEach(x => {
      body += pbreak + caiaBody(x.c, x.team, x.members, x.md);
      if (x.retours) {
        const R = x.retours, com = R.com || [];
        body += para(r("Retours de la galerie"), '<w:pStyle w:val="Titre2"/>');
        body += para(r((R.votes || 0) + " personne(s) l’adopteraient. ", { b: true }) + r(com.length ? "Ce que les autres équipes en feraient :" : "Aucun commentaire reçu."), '<w:spacing w:after="80"/>');
        com.forEach(c => { body += bul(r("Je l’utiliserais pour " + c.txt.replace(/^je l[’']utiliserais pour\s*/i, "")) + (c.from ? r("  (" + c.from + ")") : "")); });
      }
    });
    await finish(body, "banque-CAIA-" + code + ".docx");
  }


  /* ======================= Kit pour jouer sur table (4 documents Word dans un ZIP) ======================= */
  const QCOL = { Ev: ["B35E2F", "F7ECE5"], En: ["8A6A1E", "F6EEDC"], G: ["5A645E", "EDF1EA"], Ad: ["0B7A43", "E3F5EA"] };
  const CATC = [["6B3F71", "F3ECF4"], ["447B5A", "E8F0EB"], ["8A6A1E", "F6EEDC"], ["0B7A43", "E3F5EA"], ["B35E2F", "F7ECE5"], ["5A645E", "F2F2F2"]];
  const catCol = cls => CATC[(+String(cls || "").replace(/\D/g, "") || 0) % CATC.length];
  const dash = '<w:top w:val="dashed" w:sz="6" w:color="9AA39C"/><w:left w:val="dashed" w:sz="6" w:color="9AA39C"/><w:bottom w:val="dashed" w:sz="6" w:color="9AA39C"/><w:right w:val="dashed" w:sz="6" w:color="9AA39C"/>';
  const pp = (runs, o = {}) => para(runs, `<w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 60 : o.after}" w:line="${o.line || 252}" w:lineRule="auto"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ""}${o.tabs || ""}`);
  const ligne = (w, lab) => pp((lab ? r(lab + " ", { b: true, sz: 18 }) : "") + "<w:r><w:tab/></w:r>", { after: 120, tabs: `<w:tabs><w:tab w:val="right" w:leader="underscore" w:pos="${w}"/></w:tabs>` });
  const cell = (w, fill, inner, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcBorders>${o.borders || dash}</w:tcBorders><w:shd w:val="clear" w:color="auto" w:fill="${fill || "FFFFFF"}"/><w:tcMar><w:top w:w="${o.mt || 140}" w:type="dxa"/><w:left w:w="${o.ml || 180}" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="${o.ml || 180}" w:type="dxa"/></w:tcMar><w:vAlign w:val="${o.va || "top"}"/></w:tcPr>${inner || pp("")}</w:tc>`;
  const table = (widths, rows, h, o = {}) => `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.map(cells => `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${h}" w:hRule="${o.rule || "exact"}"/></w:trPr>${cells.join("")}</w:tr>`).join("")}</w:tbl>`;
  const tiny = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
  const tinyBreak = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:br w:type="page"/></w:r></w:p>';
  const band = (t, col) => pp(r(t.toUpperCase(), { b: true, color: col, sz: 16, sp: 10 }), { after: 80 });

  function cardFront(c) {
    if (c.type === "usage") { const [col, bg] = catCol(c.cls);
      return [bg, band("Carte " + c.n + " | " + c.cat, col) + pp(r(c.t, { b: true, sz: 28, color: col }), { after: 100, line: 240 }) + pp(r(c.txt, { sz: 20 }), { line: 264 })
        + (c.v ? pp(r("Et si… n° " + c.v + " au verso. Tournez la carte quand l’animation l’indique.", { i: true, sz: 16, color: MUTED }), { before: 80 }) : "")]; }
    if (c.type === "defi") return ["F7ECE5", band("Défi " + c.n + " | Un cas difficile à placer", "B35E2F") + pp(r(c.t, { b: true, sz: 26, color: "B35E2F" }), { after: 80, line: 240 }) + pp(r(c.txt, { sz: 18 }), { line: 252 }) + pp(r("Questions : ", { b: true, sz: 17 }) + r(c.q, { i: true, sz: 17 }), { before: 60 })];
    return ["FFFFFF", band("Carte vierge | Notre usage", MUTED) + pp(r("Ajoutez un usage tiré de votre travail, puis classez-le.", { i: true, sz: 17, color: MUTED }), { after: 120 }) + ligne(4950, "Usage :") + ligne(4950) + ligne(4950, "Contexte (qui, pour quoi) :") + ligne(4950) + ligne(4950)];
  }
  function cardBack(c, V) {
    if (c.type === "usage" && c.v) return ["F6EEDC", band("Et si… | Variante n° " + c.v, "8A6A1E") + pp(r("Et si " + V[c.v], { b: true, sz: 26, color: "1F2A24" }), { after: 140, line: 264 })
      + pp(r("La carte reste dans son quadrant ou elle bouge? Pourquoi?", { i: true, sz: 18, color: MUTED }))];
    const [col, bg] = c.type === "usage" ? catCol(c.cls) : c.type === "defi" ? ["B35E2F", "F7ECE5"] : ["5A645E", "F2F2F2"];
    const nm = c.type === "usage" ? "Carte d’usage" : c.type === "defi" ? "Défi" : "Carte vierge";
    return [bg, pp("", { after: 700 }) + pp(r("APPRIVOISER LES iA", { b: true, sz: 18, color: col, sp: 30 }), { jc: "center", after: 120 }) + pp(r(nm, { b: true, sz: 40, color: col }), { jc: "center", after: 80 }) + pp(r(c.type === "usage" ? c.cat : c.type === "defi" ? "Un cas difficile à placer" : "Notre usage", { sz: 18, color: MUTED }), { jc: "center" })];
  }
  /* 6 cartes par page (2 colonnes, 3 rangées). Chaque recto est suivi de son verso, colonnes inversées :
     en impression recto verso automatique (bord long), chaque verso tombe derrière son recto. */
  function cardsBody(list, V) {
    const W = 5400, H = 4200; let body = "";
    for (let i = 0; i < list.length; i += 6) {
      const pg = list.slice(i, i + 6), rows = k => [pg[k * 2], pg[k * 2 + 1]];
      const front = [0, 1, 2].map(k => rows(k).map(c => c ? (([f, inn]) => cell(W, f, inn))(cardFront(c)) : cell(W, "FFFFFF", "", { borders: '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/>' })));
      const back = [0, 1, 2].map(k => rows(k).slice().reverse().map(c => c ? (([f, inn]) => cell(W, f, inn))(cardBack(c, V)) : cell(W, "FFFFFF", "", { borders: '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/>' })));
      body += table([W, W], front, H) + tinyBreak + table([W, W], back, H) + (i + 6 < list.length ? tinyBreak : tiny);
    }
    return body;
  }
  function plateauBody(Jx) {
    const Q = Jx.QUADS, pos = { Ev: "en haut à gauche", En: "en haut à droite", G: "en bas à gauche", Ad: "en bas à droite" };
    const qcell = (q, w, big) => { const [col, bg] = QCOL[q]; return cell(w, bg, pp(r(Q[q].nm, { b: true, sz: big ? 96 : 40, color: col }), { after: big ? 240 : 80, line: 240 }) + pp(r(Q[q].axe, { b: true, sz: big ? 30 : 18, color: col }), { after: 80 }) + pp(r(Q[q].desc, { sz: big ? 30 : 18 })) + (big ? pp(r("Les cartes de ce quadrant : ", { b: true, sz: 22, color: MUTED }), { before: 600 }) : ""), { borders: `<w:top w:val="single" w:sz="${big ? 48 : 24}" w:color="${col}"/><w:left w:val="single" w:sz="${big ? 48 : 24}" w:color="${col}"/><w:bottom w:val="single" w:sz="${big ? 48 : 24}" w:color="${col}"/><w:right w:val="single" w:sz="${big ? 48 : 24}" w:color="${col}"/>`, ml: big ? 400 : 200, mt: big ? 400 : 160 }); };
    const ax = (t, w) => cell(w, "FFFFFF", pp(r(t, { b: true, sz: 18, color: MUTED }), { jc: "center" }), { borders: '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/>', va: "center", ml: 40 });
    let body = label("JEU DES CARTES D’USAGE | PLATEAU") + para(r("Le plateau à quatre quadrants"), '<w:pStyle w:val="Titre1"/>');
    body += pp(r("Version en une page pour chaque table. Pour un grand plateau, imprimez les pages 2 à 5 et assemblez-les en carré : chaque page indique sa position.", { sz: 20 }), { after: 160 });
    body += table([1300, 4750, 4750], [[ax("Vigilance élevée", 1300), qcell("Ev", 4750), qcell("En", 4750)], [ax("Vigilance faible", 1300), qcell("G", 4750), qcell("Ad", 4750)]], 4600);
    body += table([1300, 4750, 4750], [[ax("", 1300), ax("Peu de valeur ajoutée", 4750), ax("Valeur ajoutée pour la tâche", 4750)]], 500);
    body += pp(r("On classe un usage dans un contexte précis, pas l’outil en général. Il n’y a pas de bonne réponse, seulement de bons arguments.", { i: true, sz: 20, color: MUTED }), { before: 160 });
    Jx.QORDER.forEach(q => { body += pbreak + pp(r("Grand plateau | Page à placer " + pos[q], { b: true, sz: 20, color: MUTED }), { after: 120 }) + table([10800], [[qcell(q, 10800, true)]], 11800) + tiny; });
    return body;
  }
  function jetonsBody(Jx, nTeams) {
    let body = label("JEU DES CARTES D’USAGE | À DÉCOUPER") + para(r("Jetons et cartes de vote"), '<w:pStyle w:val="Titre1"/>');
    body += pp(r("Par équipe : 3 jetons « Ça nous divise », 2 « On passe », 1 « Test 1 », 1 « Test 2 » et 1 « Notre CAIA ». Cette page compte les jetons de " + nTeams + " équipe(s).", { sz: 20 }), { after: 160 });
    const nb = { divise: 3, passe: 2, test1: 1, test2: 1, caia: 1 }, jet = [];
    for (let t = 0; t < nTeams; t++) Jx.JETONS.forEach(j => { for (let k = 0; k < (nb[j.k] || 1); k++) jet.push(j); });
    const JC = { divise: ["6B3F71", "F3ECF4"], passe: ["5A645E", "EDF1EA"], test1: ["447B5A", "E8F0EB"], test2: ["447B5A", "E8F0EB"], caia: ["12291F", "E3F5EA"] };
    const rows = []; for (let i = 0; i < jet.length; i += 4) rows.push([0, 1, 2, 3].map(k => { const j = jet[i + k]; if (!j) return cell(2700, "FFFFFF", "", { borders: '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/>' }); const [c, bg] = JC[j.k] || ["5A645E", "F2F2F2"]; return cell(2700, bg, pp(r("JETON", { b: true, sz: 14, color: c, sp: 20 }), { jc: "center", after: 40 }) + pp(r(j.nm, { b: true, sz: 24, color: c }), { jc: "center", line: 240 }), { va: "center" }); }));
    body += table([2700, 2700, 2700, 2700], rows, 1250);
    const Q = Jx.QUADS;
    for (let t = 0; t < nTeams; t++) {
      body += pbreak + label("VOTE ÉCLAIR | ÉQUIPE " + (t + 1)) + para(r("Cartes de vote éclair"), '<w:pStyle w:val="Titre2"/>');
      body += pp(r("Chaque personne reçoit les quatre cartes d’une même rangée. Pour chaque carte d’usage, chacune choisit son quadrant en secret, puis toute l’équipe retourne sa carte en même temps. Discutez des écarts avant de placer la carte.", { sz: 19 }), { after: 120 });
      const vr = []; for (let k = 0; k < 6; k++) vr.push(Jx.QORDER.map(q => { const [c, bg] = QCOL[q]; return cell(2700, bg, pp(r(Q[q].court, { b: true, sz: 40, color: c }), { jc: "center", after: 0, line: 240 }) + pp(r(Q[q].nm, { b: true, sz: 20, color: c }), { jc: "center" }), { va: "center" }); }));
      body += table([2700, 2700, 2700, 2700], vr, 1500);
    }
    return body;
  }
  function feuillesBody(Jx) {
    const cards = Jx.CARTES;
    let body = label("JEU DES CARTES D’USAGE | FEUILLE D’ÉQUIPE") + para(r("Feuille d’équipe"), '<w:pStyle w:val="Titre1"/>');
    body += ligne(10700, "Équipe :") + ligne(10700, "Membres :");
    body += pp(r("Q1 = premier quadrant. Et si = la carte reste (R) ou bouge (B). Quadrants : Év = À éviter, En = À encadrer, G = Gadget, Ad = À adopter.", { sz: 17, color: MUTED }), { after: 100 });
    body += grid([700, 3300, 800, 900, 900, 1500, 2700], cards.map(c => [String(c.n), c.t, "", c.v ? "R / B" : "", "", "", ""]).concat(["A", "B", "C"].map(v => ["Usage " + v, "", "", "", "", "", ""])).concat(Jx.DEFIS.map(d => ["D" + d.n, d.t, "", "", "", "", ""])), ["N°", "Usage", "Q1", "Et si", "Final", "Jetons", "Ce qui a décidé"]);
    body += para(r("Pour la plénière : une tâche à éviter, une tâche à adopter"), '<w:pStyle w:val="Titre2"/>');
    body += grid([2200, 2600, 6000], [["À éviter", "Carte n° :", ""], ["À adopter", "Carte n° :", ""]], ["", "Carte", "Pourquoi"]);
    body += para(r("Nos critères"), '<w:pStyle w:val="Titre2"/>');
    Jx.NOTIONS.forEach(n => { body += pp(r(n.nm + " : ", { b: true, sz: 20 }) + r(n.q, { i: true, sz: 18, color: MUTED }), { before: 80 }) + ligne(10700) + ligne(10700); });
    body += pbreak + para(r("Tests dans l’outil d’IAg"), '<w:pStyle w:val="Titre2"/>');
    [1, 2].forEach(k => { body += pp(r("Test " + k, { b: true, sz: 22 }), { before: 120 }); Jx.TESTS.forEach(f => { body += ligne(10700, f.nm + " :"); if (!f.short) body += ligne(10700); }); });
    return body;
  }
  function caiaVierge(Jx) {
    const chk = t => pp(r("☐  ", { sz: 20 }) + r(t, { sz: 19 }), { after: 60 });
    let body = pbreak + label("PARTIE 3 | FICHE CAIA À REMPLIR") + para(r("Notre compétence d’agent IA (CAIA)"), '<w:pStyle w:val="Titre1"/>');
    body += ligne(10700, "Équipe :") + ligne(10700, "Usage de départ :") + ligne(10700, "Personne(s) responsable(s) :") + ligne(10700, "Version et date :");
    body += para(r("Avant de remplir la fiche"), '<w:pStyle w:val="Titre2"/>'); Jx.AVANT.forEach(a => { body += chk(a.t); });
    Jx.RUBRIQUES.forEach(rb => {
      body += pp(r(rb.n + ". " + rb.nm, { b: true, sz: 24, color: PLUM }), { before: 200, after: 40 }) + pp(r(rb.ce, { i: true, sz: 18, color: MUTED }), { after: 60 });
      const nl = ["etapes", "exemple", "interaction", "tests"].includes(rb.k) ? 6 : rb.short ? 1 : 3; for (let i = 0; i < nl; i++) body += ligne(10700);
    });
    body += para(r("Liste de vérification : l’essentiel"), '<w:pStyle w:val="Titre2"/>'); Jx.ESSENTIEL.forEach(e => { body += chk(e.t); });
    body += para(r("Avant de partager"), '<w:pStyle w:val="Titre2"/>'); Jx.PARTAGER.forEach(e => { body += chk(e.t); });
    return body;
  }
  function guideBody(Jx, k) {
    let body = label("GUIDE D’ANIMATION | VERSION SUR TABLE") + para(r(k.titre || "Apprivoiser l’IA générative"), '<w:pStyle w:val="Titre1"/>');
    body += pp(r(today() + ". ", { b: true }) + r("Ce guide accompagne le kit imprimé. Le jeu se joue en équipes de 3 à 6 personnes, autour d’un plateau. Il ne demande aucun appareil, sauf pour les tests dans l’outil d’IAg et pour la partie 3 si les équipes veulent la saisir à l’écran."), { after: 160, line: 288 });
    body += para(r("Matériel à imprimer"), '<w:pStyle w:val="Titre2"/>');
    [["1-Cartes-recto-verso", "Un jeu par équipe. Impression recto verso automatique, sur le bord long, sur papier épais si possible. Découpez sur les pointillés : chaque verso est déjà derrière son recto."],
     ["2-Plateau", "La page 1 pour chaque table. Les pages 2 à 5, assemblées, forment un grand plateau pour la plénière."],
     ["3-Jetons-et-feuilles", "Les jetons (une page pour " + k.nTeams + " équipes), une page de cartes de vote éclair par équipe, une feuille d’équipe par équipe et une fiche CAIA par équipe."],
     ["4-Guide-animation", "Ce guide, pour la personne qui anime."]].forEach(([f, d]) => { body += bul(r(f + " : ", { b: true }) + r(d)); });
    body += para(r("Déroulement"), '<w:pStyle w:val="Titre2"/>');
    const tot = k.deroule.reduce((a, s) => a + (s.min || 0), 0);
    body += pp(r("Durée totale prévue : environ " + Math.round(tot / 5) * 5 + " minutes.", { b: true }), { after: 80 });
    body += grid([2200, 900, 4300, 3400], k.deroule.map(s => [{ t: s.nm, b: true }, (s.min || 0) + " min", s.table || s.d || "", s.anim || ""]), ["Étape", "Durée", "Ce que font les équipes", "Ce que fait l’animation"]);
    body += para(r("Les quatre quadrants"), '<w:pStyle w:val="Titre2"/>');
    body += grid([2200, 3600, 5000], Jx.QORDER.map(q => [{ t: Jx.QUADS[q].nm, b: true }, Jx.QUADS[q].axe, Jx.QUADS[q].desc]), ["Quadrant", "Position", "En bref"]);
    body += para(r("Les trois critères"), '<w:pStyle w:val="Titre2"/>');
    Jx.NOTIONS.forEach(n => { body += bul(r(n.nm + " : ", { b: true }) + r(n.q)); });
    body += para(r("Les cartes d’usage"), '<w:pStyle w:val="Titre2"/>');
    body += grid([600, 1900, 3800, 4500], Jx.CARTES.map(c => [String(c.n), c.cat, { t: c.t, b: true }, c.v ? "Et si " + Jx.VARIANTES[c.v] : ""]), ["N°", "Catégorie", "Usage", "Variante « Et si… »"]);
    if (Jx.DEFIS.length) { body += para(r("Les défis"), '<w:pStyle w:val="Titre2"/>'); Jx.DEFIS.forEach(d => { body += bul(r("Défi " + d.n + " | " + d.t + ". ", { b: true }) + r(d.txt + " ") + r(d.q, { i: true })); }); }
    body += para(r("Les règles en bref"), '<w:pStyle w:val="Titre2"/>');
    [["Vote éclair", "Pour chaque carte, chaque personne choisit sa carte de vote en secret, puis tout le monde la retourne en même temps. S’il y a un écart, on en discute avant de placer la carte."],
     ["Et si…", "Quand vous l’annoncez, les équipes retournent les cartes qui portent un numéro de variante. La carte reste dans son quadrant ou elle bouge? L’équipe note sa décision sur la feuille."],
     ["Jetons", "« Ça nous divise » marque un désaccord à présenter en plénière. « On passe » met une carte de côté. « Test 1 » et « Test 2 » marquent les cartes à tester dans l’outil d’IAg. « Notre CAIA » marque l’usage qui servira à la partie 3."],
     ["Avocat du diable", "Tirez une équipe au sort. Elle choisit une carte qui a divisé le groupe et défend le quadrant opposé (À éviter et À adopter, À encadrer et Gadget) pendant deux minutes. Le groupe vote à main levée : convaincu, en partie ou pas convaincu."],
     ["Galerie des CAIA", "Affichez les fiches CAIA au mur. Chaque personne circule, colle un papillon adhésif « Je l’utiliserais pour… » sur les fiches des autres équipes, puis une gommette sur celle qu’elle adopterait."]].forEach(([t, d]) => { body += bul(r(t + " : ", { b: true }) + r(d)); });
    return body;
  }
  async function kitTable(k) {
    const Jx = window.JEU, JSZip = await zipLib(), out = new JSZip();
    const all = Jx.CARTES.map(c => ({ ...c, type: "usage" })).concat(Jx.DEFIS.map(d => ({ ...d, type: "defi" }))).concat([1, 2, 3, 4, 5, 6].map(() => ({ type: "vierge" })));
    const docs = [["1-Cartes-recto-verso.docx", cardsBody(all, Jx.VARIANTES)], ["2-Plateau.docx", plateauBody(Jx)], ["3-Jetons-et-feuilles.docx", jetonsBody(Jx, k.nTeams) + pbreak + feuillesBody(Jx) + caiaVierge(Jx)], ["4-Guide-animation.docx", guideBody(Jx, k)]];
    for (const [nm, body] of docs) { const { finish } = await openTemplate(); out.file(nm, await finish(body, nm, { blob: true })); }
    const blob = await out.generateAsync({ type: "blob", compression: "DEFLATE" });
    await save(blob, "kit-table-" + fileSafe(k.titre || "atelier") + ".zip");
  }

  return { kitTable, lib, portrait, teams, save, saveText, fileSafe, feuilleEquipe, syntheseJeu, caiaFiche, banqueCaia };
})();
