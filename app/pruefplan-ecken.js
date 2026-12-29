/* Prüfplan: Ecken und Kanten einer gewählten Fläche oder Mauer direkt im Plan ziehen (von oben, Werkzeug «Auswählen»).
   Ecke ziehen = nur sie, Kante ziehen = parallel verschieben, kleiner Punkt in der Kantenmitte = neue Ecke.
   Ecken anderer neuer Flächen am gleichen Ort gehen mit, ausser EC.solo. Shift = ohne Einrasten. */
'use strict';
let EC = { f: null, i: null, solo: false, hilf: [], punkt: null };
const ecFlaeche = () => { const f = tab === 'flaechen' && sicht === 'oben' && !RI && !FP && !FR.lasso && wahl && fl(wahl); return f && !f.best && f.a !== 'bau' ? f : null; };
const ecGewaehlt = () => { const f = ecFlaeche(); return f && EC.f === f.id && EC.i !== null && EC.i < pt(f).length ? f : null; };
const ecVier = f => !!(f.tritte || f.corten);   // Treppe und Cortenstahl brauchen genau vier Ecken
const ecWeg = f => pt(f).length > (f.lin ? 2 : 3) && !ecVier(f);

function ecSvg(){ const f = ecFlaeche(); if(!f) return ''; const l = pt(f), n = f.lin ? l.length - 1 : l.length, wahlI = ecGewaehlt() ? EC.i : -1; let s = '', m = '';
  for(let i = 0; i < n; i++){ const a = P(l[i]), b = P(l[(i + 1) % l.length]); s += `<path data-ek="${i}" class="ecke" d="M${a}L${b}" stroke="transparent" stroke-width="11"/>`; if(!ecVier(f) && dist(a, b) > 46 && !zug?.los) m += `<g data-en="${i}" class="ecke"><title>Ziehen für eine neue Ecke</title><circle cx="${(a[0] + b[0]) / 2}" cy="${(a[1] + b[1]) / 2}" r="10" fill="transparent"/><circle cx="${(a[0] + b[0]) / 2}" cy="${(a[1] + b[1]) / 2}" r="3" fill="#fff" stroke="#323E4E" stroke-width=".9"/></g>`; }
  if(zug?.los) s += EC.hilf.map(([a, b]) => `<path d="M${P(a)}L${P(b)}" stroke="#323E4E" stroke-width=".8" stroke-dasharray="3 3" pointer-events="none"/>`).join('');
  s += m + l.map((q, i) => { const p = P(q); return `<g data-ec="${i}" class="ecke"><circle cx="${p[0]}" cy="${p[1]}" r="12" fill="transparent"/><circle cx="${p[0]}" cy="${p[1]}" r="${i === wahlI ? 5.5 : 4.2}" fill="${i === wahlI ? '#323E4E' : '#D1DB5F'}" stroke="${i === wahlI ? '#D1DB5F' : '#323E4E'}" stroke-width="${i === wahlI ? 2 : .9}"/></g>`; }).join('');
  if(zug?.los && EC.punkt){ const p = P(EC.punkt); s += `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="none" stroke="#323E4E" stroke-width="1.2" pointer-events="none"/>`; }
  return s; }

// Ecken anderer neuer Flächen, die an diesen Ecken liegen; bei Mauern zählen beide Seiten
function ecPartner(f, idx){ const o = [], w = f.lin && versatz(f.lin, breit(f)); if(EC.solo) return o; Z.F.forEach(x => { if(x === f || x.best || x.lin || x.a === 'bau') return; x.p.forEach((q, k) => { let b = null; (f.lin ? f.lin.map((_, j) => j) : idx).forEach(j => [f.lin ? f.lin[j] : f.p[j], ...(w ? [w[j]] : [])].forEach((e, s) => { const d = dist(e, q); if(d < .05 && (!b || d < b.d)) b = { d, j, s }; })); if(b) o.push({ x, q, k, j: b.j, s: b.s }); }); }); return o; }

