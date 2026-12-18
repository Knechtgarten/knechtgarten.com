// Bewässerungsplan als PDF (A4 quer, für den Kunden) und als Excel (2026-12-18)
// KG.bwPdf(info) / KG.bwExcel(info) mit info = { kunde: { name, adresse }, eckdaten: [[Bezeichnung, Wert]], kk (pflege_kunde_kategorie) }
(() => {
  const KG = window.KG = window.KG || {};
  const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const SYS = { rainbird: 'Rain Bird', hunter: 'Hunter', gardena: 'Gardena', claber: 'Claber', geka: 'GEKA' };
  const FENSTER = ['rainbird', 'hunter', 'gardena'];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const min = t => { const m = /^(\d{1,2}):?(\d{2})$/.exec(String(t || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
  const dauer = (a, b) => { const x = min(a), y = min(b); if(x == null || y == null) return ''; let d = y - x; if(d < 0) d += 1440; const h = Math.floor(d / 60), m = d % 60; return (h ? h + ' Std.' : '') + (h && m ? ' ' : '') + (m ? m + ' Min.' : ''); };
  const tage = l => { const t = [...(l || [])].sort(); return t.length === 7 ? 'täglich' : t.map(i => TAGE[i]).join(', '); };
  const datum = d => { const x = d ? new Date(d) : new Date(); return `${x.getDate()}.${x.getMonth() + 1}.${x.getFullYear()}`; };

  // Alle erfassten Systeme als Tabellen: { titel, stand, spalten, zeilen }
  KG.bwTabellen = kk => {
    const out = [], vl = kk.bewaesserung || [];
    if(vl.length) out.push({ titel: 'Rohnertec', stand: kk.bewaesserung_stand ? 'Stand ' + datum(kk.bewaesserung_stand) : '',
      spalten: ['Ventil', 'Sensor', 'Zeit', 'Dauer', 'Tage', 'Grenzwert', 'Zeitraum', 'Bemerkung'],
      zeilen: vl.flatMap(v => (v.muster && v.muster.length ? v.muster : [{}]).map((m, i) => [i ? '' : v.name || '', i ? '' : v.sensor || '', m.von ? `${m.von}–${m.bis || ''}` : '', dauer(m.von, m.bis), tage(m.tage), m.gw == null || m.gw === '' ? '' : m.gw + ' %', m.zr || (m.von ? 'ganzjährig' : ''), i ? '' : v.bem || ''])) });
    Object.keys(SYS).forEach(s => { const r = ((kk.bewaesserung_geraete || {})[s] || []).filter(x => x && (x.name || x.von || x.start || x.freq)); if(!r.length) return;
      out.push(FENSTER.includes(s) ? { titel: SYS[s], stand: '', spalten: ['Zone / Bereich', 'Zeit', 'Dauer', 'Tage'], zeilen: r.map(x => [x.name || '', x.von ? `${x.von}–${x.bis || ''}` : '', dauer(x.von, x.bis), tage(x.tage)]) }
        : { titel: SYS[s], stand: '', spalten: ['Gerät / Bereich', 'Start ca.', s === 'claber' ? 'Frequenz' : 'Intervall', s === 'claber' ? 'Bewässerungszeit' : 'Laufzeit'], zeilen: r.map(x => [x.name || '', x.start || '', x.freq || '', x.dauer || '']) }); });
    return out;
  };
  const name = info => 'Bewaesserungsplan ' + String(info.kunde?.name || '').replace(/[^\wäöüÄÖÜ -]+/g, '').trim();
  const laden = src => new Promise((ok, no) => { if([...document.scripts].some(s => s.src === src)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Konnte nicht geladen werden')); document.head.appendChild(s); });

  // A4 quer, 1123×794 px; lange Pläne gehen auf weitere Seiten
  function seitenHtml(info){
    const T = KG.bwTabellen(info.kk), ed = (info.eckdaten || []).filter(([, w]) => w !== '' && w != null);
    const st = 'font-family:Arial,Helvetica,sans-serif;color:#323E4E;', td = 'padding:6px 8px;border-bottom:1px solid #E6EAEE;vertical-align:top;';
    const bloecke = [];
    if(ed.length) bloecke.push({ h: 30 + Math.ceil(ed.length / 4) * 42, html: `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 18px;margin-top:18px">${ed.map(([l, w]) => `<div><div style="font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:#6B7079">${esc(l)}</div><div style="font-size:13px;margin-top:2px;white-space:pre-line">${esc(w)}</div></div>`).join('')}</div>` });
    T.forEach(t => { const kopf = `<div style="margin-top:22px;display:flex;align-items:baseline;gap:10px"><div style="font-size:15px;font-weight:700">${esc(t.titel)}</div><div style="font-size:11px;color:#6B7079">${esc(t.stand)}</div></div>`;
      const th = `<thead><tr style="text-align:left;color:#6B7079;font-size:10px;letter-spacing:.05em;text-transform:uppercase">${t.spalten.map(s => `<th style="padding:5px 8px;border-bottom:1px solid #C9D0D8">${esc(s)}</th>`).join('')}</tr></thead>`;
      for(let i = 0; i < t.zeilen.length; i += 16){ const z = t.zeilen.slice(i, i + 16);
        bloecke.push({ h: 70 + z.length * 29, html: `${i ? '' : kopf}<table style="width:100%;border-collapse:collapse;margin-top:${i ? 18 : 8}px;font-size:12px">${th}<tbody>${z.map(r => `<tr>${r.map((c, j) => `<td style="${td}${j === 0 ? 'font-weight:600;' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` }); } });
    if(!T.length) bloecke.push({ h: 40, html: '<div style="margin-top:22px;font-size:13px;color:#6B7079">Noch kein Bewässerungsplan erfasst.</div>' });
    const seiten = [[]]; let h = 0; bloecke.forEach(b => { const max = seiten.length === 1 ? 500 : 560; if(h + b.h > max && seiten[seiten.length - 1].length){ seiten.push([]); h = 0; } seiten[seiten.length - 1].push(b); h += b.h; });
    return seiten.map((s, si) => `<div class="bw-a4" style="${st}width:1123px;height:794px;box-sizing:border-box;padding:44px 56px 34px;background:#fff;display:flex;flex-direction:column">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;border-bottom:2px solid #323E4E;padding-bottom:12px">
        <img src="logo-gruen-blau.png" alt="Knechtgarten" style="height:48px">
        <div style="text-align:right;font-size:11px;line-height:1.5;color:#6B7079">Knechtgarten<br>Badhaus 42, 3615 Heimenschwand<br>033 453 10 20 · info@knechtgarten.ch</div></div>
      ${si === 0 ? `<div style="margin-top:22px;font-size:24px;font-weight:700">Bewässerungsplan</div>
      <div style="margin-top:4px;font-size:14px">${esc(info.kunde?.name || '')}${info.kunde?.adresse ? ' · ' + esc(info.kunde.adresse) : ''}</div>
      <div style="margin-top:2px;font-size:11px;color:#6B7079">Stand ${datum()}</div>` : `<div style="margin-top:18px;font-size:12px;color:#6B7079">Bewässerungsplan · ${esc(info.kunde?.name || '')} · Fortsetzung</div>`}
      ${s.map(b => b.html).join('')}
      <div style="margin-top:auto;display:flex;justify-content:space-between;font-size:10px;color:#8B9097;border-top:1px solid #E6EAEE;padding-top:7px">
        <span>Grenzwert = Bodenfeuchte, ab der der Sensor die Bewässerung auslässt.</span><span>Seite ${si + 1} von ${seiten.length}</span></div></div>`).join('');
  }
  KG.bwHtml = seitenHtml;
  KG.bwPdf = async info => {
    await laden('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    await laden('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:-20000px;top:0'; h.innerHTML = seitenHtml(info); document.body.appendChild(h);
    try {
      await Promise.all([...h.querySelectorAll('img')].map(i => i.complete ? null : new Promise(ok => { i.onload = i.onerror = ok; })));
      const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
      for(const [i, s] of [...h.querySelectorAll('.bw-a4')].entries()){ const c = await window.html2canvas(s, { scale: 2, backgroundColor: '#ffffff', logging: false });
        if(i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210); }
      doc.save(name(info) + '.pdf');
    } finally { h.remove(); }
  };
  KG.bwExcel = async info => {
    await laden('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');
    const X = window.XLSX, rows = [['Bewässerungsplan'], [info.kunde?.name || ''], [info.kunde?.adresse || ''], ['Stand ' + datum()], []];
    (info.eckdaten || []).filter(([, w]) => w !== '' && w != null).forEach(([l, w]) => rows.push([l, String(w)]));
    KG.bwTabellen(info.kk).forEach(t => { rows.push([], [t.titel + (t.stand ? ' · ' + t.stand : '')], t.spalten, ...t.zeilen); });
    const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [28, 22, 14, 14, 26, 12, 16, 30].map(w => ({ wch: w }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Bewässerung'); X.writeFile(wb, name(info) + '.xlsx');
  };
})();
