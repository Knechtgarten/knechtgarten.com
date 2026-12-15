/* kg-sicherheit.js – Arbeitssicherheit auf dem Handy (2026-12-15)
   KG.sicherheit.balken(el, sb) – interne Kurse der angemeldeten Person, die noch nicht quittiert sind, als Balken.
   Antippen = Kurs ansehen und quittieren (RPC as_quittieren, Zeitstempel = Nachweis gegenüber der SUVA).
   Tabellen: as_kurs, as_teilnahme (Planer › Sicherheit) */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ic = (n, s = 16) => KG.icon(n, s);
  const datum = v => { if(!v) return ''; const [j, m, t] = String(v).slice(0, 10).split('-'); return `${+t}.${+m}.${j}`; };
  const zeit = k => datum(k.von) + (k.bis && k.bis !== k.von ? ' – ' + datum(k.bis) : '');
  const CSS = `
.asq-b{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:11px 13px;border-radius:12px;background:#FBE7C6;border:1px solid #EFC98A;color:#4A3300;font:inherit;font-size:14.5px;text-align:left;width:100%;box-sizing:border-box;cursor:pointer;}
.asq-b b{font-weight:600;} .asq-b small{display:block;color:#6B5420;font-size:12.5px;margin-top:1px;} .asq-b .asq-r{margin-left:auto;color:#8B7A55;display:inline-flex;} .asq-b .asq-r svg{transform:rotate(-90deg);} .asq-b .asq-ic{display:inline-flex;flex:none;}
.asq-ov{position:fixed;inset:0;z-index:1400;background:rgba(35,43,53,.4);display:flex;align-items:flex-end;justify-content:center;}
.asq-sh{background:#F5F7F9;width:min(520px,100%);max-height:94vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px 16px 22px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:#323E4E;}
@media (min-width:700px){ .asq-ov{align-items:center;} .asq-sh{border-radius:16px;} }
.asq-kopf{display:flex;align-items:flex-start;gap:10px;} .asq-kopf h2{margin:0;font-size:19px;flex:1;} .asq-kopf small{display:block;font-size:13px;color:#6B7079;font-weight:400;margin-top:2px;}
.asq-x{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;border:1px solid #DDE2E8;background:#fff;display:inline-flex;align-items:center;justify-content:center;color:#6B7079;flex:none;}
.asq-k{background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;font-size:14.5px;line-height:1.45;white-space:pre-line;}
.asq-ok{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;font-size:14.5px;cursor:pointer;}
.asq-ok input{width:22px;height:22px;margin:0;flex:none;accent-color:#323E4E;}
.asq-go{all:unset;box-sizing:border-box;text-align:center;background:#323E4E;color:#fff;border-radius:12px;padding:15px;font-size:16px;font-weight:700;cursor:pointer;} .asq-go[disabled]{opacity:.45;cursor:default;}
.asq-fn{font-size:12px;color:#6B7079;text-align:center;}`;
  let cssDa = false; const css = () => { if(cssDa) return; cssDa = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

  async function balken(el, sb){
    if(!el) return; css();
    const { data: { session } } = await sb.auth.getSession(); if(!session) return;
    const heute = new Date(), hs = `${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, '0')}-${String(heute.getDate()).padStart(2, '0')}`;
    const { data: ps } = await sb.from('planer_person').select('id').eq('benutzer_id', session.user.id);
    const pids = (ps || []).map(p => p.id); if(!pids.length){ el.innerHTML = ''; return; }
    const { data: tn, error } = await sb.from('as_teilnahme').select('id,kurs_id,quittiert_am,teilgenommen').in('person_id', pids).is('quittiert_am', null);
    if(error || !tn || !tn.length){ el.innerHTML = ''; return; }
    const { data: ks } = await sb.from('as_kurs').select('*').in('id', [...new Set(tn.map(t => t.kurs_id))]).eq('art', 'intern').lte('von', hs).order('von');
    const K = new Map((ks || []).map(k => [k.id, k])), offen = tn.filter(t => t.teilgenommen !== false && K.has(t.kurs_id)).sort((a, b) => K.get(a.kurs_id).von.localeCompare(K.get(b.kurs_id).von));
    if(!offen.length){ el.innerHTML = ''; return; }
    el.innerHTML = offen.map(t => { const k = K.get(t.kurs_id);
      return `<button type="button" class="asq-b" data-asq="${t.id}"><span class="asq-ic">${ic('check', 18)}</span><span><b>Kurs quittieren: ${esc(k.titel)}</b><small>${esc(zeit(k))} · bitte bestätigen</small></span><span class="asq-r">${ic('chev', 14)}</span></button>`; }).join('');
    el.querySelectorAll('[data-asq]').forEach(b => b.onclick = () => { const t = offen.find(x => x.id === b.dataset.asq); quittieren(t, K.get(t.kurs_id), sb, () => balken(el, sb)); });
  }

  function quittieren(t, k, sb, fertig){
    css(); const ov = document.createElement('div'); ov.className = 'asq-ov';
    ov.innerHTML = `<div class="asq-sh" role="dialog" aria-modal="true" aria-label="Kurs quittieren">
      <div class="asq-kopf"><h2>${esc(k.titel)}<small>Interner Kurs · ${esc(zeit(k))}${k.ort ? ' · ' + esc(k.ort) : ''}${k.referent ? '<br>Referent/in: ' + esc(k.referent) : ''}</small></h2><button type="button" class="asq-x" data-zu aria-label="Schliessen">${ic('x', 16)}</button></div>
      ${k.inhalt ? `<div class="asq-k">${esc(k.inhalt)}</div>` : ''}
      <label class="asq-ok"><input type="checkbox" id="asqCb"><span>Ich habe am Kurs teilgenommen und den Inhalt verstanden. Ich halte mich an die Regeln.</span></label>
      <button type="button" class="asq-go" id="asqGo" disabled>Quittieren</button>
      <div class="asq-fn">Gespeichert mit deinem Namen und der Zeit · lässt sich nicht mehr ändern</div></div>`;
    document.body.appendChild(ov);
    const zu = () => ov.remove(), go = ov.querySelector('#asqGo');
    ov.onclick = e => { if(e.target === ov) zu(); }; ov.querySelector('[data-zu]').onclick = zu;
    ov.querySelector('#asqCb').onchange = e => { go.disabled = !e.target.checked; };
    go.onclick = async () => { go.disabled = true; go.textContent = 'Wird gespeichert …';
      const { error } = await sb.rpc('as_quittieren', { p_teilnahme: t.id });
      if(error){ go.disabled = false; go.textContent = 'Quittieren'; alert(error.message || 'Speichern fehlgeschlagen'); return; }
      zu(); if(fertig) fertig(); };
  }

  KG.sicherheit = { balken, quittieren };
})();