// Verweise auf Ecken und Seiten (sichtbare Masse, eigene Masse) nachführen; vor: Anzahl Ecken vorher, ein: neue Ecke nach i, sonst Ecke i weg
function ecVerweise(f, i, ein, vor){ const nach = vor + (ein ? 1 : -1), letzte = f.lin ? -1 : vor - 1, E = v => ein ? (v > i ? v + 1 : v) : v === i ? null : v > i ? v - 1 : v, S = k => ein ? (k > i ? k + 1 : k) : k === i || k === (i ? i - 1 : letzte) ? null : k > i ? k - 1 : k;
  const eckeU = v => { if(!f.lin || v < vor) return E(v); const j = E(2 * vor - 1 - v); return j === null ? null : 2 * nach - 1 - j; }, seiteU = k => { if(!f.lin || k < vor - 1) return S(k); if(k === vor - 1) return nach - 1; if(k === 2 * vor - 1) return 2 * nach - 1; const s = S(2 * vor - 2 - k); return s === null ? null : 2 * nach - 2 - s; };
  const key = k => { let m = k.startsWith(f.id + '|k') && /^\d+$/.test(k.slice(f.id.length + 2)); if(m){ const s = S(+k.slice(f.id.length + 2)); return s === null ? null : `${f.id}|k${s}`; } const t = `|a${f.id}.`; if(f.lin && k.includes(t)){ const [a, b] = k.split(t), s = S(+b); return s === null ? null : a + t + s; } return k; }, um = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [key(k), v]).filter(([k]) => k !== null));
  Z.fest = Z.fest.map(key).filter(k => k !== null); for(const a of ['bau', 'kunde']){ const A = Z.vm?.[a]; if(!A) continue; A.dir = um(A.dir); A.off = um(A.off); A.eig = (A.eig || []).filter(e => ['a', 'b'].every(s => { const r = e[s]; if(r.f !== f.id) return true; const n = 'v' in r ? eckeU(r.v) : seiteU(r.k); if(n === null) return false; 'v' in r ? r.v = n : r.k = n; return true; })); } }
function ecEinfuegen(f, i, q){ const l = pt(f), a = l[i], b = l[(i + 1) % l.length], mit = []; const rein = (x, k, r) => { const n = pt(x).length; pt(x).splice(k + 1, 0, r); if(x.ln) x.ln.splice(k, 0, x.ln[k]); ecVerweise(x, k, true, n); };
  if(!f.lin && !EC.solo) Z.F.forEach(x => { if(x === f || x.best || x.lin || x.a === 'bau' || ecVier(x)) return; const k = x.p.findIndex((c, j) => { const d = x.p[(j + 1) % x.p.length]; return (dist(c, b) < .05 && dist(d, a) < .05) || (dist(c, a) < .05 && dist(d, b) < .05); }); if(k >= 0) mit.push([x, k]); }); rein(f, i, [...q]); mit.forEach(([x, k]) => rein(x, k, [...q])); }
function ecRaus(f, i){ const n = pt(f).length; pt(f).splice(i, 1); if(f.ln) f.ln.splice(Math.min(i, f.ln.length - 1), 1); ecVerweise(f, i, false, n); }

// ===== Einrasten: Ecken, dann Schnittpunkte und Linien (Nachbarkanten, Grenze, gerade Fortsetzung, rechter Winkel) =====
function ecZiele(f, mit){ const ecken = [], kanten = [], zu = new Set(mit.map(m => m.q)), dazu = l => l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if(!zu.has(a)) ecken.push([...a]); if(!zu.has(a) && !zu.has(b) && dist(a, b) > .05) kanten.push([[...a], [...b]]); }); Z.F.forEach(x => { if(x !== f) dazu(poly(x)); }); if(G?.parzelle?.length) dazu(G.parzelle); return { ecken, kanten }; }
function ecFang(q, z, frei){ EC.hilf = []; EC.punkt = null; if(frei) return q; const px = d => d * V.s, e = z.ziele; let b = null; e.ecken.forEach(t => { const d = px(dist(t, q)); if(d < 9 && (!b || d < b.d)) b = { d, t }; }); if(b){ EC.punkt = b.t; return [...b.t]; }
  const l = [], n = z.l.length, nr = k => z.offen && (k < 0 || k >= n) ? null : z.l[(k + n) % n], dazu = (a, v, eigen) => { const L = Math.hypot(...v); if(L < .02) return; const u = [v[0] / L, v[1] / L], t = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], f = [a[0] + u[0] * t, a[1] + u[1] * t], d = px(dist(f, q)); if(d < 9) l.push({ a, u, f, d, eigen }); };
  [[-1, -2], [1, 2]].forEach(([k, k2]) => { const a = nr(z.i + k), c = nr(z.i + k2); if(!a) return; if(!z.neu) dazu(a, [z.l[z.i][0] - a[0], z.l[z.i][1] - a[1]], 1); if(c && dist(a, c) > .05){ const v = [a[0] - c[0], a[1] - c[1]]; dazu(a, v, 1); dazu(a, [-v[1], v[0]], 1); } });
  e.kanten.forEach(([a, c]) => { if(px(dist(naechst(q, a, c), q)) < 9) dazu(a, [c[0] - a[0], c[1] - a[1]], 0); });
  let s = null; l.forEach((x, i) => l.slice(i + 1).forEach(y => { const c = x.u[0] * y.u[1] - x.u[1] * y.u[0]; if(Math.abs(c) < .2) return; const t = ((y.a[0] - x.a[0]) * y.u[1] - (y.a[1] - x.a[1]) * y.u[0]) / c, r = [x.a[0] + x.u[0] * t, x.a[1] + x.u[1] * t], d = px(dist(r, q)); if(d < 11 && (!s || d < s.d)) s = { d, r, von: [x, y] }; })); if(!s){ const x = l.filter(x => x.d < 7).sort((a, c) => a.d - c.d)[0]; if(!x) return q.map(v => Math.round(v * 100) / 100); s = { r: x.f, von: [x] }; }
  EC.hilf = s.von.filter(x => x.eigen).map(x => [x.a, s.r]); return s.r; }

