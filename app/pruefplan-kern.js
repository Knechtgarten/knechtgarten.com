/* Prüfplan, Rechenkern zu pruefplan-live-v1.html: Geometrie, Höhen, Schritte, Masse. Koordinaten in Metern, y nach unten.
   daten = { F: Flächen und Mauern, L: Höhenunterschiede (Pfeile), K: einzelne Höhen, Q: Rückfragen, antw, fest: sichtbare Masse, linien, vm: Vermassung, wolken, fotos, B: Bäume und Sträucher }
   Weitere Teile: -masse (Vermassung), -skizze (KI liest), -plan (von oben), -3d (räumlich), -frage (Frag Claude), -pflanzen (Bäume, Sträucher), -zeichnen (Elemente), -material (Material und Grösse: f.m, f.mg), -bestand (Punktwolken, Fotos), pruefplan.js (Bedienung).
   Höhen: Ein Ende auf Deck, Platz, Becken … gilt für die ganze Fläche. Auf Wiese/Böschung (oder mit b.nur) gilt es nur für Punkt bzw. Bereich.
   Pfeil L: d = cm, pr = Prozent (dann rechnet d mit), g = 1 Gefälle / 0 Sprung (fehlt: gleiche Fläche = Gefälle, sonst Sprung), n = welches Ende geneigt wird, fix = Punkt wandert nicht mit dem Bereich mit.
   Gefälle neigt eine ebene Fläche als Ganzes (NEI, HK gilt dann am Bezugspunkt); auf Rasen läuft das Gelände dem Pfeil entlang gleichmässig. */
