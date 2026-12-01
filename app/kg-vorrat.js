/* kg-vorrat.js – Offerte zugesagt → Auftrag in den Arbeitsvorrat des Einsatzplaners (2026-12-01)
   Ersetzt den Umweg über die Pendenzen: Offertentool (Offerte, Offertenliste) ruft KG.vorratZusage(sb, offerteId) auf.
   Fenster: Titel, Offerten des Kunden anhaken (Offertentool + Easybill), Zusatztage, Reservation, Gartenbau/Pflege/Pool, Projekt erstellen.
   Gespeichert in planer_vorrat (offerte_ids, easybill_nr, zusatz_tage, zusatz_text); beim Einplanen übernimmt der Planer diese Felder in den Balken.
   Liegt die Offerte schon im Vorrat oder ist sie eingeplant: dasselbe Fenster zum Anpassen.
   Dazu: passende Offerten-Karte im Pendenzen-Offerten-Board in die Liste «Zugesagt» legen (nur Anzeige, keine Verbindung zum Planer). */
(function(){
  const KG = window.KG = window.KG || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const ic = (n, s) => (KG.icon ? KG.icon(n, s || 14) : '');
  const halbe = x => Math.round(x * 2) / 2;
  const chf = n => n == null ? '' : 'CHF ' + Number(n).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const datum = d => d ? new Date(d).toLocaleDateString('de-CH') : '';
  // Vorarbeiter-Stunden aus der Kalkulation (Personalaufwand) – wie bisher in den Pendenzen
  const vorarbStd = o => ((o.kosten_snapshot?.gruppen) || []).flatMap(g => g.zeilen || []).filter(z => !z.geloescht && /vorarbeiter|polier/i.test(z.bezeichnung || '') && /^std/i.test(z.einheit || '')).reduce((s, z) => s + (Number(z.menge) || 0), 0);

  function css(){
    if(document.getElementById('kgv-css')) return;
    const st = document.createElement('style'); st.id = 'kgv-css';
    st.textContent = `
.kgv-bg{position:fixed;inset:0;background:rgba(50,62,78,.35);z-index:10050;display:flex;align-items:flex-start;justify-content:center;padding:60px 16px;overflow:auto;font-family:-apple-system,"Segoe UI",Arial,sans-serif;}
.kgv{width:min(640px,100%);background:#fff;border-radius:12px;box-shadow:0 18px 48px rgba(50,62,78,.25);padding:18px 20px;display:flex;flex-direction:column;gap:12px;color:#232B35;}
.kgv h2{margin:0;font-size:17px;display:flex;align-items:center;gap:8px;} .kgv h2 span{flex:1;}
.kgv .kgv-x{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#8B9097;} .kgv .kgv-x:hover{background:#F5F7F9;color:#323E4E;}
.kgv .kgv-hint{font-size:13px;color:#6B7079;margin:0;}
.kgv label.kgv-fl,.kgv .kgv-fl{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6B7079;}
.kgv input[type=text],.kgv input[type=number]{height:34px;border:1px solid #D5DBE1;border-radius:8px;padding:0 10px;font:inherit;font-size:13.5px;box-sizing:border-box;width:100%;color:#232B35;}
.kgv .kgv-ofl{display:flex;flex-direction:column;border:1px solid #D5DBE1;border-radius:8px;max-height:min(340px,40vh);overflow:auto;}
.kgv .kgv-oz{display:flex;align-items:center;gap:10px;padding:7px 10px;border-bottom:1px solid #EEF1F4;cursor:pointer;font-size:13px;color:#232B35;}
.kgv .kgv-oz span{flex:1;min-width:0;display:flex;flex-direction:column;} .kgv .kgv-oz small{color:#8B9097;font-size:11.5px;}
.kgv .kgv-oz em{font-style:normal;color:#323E4E;font-weight:600;font-size:12.5px;white-space:nowrap;}
.kgv .kgv-oz i{font-style:normal;font-size:10.5px;font-weight:600;color:#4C5C70;background:#EEF1F4;border-radius:99px;padding:1px 7px;margin-left:6px;}
.kgv .kgv-oz.schon{background:#FAFBFC;}
.kgv .kgv-sum{padding:7px 10px;font-size:12px;color:#6B7079;background:#F5F7F9;}
.kgv .kgv-rw{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;} .kgv .kgv-rw .sp{flex:1;}
.kgv .kgv-rw .kgv-fl.w1{width:150px;flex:none;} .kgv .kgv-rw .kgv-fl.gr{flex:1;min-width:200px;}
.kgv .kgv-tot{display:flex;align-items:center;gap:8px;font-size:13px;color:#6B7079;flex-wrap:wrap;} .kgv .kgv-tot .sp{flex:1;} .kgv .kgv-tot b{color:#232B35;font-size:15px;}
.kgv .kgv-ck{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#232B35;cursor:pointer;}
.kgv .kgv-seg{display:flex;border:1px solid #D5DBE1;border-radius:8px;overflow:hidden;} .kgv .kgv-seg.fehlt{outline:2px solid #B4655F;outline-offset:2px;}
.kgv .kgv-seg button{all:unset;cursor:pointer;height:34px;padding:0 14px;font-size:13px;color:#323E4E;display:flex;align-items:center;} .kgv .kgv-seg button+button{border-left:1px solid #D5DBE1;}
.kgv .kgv-seg button[aria-pressed="true"]{background:#323E4E;color:#fff;}
.kgv .kgv-tog{all:unset;box-sizing:border-box;cursor:pointer;height:34px;padding:0 12px;display:inline-flex;align-items:center;gap:5px;border:1px solid #D5DBE1;border-radius:8px;font-size:13px;font-weight:600;color:#323E4E;}
.kgv .kgv-tog[aria-pressed="true"]{background:#323E4E;border-color:#323E4E;color:#fff;} .kgv .kgv-tog[aria-pressed="false"] svg{display:none;}
.kgv .kgv-btn{all:unset;cursor:pointer;height:34px;padding:0 16px;border-radius:8px;font-size:13.5px;font-weight:600;display:inline-flex;align-items:center;}
.kgv .kgv-btn.gh{border:1px solid #D5DBE1;color:#323E4E;background:#fff;} .kgv .kgv-btn.pr{background:#323E4E;color:#fff;}
.kgv-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#323E4E;color:#fff;padding:10px 16px;border-radius:8px;font-size:13.5px;z-index:10060;box-shadow:0 8px 24px rgba(0,0,0,.2);}
.kgv-toast.f{background:#B4655F;}`;
    document.head.appendChild(st);
  }
  function toast(t, fehler){ const d = document.createElement('div'); d.className = 'kgv-toast' + (fehler ? ' f' : ''); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), fehler ? 5000 : 3200); }

  // Offerten-Karte im Pendenzen-Offerten-Board → Liste «Zugesagt» (die neueste offene Karte desselben Kunden). Fehler still.
  async function karteZugesagt(sb, off){
    try {
      if(!off?.kunde_id) return;
      const { data: b } = await sb.from('pendenz_board').select('id').eq('typ', 'offerten').limit(1); if(!b?.length) return;
      const { data: ls } = await sb.from('pendenz_liste').select('id,art_id').eq('board_id', b[0].id); const z = (ls || []).find(l => l.art_id === 'of_zugesagt'); if(!z) return;
      const auf = (ls || []).filter(l => /^of_/.test(l.art_id) && !['of_zugesagt', 'of_abgesagt'].includes(l.art_id)).map(l => l.id); if(!auf.length) return;
      const { data: pz } = await sb.from('pendenz').select('id,liste_seit').eq('kunde_id', off.kunde_id).eq('erledigt', false).in('liste_id', auf).order('liste_seit', { ascending: false }).limit(1);
      if(pz?.length) await sb.from('pendenz').update({ liste_id: z.id, gruppe_id: null, offerte_status: 'zugesagt' }).eq('id', pz[0].id);
    } catch(e){}
  }

  KG.vorratZusage = async function(sb, offId){
    css();
    const { data: { user } } = await sb.auth.getUser(); const ME = user?.id;
    const { data: off, error: eo } = await sb.from('offerte').select('id,titel,kunde_id').eq('id', offId).maybeSingle();
    if(eo || !off) return toast('Offerte nicht gefunden.', true);
    karteZugesagt(sb, off);
    if(!off.kunde_id) return toast('Die Offerte hat keinen Kunden – bitte zuerst einen Kunden wählen.', true);
    const [{ data: k }, { data: vr }, { data: ei }] = await Promise.all([
      sb.from('kunde').select('id,name,easybill_id').eq('id', off.kunde_id).maybeSingle(),
      sb.from('planer_vorrat').select('*').contains('offerte_ids', [off.id]).limit(1),
      sb.from('planer_einsatz').select('id,titel,offerte_ids,easybill_nr,zusatz_tage,zusatz_text').contains('offerte_ids', [off.id]).limit(1)]);
    const V = (vr || [])[0] || null, E = !V ? (ei || [])[0] || null : null, anpassen = !!(V || E), quelle = V || E || {};
    const kname = k?.name || 'Kunde';

    document.getElementById('kgvDlg')?.remove();
    const w = document.createElement('div'); w.className = 'kgv-bg'; w.id = 'kgvDlg';
    w.innerHTML = `<div class="kgv" role="dialog" aria-label="Arbeitsvorrat">
      <h2><span>${anpassen ? 'Auftrag anpassen' : 'In den Arbeitsvorrat'} · ${esc(kname)}</span><button type="button" class="kgv-x" data-kz aria-label="Schliessen">${ic('x', 16)}</button></h2>
      <p class="kgv-hint">${E ? 'Schon im Einsatzplaner eingeplant. Hier änderst du die zugehörigen Offerten und die Zusatzzeit (fürs Bauprogramm) – die Länge des Balkens passt du im Planer an.'
        : V ? 'Liegt schon im Arbeitsvorrat. Änderungen passen den Vorrat-Balken im Einsatzplaner an.'
        : 'Zugesagt. Die Arbeit erscheint im Einsatzplaner im Vorrat der gewählten Gruppe, in der richtigen Länge.'}</p>
      <label class="kgv-fl">Titel<input type="text" id="kgvT" value="${esc(quelle.titel || kname)}" autocomplete="off"></label>
      <div class="kgv-fl">Offerten<div class="kgv-ofl" id="kgvO"><div class="kgv-sum">Offerten werden geladen (Offertentool und Easybill) …</div></div></div>
      <div class="kgv-rw"><label class="kgv-fl w1">Zusätzliche Tage<input type="number" id="kgvZ" min="0" step="0.5" placeholder="0" value="${esc(quelle.zusatz_tage ?? '')}"></label>
        <label class="kgv-fl gr">Wofür<input type="text" id="kgvZT" placeholder="z. B. Regiearbeiten, unklare Positionen" autocomplete="off" value="${esc(quelle.zusatz_text || '')}"></label></div>
      ${E ? '' : `<div class="kgv-tot"><label class="kgv-ck"><input type="checkbox" id="kgvG"${V?.geschaetzt ? ' checked' : ''}> Dauer noch unklar (Reservation)</label><span class="sp"></span>Total <b id="kgvD">–</b></div>`}
      <div class="kgv-rw">${E ? '' : `<span class="kgv-seg" id="kgvB"><button type="button" data-kb="bau" aria-pressed="${V?.bereich === 'bau'}">Gartenbau</button><button type="button" data-kb="pflege" aria-pressed="${V?.bereich === 'pflege'}">Pflege</button><button type="button" data-kb="pool" aria-pressed="${V?.bereich === 'pool'}" title="Nur technische Pool-Arbeiten (Technik, Filter, UVC)">Pool</button></span>`}
        <button type="button" class="kgv-tog" id="kgvP" aria-pressed="false" title="AB, Baubewilligung, AVOR … bis zur Zahlung in Kontakte › Projekte">${ic('check', 13)}Projekt erstellen</button>
        <span class="sp"></span><button type="button" class="kgv-btn gh" data-kz>${anpassen ? 'Abbrechen' : 'Später'}</button><button type="button" class="kgv-btn pr" id="kgvS">${anpassen ? 'Speichern' : 'Abschliessen'}</button></div></div>`;
    document.body.appendChild(w);
    const $ = s => w.querySelector(s), ol = $('#kgvO'), zus = $('#kgvZ');
    let bereich = V?.bereich || null, projekt = false, OFF = [], tage = 0;
    const zu = () => w.remove();
    w.addEventListener('click', e => { if(e.target === w || e.target.closest('[data-kz]')) return zu();
      const b = e.target.closest('[data-kb]'); if(b){ bereich = b.dataset.kb; w.querySelectorAll('[data-kb]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      if(e.target.closest('#kgvP')){ projekt = !projekt; $('#kgvP').setAttribute('aria-pressed', projekt); } });
    w.addEventListener('keydown', e => { if(e.key === 'Escape'){ e.stopPropagation(); zu(); } });
    const rechne = () => { const std = OFF.filter(o => o.an).reduce((s, o) => s + (o.std || 0), 0), ot = std > 0 ? Math.max(.5, halbe(std / 9)) : 0, z = Math.max(0, Number(zus.value) || 0);
      tage = halbe(ot + z); const d = $('#kgvD'); if(d) d.textContent = tage > 0 ? `${tage.toLocaleString('de-CH')} Tage` : '–';
      const s = ol.querySelector('.kgv-sum'); if(s && OFF.length) s.textContent = std > 0 ? `${std.toLocaleString('de-CH')} Std Vorarbeiter ÷ 9 = ${ot.toLocaleString('de-CH')} Tage` : 'Offerten anhaken – die Tage werden aus den Vorarbeiter-Stunden gerechnet.'; };
    zus.oninput = rechne;
    const zeigen = () => {
      ol.innerHTML = OFF.length ? OFF.map((o, i) => `<label class="kgv-oz${o.schon ? ' schon' : ''}"><input type="checkbox" data-koi="${i}"${o.an ? ' checked' : ''}><span><b>${esc(o.titel || 'Offerte')}${o.schon ? `<i title="Schon bei «${esc(o.schon)}»">schon eingeplant</i>` : ''}</b><small>${[o.eb ? 'Easybill' : 'Offertentool', o.offertnummer, datum(o.datum), o.std ? o.std.toLocaleString('de-CH') + ' Std Vorarbeiter' : ''].filter(Boolean).map(esc).join(' · ')}</small></span><em>${esc(chf(o.betrag_total))}</em></label>`).join('') + '<div class="kgv-sum"></div>'
        : '<div class="kgv-sum">Für diesen Kunden gibt es weder im Offertentool noch in Easybill (letzte 3 Jahre) eine Offerte. Die Tage bei «Zusätzliche Tage» eintragen.</div>';
      ol.querySelectorAll('[data-koi]').forEach(c => c.onchange = () => { OFF[+c.dataset.koi].an = c.checked; rechne(); }); rechne(); };
    // Offerten des Kunden: Offertentool + direkt in Easybill geschriebene (exportierte Kopien nicht doppelt)
    (async () => {
      const { data } = await sb.from('offerte').select('id,titel,offertnummer,datum,betrag_total,kosten_snapshot,easybill_document_id').eq('kunde_id', off.kunde_id).order('datum', { ascending: false });
      const eigene = (data || []).map(o => ({ ...o, std: vorarbStd(o), an: false })), schon = new Set(eigene.filter(o => o.easybill_document_id).map(o => String(o.easybill_document_id)));
      let eb = [];
      if(k?.easybill_id){ const { data: e, error } = await sb.functions.invoke('easybill-offerten-kunde', { body: { easybill_id: k.easybill_id } }); if(error || e?.error) toast('Easybill-Offerten konnten nicht geladen werden.', true);
        eb = (e?.offerten || []).filter(o => !schon.has(String(o.id))).map(o => ({ titel: o.titel || 'Offerte aus Easybill', offertnummer: o.nummer, datum: o.datum, betrag_total: o.betrag_netto, std: o.vorarbeiter_std, eb: true, an: false })); }
      OFF = [...eigene, ...eb].sort((a, b) => String(b.datum || '').localeCompare(String(a.datum || '')));
      // schon in einem anderen Vorrat/Balken desselben Kunden angehakt?
      const [{ data: av }, { data: ae }] = await Promise.all([
        sb.from('planer_vorrat').select('id,titel,offerte_ids,easybill_nr').eq('kunde_id', off.kunde_id),
        sb.from('planer_einsatz').select('id,titel,offerte_ids,easybill_nr').eq('kunde_id', off.kunde_id).not('offerte_ids', 'is', null)]);
      [...(av || []), ...(ae || [])].filter(x => x.id !== quelle.id).forEach(x => OFF.forEach(o => { if(o.id ? (x.offerte_ids || []).includes(o.id) : (x.easybill_nr || []).includes(String(o.offertnummer))) o.schon = x.titel || 'anderer Auftrag'; }));
      if(anpassen) OFF.forEach(o => { o.an = o.id ? (quelle.offerte_ids || []).includes(o.id) : (quelle.easybill_nr || []).includes(String(o.offertnummer)); });
      else OFF.forEach(o => { o.an = o.id === off.id; });
      zeigen();
    })();
    setTimeout(() => $('#kgvT')?.focus(), 0);

    $('#kgvS').onclick = async () => {
      rechne();
      if(!(tage > 0) && !E){ toast('Bitte Offerten anhaken oder zusätzliche Tage angeben.', true); zus.focus(); return; }
      if(!bereich && !E){ const vb = $('#kgvB'); vb.classList.add('fehlt'); setTimeout(() => vb.classList.remove('fehlt'), 2500); toast('Bitte Gartenbau, Pflege oder Pool wählen.', true); return; }
      const zt = $('#kgvZT').value.trim(), titel = $('#kgvT').value.trim() || kname;
      const merk = { offerte_ids: OFF.filter(o => o.an && o.id).map(o => o.id), easybill_nr: OFF.filter(o => o.an && !o.id).map(o => String(o.offertnummer)), zusatz_tage: Number(zus.value) || null, zusatz_text: zt || null };
      const btn = $('#kgvS'); btn.style.opacity = '.6'; btn.style.pointerEvents = 'none';
      try {
        // angehakte Offerten im Offertentool als «zugesagt» markieren (abgehakte bleiben, wie sie sind)
        if(merk.offerte_ids.length){ const { error } = await sb.from('offerte').update({ status: 'zugesagt', bestaetigt_am: new Date().toISOString().slice(0, 10) }).in('id', merk.offerte_ids).neq('status', 'zugesagt'); if(error) throw error; }
        if(E){ const { error } = await sb.from('planer_einsatz').update(merk).eq('id', E.id); if(error) throw error; }
        else { const zeile = { ...merk, kunde_id: off.kunde_id, titel, tage, bereich, geschaetzt: $('#kgvG').checked, notiz: zt ? `Zusätzlich ${zus.value || 0} T: ${zt}` : null };
          if(V){ const { error } = await sb.from('planer_vorrat').update(zeile).eq('id', V.id); if(error) throw error; }
          else { const { data: pl } = await sb.from('planer_person').select('id').eq('benutzer_id', ME).eq('ist_projektleiter', true).maybeSingle();
            const { error } = await sb.from('planer_vorrat').insert({ ...zeile, projektleiter_id: pl ? pl.id : null, erstellt_von: ME }); if(error) throw error; } }
        // Projekt-Ablauf (Kontakte › Projekte): offenes Projekt des Kunden ohne Zusage übernehmen, sonst neu
        let pj = false;
        if(projekt){ const { data: ohne } = await sb.from('projekt').select('id,titel').eq('kunde_id', off.kunde_id).is('zugesagt_am', null).is('archiviert_am', null).limit(1);
          const heute = new Date().toISOString().slice(0, 10);
          const { error } = (ohne || []).length ? await sb.from('projekt').update({ zugesagt_am: heute, ...(ohne[0].titel ? {} : { titel }) }).eq('id', ohne[0].id)
            : await sb.from('projekt').insert({ kunde_id: off.kunde_id, titel, zugesagt_am: heute, projektleiter_id: ME, erstellt_von: ME });
          if(error) toast('Projekt konnte nicht erstellt werden: ' + error.message, true); else pj = true; }
        zu(); toast(anpassen ? 'Gespeichert' + (pj ? ' – Projekt erstellt' : '') : 'Im Arbeitsvorrat des Einsatzplaners' + (pj ? ' – Projekt erstellt' : ''));
      } catch(e){ btn.style.opacity = ''; btn.style.pointerEvents = ''; toast('Speichern fehlgeschlagen: ' + (e?.message || e), true); }
    };
  };
})();
