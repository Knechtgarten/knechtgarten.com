/* Prüfplan am Handy: nur ansehen, messen und Fotos vom Bestand aufnehmen (Entscheid Stefan 2026-12-29). Tablet und PC bearbeiten wie bisher.
   LESEN = Handy. Gespeichert werden dort nur Fotos: der Plan wird frisch aus der Datenbank geholt und nur die Fotoliste ersetzt,
   damit ein Handy mit altem Stand nie die Arbeit am PC überschreibt. Umgekehrt holt der PC neue Fotos vom Handy, bevor er speichert. */
'use strict';
const LESEN = window.PRUEF_LESEN ?? (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600);
const NEUF = new Set();   // auf diesem Gerät eben aufgenommene Fotos: nur die lassen sich am Handy platzieren, drehen und löschen
let FOTOK = new Set();    // Fotos, die dieses Fenster schon kennt (sonst käme ein gelöschtes wieder zurück)
document.body.classList.toggle('lesen', LESEN);

// ===== Tafel am Handy: nur Text =====
function leseSeite(){ const w = wahl && fl(wahl), b = pf(wahl), o = ob(wahl);
  if(FP) return '<h2>Foto platzieren</h2><p>Im Plan antippen, wo du beim Fotografieren gestanden bist.</p><button class="btn-ghost breit" data-bz="ab">Ohne Standort lassen</button>';
  if(w) return leseTeil(w); if(b) return `<h2>${esc(b.n)}</h2><p>Krone ${m1(b.kr)} m, Höhe ${m1(b.h)} m${b.best ? ', steht schon' : ''}</p>` + pfText(b);
  if(o) return `<h2>${esc(o.n)}</h2><p>${o.lin ? laenge(o.lin).toFixed(1) + ' m lang, ' : ''}${obMassT(o)}${o.best ? ', steht schon' : ''}</p>` + (o.lin ? heText(o) : '');
  if(feld === 'elemente' || feld === 'teile') return teileSeite(); if(feld !== 'bestand') return '';
  const F = Z.fotos || []; return '<h2>Fotos</h2>' + (F.length ? '<div class="fotos">' + F.map(f => `<button data-fa="${f.id}" title="${esc(f.n)}"><img data-src="${f.datei.replace('.jpg', '-k.jpg')}" alt="${esc(f.n)}">${f.p ? '' : '<span>ohne Standort</span>'}</button>`).join('') + '</div>' : '') + '<div class="lkn"><button class="btn-primary" data-bn="kamera">Foto aufnehmen</button><button class="btn-ghost" data-bn="fotos">Aus der Galerie</button></div>' + (Z.bilder?.length ? '<h3>Fertiger Garten</h3>' + foListe() : ''); }
// Verdeckt die Tafel die angetippte Stelle, rückt der Plan nach oben
function leseRuecken(p){ const e = $('seite'); if(e.hidden || !wahl || innerWidth > 820) return; const m = pf(wahl)?.p || (ob(wahl) && obMitte(ob(wahl))) || (fl(wahl) && (fl(wahl).t || mitte(fl(wahl)))); if(!m) return; const y = P(m)[1], o = e.offsetTop; if(y > o - 40){ V.y += (y - (o + 60) / 2) / V.s; zeichne(); } }
function leseTeil(w){ const n = netto[w.id], h = Math.round(hoeheFl(w, w.t || mitte(w))), g = NEI[w.id] ? Math.hypot(...NEI[w.id].g) : 0, z = (t, v) => `<div class="zeile"><span>${esc(t)}</span><em>${v}</em></div>`;
  let s = `<h2>${esc(w.n)}</h2><p>${w.lin ? `${laenge(w.lin).toFixed(1)} m lang, ${w.d} cm dick, ${mauerText(w)}` : ART[w.a][0] === w.n || w.a === 'bau' ? m2(n) : `${esc(ART[w.a][0])}, ${m2(n)}`}</p>`;
  if(w.tritte) s += z('Anzahl Tritte', w.tritte) + trText(w); else if(!w.lin && w.a !== 'bau' && w.a !== 'rasen') s += z('Höhe über ±0' + (g > .05 ? ', in der Mitte' : ''), hz(h) + ' m') + (g > .05 ? z('Gefälle', g.toFixed(1) + ' %') : ''); else if(w.a === 'rasen' && sicht === 'raum' && R3.punkt) s += z('Höhe an dieser Stelle', hz(Math.round(hoeheFl(w, R3.punkt))) + ' m');
  if(maVon(w)) s += `<p>${esc(maText(w))}</p>`; const M = masse(w); return s + (M.length ? '<h3>Masse in Metern</h3>' + M.map(m => z(m.n, mm(m.v))).join('') : ''); }