'use strict';
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sb = window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
// [Name, Farbe, Deckkraft] – Farben aus KG.palette
const ART = { rasen: ['Rasen / Böschung', '#D3EBC7', .55], pflanz: ['Pflanzfläche', '#9CC98A', .6], holz: ['Holzdeck', '#E3D2C0', .85], kies: ['Kies', '#DCE2E8', .7], platten: ['Platten / Naturstein', '#DCE2E8', .75], wasser: ['Wasser', '#D6E7F4', 1], belag: ['Belag', '#F5F7F9', 1], mauer: ['Mauer', '#6E7F93', 1], bau: ['Gebäude', '#FFFFFF', .9] };
let PLAN = null, Z = null, G = null, tab = 'plaene', wahl = null, sel = null, V = { x: 0, y: 0, s: 20 }, HK = {}, HL = [], HP = [], streit = new Set(), R = null, netto = {}, unter = {}, PLAENE = [];
const fl = i => Z.F.find(f => f.id === i), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const m2 = v => v.toFixed(1) + ' m²', mm = v => v.toFixed(2), cm = d => (d = Math.round(d)) === 0 ? '0' : (d > 0 ? '+' : '−') + Math.abs(d), hz = h => (h < 0 ? '−' : h > 0 ? '+' : '±') + (Math.abs(h) / 100).toFixed(2);
const kname = k => !k ? '' : (k.firma || k.name || [k.nachname, k.vorname].filter(Boolean).join(' ') || ''), kadresse = k => !k ? '' : [k.strasse, [k.plz, k.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
function toast(t){ const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 3600); }
const fehler = (e, wo) => toast(wo + ': ' + (e?.message || e));

// ===== Geometrie =====
const P = q => [(q[0] - V.x) * V.s, (q[1] - V.y) * V.s], M = p => [p[0] / V.s + V.x, p[1] / V.s + V.y];
// Mauer: Aussenkante + Dicke, Ecken auf Gehrung
function versatz(l, w){ const n = l.slice(1).map((b, i) => { const a = l[i], d = dist(a, b) || 1; return [-(b[1] - a[1]) / d * w, (b[0] - a[0]) / d * w]; });
  return l.map((q, i) => { const a = n[i - 1], b = n[i]; if(!a || !b){ const c = a || b; return [q[0] + c[0], q[1] + c[1]]; } const sx = a[0] + b[0], sy = a[1] + b[1], k = 2 * w * w / (sx * sx + sy * sy || 1); return [q[0] + sx * k, q[1] + sy * k]; }); }
const breit = f => f.s * f.d / 100, poly = f => f.lin ? f.lin.concat(versatz(f.lin, breit(f)).reverse()) : f.p, pt = f => f.lin || f.p;
const pfad = p => 'M' + p.map(q => P(q).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
const drin = (p, x, y) => { let c = false; for(let i = 0, j = p.length - 1; i < p.length; j = i++){ const [a, b] = p[i], [d, e] = p[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const bb = l => ({ x0: Math.min(...l.map(q => q[0])), x1: Math.max(...l.map(q => q[0])), y0: Math.min(...l.map(q => q[1])), y1: Math.max(...l.map(q => q[1])) });
const inhalt = p => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2, laenge = l => l.slice(1).reduce((s, q, i) => s + dist(l[i], q), 0);
const flaecheBei = q => { for(let i = Z.F.length - 1; i >= 0; i--) if(drin(poly(Z.F[i]), q[0], q[1])) return Z.F[i]; return null; };
// Nettoflächen über ein Raster: oben liegende Elemente sind ausgespart
function messen(){ const b = bb([...(G?.parzelle || []), ...Z.F.flatMap(poly)]), c = Math.min(20, Math.sqrt(1.2e6 / Math.max(1, (b.x1 - b.x0) * (b.y1 - b.y0)))), W = Math.ceil((b.x1 - b.x0) * c), H = Math.ceil((b.y1 - b.y0) * c), r = new Uint8Array(W * H);
  Z.F.forEach((f, i) => { const p = poly(f); for(let y = 0; y < H; y++){ const Y = (y + .5) / c + b.y0, s = []; for(let a = 0, e = p.length - 1; a < p.length; e = a++){ const [x1, y1] = p[a], [x2, y2] = p[e]; if((y1 > Y) !== (y2 > Y)) s.push((x1 + (Y - y1) * (x2 - x1) / (y2 - y1) - b.x0) * c); } s.sort((a, e) => a - e); for(let k = 0; k + 1 < s.length; k += 2) r.fill(i + 1, y * W + Math.max(0, Math.round(s[k])), y * W + Math.max(0, Math.min(W, Math.round(s[k + 1])))); } });
  const n = new Float64Array(Z.F.length + 1); for(const v of r) n[v]++; netto = {}; Z.F.forEach((f, i) => netto[f.id] = n[i + 1] / c / c); R = { r, W, H, c, b };
  // neue Fläche, die absichtlich unter ein Gebäude läuft (z. B. Holzdeck unter dem Vordach): dieser Teil zählt mit
  unter = {}; if(Z.F.some(f => f.a === 'bau')) Z.F.forEach(f => { if(f.best || f.lin || f.a === 'bau' || f.a === 'rasen') return; const p = poly(f), e = bb(p); let k = 0; for(let y = Math.max(0, Math.floor((e.y0 - b.y0) * c)); y < Math.min(H, (e.y1 - b.y0) * c); y += 2) for(let x = Math.max(0, Math.floor((e.x0 - b.x0) * c)); x < Math.min(W, (e.x1 - b.x0) * c); x += 2){ const v = r[y * W + x]; if(v && Z.F[v - 1].a === 'bau' && drin(p, (x + .5) / c + b.x0, (y + .5) / c + b.y0)) k += 4; } k /= c * c; if(k > 1.5){ unter[f.id] = k; netto[f.id] += k; } }); }
function ausgespart(w){ const p = poly(w), n = {}, i0 = Z.F.indexOf(w) + 1; for(let y = 0; y < R.H; y += 2) for(let x = 0; x < R.W; x += 2){ const v = R.r[y * R.W + x]; if(v > i0 && !(unter[w.id] && Z.F[v - 1].a === 'bau') && drin(p, (x + .5) / R.c + R.b.x0, (y + .5) / R.c + R.b.y0)) n[v] = (n[v] || 0) + 4; } return Object.keys(n).map(v => ({ n: Z.F[v - 1].n, v: n[v] / R.c / R.c })).filter(x => x.v > .25).sort((a, b) => b.v - a.v); }

// ===== Höhen =====
const BER = b => b && (b.rx || b.ry) ? b : null;
function imBereich(q, m, b){ b = BER(b); if(!b) return dist(q, m) < .15; const c = Math.cos(b.w || 0), s = Math.sin(b.w || 0), x = q[0] - m[0], y = q[1] - m[1]; return ((x * c + y * s) / b.rx) ** 2 + ((y * c - x * s) / b.ry) ** 2 <= 1; }
const eben = a => !!a && a.a !== 'rasen';
// Gefälle: welche Fläche neigt sich, wo endet sie, wie lang ist das Stück
let NEI = {}, LART = [];
const neigH = (a, q) => { const n = a && NEI[a.id]; return n ? n.g[0] * (q[0] - n.q[0]) + n.g[1] * (q[1] - n.q[1]) : 0; };
const kippt = a => !!a && (a.a === 'rasen' || (!a.lin && !a.tritte && a.a !== 'bau' && a.a !== 'wasser'));
// auf Rasen beginnt und endet das Gefälle dort, wo ein eingezeichneter Bereich (gleiche Höhe) aufhört
function abBereich(S, z, E){ if(eben(S.a)) return S.q; const n = Math.max(2, Math.ceil(dist(S.q, z) / .05)), B = E.filter(e => e.a === S.a && BER(e.b) && imBereich(S.q, e.q, e.b)); let q = S.q; for(let i = 1; i < n; i++){ const p = [S.q[0] + (z[0] - S.q[0]) * i / n, S.q[1] + (z[1] - S.q[1]) * i / n]; if(!B.some(e => imBereich(p, e.q, e.b))) break; q = p; } return q; }
function pfeilArt(l, x, y, E){ const gleich = !!x.a && x.a === y.a, frei = e => kippt(e.a) && (e.a.a === 'rasen' || !e.b?.nur), m = gleich ? (frei(x) && frei(y) ? [0] : []) : [0, 1].filter(k => frei(k ? y : x)), g = !!m.length && (l.g === undefined ? gleich : !!l.g), o = { g, gleich, m, len: Math.max(.1, dist(x.q, y.q)) }; if(!g) return o; if(gleich){ const q = abBereich(x, y.q, E), e = abBereich(y, x.q, E); return { ...o, s: 0, q, e, len: Math.max(.1, dist(q, e)) }; }
  const bis = k => { const S = k ? y : x, T = k ? x : y, n = Math.max(2, Math.ceil(o.len / .05)); let e = S.q; for(let i = 1; i <= n; i++){ const q = [S.q[0] + (T.q[0] - S.q[0]) * i / n, S.q[1] + (T.q[1] - S.q[1]) * i / n]; if(flaecheBei(q) !== S.a) break; e = q; } return e; }, w = m.map(k => { const e = bis(k), q = abBereich(k ? y : x, e, E); return { k, e, q, len: Math.max(.1, dist(q, e)) }; }), z = w.find(c => c.k === l.n) || w.find(c => (c.k ? y : x).a.a === 'rasen') || w.sort((a, b) => b.len - a.len)[0]; return { ...o, s: z.k, q: z.q, e: z.e, len: z.len }; }
function neigungen(E){ NEI = {}; const C = {}, setz = (a, q, z, d, i) => { const c = C[a.id] ||= [], v = [z[0] - q[0], z[1] - q[1]], n = v[0] ** 2 + v[1] ** 2; if(n < .001) return; c.push({ v, d, n, i }); const N = NEI[a.id] ||= { q: [...q], g: [0, 0] }; let A = 0, B = 0, D = 0, r = 0, s = 0; for(const x of c){ A += x.v[0] ** 2 / x.n; B += x.v[0] * x.v[1] / x.n; D += x.v[1] ** 2 / x.n; r += x.v[0] * x.d / x.n; s += x.v[1] * x.d / x.n; } const det = A * D - B * B; N.g = det > .03 ? [(r * D - s * B) / det, (s * A - r * B) / det] : [c[0].v[0] * c[0].d / c[0].n, c[0].v[1] * c[0].d / c[0].n]; };
  LART.forEach((t, i) => { if(t.g && t.gleich && eben(E[2 * i].a)) setz(E[2 * i].a, E[2 * i].q, t.e, Z.L[i].d, i); });
  LART.forEach((t, i) => { if(!t.g || t.gleich) return; const S = E[2 * i + t.s], T = E[2 * i + 1 - t.s]; if(eben(S.a)) setz(S.a, S.q, t.e, (t.s ? -1 : 1) * Z.L[i].d + (T.lok ? 0 : neigH(T.a, t.e) - neigH(T.a, T.q)), i); });
  for(const id in C) for(const c of C[id]) if(Math.abs(NEI[id].g[0] * c.v[0] + NEI[id].g[1] * c.v[1] - c.d) > 1) streit.add('L' + c.i); }
function rechne(){
  const E = []; Z.L.forEach((l, i) => [0, 1].forEach(k => E.push({ L: i, k, q: l.p[k], b: l.b?.[k] }))); Z.K.forEach((k, i) => E.push({ K: i, q: k.p, b: k.b }));
  E.forEach(e => { e.a = flaecheBei(e.q); e.lok = !eben(e.a) || !!e.b?.nur; });
  LART = Z.L.map((l, i) => pfeilArt(l, E[2 * i], E[2 * i + 1], E)); LART.forEach((t, i) => { const l = Z.L[i]; if(t.g && l.pr != null) l.d = Math.round(l.pr * t.len * 10) / 10; });
  // Sprung innerhalb einer ebenen Fläche: das zweite Ende gilt nur für seinen Bereich
  Z.L.forEach((l, i) => { const [x, y] = [E[2 * i], E[2 * i + 1]]; if(!LART[i].g && !x.lok && !y.lok && x.a === y.a) y.lok = true; });
  const lok = E.filter(e => e.lok); lok.forEach((e, i) => e.w = i); const wz = i => lok[i].w === i ? i : (lok[i].w = wz(lok[i].w));
  lok.forEach((e, i) => lok.forEach((f, j) => { if(j > i && e.a === f.a && !(e.L !== undefined && e.L === f.L) && (imBereich(e.q, f.q, f.b) || imBereich(f.q, e.q, e.b))) lok[wz(j)].w = wz(i); }));
  E.forEach(e => e.n = e.lok ? 'G' + wz(lok.indexOf(e)) : 'F' + e.a.id);
  HK = {}; streit = new Set(); neigungen(E); E.forEach(e => e.o = e.lok ? 0 : neigH(e.a, e.q)); const kE = E.filter(e => e.K !== undefined); kE.forEach(e => { const h = Z.K[e.K].h - e.o; if(e.n in HK && Math.abs(HK[e.n] - h) > .5) streit.add('K' + e.K); else HK[e.n] = h; });
  const offen = new Set(Z.L.map((_, i) => i));
  for(;;){ let g = null; for(const ei of [1, 0]){ for(const i of offen){ if(!!Z.L[i].eigen === !!ei && ((E[2 * i].n in HK) !== (E[2 * i + 1].n in HK))){ g = i; break; } } if(g !== null) break; } if(g === null) break; offen.delete(g); const a = E[2 * g].n, b = E[2 * g + 1].n, d = Z.L[g].d + E[2 * g].o - E[2 * g + 1].o; a in HK ? HK[b] = HK[a] + d : HK[a] = HK[b] - d; }
  offen.forEach(i => { const a = E[2 * i].n, b = E[2 * i + 1].n; if(a in HK && b in HK && Math.abs(HK[b] + E[2 * i + 1].o - HK[a] - E[2 * i].o - Z.L[i].d) > 1) streit.add('L' + i); });
  HL = Z.L.map((_, i) => [E[2 * i], E[2 * i + 1]]); HP = lok; HN = kE.map(e => e.n); RANDH = {};
  // Gefälle auf Rasen: Stützpunkte dem Pfeil entlang
  LART.forEach((t, i) => { if(!t.g) return; const S = E[2 * i + t.s], T = E[2 * i + 1 - t.s]; if(eben(S.a) || !(S.n in HK) || !(T.n in HK)) return; const h0 = HK[S.n], h1 = HK[T.n] + (T.lok ? 0 : neigH(T.a, t.e)), n = Math.min(200, Math.ceil(t.len / .3)); for(let j = 0; j <= n; j++){ if(t.gleich && j === n) break; const q = [t.q[0] + (t.e[0] - t.q[0]) * j / n, t.q[1] + (t.e[1] - t.q[1]) * j / n], k = 'V' + i + '_' + j; if(flaecheBei(q) !== S.a) continue; HK[k] = h0 + (h1 - h0) * j / n; lok.push({ q, a: S.a, n: k, lok: true }); } });
  // Lage des amtlichen Geländes zu ±0: mittlerer Wert über alle bekannten Höhen, Bestand im Freien zählt doppelt (unter Gebäuden ist das Gelände nur geschätzt)
  if(GEL){ const r = E.filter(e => e.n in HK).map(e => ({ b: !e.a || (e.a.best && e.a.a !== 'bau'), v: GEL.m(e.q) * 100 - HK[e.n] - e.o })).filter(e => Number.isFinite(e.v)), n = r.flatMap(e => e.b ? [e.v, e.v] : [e.v]).sort((a, b) => a - b); GEL.off = n.length ? n[n.length >> 1] : null; }
}
// Gelände: amtliches Höhenmodell (swissALTI3D), korrigiert um die eingetragenen Höhen; an ebene Flächen läuft es als Böschung an
let GEL = null, RANDH = {}, HN = [];
const gelRel = q => { if(GEL?.off == null) return null; const h = GEL.m(q); return Number.isFinite(h) ? h * 100 - GEL.off : null; };
function randVon(a){ return RANDH[a.id] ||= (() => { const o = []; Z.F.forEach(f => { if(!eben(f) || f.lin || f.a === 'bau' || f.tritte || f.corten || !(('F' + f.id) in HK)) return; rand(poly(f), .4, .06, q => { if(flaecheBei(q) === a) o.push([q[0], q[1], HK['F' + f.id] + neigH(f, q)]); }); }); return o; })(); }
function gelaendeBei(q, a, l){ let s = 0, g = 0, v = gelRel(q); const R = randVon(a); if(v === null){ if(!l.length && !R.length) return null; for(const e of l){ const w = 1 / Math.max(.1, dist(q, e.q)) ** 2; s += HK[e.n] * w; g += w; } for(const e of R){ const w = .4 / Math.max(.1, dist(q, e)) ** 2; s += e[2] * w; g += w; } return s / g; }
  g = 1 / 36; for(const e of l){ const b = BER(e.b), r = e.gr ??= gelRel(e.q), w = 1 / Math.max(.1, dist(q, e.q) - (b ? Math.min(b.rx, b.ry) : 0)) ** 2; if(r === null) continue; s += (HK[e.n] - r) * w; g += w; } v += s / g;
  let best = 0, dv = 0; for(const e of R){ const d = e[2] - v, k = 1 - dist(q, e) / (Math.abs(d) * .015 + .25); if(k > best){ best = k; dv = d * Math.min(1, k * 1.15); } } return v + dv; }
async function ladeGelaende(plan){ GEL = null; const t = G?.zuLv; if(!t || !G.parzelle?.length) return; try { const b = bb(G.parzelle), lv = q => [t[0] * q[0] + t[1] * q[1] + t[2], t[3] * q[0] + t[4] * q[1] + t[5]], e = bb([[b.x0 - 4, b.y0 - 4], [b.x1 + 4, b.y0 - 4], [b.x1 + 4, b.y1 + 4], [b.x0 - 4, b.y1 + 4]].map(lv)); await KGK.laden(); const boden = await KGK.hoehenGitter(e.x0, e.y0, e.x1, e.y1), zeig = () => { rechne(); planGeaendert(); alles(); }; let dach = null; if(PLAN !== plan) return;
    GEL = { jahr: boden.jahr, off: null, m: q => boden.hoehe(...lv(q)), dach: f => { if(!dach || GEL.off == null) return null; const p = poly(f), c = bb(p), l = []; for(let x = c.x0 + .5; x < c.x1; x += .7) for(let y = c.y0 + .5; y < c.y1; y += .7) if(drin(p, x, y)){ const h = dach.hoehe(...lv([x, y])); if(Number.isFinite(h)) l.push(h); } l.sort((a, b) => a - b); return l.length ? l[Math.floor(l.length * .6)] * 100 - GEL.off : null; } }; zeig(); dach = await KGK.hoehenGitter(e.x0, e.y0, e.x1, e.y1, 'swisssurface3d-raster').catch(() => null); if(PLAN === plan && dach) zeig(); } catch(e){ console.warn('Gelände', e); } }

function hoeheBei(q, a = flaecheBei(q)){ const l = HP.filter(e => e.a === a && e.n in HK), t = l.find(e => imBereich(q, e.q, e.b)); if(t) return HK[t.n]; if(eben(a) && 'F' + a.id in HK) return HK['F' + a.id] + neigH(a, q); if(a?.a === 'rasen') return gelaendeBei(q, a, l); if(!l.length) return null;
  let s = 0, g = 0; for(const e of l){ const r = BER(e.b), d = Math.max(.1, dist(q, e.q) - (r ? Math.min(r.rx, r.ry) : 0)), w = 1 / d / d; s += HK[e.n] * w; g += w; } return s / g; }
// amtliche Höhe (swisstopo) an zwei Punkten → Vorschlag für den Unterschied in cm, auf 5 cm gerundet
async function amtlich(...qs){ const t = G?.zuLv; if(!t) return null; try { const h = await Promise.all(qs.map(async q => Number((await (await fetch(`https://api3.geo.admin.ch/rest/services/height?easting=${(t[0] * q[0] + t[1] * q[1] + t[2]).toFixed(2)}&northing=${(t[3] * q[0] + t[4] * q[1] + t[5]).toFixed(2)}&sr=2056`)).json()).height))); return h.every(Number.isFinite) ? h : null; } catch(_){ return null; } }

// Höhe einer Fläche direkt setzen (im 3D oder rechts): die Unterschiede zu den Nachbarn passen sich an, alle anderen Flächen bleiben, wo sie sind
function setzeHoehe(f, h, q){ const vor = stand(); if(!hoeheSetzen(f, h, f.a === 'rasen' ? q : undefined)){ toast('Diese Fläche ist ganz verdeckt.'); return; } if(stand() !== vor){ merken(vor); nach(); } }
function hoeheSetzen(f, h, q){ const n = 'F' + f.id, alt = f.a === 'rasen' || !(n in HK) ? undefined : HK[n] + neigH(f, q || f.t || mitte(f)); if(alt === undefined){ const p = q && flaecheBei(q) === f ? q : platzAuf(f); if(!p) return false; if(f.a === 'rasen'){ const k = Z.K.find(k => dist(k.p, p) < .4 && flaecheBei(k.p) === f); if(k){ k.h = h; k.eigen = 1; return true; } } Z.K.push({ id: Date.now().toString(36), p: [...p], b: null, h, eigen: 1 }); return true; }
  const dv = h - alt; if(!dv) return true; HL.forEach(([a, b], i) => { if((a.n === n) === (b.n === n)) return; Z.L[i].d = Math.round(Z.L[i].d + (b.n === n ? dv : -dv)); delete Z.L[i].pr; Z.L[i].eigen = 1; }); Z.K.forEach((k, i) => { if(HN[i] === n){ k.h = Math.round(k.h + dv); k.eigen = 1; } }); return true; }
function platzAuf(f){ if(f.t && flaecheBei(f.t) === f) return f.t; const b = bb(poly(f)); for(let i = 1; i < 20; i++) for(let j = 1; j < 20; j++){ const q = [b.x0 + (b.x1 - b.x0) * j / 20, b.y0 + (b.y1 - b.y0) * i / 20]; if(flaecheBei(q) === f) return q; } return null; }

// Pfeil auf Gefälle stellen; Haus, Becken, Treppe und Mauer bleiben waagrecht
function gefaelleAn(i){ const l = Z.L[i], E = HL[i], ok = E.map(e => kippt(e.a)); if(E[0].a === E[1].a ? !ok[0] : !ok[0] && !ok[1]) return false; E.forEach((e, k) => { if(ok[k] && eben(e.a) && l.b?.[k]) l.b[k] = null; }); l.g = 1; return true; }
// Punkte, die im Bereich eines Pfeilendes liegen, wandern mit ihm mit (ausser mit Schloss)
const enden = () => [...Z.L.flatMap((o, i) => o.p.map((q, k) => ({ t: 'L', i, k, o, q, b: BER(o.b?.[k]), fix: !!o.fix?.[k] }))), ...Z.K.map((o, i) => ({ t: 'K', i, k: 0, o, q: o.p, b: BER(o.b), fix: !!o.fix }))];
const drinnen = (x, e) => (x.o !== e.o) && !!e.b && imBereich(x.q, e.q, e.b) && flaecheBei(x.q) === flaecheBei(e.q);
function mitglieder(t, i, k){ const l = enden(), von = l.filter(e => e.t === t && e.i === +i && (k === undefined || e.k === +k)); return l.filter(x => !x.fix && von.some(e => drinnen(x, e))); }
const haengt = (t, i, k) => { const l = enden(), x = l.find(e => e.t === t && e.i === +i && e.k === +(k || 0)); return !!x && l.some(e => drinnen(x, e)); };

// ===== Schritte und Speichern =====
let ALT = [], VOR = [], gesichert = '', spT = null;
const stand = () => JSON.stringify(Z);
function merken(s = stand()){ if(FR.vor) frUebernehmen(true); ALT.push(s); if(ALT.length > 80) ALT.shift(); VOR = []; }
function nach(){ messen(); rechne(); planGeaendert(); alles(); sichernBald(); }
function schritt(von, zu){ if(FR.vor) return frVerwerfen(); if(!von.length) return; einZu(); zu.push(stand()); Z = JSON.parse(von.pop()); sel = null; if(wahl && !fl(wahl)) wahl = null; einZu(); nach(); wolkenZeigen(); }
function sichernBald(){ if(FR.vor || stand() === gesichert) return; $('speicher').textContent = 'speichert …'; clearTimeout(spT); spT = setTimeout(() => sichern(), 900); }
async function sichern(sofort){ clearTimeout(spT); if(!PLAN || FR.vor || stand() === gesichert) return; if(LESEN) return sichernFotos(); const plan = PLAN; if(!sofort){ try { await fotosHolen(); } catch(_){} if(PLAN !== plan || FR.vor) return; } const s = stand(); if(s === gesichert) return; const { data, error } = await sb.from('pruef_plan').update({ daten: Z, geaendert_am: new Date().toISOString() }).eq('id', PLAN.id).select('id');
  if(error || !data?.length){ $('speicher').textContent = 'nicht gespeichert'; return fehler(error || 'Keine Berechtigung', 'Speichern'); } gesichert = s; $('speicher').textContent = stand() === s ? 'gespeichert' : ''; }
addEventListener('beforeunload', e => { if(PLAN && !FR.vor && stand() !== gesichert){ sichern(true); e.preventDefault(); e.returnValue = ''; } });

// ===== Masse =====
const naechst = (q, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return [a[0] + d[0] * t, a[1] + d[1] * t]; };
function kuerzest(A, B, offenB){ let best = null; const nb = offenB ? B.length - 1 : B.length, pr = (p, q) => { const d = dist(p, q); if(!best || d < best.d - .0005) best = { a: p, b: q, d }; };
  for(const p of A) for(let i = 0; i < nb; i++) pr(p, naechst(p, B[i], B[(i + 1) % B.length])); for(const q of B) for(let i = 0; i < A.length; i++) pr(naechst(q, A[i], A[(i + 1) % A.length]), q); return best; }
const ZIEL = f => f.lin || f.corten || ['bau', 'wasser', 'holz', 'platten'].includes(f.a);
function masse(f){ const o = [], l = pt(f), n = f.lin ? l.length - 1 : l.length;
  for(let i = 0; i < n; i++){ const a = l[i], b = l[(i + 1) % l.length], d = dist(a, b); if(d >= .3) o.push({ k: `${f.id}|k${i}`, art: 'kante', a, b, v: d, n: 'Seite ' + (i + 1) }); }
  if(f.lin){ const w = versatz(l, breit(f)), i = l.length > 3 ? 1 : 0, z = (p, q) => [p[0] + (q[0] - p[0]) * .35, p[1] + (q[1] - p[1]) * .35]; o.push({ k: f.id + '|d', art: 'dicke', a: z(l[i], l[i + 1]), b: z(w[i], w[i + 1]), v: f.d / 100, n: 'Mauerdicke' }); }
  const PO = poly(f), ab = [], pz = G?.parzelle || [];
  pz.forEach((a, i) => ab.push({ z: 'g' + i, n: 'bis ' + (G.namen?.[i] || 'Grenze ' + (i + 1)), s: kuerzest(PO, [a, pz[(i + 1) % pz.length]], true), g: 1 }));
  Z.F.forEach(x => { if(x === f || !ZIEL(x)) return; const w = x.lin && versatz(x.lin, breit(x)), teile = x.lin ? x.lin.slice(1).map((q, i) => [x.lin[i], q, w[i + 1], w[i]]) : [poly(x)];
    teile.forEach((T, ti) => { const zid = x.id + (x.lin ? '.' + ti : ''), k = kuerzest(PO, T), eck = (q, p) => p.some(r => dist(q, r) < .02), sch = Math.min(Math.abs(k.a[0] - k.b[0]), Math.abs(k.a[1] - k.b[1])) > .17 && eck(k.a, PO) && eck(k.b, T); let quer = sch;
      for(let t = .05; t < 1 && !quer; t += .05){ const q = [k.a[0] + (k.b[0] - k.a[0]) * t, k.a[1] + (k.b[1] - k.a[1]) * t]; quer = Z.F.some(y => y !== f && y !== x && (y.lin || y.a === 'bau' || y.a === 'wasser') && drin(poly(y), ...q)); }
      if(!quer || Z.fest.includes(`${f.id}|a${zid}`)) ab.push({ z: zid, n: 'bis ' + x.n + (x.lin && x.lin.length > 2 ? ' ' + (x.ln?.[ti] || 'Teil ' + (ti + 1)) : ''), s: k, bau: x.a === 'bau' }); }); });
  const s = ab.filter(x => x.s.d >= .08 && x.s.d < 14).sort((a, b) => a.s.d - b.s.d), nah = s.filter(x => !x.g), nimm = new Set([...s.filter(x => x.g).slice(0, 3), ...nah.slice(0, 4), ...nah.filter(x => x.bau).slice(0, 1)]);
  s.forEach(x => { const k = `${f.id}|a${x.z}`; if(nimm.has(x) || Z.fest.includes(k)) o.push({ k, art: 'abstand', a: x.s.a, b: x.s.b, v: x.s.d, n: x.n }); }); return o; }
function massSvg(f, m, fest){ let a = P(m.a), b = P(m.b), s = ''; const c = fest ? '#323E4E' : '#6E7F93', d = dist(a, b) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; let n = [-u[1], u[0]];
  if(m.art === 'kante'){ const mi = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2]; if(drin(poly(f), mi[0] + n[0] * .05, mi[1] + n[1] * .05)) n = [-n[0], -n[1]]; s += `<path d="M${a[0] + n[0] * 2} ${a[1] + n[1] * 2}l${n[0] * 13} ${n[1] * 13}M${b[0] + n[0] * 2} ${b[1] + n[1] * 2}l${n[0] * 13} ${n[1] * 13}" stroke="${c}" stroke-width=".7"/>`; a = [a[0] + n[0] * 12, a[1] + n[1] * 12]; b = [b[0] + n[0] * 12, b[1] + n[1] * 12]; }
  const tk = p => `M${p[0] - (u[0] - n[0]) * 3} ${p[1] - (u[1] - n[1]) * 3}L${p[0] + (u[0] - n[0]) * 3} ${p[1] + (u[1] - n[1]) * 3}`;
  s += `<path d="M${a}L${b}${tk(a)}${tk(b)}" stroke="${c}" stroke-width="${fest ? 1.3 : 1}" ${fest || m.art !== 'abstand' ? '' : 'stroke-dasharray="4 3"'} fill="none"/>`;
  let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, w = Math.atan2(u[1], u[0]) * 57.2958; if(w > 90.5 || w < -89.5) w += 180; if(d < 34){ const k = m.art === 'dicke' ? -17 : 11; mx += n[0] * k; my += n[1] * k; w = 0; }
  return `<g data-m="${m.k}">${s}<path d="M${a}L${b}" stroke="transparent" stroke-width="12"/><g transform="translate(${mx} ${my}) rotate(${w})"><rect x="-15" y="-7" width="30" height="14" rx="3" fill="#fff" fill-opacity=".93" stroke="${fest ? 'none' : c}" stroke-width=".6"/><text text-anchor="middle" y="4" font-size="11" font-weight="${fest ? 700 : 400}" fill="${c}">${mm(m.v)}</text></g></g>`; }
function setzeMass(k, v){ const f = fl(k.split('|')[0]), m = f && masse(f).find(q => q.k === k); if(!m || !(v > 0) || v > 80){ toast('Bitte ein Mass in Metern eingeben, zum Beispiel 3.20.'); return seite(); } if(Math.abs(v - m.v) < .005) return;
  if(m.art === 'dicke' && v > 2){ toast('Die Mauerdicke bitte in Metern eingeben, zum Beispiel 0.25.'); return seite(); }
  if(f.best && m.art !== 'dicke'){ toast('Bestand kommt aus der Vermessung und bleibt fix.'); return seite(); }
  merken(); if(m.art === 'dicke'){ f.d = Math.round(v * 100); f.dok = 1; }
  else { const l = pt(f), d = dist(m.a, m.b) || 1, u = [(m.b[0] - m.a[0]) / d, (m.b[1] - m.a[1]) / d];
    if(m.art === 'kante'){ const dl = v - d, gr = m.b[0] * u[0] + m.b[1] * u[1] - d * .5; l.filter(q => q[0] * u[0] + q[1] * u[1] > gr).forEach(q => { q[0] += u[0] * dl; q[1] += u[1] * dl; }); }
    else { const dl = d - v; mitnehmen(f, [u[0] * dl, u[1] * dl]); } }
  if(!Z.fest.includes(k)) Z.fest.push(k); nach(); }
// Element verschieben: Pfeilenden, die darauf liegen, gehen mit
function mitnehmen(f, v){ const enden = [...Z.L.flatMap(l => l.p), ...Z.K.map(k => k.p)].filter(q => flaecheBei(q) === f); [...pt(f), ...(f.t ? [f.t] : []), ...(f.hz ? [f.hz] : []), ...enden].forEach(q => { q[0] += v[0]; q[1] += v[1]; }); }

