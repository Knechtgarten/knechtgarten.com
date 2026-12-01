/* kg-vorrat.js – Offerte zugesagt → Auftrag in den Arbeitsvorrat des Einsatzplaners
   Seit 2026-12-01 (2. Fassung): kein Fenster mehr, sondern eine Leiste unten (wie Gmail beim Markieren).
   KG.vorratAuswahl(sb, offerteId, { einzeln, onFertig(ids) }):
     - erste Offerte öffnet die Leiste; weitere Offerten desselben Kunden kommen mit «Zugesagt» dazu (Offertenliste)
     - andere Kunden sind in der Liste ausgegraut (tr[data-kid]); × bricht ab, nichts wird geändert
     - Abschliessen: Offerten → zugesagt, EIN Balken im Planer-Vorrat (Titel = Kunde, Länge = Vorarbeiter-Std ÷ 9 + Zusatztage),
       Gruppe aus dem Offertentyp (Pool/Wassergarten → Pool, sonst Gartenbau). Liegt schon ein Balken des Kunden im Vorrat: Offerten dort dazu.
     - Offerten-Karte im Pendenzen-Offerten-Board → Liste «Zugesagt» (nur Anzeige). */
(function(){
  const KG = window.KG = window.KG || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const ic = (n, s) => (KG.icon ? KG.icon(n, s || 14) : '');
  const halbe = x => Math.round(x * 2) / 2;
  const chf = n => 'CHF ' + Number(n || 0).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Vorarbeiter-Stunden aus der Kalkulation (Personalaufwand)
  const vorarbStd = o => ((o.kosten_snapshot?.gruppen) || []).flatMap(g => g.zeilen || []).filter(z => !z.geloescht && /vorarbeiter|polier/i.test(z.bezeichnung || '') && /^std/i.test(z.einheit || '')).reduce((s, z) => s + (Number(z.menge) || 0), 0);
  const gruppeVon = typ => /pool|wassergarten/i.test(typ || '') ? 'pool' : /pflege/i.test(typ || '') ? 'pflege' : 'bau';

  function css(){
    if(document.getElementById('kgv-css')) return;
    const st = document.createElement('style'); st.id = 'kgv-css';
    st.textContent = `
.kgv-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:10050;width:max-content;max-width:calc(100% - 32px);box-sizing:border-box;background:#323E4E;color:#fff;border-radius:12px;box-shadow:0 12px 36px rgba(50,62,78,.35);padding:10px 12px 10px 16px;display:flex;flex-direction:column;gap:6px;font-family:-apple-system,"Segoe UI",Arial,sans-serif;font-size:13px;}
.kgv-bar .r{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.kgv-bar b.k{font-size:14px;}
.kgv-bar .chips{display:flex;gap:6px;flex-wrap:wrap;}
.kgv-bar .chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 4px 0 9px;border-radius:99px;background:rgba(255,255,255,.14);font-size:12px;white-space:nowrap;}
.kgv-bar .chip button{all:unset;cursor:pointer;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;color:rgba(255,255,255,.75);} .kgv-bar .chip button:hover{background:rgba(255,255,255,.18);color:#fff;}
.kgv-bar .sum{color:rgba(255,255,255,.8);white-space:nowrap;}
.kgv-bar label{display:inline-flex;align-items:center;gap:6px;color:rgba(255,255,255,.8);white-space:nowrap;}
.kgv-bar input{width:58px;height:28px;border:0;border-radius:7px;padding:0 8px;font:inherit;font-size:13px;color:#232B35;box-sizing:border-box;}
.kgv-bar .sp{flex:1;min-width:8px;}
.kgv-bar .btn{all:unset;cursor:pointer;height:30px;padding:0 14px;border-radius:8px;font-weight:600;display:inline-flex;align-items:center;white-space:nowrap;}
.kgv-bar .btn.pr{background:#fff;color:#323E4E;} .kgv-bar .btn.gh{border:1px solid rgba(255,255,255,.4);color:#fff;}
.kgv-bar .btn.lade{opacity:.6;pointer-events:none;}
.kgv-bar .x{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:rgba(255,255,255,.8);} .kgv-bar .x:hover{background:rgba(255,255,255,.14);color:#fff;}
.kgv-bar .hint{font-size:11.5px;color:rgba(255,255,255,.65);}
.kgv-bar .frage{font-weight:600;}
.kgv-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#323E4E;color:#fff;padding:10px 16px;border-radius:8px;font-size:13.5px;z-index:10060;box-shadow:0 8px 24px rgba(0,0,0,.2);font-family:-apple-system,"Segoe UI",Arial,sans-serif;}
.kgv-toast.f{background:#B4655F;}`;
    document.head.appendChild(st);
  }
  function toast(t, fehler){ const d = document.createElement('div'); d.className = 'kgv-toast' + (fehler ? ' f' : ''); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), fehler ? 5000 : 3600); }

  // Offerten-Karte im Pendenzen-Offerten-Board → Liste «Zugesagt» (die neueste offene Karte desselben Kunden). Fehler still.
  async function karteZugesagt(sb, kundeId){
    try {
      const { data: b } = await sb.from('pendenz_board').select('id').eq('typ', 'offerten').limit(1); if(!b?.length) return;
      const { data: ls } = await sb.from('pendenz_liste').select('id,art_id').eq('board_id', b[0].id); const z = (ls || []).find(l => l.art_id === 'of_zugesagt'); if(!z) return;
      const auf = (ls || []).filter(l => /^of_/.test(l.art_id) && !['of_zugesagt', 'of_abgesagt'].includes(l.art_id)).map(l => l.id); if(!auf.length) return;
      const { data: pz } = await sb.from('pendenz').select('id,liste_seit').eq('kunde_id', kundeId).eq('erledigt', false).in('liste_id', auf).order('liste_seit', { ascending: false }).limit(1);
      if(pz?.length) await sb.from('pendenz').update({ liste_id: z.id, gruppe_id: null, offerte_status: 'zugesagt' }).eq('id', pz[0].id);
    } catch(e){}
  }

  // Liste: gewählte Offerten hervorheben, andere Kunden ausgrauen (Zeilen mit data-oid / data-kid)
  function markieren(){
    let st = document.getElementById('kgv-dyn'); if(!st){ st = document.createElement('style'); st.id = 'kgv-dyn'; document.head.appendChild(st); }
    if(!A){ st.textContent = ''; return; }
    st.textContent = `tr[data-kid]:not([data-kid="${A.kid}"]){opacity:.35;}`
      + A.sel.map(o => `tr[data-oid="${o.id}"]>td{background:#E7F0D6 !important;}`).join('');
  }

  let A = null; // aktuelle Auswahl: { sb, kid, kname, sel:[{id,offertnummer,titel,betrag_total,std,typ}], einzeln, onFertig, frage }

  function zeichne(){
    let bar = document.getElementById('kgvBar');
    if(!A){ bar?.remove(); markieren(); return; }
    css();
    if(!bar){ bar = document.createElement('div'); bar.className = 'kgv-bar'; bar.id = 'kgvBar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Arbeitsvorrat'); document.body.appendChild(bar); bind(bar); }
    const zus = bar.querySelector('#kgvZ')?.value ?? A.zus ?? '';
    const tot = A.sel.reduce((s, o) => s + (Number(o.betrag_total) || 0), 0);
    if(A.frage){
      bar.innerHTML = `<div class="r"><span class="frage">${esc(A.kname)} hat noch ${A.frage} weitere offene Offerte${A.frage > 1 ? 'n' : ''}. Nur ${A.sel.length === 1 ? 'diese eine' : 'diese ' + A.sel.length} übernehmen?</span><span class="sp"></span>
        <button type="button" class="btn gh" data-kv="zurueck">Zurück</button><button type="button" class="btn pr" data-kv="ok">Ja, abschliessen</button></div>`;
    } else {
      bar.innerHTML = `<div class="r"><b class="k">${esc(A.kname)}</b>
        <span class="chips">${A.sel.map(o => `<span class="chip" title="${esc(o.titel || '')}">${esc(o.offertnummer || 'Offerte')}${A.einzeln ? '' : `<button type="button" data-kvx="${o.id}" aria-label="Offerte ${esc(o.offertnummer || '')} herausnehmen">${ic('x', 11)}</button>`}</span>`).join('')}</span>
        <span class="sum">${chf(tot)}</span>
        <label>Zusätzliche Tage <input type="number" id="kgvZ" min="0" step="0.5" placeholder="0" value="${esc(zus)}"></label>
        <span class="sp"></span><button type="button" class="btn pr" data-kv="fertig">Abschliessen</button>
        <button type="button" class="x" data-kv="abbruch" title="Abbrechen – nichts wird geändert" aria-label="Abbrechen">${ic('x', 16)}</button></div>
        ${A.einzeln ? '' : '<div class="hint">Weitere Offerten dieses Kunden: in der Liste beim Status «Zugesagt» wählen.</div>'}`;
    }
    markieren();
  }
  function bind(bar){
    bar.addEventListener('input', e => { if(e.target.id === 'kgvZ' && A) A.zus = e.target.value; });
    bar.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.id === 'kgvZ'){ e.preventDefault(); abschliessen(false); } });
    bar.addEventListener('click', e => {
      const x = e.target.closest('[data-kvx]'); if(x){ A.sel = A.sel.filter(o => o.id !== x.dataset.kvx); if(!A.sel.length) A = null; zeichne(); return; }
      const b = e.target.closest('[data-kv]'); if(!b || !A) return;
      const k = b.dataset.kv;
      if(k === 'abbruch'){ A = null; zeichne(); }
      else if(k === 'zurueck'){ A.frage = 0; zeichne(); }
      else if(k === 'fertig') abschliessen(false);
      else if(k === 'ok') abschliessen(true);
    });
  }
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && A && !e.defaultPrevented && !document.querySelector('.kgv-bar .frage') && document.activeElement?.closest?.('#kgvBar')){ A = null; zeichne(); } });

  async function ladeOfferte(sb, id){
    const { data } = await sb.from('offerte').select('id,titel,offertnummer,betrag_total,kunde_id,status,kosten_snapshot,offertentyp(name)').eq('id', id).maybeSingle();
    return data ? { id: data.id, titel: data.titel, offertnummer: data.offertnummer, betrag_total: data.betrag_total, kunde_id: data.kunde_id, std: vorarbStd(data), typ: data.offertentyp?.name || '' } : null;
  }

  KG.vorratAuswahl = async function(sb, offId, opt = {}){
    css();
    if(A && A.sel.some(o => o.id === offId)) return;
    const o = await ladeOfferte(sb, offId);
    if(!o) return toast('Offerte nicht gefunden.', true);
    if(!o.kunde_id) return toast('Die Offerte hat keinen Kunden – bitte zuerst einen Kunden wählen.', true);
    if(A && A.kid !== o.kunde_id) return toast(`Erst den Auftrag für ${A.kname} abschliessen oder mit × abbrechen.`, true);
    if(!A){
      const { data: k } = await sb.from('kunde').select('id,name').eq('id', o.kunde_id).maybeSingle();
      A = { sb, kid: o.kunde_id, kname: k?.name || 'Kunde', sel: [], einzeln: !!opt.einzeln, onFertig: opt.onFertig || null, frage: 0, zus: '' };
    }
    A.sel.push(o); A.frage = 0; zeichne();
    setTimeout(() => document.querySelector('#kgvBar .btn.pr')?.focus(), 0);
  };
  KG.vorratAktiv = () => !!A;

  async function abschliessen(bestaetigt){
    if(!A) return; const sb = A.sb, ids = A.sel.map(o => o.id);
    const btn = document.querySelector('#kgvBar .btn.pr'); btn?.classList.add('lade');
    try {
      const [{ data: offen }, { data: vr }, { data: ei }] = await Promise.all([
        sb.from('offerte').select('id,status').eq('kunde_id', A.kid),
        sb.from('planer_vorrat').select('id,tage,offerte_ids,zusatz_tage').eq('kunde_id', A.kid).order('erstellt_am', { ascending: true }),
        sb.from('planer_einsatz').select('id,offerte_ids').eq('kunde_id', A.kid).not('offerte_ids', 'is', null)]);
      const verplant = new Set([...(vr || []), ...(ei || [])].flatMap(x => x.offerte_ids || []));
      // Nichts vergessen? Weitere offene Offerten des Kunden (nicht zugesagt/abgelehnt, nicht schon im Planer)
      if(!bestaetigt && !A.einzeln){
        const rest = (offen || []).filter(x => !ids.includes(x.id) && !verplant.has(x.id) && !['zugesagt', 'abgelehnt'].includes(x.status)).length;
        if(rest){ A.frage = rest; zeichne(); return; }
      }
      const neu = A.sel.filter(o => !verplant.has(o.id)), zus = Math.max(0, Number(A.zus) || 0);
      const std = neu.reduce((s, o) => s + (o.std || 0), 0), otage = std > 0 ? Math.max(.5, halbe(std / 9)) : 0;
      // Offerten → zugesagt
      const { error: e1 } = await sb.from('offerte').update({ status: 'zugesagt', bestaetigt_am: new Date().toISOString().slice(0, 10) }).in('id', ids).neq('status', 'zugesagt'); if(e1) throw e1;
      let text;
      if(!neu.length) text = 'Zugesagt – war schon im Einsatzplaner';
      else {
        const V = (vr || [])[0];
        if(V){ // Balken des Kunden liegt schon im Vorrat: Offerten dazu, Länge wächst mit
          const { error } = await sb.from('planer_vorrat').update({ offerte_ids: [...new Set([...(V.offerte_ids || []), ...neu.map(o => o.id)])], tage: halbe((Number(V.tage) || 0) + otage + zus), zusatz_tage: ((Number(V.zusatz_tage) || 0) + zus) || null }).eq('id', V.id); if(error) throw error;
          text = `Zum Auftrag ${A.kname} im Arbeitsvorrat dazugenommen`;
        } else {
          const tage = halbe(otage + zus) || 1;
          const { data: { user } } = await sb.auth.getUser(), ME = user?.id;
          const { data: pl } = await sb.from('planer_person').select('id').eq('benutzer_id', ME).eq('ist_projektleiter', true).maybeSingle();
          const bereich = neu.some(o => gruppeVon(o.typ) === 'pool') ? 'pool' : gruppeVon(neu[0].typ);
          const { error } = await sb.from('planer_vorrat').insert({ kunde_id: A.kid, titel: A.kname, tage, bereich, offerte_ids: neu.map(o => o.id), zusatz_tage: zus || null, projektleiter_id: pl ? pl.id : null, erstellt_von: ME }); if(error) throw error;
          text = `Im Arbeitsvorrat: ${A.kname} · ${tage.toLocaleString('de-CH')} Tage`;
        }
      }
      karteZugesagt(sb, A.kid);
      const fertig = A.onFertig; A = null; zeichne(); toast(text);
      if(fertig) fertig(ids);
    } catch(e){ btn?.classList.remove('lade'); toast('Speichern fehlgeschlagen: ' + (e?.message || e), true); }
  }
})();
