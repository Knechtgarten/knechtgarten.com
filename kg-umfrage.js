/* kg-umfrage.js – Umfragen (2026-12-10): Balken auf dem Handy + Ausfüllen, gemeinsame Teile für umfragen-live-v1.html
   KG.umfrage.VORLAGEN        – Kleider, Firmenessen, Ausflug, Eigene
   KG.umfrage.ARTIKEL         – Kleider/Material (gleich wie Kleider-Ausgabe), mit Grösse: nur Kleider
   KG.umfrage.balken(el, sb)  – offene Umfragen der angemeldeten Person als Balken, Antippen = ausfüllen
   KG.umfrage.text(u, a)      – Antwort kurz als Text (Auswertung, PDF)
   Tabellen: umfrage, umfrage_antwort (RLS: eigene Antwort nur solange läuft + Frist nicht vorbei) */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ic = (n, s = 16) => KG.icon(n, s);
  const ARTIKEL = [['tshirt', 'T-Shirt', 1], ['pullover', 'Pullover', 1], ['jacke', 'Jacke', 1], ['hose', 'Hose', 1], ['schuhe', 'Schuhe', 1], ['handschuhe', 'Handschuhe', 1], ['baumschere', 'Baumschere', 0], ['saege', 'Säge', 0]];
  const VORLAGEN = { kleider: 'Kleiderbestellung', essen: 'Firmenessen', ausflug: 'Firmenausflug', eigen: 'Eigene Umfrage', bildung: 'Bildungsbericht' };
  // Bildungsbericht (Aufbau wie SDBB-Formular, eigener Stil): Abschnitte 1–4 beurteilen die Vorarbeiter (A–D), 5–6 das Büro, 7 der Lehrling
  const BB = [
    { nr: 1, t: 'Fachkompetenz', p: [['1.1', 'Ausbildungsstand', 'Gesamtbeurteilung gemäss den Bildungszielen im Bildungsplan'], ['1.2', 'Arbeitsqualität', 'Genauigkeit, Sorgfalt'],
      ['1.3', 'Arbeitsmenge, Arbeitstempo', 'Zeitaufwand für sachgerechte Ausführung der Arbeiten'], ['1.4', 'Umsetzung der Berufskenntnisse', 'Verbindung von Theorie und Praxis']] },
    { nr: 2, t: 'Methodenkompetenz', p: [['2.1', 'Arbeitstechnik', 'Arbeitsplatz einrichten, Einsatz der Mittel, Aufträge überdenken, Rückfragen'], ['2.2', 'Vernetztes Denken und Handeln', 'Arbeitsabläufe verstehen, eigene Beiträge, Verbesserungsvorschläge'],
      ['2.3', 'Umgang mit Mitteln und Betriebseinrichtungen', 'Ökologisches Verhalten, Materialverbrauch, Entsorgung, Pflege der Maschinen und Geräte'], ['2.4', 'Lern- und Arbeitsstrategie', 'Eigenes Lernen steuern, Abläufe erklären und zeigen']] },
    { nr: 3, t: 'Sozialkompetenz', p: [['3.1', 'Teamfähigkeit, Konfliktfähigkeit', 'Beitrag zum Betriebsklima, Ehrlichkeit, Umgang mit Kritik'], ['3.2', 'Zusammenarbeit', 'Verständnis für andere, sich in andere einfühlen'],
      ['3.3', 'Information und Kommunikation', 'Sich verständlich ausdrücken, Sichtweise anderer berücksichtigen, Informationen weitergeben'], ['3.4', 'Kundenorientiertes Handeln', 'Umgang mit Kunden, Kundenwünsche erfassen, Hilfsbereitschaft, Freundlichkeit']] },
    { nr: 4, t: 'Selbstkompetenz', p: [['4.1', 'Selbstständigkeit, eigenverantwortliches Handeln', 'Eigeninitiative, Verantwortungsbewusstsein, eigene Beiträge'], ['4.2', 'Zuverlässigkeit, Belastbarkeit', 'Pünktlichkeit, Termine einhalten, Durchhaltewille'],
      ['4.3', 'Umgangsformen', 'Verhalten und Auftreten, Freundlichkeit, äussere Erscheinung'], ['4.4', 'Motivation', 'Einstellung zum Beruf, Begeisterung, Lernbereitschaft']] },
    { nr: 5, t: 'Lerndokumentation', buero: true, p: [['5.1', 'Sachliche Richtigkeit, Vollständigkeit', ''], ['5.2', 'Sauberkeit, Darstellung, Übersichtlichkeit', '']] },
    { nr: 6, t: 'Leistungen in Berufsfachschule und überbetrieblichen Kursen', buero: true, p: [['6.1', 'Semesterzeugnis', ''], ['6.2', 'Überbetriebliche Kurse (üK)', ''], ['6.3', 'Freikurse, Stützkurse', '']] }
  ];
  const BB_ABC = { A: 'Anforderungen übertroffen', B: 'Anforderungen erfüllt', C: 'knapp erfüllt, Fördermassnahmen nötig', D: 'nicht erfüllt, besondere Massnahmen nötig' };
  const BB7 = [['fach', 'Fachkompetenz'], ['methode', 'Methodenkompetenz'], ['klima', 'Betriebsklima'], ['foerderung', 'Persönliche Förderung']];
  const BB7S = ['sehr gut', 'gut', 'knapp genügend', 'ungenügend'];
  const bbVa = () => BB.filter(a => !a.buero);   // was die Vorarbeiter beurteilen
  const bbN = () => bbVa().reduce((s, a) => s + a.p.length, 0);
  const AUSFLUG = [['halbtax', 'Halbtax'], ['ga', 'GA'], ['kein', 'Kein Abo'], ['nicht', 'Kann nicht dabei sein']];
  const datum = v => { if(!v) return ''; const [j, m, t] = String(v).slice(0, 10).split('-'); return `${+t}.${+m}.${j}`; };
  const menus = u => ((u.einstellung || {}).menus || []).map((m, i) => ({ ...m, nr: i + 1 })).filter(m => m.an);

  // Antwort kurz als Text (für Tabelle, PDF)
  function text(u, a){
    if(!a) return '';
    if(u.vorlage === 'essen'){ if(a.kommt === false) return 'kann nicht';
      return [a.menu ? 'Menü ' + a.menu : 'kommt', a.begl_name ? `Begleitung ${a.begl_name}${a.begl_menu ? ' (Menü ' + a.begl_menu + ')' : ''}` : ''].filter(Boolean).join(' · '); }
    if(u.vorlage === 'bildung'){ if(a.s7) return 'Beurteilung der Ausbildung (Abschnitt 7) ausgefüllt';
      const n = Object.values(a.r || {}).filter(Boolean).length; return `${n} von ${bbN()} Punkten beurteilt`; }
    if(u.vorlage === 'ausflug') return (AUSFLUG.find(x => x[0] === a.wahl) || [, ''])[1];
    if(u.vorlage === 'kleider'){ if(a.nichts) return 'braucht nichts';
      return ARTIKEL.filter(x => (a.art || {})[x[0]]?.n > 0).map(x => `${a.art[x[0]].n}× ${x[1]}${a.art[x[0]].gr ? ' ' + a.art[x[0]].gr : ''}`).join(', '); }
    const f = (u.einstellung || {}).fragen || []; return f.map((q, i) => { const v = (a.f || [])[i]; return v === undefined || v === '' || v === null ? '' : `${q.text}: ${v === true ? 'Ja' : v === false ? 'Nein' : v}`; }).filter(Boolean).join(' · ');
  }

  const CSS = `
.umf-b{display:flex;align-items:center;gap:10px;margin:8px 0;padding:11px 13px;border-radius:12px;background:#F2F4C9;border:1px solid #D1DB5F;color:#323E4E;font:inherit;font-size:14.5px;text-align:left;width:100%;box-sizing:border-box;cursor:pointer;}
.umf-b b{font-weight:600;} .umf-b small{display:block;color:#6B7079;font-size:12.5px;margin-top:1px;} .umf-b .umf-r{margin-left:auto;color:#8B9097;display:inline-flex;} .umf-b .umf-r svg{transform:rotate(-90deg);}
.umf-b.rot{background:#FBEDEA;border-color:#F0CFC8;} .umf-b.rot small{color:#A63A52;}
.umf-b.ok{background:#fff;border-color:#E1E5E9;} .umf-b.ok .umf-ic{color:#5B7A2E;}
.umf-b .umf-ic{display:inline-flex;flex:none;}
.umf-ov{position:fixed;inset:0;z-index:1400;background:rgba(35,43,53,.4);display:flex;align-items:flex-end;justify-content:center;}
.umf-sh{background:#F5F7F9;width:min(520px,100%);max-height:94vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px 16px 22px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:#323E4E;}
@media (min-width:700px){ .umf-ov{align-items:center;} .umf-sh{border-radius:16px;} }
.umf-kopf{display:flex;align-items:flex-start;gap:10px;} .umf-kopf h2{margin:0;font-size:19px;flex:1;} .umf-kopf small{display:block;font-size:13px;color:#6B7079;font-weight:400;margin-top:2px;}
.umf-x{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;border:1px solid #DDE2E8;background:#fff;display:inline-flex;align-items:center;justify-content:center;color:#6B7079;flex:none;}
.umf-hw{background:#fff;border:1px solid #E1E5E9;border-radius:10px;padding:10px 12px;font-size:14px;white-space:pre-line;}
.umf-t{font-size:12px;color:#6B7079;text-transform:uppercase;letter-spacing:.04em;font-weight:600;margin-top:6px;}
.umf-ow{display:flex;gap:6px;align-items:stretch;} .umf-ow .umf-k{flex:1;min-width:0;} .umf-i{all:unset;cursor:pointer;flex:none;width:46px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #DDE2E8;border-radius:10px;background:#fff;color:#323E4E;margin:3px 0;}
.umf-io{z-index:1450;} .umf-ib{background:#fff;border:1px solid #E1E5E9;border-radius:12px;overflow:hidden;min-height:120px;display:flex;align-items:center;justify-content:center;color:#8B9097;font-size:13px;} .umf-ib img{display:block;width:100%;height:auto;}
.umf-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.umf-k{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid #DDE2E8;border-radius:10px;padding:12px;font-size:15px;text-align:center;justify-content:center;min-height:48px;}
.umf-k.l{text-align:left;} .umf-k small{font-size:13px;color:#4B5563;}
.umf-k.on{border:2px solid #323E4E;background:#D6E7F4;font-weight:600;padding:11px;}
.umf-f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#6B7079;}
.umf-f input,.umf-f textarea{font:inherit;font-size:15px;padding:10px;border:1px solid #DDE2E8;border-radius:8px;color:#323E4E;background:#fff;}
.umf-z{display:grid;grid-template-columns:1fr 64px auto;gap:8px;align-items:center;background:#fff;border:1px solid #E1E5E9;border-radius:10px;padding:8px 10px;font-size:15px;}
.umf-z input{font:inherit;font-size:14px;padding:7px;border:1px solid #DDE2E8;border-radius:7px;width:100%;box-sizing:border-box;text-align:center;}
.umf-z.ohne{grid-template-columns:1fr auto;}
.umf-n{display:inline-flex;align-items:center;gap:6px;} .umf-n button{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;border:1px solid #DDE2E8;background:#F5F7F9;text-align:center;line-height:34px;font-size:19px;}
.umf-n b{min-width:20px;text-align:center;font-variant-numeric:tabular-nums;}
.umf-send{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;font-size:16px;font-weight:600;padding:14px;border-radius:10px;background:#323E4E;color:#fff;margin-top:6px;}
.umf-send[disabled]{opacity:.5;cursor:default;}
.umf-fuss{font-size:12.5px;color:#6B7079;text-align:center;}
.umf-bb{background:#fff;border:1px solid #E1E5E9;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;font-size:14.5px;}
.umf-bb small{color:#6B7079;font-size:12.5px;margin-top:-4px;}
.umf-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;} .umf-4 .umf-k{min-height:40px;padding:8px 4px;font-size:13px;} .umf-4 .umf-k.on{padding:7px 3px;}
.umf-4.abc .umf-k{font-size:17px;font-weight:600;}
.umf-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#323E4E;color:#fff;border-radius:8px;padding:9px 14px;font-size:13.5px;z-index:1500;}
.umf-toast.err{background:#A63A52;}`;
  const css = () => { if(document.getElementById('umf-css')) return; const s = document.createElement('style'); s.id = 'umf-css'; s.textContent = CSS; document.head.appendChild(s); };
  const toast = (t, err) => { const d = document.createElement('div'); d.className = 'umf-toast' + (err ? ' err' : ''); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), err ? 5000 : 2000); };

  // Balken: offene Umfragen der angemeldeten Person
  async function balken(el, sb){
    if(!el) return; css();
    const { data: { session } } = await sb.auth.getSession(); if(!session) return; const ich = session.user.id;
    const heute = new Date().toISOString().slice(0, 10);
    const { data: us } = await sb.from('umfrage').select('*').eq('status', 'laeuft').contains('teilnehmer', [ich]).order('frist', { ascending: true, nullsFirst: false });
    const offen = (us || []).filter(u => !u.frist || u.frist >= heute);
    if(!offen.length){ el.innerHTML = ''; return; }
    const { data: as } = await sb.from('umfrage_antwort').select('umfrage_id,antwort').eq('benutzer_id', ich).in('umfrage_id', offen.map(u => u.id));
    const A = new Map((as || []).map(a => [a.umfrage_id, a.antwort]));
    el.innerHTML = offen.map(u => { const a = A.get(u.id), rot = !a && (u.erinnert || []).includes(ich);
      return `<button type="button" class="umf-b${a ? ' ok' : rot ? ' rot' : ''}" data-umf="${u.id}"><span class="umf-ic">${ic(a ? 'check' : 'notiz', 18)}</span><span><b>Umfrage: ${esc(u.titel)}</b>
        <small>${a ? 'Beantwortet · antippen zum Ändern' : rot ? 'Bitte noch ausfüllen' + (u.frist ? ' · bis ' + datum(u.frist) : '') : u.frist ? 'bis ' + datum(u.frist) : 'Bitte ausfüllen'}</small></span><span class="umf-r">${ic('chev', 14)}</span></button>`; }).join('');
    el.querySelectorAll('[data-umf]').forEach(b => b.onclick = () => { const u = offen.find(x => x.id === b.dataset.umf); ausfuellen(u, A.get(u.id), sb, ich, () => balken(el, sb)); });
  }

  // Ausfüllen (Blatt von unten)
  async function ausfuellen(u, alt, sb, ich, fertig){
    css(); const E = u.einstellung || {};
    const a = JSON.parse(JSON.stringify(alt || {}));
    if(u.vorlage === 'kleider' && !alt){ // Grössen aus Kontakte › Kleider vorschlagen
      const { data: b } = await sb.from('benutzer').select('kleider').eq('id', ich).maybeSingle(); const kl = (b && b.kleider) || {};
      a.art = {}; (E.artikel || []).forEach(k => { a.art[k] = { n: 0, gr: kl[k] || '' }; }); }
    if(u.vorlage === 'eigen') a.f = a.f || [];
    const lern = u.vorlage === 'bildung' && E.lernender === ich;   // Lehrling selbst: nur Abschnitt 7
    if(u.vorlage === 'bildung'){ if(lern){ a.s7 = a.s7 || {}; } else { a.r = a.r || {}; a.b = a.b || {}; } }
    const ov = document.createElement('div'); ov.className = 'umf-ov'; ov.innerHTML = '<div class="umf-sh" role="dialog" aria-modal="true"></div>'; document.body.appendChild(ov);
    const sh = ov.firstChild, zu = () => { ov.remove(); removeEventListener('keydown', esck); }, esck = e => { if(e.key === 'Escape') zu(); };
    addEventListener('keydown', esck); ov.addEventListener('click', e => { if(e.target === ov) zu(); });
    const k_ = (attr, on, inner) => `<button type="button" class="umf-k${on ? ' on' : ''}" ${attr}>${inner}</button>`;
    const k = (attr, on, inner, cls = '') => `<button type="button" class="umf-k${on ? ' on' : ''}${cls ? ' ' + cls : ''}" ${attr}>${inner}</button>`;
    function zeichne(){
      let h = `<div class="umf-kopf"><h2>${esc(u.titel)}<small>${[u.datum ? datum(u.datum) : '', u.frist ? 'Antwort bis ' + datum(u.frist) : ''].filter(Boolean).join(' · ')}</small></h2><button type="button" class="umf-x" data-zu aria-label="Schliessen">${ic('x', 16)}</button></div>`
        + (u.hinweis ? `<div class="umf-hw">${esc(u.hinweis)}</div>` : '');
      if(u.vorlage === 'essen'){
        h += `<div class="umf-2">${k('data-kommt="1"', a.kommt === true, 'Ich komme')}${k('data-kommt="0"', a.kommt === false, 'Kann nicht')}</div>`;
        if(a.kommt){ h += '<div class="umf-t">Mein Menü</div>' + menus(u).map(m => k(`data-menu="${m.nr}"`, a.menu === m.nr, `<b>Menü ${m.nr}</b>${m.text ? `<small>${esc(m.text)}</small>` : ''}`, 'l')).join('');
          if(E.begleitung){ h += `<div class="umf-t">Begleitung</div><label class="umf-f">Name (leer = ohne Begleitung)<input type="text" data-bn value="${esc(a.begl_name || '')}" autocomplete="off"></label>`;
            if(a.begl_name) h += `<div class="umf-2">${menus(u).map(m => k(`data-bmenu="${m.nr}"`, a.begl_menu === m.nr, 'Menü ' + m.nr)).join('')}</div>`; } } }
      else if(u.vorlage === 'ausflug') h += AUSFLUG.map(([v, l]) => k(`data-wahl="${v}"`, a.wahl === v, l)).join('');
      else if(u.vorlage === 'kleider'){
        h += k('data-nichts', !!a.nichts, 'Ich brauche nichts');
        if(!a.nichts) h += (E.artikel || []).map(kk => { const ar = ARTIKEL.find(x => x[0] === kk); if(!ar) return ''; const z = a.art[kk] = a.art[kk] || { n: 0, gr: '' }, max = +((E.max || {})[kk]) || 9;
          return `<div class="umf-z${ar[2] ? '' : ' ohne'}"><span>${ar[1]}${max < 9 ? ` <small style="color:#8B9097">max. ${max}</small>` : ''}</span>${ar[2] ? `<input type="text" data-gr="${kk}" value="${esc(z.gr || '')}" placeholder="Grösse" aria-label="Grösse ${ar[1]}">` : ''}
            <span class="umf-n"><button type="button" data-minus="${kk}" aria-label="weniger">−</button><b>${z.n || 0}</b><button type="button" data-plus="${kk}" data-max="${max}" aria-label="mehr">+</button></span></div>`; }).join(''); }
      else if(u.vorlage === 'bildung' && lern){
        h += `<div class="umf-hw">Wie beurteilst du deine Ausbildung im ${E.semester}. Semester?</div><div class="umf-t">Erhaltene betriebliche Ausbildung</div>`;
        h += BB7.map(([k, l]) => `<div class="umf-bb"><b>${l}</b><div class="umf-4">${BB7S.map(s => k_(`data-s7="${k}" data-v="${s}"`, a.s7[k] === s, s)).join('')}</div></div>`).join('');
        h += `<label class="umf-f">Begründungen und Ergänzungen<textarea rows="3" data-b7="b71">${esc(a.b71 || '')}</textarea></label>`;
        h += `<div class="umf-t">Betreuung durch die Berufsbildnerin / den Berufsbildner</div><div class="umf-bb"><div class="umf-4">${BB7S.map(s => k_(`data-s7="betreuung" data-v="${s}"`, a.s7.betreuung === s, s)).join('')}</div></div>`;
        h += `<label class="umf-f">Begründungen und Ergänzungen<textarea rows="3" data-b7="b72">${esc(a.b72 || '')}</textarea></label>`; }
      else if(u.vorlage === 'bildung'){
        const n = Object.values(a.r).filter(Boolean).length;
        h += `<div class="umf-hw">Wie erlebst du ${esc(E.lernender_name || 'den Lehrling')} bei der Arbeit (${E.semester}. Semester)? A = übertroffen, B = erfüllt, C = knapp erfüllt, D = nicht erfüllt. Was du nicht beurteilen kannst, lässt du leer.</div>`;
        bbVa().forEach(ab => { h += `<div class="umf-t">${ab.nr}. ${ab.t}</div>`;
          ab.p.forEach(([nr, t, z]) => { h += `<div class="umf-bb"><b>${nr} ${t}</b>${z ? `<small>${z}</small>` : ''}<div class="umf-4 abc">${['A', 'B', 'C', 'D'].map(x => k_(`data-bb="${nr}" data-v="${x}"`, a.r[nr] === x, x)).join('')}</div></div>`; });
          h += `<label class="umf-f">Bemerkung zu ${ab.t} (freiwillig)<textarea rows="2" data-bbb="${ab.nr}">${esc(a.b[ab.nr] || '')}</textarea></label>`; });
        h += `<div class="umf-fuss">${n} von ${bbN()} Punkten beurteilt</div>`; }
      else (E.fragen || []).forEach((q, i) => { const v = a.f[i];
        h += `<div class="umf-t">${esc(q.text || 'Frage ' + (i + 1))}</div>`;
        if(q.art === 'janein') h += `<div class="umf-2">${k(`data-fj="${i}" data-v="1"`, v === true, 'Ja')}${k(`data-fj="${i}" data-v="0"`, v === false, 'Nein')}</div>`;
        else if(q.art === 'auswahl') h += (q.optionen || []).filter(Boolean).map(o => { const inf = (q.info || {})[o];
          return inf && (inf.text || inf.bild) ? `<div class="umf-ow">${k(`data-fa="${i}" data-v="${esc(o)}"`, v === o, esc(o))}<button type="button" class="umf-i" data-fi="${i}" data-v="${esc(o)}" aria-label="Infos zu ${esc(o)}">${ic('info', 18)}</button></div>`
            : k(`data-fa="${i}" data-v="${esc(o)}"`, v === o, esc(o)); }).join('');
        else if(q.art === 'zahl') h += `<label class="umf-f"><input type="number" inputmode="decimal" data-fz="${i}" value="${v ?? ''}"></label>`;
        else h += `<label class="umf-f"><textarea rows="2" data-ft="${i}">${esc(v || '')}</textarea></label>`; });
      const ok = u.vorlage === 'essen' ? a.kommt === false || (a.kommt && (!menus(u).length || a.menu) && (!a.begl_name || !menus(u).length || a.begl_menu))
        : u.vorlage === 'ausflug' ? !!a.wahl : u.vorlage === 'bildung' ? (lern ? Object.keys(a.s7).length > 0 : Object.values(a.r).some(Boolean)) : true;
      h += `<button type="button" class="umf-send" data-send${ok ? '' : ' disabled'}>${alt ? 'Änderung senden' : 'Senden'}</button><div class="umf-fuss">${u.frist ? 'Bis ' + datum(u.frist) + ' kannst du die Antwort noch ändern.' : 'Du kannst die Antwort später noch ändern.'}</div>`;
      sh.innerHTML = h;
    }
    sh.addEventListener('click', async e => { const t = e.target.closest('button'); if(!t) return; const d = t.dataset;
      if(d.zu !== undefined) return zu();
      if(d.kommt) a.kommt = d.kommt === '1';
      else if(d.menu) a.menu = +d.menu; else if(d.bmenu) a.begl_menu = +d.bmenu; else if(d.wahl) a.wahl = d.wahl;
      else if(d.nichts !== undefined) a.nichts = !a.nichts;
      else if(d.minus) a.art[d.minus].n = Math.max(0, (a.art[d.minus].n || 0) - 1);
      else if(d.plus) a.art[d.plus].n = Math.min(+d.max, (a.art[d.plus].n || 0) + 1);
      else if(d.bb) a.r[d.bb] = a.r[d.bb] === d.v ? '' : d.v;   // nochmals tippen = leer (kann ich nicht beurteilen)
      else if(d.s7) a.s7[d.s7] = d.v;
      else if(d.fj) a.f[+d.fj] = d.v === '1'; else if(d.fa) a.f[+d.fa] = d.v;
      else if(d.fi){ const q = (E.fragen || [])[+d.fi], inf = (q?.info || {})[d.v] || {}; return infoZeigen(d.v, inf, sb, () => { a.f[+d.fi] = d.v; zeichne(); }); }
      else if(d.send !== undefined){ if(t.disabled) return; t.disabled = true;
        if(u.vorlage === 'essen' && a.kommt === false){ delete a.menu; delete a.begl_name; delete a.begl_menu; }
        const { error } = await sb.from('umfrage_antwort').upsert({ umfrage_id: u.id, benutzer_id: ich, antwort: a, am: new Date().toISOString() }, { onConflict: 'umfrage_id,benutzer_id' });
        if(error){ t.disabled = false; return toast('Senden hat nicht geklappt: ' + error.message, true); }
        toast('Danke, gesendet'); zu(); if(fertig) fertig(); return; }
      zeichne(); });
    sh.addEventListener('input', e => { const t = e.target, d = t.dataset;
      if(d.bn !== undefined){ const vorher = !!a.begl_name; a.begl_name = t.value.trim(); if(!!a.begl_name !== vorher){ zeichne(); const n = sh.querySelector('[data-bn]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
      else if(d.bbb) a.b[d.bbb] = t.value; else if(d.b7) a[d.b7] = t.value;
      else if(d.gr) a.art[d.gr].gr = t.value.trim(); else if(d.fz) a.f[+d.fz] = t.value === '' ? null : +t.value; else if(d.ft) a.f[+d.ft] = t.value; });
    zeichne();
  }

  // Info zu einer Auswahl-Antwort (2026-12-15): Foto (Speicher «umfrage») + Beschrieb, «Diese wählen»
  async function infoZeigen(titel, inf, sb, waehlen){
    const ov = document.createElement('div'); ov.className = 'umf-ov umf-io';
    ov.innerHTML = `<div class="umf-sh" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><div class="umf-kopf"><h2>${esc(titel)}</h2><button type="button" class="umf-x" data-zu aria-label="Schliessen">${ic('x', 16)}</button></div>
      ${inf.bild ? '<div class="umf-ib"><span>Bild lädt …</span></div>' : ''}${inf.text ? `<div class="umf-hw">${esc(inf.text)}</div>` : ''}<button type="button" class="umf-send" data-ok>Diese wählen</button></div>`;
    document.body.appendChild(ov); const zu = () => ov.remove();
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-zu]')) zu(); else if(e.target.closest('[data-ok]')){ zu(); waehlen(); } });
    if(inf.bild){ const { data } = await sb.storage.from('umfrage').createSignedUrl(inf.bild, 3600); const b = ov.querySelector('.umf-ib'); if(b) b.innerHTML = data?.signedUrl ? `<img src="${data.signedUrl}" alt="${esc(titel)}">` : '<span>Bild nicht verfügbar</span>'; }
  }
  KG.umfrage = { BB, BB_ABC, BB7, BB7S, bbVa, VORLAGEN, ARTIKEL, AUSFLUG, menus, text, datum, balken, ausfuellen, infoZeigen };
})();
