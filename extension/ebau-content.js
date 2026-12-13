// ============================================================================
// eBau Bern (portal.ebau.apps.be.ch): Baugesuch aus «Pläne & Bewill.» ausfüllen.
//
// Das Tool schickt über kg-seite.js einen Auftrag { titel, antworten[] } in
// chrome.storage.local (kg_ebau_auftrag, 1 Tag gültig). Hier erscheint dann im
// geöffneten Dossier unten rechts ein Kasten «Ausfüllen». Gespeichert wird über
// dieselbe Schnittstelle, die die eBau-Seite selbst benutzt (Caluma GraphQL,
// /graphql/, Anmeldung der Seite):
//   - nur leere Felder, Vorhandenes bleibt stehen
//   - nur Dossiers, die noch nicht eingereicht sind
//   - Einreichen klickt immer ein Mensch
// Dokumente: dateien [{ name, url (signiert, Supabase), frage (Upload-Feld) }] -> POST /api/v1/attachments
// Eine Antwort: { frage, name, wert } | { frage, name, zeilen:[{slug: wert}] } (Tabelle)
//               | { frage, name, wahlText } (Auswahl nach Text, z. B. Gemeinde)
// ============================================================================
(function () {
  const KEY = 'kg_ebau_auftrag', GUELTIG = 24 * 60 * 60 * 1000;
  const NAVY = '#323E4E', ROT = '#A63A52', GRUEN = '#3F7D3F';
  let kasten = null, laeuft = false, ergebnis = null, letzteNr = null;

  const instanzNr = () => (location.pathname.match(/^\/instances\/(\d+)(\/|$)/) || [])[1] || null;
  function token() {
    try { return JSON.parse(localStorage.getItem('ember_simple_auth-session')).authenticated.access_token; } catch (_) { return null; }
  }
  async function gql(query, variables) {
    const r = await fetch('/graphql/', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token(), 'Accept-Language': 'de' },
      body: JSON.stringify({ query, variables })
    });
    if (!r.ok) throw new Error('eBau antwortet mit Fehler ' + r.status);
    const j = await r.json();
    if (j.errors && j.errors.length) throw new Error(j.errors[0].message);
    return j.data;
  }
  const uuid = id => { try { const s = atob(id); return s.includes(':') ? s.split(':').pop() : id; } catch (_) { return id; } };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  // Caluma-Fragetyp -> welche Speicher-Mutation
  const ART = { TextQuestion: 'String', TextareaQuestion: 'String', ChoiceQuestion: 'String', DynamicChoiceQuestion: 'String',
    IntegerQuestion: 'Integer', FloatQuestion: 'Float', MultipleChoiceQuestion: 'List', DynamicMultipleChoiceQuestion: 'List',
    DateQuestion: 'Date', TableQuestion: 'Table' };
  function wandle(art, w) {
    if (art === 'Integer') { const n = parseInt(String(w).replace(/[^\d-]/g, ''), 10); if (isNaN(n)) throw new Error('keine Zahl'); return n; }
    if (art === 'Float') { const n = parseFloat(String(w).replace(',', '.')); if (isNaN(n)) throw new Error('keine Zahl'); return n; }
    if (art === 'List') return Array.isArray(w) ? w.map(String) : [String(w)];
    return String(w);
  }
  async function speichere(art, frage, dok, wert) {
    const m = 'saveDocument' + art + 'Answer';
    await gql(`mutation($input: SaveDocument${art}AnswerInput!){ ${m}(input: $input){ answer { id } } }`, { input: { question: frage, document: dok, value: wert } });
  }
  const OPT = 'options { edges { node { slug label } } }';
  async function fragen(slugs) {
    const d = await gql(`query($s: [String]!){ allQuestions(filter: [{ slugs: $s }]){ edges { node { slug __typename
      ... on ChoiceQuestion { ${OPT} } ... on MultipleChoiceQuestion { ${OPT} } ... on DynamicChoiceQuestion { ${OPT} } ... on DynamicMultipleChoiceQuestion { ${OPT} }
      ... on TableQuestion { rowForm { slug questions { edges { node { slug __typename ... on ChoiceQuestion { ${OPT} } ... on MultipleChoiceQuestion { ${OPT} } } } } } } } } } }`, { s: slugs });
    const M = new Map();
    for (const e of d.allQuestions.edges) M.set(e.node.slug, e.node);
    return M;
  }
  const optionen = q => (q && q.options ? q.options.edges.map(e => e.node) : []);
  function pruefeWahl(q, wert) {   // Auswahlfelder: nur bekannte Optionen speichern
    const o = optionen(q).map(x => x.slug);
    if (!o.length || !/^(Choice|MultipleChoice)Question$/.test(q.__typename)) return;
    const liste = Array.isArray(wert) ? wert : [wert];
    const falsch = liste.filter(w => !o.includes(w));
    if (falsch.length) throw new Error('Auswahl gibt es nicht: ' + falsch.join(', '));
  }

  async function dossier(nr) {
    const d = await gql(`query($n: GenericScalar){ allCases(filter: [{ metaValue: [{ key: "camac-instance-id", value: $n }] }]){ edges { node { meta document { id form { slug }
      answers { edges { node { question { slug } __typename ... on StringAnswer { s: value } ... on IntegerAnswer { i: value } ... on FloatAnswer { f: value }
      ... on ListAnswer { l: value } ... on DateAnswer { d: value } ... on TableAnswer { t: value { id } } } } } } } } } }`, { n: Number(nr) });
    const c = d.allCases.edges[0] && d.allCases.edges[0].node;
    if (!c || !c.document) throw new Error('Dossier ' + nr + ' nicht gefunden.');
    const vorhanden = new Set();
    for (const { node: a } of c.document.answers.edges) {
      const w = a.s ?? a.i ?? a.f ?? a.l ?? a.d ?? a.t;
      if (w != null && w !== '' && !(Array.isArray(w) && !w.length)) vorhanden.add(a.question.slug);
    }
    return { dok: uuid(c.document.id), form: c.document.form.slug, eingereicht: !!(c.meta && c.meta['submit-date']), vorhanden };
  }

  async function ausfuellen() {
    if (laeuft) return;
    const nr = instanzNr();
    const { [KEY]: auftrag } = await chrome.storage.local.get(KEY);
    if (!nr || !auftrag) return;
    if (!token()) { ergebnis = { fehler: 'Nicht bei eBau angemeldet.' }; return zeichne(auftrag); }
    laeuft = true; ergebnis = null; zeichne(auftrag);
    const ok = [], schon = [], nein = [];
    try {
      const D = await dossier(nr);
      if (D.eingereicht) throw new Error('Dieses Dossier ist schon eingereicht. Ausfüllen nur bei neuen Dossiers.');
      const Q = await fragen(auftrag.antworten.map(a => a.frage));
      for (const a of auftrag.antworten) {
        const q = Q.get(a.frage), art = q && ART[q.__typename];
        try {
          if (!q || !art) throw new Error('Feld gibt es in diesem Formular nicht');
          if (D.vorhanden.has(a.frage)) { schon.push(a.name); continue; }
          if (art === 'Table') {
            const rf = q.rowForm; if (!rf) throw new Error('Tabelle ohne Zeilenformular');
            const RQ = new Map(rf.questions.edges.map(e => [e.node.slug, e.node]));
            const ids = [], luecken = [];
            for (const z of a.zeilen || []) {
              const neu = await gql('mutation($input: SaveDocumentInput!){ saveDocument(input: $input){ document { id } } }', { input: { form: rf.slug } });
              const rid = uuid(neu.saveDocument.document.id);
              for (const [slug, w] of Object.entries(z)) {
                const rq = RQ.get(slug), rart = rq && ART[rq.__typename];
                if (!rq || !rart || rart === 'Table') { luecken.push(slug); continue; }
                try { const v = wandle(rart, w); pruefeWahl(rq, v); await speichere(rart, slug, rid, v); } catch (e) { luecken.push(slug); }
              }
              ids.push(rid);
            }
            if (!ids.length) throw new Error('keine Zeile');
            await speichere('Table', a.frage, D.dok, ids);
            ok.push(a.name + (luecken.length ? ' (ohne ' + luecken.length + ' Feld' + (luecken.length > 1 ? 'er' : '') + ')' : ''));
            continue;
          }
          let wert = a.wert;
          if (a.wahlText != null) {
            const t = norm(a.wahlText), o = optionen(q);
            const tr = o.find(x => norm(x.label) === t) || o.find(x => norm(x.label).startsWith(t + ' ')) || o.find(x => t.startsWith(norm(x.label)));
            if (!tr) throw new Error('«' + a.wahlText + '» nicht in der Auswahl');
            wert = art === 'List' ? [tr.slug] : tr.slug;
          }
          const v = wandle(art, wert);
          pruefeWahl(q, v);
          await speichere(art, a.frage, D.dok, v);
          ok.push(a.name);
        } catch (e) { nein.push(a.name + ': ' + (e.message || e)); }
      }
      // Dokumente: wie die eBau-Seite selbst (POST /api/v1/attachments, Abschnitt 1 = Gesuchsteller, question = Upload-Feld)
      const dateien = auftrag.dateien || [];
      if (dateien.length) {
        const kopf = { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.api+json' };
        const vr = await fetch('/api/v1/attachments?instance=' + encodeURIComponent(nr), { headers: kopf, credentials: 'include' });
        const vj = vr.ok ? await vr.json() : { data: [] };
        const da = new Set((vj.data || []).map(x => x.attributes && x.attributes.name));
        for (const f of dateien) {
          try {
            if (da.has(f.name)) { schon.push(f.name); continue; }
            const r = await fetch(f.url);
            if (!r.ok) throw new Error('Datei nicht erreichbar (' + r.status + ')');
            const blob = await r.blob();
            const fd = new FormData();
            fd.append('instance', nr); fd.append('attachment_sections', '1'); fd.append('question', f.frage);
            fd.append('path', new File([blob], f.name, { type: blob.type || 'application/pdf' }));
            const u = await fetch('/api/v1/attachments', { method: 'POST', headers: kopf, credentials: 'include', body: fd });
            if (!u.ok) throw new Error('eBau lehnt ab (' + u.status + ')');
            ok.push('Dokument: ' + f.name);
          } catch (e) { nein.push(f.name + ': ' + (e.message || e)); }
        }
      }
      ergebnis = { ok, schon, nein };
      if (ok.length) await chrome.storage.local.remove(KEY);   // erledigt: nicht aus Versehen in ein zweites Dossier
    } catch (e) {
      ergebnis = { fehler: e.message || String(e), ok, schon, nein };
    } finally { laeuft = false; zeichne(auftrag); }
  }

  // ---------- Kasten unten rechts ----------
  function knopf(text, haupt) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.style.cssText = `all:unset;box-sizing:border-box;cursor:pointer;padding:7px 14px;border-radius:8px;font:600 13px/1.2 -apple-system,Segoe UI,Arial,sans-serif;
      ${haupt ? `background:#fff;color:${NAVY};` : 'background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);'}`;
    return b;
  }
  function liste(titel, arr, farbe) {
    if (!arr || !arr.length) return '';
    return `<div style="margin-top:8px"><div style="font-weight:600;color:${farbe || '#fff'}">${esc(titel)} (${arr.length})</div>
      <div style="opacity:.85;font-size:12px;max-height:120px;overflow:auto">${arr.map(esc).join('<br>')}</div></div>`;
  }
  function zeichne(auftrag) {
    const nr = instanzNr();
    if (!auftrag && !ergebnis) { if (kasten) { kasten.remove(); kasten = null; } return; }
    if (!kasten) {
      kasten = document.createElement('div');
      kasten.style.cssText = `position:fixed;right:16px;bottom:16px;z-index:2147483647;width:330px;padding:14px 16px;border-radius:12px;
        font:13px/1.45 -apple-system,Segoe UI,Arial,sans-serif;color:#fff;background:${NAVY};box-shadow:0 8px 24px rgba(0,0,0,.28)`;
      document.body.appendChild(kasten);
    }
    const kopf = `<div style="font-weight:700;letter-spacing:.02em;margin-bottom:4px">Knechtgarten · Baugesuch ausfüllen</div>`;
    let html = kopf, knoepfe = [];
    if (laeuft) html += `<div>Wird ausgefüllt …</div>`;
    else if (ergebnis) {
      if (ergebnis.fehler) html += `<div style="background:${ROT};padding:6px 8px;border-radius:6px;margin-top:4px">${esc(ergebnis.fehler)}</div>`;
      html += liste('Ausgefüllt', ergebnis.ok) + liste('Schon ausgefüllt, nicht geändert', ergebnis.schon) + liste('Nicht möglich', ergebnis.nein, '#F2B8C3');
      if (ergebnis.ok && ergebnis.ok.length) html += `<div style="margin-top:8px;opacity:.85;font-size:12px">Zum Anzeigen die Seite neu laden. Alles prüfen und ergänzen – einreichen tust du selbst.</div>`;
      const neu = knopf('Seite neu laden', true); neu.onclick = () => location.reload();
      const zu = knopf('Schliessen'); zu.onclick = () => { ergebnis = null; zeichne(null); };
      knoepfe = ergebnis.ok && ergebnis.ok.length ? [neu, zu] : [zu];
    } else if (auftrag) {
      const nd = (auftrag.dateien || []).length;
      html += `<div>${esc(auftrag.titel || 'Gesuch')}</div><div style="opacity:.8;font-size:12px">${auftrag.antworten.length} Angaben${nd ? ' und ' + nd + ' Dokumente' : ''} aus «Pläne & Bewill.»</div>`;
      if (nr) {
        html += `<div style="opacity:.8;font-size:12px;margin-top:6px">Es werden nur leere Felder ausgefüllt${nd ? ', Dokumente, die schon im Dossier liegen, werden übersprungen' : ''}.</div>`;
        const los = knopf('Ausfüllen', true); los.onclick = () => ausfuellen();
        knoepfe.push(los);
      } else html += `<div style="opacity:.85;font-size:12px;margin-top:6px">Neues Dossier «Baugesuch» anlegen oder öffnen, dann hier ausfüllen.</div>`;
      const weg = knopf('Verwerfen'); weg.onclick = async () => { await chrome.storage.local.remove(KEY); zeichne(null); };
      knoepfe.push(weg);
    }
    kasten.innerHTML = html;
    if (knoepfe.length) {
      const reihe = document.createElement('div');
      reihe.style.cssText = 'display:flex;gap:8px;margin-top:12px';
      knoepfe.forEach(k => reihe.appendChild(k));
      kasten.appendChild(reihe);
    }
  }

  async function pruefen() {
    if (laeuft || ergebnis) return;
    const nr = instanzNr();
    if (nr === letzteNr && kasten) return;
    letzteNr = nr;
    const { [KEY]: a } = await chrome.storage.local.get(KEY);
    if (a && Date.now() - (a.zeit || 0) > GUELTIG) { await chrome.storage.local.remove(KEY); return zeichne(null); }
    zeichne(a || null);
  }
  chrome.storage.onChanged.addListener((c, bereich) => { if (bereich === 'local' && c[KEY]) { letzteNr = undefined; pruefen(); } });
  const start = () => { pruefen(); setInterval(pruefen, 1000); };   // eBau wechselt die Seiten ohne neu zu laden
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