// ===== Ziehen =====
function ecStart(z){ const f = ecFlaeche(), d = z.d; if(!f) return false; const vorher = pfeileMerken(); let i = +(d.ec ?? d.ek ?? d.en); if(d.en !== undefined){ ecEinfuegen(f, i, M(z.p)); i++; } const l = pt(f), kante = d.ek !== undefined, idx = kante ? [i, (i + 1) % l.length] : [i]; EC.f = f.id; EC.i = kante ? null : i;
  z.e = { f, i, idx, kante, neu: d.en !== undefined, offen: !!f.lin, l: l.map(q => [...q]), mit: ecPartner(f, idx), vorher }; z.e.ziele = ecZiele(f, z.e.mit); return true; }
function ecZieh(z, p, frei){ const e = z.e, f = e.f, l = pt(f), n = l.length, dm = [(p[0] - z.p[0]) / V.s, (p[1] - z.p[1]) / V.s];
  if(!e.kante) l[e.i].splice(0, 2, ...ecFang([e.l[e.i][0] + dm[0], e.l[e.i][1] + dm[1]], e, frei));
  else { const [i, k] = e.idx, a = e.l[i], b = e.l[k], L = dist(a, b) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], roh = dm[0] * nn[0] + dm[1] * nn[1]; let s = Math.round(roh * 100) / 100, best = null; EC.hilf = []; EC.punkt = null;
    if(!frei) e.ziele.ecken.forEach(t => { const w = [t[0] - a[0], t[1] - a[1]], q = w[0] * nn[0] + w[1] * nn[1], x = w[0] * u[0] + w[1] * u[1], d = Math.abs(q - roh) * V.s; if(d < 7 && x > -3 && x < L + 3 && (!best || d < best.d)) best = { d, q, t }; }); if(best){ s = best.q; EC.punkt = best.t; }
    // die Ecken gleiten auf den Nachbarkanten, damit deren Richtung bleibt
    const gleit = (q, nb) => { if(nb){ const D = dist(q, nb), v = D > .02 && [(q[0] - nb[0]) / D, (q[1] - nb[1]) / D], c = v && v[0] * nn[0] + v[1] * nn[1]; if(v && Math.abs(c) > .35) return [q[0] + v[0] * s / c, q[1] + v[1] * s / c]; } return [q[0] + nn[0] * s, q[1] + nn[1] * s]; }, nr = j => e.offen && (j < 0 || j >= n) ? null : e.l[(j + n) % n];
    l[i].splice(0, 2, ...gleit(a, nr(i - 1))); l[k].splice(0, 2, ...gleit(b, nr(e.offen ? k + 1 : (k + 1) % n))); }
  const w = f.lin && versatz(f.lin, breit(f)); e.mit.forEach(m => m.q.splice(0, 2, ...(m.s ? w[m.j] : l[m.j]))); zeichne(); }
