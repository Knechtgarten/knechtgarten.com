// Abmessungen frei geschrieben lesen (2027-01-01), für «Pflanzen & Material» und «Pläne».
// KG.abmessung('Höhe 10–15, Länge 30–60 cm', 'mauer') → { h: [10, 15], l: [30, 60] }, alles in cm, immer [von, bis].
// h = Höhe (Mauer: Schichthöhe), l = Länge, b = Breite, d = Dicke, o = Durchmesser, k = Körnung. Ohne Worte gilt die übliche Reihenfolge der Gruppe.
window.KG = window.KG || {};
KG.abmessung = function(text, gruppe){ const t = String(text || ''), T = [], R = {}, W = [['h', /höhe|hoch|schicht/i], ['l', /läng|lang/i], ['b', /breit/i], ['d', /dick|stärke|stark/i], ['o', /ø|durchmesser/i]], wort = s => W.find(w => w[1].test(s))?.[0];
  for(const m of t.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:–|-|bis)\s*(\d+(?:[.,]\d+)?))?\s*(mm|cm|m(?![a-zäöü]))?/gi)) T.push({ a: +m[1].replace(',', '.'), b: +(m[2] || m[1]).replace(',', '.'), e: m[3]?.toLowerCase(), i: m.index, j: m.index + m[0].length });
  // «60 × 40, Dicke 30 mm»: ohne Einheit gilt mm nur, wenn die Zahlen gross genug sind
  const mm = gruppe === 'kies' || T.some(x => !x.e && x.a >= 150);
  for(let i = T.length - 2; i >= 0; i--) if(!T[i].e && (T[i + 1].e !== 'mm' || mm)) T[i].e = T[i + 1].e; T.forEach((x, i) => { x.e ||= (T[i - 1]?.e !== 'mm' || mm) && T[i - 1]?.e || (gruppe === 'kies' ? 'mm' : 'cm'); });
  const frei = []; T.forEach((x, i) => { const f = x.e === 'mm' ? .1 : x.e === 'm' ? 100 : 1, v = [Math.min(x.a, x.b) * f, Math.max(x.a, x.b) * f], tr = /[,;/×*\n]|\bx\b/i, w = wort(t.slice(T[i - 1]?.j || 0, x.i).split(tr).pop()) || wort(t.slice(x.j, T[i + 1]?.i ?? t.length).split(tr)[0]); if(!(v[1] > 0)) return; if(w && !R[w]) R[w] = v; else frei.push(v); });
  if(gruppe === 'kies') return { k: frei[0] || Object.values(R)[0] };
  if(gruppe === 'mauer' && !R.h && !R.l && frei.length === 2) frei.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  const folge = gruppe === 'mauer' ? (frei.length > 2 ? ['l', 'b', 'h'] : ['h', 'l', 'b']) : gruppe === 'belag' ? ['l', 'b', 'd'] : R.o ? ['h'] : ['l', 'b', 'h']; folge.filter(k => !R[k]).forEach((k, i) => { if(frei[i]) R[k] = frei[i]; });
  if(R.o && gruppe === 'belag'){ R.l ||= R.o; R.b ||= R.o; } return R; };
// Masse eines Materials; was in der gewählten Abmessung fehlt, kommt aus der ersten
KG.abmMaterial = (m, g) => { const a = KG.abmessung(m.groessen?.[0], m.gruppe), b = KG.abmessung(g, m.gruppe); for(const k in b) if(b[k]) a[k] = b[k]; return a; };
// Verlegemuster aus freiem Text
KG.muster = t => [['Halbverband', /halbverband/i], ['Drittelverband', /drittelverband/i], ['Freie Längen', /freien? längen/i], ['Römischer Verband', /römisch/i], ['Fischgrät', /fischgr/i], ['Polygonal', /polygonal/i], ['Kreuzfuge', /kreuzfuge/i]].find(m => m[1].test(t || ''))?.[0] || '';
