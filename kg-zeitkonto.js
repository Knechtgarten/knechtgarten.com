/* Knechtgarten · Zeitkonto-Fenster (2026-12-10) – gemeinsam für Kontakte › Mitarbeitende und Planer › Personal.
   KG.zeitkonto(benutzerId, { tab: 'monat' (Monatskarte)|'konto' (Zeitkonto), monat: 'YYYY-MM-01', form: 'korr', tag: 'YYYY-MM-DD', liste: [ids], namen: Map(id → Name), onZu: dirty => … })
   Monatskarte: alle Tage des Monats, Stift pro Tag (offener Monat: Zeiten ändern; abgegebener Monat: fest),
   unten Summen und «… zum Visieren geben». Zeitkonto: Start, Pensum & Ferien, Monate nach Jahr (Klick = Monatskarte).
   Rechnung: kg-zeit.js (KGZeit). Nur fürs Büro (RLS zeit_buero). Zeiten überall als «8 h 24». */
(function(){
  'use strict';
  const KG = window.KG = window.KG || {};
  const ZEIT_JS = '/kg-zeit.js?v=26';
  let S = null;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ic = (n, s) => (KG.icon ? KG.icon(n, s || 14) : '');
  const sb = () => KG._sb || (window.supabase && window.supabase.createClient && (KG._sb = window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P')));
  const PW = 'autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"';
  const pad = n => String(n).padStart(2, '0');
  // Zeit als «8 h 24», «+0 h 21», «−3 h 24»
  const hh = (m, vz) => { if(m == null || isNaN(m)) return ''; m = Math.round(m); const a = Math.abs(m), s = window.KGZeit?.std ? window.KGZeit.std(a) : `${Math.floor(a / 60)} Std. ${a % 60} Min.`; return m < 0 ? '−' + s : vz && m > 0 ? '+' + s : s; };
  const hs = (m, vz) => window.KGZeit.hs(m, vz);   // gleiche Zeit in Spalten
  // Eingabe → Minuten: «2:30», «2 h 30», «-8h24», «1.5» (Std.), «15 T 7:54» (T = Tagessoll)
  const pm = v => { let t = String(v ?? '').trim().toLowerCase().replace(/−/g, '-'); if(!t) return 0; const neg = t.startsWith('-'); t = t.replace(/^[+-]\s*/, ''); let tage = 0;
    const mt = t.match(/^(\d+(?:[.,]\d+)?)\s*t(?:ag|age)?(?![a-z])\s*(.*)$/); if(mt){ tage = parseFloat(mt[1].replace(',', '.')); t = mt[2].trim(); }
    let m = 0; if(t){ const x = t.match(/^(\d+)\s*(?:h|std\.?|:)\s*(?:(\d{1,2})\s*(?:min\.?)?)?$/), y = t.match(/^(\d+)\s*min\.?$/); if(x) m = +x[1] * 60 + (+x[2] || 0); else if(y) m = +y[1]; else if(/^\d+(?:[.,]\d+)?$/.test(t)) m = Math.round(parseFloat(t.replace(',', '.')) * 60); else return null; }
    const r = Math.round(tage * window.KGZeit.STD + m); return neg ? -r : r; };
  const zahl = v => { const n = parseFloat(String(v ?? '').trim().replace(/−/g, '-').replace(',', '.').replace(/\s*t(age)?$/i, '')); return isNaN(n) ? null : n; };
  const tt = t => t ? String(t).slice(0, 5) : '';
  const ladeZeit = () => window.KGZeit ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = ZEIT_JS; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  function css(){ if(document.getElementById('kgZkCss')) return; const st = document.createElement('style'); st.id = 'kgZkCss';
    st.textContent = `#kgZk{position:fixed;inset:0;z-index:1200;background:rgba(35,43,53,.45);display:flex;align-items:flex-start;justify-content:center;padding:2vh 1.5vw;overflow:auto;font-family:inherit;color:#323E4E}
#kgZk .zk-w{background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(35,43,53,.25);width:min(1440px,97vw);min-height:94vh;box-sizing:border-box;padding:12px 24px 16px;display:flex;flex-direction:column;gap:12px;position:relative}
#kgZk .zk-k{display:flex;align-items:center;gap:16px;border-bottom:1px solid #DDE2E8;padding-bottom:10px;flex-wrap:wrap}
#kgZk h2{margin:0;font-size:19px;font-weight:700}
#kgZk .zk-tabs{display:flex;border:1px solid #DDE2E8;border-radius:8px;overflow:hidden}
#kgZk .zk-tabs button{all:unset;cursor:pointer;padding:6px 16px;font-size:13px}
#kgZk .zk-tabs button.on{background:#323E4E;color:#fff;font-weight:600}
#kgZk .zk-rund{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;border:1px solid #DDE2E8;display:inline-flex;align-items:center;justify-content:center;color:#323E4E;box-sizing:border-box}
#kgZk .zk-lk{all:unset;cursor:pointer;font-size:13px;color:#323E4E}
#kgZk .zk-lk:hover{text-decoration:underline}
#kgZk .zk-lk[disabled]{color:#B6BDC6;cursor:default;text-decoration:none}
#kgZk .zk-muted{color:#6B7280}
#kgZk table{border-collapse:collapse;width:100%;table-layout:fixed}
#kgZk th{font-size:10.5px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.04em;text-align:left;padding:5px 8px;border-bottom:1px solid #DDE2E8;background:#F5F7F9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#kgZk td{font-size:12px;padding:1px 8px;border-bottom:1px solid #EEF1F4;vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:18px;line-height:16px}
#kgZk td.ak{padding:0 4px;text-overflow:clip;text-align:right}
#kgZk .r{text-align:right;font-variant-numeric:tabular-nums}
#kgZk tr.we td{background:#F5F7F9;color:#8B9097}
#kgZk tr.fehlt td{background:#FBEDEA}
#kgZk tr.pruef td{background:#FBF6E4}
#kgZk tr.ed td{background:#EEF5FB}
#kgZk tr.sec td{background:#F5F7F9;font-size:10.5px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.04em}
#kgZk td input,#kgZk td select,#kgZk .zk-box input,#kgZk .zk-box select{font:inherit;font-size:12.5px;border:1px solid #C5CCD5;border-radius:5px;padding:2px 5px;box-sizing:border-box;color:#323E4E;background:#fff}
#kgZk .zk-akt{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#kgZk .zk-auf{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;background:#F5F7F9;border:1px solid #DDE2E8;border-radius:8px;padding:8px 12px;font-size:13px}
#kgZk tr.tf td,#kgZk tr.kf td{overflow:visible;white-space:normal;padding:10px 8px;border-top:1px solid #C3D7E8;border-bottom:1px solid #C3D7E8}
#kgZk .tfz{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap} #kgZk .tfz label,#kgZk .tfs{display:flex;flex-direction:column;gap:3px;font-size:11px;color:#6B7280}
#kgZk .tfz input,#kgZk .tfz select{height:30px;font-size:13px;padding:2px 7px} #kgZk .tft{font-size:13px;min-width:74px;align-self:center} #kgZk .tft small{display:block;font-weight:400;color:#6B7280;max-width:150px}
#kgZk .tfn{flex:1 1 160px} #kgZk .tfn input{width:100%} #kgZk .tfs b{font-size:14px;color:#323E4E;height:30px;line-height:30px;min-width:96px;font-variant-numeric:tabular-nums} #kgZk .tfk{display:flex;gap:8px;align-items:center;height:30px}
#kgZk .flag{font-size:11px;font-weight:600}
#kgZk .zk-ib{all:unset;cursor:pointer;width:22px;height:22px;border-radius:50%;border:1px solid #DDE2E8;display:inline-flex;align-items:center;justify-content:center;color:#8B9097;box-sizing:border-box;background:#fff}
#kgZk .zk-ib:hover{color:#323E4E;border-color:#8B9097}
#kgZk .zk-ib.danger:hover{color:#C0392B;border-color:#C0392B}
#kgZk .zk-ib.hell{color:#C3CAD1;border-color:#E8EBEF} #kgZk tr:hover .zk-ib.hell{color:#8B9097;border-color:#DDE2E8} #kgZk .zk-ib.hell:hover{color:#323E4E;border-color:#8B9097} #kgZk .zk-ib.voll{color:#323E4E;border-color:#8B9097}
#kgZk tr .zk-hov{visibility:hidden}
#kgZk tr:hover .zk-hov,#kgZk tr.ed .zk-hov{visibility:visible}
@media (hover:none){#kgZk tr .zk-hov{visibility:visible}}
#kgZk .zk-btn{all:unset;cursor:pointer;border-radius:7px;padding:6px 14px;font-size:13px;font-weight:600;background:#323E4E;color:#fff;white-space:nowrap}
#kgZk .zk-btn.gh{background:#fff;color:#323E4E;border:1px solid #C5CCD5;font-weight:500}
#kgZk .zk-btn.add{background:#fff;color:#323E4E;border:1px dashed #8B9097;font-weight:600;padding:5px 12px}
#kgZk .zk-btn.add:hover{border-style:solid;background:#F5F7F9}
#kgZk .zk-btn[disabled]{opacity:.5;cursor:default}
#kgZk .zk-fuss{margin-top:auto;position:sticky;bottom:-16px;background:#fff;padding-bottom:12px;z-index:2;border-top:1px solid #DDE2E8;padding-top:10px;display:flex;align-items:center;gap:20px;flex-wrap:wrap;font-size:13px;color:#6B7280}
#kgZk .zk-fuss b{color:#323E4E}
#kgZk .chip{font-size:12px;border-radius:999px;padding:2px 10px;font-weight:600;white-space:nowrap}
#kgZk .chip.ok{background:#E4F1E7;color:#2F6B3E} #kgZk .chip.blau{background:#D6E7F4;color:#323E4E} #kgZk .chip.rot{background:#FBEDEA;color:#B0452F} #kgZk .chip.grau{background:#F5F7F9;color:#8B9097}
#kgZk .zk-box{border:1px solid #DDE2E8;border-radius:10px;overflow:hidden}
#kgZk .zk-bk{display:flex;align-items:center;gap:14px;background:#D6E7F4;padding:9px 14px;border-bottom:1px solid #C3D7E8;flex-wrap:wrap}
#kgZk .zk-sw{display:inline-flex;align-items:center;gap:7px}#kgZk .zk-sel,#kgZk .zk-dat{font:inherit;font-size:13px;padding:3px 6px;border:1px solid #C3D7E8;border-radius:6px;background:#fff;color:#323E4E}#kgZk .zk-fix{display:inline-flex;align-items:center;gap:5px;color:#323E4E;font-size:14px}
#kgZk .zk-bk h3{margin:0;font-size:15px;font-weight:700}
#kgZk .zk-bf{padding:8px 14px}
#kgZk .vn{display:inline-flex;border:1px solid #DDE2E8;border-radius:5px;overflow:hidden;vertical-align:middle}
#kgZk .vn button{all:unset;cursor:pointer;font-size:10.5px;padding:1px 5px;color:#C5CCD5;background:#fff}
#kgZk .vn button.on{background:#EEF1F4;color:#323E4E;font-weight:500}
#kgZk .vn button:hover{color:#323E4E}
#kgZk .fw{display:inline-block;width:58px;text-align:left}
#kgZk .tg{display:inline-flex;align-items:center;gap:3px;margin-right:14px;gap:5px;font-size:11.5px;color:#6B7280}
#kgZk tr.kl{cursor:pointer} #kgZk tr.kl td{height:26px} #kgZk tr.kl:hover td,#kgZk tr.kl:focus-visible td{background:#EEF5FB} #kgZk tr.kl:focus{outline:none}
#kgZk .jahr{display:flex;align-items:center;gap:16px;padding:8px 14px;border-bottom:1px solid #EEF1F4;font-size:13.5px;cursor:pointer}
#kgZk .jahr:hover{background:#FAFBFC}
#kgZk .zk-mod{position:fixed;inset:0;background:rgba(35,43,53,.35);display:flex;align-items:center;justify-content:center;z-index:5}
#kgZk .zk-modin{background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(35,43,53,.3);padding:18px 22px;width:min(520px,94vw)}
#kgZk .zk-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#323E4E;color:#fff;font-size:13px;padding:9px 14px;border-radius:7px;z-index:1300;box-shadow:0 6px 20px rgba(0,0,0,.2)}
#kgZk .zk-toast.err{background:#B0452F}`;
    document.head.appendChild(st); }
  function toast(t, err){ const d = document.createElement('div'); d.className = 'zk-toast' + (err ? ' err' : ''); d.textContent = t; document.getElementById('kgZk')?.appendChild(d); setTimeout(() => d.remove(), err ? 5000 : 2600); }
  // Rückfrage im Knechtgarten-Stil (statt Browser-confirm)
  function frage(text, ok, gefahr){ return new Promise(res => { const d = document.getElementById('kgZk'); if(!d) return res(false); const m = document.createElement('div'); m.className = 'zk-mod';
    m.innerHTML = `<div class="zk-modin"><div style="font-size:14px;white-space:pre-line;margin-bottom:16px">${esc(text)}</div><div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="zk-btn gh" data-f="0">Abbrechen</button><button type="button" class="zk-btn" data-f="1"${gefahr ? ' style="background:#B0452F"' : ''}>${esc(ok || 'OK')}</button></div></div>`;
    const zu = v => { m.remove(); res(v); }; m.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('[data-f]'); if(ev.target === m) zu(false); else if(b) zu(b.dataset.f === '1'); });
    m.addEventListener('keydown', ev => { if(ev.key === 'Escape'){ ev.stopPropagation(); zu(false); } }); d.appendChild(m); setTimeout(() => m.querySelector('[data-f="1"]').focus(), 0); }); }
  // «Korrigieren lassen» (2026-12-16): Notiz aufs Handy, fehlende und unstimmige Tage stehen als Vorschlag drin. Monat ist 48 Stunden offen oder bis die Person «Erledigt» tippt.
  function korrLassen(a){ const Z = window.KGZeit, { D, V } = S.md, M = Z.monat(D, S.id, V, +a.slice(0, 4), +a.slice(5, 7) - 1), tg = k => M.tage.filter(t => t[k]).map(t => Z.tagTxt(t.d)).join(', '), f = tg('fehlt'), k = tg('konflikt'), o = tg('ohnePlan');
    const vor = [f && `Es fehlen: ${f}`, k && `Im Planer abwesend, aber Arbeit eingetragen: ${k}`, o && `Schule, Kurs oder frei eingetragen, aber nicht geplant: ${o}`].filter(Boolean).join('\n');
    const d = document.getElementById('kgZk'), m = document.createElement('div'); m.className = 'zk-mod';
    m.innerHTML = `<div class="zk-modin"><div style="font-size:16px;font-weight:700;margin-bottom:10px">${esc(vorname())} soll den ${Z.MON[+a.slice(5, 7) - 1]} korrigieren</div>
      <textarea rows="6" maxlength="1000" placeholder="Was fehlt oder ist falsch?" ${PW} style="width:100%;box-sizing:border-box;font:inherit;font-size:14px;border:1px solid #C5CCD5;border-radius:7px;padding:8px 10px;color:#323E4E;resize:vertical">${esc(vor)}</textarea>
      <div class="zk-muted" style="font-size:12px;margin:6px 0 14px">Der Monat ist dafür 48 Stunden auf dem Handy offen.</div>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="zk-btn gh" data-f="0">Abbrechen</button><button type="button" class="zk-btn" data-f="1">Senden</button></div></div>`;
    m.addEventListener('keydown', ev => { ev.stopPropagation(); if(ev.key === 'Escape') m.remove(); });
    m.addEventListener('click', async ev => { ev.stopPropagation(); const b = ev.target.closest('[data-f]'); if(!b) return; if(b.dataset.f === '0') return m.remove();
      const notiz = m.querySelector('textarea').value.trim(); if(!notiz) return toast('Bitte kurz schreiben, was fehlt oder falsch ist.', true); b.disabled = true;
      const { error } = await sb().from('zeit_freigabe').insert({ benutzer_id: S.id, von: a, bis: monEnde(a), notiz, gueltig_bis: new Date(+new Date() + 2 * 864e5).toISOString() }); b.disabled = false; if(error) return fehler(error);
      m.remove(); S.dirty = true; S.offen?.delete(S.id); toast(`${vorname()} sieht die Notiz beim nächsten Öffnen des Tools.`); await neu(); });
    d.appendChild(m); const ta = m.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  const fehler = e => toast((e && (e.message || e.details)) || String(e), true);

  // ---------- Daten ----------
  async function laden(){ const Z = window.KGZeit, id = S.id, cy = +Z.heute().slice(0, 4), bis = `${cy}-12-31`;
    const { data: st } = await sb().from('zeit_korrektur').select('datum').eq('benutzer_id', id).eq('art', 'start').order('datum').limit(1); S.start0 = st && st[0] ? String(st[0].datum).slice(0, 10) : null;
    const D = await Z.lade(sb(), [id], [Z.VISUM_AB, `${cy - 1}-01-01`, S.start0 || '9999'].sort()[0], bis); S.D = D; S.V = Z.verlauf(D, id, bis); S.jd = {}; S.planM = null;
    const { data: au } = await sb().from('zeit_austritt').select('*').eq('benutzer_id', id).maybeSingle(); S.aus = au || null;
    try { const { data: sl } = await sb().from('ma_schluessel').select('bezeichnung').eq('benutzer_id', id).is('zurueck', null).neq('bezeichnung', ''); S.schl = (sl || []).map(x => x.bezeichnung); } catch(e){ S.schl = []; }   // offene Schlüssel → Hinweis beim Austritt
    if(!S.namen.has(id)) S.namen.set(id, Z.name(D.benutzer.get(id))); }
  // Daten für ein Jahr: vor einem Jahresabschluss eigener Verlauf (sonst rechnet der Hauptverlauf erst ab dem Abschluss)
  async function jahrDaten(y){ const id = S.id; if(!(S.D.absch.get(id) || []).some(x => x.jahr >= y) && S.D.von <= `${y}-01-01`) return { D: S.D, V: S.V };
    if(!S.jd[y]){ const Z = window.KGZeit, D = await Z.lade(sb(), [id], [`${y}-01-01`, S.start0 || '9999'].sort()[0], `${y}-12-31`); S.jd[y] = { D, V: Z.verlauf(D, id, `${y}-12-31`) }; } return S.jd[y]; }
  async function planLaden(){ const Z = window.KGZeit, a = S.monat, e = Z.ds(new Date(+a.slice(0, 4), +a.slice(5, 7), 0)); S.plan = new Map(); S.planM = a;
    const pids = S.D.pers.get(S.id) || []; if(!pids.length) return;
    try { const { data } = await sb().from('planer_einsatz').select('beginn,ende,titel,art').in('person_id', pids).neq('art', 'absenz').lt('beginn', Z.addS(e, 1) + 'T00:00:00').gt('ende', a + 'T00:00:00');
      (data || []).forEach(r => { for(let d = String(r.beginn).slice(0, 10); d <= String(r.ende).slice(0, 10) && d <= e; d = Z.addS(d, 1)){ if(d < a || (d === String(r.ende).slice(0, 10) && String(r.ende).slice(11, 13) === '00')) continue;
        if(!S.plan.has(d)) S.plan.set(d, []); const t = String(r.titel || '').trim(); if(t && !S.plan.get(d).includes(t)) S.plan.get(d).push(t); } }); } catch(e){ /* nur Anzeige */ } }
  const fest = (D, m) => window.KGZeit.monZu(D, S.id, m) || (D.absch.get(S.id) || []).some(x => x.jahr >= +m.slice(0, 4));   // visiert oder beim Mitarbeiter = Trigger sperrt Tage/Korrekturen
  const gesperrt = d => { if(!d) return false; const m = String(d).slice(0, 7) + '-01'; return (S.D.visum.get(S.id) || []).some(v => v.monat >= m && !window.KGZeit.wiederAuf(S.D, S.id, v.monat)) || (S.D.mon.get(S.id) || []).some(r => r.monat >= m && r.frei_am && !r.einwand) || (S.D.absch.get(S.id) || []).some(x => x.jahr >= +String(d).slice(0, 4)); };
  const erstMonat = V => V.start ? [V.start, window.KGZeit.VISUM_AB].sort()[1].slice(0, 7) + '-01' : null;
  const ausDat = () => ((S && S.D && S.D.benutzer.get(S.id)) || {}).austritt || null;
  const monVorbei = m => { const h = window.KGZeit.heute(), a = ausDat(); return monEnde(m) < h || (!!a && a.slice(0, 7) === m.slice(0, 7) && a < h); };
  const monEnde = m => window.KGZeit.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 0));
  // Jahresabschluss prüfen (2026-12-10): alle Monate ab Start visiert? Saldo/Ferien am 31.12., Grenzen aus Einstellungen › Zeit (0 = keine)
  function jahrPruef(D, id, y){ const Z = window.KGZeit, e = `${y}-12-31`, V = Z.verlauf(D, id, e), r = { V, offen: [], fehlt: 0, gestartet: false };
    const erst = erstMonat(V), s = Z.stand(V, e); r.saldo = s.saldo; r.ferien = s.ferien;
    r.gU = (Z.CFG.jahr_ueberzeit_h != null ? +Z.CFG.jahr_ueberzeit_h : 50) * 60; r.gF = Z.CFG.jahr_ferien_max != null ? +Z.CFG.jahr_ferien_max : 10;
    r.ueber = r.gU && r.saldo > r.gU ? Math.round(r.saldo - r.gU) : 0; r.ferienHoch = !!r.gF && r.ferien > r.gF;
    if(erst && erst <= `${y}-12-01`){ r.gestartet = true;
      for(let m = erst > `${y}-01-01` ? erst : `${y}-01-01`; m <= `${y}-12-01`; m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 1))) if(Z.monStatus(D, id, V, m).s !== 'best') r.offen.push(m);
      V.tage.forEach((q, d) => { if(d.startsWith(y + '-') && q.fehlt) r.fehlt++; }); }
    return r; }
  KG.zeitJahrPruef = (D, id, y) => jahrPruef(D, id, y);
  const monKurz = ms => ms.map(m => window.KGZeit.MON[+m.slice(5, 7) - 1].slice(0, 3)).join(', ');
  // Fenster «Jahr abschliessen»: zeigt Saldo, Ferien, offene Monate; Überzeit über der Grenze wahlweise gleich auszahlen (Korrektur mit heutigem Datum)
  async function jahrDialog(y){ const Z = window.KGZeit, { D } = await jahrDaten(y), P = jahrPruef(D, S.id, y), d = document.getElementById('kgZk'); if(!d) return;
    const m = document.createElement('div'); m.className = 'zk-mod';
    m.innerHTML = `<div class="zk-modin"><h3 style="margin:0 0 10px;font-size:16px">${y} abschliessen · ${esc(S.namen.get(S.id) || '')}</h3>
      <div style="display:grid;grid-template-columns:auto auto;gap:4px 18px;font-size:13.5px;margin-bottom:10px"><span class="zk-muted">Saldo 31.12.</span><b>${hh(P.saldo, true) || '0 Std.'}</b>
        <span class="zk-muted">Ferien-Rest</span><b style="${P.ferienHoch ? 'color:#B0452F' : ''}">${Z.tg(P.ferien)} T${P.ferienHoch ? ` <span style="font-weight:500">(über ${Z.tg(P.gF)} T – Ferien einplanen)</span>` : ''}</b></div>
      ${P.offen.length ? `<div style="color:#B0452F;font-size:13px;margin-bottom:10px">Noch nicht visiert: <b>${monKurz(P.offen)}</b>. Zuerst alle Monate visieren lassen, dann abschliessen.</div>` : ''}
      ${!P.offen.length && P.fehlt ? `<div style="color:#9A6B00;font-size:13px;margin-bottom:10px">${P.fehlt} Arbeitstag${P.fehlt > 1 ? 'e' : ''} ohne Eintrag.</div>` : ''}
      ${!P.offen.length && P.ueber ? `<label style="display:flex;gap:8px;align-items:center;font-size:13px;margin-bottom:10px;background:#F5F7F9;border-radius:7px;padding:8px 10px"><input type="checkbox" name="j_ausz">
        Überzeit über ${hh(P.gU)} auszahlen: <input name="j_std" value="${hh(P.ueber)}" ${PW} style="width:140px;text-align:right"> <span class="zk-muted">(gebucht heute, Saldo neu ${hh(P.gU, true)})</span></label>` : ''}
      ${!P.offen.length ? `<div class="zk-muted" style="font-size:12px;margin-bottom:12px">Saldo und Ferien gehen aufs ${y + 1}. Danach kann ${y} nicht mehr geändert werden. ${esc(vorname())} bestätigt den Abschluss im Tool.</div>` : ''}
      <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="zk-btn gh" data-zkmod="zu">${P.offen.length ? 'Schliessen' : 'Abbrechen'}</button>${P.offen.length ? '' : `<button type="button" class="zk-btn" data-zkmod="ok">${y} abschliessen</button>`}</div></div>`;
    d.appendChild(m);
    m.addEventListener('click', async ev => { ev.stopPropagation(); const b = ev.target.closest('[data-zkmod]'); if(ev.target === m || (b && b.dataset.zkmod === 'zu')) return m.remove(); if(!b) return;
      const ausz = m.querySelector('[name="j_ausz"]')?.checked, amt = ausz ? pm(m.querySelector('[name="j_std"]').value) : 0;
      if(ausz && !(amt > 0)) return toast('Betrag zum Auszahlen als «12 h 00» eingeben.', true);
      b.disabled = true; const { error } = await sb().from('zeit_abschluss').insert({ benutzer_id: S.id, jahr: y, saldo_min: Math.round(P.saldo), ferien_rest: Math.round(P.ferien * 100) / 100 });
      if(error){ b.disabled = false; return fehler(error); }
      if(ausz){ const { error: e2 } = await sb().from('zeit_korrektur').insert({ benutzer_id: S.id, datum: Z.heute(), art: 'korrektur', std_min: -amt, ferien_tage: 0, notiz: `Auszahlung Überzeit Jahresabschluss ${y}`, auszahlung: true });
        if(e2) toast('Abgeschlossen, Auszahlung aber nicht gebucht: ' + (e2.message || ''), true); }
      m.remove(); S.dirty = true; S.jd = {}; toast(`${y} abgeschlossen${ausz ? `, ${hh(amt)} zur Auszahlung gebucht` : ''}.`); await neu(); }); }
  // ---------- Austrittsabschluss (2026-12-10): Saldo und Ferien am Austrittstag auf 0 (auszahlen, verfällt, Lohnabzug, erlassen) ----------
  const ART = { auszahlen: 'ausbezahlt', verfaellt: 'verfällt', lohnabzug: 'Lohnabzug', erlassen: 'erlassen' };
  async function ausPruef(){ const Z = window.KGZeit, aus = ausDat(), y = +aus.slice(0, 4), { D } = await jahrDaten(y), V = Z.verlauf(D, S.id, aus), s = Z.stand(V, aus), erst = erstMonat(V), r = { D, V, offen: [], saldo: Math.round(s.saldo), ferien: Math.round(s.ferien * 100) / 100 };
    if(erst) for(let m = erst; m <= aus.slice(0, 7) + '-01'; m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 1))) if(Z.monStatus(D, S.id, V, m).s !== 'best') r.offen.push(m);
    return r; }
  const ausRegel = (A, Z) => [A.saldo_min ? `Überzeit ${hh(A.saldo_min, true)} ${ART[A.ueber_art] || ''}` : 'Überzeit 0 Std.', +A.ferien ? `Ferien ${+A.ferien > 0 ? '+' : ''}${Z.tg(+A.ferien)} T ${ART[A.ferien_art] || ''}` : 'Ferien 0 T'].join(' · ');
  function austrittHtml(){ const Z = window.KGZeit, aus = ausDat(), h = Z.heute(); if(!aus && !S.aus) return ''; const A = S.aus;
    const inhalt = A ? `<span style="color:#2F6B3E">✓ abgeschlossen ${Z.datum(String(A.buero_am).slice(0, 10))}</span> · ${esc(ausRegel(A, Z))} · ${A.ma_am ? `bestätigt ${Z.datum(String(A.ma_am).slice(0, 10))}` : 'wartet auf «Stimmt so»'}
        <button type="button" class="zk-ib" data-zka="ausblatt" title="Austrittsblatt drucken / PDF" aria-label="Austrittsblatt">${ic('drucken', 12)}</button> <button type="button" class="zk-ib danger" data-zka="ausweg" title="Austrittsabschluss aufheben" aria-label="Aufheben">${ic('trash', 12)}</button>`
      : aus >= h ? `<span class="zk-muted">Austrittsabschluss möglich ab ${Z.datum(Z.addS(aus, 1))}</span>` : `<button type="button" class="zk-btn" style="padding:3px 10px;font-size:12px" data-zka="ausab">Austritt abschliessen …</button>`;
    return `<div class="jahr" style="cursor:default;background:#FBF6E4"><b style="width:64px">Austritt</b><b>${Z.datum(A ? A.datum : aus)}</b><span class="zk-muted">${inhalt}</span>${schlHinweis()}</div>`; }
  const schlHinweis = () => (S.schl || []).length ? `<span class="chip rot" title="In Kontakte › Personal «Zurück» ausfüllen">Schlüssel noch nicht zurück: ${esc(S.schl.join(', '))}</span>` : '';
  async function austrittDialog(){ const Z = window.KGZeit, aus = ausDat(), P = await ausPruef(), d = document.getElementById('kgZk'); if(!d) return;
    const wahl = (n, v) => { if(!v) return '<span class="zk-muted">nichts zu tun</span>'; const o = v > 0 ? [['auszahlen', 'auszahlen'], ['verfaellt', 'verfällt']] : [['lohnabzug', 'Lohnabzug'], ['erlassen', 'erlassen']];
      return o.map(([k, t], i) => `<label style="margin-right:14px"><input type="radio" name="${n}" value="${k}"${i === 0 ? ' checked' : ''}> ${t}</label>`).join(''); };
    const m = document.createElement('div'); m.className = 'zk-mod';
    m.innerHTML = `<div class="zk-modin" style="width:min(560px,94vw)"><h3 style="margin:0 0 10px;font-size:16px">Austritt ${Z.datum(aus)} abschliessen · ${esc(S.namen.get(S.id) || '')}</h3>${(S.schl || []).length ? `<div class="chip rot" style="display:inline-block;margin-bottom:10px">Schlüssel noch nicht zurück: ${esc(S.schl.join(', '))}</div>` : ''}
      ${P.offen.length ? `<div style="color:#B0452F;font-size:13px;margin-bottom:12px">Noch nicht visiert: <b>${monKurz(P.offen)}</b>. Zuerst alle Monate bis zum Austritt visieren lassen (der Austrittsmonat geht ab dem Tag nach dem Austritt).</div>`
      : `<div style="display:grid;grid-template-columns:150px 110px 1fr;gap:8px 12px;align-items:center;font-size:13.5px;margin-bottom:12px">
        <span class="zk-muted">Überzeit am Austritt</span><b>${hh(P.saldo, true) || '0 Std.'}</b><span>${wahl('a_ueber', P.saldo)}</span>
        <span class="zk-muted">Ferien am Austritt</span><b>${P.ferien > 0 ? '+' : ''}${Z.tg(P.ferien)} T</b><span>${wahl('a_fer', P.ferien)}</span></div>
      <div class="zk-muted" style="font-size:12px;margin-bottom:12px">Gebucht wird je eine Korrektur, danach stehen beide auf 0. Auszahlung oder Abzug in der Lohnabrechnung machst du wie gewohnt. Das Austrittsdatum ist danach fest; ${esc(vorname())} bestätigt im Tool mit «Stimmt so».</div>`}
      <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="zk-btn gh" data-zkmod="zu">${P.offen.length ? 'Schliessen' : 'Abbrechen'}</button>${P.offen.length ? '' : '<button type="button" class="zk-btn" data-zkmod="ok">Austritt abschliessen</button>'}</div></div>`;
    d.appendChild(m);
    m.addEventListener('click', async ev => { ev.stopPropagation(); const b = ev.target.closest('[data-zkmod]'); if(ev.target === m || (b && b.dataset.zkmod === 'zu')) return m.remove(); if(!b) return;
      const ua = P.saldo ? m.querySelector('[name="a_ueber"]:checked').value : null, fa = P.ferien ? m.querySelector('[name="a_fer"]:checked').value : null;
      const kd = Z.ds(new Date(+aus.slice(0, 4), +aus.slice(5, 7), 1)), rows = [];   // Datum: 1. des Folgemonats (der Austrittsmonat ist visiert und fest)
      if(P.saldo) rows.push({ benutzer_id: S.id, datum: kd, art: 'korrektur', std_min: -P.saldo, ferien_tage: 0, notiz: `Austritt ${Z.datum(aus)}: Überzeit ${ART[ua]}`, auszahlung: ua === 'auszahlen' || ua === 'lohnabzug' });
      if(P.ferien) rows.push({ benutzer_id: S.id, datum: kd, art: 'korrektur', std_min: 0, ferien_tage: -P.ferien, notiz: `Austritt ${Z.datum(aus)}: Ferien ${ART[fa]}`, auszahlung: fa === 'auszahlen' || fa === 'lohnabzug' });
      b.disabled = true; let ids = [];
      if(rows.length){ const { data, error } = await sb().from('zeit_korrektur').insert(rows).select('id'); if(error){ b.disabled = false; return fehler(error); } ids = (data || []).map(r => r.id); }
      const { error } = await sb().from('zeit_austritt').insert({ benutzer_id: S.id, datum: aus, saldo_min: P.saldo, ferien: P.ferien, ueber_art: ua, ferien_art: fa, korr_ids: ids });
      if(error){ if(ids.length) await sb().from('zeit_korrektur').delete().in('id', ids); b.disabled = false; return fehler(error); }
      m.remove(); S.dirty = true; toast('Austritt abgeschlossen.'); await neu(); }); }
  async function austrittBlatt(){ const Z = window.KGZeit, A = S.aus, aus = A.datum, y = +aus.slice(0, 4), { D } = await jahrDaten(y), V = Z.verlauf(D, S.id, aus), b = D.benutzer.get(S.id) || {}, erst = erstMonat(V) || `${y}-01-01`;
    const ms = []; for(let m = erst > `${y}-01-01` ? erst : `${y}-01-01`; m <= aus.slice(0, 7) + '-01'; m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 1))) ms.push(m);
    const rows = ms.map(m => { const M = Z.monat(D, S.id, V, +m.slice(0, 4), +m.slice(5, 7) - 1); return `<tr><td>${Z.MON[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</td><td>${hh(M.soll)}</td><td>${hh(M.ist)}</td><td>${M.gut ? hh(M.gut) : ''}</td><td>${M.korr ? hh(M.korr, true) : ''}</td><td>${hh(M.diff + M.korr, true) || '0 Std.'}</td><td>${hh(M.saldo1, true) || '0 Std.'}</td><td>${Z.tg(M.ferien1)} T</td></tr>`; }).join('');
    const w = t => ART[t] || '–';
    return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="UTF-8"><title>Austritt – ${esc(Z.name(b))}</title><style>@page{size:A4 portrait;margin:16mm 14mm}body{font:10.5pt/1.4 Arial,Helvetica,sans-serif;color:#323E4E;margin:0}h1{font-size:16pt;font-weight:600;margin:0 0 2px}
.kopf{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #323E4E;padding-bottom:6px;margin-bottom:12px}.kopf small{color:#8B9097}table{width:100%;border-collapse:collapse;font-size:9.5pt}th{text-align:right;font-weight:600;color:#8B9097;border-bottom:1px solid #C9CED4;padding:4px}
th:first-child,td:first-child{text-align:left}td{padding:4px;border-bottom:1px solid #EEF1F4;text-align:right}.box{margin-top:16px;background:#F5F7F9;border-radius:6px;padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:4px 28px}.box div{display:flex;justify-content:space-between}
.unt{margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:30px;font-size:9.5pt}.unt div{border-top:1px solid #323E4E;padding-top:4px}</style></head><body>
<div class="kopf"><div><h1>Austritt ${Z.datum(aus)}</h1><b>${esc(b.name_dokumente || Z.name(b))}</b></div><small>Knecht AG Naturnahe Gärten · Badhaus 42 · 3615 Heimenschwand</small></div>
<table><thead><tr><th>Monat</th><th>Soll</th><th>Gearbeitet</th><th>Abwesend</th><th>Korrektur</th><th>+/−</th><th>Saldo</th><th>Ferien Rest</th></tr></thead><tbody>${rows}</tbody></table>
<div class="box"><div><span>Überzeit am Austritt</span><b>${hh(A.saldo_min, true) || '0 Std.'}</b></div><div><span>Regelung</span><b>${A.saldo_min ? w(A.ueber_art) : '–'}</b></div>
<div><span>Ferien am Austritt</span><b>${Z.tg(+A.ferien)} T</b></div><div><span>Regelung</span><b>${+A.ferien ? w(A.ferien_art) : '–'}</b></div></div>${(S.schl || []).length ? `<p style="margin-top:14px;color:#B0452F"><b>Schlüssel noch nicht zurück:</b> ${esc(S.schl.join(', '))}</p>` : ''}
<div class="unt"><div>Büro: abgeschlossen am ${Z.datum(String(A.buero_am).slice(0, 10))}</div><div>Mitarbeiter/in «Stimmt so»${A.ma_am ? `: ${esc(A.ma_name || '')}, ${Z.datum(String(A.ma_am).slice(0, 10))}` : ''}</div></div></body></html>`; }
  const vorname = () => String(S.namen.get(S.id) || '').split(' ')[0];
  function statusTxt(st, m){ const Z = window.KGZeit, d = x => Z.datum(String(x).slice(0, 10)).replace(/\.\d{4}$/, '.'), h = Z.heute();
    if(!st) return '';
    if(st.s === 'best') return `<span class="chip ok" title="vom Mitarbeiter visiert">✓ abgeschlossen ${d(st.v.am)} ${new Date(st.v.am).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })}</span>`;
    if(st.s === 'frei') return `<span class="chip blau">Mitarbeiter visiert, seit ${d(st.r.frei_am)}</span>`;
    if(st.s === 'einwand') return `<span class="chip rot" title="${esc(st.r.einwand)}">stimmt nicht: ${esc(st.r.einwand)}</span>`;
    if(st.k) return st.k.z === 'erledigt' ? `<span class="chip ok" title="${esc(st.k.notiz)}">korrigiert ${d(st.k.erledigt_am)}</span>` : st.k.z === 'offen' ? `<span class="chip blau" title="${esc(st.k.notiz)}">wird korrigiert</span>` : `<span class="chip rot" title="${esc(st.k.notiz)}">nicht korrigiert</span>`;
    if(st.s === 'auf') return `<span class="chip blau" title="${esc(st.wa.notiz)}">wieder geöffnet ${d(st.wa.am)}</span>`;
    if(st.s === 'geaendert') return '<span class="chip rot">nach Visum geändert</span>';
    const tg = Math.floor((new Date(h) - new Date(monEnde(m))) / 864e5); return `<span class="chip ${tg >= 5 ? 'rot' : 'grau'}">Büro prüft${tg >= 5 ? ` · seit ${tg} T` : ''}</span>`; }

  // ---------- Kopf ----------
  function kopf(){ const Z = window.KGZeit, i = S.liste.indexOf(S.id), st = S.V ? Z.stand(S.V, Z.heute()) : null;
    const mon = !S.V ? '' : S.tab === 'monat' ? `<div style="display:flex;align-items:center;gap:6px"><button type="button" class="zk-rund" data-zkm="-1" aria-label="Vormonat">‹</button><b style="font-size:15px;min-width:130px;text-align:center">${Z.MON[+S.monat.slice(5, 7) - 1]} ${S.monat.slice(0, 4)}</b><button type="button" class="zk-rund" data-zkm="1" aria-label="Nächster Monat">›</button><button type="button" class="zk-rund" data-zka="druck" title="Monatskarte drucken / PDF" aria-label="Monatskarte drucken" style="margin-left:6px">${ic('drucken', 14)}</button></div>`
      : `<span style="font-size:13px" class="zk-muted">Saldo heute <b style="color:#323E4E">${S.V.anker.datum ? hh(st.saldo, true) || '0 Std.' : '–'}</b> · Ferien <b style="color:#323E4E">${Z.tg(st.ferien)} T</b></span>`;
    return `<div class="zk-k">${S.tab === 'monat' ? `<button type="button" class="zk-btn gh" style="padding:5px 12px" data-zkt="konto" title="Übersicht mit allen Monaten">‹ Zeitkonto</button>` : ''}<h2>${esc(S.namen.get(S.id) || '')}</h2><span class="zk-muted" style="font-size:15px;margin-left:-6px">${S.tab === 'monat' ? 'Monatskarte' : 'Zeitkonto'}</span>${mon}
      <div style="flex:1"></div>${S.liste.length > 1 ? `<button type="button" class="zk-lk" data-zkp="-1" ${i <= 0 ? 'disabled' : ''}>‹ Vorherige Person</button><button type="button" class="zk-lk" data-zkp="1" ${i < 0 || i >= S.liste.length - 1 ? 'disabled' : ''}>Nächste Person ›</button>` : ''}
      <button type="button" class="zk-rund" data-zkzu aria-label="Schliessen" title="Schliessen (Esc)">${ic('x', 14)}</button></div>`; }

  // ---------- Formular Korrektur (Monat und Konto) ----------
  function korrForm(datum, bezug){ return `<tr class="ed kf"><td colspan="12"><div class="tfz">${bezug ? `<b class="tft">Korrektur<small>zu ${window.KGZeit.tagTxt(bezug)}</small></b>` : ''}
      <label>Datum<input type="date" name="k_datum" value="${datum}" ${PW}${bezug ? ' disabled' : ''}></label><label>± Zeit<input name="k_std" placeholder="+2:00" ${PW} style="width:110px"></label><label>± Ferientage<input name="k_fer" placeholder="−1" ${PW} style="width:90px"></label>
      <label class="tfn">Notiz (Pflicht)<input name="k_notiz" ${PW}></label>${bezug ? '' : '<span class="tfk"><label style="flex-direction:row;align-items:center;gap:6px;font-size:13px;color:#323E4E"><input type="checkbox" name="k_ausz" style="height:auto"> Auszahlung</label></span>'}
      <span class="tfk"><button type="button" class="zk-btn" data-zka="ksave${bezug ? ':' + bezug : ''}">Speichern</button><button type="button" class="zk-btn gh" data-zka="abbr">Abbrechen</button></span></div></td></tr>`; }
  async function korrSpeichern(w, bezug){ const Z = window.KGZeit, v = n => (w.querySelector(`[name="${n}"]`)?.value || '').trim();
    const std = pm(v('k_std')), fer = v('k_fer') ? zahl(v('k_fer')) : 0, notiz = v('k_notiz'), datum = bezug ? Z.heute() : v('k_datum');
    if(std === null) return toast('Zeit als «+2 h 00», «−1:30» oder «1,5» eingeben.', true); if(fer === null) return toast('Ferientage als Zahl, z. B. −1.', true);
    if(!std && !fer) return toast('Zeit oder Ferientage eingeben.', true); if(!notiz) return toast('Bitte eine Notiz eingeben.', true); if(!datum) return toast('Bitte ein Datum wählen.', true);
    if(fest(S.D, datum.slice(0, 7) + '-01')) return toast('Dieser Monat ist schon abgegeben – bitte im laufenden Monat erfassen.', true);
    if(S.V.anker.datum && datum < S.V.anker.datum) return toast(`Datum liegt vor dem Start (${Z.datum(S.V.anker.datum)}) und würde nicht zählen.`, true);
    const r = { benutzer_id: S.id, datum, art: 'korrektur', std_min: std, ferien_tage: fer, notiz, auszahlung: !!w.querySelector('[name="k_ausz"]')?.checked, bezug_datum: bezug || null };
    const { error } = await sb().from('zeit_korrektur').insert(r); if(error) return fehler(error);
    S.form = null; S.edit = null; S.dirty = true; toast('Korrektur gespeichert.'); await neu(); }

  // ---------- Monatskarte ----------
  function monatHtml(){ const Z = window.KGZeit, id = S.id, a = S.monat, y = +a.slice(0, 4), mo = +a.slice(5, 7) - 1, e = monEnde(a), h = Z.heute(), { D, V } = S.md;
    const M = Z.monat(D, id, V, y, mo), fx = fest(D, a), erst = erstMonat(V), vorbei = monVorbei(a), st = erst && a >= erst && vorbei ? Z.monStatus(D, id, V, a) : null;
    const korrAlle = D.korr.get(id) || [], zuTag = new Map(); korrAlle.forEach(k => { if(k.art === 'korrektur' && k.bezug_datum){ const b = String(k.bezug_datum).slice(0, 10); if(!zuTag.has(b)) zuTag.set(b, []); zuTag.get(b).push(k); } });
    let rows = '';
    M.tage.forEach(t => { const s = t.d, wd = Z.pd(s).getDay(), we = wd === 0 || wd === 6, r = t.r;
      if(S.edit === s && !fx){ rows += tagForm(t); return; }
      const absN = t.abs.map(x => x.name + (x.anteil < 1 ? ` ½` : '')), plan = absN.length ? absN.join(', ') : (S.plan.get(s) || []).join(' · ');
      const zeit = !r ? (t.abs.length && !we ? '–' : '') : r.abwesend ? 'Abwesend' : r.beginn ? `${tt(r.beginn)} – ${tt(r.ende)}` : '';
      const fixT = r && r.fix ? (Z.FIX[r.fix] || r.fix) + (+r.fix_anteil < 1 ? ' halber Tag' : '') : '';
      const kz = zuTag.get(s) || [], kTxt = kz.map(k => hh(k.std_min, true) + (+k.ferien_tage ? ` ${+k.ferien_tage > 0 ? '+' : ''}${Z.tg(+k.ferien_tage)} T` : '')).join(', ');
      const kWo = kz.length && kz.some(k => String(k.datum).slice(0, 7) !== s.slice(0, 7)) ? ` <span class="zk-muted">(im ${Z.MON[+String(kz[0].datum).slice(5, 7) - 1]})</span>` : '';
      const buero = !!(r && r.erfasst_von && r.erfasst_von !== id);   // vom Büro geändert = Stift kräftig, sonst hell
      const flag = t.fehlt ? '<span class="flag" style="color:#B0452F">fehlt</span>' : t.konflikt || t.ohnePlan ? '<span class="flag" style="color:#9A6B00" title="Planer und Erfassung passen nicht zusammen">prüfen</span>'
        : buero ? '<span class="flag" style="color:#5B8DB8" title="Vom Büro eingetragen oder geändert">geändert</span>' : t.fei ? `<span class="flag zk-muted">${esc(t.fei)}</span>` : '';
      const notiz = [r && r.notiz, fixT, ...kz.map(k => k.notiz)].filter(Boolean).join(' · ');
      const cls = t.fehlt ? 'fehlt' : t.konflikt || t.ohnePlan ? 'pruef' : we || t.fei ? 'we' : '';
      const kannStift = !fx && !t.aus && !t.vor && (!we || r);
      rows += `<tr class="${cls}"><td><b>${Z.tagTxt(s)}</b></td><td title="${esc(plan)}">${esc(plan)}</td><td>${esc(zeit)}</td><td class="r">${r && r.beginn ? hs(r.znueni_min || 0) : ''}</td><td class="r">${r && r.beginn ? hs(r.mittag_min || 0) : ''}</td>
        <td class="r">${r ? hs(t.ist) : ''}</td><td class="r">${t.soll ? hs(t.soll) : ''}</td><td class="r">${t.diff ? hs(t.diff, true) : ''}</td><td class="r" style="font-weight:600">${kTxt}${kWo}</td>
        <td title="${esc(notiz)}" class="zk-muted">${esc(notiz)}</td><td>${flag}</td><td class="ak">${kannStift ? `<button type="button" class="zk-ib ${buero ? 'voll' : 'hell'}" data-zka="tag:${s}" title="Zeiten ändern" aria-label="Tag bearbeiten">${ic('edit', 12)}</button>` : ''}</td></tr>`; });
    const kL = M.korrL.slice();
    const kZeile = k => { const bv = Z.korrBest(D, id, k), was = k.bezug_datum ? 'zu ' + Z.tagTxt(String(k.bezug_datum).slice(0, 10)) : k.auszahlung ? 'Auszahlung' : 'Allgemein';
        rows += `<tr><td><b>${esc(was)}</b></td><td colspan="2" class="zk-muted">gebucht ${Z.datum(k.datum)}${k.erstellt_von && k.erstellt_von !== id ? ' · Büro' : ''}</td><td></td><td></td><td></td><td></td><td></td>
          <td class="r" style="font-weight:600">${k.std_min ? hs(k.std_min, true) : ''}${+k.ferien_tage ? ` ${+k.ferien_tage > 0 ? '+' : ''}${Z.tg(+k.ferien_tage)} T` : ''}</td><td title="${esc(k.notiz)}">${k.auszahlung && k.bezug_datum ? '' : ''}${esc(k.notiz)}</td><td>${bv ? '<span class="flag" style="color:#2F6B3E">✓ visiert</span>' : ''}</td>
          <td class="ak">${bv || fest(S.D, String(k.datum).slice(0, 7) + '-01') ? '' : `<button type="button" class="zk-ib danger zk-hov" data-zka="kweg:${k.id}" title="Korrektur löschen" aria-label="Korrektur löschen">${ic('trash', 12)}</button>`}</td></tr>`; };
    const kAlt = kL.filter(k => k.bezug_datum), kAllg = kL.filter(k => !k.bezug_datum);
    if(kAlt.length){ rows += `<tr class="sec"><td colspan="12">Korrekturen zu Tagen früherer Monate · zählen in diesem Monat</td></tr>`; kAlt.forEach(kZeile); }
    if(kAllg.length || S.form === 'korr'){ rows += `<tr class="sec"><td colspan="12">Allgemeine Korrekturen · an keinen Tag gebunden</td></tr>`; kAllg.forEach(kZeile);
      if(S.form === 'korr') rows += korrForm((h >= a && h <= e ? h : e < h ? e : a), null); }
    const fuss = `<div class="zk-fuss"><span>Soll <b>${hh(M.soll) || '0 Std.'}</b></span><span>Gearbeitet <b>${hh(M.ist) || '0 Std.'}</b></span>${M.gut ? `<span>Ferien/Krank angerechnet <b>${hh(M.gut)}</b></span>` : ''}
      ${M.korr ? `<span>Korrekturen <b>${hh(M.korr, true)}</b></span>` : ''}<span>Monat <b>${hh(M.diff + M.korr, true) || '0 Std.'}</b></span><span>Saldo Ende <b>${hh(M.saldo1, true) || '0 Std.'}</b></span><span>Ferien-Rest <b>${Z.tg(M.ferien1)} T</b></span>
      <div style="flex:1"></div>${M.fehlt ? `<span style="color:#B0452F;font-weight:600">${M.fehlt} Tag${M.fehlt > 1 ? 'e' : ''} ohne Eintrag</span>` : ''}
      ${!vorbei ? '<span class="chip grau">läuft noch</span>' : st ? statusTxt(st, a) : '<span class="zk-muted">vor dem Monatsabschluss</span>'}
</div>`;
    // Knöpfe alle zusammen unter der Monatskarte (2026-12-16)
    const auf = !fx && Z.korrAuftrag(D, id, a), jetzt = Z.monBild(D, id, V, a), vl = (Z.monRow(D, id, a) || {}).verlauf || [], wa = Z.wiederAuf(D, id, a);
    const knoepfe = `${fx && st && st.v && st.s !== 'frei' ? `<button type="button" class="zk-btn" data-zka="mauf:${a}" title="Vergessene Absenz oder falsche Zeiten: ändern und nochmals visieren lassen">Monat wieder öffnen …</button>` : ''}
      ${wa && st && st.s === 'auf' && !auf && !Z.monDiff(wa.vorher, jetzt).length ? `<button type="button" class="zk-btn gh" data-zka="mzu:${a}" title="Es wurde nichts geändert">Wieder abschliessen</button>` : ''}
      ${!fx && a < Z.addS(h, -Z.SPERRE_TAGE) && !(auf && auf.z === 'offen') ? freiK(D, a, e) : ''}
      ${!fx && a <= h && !(auf && auf.z === 'offen') ? `<button type="button" class="zk-btn" data-zka="korrl:${a}" title="Notiz aufs Handy: Was fehlt oder falsch ist">${esc(vorname())} korrigieren lassen …</button>` : ''}
      ${st && st.s === 'frei' ? `<button type="button" class="zk-btn gh" data-zka="zurueck:${a}" title="Solange ${esc(vorname())} noch nicht visiert hat">Zurückholen</button>` : ''}
      ${st && ['offen', 'auf', 'geaendert', 'einwand'].includes(st.s) ? `<button type="button" class="zk-btn" data-zka="visum:${a}">${esc(vorname())} zum Visieren geben ›</button>` : ''}`;
    const aufT = !auf ? '' : `<div class="zk-auf"><div><b>${auf.z === 'erledigt' ? `${esc(vorname())} hat am ${Z.datum(Z.ds(new Date(auf.erledigt_am)))} korrigiert` : auf.z === 'offen' ? `${esc(vorname())} korrigiert, offen bis ${bisTxt(auf.gueltig_bis)}` : `${esc(vorname())} hat nicht korrigiert`}</b><div style="white-space:pre-line">${esc(auf.notiz)}</div></div>${auf.z === 'offen' ? `<button type="button" class="zk-btn gh" data-zka="freiweg:${auf.id}">Zurückziehen</button>` : ''}</div>`;
    // Verlauf: jede Öffnung mit Grund und was sich geändert hat (bis zur nächsten Öffnung bzw. bis jetzt)
    const vlT = vl.map((x, i) => { const df = Z.monDiff(x.vorher, vl[i + 1] ? vl[i + 1].vorher : jetzt), off = wa && i === vl.length - 1;
      return `<div class="zk-auf"><div><b>${off ? 'Wieder geöffnet' : 'War wieder geöffnet'} am ${Z.datum(Z.ds(new Date(x.am)))}</b>${x.visum ? ` <span class="zk-muted">· war visiert am ${Z.datum(Z.ds(new Date(x.visum)))}</span>` : ''}<div style="white-space:pre-line">${esc(x.notiz)}</div>${df.length ? `<div style="margin-top:4px">${df.map(q => `${esc(q[0])} <span class="zk-muted">${q[1]} →</span> <b>${q[2]}</b>`).join(' &nbsp;·&nbsp; ')}</div>` : `<div class="zk-muted" style="margin-top:4px">${off ? 'Noch nichts geändert' : 'Nichts geändert'}</div>`}</div></div>`; }).join('');
    return `<div style="overflow-x:auto"><table style="min-width:1100px"><colgroup><col style="width:82px"><col style="width:16%"><col style="width:112px"><col style="width:74px"><col style="width:106px"><col style="width:108px"><col style="width:102px"><col style="width:108px"><col style="width:112px"><col><col style="width:96px"><col style="width:34px"></colgroup>
      <thead><tr><th>Tag</th><th>Laut Planer</th><th>Von – Bis</th><th class="r">Znüni</th><th class="r">Mittag</th><th class="r">Gearbeitet</th><th class="r">Soll</th><th class="r">±</th><th class="r" title="Korrektur zu diesem Tag">Korr. Tag</th><th>Notiz</th><th></th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      ${vlT}${aufT}${S.form === 'korr' ? '' : fx ? `<div class="zk-akt"><button type="button" class="zk-btn add" data-zka="kjetzt">+ Korrektur im ${Z.MON[+h.slice(5, 7) - 1]}</button> <span class="zk-muted" style="font-size:12px;margin-left:8px">${Z.MON[mo]} ist fest. Korrekturen zählen im laufenden Monat.</span><div style="flex:1"></div>${knoepfe}</div>` : `<div class="zk-akt"><button type="button" class="zk-btn add" data-zka="knew">+ Allgemeine Korrektur</button><div style="flex:1"></div>${knoepfe}</div>`}${fuss}`; }
  // Gesperrte Tage (älter als 7 Tage) für 24 Std. aufheben: Person kann diesen Monat selber auf dem Handy nachtragen (2026-12-16)
  const bisTxt = x => { const d = new Date(x); return `${window.KGZeit.tagTxt(window.KGZeit.ds(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr`; };
  function freiK(D, a, e){ const f = (D.frei.get(S.id) || []).find(x => !x.notiz && new Date(x.gueltig_bis) >= new Date() && x.von <= e && x.bis >= a);
    return f ? `<span class="zk-muted" style="font-size:12px">Sperrung aufgehoben bis ${bisTxt(f.gueltig_bis)}</span> <button type="button" class="zk-btn" data-zka="freiweg:${f.id}">Wieder sperren</button>`
      : ` <button type="button" class="zk-btn" data-zka="frei:${a}" title="${esc(vorname())} kann gesperrte Tage in diesem Monat 24 Stunden lang selber nachtragen">Sperrung 24 Stunden aufheben</button>`; }
  // Tag bearbeiten (2026-12-16): gleiche Möglichkeiten wie auf dem Handy – Arbeit mit Znüni und Mittag getrennt, Schule/Kurs/… ganzer oder halber Tag, Abwesend; Total rechnet mit
  const ZN = [0, 15, 30, 45, 60], MT = [0, 15, 30, 45, 60, 75, 90, 105, 120];
  function tagForm(t){ const Z = window.KGZeit, r = t.r, l = r && r.beginn ? r : [...(S.md.D.tage.get(S.id) || new Map()).values()].filter(x => x.beginn && !x.fix && x.tag < t.d).sort((a, b) => b.tag.localeCompare(a.tag))[0] || { beginn: '07:00', ende: '17:00', znueni_min: 15, mittag_min: 60 };
    const pl = !r && t.abs.find(x => x.w === 'fix'), plK = pl && Object.keys(Z.FIX).find(k => String(pl.name).toLowerCase().startsWith(Z.FIX[k].toLowerCase()));   // im Planer geplant → vorwählen
    const art = r && r.abwesend ? 'abw' : r && r.fix ? r.fix : plK || 'arbeit', ant = r && r.fix ? (+r.fix_anteil === 1 ? 'ganz' : r.beginn ? 'plus' : 'halb') : pl && pl.anteil < 1 ? 'halb' : 'ganz';
    const op = (v, n, w) => `<option value="${v}"${v === w ? ' selected' : ''}>${n}</option>`, min = (L, w) => [...new Set([...L, w || 0])].sort((a, b) => a - b).map(m => op(m, m ? hh(m) : 'keine', w || 0)).join('');
    const plan = t.abs.map(x => x.name + (x.anteil < 1 ? ' ½' : '')).join(', ') || (S.plan.get(t.d) || []).join(' · ');
    return `<tr class="ed tf" data-basis="${t.basis || 0}"><td colspan="12"><div class="tfz"><b class="tft">${Z.tagTxt(t.d)}${plan ? `<small>${esc(plan)}</small>` : ''}</b>
      <label>Art<select name="t_art">${op('arbeit', 'Arbeit', art)}${Object.entries(Z.FIX).map(([k, n]) => op(k, n, art)).join('')}${op('abw', 'Abwesend', art)}</select></label>
      <label data-tf="fix">Dauer<select name="t_ant">${op('ganz', 'Ganzer Tag', ant)}${op('halb', 'Halber Tag', ant)}${op('plus', 'Halber Tag + Arbeit', ant)}</select></label>
      <label data-tf="zeit">Von<input type="time" name="t_von" value="${tt(l.beginn)}" ${PW}></label><label data-tf="zeit">Bis<input type="time" name="t_bis" value="${tt(l.ende)}" ${PW}></label>
      <label data-tf="zeit">Znüni<select name="t_zn">${min(ZN, l.znueni_min)}</select></label><label data-tf="zeit">Mittag<select name="t_mi">${min(MT, l.mittag_min)}</select></label>
      <label class="tfn"><span data-tfl>Notiz</span><input name="t_notiz" value="${esc(r && r.notiz || '')}" maxlength="200" ${PW}></label>
      <span class="tfs">Total<b data-tfs></b></span>
      <span class="tfk"><button type="button" class="zk-btn" data-zka="tsave:${t.d}">Speichern</button><button type="button" class="zk-btn gh" data-zka="abbr">Abbrechen</button>${r ? `<button type="button" class="zk-ib danger" data-zka="tweg:${t.d}" title="Eintrag löschen" aria-label="Eintrag löschen">${ic('trash', 12)}</button>` : ''}</span></div></td></tr>`; }
  // Werte aus der Zeile + Total; blendet Felder je nach Art ein. min = null: Zeiten stimmen nicht
  function tagLesen(w){ const Z = window.KGZeit, v = n => (w.querySelector(`[name="${n}"]`)?.value || '').trim(), art = v('t_art'), fix = art !== 'arbeit' && art !== 'abw', ant = v('t_ant'), zeit = art === 'arbeit' || (fix && ant === 'plus');
    const von = v('t_von'), bis = v('t_bis'), zn = +v('t_zn'), mi = +v('t_mi'), arb = !zeit ? 0 : von && bis ? Z.tm(bis) - Z.tm(von) - zn - mi : -1, anteil = fix ? (ant === 'ganz' ? 1 : .5) : 0;
    w.querySelectorAll('[data-tf]').forEach(x => { x.style.display = (x.dataset.tf === 'fix' ? fix : zeit) ? '' : 'none'; });
    w.querySelector('[data-tfl]').textContent = art === 'bezahlt' ? `Grund (${Z.FIX_GRUND.slice(0, 2).join(', ')} …)` : art === 'abw' ? 'Grund' : 'Notiz';
    const min = zeit && arb <= 0 ? null : arb + Math.round(Z.fixTag(+w.dataset.basis) * anteil), s = w.querySelector('[data-tfs]'); s.textContent = min === null ? 'Zeiten prüfen' : hh(min) || '0 Std.'; s.style.color = min === null ? '#B0452F' : '';
    return { art, fix, zeit, von, bis, zn, mi, anteil, min, notiz: v('t_notiz') }; }
  function tagEingabe(e){ const w = e.target.closest && e.target.closest('#kgZk tr.tf'); if(!w) return;
    if(e.type === 'change' && e.target.name === 't_ant' && e.target.value === 'plus') [['t_von', '13:00'], ['t_bis', '17:00'], ['t_zn', '0'], ['t_mi', '0']].forEach(([n, x]) => { w.querySelector(`[name="${n}"]`).value = x; });
    tagLesen(w); }
  async function tagSpeichern(w, s){ const F = tagLesen(w);
    if(F.min === null) return toast('«Bis» muss nach «Von» plus Pausen sein.', true); if(F.art === 'bezahlt' && !F.notiz) return toast('Bitte einen Grund eingeben (Umzug, Hochzeit …).', true);
    const { data: { session } } = await sb().auth.getSession();
    const row = { benutzer_id: S.id, tag: s, beginn: F.zeit ? F.von : null, ende: F.zeit ? F.bis : null, znueni_min: F.zeit ? F.zn : 0, mittag_min: F.zeit ? F.mi : 0, notiz: F.notiz || null, abwesend: F.art === 'abw', fix: F.fix ? F.art : null, fix_anteil: F.anteil, erfasst_von: session ? session.user.id : null, geaendert_am: new Date().toISOString() };
    // Nichts verändert = nicht speichern, sonst stünde zu Unrecht «geändert» da (2026-12-16)
    const alt = S.md && S.md.D.tage.get(S.id)?.get(s), bild = r => JSON.stringify([tt(r.beginn), tt(r.ende), +r.znueni_min || 0, +r.mittag_min || 0, r.notiz || '', !!r.abwesend, r.fix || '', r.fix ? +r.fix_anteil || 0 : 0]);
    if(alt && bild(alt) === bild(row)){ S.edit = null; return zeichnen(); }
    const { error } = await sb().from('zeit_tag').upsert(row, { onConflict: 'benutzer_id,tag' }); if(error) return fehler(error);
    S.edit = null; S.dirty = true; toast('Gespeichert.'); await neu(); }

  // ---------- Zeitkonto ----------
  const WTL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
  const halb = m => !+m ? 0 : +m <= window.KGZeit.STD / 2 + 1 ? 1 : 2;
  const tageAus = p => { const Z = window.KGZeit, ks = Z.WKEY.slice(1, 6), o = {}; if(p % 10){ ks.forEach(k => o[k] = Math.round(Z.STD * p / 100)); return o; }
    let rest = 10 - Math.round(p / 10); for(let i = 4; i >= 0; i--){ const w = Math.min(2, Math.max(0, rest)); o[ks[i]] = (2 - w) * Z.STD / 2; rest -= w; } return o; };
  function kontoHtml(){ const Z = window.KGZeit, id = S.id, { D, V } = S, h = Z.heute(), cy = +h.slice(0, 4), b = D.benutzer.get(id) || {};
    const an = D.anst.get(id) || [], ko = D.korr.get(id) || [], ks = Z.WKEY.slice(1, 6);
    // Start
    const sts = ko.filter(k => k.art === 'start'), s0 = sts[sts.length - 1] || null, startFest = !!s0 && ((D.visum.get(id) || []).length > 0 || (D.absch.get(id) || []).length > 0);
    const inp = (n, v, ph, w) => startFest ? `<b style="color:#323E4E;font-size:14px">${esc(v || ph)}</b>` : `<input name="${n}" value="${esc(v)}" placeholder="${esc(ph)}" ${PW} style="width:${w}px;text-align:right;padding:4px 7px;font-size:13px">`;
    // Start/Ende des Zeitkontos: «wie Eintritt/Austritt» oder eigenes Datum (2026-12-10)
    const visFest = (D.visum.get(id) || []).length > 0, endeFest = !!S.aus, sEff = startDatum(), eEff = b.austritt || null;
    const fixT = (d, warum) => `<span class="zk-fix" title="${esc(warum)}"><b>${d ? Z.datum(d) : '–'}</b> ${ic('lock', 12)}</span>`;
    const wahl = (k, eigen, d, wie, festW, titel) => festW ? fixT(d, titel) : `<select class="zk-sel" data-zse="${k}"><option value="wie"${eigen ? '' : ' selected'}>${wie}</option><option value="eigen"${eigen ? ' selected' : ''}>eigenes Datum</option></select>`
      + (eigen ? `<input type="date" class="zk-dat" data-zsd="${k}" value="${esc(d || '')}">` : `<span class="zk-muted" style="font-size:13px">${d ? Z.datum(d) : '–'}</span>`);
    const sEig = S.startEigen != null ? S.startEigen : !!b.zeit_start, eEig = S.endeEigen != null ? S.endeEigen : !!b.zeit_ende;
    const sTit = b.ein_firma && b.ein_firma < Z.VISUM_AB ? ` title="Eintritt ${esc(Z.datum(b.ein_firma))} · Zeiterfassung frühestens ab ${esc(Z.datum(Z.VISUM_AB))}"` : '';
    // Eintritt/Austritt der Anstellung stehen hier und nicht mehr vorne in der Kachel (2026-12-17)
    const fDat = (k, l, v) => `<label class="zk-sw" style="font-size:13px"><b>${l}</b><input type="date" class="zk-dat" data-zfirma="${k}" value="${esc(v || '')}" ${PW}></label>`;
    let html = `<div class="zk-box"><div class="zk-bk"><h3>Anstellung</h3>${fDat('eintritt', 'Eintritt', b.ein_firma)}<span style="width:4px"></span>${fDat('austritt', 'Austritt', b.aus_firma)}</div></div>
      <div class="zk-box"><div class="zk-bk zk-start"><h3>Start Stundenberechnung</h3><span class="zk-sw"${sTit}>${wahl('start', sEig, sEig ? b.zeit_start : sEff, b.ein_firma && b.ein_firma >= Z.VISUM_AB ? 'wie Eintritt' : 'ab Einführung', visFest, 'Fest seit dem ersten Visum')}</span>
      <h3 style="margin-left:18px">Ende Stundenberechnung</h3><span class="zk-sw">${wahl('ende', eEig, eEig ? b.zeit_ende : eEff, 'wie Austritt', endeFest, 'Fest seit dem Austrittsabschluss')}</span>
      <div style="flex:1"></div>
      <label class="zk-muted" style="font-size:13px" title="Stand am Starttag (aus der Zeit davor)">Startsaldo Überzeit ${inp('st_std', s0 ? hh(s0.std_min, true) || '0 Std.' : '', '0 Std.', 96)}</label>
      <label class="zk-muted" style="font-size:13px" title="Stand am Starttag (aus der Zeit davor)">Startsaldo Ferien ${inp('st_fer', s0 ? Z.tg(+s0.ferien_tage) + ' T' : '', '0 T', 70)}</label>
      ${startFest ? `<span class="zk-muted" title="Fest seit dem ersten Visum – Änderungen als allgemeine Korrektur" style="display:inline-flex">${ic('lock', 13)}</span>` : ''}</div></div>`;
    // Pensum & Ferien
    const fwA = a => a.ferien_wochen != null ? +a.ferien_wochen : Z.ferienWochen(D, id, a.ab || h, a);
    const opts = a => `<option value="std"${a.lohnart === 'stunde' ? ' selected' : ''}>Stundenlohn</option>` + [...new Set([100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10, a.lohnart === 'stunde' ? 100 : +a.pensum])].sort((x, y) => y - x)
      .map(p => `<option value="${p}"${a.lohnart !== 'stunde' && +a.pensum === p ? ' selected' : ''}>${p} %</option>`).join('');
    const tageVN = a => { const ht = a.halbtage || {}; return ks.map((k, i) => { const x = halb(a[k]), v = x === 2 || (x === 1 && ht[k] !== 'n'), n = x === 2 || (x === 1 && ht[k] === 'n');
      return `<span class="tg">${WTL[i]}<span class="vn"><button type="button" class="${v ? 'on' : ''}" data-zh="${a.id}:${k}:v" title="Vormittag">V</button><button type="button" class="${n ? 'on' : ''}" data-zh="${a.id}:${k}:n" title="Nachmittag">N</button></span></span>`; }).join(''); };
    const tageTxt = a => ks.map((k, i) => { const x = halb(a[k]); return x ? `<span class="tg">${WTL[i]}${x === 1 ? ' ½' : ''}</span>` : ''; }).join('');
    const akt = Z.anstAm(D, id, h);
    const zeile = a => { const neu = a.id === 'neu', fx = !neu && gesperrt(a.ab), std = a.lohnart === 'stunde', fw = fwA(a), ft = std ? '–' : `${Z.tg(fw)} Wo. <span class="zk-muted fw">= ${Z.tg(fw * 5 * (+a.pensum || 100) / 100)} T</span>`;
      const mark = a === akt ? ' style="font-weight:600"' : a.ab > h ? ' class="zk-muted"' : '';
      if(fx) return `<tr title="Monat visiert – nicht mehr änderbar${a.notiz ? ' · ' + esc(a.notiz) : ''}"><td${mark}>${Z.datum(a.ab)}</td><td>${std ? 'Stundenlohn' : +a.pensum + ' %'}</td><td>${std ? '–' : tageTxt(a)}</td><td>${ft}</td><td class="ak">${ic('lock', 12)}</td></tr>`;
      return `<tr${neu ? ' class="ed"' : ''}><td><input type="date" data-zf="ab" data-zid="${a.id}" value="${a.ab || ''}" ${PW} style="width:126px"></td><td><select data-zf="pensum" data-zid="${a.id}" ${PW} style="width:104px">${opts(a)}</select></td>
        <td>${std ? '–' : tageVN(a)}</td><td>${std ? '–' : `<input data-zf="ferien" data-zid="${a.id}" value="${Z.tg(fw)}" ${PW} style="width:38px;text-align:right"> Wo. <span class="zk-muted fw">= ${Z.tg(fw * 5 * (+a.pensum || 100) / 100)} T</span>`}</td>
        <td class="ak">${neu ? `<button type="button" class="zk-ib" data-zka="abbr" title="Abbrechen" aria-label="Abbrechen">${ic('x', 12)}</button>` : a === an[0] ? '' : `<button type="button" class="zk-ib danger zk-hov" data-zka="aweg:${a.id}" title="Zeile löschen (noch nicht visiert)" aria-label="Zeile löschen">${ic('trash', 12)}</button>`}</td></tr>`; };
    const pl = an.slice().concat(S.neuAnst ? [S.neuAnst] : []);
    const pensum = `<div class="zk-box"><div class="zk-bk"><h3>Pensum &amp; Ferien</h3></div>
      <table><colgroup><col style="width:132px"><col style="width:112px"><col><col style="width:140px"><col style="width:34px"></colgroup><thead><tr><th>Ab</th><th>Pensum</th><th>Arbeitstage (Vormittag | Nachmittag)</th><th>Ferien pro Jahr</th><th></th></tr></thead>
      <tbody>${pl.map(zeile).join('') || '<tr><td colspan="5" class="zk-muted">Noch kein Pensum erfasst.</td></tr>'}</tbody></table>
      <div class="zk-bf">${S.neuAnst ? '<span class="zk-muted" style="font-size:12px">Datum wählen, ab dem das neue Pensum gilt – dann speichert es.</span>' : `<button type="button" class="zk-btn add" data-zka="anew">+ Pensum ändern ab …</button>`}</div></div>`;
    html += pensum;
    return html + abschlHtml(); }   // Start, Pensum & Ferien, dann die Monate (Stefan 2026-12-16)
  function abschlHtml(){ const Z = window.KGZeit, id = S.id, { D, V } = S, h = Z.heute(), cy = +h.slice(0, 4), ab = D.absch.get(id) || [];
    const erst = erstMonat(V), y0 = Math.min(cy, erst ? +erst.slice(0, 4) : cy, ...ab.map(x => x.jahr));
    let html = `<div class="zk-box"><div class="zk-bk"><h3>Monate</h3></div>` + austrittHtml();
    for(let y = cy; y >= y0; y--){ const a = ab.find(x => x.jahr === y), auf = S.auf.has(y), st = Z.stand(V, h);
      const sum = a ? `Jahresabschluss <span style="color:#2F6B3E">✓ ${Z.datum(String(a.buero_am || `${y + 1}-01-01`).slice(0, 10))}</span> · Übertrag <b>${hh(a.saldo_min, true) || '0 Std.'}</b> und <b>${Z.tg(+a.ferien_rest)} T</b>${a.ma_am ? ` · bestätigt von ${esc(a.ma_name || vorname())}` : ' · Bestätigung offen'}`
        : y === cy ? `läuft · Saldo heute <b>${V.anker.datum ? hh(st.saldo, true) || '0 Std.' : '–'}</b> · Ferien-Rest <b>${Z.tg(st.ferien)} T</b>` : '<span style="color:#B0452F">noch nicht abgeschlossen</span>';
      html += `<div class="jahr" data-zka="jahr:${y}"><b style="width:64px">${auf ? '▾' : '›'} ${y}</b><span class="zk-muted">${sum}</span></div>`;
      if(auf) html += S.jahrHtml[y] || `<div class="zk-bf zk-muted">Lädt …</div>`; }
    return html + '</div>'; }
  async function jahrBauen(y){ const Z = window.KGZeit, id = S.id, h = Z.heute(), cy = +h.slice(0, 4), { D, V } = await jahrDaten(y), erst = erstMonat(V) || erstMonat(S.V), a = (S.D.absch.get(id) || []).find(x => x.jahr === y);
    const bis = y === cy ? h.slice(0, 7) + '-01' : `${y}-12-01`, von = erst && erst > `${y}-01-01` ? erst : `${y}-01-01`; const ms = [];
    for(let m = bis; m >= von; m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7) - 2, 1))) ms.push(m);
    let rows = ms.map(m => { const M = Z.monat(D, id, V, y, +m.slice(5, 7) - 1), vorbei = monVorbei(m), st = vorbei && erst && m >= erst ? Z.monStatus(D, id, V, m) : null;
      return `<tr class="kl" tabindex="0" data-zka="oeffne:${m}" title="Monatskarte öffnen"><td style="padding-left:30px"><b>${Z.MON[+m.slice(5, 7) - 1]}</b></td><td class="r">${hs(M.soll)}</td><td class="r">${hs(M.ist)}</td><td class="r">${M.gut ? hs(M.gut) : ''}</td><td class="r">${M.korr || M.korrF ? `<button type="button" class="zk-lk" data-zka="oeffne:${m}" title="${esc(M.korrL.map(k => (k.bezug_datum ? 'zu ' + Z.tagTxt(String(k.bezug_datum).slice(0, 10)) : k.auszahlung ? 'Auszahlung' : 'Allgemein') + ': ' + k.notiz).join(' · '))}" style="text-decoration:underline dotted">${M.korr ? hs(M.korr, true) : ''}${M.korrF ? ` ${M.korrF > 0 ? '+' : ''}${Z.tg(M.korrF)} T` : ''}</button>` : ''}</td><td class="r">${hs(M.diff + M.korr, true)}</td>
        <td class="r"><b>${hs(M.saldo1, true)}</b></td><td class="r">${Z.tg(M.ferien1)} T</td><td>${!vorbei ? '<span class="chip grau">läuft noch</span>' : st ? statusTxt(st, m) : ''}${M.fehlt && vorbei ? ` <span class="flag" style="color:#B0452F">${M.fehlt} fehlt</span>` : ''}</td>
        <td class="ak zk-muted">›</td></tr>`; }).join('');
    const jab = a ? `<span style="color:#2F6B3E">✓ abgeschlossen</span> · Saldo ${hh(a.saldo_min, true) || '0 Std.'} · Ferien ${Z.tg(+a.ferien_rest)} T ${a.ma_am ? `· bestätigt ${Z.datum(String(a.ma_am).slice(0, 10))}` : '· wartet auf «Stimmt so» (Handy)'}
        <button type="button" class="zk-ib" data-zka="blatt:${y}" title="Jahresblatt drucken / PDF" aria-label="Jahresblatt">${ic('drucken', 12)}</button> <button type="button" class="zk-ib danger" data-zka="jweg:${a.id}" title="Abschluss aufheben" aria-label="Abschluss aufheben">${ic('trash', 12)}</button>`
      : ausDat() && +ausDat().slice(0, 4) === y ? '<span class="zk-muted">kein Jahresabschluss nötig – Austritt (oben)</span>'
      : y < cy ? (() => { const P = jahrPruef(D, id, y); return `<button type="button" class="zk-btn" style="padding:3px 10px;font-size:12px" data-zka="jahrab:${y}">${y} abschliessen …</button> `
          + (P.offen.length ? `<span style="color:#B0452F;font-size:12px">noch nicht visiert: ${monKurz(P.offen)}</span>` : `<span class="zk-muted" style="font-size:12px">bereit${P.ueber ? ` · Überzeit ${hh(P.ueber)} über der Grenze` : ''}${P.ferienHoch ? ' · <span style="color:#B0452F">viele Ferien übrig</span>' : ''}</span>`); })() : `<span class="zk-muted">möglich ab 1.1.${y + 1}</span>`;
    rows += `<tr style="background:#FAFBFC"><td style="padding-left:30px" class="zk-muted">Jahresabschluss</td><td colspan="9">${jab}</td></tr>`;
    S.jahrHtml[y] = `<table><colgroup><col style="width:150px"><col><col><col><col><col><col><col><col style="width:300px"><col style="width:34px"></colgroup>
      <thead><tr><th style="padding-left:30px">Monat</th><th class="r">Soll</th><th class="r">Gearbeitet</th><th class="r">Angerechnet</th><th class="r">Korrektur</th><th class="r">Monat ±</th><th class="r">Saldo Ende</th><th class="r">Ferien-Rest</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>`; }
  async function anstSpeichern(aid, aend){ const Z = window.KGZeit, an = S.D.anst.get(S.id) || []; let error;
    if(aid === 'neu'){ const r = { ...S.neuAnst, ...aend }; S.neuAnst = r; if(!r.ab) return zeichnen();
      if(gesperrt(r.ab)) return toast('Dieser Monat ist schon abgegeben – späteres Datum wählen.', true);
      const { id: _i, ...ins } = r; ({ error } = await sb().from('zeit_anstellung').insert({ ...ins, benutzer_id: S.id })); if(!error) S.neuAnst = null; }
    else { const a = an.find(x => x.id === aid); if(!a) return; if(gesperrt(a.ab) || (aend.ab && gesperrt(aend.ab))) return toast('Dieser Monat ist schon abgegeben – bitte «+ Pensum ändern ab …».', true);
      ({ error } = await sb().from('zeit_anstellung').update(aend).eq('id', aid)); }
    if(error) return toast(error.code === '23505' ? 'Für dieses Datum gibt es schon eine Zeile.' : (error.message || 'Fehler'), true);
    S.dirty = true; await neu(); toast('Gespeichert.');
    const akt = Z.anstAm(S.D, S.id, Z.heute()); if(akt) await sb().from('benutzer').update({ pensum: akt.lohnart === 'stunde' ? 'Stundenlohn' : +akt.pensum + ' %' }).eq('id', S.id); }   // Pensum-Text für Doku-Tools
  const startDatum = () => { const b = S.D.benutzer.get(S.id) || {}; return b.eintritt && b.eintritt > window.KGZeit.VISUM_AB ? b.eintritt : window.KGZeit.VISUM_AB; };
  async function zeitDatum(k, v){ const { error } = await sb().from('benutzer').update({ [k === 'start' ? 'zeit_start' : 'zeit_ende']: v || null }).eq('id', S.id);
    if(error){ fehler(error); return neu(); } S.startEigen = S.endeEigen = null; S.dirty = true; await neu(); toast(k === 'start' ? 'Start gespeichert.' : 'Ende gespeichert.'); }
  async function firmaDatum(k, v){ if(v && v < '1950') return;   // Jahr noch nicht fertig getippt
    const { error } = await sb().from('benutzer').update({ [k]: v || null }).eq('id', S.id); if(error){ fehler(error); return neu(); }
    S.dirty = true; await neu(); toast(k === 'eintritt' ? 'Eintritt gespeichert.' : 'Austritt gespeichert.'); }
  async function startSpeichern(w){ const Z = window.KGZeit, v = n => (w.querySelector(`[name="${n}"]`)?.value || '').trim(), ko = S.D.korr.get(S.id) || [], s0 = ko.filter(k => k.art === 'start').slice(-1)[0];
    const datum = startDatum(), std = pm(v('st_std')), fer = v('st_fer') ? zahl(v('st_fer')) : 0;
    if(std === null) return toast('Startsaldo als «+12 h 30», «12:30» oder «15 T 7:54».', true); if(fer === null) return toast('Ferien-Rest als Zahl (Tage).', true);
    const r = { benutzer_id: S.id, datum, art: 'start', std_min: std, ferien_tage: fer, notiz: s0 ? s0.notiz : 'Startsaldo' };
    const { error } = s0 ? await sb().from('zeit_korrektur').update(r).eq('id', s0.id) : await sb().from('zeit_korrektur').insert(r); if(error) return fehler(error);
    S.dirty = true; await neu(); toast('Start gespeichert.'); }

  // ---------- Zeichnen ----------
  function zeichnen(){ const d = document.getElementById('kgZk'); if(!d || !S) return; const w = d.querySelector('.zk-w'), y = d.scrollTop;
    w.innerHTML = kopf() + (S.fehler ? `<div class="zk-muted">Konnte nicht laden: ${esc(S.fehler)}</div>` : !S.D ? '<div class="zk-muted">Lädt …</div>' : S.tab === 'monat' ? monatHtml() : kontoHtml()); d.scrollTop = y;
    const tf = w.querySelector('tr.tf'); if(tf) tagLesen(tf);
    const f = w.querySelector('tr.ed input:not([disabled])'); if(f && !S._fok){ S._fok = true; setTimeout(() => f.focus(), 0); } }
  async function neu(){ try { S.fehler = null; await laden(); await vorbereiten(); } catch(e){ S.fehler = e.message || String(e); } zeichnen(); }
  async function vorbereiten(){ const y = +S.monat.slice(0, 4); if(S.tab === 'monat'){ S.md = await jahrDaten(y); if(S.planM !== S.monat) await planLaden(); }
    else { S.jahrHtml = {}; for(const j of S.auf) await jahrBauen(j); } }
  // Monat, der dran ist: ältester vergangener Monat ab Start/Visum-Beginn, der noch nicht visiert oder zum Visieren gegeben ist; sonst der aktuelle
  function dranMonat(){ const Z = window.KGZeit, h = Z.heute(), akt = h.slice(0, 7) + '-01', erst = erstMonat(S.V); if(!erst) return akt;
    for(let m = erst; m <= akt; m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 1))){ if(!monVorbei(m)) continue; const st = Z.monStatus(S.D, S.id, S.V, m); if(['offen', 'auf', 'geaendert', 'einwand'].includes(st.s)) return m; }
    return akt; }

  async function klick(e){ const d = document.getElementById('kgZk'); if(!d || !S) return; const Z = window.KGZeit;
    if(e.target === d) return schliessen();
    const t = e.target.closest('[data-zkzu],[data-zkt],[data-zkm],[data-zkp],[data-zka],[data-zh]'); if(!t) return;
    if(t.hasAttribute('data-zkzu')) return schliessen();
    if(t.dataset.zkt){ const hs0 = history.state || {}; return hs0.kgzk > 1 && hs0.zkv === 'konto' ? history.back() : wechsel('konto', S.monat); }
    if(t.dataset.zkm){ S.monat = Z.ds(new Date(+S.monat.slice(0, 4), +S.monat.slice(5, 7) - 1 + +t.dataset.zkm, 1)); S.edit = null; S.form = null; zeichnen(); await vorbereiten(); return zeichnen(); }
    if(t.dataset.zkp){ if(t.disabled) return; const i = S.liste.indexOf(S.id) + +t.dataset.zkp; if(i < 0 || i >= S.liste.length) return; return person(S.liste[i]); }
    if(t.dataset.zh){ const [aid, k, hv] = t.dataset.zh.split(':'), a = aid === 'neu' ? S.neuAnst : (S.D.anst.get(S.id) || []).find(x => x.id === aid); if(!a) return;
      const ks = Z.WKEY.slice(1, 6), ht = { ...(a.halbtage || {}) }, st = Object.fromEntries(ks.map(x => { const q = halb(a[x]); return [x, { v: q === 2 || (q === 1 && ht[x] !== 'n'), n: q === 2 || (q === 1 && ht[x] === 'n') }]; }));
      st[k][hv] = !st[k][hv]; const r = { lohnart: 'monat', min_sa: 0 }, nh = {}; let H = 0;
      ks.forEach(x => { const c = (st[x].v ? 1 : 0) + (st[x].n ? 1 : 0); H += c; r[x] = c * Z.STD / 2; if(c === 1) nh[x] = st[x].v ? 'v' : 'n'; });
      if(!H) return toast('Mindestens ein halber Tag.', true); r.pensum = H * 10; r.halbtage = Object.keys(nh).length ? nh : null; return anstSpeichern(aid, r); }
    const [a, x] = String(t.dataset.zka).split(/:(.*)/s);
    if(a === 'abbr'){ S.edit = null; S.form = null; S.neuAnst = null; return zeichnen(); }
    if(a === 'tag'){ S.edit = x; S.form = null; S._fok = false; return zeichnen(); }
    if(a === 'druck'){ if(!S.md) return; return Z.drucken(Z.stempelkarte(S.md.D, S.id, S.md.V, +S.monat.slice(0, 4), +S.monat.slice(5, 7) - 1)); }
    if(a === 'frei'){ t.disabled = true; const { error } = await sb().from('zeit_freigabe').insert({ benutzer_id: S.id, von: x, bis: monEnde(x) }); t.disabled = false; if(error) return fehler(error);
      toast(`Sperrung aufgehoben: ${vorname()} kann ${Z.MON[+x.slice(5, 7) - 1]} 24 Stunden lang nachtragen.`); return neu(); }
    if(a === 'korrl') return korrLassen(x);
    if(a === 'mauf'){ if(await KG.monatOeffnen(S.id, x, S.namen.get(S.id))){ S.dirty = true; S.offen?.add(S.id); return neu(); } return; }
    if(a === 'mzu'){ const r = Z.monRow(S.D, S.id, x); t.disabled = true; const { error } = await sb().from('zeit_monat').update({ auf_am: null, verlauf: (r.verlauf || []).slice(0, -1) }).eq('benutzer_id', S.id).eq('monat', x); t.disabled = false; if(error) return fehler(error); S.dirty = true; toast('Wieder abgeschlossen.'); return neu(); }
    if(a === 'freiweg'){ t.disabled = true; const { error } = await sb().from('zeit_freigabe').delete().eq('id', x); t.disabled = false; if(error) return fehler(error); toast('Wieder gesperrt.'); return neu(); }
    if(a === 'knew'){ S.form = 'korr'; S.edit = null; S._fok = false; return zeichnen(); }
    if(a === 'kjetzt'){ S.monat = Z.heute().slice(0, 7) + '-01'; S.edit = null; await vorbereiten(); S.form = 'korr'; S._fok = false; return zeichnen(); }
    if(a === 'zurueck'){ if(!(await frage(`${Z.MON[+x.slice(5, 7) - 1]} zurückholen? ${vorname()} kann dann erst wieder visieren, wenn du den Monat neu gibst.`, 'Zurückholen'))) return;
      const { error } = await sb().from('zeit_monat').update({ frei_am: null }).eq('benutzer_id', S.id).eq('monat', x); if(error) return fehler(error); S.dirty = true; S.offen?.add(S.id); toast('Zurückgeholt.'); return neu(); }
    if(a === 'ksave'){ t.disabled = true; await korrSpeichern(t.closest('tr'), x || null); t.disabled = false; return; }
    if(a === 'tsave'){ t.disabled = true; await tagSpeichern(t.closest('tr'), x); t.disabled = false; return; }
    if(a === 'tweg'){ if(!(await frage(`Eintrag vom ${Z.tagTxt(x)} löschen?`, 'Löschen', true))) return; const { error } = await sb().from('zeit_tag').delete().eq('benutzer_id', S.id).eq('tag', x); if(error) return fehler(error); S.edit = null; S.dirty = true; toast('Gelöscht.'); return neu(); }
    if(a === 'kweg'){ if(!(await frage('Diese Korrektur löschen?', 'Löschen', true))) return; const { error } = await sb().from('zeit_korrektur').delete().eq('id', x); if(error) return fehler(error); S.dirty = true; toast('Gelöscht.'); return neu(); }
    if(a === 'aweg'){ if(!(await frage('Diese Pensum-Zeile löschen? Ab diesem Datum gilt dann wieder das vorherige Pensum.', 'Löschen', true))) return; const { error } = await sb().from('zeit_anstellung').delete().eq('id', x); if(error) return fehler(error); S.dirty = true; toast('Gelöscht.'); return neu(); }
    if(a === 'anew'){ const akt = Z.anstAm(S.D, S.id, Z.heute()) || (S.D.anst.get(S.id) || []).slice(-1)[0], ks = Z.WKEY.slice(1, 6);
      S.neuAnst = { id: 'neu', ab: '', lohnart: akt ? akt.lohnart : 'monat', pensum: akt ? +akt.pensum : 100, min_sa: 0, halbtage: akt ? akt.halbtage || null : null,
        ferien_wochen: akt && akt.ferien_wochen != null ? +akt.ferien_wochen : +Z.CFG.ferien_wochen, ...Object.fromEntries(ks.map(k => [k, akt ? +akt[k] : Z.STD])) }; S._fok = false; return zeichnen(); }
    if(a === 'visum'){ const y = +x.slice(0, 4), { D, V } = await jahrDaten(y), M = Z.monat(D, S.id, V, y, +x.slice(5, 7) - 1);
      if(M.fehlt && !(await frage(`${M.fehlt} Arbeitstag${M.fehlt > 1 ? 'e sind' : ' ist'} nicht erfasst. Trotzdem zum Visieren geben?`, 'Zum Visieren geben'))) return;
      t.disabled = true; const { error } = await sb().rpc('zeit_freigeben', { p_ids: [S.id], p_monat: x }); t.disabled = false; if(error) return fehler(error);
      S.dirty = true; toast(`${Z.MON[+x.slice(5, 7) - 1]}: ${vorname()} visiert beim nächsten Öffnen des Tools.`);
      const i = S.liste.indexOf(S.id); S.offen?.delete(S.id);   // weiter zur nächsten Person, die noch offen ist
      const w = S.offen && S.tab === 'monat' && i >= 0 ? S.liste.slice(i + 1).find(q => S.offen.has(q)) : null; /* nur aus dem Monatsabschluss heraus */ if(w) return person(w); if(S.offen && !S.offen.size) toast('Alle offenen Personen sind durch.'); return neu(); }
    if(a === 'oeffne') return wechsel('monat', x);
    if(a === 'jahr'){ const y = +x; if(S.auf.has(y)) S.auf.delete(y); else { S.auf.add(y); zeichnen(); await jahrBauen(y); } return zeichnen(); }
    if(a === 'blatt'){ const y = +x, Dy = await Z.lade(sb(), [S.id], `${y}-01-01`, `${y}-12-31`), Vy = Z.verlauf(Dy, S.id, `${y}-12-31`); return Z.drucken(Z.jahresblatt(Dy, S.id, Vy, y, (Dy.absch.get(S.id) || []).find(q => q.jahr === y))); }
    if(a === 'jweg'){ if(!(await frage('Jahresabschluss aufheben? Das Jahr ist danach wieder offen und die Bestätigung geht verloren.', 'Aufheben', true))) return; const { error } = await sb().from('zeit_abschluss').delete().eq('id', x); if(error) return fehler(error); S.dirty = true; return neu(); }
    if(a === 'jahrab') return jahrDialog(+x);
    if(a === 'ausab') return austrittDialog();
    if(a === 'ausblatt') return Z.drucken(await austrittBlatt());
    if(a === 'ausweg'){ if(!(await frage('Austrittsabschluss aufheben? Die gebuchten Korrekturen (Auszahlung, Verfall …) werden gelöscht und das Austrittsdatum ist wieder änderbar.', 'Aufheben', true))) return;
      const A = S.aus; if(A.korr_ids && A.korr_ids.length){ const { error: e1 } = await sb().from('zeit_korrektur').delete().in('id', A.korr_ids); if(e1) return fehler(e1); }
      const { error } = await sb().from('zeit_austritt').delete().eq('id', A.id); if(error) return fehler(error); S.dirty = true; toast('Austrittsabschluss aufgehoben.'); return neu(); } }
  async function aenderung(e){ if(!S) return; const el = e.target; if(!el.closest || !el.closest('#kgZk')) return;
    if(el.name === 'st_std' || el.name === 'st_fer') return startSpeichern(el.closest('.zk-bk'));
    if(el.dataset && el.dataset.zfirma) return firmaDatum(el.dataset.zfirma, el.value);
    if(el.dataset && el.dataset.zse){ const k = el.dataset.zse; if(el.value === 'wie') return zeitDatum(k, null);
      if(k === 'start') S.startEigen = true; else S.endeEigen = true; return zeichnen(); }   // erst mit Datum speichern
    if(el.dataset && el.dataset.zsd){ if(el.value) return zeitDatum(el.dataset.zsd, el.value); return; }
    const f = el.dataset && el.dataset.zf; if(!f) return; const aid = el.dataset.zid, v = el.value;
    if(f === 'ab'){ if(v) return anstSpeichern(aid, { ab: v }); return; }
    if(f === 'pensum'){ if(v === 'std') return anstSpeichern(aid, { lohnart: 'stunde', pensum: 100, min_mo: 0, min_di: 0, min_mi: 0, min_do: 0, min_fr: 0, min_sa: 0, halbtage: null });
      return anstSpeichern(aid, { lohnart: 'monat', pensum: +v, min_sa: 0, ...tageAus(+v), halbtage: null }); }
    if(f === 'ferien'){ const w = zahl(v); if(!(w >= 1 && w <= 10)) return toast('Ferien in Wochen pro Jahr, z. B. 5.', true); return anstSpeichern(aid, { ferien_wochen: w }); } }
  function taste(e){ if(!S || !document.getElementById('kgZk')) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); const mo = document.querySelector('#kgZk .zk-mod'); if(mo){ const ab = mo.querySelector('[data-f="0"]'); return ab ? ab.click() : mo.remove(); } if(S.edit || S.form || S.neuAnst){ S.edit = null; S.form = null; S.neuAnst = null; return zeichnen(); } return schliessen(); }
    if(e.key === 'Enter' && e.target.matches && e.target.matches('tr.kl')){ e.preventDefault(); return e.target.click(); }
    if(e.key === 'Enter' && e.target.closest && e.target.closest('tr.ed') && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox'){ e.preventDefault(); e.target.closest('tr.ed').querySelector('[data-zka^="ksave"],[data-zka^="tsave"]')?.click(); } }
  async function person(id){ S.id = id; S.D = null; S.edit = null; S.form = null; S.neuAnst = null; S.auf = new Set([+window.KGZeit.heute().slice(0, 4)]); zeichnen(); await neu(); }

  // Zeitkonto ⇄ Monatskarte: jede Ansicht ein Schritt im Browser-Verlauf. kgzk = Tiefe, zkv = Ansicht davor (2026-12-16)
  async function zeigeAnsicht(tab, monat){ S.tab = tab; S.monat = monat; S.edit = null; S.form = null; S.neuAnst = null; await vorbereiten(); if(S) zeichnen(); }
  function wechsel(tab, monat){ const st = history.state || {}; history.pushState({ ...st, kgzk: (+st.kgzk || 0) + 1, zkv: S.tab, zkt: tab, zkm: monat }, ''); return zeigeAnsicht(tab, monat); }
  function schliessen(){ const n = history.state && +history.state.kgzk; if(n) return history.go(-n); zu(); }
  function zu(){ const d = document.getElementById('kgZk'); if(!d) return; d.remove(); document.removeEventListener('keydown', taste, true); const s = S; S = null; if(s && s.onZu) try { s.onZu(!!s.dirty); } catch(e){ console.warn(e); } }
  window.addEventListener('popstate', ev => { if(!document.getElementById('kgZk') || !S) return; const st = ev.state; if(!(st && st.kgzk)) return zu(); if(st.zkt && S.D) zeigeAnsicht(st.zkt, st.zkm || S.monat); });

  // Abgeschlossenen Monat wieder öffnen (2026-12-16): Grund ist Pflicht, Zahlen von vorher werden mitgespeichert. Auch vom Kalender aus. → true, wenn geöffnet
  KG.monatOeffnen = async function(id, m, name){ await ladeZeit(); const Z = window.KGZeit, mt = Z.MON[+m.slice(5, 7) - 1], vn = String(name || '').split(' ')[0], k = 'border-radius:8px;padding:8px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;';
    return new Promise(res => { const d = document.createElement('div'); d.className = 'zk-mod'; d.style.cssText = 'position:fixed;inset:0;background:rgba(35,43,53,.35);display:flex;align-items:center;justify-content:center;z-index:9000;padding:16px';
      d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Monat wieder öffnen" style="background:#fff;color:#323E4E;border-radius:12px;box-shadow:0 12px 40px rgba(35,43,53,.3);padding:18px 22px;width:min(480px,94vw);box-sizing:border-box;font-size:14px"><div style="font-size:16px;font-weight:700;margin-bottom:10px">${mt} ${m.slice(0, 4)} von ${esc(vn)} wieder öffnen</div>
        <textarea rows="3" maxlength="1000" placeholder="Grund, z. B. Militär vom 10. bis 14. vergessen" ${PW} style="width:100%;box-sizing:border-box;font:inherit;border:1px solid #C5CCD5;border-radius:7px;padding:8px 10px;color:#323E4E;resize:vertical"></textarea>
        <div style="font-size:12px;color:#6B737C;margin:6px 0 14px">${esc(vn)} sieht den Grund und muss den Monat nochmals visieren.</div><div data-err role="alert" style="display:none;font-size:13px;color:#B0452F;margin-bottom:12px"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" data-f="0" style="${k}border:1px solid #D5DBE1;background:#fff;color:#323E4E">Abbrechen</button><button type="button" data-f="1" style="${k}border:1px solid #323E4E;background:#323E4E;color:#fff">Wieder öffnen</button></div></div>`;
      const ta = d.querySelector('textarea'), zu = v => { d.remove(); res(v); }, err = t => { const x = d.querySelector('[data-err]'); x.textContent = t; x.style.display = ''; };
      d.addEventListener('keydown', ev => { ev.stopPropagation(); if(ev.key === 'Escape') zu(false); });
      d.addEventListener('click', async ev => { ev.stopPropagation(); const b = ev.target.closest('[data-f]'); if(!b) return; if(b.dataset.f === '0') return zu(false);
        const notiz = ta.value.trim(); if(!notiz){ ta.focus(); return err('Bitte einen Grund eingeben.'); } b.disabled = true;
        try { const e = monEnde(m), D = await Z.lade(sb(), [id], [m, Z.VISUM_AB].sort()[0], e), V = Z.verlauf(D, id, e);
          const { error } = await sb().rpc('zeit_monat_oeffnen', { p_id: id, p_monat: m, p_notiz: notiz, p_vorher: Z.monBild(D, id, V, m) }); if(error) throw error; toast(`${mt} ist wieder offen.`); zu(true); }
        catch(e){ b.disabled = false; err((e && e.message) || String(e)); } });
      (document.getElementById('kgZk') || document.body).appendChild(d); ta.focus(); }); };

  KG.zeitkonto = async function(id, opt){ opt = opt || {}; css(); document.getElementById('kgZk')?.remove();
    const cy = +new Date().getFullYear();
    S = { id, tab: opt.tab || 'monat', monat: opt.monat || null, liste: (opt.liste || [id]).filter(Boolean), namen: new Map(opt.namen || []), offen: opt.offen ? new Set(opt.offen) : null, onZu: opt.onZu, auf: new Set([cy]), jahrHtml: {}, plan: new Map(), kj: cy, dirty: false };
    const d = document.createElement('div'); d.id = 'kgZk'; d.innerHTML = '<div class="zk-w" role="dialog" aria-modal="true" aria-label="Zeitkonto"></div>'; document.body.appendChild(d);
    d.addEventListener('click', klick); d.addEventListener('change', aenderung); d.addEventListener('change', tagEingabe); d.addEventListener('input', tagEingabe); document.addEventListener('keydown', taste, true);
    { const h0 = { ...(history.state || {}), zkt: S.tab, zkm: S.monat, zkv: null }; if(h0.kgzk) history.replaceState(h0, ''); else history.pushState({ ...h0, kgzk: 1 }, ''); }
    try { await ladeZeit(); if(!S) return; S.monat = S.monat || '2000-01-01'; zeichnen(); await laden(); if(!opt.monat) S.monat = dranMonat(); await vorbereiten(); }
    catch(e){ if(S) S.fehler = e.message || String(e); }
    if(S && opt.form){ S.form = opt.form; S._fok = false; } if(S && opt.tag){ if(S.md && fest(S.md.D, S.monat)) toast('Dieser Monat ist schon abgegeben und fest.', true); else { S.edit = opt.tag; S._fok = false; } }   // direkt Korrektur bzw. Tag öffnen (2026-12-16)
    zeichnen(); };
})();