// ===== Fotos zwischen Handy und PC abgleichen =====
const fotoIn = (l, f) => { const i = l.findIndex(x => x.id === f.id); if(i < 0) l.push(f); else l[i] = f; };
// Handy: nur die eigenen Fotos in den neusten Stand der Datenbank einsetzen
async function sichernFotos(){ const plan = PLAN, s = stand(), alt = JSON.parse(gesichert).fotos || [], neu = JSON.parse(s).fotos || [], anders = neu.filter(f => JSON.stringify(alt.find(x => x.id === f.id)) !== JSON.stringify(f)), weg = alt.filter(f => !neu.some(x => x.id === f.id)).map(f => f.id); if(!anders.length && !weg.length){ gesichert = s; return; }
  for(let i = 0; i < 4; i++){ const { data: p, error } = await sb.from('pruef_plan').select('daten,geaendert_am').eq('id', plan.id).maybeSingle(); if(error || !p) return fehler(error || 'Plan nicht gefunden', 'Speichern'); const l = (p.daten.fotos || []).filter(f => !weg.includes(f.id)); anders.forEach(f => fotoIn(l, f));
    const r = await sb.from('pruef_plan').update({ daten: { ...p.daten, fotos: l }, geaendert_am: new Date().toISOString() }).eq('id', plan.id).eq('geaendert_am', p.geaendert_am).select('id'); if(r.error) return fehler(r.error, 'Speichern'); if(r.data?.length){ if(PLAN === plan) gesichert = s; $('speicher').textContent = 'gespeichert'; return; } }   // 0 Zeilen: am PC wurde gerade gespeichert, nochmals
  fehler('Der Plan wird gerade am PC geändert. Bitte nochmals versuchen.', 'Speichern'); }
// PC: Fotos, die inzwischen am Handy dazugekommen sind, übernehmen
async function fotosHolen(){ const plan = PLAN; if(LESEN || !plan || FR.vor) return; (Z.fotos || []).forEach(f => FOTOK.add(f.id)); const { data } = await sb.from('pruef_plan').select('fotos:daten->fotos').eq('id', plan.id).maybeSingle(); if(PLAN !== plan || FR.vor) return; const D = data?.fotos || [], neu = D.filter(f => !FOTOK.has(f.id)), ort = D.filter(f => f.p && Z.fotos?.some(x => x.id === f.id && !x.p)), L = [...neu, ...ort]; if(!L.length) return;
  const ruhig = stand() === gesichert, rein = z => { z.fotos ||= []; L.forEach(f => fotoIn(z.fotos, structuredClone(f))); return z; }, um = s => JSON.stringify(rein(JSON.parse(s))); rein(Z); ALT = ALT.map(um); VOR = VOR.map(um); if(zug) zug.alt = um(zug.alt); neu.forEach(f => FOTOK.add(f.id)); if(ruhig) gesichert = stand(); if(tab === 'plaene') return; if(feld === 'bestand' && !wahl) seite(); sicht === 'raum' ? bitte() : zeichne(); if(neu.length) toast(neu.length === 1 ? 'Ein Foto vom Handy ist dazugekommen.' : `${neu.length} Fotos vom Handy sind dazugekommen.`); }
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && PLAN && tab !== 'plaene') fotosHolen().catch(() => {}); });
