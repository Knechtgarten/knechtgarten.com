// «Gartenelemente» eines Kunden (Tabelle kunde_anlage): gemeinsame Felder für Pflegekarte und Kontakte.
// In Kontakte (Kachel «Gartenelemente») auch für Kunden ohne Pflegekarte sichtbar und bearbeitbar (2026-12-22).
window.KGAnlage = (() => {
  // Felder wie im früheren Sheet «Kunden Wasseranlagen»: [Schlüssel, Beschriftung, Auswahl | 'lang']
  const FELDER = [
    ['pflegeabo', 'Pflegeabo'], ['intervall', 'Intervall'], ['entleerung', 'Reinigung mit Entleerung'], ['baujahr', 'Erstellungsjahr'],
    ['typ', 'Typ'], ['material', 'Beckenmaterial'], ['beckenart', 'Beckenart'], ['volumen', 'Volumen'],
    ['filter', 'Filter'], ['aufbereitung', 'Aufbereitung / Desinfektion'], ['aufb_art', 'Aufbereitung', ['automatisch', 'manuell']], ['uvc', 'UV-C'],
    ['uvc_wechseln', 'UV-C wechseln'], ['abdeckung', 'Abdeckung'], ['heizung', 'Heizung'], ['attraktionen', 'Attraktionen'],
    ['arbeiten', 'Spezielles / Arbeiten', 'lang']];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const farbe = t => (KG.palette[t?.farbe] || KG.palette.blau)[2];
  // ausgefüllte Angaben als [Beschriftung, Wert]
  const werte = a => [...FELDER.filter(([id]) => String(a.werte?.[id] ?? '').trim()).map(([id, n]) => [n, a.werte[id]]), ...(a.notiz ? [['Notiz', a.notiz]] : [])];
  // Inhalt der Kachel: L = [{ a, t, objekt }]
  const kachel = L => L.map(({ a, t, objekt }) => { const w = werte(a);
    return `<button type="button" class="kkobjz kga-k" data-anlage="${a.id}" title="Angaben öffnen"><i style="width:9px;height:9px;border-radius:50%;flex:none;background:${farbe(t)}"></i><b>${esc(t.name)}</b><span>${objekt ? esc(objekt) : w.length ? '' : 'noch keine Angaben'}</span></button>`
      + w.map(([n, v]) => `<div class="z"><span>${esc(n)}</span><div style="text-align:right;overflow-wrap:anywhere">${esc(v)}</div></div>`).join(''); }).join('');
  // Fenster mit allen Angaben. o: { sb, id, typ, wer, objekt, darf, fertig(zeile), fehler(error) }
  async function oeffnen(o){
    const lade = () => o.sb.from('kunde_anlage').select('*').eq('id', o.id).maybeSingle();
    const { data: a, error } = await lade(); if(error || !a) return o.fehler(error || { message: 'Eintrag nicht gefunden – bitte neu laden.' });
    document.getElementById('kgAnlage')?.remove();
    const w = document.createElement('div'); w.className = 'ovl show'; w.id = 'kgAnlage';
    const ro = o.darf ? '' : ' disabled', wasser = o.typ.art === 'wasser', aus = 'autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-dashlane-ignore="true" data-form-type="other"';
    const feld = ([id, n, opt]) => { const v = a.werte?.[id] ?? '';
      return `<div class="fld"${opt === 'lang' ? ' style="grid-column:1/-1"' : ''}><label>${esc(n)}</label>${Array.isArray(opt) ? `<select data-kga="${id}"${ro}><option value=""></option>${opt.map(x => `<option${x === v ? ' selected' : ''}>${x}</option>`).join('')}</select>`
        : opt === 'lang' ? `<textarea data-kga="${id}" rows="2" style="width:100%;box-sizing:border-box;border:1px solid #D5DBE1;border-radius:6px;padding:6px 9px;font:inherit;font-size:13px"${ro}>${esc(v)}</textarea>` : `<input data-kga="${id}" value="${esc(v)}" ${aus}${ro}>`}</div>`; };
    w.innerHTML = `<div class="ovlbox wide" role="dialog" aria-modal="true" aria-label="${esc(o.typ.name)}"><div class="ovlmsg">${esc(o.typ.name)} <span style="font-weight:400;color:var(--muted);font-size:13px">· ${esc([o.wer, o.objekt].filter(Boolean).join(' · '))}</span></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">${wasser ? FELDER.map(feld).join('') : ''}<div class="fld" style="grid-column:1/-1"><label>Notiz</label><textarea data-kga="_notiz" rows="2" style="width:100%;box-sizing:border-box;border:1px solid #D5DBE1;border-radius:6px;padding:6px 9px;font:inherit;font-size:13px"${ro}>${esc(a.notiz || '')}</textarea></div></div>
      <div class="status" data-kgast></div>
      <div class="ovlbtns"><button type="button" class="btnlink" data-kgazu>${o.darf ? 'Abbrechen' : 'Schliessen'}</button>${o.darf ? '<button type="button" class="btn" data-kgaok>Speichern</button>' : ''}</div></div>`;
    document.body.appendChild(w);
    const vorher = {}; w.querySelectorAll('[data-kga]').forEach(i => vorher[i.dataset.kga] = i.value);
    const zu = () => { w.remove(); removeEventListener('keydown', esct, true); }, esct = e => { if(e.key === 'Escape'){ e.stopPropagation(); zu(); } };
    addEventListener('keydown', esct, true);
    w.addEventListener('mousedown', e => { if(e.target === w && ![...w.querySelectorAll('[data-kga]')].some(i => i.value !== vorher[i.dataset.kga])) zu(); }); // mit Änderungen nicht versehentlich schliessen
    w.querySelector('[data-kgazu]').onclick = zu;
    const ok = w.querySelector('[data-kgaok]'); if(!ok) return;
    ok.onclick = async () => {
      const neu = [...w.querySelectorAll('[data-kga]')].filter(i => i.value !== vorher[i.dataset.kga]); if(!neu.length) return zu();
      const st = w.querySelector('[data-kgast]'), nein = m => { ok.disabled = false; st.className = 'status err'; st.textContent = m; }; ok.disabled = true;
      const f = await lade(); if(f.error || !f.data) return nein(f.error?.message || 'Eintrag wurde inzwischen entfernt.'); // frisch holen: nur geänderte Felder überschreiben
      const p = { werte: { ...(f.data.werte || {}) }, notiz: f.data.notiz, aktualisiert_am: new Date().toISOString() };
      neu.forEach(i => { const v = i.value.trim(); if(i.dataset.kga === '_notiz') p.notiz = v || null; else p.werte[i.dataset.kga] = v; });
      const { data, error } = await o.sb.from('kunde_anlage').update(p).eq('id', o.id).select().maybeSingle();
      if(error || !data) return nein(error?.message || 'Nicht gespeichert – dafür fehlt dir das Recht.');
      zu(); o.fertig(data);
    };
  }
  return { FELDER, werte, kachel, oeffnen };
})();