function ecPasst(f){ const l = pt(f); if(f.lin) return l.slice(1).every((q, i) => dist(l[i], q) > .05) && !frKreuzt(poly(f)); return inhalt(l) >= .04 && !frKreuzt(l); }
function ecZurueck(alt){ Z = JSON.parse(alt); EC.i = null; messen(); rechne(); alles(); toast('So würde sich der Umriss kreuzen oder verschwinden. Es bleibt, wie es war.'); }
function ecEnde(z){ const e = z.e, f = e.f, l = pt(f); EC.hilf = []; EC.punkt = null; if(stand() === z.alt) return alles();
  // auf die Nachbarecke gezogen = Ecke fällt weg
  if(!e.kante && ecWeg(f)){ const n = l.length, j = [e.i - 1, e.i + 1].map(k => f.lin ? k : (k + n) % n).find(k => l[k] && dist(l[k], l[e.i]) < .02); if(j !== undefined){ ecRaus(f, e.i); EC.i = null; } }
  ecFertig(z.alt, [f, ...e.mit.map(m => m.x)], e.vorher); }
function ecFertig(alt, teile, vorher){ if([...new Set(teile)].some(f => !ecPasst(f))) return ecZurueck(alt); pfeileHalten(vorher.enden, []); Z.F.forEach(f => { if(f.t && vorher.texte.includes(f.id) && flaecheBei(f.t) !== f) f.t = frMitte(f) || f.t; if(f.hz && flaecheBei(f.hz) !== f) delete f.hz; }); merken(alt); nach();
  const p = G?.parzelle; if(p?.length && poly(teile[0]).some(q => !drin(p, ...q) && Math.min(...p.map((a, i) => dist(q, naechst(q, a, p[(i + 1) % p.length])))) > .05)) toast(`${teile[0].n} ragt über die Parzelle hinaus.`); }

// ===== Gewählte Ecke =====
function ecTipp(d){ const f = ecFlaeche(); if(!f) return alles(); if(d.ec !== undefined){ EC.i = EC.f === f.id && EC.i === +d.ec ? null : +d.ec; EC.f = f.id; } else if(d.en !== undefined){ const alt = stand(), l = pt(f), i = +d.en, a = l[i], b = l[(i + 1) % l.length]; ecEinfuegen(f, i, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); EC.f = f.id; EC.i = i + 1; merken(alt); return nach(); } alles(); }
// beim Nachbarn fällt die Ecke nur weg, wenn die gemeinsame Kante danach wieder die gleiche ist
function ecLoeschen(){ const f = ecGewaehlt(); if(!f) return; if(!ecWeg(f)) return toast(ecVier(f) ? 'Dieses Teil braucht genau vier Ecken.' : 'Weniger Ecken gehen nicht.'); const alt = stand(), vorher = pfeileMerken(), mit = f.lin ? [] : ecPartner(f, [EC.i]).filter(m => { const p = m.x.p, k = p.length, l = f.p, c = l.length, vor = l[(EC.i + c - 1) % c], nach = l[(EC.i + 1) % c], a = p[(m.k + k - 1) % k], b = p[(m.k + 1) % k]; return ecWeg(m.x) && ((dist(a, nach) < .05 && dist(b, vor) < .05) || (dist(a, vor) < .05 && dist(b, nach) < .05)); }); ecRaus(f, EC.i); mit.forEach(m => ecRaus(m.x, m.x.p.indexOf(m.q))); EC.i = null; ecFertig(alt, [f, ...mit.map(m => m.x)], vorher); }
function ecWerk(w){ const f = ecGewaehlt(); if(!f || zug?.los) return false; const p = P(pt(f)[EC.i]), solo = EC.solo; EC.solo = false; const mit = [...new Set(ecPartner(f, [EC.i]).filter(m => m.j === EC.i).map(m => m.x.n))]; EC.solo = solo; if(!mit.length && !ecWeg(f)) return false; w.hidden = false; w.dataset.t = 'E'; w.style.left = p[0] + 'px'; w.style.top = (p[1] + (p[1] > 60 ? -44 : 18)) + 'px';
  w.innerHTML = (mit.length ? `<button type="button" class="kg-ibtn${solo ? '' : ' an'}" data-w="mit" aria-pressed="${!solo}" title="${esc(solo ? 'Nur diese Ecke bewegt sich. Antippen, damit wieder mitgeht: ' + mit.join(', ') : 'Geht mit: ' + mit.join(', ') + '. Antippen, damit sich nur diese Ecke bewegt')}" aria-label="Nachbarn gehen mit">${KG.icon('link', 14)}</button>` : '') + (ecWeg(f) ? `<button type="button" class="kg-ibtn danger" data-w="weg" title="Ecke löschen (Entf)" aria-label="Ecke löschen">${KG.icon('trash', 14)}</button>` : ''); return true; }
function ecKlick(w){ if(w === 'weg') return ecLoeschen(); EC.solo = !EC.solo; zeichne(); }
