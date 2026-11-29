/* kg-infos.js – Infos vom Büro an die Mitarbeitenden (wird von kg-stil.js automatisch geladen).
   Empfänger:  Pop-ups erscheinen in jedem Tool und müssen bestätigt werden.
               Balken erscheinen dort, wo die Seite <div data-kg-infos></div> hat (Startseite), mit × wegklickbar.
   Büro:       KG.infos.neu()                 – Fenster «Neue Info»
               KG.infos.liste(el, { alle })   – Liste mit Status, «gelesen von», Bearbeiten/Löschen
                                                (alle = auch abgelaufene, sonst nur aktuelle und geplante)
   Daten: mitarbeiter_info, mitarbeiter_info_gelesen, rpc mitarbeiter_info_lesestand. Recht: verw.infos.* */
(function(){
  window.KG = window.KG || {};
  if(KG.infos) return;
  const FARBE = (KG.palette && KG.palette.orange[1]) || '#C05A1C';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ic = (n, g) => KG.icon ? KG.icon(n, g || 14) : '';
  const sb = () => {
    if(!KG._sb && window.supabase && window.supabase.createClient)
      KG._sb = window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
    return KG._sb;
  };

  const css = `
.kgi-balken{background:${FARBE};color:#fff;border-radius:10px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:flex-start;margin:0 0 10px;}
.kgi-balken .t{flex:1;font-size:14px;line-height:1.45;}
.kgi-balken .t small{display:block;font-size:12px;opacity:.85;margin-top:2px;}
.kgi-balken button{flex:none;width:28px;height:28px;border:none;border-radius:50%;background:transparent;color:#fff;cursor:pointer;display:grid;place-items:center;opacity:.85;}
.kgi-balken button:hover{background:rgba(255,255,255,.18);opacity:1;}
.kgi-balken button svg{width:18px;height:18px;}
.kgi-ov{position:fixed;inset:0;background:rgba(35,43,53,.45);z-index:10050;display:grid;place-items:center;padding:16px;}
.kgi-box{background:#fff;border-radius:14px;max-width:460px;width:100%;max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 18px 50px rgba(0,0,0,.25);overflow:hidden;font-family:inherit;color:#232B35;}
.kgi-box .kopf{background:${FARBE};color:#fff;padding:14px 18px;font-size:16px;font-weight:700;line-height:1.35;}
.kgi-box .kopf small{display:block;font-size:12px;font-weight:400;opacity:.85;margin-top:3px;}
.kgi-box .inh{padding:16px 18px;font-size:14px;line-height:1.55;white-space:pre-wrap;}
.kgi-box .fuss{padding:0 18px 16px;display:flex;justify-content:flex-end;gap:8px;}
.kgi-btn{border:1px solid #323E4E;background:#323E4E;color:#fff;border-radius:8px;padding:8px 16px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;}
.kgi-btn.ghost{background:#fff;color:#323E4E;border-color:#E1E5E9;}
.kgi-btn:disabled{opacity:.5;cursor:default;}
.kgi-ed{max-width:540px;}
.kgi-ed .kopf{background:#323E4E;}
.kgi-ed .inh{white-space:normal;display:flex;flex-direction:column;gap:12px;}
.kgi-ed label.l{display:block;font-size:12px;font-weight:600;color:#4C5C70;margin-bottom:4px;}
.kgi-ed input[type=text],.kgi-ed input[type=date],.kgi-ed textarea{width:100%;box-sizing:border-box;border:1px solid #E1E5E9;border-radius:8px;padding:8px 10px;font:inherit;font-size:14px;color:#232B35;background:#fff;}
.kgi-ed textarea{min-height:80px;resize:vertical;}
.kgi-ed .zeile{display:flex;gap:10px;}.kgi-ed .zeile>div{flex:1;}
.kgi-seg{display:flex;gap:6px;flex-wrap:wrap;}
.kgi-seg button{border:1px solid #E1E5E9;background:#fff;color:#4C5C70;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;}
.kgi-seg button.on{background:#323E4E;border-color:#323E4E;color:#fff;}
.kgi-ed .hw{font-size:12px;color:#6B7079;margin-top:4px;}
.kgi-ed .fehler{color:#B4655F;font-size:13px;}
.kgi-liste{display:flex;flex-direction:column;}
.kgi-z{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #EEF1F4;}
.kgi-z:last-child{border-bottom:none;}
.kgi-z .t{flex:1;min-width:0;font-size:13.5px;line-height:1.4;}
.kgi-z .t b{color:#232B35;}
.kgi-z .t small{display:block;color:#6B7079;font-size:12px;margin-top:1px;}
.kgi-z .k{display:flex;gap:6px;flex:none;}
.kgi-pill{display:inline-block;font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px;margin-right:6px;vertical-align:1px;}
.kgi-pill.akt{background:${FARBE};color:#fff;}.kgi-pill.gep{background:#DCE2E8;color:#323E4E;}.kgi-pill.alt{background:#F1F3F5;color:#8B9097;}
.kgi-gel{border:none;background:none;padding:0;font:inherit;font-size:12px;color:#2F5C9A;cursor:pointer;text-decoration:underline;}
.kgi-wer{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;}
.kgi-wer span{font-size:11.5px;border-radius:999px;padding:1px 8px;background:#EEF3F7;color:#323E4E;}
.kgi-wer span.nein{background:#fff;border:1px dashed #C9CED4;color:#8B9097;}
.kgi-ohne{flex-basis:100%;font-size:11px;color:#8B9097;margin-top:4px;} .kgi-wer span.ohne{background:#F5F7F9;color:#8B9097;}
.kgi-leer{color:#8B9097;font-size:13px;padding:8px 0;}
.kgi-wahl{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.kgi-wahl .sp{border:1px solid #E1E5E9;border-radius:8px;max-height:170px;overflow:auto;padding:4px 0;}
.kgi-wahl .sp b{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#8B9097;padding:4px 10px 2px;}
.kgi-wahl label{display:flex;align-items:center;gap:7px;padding:3px 10px;font-size:13px;cursor:pointer;}
.kgi-wahl label:hover{background:#F5F7F9;}
.kgi-cb{display:flex;align-items:center;gap:7px;font-size:13px;color:#4C5C70;cursor:pointer;}
.kgi-filter{display:flex;gap:6px;margin:0 0 8px;}
.kgi-filter button{border:1px solid #E1E5E9;background:#fff;color:#4C5C70;border-radius:999px;padding:3px 11px;font:inherit;font-size:12px;cursor:pointer;}
.kgi-filter button.on{background:#323E4E;border-color:#323E4E;color:#fff;}
.kgi-menue{position:fixed;z-index:10040;background:#fff;border-radius:10px;box-shadow:0 12px 36px rgba(0,0,0,.22);padding:6px;min-width:210px;}
.kgi-menue .kgi-mk{font-size:11px;font-weight:600;color:#8B9097;text-transform:uppercase;letter-spacing:.04em;padding:6px 10px 4px;}
.kgi-menue button{position:static;height:auto;min-height:0;box-shadow:none;display:flex;align-items:center;gap:9px;width:100%;border:none;background:none;padding:8px 10px;border-radius:7px;font:inherit;font-size:14px;color:#232B35;cursor:pointer;text-align:left;}
.kgi-menue button:hover{background:#F5F7F9;} .kgi-menue button svg{color:#8B9097;}
.kgi-anh{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}
.kgi-anh button{display:inline-flex;align-items:center;gap:5px;max-width:240px;border:1px solid #E1E5E9;background:#fff;color:#323E4E;border-radius:999px;padding:3px 10px;font:inherit;font-size:12.5px;cursor:pointer;}
.kgi-anh button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .kgi-anh button:hover{border-color:#323E4E;}
.kgi-anh.hell button{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.5);color:#fff;}
.kgi-anhed{display:flex;flex-wrap:wrap;gap:6px;} .kgi-anhed:empty{display:none;}
.kgi-anhed span{display:inline-flex;align-items:center;gap:5px;max-width:250px;border:1px solid #E1E5E9;border-radius:999px;padding:2px 4px 2px 10px;font-size:12.5px;color:#323E4E;}
.kgi-anhed span.neu{border-style:dashed;} .kgi-anhed em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.kgi-anhed button{border:none;background:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;color:#8B9097;cursor:pointer;} .kgi-anhed button:hover{background:#F5F7F9;color:#B4655F;}
.kgi-dazu{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;color:#2F5C9A;cursor:pointer;} .kgi-dazu:hover span{text-decoration:underline;}
.kgi-kurz{display:flex;flex-direction:column;}
.kgi-k{display:flex;align-items:center;gap:8px;border:none;border-bottom:1px solid #EEF1F4;background:none;padding:7px 2px;font:inherit;font-size:13px;color:#232B35;cursor:pointer;text-align:left;width:100%;}
.kgi-k:last-child{border-bottom:none;} .kgi-k:hover{background:#F5F7F9;}
.kgi-k .kgi-pill{margin:0;flex:none;} .kgi-k .d{color:#8B9097;font-size:12px;flex:none;} .kgi-k b{font-weight:600;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.kgi-k svg{color:#8B9097;flex:none;} .kgi-k .g{margin-left:auto;color:#6B7079;font-size:12px;flex:none;padding-left:8px;}
.kgi-vw{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start;}
@media (max-width:980px){.kgi-vw{grid-template-columns:1fr;}}
.kgi-vk{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:8px;} .kgi-vk .kgi-filter{margin:0;}
.kgi-such{margin-left:auto;width:200px;border:1px solid #E1E5E9;border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;}
.kgi-tab{width:100%;border-collapse:collapse;font-size:13px;}
.kgi-tab th{text-align:left;font-size:11px;font-weight:600;color:#8B9097;text-transform:uppercase;letter-spacing:.03em;padding:6px 8px;border-bottom:1px solid #E1E5E9;white-space:nowrap;}
.kgi-tab td{padding:8px;border-bottom:1px solid #EEF1F4;vertical-align:middle;color:#232B35;}
.kgi-tab tr.kg-zeile{cursor:pointer;} .kgi-tab tbody tr:hover td{background:#F5F7F9;} .kgi-tab tr.sel td{background:#EEF3F7;}
.kgi-tab .r{text-align:right;} .kgi-tab .nw{white-space:nowrap;} .kgi-tab .an{color:#4C5C70;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.kgi-tab .ti b{font-weight:600;} .kgi-tab .kl{display:inline-flex;align-items:center;gap:2px;margin-left:6px;color:#8B9097;font-size:11.5px;vertical-align:-2px;}
.kgi-tab .k{text-align:right;} .kgi-tab .k .kg-ibtn{margin-left:4px;} .kgi-tab .kgi-pill{margin:0;}
.kgi-det{border:1px solid #E1E5E9;border-radius:10px;padding:14px 16px;background:#fff;position:sticky;top:12px;}
.kgi-dk{display:flex;align-items:center;gap:8px;} .kgi-dk b{flex:1;font-size:15px;min-width:0;} .kgi-dk .kgi-pill{margin:0;} .kgi-dk .k{display:flex;gap:4px;flex:none;}
.kgi-meta{font-size:12px;color:#6B7079;margin-top:6px;}
.kgi-dt{font-size:13.5px;line-height:1.5;white-space:pre-wrap;margin-top:10px;color:#232B35;}
.kgi-ls{margin-top:14px;border-top:1px solid #EEF1F4;padding-top:6px;}
.kgi-ls h4{font-size:12px;font-weight:600;color:#4C5C70;margin:10px 0 6px;} .kgi-ls h4 span{font-weight:400;color:#8B9097;margin-left:4px;}
.kgi-lz div{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:3px 0;border-bottom:1px solid #F1F3F5;} .kgi-lz small{color:#8B9097;font-size:12px;white-space:nowrap;}`;
  const st = document.createElement('style'); st.id = 'kg-infos'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  const datum = d => new Date(d).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
  const wann = d => {
    const x = new Date(d), h = new Date(); h.setHours(0, 0, 0, 0);
    const zeit = x.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    return x >= h ? `heute ${zeit}` : x >= new Date(h - 864e5) ? `gestern ${zeit}` : `${datum(x)} ${zeit}`;
  };
  const isoTag = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const zeitraum = i => {
    const bis = i.gueltig_bis ? new Date(new Date(i.gueltig_bis) - 1) : null;
    if(bis && isoTag(bis) === isoTag(i.gueltig_von)) return datum(i.gueltig_von);
    return `${datum(i.gueltig_von)} – ${bis ? datum(bis) : 'offen'}`;
  };
  const status = i => { const n = Date.now();
    return new Date(i.gueltig_von) > n ? 'gep' : i.gueltig_bis && new Date(i.gueltig_bis) <= n ? 'alt' : 'akt'; };

  /* ---------------- Empfänger: Balken + Pop-ups ---------------- */
  let gestartet = false, ich = null;
  async function start(){
    if(gestartet || window.top !== window) return; // nicht im eingebetteten Planer (Startseite)
    const c = sb(); if(!c) return;
    const { data: { session } } = await c.auth.getSession();
    if(!session) return;
    gestartet = true; ich = session.user.id;
    const jetzt = new Date().toISOString(), nt = naechsterTag(), ntEnde = new Date(nt.getTime() + 864e5).toISOString();
    const [{ data: ben }, { data: infos }, { data: gel }] = await Promise.all([
      c.from('benutzer').select('recht_gruppe_id').eq('id', ich).maybeSingle(),
      // aktuelle Infos und solche, die am nächsten Arbeitstag beginnen (Vorab-Hinweis am Vortag)
      c.from('mitarbeiter_info').select('id,titel,text,art,gruppen,personen,gueltig_von,gueltig_bis,erstellt_von,erstellt_am,anhaenge')
        .lt('gueltig_von', ntEnde).or(`gueltig_bis.is.null,gueltig_bis.gt.${jetzt}`).order('erstellt_am', { ascending: false }),
      c.from('mitarbeiter_info_gelesen').select('info_id').eq('benutzer_id', ich)]);
    const meine = ben && ben.recht_gruppe_id, gelesen = new Set((gel || []).map(g => g.info_id));
    const fuerMich = i => an(i, meine, ich);
    const offen = (infos || []).filter(i => !gelesen.has(i.id) && fuerMich(i) && new Date(i.gueltig_von) <= new Date());
    const vorab = (infos || []).filter(i => fuerMich(i) && new Date(i.gueltig_von) > new Date() && !vorabWeg(i.id));
    await absenderLaden([...offen, ...vorab]);
    balken([...vorab.map(i => ({ ...i, vorab: true })), ...offen.filter(i => i.art === 'balken')]);
    popups(offen.filter(i => i.art === 'popup').reverse());
  }
  // Empfänger: ohne Gruppen und Personen = alle; sonst eigene Gruppe oder eigene Person
  const an = (i, gruppe, id) => (!(i.gruppen && i.gruppen.length) && !(i.personen && i.personen.length)) || (i.gruppen || []).includes(gruppe) || (i.personen || []).includes(id);
  const anAlle = i => !(i.gruppen && i.gruppen.length) && !(i.personen && i.personen.length);
  // nächster Arbeitstag (Mo–Fr) ab morgen, 00:00
  const naechsterTag = () => { const d = new Date(); d.setHours(0, 0, 0, 0); do d.setDate(d.getDate() + 1); while(d.getDay() === 0 || d.getDay() === 6); return d; };
  const tagWort = d => { const x = new Date(d), m = new Date(); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() + 1); return x < new Date(m.getTime() + 864e5) ? 'Morgen' : 'Am ' + x.toLocaleDateString('de-CH', { weekday: 'long' }); };
  const vorabWeg = id => { try { return localStorage.getItem('kgi_vorab_' + id) === '1'; } catch(e){ return false; } };
  // Absender: Info an alle = «Knechtgarten», an Gruppen/Personen = Verfasser
  const NAMEN = {};
  async function absenderLaden(l){ const ids = [...new Set(l.filter(i => !anAlle(i) && i.erstellt_von && !NAMEN[i.erstellt_von]).map(i => i.erstellt_von))]; if(!ids.length) return;
    const { data } = await sb().rpc('mitarbeiter_info_absender', { p_ids: ids }); (data || []).forEach(x => { NAMEN[x.id] = String(x.name || '').split(' ')[0]; }); }
  const absender = i => anAlle(i) ? 'Knechtgarten' : (NAMEN[i.erstellt_von] || 'Büro');
  const merke = id => sb().from('mitarbeiter_info_gelesen').insert({ info_id: id, benutzer_id: ich }).then(({ error }) => { if(error) console.error(error); });

  function balken(liste){
    const ziel = document.querySelector('[data-kg-infos]'); if(!ziel) return;
    ziel.classList.add('kgi-wrap');
    ziel.innerHTML = liste.map(i => `<div class="kgi-balken" data-id="${i.id}"${i.vorab ? ' data-vorab="1" style="opacity:.85"' : ''}><div class="t"><b>${i.vorab ? esc(tagWort(i.gueltig_von)) + ': ' : ''}${esc(i.titel)}</b>${i.text ? ' – ' + esc(i.text) : ''}${anhaengeHtml(i, true)}<small>Info von ${esc(absender(i))} · ${wann(i.erstellt_am)}</small></div>
      <button type="button" aria-label="Info ausblenden" title="Ausblenden">${ic('x', 18)}</button></div>`).join('');
    ziel.querySelectorAll('.kgi-balken button').forEach(b => b.addEventListener('click', () => { const z = b.closest('.kgi-balken');
      if(z.dataset.vorab){ try { localStorage.setItem('kgi_vorab_' + z.dataset.id, '1'); } catch(e){} } else merke(z.dataset.id); z.remove(); })); // Vorab: nur hier ausblenden, am Tag selbst kommt sie wieder
  }

  function popups(liste){
    const i = liste.shift(); if(!i) return;
    const ov = document.createElement('div'); ov.className = 'kgi-ov';
    ov.innerHTML = `<div class="kgi-box" role="dialog" aria-modal="true"><div class="kopf">${esc(i.titel)}<small>Info von ${esc(absender(i))} · ${wann(i.erstellt_am)}</small></div>
      ${i.text ? `<div class="inh">${esc(i.text)}</div>` : '<div style="height:16px"></div>'}${(i.anhaenge || []).length ? `<div style="padding:0 18px 14px">${anhaengeHtml(i)}</div>` : ''}<div class="fuss"><button type="button" class="kgi-btn">Verstanden</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('.kgi-btn').addEventListener('click', () => { merke(i.id); ov.remove(); popups(liste); });
  }

  function beobachten(){
    start(); kopfKnopf();
    const ub = document.getElementById('userbar'); // die Seiten blenden die Leiste nach dem Login ein
    if(ub) new MutationObserver(() => { if(!ub.classList.contains('hidden')){ start(); kopfKnopf(); } }).observe(ub, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------------- Anhänge (Fotos, PDFs) – privater Bucket, Öffnen über signierten Link (2026-11-29) ---------------- */
  const BUCKET = 'mitarbeiter-info';
  const istBild = a => /^image\//.test(a.typ || '');
  const anhaengeHtml = (i, hell) => (i.anhaenge || []).length ? `<div class="kgi-anh${hell ? ' hell' : ''}">${i.anhaenge.map(a => `<button type="button" data-kgi-datei="${esc(a.pfad)}" title="Öffnen">${ic(istBild(a) ? 'foto' : 'datei', 14)}<span>${esc(a.name)}</span></button>`).join('')}</div>` : '';
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-kgi-datei]'); if(!b) return; e.preventDefault(); e.stopPropagation();
    const w = window.open('', '_blank');
    const { data, error } = await sb().storage.from(BUCKET).createSignedUrl(b.dataset.kgiDatei, 3600);
    if(error || !data){ if(w) w.close(); alert('Datei konnte nicht geöffnet werden.'); return; }
    if(w) w.location = data.signedUrl; else location.href = data.signedUrl;
  }, true);
  // Fotos vor dem Hochladen verkleinern (lange Seite max. 1800 px, JPEG)
  const verkleinern = f => new Promise(res => {
    if(!/^image\/(jpeg|png|webp)$/.test(f.type)) return res(f);
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => { const s = Math.min(1, 1800 / Math.max(img.width, img.height)); URL.revokeObjectURL(u);
      if(s === 1 && f.size < 1.5e6) return res(f);
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => res(b ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f), 'image/jpeg', .85); };
    img.onerror = () => { URL.revokeObjectURL(u); res(f); }; img.src = u; });
  const sicher = n => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_').slice(-80);
  // Dateien löschen, die keine andere Info mehr braucht («Nochmals senden» übernimmt die Anhänge)
  async function dateienWeg(pfade, ausser){
    const weg = [];
    for(const p of pfade){ const { data } = await sb().from('mitarbeiter_info').select('id').contains('anhaenge', [{ pfad: p }]).neq('id', ausser).limit(1); if(!(data || []).length) weg.push(p); }
    if(weg.length) await sb().storage.from(BUCKET).remove(weg);
  }

  /* ---------------- Büro: Neue Info / Bearbeiten ---------------- */
  let gruppenCache = null;
  const ladeGruppen = async () => gruppenCache || (gruppenCache = ((await sb().from('recht_gruppe').select('id,name,ist_admin').order('sortierung')).data || []));

  let personenCache = null;
  const ladePersonen = async () => personenCache || (personenCache = ((await sb().from('benutzer').select('id,anzeigename,email,recht_gruppe_id,aktiv,rolle,ist_platzhalter').order('anzeigename')).data || [])
    .filter(b => b.aktiv !== false && b.rolle && !b.ist_platzhalter).map(b => ({ id: b.id, name: b.anzeigename || (b.email || '').split('@')[0], gruppe: b.recht_gruppe_id })));

  // Neue Info / bearbeiten (alt) / nochmals senden (alt + kopie: neue Info mit Datum heute, gleiche Anhänge)
  // An wen: links Gruppen, rechts einzelne Personen; nichts angehakt = alle. Datum: immer genau ein Tag. Anhänge: Fotos/PDFs (2026-11-29)
  async function neu(alt, kopie){
    const [gruppen, personen] = await Promise.all([ladeGruppen(), ladePersonen()]);
    const heute = isoTag(new Date()), bearb = alt && !kopie;
    const z = { art: alt ? alt.art : 'balken', gruppen: new Set((alt && alt.gruppen) || []), personen: new Set((alt && alt.personen) || []),
      anh: [...((alt && alt.anhaenge) || [])], neu: [], weg: [] };
    const vonW = bearb ? isoTag(alt.gueltig_von) : heute;
    const ov = document.createElement('div'); ov.className = 'kgi-ov';
    ov.innerHTML = `<div class="kgi-box kgi-ed" role="dialog" aria-modal="true"><div class="kopf">${bearb ? 'Info bearbeiten' : kopie ? 'Info nochmals senden' : 'Neue Info an Mitarbeitende'}</div>
      <div class="inh">
        <div><label class="l">Titel</label><input type="text" data-f="titel" maxlength="120" placeholder="z. B. Achtung: Strassen glitschig" value="${esc(alt ? alt.titel : '')}"></div>
        <div><label class="l">Text (optional)</label><textarea data-f="text" placeholder="z. B. Vorsichtig fahren, Winterpneus kontrollieren.">${esc(alt ? alt.text || '' : '')}</textarea></div>
        <div><label class="l">Anhänge (optional)</label><div class="kgi-anhed" data-anh></div>
          <label class="kgi-dazu">${ic('klammer', 14)}<span>Foto oder Dokument anhängen</span><input type="file" multiple accept="image/*,application/pdf" data-datei hidden></label></div>
        <div><label class="l">Wie anzeigen?</label><div class="kgi-seg" data-seg="art">
          <button type="button" data-v="balken">Balken auf der Startseite</button><button type="button" data-v="popup">Pop-up, muss bestätigt werden</button></div>
          <div class="hw" data-hw="art"></div></div>
        <div><label class="l">An wen? <span style="font-weight:400;color:#8B9097" data-anw></span></label><div class="kgi-wahl">
          <div class="sp"><b>Gruppen</b>${gruppen.map(g => `<label><input type="checkbox" data-g="${g.id}"${z.gruppen.has(g.id) ? ' checked' : ''}>${esc(g.name)}</label>`).join('')}</div>
          <div class="sp"><b>Personen</b>${personen.map(p => `<label><input type="checkbox" data-p="${p.id}"${z.personen.has(p.id) ? ' checked' : ''}>${esc(p.name)}</label>`).join('')}</div></div>
          <div class="hw">Nichts angehakt = an alle (Absender «Knechtgarten»). An Gruppen oder Personen steht dein Name als Absender.</div></div>
        <div><label class="l">Datum</label><input type="date" data-f="von" value="${vonW}" style="max-width:220px"></div>
        <div class="hw">Liegt das Datum in der Zukunft, erscheint die Info am Arbeitstag davor schon als Vorab-Hinweis.</div>
        <div class="fehler" data-fehler></div>
      </div>
      <div class="fuss"><button type="button" class="kgi-btn ghost" data-k="ab">Abbrechen</button><button type="button" class="kgi-btn" data-k="ok">${bearb ? 'Speichern' : 'Senden'}</button></div></div>`;
    document.body.appendChild(ov);
    const $ = s => ov.querySelector(s);
    const anhZeigen = () => {
      $('[data-anh]').innerHTML = [...z.anh.map((a, n) => `<span>${ic(istBild(a) ? 'foto' : 'datei', 14)}<em>${esc(a.name)}</em><button type="button" data-anhweg="${n}" aria-label="Entfernen" title="Entfernen">${ic('x', 12)}</button></span>`),
        ...z.neu.map((f, n) => `<span class="neu">${ic(/^image\//.test(f.type) ? 'foto' : 'datei', 14)}<em>${esc(f.name)}</em><button type="button" data-neuweg="${n}" aria-label="Entfernen" title="Entfernen">${ic('x', 12)}</button></span>`)].join('');
      ov.querySelectorAll('[data-anhweg]').forEach(b => b.addEventListener('click', () => { const a = z.anh.splice(+b.dataset.anhweg, 1)[0]; if(bearb) z.weg.push(a.pfad); anhZeigen(); }));
      ov.querySelectorAll('[data-neuweg]').forEach(b => b.addEventListener('click', () => { z.neu.splice(+b.dataset.neuweg, 1); anhZeigen(); }));
    };
    $('[data-datei]').addEventListener('change', e => { const fs = [...e.target.files], gross = fs.filter(f => f.size > 25e6);
      if(gross.length) $('[data-fehler]').textContent = 'Zu gross (max. 25 MB): ' + gross.map(f => f.name).join(', ');
      z.neu.push(...fs.filter(f => f.size <= 25e6)); e.target.value = ''; anhZeigen(); });
    const zeigen = () => {
      ov.querySelectorAll('[data-seg="art"] button').forEach(b => b.classList.toggle('on', b.dataset.v === z.art));
      $('[data-hw="art"]').textContent = z.art === 'popup' ? 'Erscheint in jedem Tool als Fenster, bis man «Verstanden» drückt.' : 'Erscheint oben auf der Startseite (Handy und Computer), mit × wegklickbar.';
      $('[data-anw]').textContent = !z.gruppen.size && !z.personen.size ? '– an alle' : `– ${z.gruppen.size ? z.gruppen.size + ' Gruppe' + (z.gruppen.size > 1 ? 'n' : '') : ''}${z.gruppen.size && z.personen.size ? ', ' : ''}${z.personen.size ? z.personen.size + ' Person' + (z.personen.size > 1 ? 'en' : '') : ''}`;
    };
    ov.querySelectorAll('[data-seg="art"] button').forEach(b => b.addEventListener('click', () => { z.art = b.dataset.v; zeigen(); }));
    ov.querySelectorAll('[data-g]').forEach(c => c.addEventListener('change', () => { c.checked ? z.gruppen.add(c.dataset.g) : z.gruppen.delete(c.dataset.g); zeigen(); }));
    ov.querySelectorAll('[data-p]').forEach(c => c.addEventListener('change', () => { c.checked ? z.personen.add(c.dataset.p) : z.personen.delete(c.dataset.p); zeigen(); }));
    zeigen(); anhZeigen();
    $('[data-f="titel"]').focus();
    $('[data-k="ab"]').addEventListener('click', () => ov.remove());
    $('[data-k="ok"]').addEventListener('click', async () => {
      const titel = $('[data-f="titel"]').value.trim(), von = $('[data-f="von"]').value;
      const fehler = t => { $('[data-fehler]').textContent = t; };
      if(!titel) return fehler('Bitte einen Titel eingeben.');
      if(!von) return fehler('Bitte ein Datum wählen.');
      // Datum heute = sofort; gültig bis Ende des gewählten Tages
      const vonD = von === heute && !(bearb && isoTag(alt.gueltig_von) === heute) ? new Date() : (bearb && isoTag(alt.gueltig_von) === von ? new Date(alt.gueltig_von) : new Date(von + 'T00:00'));
      const bisD = new Date(new Date(von + 'T00:00').getTime() + 864e5);
      const daten = { titel, text: $('[data-f="text"]').value.trim() || null, art: z.art, gruppen: z.gruppen.size ? [...z.gruppen] : null, personen: z.personen.size ? [...z.personen] : null,
        gueltig_von: vonD.toISOString(), gueltig_bis: bisD.toISOString(), anhaenge: z.anh };
      const knopf = $('[data-k="ok"]'); knopf.disabled = true;
      let id = bearb ? alt.id : null;
      if(bearb){ const { error } = await sb().from('mitarbeiter_info').update(daten).eq('id', id); if(error){ knopf.disabled = false; return fehler('Konnte nicht gespeichert werden: ' + error.message); } }
      else { const { data, error } = await sb().from('mitarbeiter_info').insert(daten).select('id').single(); if(error){ knopf.disabled = false; return fehler('Konnte nicht gespeichert werden: ' + error.message); } id = data.id; }
      if(z.neu.length){
        const dazu = [];
        for(const [n, f] of z.neu.entries()){
          knopf.textContent = `Lädt hoch … ${n + 1}/${z.neu.length}`;
          const g = await verkleinern(f), pfad = `${id}/${Date.now()}_${sicher(g.name)}`;
          const { error } = await sb().storage.from(BUCKET).upload(pfad, g, { contentType: g.type || 'application/octet-stream' });
          if(error){ knopf.disabled = false; knopf.textContent = bearb ? 'Speichern' : 'Senden'; return fehler(`«${f.name}» konnte nicht hochgeladen werden: ${error.message}`); }
          dazu.push({ name: g.name, pfad, typ: g.type, groesse: g.size });
        }
        await sb().from('mitarbeiter_info').update({ anhaenge: [...z.anh, ...dazu] }).eq('id', id);
      }
      if(z.weg.length) await dateienWeg(z.weg, id);
      ov.remove(); document.dispatchEvent(new CustomEvent('kg-infos-geaendert'));
    });
  }

  // Info löschen (mit Sicherheitsfrage), Anhänge mit
  async function loeschen(i){
    if(!confirm(`Info «${i.titel}» löschen?`)) return false;
    const { error } = await sb().from('mitarbeiter_info').delete().eq('id', i.id);
    if(error){ alert('Konnte nicht gelöscht werden: ' + error.message); return false; }
    if((i.anhaenge || []).length) await dateienWeg(i.anhaenge.map(a => a.pfad), i.id);
    document.dispatchEvent(new CustomEvent('kg-infos-geaendert')); return true;
  }

  const SPALTEN = 'id,titel,text,art,gruppen,personen,gueltig_von,gueltig_bis,erstellt_von,erstellt_am,anhaenge';
  const lesezahlen = async ids => { if(!ids.length) return {}; const { data } = await sb().rpc('mitarbeiter_info_lesezahlen', { p_ids: ids }); return Object.fromEntries((data || []).map(x => [x.info_id, x])); };
  const STATUS = { akt: 'Aktiv', gep: 'Geplant', alt: 'Abgelaufen' };
  const VERWALTEN = 'verwaltung-live-v1.html#infos';
  const zuVerwaltung = id => { try { if(id) sessionStorage.setItem('kgi_sel', id); } catch(e){} location.href = VERWALTEN; };

  /* ---------------- Kachel Startseite: die letzten 4 Infos, je eine Zeile, nur zur Ansicht ---------------- */
  async function liste(el){
    const laden = async () => {
      if(!el.isConnected) return;
      const { data, error } = await sb().from('mitarbeiter_info').select(SPALTEN).order('gueltig_von', { ascending: false }).limit(20);
      if(error){ el.innerHTML = '<div class="kgi-leer">Infos konnten nicht geladen werden.</div>'; return; }
      const reihe = { gep: 0, akt: 1, alt: 2 }, rows = (data || []).sort((a, b) => reihe[status(a)] - reihe[status(b)]).slice(0, 4);
      if(!rows.length){ el.innerHTML = '<div class="kgi-leer">Noch keine Infos.</div>'; return; }
      const Z = await lesezahlen(rows.map(i => i.id));
      el.innerHTML = `<div class="kgi-kurz">${rows.map(i => { const s = status(i), z = Z[i.id];
        return `<button type="button" class="kgi-k" data-id="${i.id}" title="In der Verwaltung öffnen"><span class="kgi-pill ${s}">${STATUS[s]}</span><span class="d">${datum(i.gueltig_von)}</span><b>${esc(i.titel)}</b>${(i.anhaenge || []).length ? ic('klammer', 13) : ''}<span class="g">${z ? `${z.gelesen}/${z.total}` : ''}</span></button>`; }).join('')}</div>`;
      el.querySelectorAll('.kgi-k').forEach(b => b.addEventListener('click', () => zuVerwaltung(b.dataset.id)));
    };
    if(!el._kgiHoert){ el._kgiHoert = true; document.addEventListener('kg-infos-geaendert', laden); }
    await laden();
  }

  /* ---------------- Verwaltung: Tabelle aller Infos + Detail rechts (Text, Anhänge, wer wann gelesen) ---------------- */
  async function verwalten(el){
    let filt = 'aktuell', nurMeine = false, such = '', sel = null, rows = [], Z = {}, G = {}, PN = {}, meId = null;
    try { sel = sessionStorage.getItem('kgi_sel'); sessionStorage.removeItem('kgi_sel'); } catch(e){}
    el.innerHTML = `<div class="kgi-vw"><div class="kgi-vl">
        <div class="kgi-vk"><div class="kgi-filter" data-fa><button type="button" data-v="aktuell">Aktiv &amp; geplant</button><button type="button" data-v="alt">Abgelaufen</button><button type="button" data-v="alle">Alle</button></div>
          <div class="kgi-filter" data-fm><button type="button" data-v="0">Von allen</button><button type="button" data-v="1">Von mir</button></div>
          <input type="search" class="kgi-such" placeholder="Suchen …" aria-label="Infos durchsuchen" data-kg-suche></div>
        <div data-tab><div class="kgi-leer">Lädt …</div></div></div>
      <div class="kgi-det" data-det></div></div>`;
    const $ = s => el.querySelector(s);
    const darf = (a, i) => !KG.darfBei || KG.darfBei('verw', 'infos', a, i.erstellt_von) !== false;
    const empf = i => anAlle(i) ? 'Alle' : [...(i.gruppen || []).map(g => G[g] || '?'), ...(i.personen || []).map(p => PN[p] || '?')].map(esc).join(', ');
    const von = i => anAlle(i) ? 'Knechtgarten' : esc((PN[i.erstellt_von] || '?').split(' ')[0]);
    const knopfe = () => { el.querySelectorAll('[data-fa] button').forEach(b => b.classList.toggle('on', b.dataset.v === filt)); el.querySelectorAll('[data-fm] button').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === nurMeine)); };
    const tabelle = () => {
      knopfe();
      const q = such.toLowerCase();
      const l = rows.filter(i => (filt === 'alle' || (filt === 'alt') === (status(i) === 'alt')) && (!nurMeine || i.erstellt_von === meId)
        && (!q || (i.titel + ' ' + (i.text || '')).toLowerCase().includes(q)));
      if(!l.length){ $('[data-tab]').innerHTML = `<div class="kgi-leer">${q ? 'Nichts gefunden.' : nurMeine ? 'Von dir keine Infos.' : 'Keine Infos.'}</div>`; return; }
      $('[data-tab]').innerHTML = `<table class="kgi-tab"><thead><tr><th>Status</th><th>Datum</th><th>Titel</th><th>An</th><th>Art</th><th class="r">Gelesen</th><th>Von</th><th></th></tr></thead><tbody>${l.map(i => { const s = status(i), z = Z[i.id];
        return `<tr class="kg-zeile${i.id === sel ? ' sel' : ''}" data-id="${i.id}"><td><span class="kgi-pill ${s}">${STATUS[s]}</span></td><td class="nw">${datum(i.gueltig_von)}</td>
          <td class="ti"><b>${esc(i.titel)}</b>${(i.anhaenge || []).length ? `<span class="kl" title="${i.anhaenge.length} Anhang/Anhänge">${ic('klammer', 13)}${i.anhaenge.length}</span>` : ''}</td>
          <td class="an">${empf(i)}</td><td class="nw">${i.art === 'popup' ? 'Pop-up' : 'Balken'}</td><td class="r nw">${z ? `${z.gelesen} von ${z.total}` : ''}</td><td class="nw">${von(i)}</td>
          <td class="k nw"><button type="button" class="kg-ibtn kg-hover" data-nochmal title="Nochmals senden (neue Info mit neuem Datum)" aria-label="Nochmals senden">${ic('senden')}</button>${darf('bearbeiten', i) ? `<button type="button" class="kg-ibtn kg-hover" data-ed title="Bearbeiten" aria-label="Bearbeiten">${ic('edit')}</button>` : ''}${darf('loeschen', i) ? `<button type="button" class="kg-ibtn danger kg-hover" data-weg title="Löschen" aria-label="Löschen">${ic('trash')}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
      const info = t => rows.find(i => i.id === t.closest('tr').dataset.id);
      el.querySelectorAll('.kgi-tab tbody tr').forEach(tr => tr.addEventListener('click', e => { if(e.target.closest('button')) return; sel = tr.dataset.id; tabelle(); detail(); }));
      el.querySelectorAll('[data-nochmal]').forEach(b => b.addEventListener('click', () => neu(info(b), true)));
      el.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => neu(info(b))));
      el.querySelectorAll('[data-weg]').forEach(b => b.addEventListener('click', () => loeschen(info(b))));
    };
    const detail = async () => {
      const d = $('[data-det]'), i = rows.find(x => x.id === sel);
      if(!i){ d.innerHTML = '<div class="kgi-leer">Info anklicken, um Text, Anhänge und den Lesestand zu sehen.</div>'; return; }
      const s = status(i);
      d.innerHTML = `<div class="kgi-dk"><span class="kgi-pill ${s}">${STATUS[s]}</span><b>${esc(i.titel)}</b>
          <span class="k">${darf('bearbeiten', i) ? `<button type="button" class="kg-ibtn" data-ed title="Bearbeiten" aria-label="Bearbeiten">${ic('edit')}</button>` : ''}<button type="button" class="kg-ibtn" data-nochmal title="Nochmals senden" aria-label="Nochmals senden">${ic('senden')}</button>${darf('loeschen', i) ? `<button type="button" class="kg-ibtn danger" data-weg title="Löschen" aria-label="Löschen">${ic('trash')}</button>` : ''}</span></div>
        <div class="kgi-meta">${datum(i.gueltig_von)} · ${i.art === 'popup' ? 'Pop-up' : 'Balken'} · an ${empf(i)} · von ${von(i)}</div>
        ${i.text ? `<div class="kgi-dt">${esc(i.text)}</div>` : ''}${anhaengeHtml(i)}
        <div class="kgi-ls" data-ls><div class="kgi-leer">Lesestand lädt …</div></div>`;
      d.querySelector('[data-ed]')?.addEventListener('click', () => neu(i));
      d.querySelector('[data-nochmal]').addEventListener('click', () => neu(i, true));
      d.querySelector('[data-weg]')?.addEventListener('click', async () => { if(await loeschen(i)) sel = null; });
      const { data: ls } = await sb().rpc('mitarbeiter_info_lesestand', { p_info: i.id }); if(sel !== i.id) return;
      const alle = ls || [], ja = alle.filter(x => x.login !== false && x.gelesen_am).sort((a, b) => new Date(b.gelesen_am) - new Date(a.gelesen_am)),
        nein = alle.filter(x => x.login !== false && !x.gelesen_am), ohne = alle.filter(x => x.login === false);
      d.querySelector('[data-ls]').innerHTML = `<h4>Gelesen <span>${ja.length} von ${ja.length + nein.length}</span></h4>
        ${ja.length ? `<div class="kgi-lz">${ja.map(x => `<div><span>${esc(x.name)}</span><small>${wann(x.gelesen_am)}</small></div>`).join('')}</div>` : '<div class="kgi-leer">Noch niemand.</div>'}
        ${nein.length ? `<h4>Noch nicht gelesen <span>${nein.length}</span></h4><div class="kgi-wer">${nein.map(x => `<span class="nein">${esc(x.name)}</span>`).join('')}</div>` : ''}
        ${ohne.length ? `<h4>Ohne Login <span>${ohne.length}</span></h4><div class="kgi-wer">${ohne.map(x => `<span class="ohne" title="hat noch kein Login, sieht die Info nicht">${esc(x.name)}</span>`).join('')}</div>` : ''}`;
    };
    const laden = async () => {
      if(!el.isConnected) return;
      if(KG.ladeRechte) await KG.ladeRechte();
      const c = sb(), { data: { session } } = await c.auth.getSession(); meId = session && session.user.id;
      const [gruppen, personen, { data, error }] = await Promise.all([ladeGruppen(), ladePersonen(), c.from('mitarbeiter_info').select(SPALTEN).order('gueltig_von', { ascending: false }).limit(300)]);
      if(error){ $('[data-tab]').innerHTML = '<div class="kgi-leer">Infos konnten nicht geladen werden.</div>'; return; }
      G = Object.fromEntries(gruppen.map(g => [g.id, g.name])); PN = Object.fromEntries(personen.map(p => [p.id, p.name]));
      const reihe = { gep: 0, akt: 1, alt: 2 }; rows = (data || []).sort((a, b) => reihe[status(a)] - reihe[status(b)]);
      if(sel && !rows.some(i => i.id === sel)) sel = null;
      if(sel && status(rows.find(i => i.id === sel)) === 'alt') filt = 'alle';
      Z = await lesezahlen(rows.map(i => i.id));
      tabelle(); detail();
    };
    el.querySelectorAll('[data-fa] button').forEach(b => b.addEventListener('click', () => { filt = b.dataset.v; tabelle(); }));
    el.querySelectorAll('[data-fm] button').forEach(b => b.addEventListener('click', () => { nurMeine = b.dataset.v === '1'; tabelle(); }));
    $('.kgi-such').addEventListener('input', e => { such = e.target.value.trim(); tabelle(); });
    if(!el._kgiHoert){ el._kgiHoert = true; document.addEventListener('kg-infos-geaendert', laden); }
    await laden();
  }

  /* ---------------- Büro/Projektleiter: Info-Knopf in der dunklen Leiste ---------------- */
  // Sprechblase rechts neben dem Zahnrad: kleines Menü «Neue Info» | «Infos verwalten». Nur wer Infos erstellen darf (2026-11-29)
  let knopfDa = false;
  async function kopfKnopf(){
    if(knopfDa || window.top !== window) return; const ub = document.getElementById('userbar'); if(!ub || ub.classList.contains('hidden')) return;
    if(KG.ladeRechte) await KG.ladeRechte(); const d = KG.darf ? KG.darf('verw', 'infos', 'erstellen') : null; if(d !== 'J' || knopfDa) return; knopfDa = true;
    const k = document.createElement('button'); k.type = 'button'; k.className = 'kg-rund'; k.title = 'Infos an Mitarbeitende'; k.setAttribute('aria-label', 'Infos an Mitarbeitende'); k.innerHTML = ic('blase', 18);
    const vor = ub.querySelector('a.kg-rund[href*="einstellungen"]') || ub.querySelector('.kg-person'); vor ? ub.insertBefore(k, vor) : ub.appendChild(k);
    k.addEventListener('click', e => { e.stopPropagation(); const da = document.querySelector('.kgi-menue'); if(da){ da.remove(); return; }
      const r = k.getBoundingClientRect(), m = document.createElement('div'); m.className = 'kgi-menue';
      m.style.top = (r.bottom + 6) + 'px'; m.style.right = Math.max(8, innerWidth - r.right) + 'px';
      m.innerHTML = `<div class="kgi-mk">Infos an Mitarbeitende</div><button type="button" data-neu>${ic('plus', 15)}<span>Neue Info</span></button><button type="button" data-vw>${ic('blase', 15)}<span>Infos verwalten</span></button>`;
      document.body.appendChild(m);
      m.querySelector('[data-neu]').addEventListener('click', () => { m.remove(); neu(); });
      m.querySelector('[data-vw]').addEventListener('click', () => { m.remove(); if(/verwaltung-live-v1\.html$/.test(location.pathname)){ location.hash = 'infos'; } else location.href = VERWALTEN; });
      setTimeout(() => { const aus = ev => { if(!ev.target.closest('.kgi-menue')){ m.remove(); removeEventListener('pointerdown', aus, true); } }; addEventListener('pointerdown', aus, true); });
    });
  }

  KG.infos = { start, neu, liste, verwalten, anhaengeHtml, farbe: FARBE, an, anAlle, naechsterTag, tagWort, absenderLaden, absender };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', beobachten); else beobachten();
})();
