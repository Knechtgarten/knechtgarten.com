// Einsatzplaner – Platzierungs-Regel (2026-12-03, Entscheid Stefan: Variante C mit Drittel-Grenze)
// Eine Regel für Verschieben, Kopieren, Vorrat einplanen, Einfügen und Nachziehen langer Aufträge.
//
//  • Wochenende, Feiertag, Team-Anlass, Absenz und eigene Unterbrüche zählen nie als Arbeitstag (werden übersprungen).
//  • Der kürzere Eintrag hat Vorrang: ein längerer Balken fliesst um kürzere herum (wie um «Frei»),
//    ein kürzerer braucht eine echte Lücke. Gleich lange überspringen sich nicht.
//  • Höchstens ein Drittel der eigenen Arbeits-Halbtage darf übersprungen werden, sonst ist die Lücke zu kurz.
//  • Liegt der Start in einem längeren Eintrag (Wirt), wird hineingelegt: der Wirt fliesst später um den neuen herum.
//  • Nichts wird von selbst länger oder kürzer: die Zahl der Arbeits-Halbtage (n) bleibt immer gleich.
//
// Zeiten in Tagen (u), Halbtag k = [k/2, (k+1)/2). Alle Funktionen sind rein (kein DOM, keine Datenbank).
(function(){
  const EPS = 1e-6;
  const ueber = (o, a, z) => o.s < z - EPS && o.e > a + EPS;

  // b: { s, n (Arbeits-Halbtage), tage (Länge für den Vergleich, Standard n/2) }
  // andere: eigene Zeile ohne b: [{ s, e, tage, absenz }]
  // frei(k): Halbtag k ist gar kein Arbeits-Halbtag (Wochenende, Feiertag, Team-Anlass, eigener Unterbruch)
  // Rückgabe: { ok, s, e, segs, n, fehlt, skip, wirt, eKurz, nKurz, eVoll }
  //   ok = passt ganz · fehlt = Halbtage, die bis zum Hindernis fehlen · eKurz/nKurz = Ende/Halbtage beim Einkürzen
  //   eVoll = Ende, wenn man trotzdem hinlegt (über das Hindernis hinweg, nur frei/Absenz übersprungen)
  function platz(b, andere, frei){
    const N = Math.max(1, Math.round(b.n)), tageB = b.tage ?? N / 2, cap = Math.floor(N / 3 + EPS);
    let k = Math.floor(b.s * 2 + EPS);
    // Start: nur über Nicht-Arbeits-Halbtage und Absenzen hinweg. Liegt dort ein kürzerer Eintrag, wird er wie mittendrin
    // übersprungen (zählt zur Drittel-Grenze) – so springt der Balken nie weit weg von der Maus.
    for(let g = 0; g < 4000; g++, k++){
      if(frei(k)) continue;
      if(andere.some(o => o.absenz && ueber(o, k / 2, (k + 1) / 2))) continue;
      break;
    }
    const s = Math.max(b.s, k / 2);
    // Wirt: längerer Eintrag, in dem der Start liegt
    const wirt = andere.find(o => !o.absenz && o.tage > tageB + EPS && ueber(o, s, (k + 1) / 2)) || null;
    const segs = []; let c = 0, skip = 0, block = null;
    for(let g = 0; g < 4000 && c < N; g++, k++){
      const a = Math.max(s, k / 2), z = (k + 1) / 2;
      if(wirt && a >= wirt.e - EPS){ block = { s: wirt.e, o: wirt, wirtEnde: true }; break; }
      if(frei(k)) continue;
      const os = andere.filter(o => o !== wirt && ueber(o, a, z));
      if(os.some(o => o.absenz)) continue;
      if(os.length){
        const hart = os.find(o => !(o.tage < tageB - EPS));
        if(hart){ block = { s: hart.s, o: hart }; break; }
        if(++skip > cap){ block = { s: a, o: os[0], drittel: true }; break; }
        continue;
      }
      const L = segs[segs.length - 1]; if(L && Math.abs(L[1] - a) < EPS) L[1] = z; else segs.push([a, z]);
      c++;
    }
    const eKurz = segs.length ? segs[segs.length - 1][1] : s;
    if(c === N) return { ok: true, s, e: eKurz, segs, n: N, fehlt: 0, skip, wirt, eKurz, nKurz: N, eVoll: eKurz };
    // zu kurz: wie weit käme der Balken, wenn man ihn trotzdem hinlegt (nur frei und Absenzen übersprungen)?
    let kv = Math.floor(s * 2 + EPS), cv = 0, eVoll = s;
    for(let g = 0; g < 4000 && cv < N; g++, kv++){ if(frei(kv)) continue; const a = Math.max(s, kv / 2), z = (kv + 1) / 2;
      if(andere.some(o => o.absenz && ueber(o, a, z))) continue; cv++; eVoll = z; }
    return { ok: false, s, e: eVoll, segs, n: N, fehlt: N - c, skip, wirt, block, eKurz, nKurz: c, eVoll };
  }

  // Arbeits-Halbtage in [s, e) zählen (Ziehen am Rand): frei, Absenzen und kürzere Einträge zählen nicht.
  // konflikt = gleich langer oder längerer Eintrag, in dem der Balken nicht ganz drin liegt.
  function zaehlen(s, e, andere, frei){
    const k0 = Math.floor(s * 2 + EPS), k1 = Math.ceil(e * 2 - EPS) - 1, segs = [];
    const lang = e - s > 1 + EPS;
    const wirt = andere.find(o => !o.absenz && o.s <= s + EPS && o.e >= e - EPS && o.e - o.s > e - s + EPS) || null;
    const kand = [];
    for(let k = k0; k <= k1; k++){ const a = Math.max(s, k / 2), z = Math.min(e, (k + 1) / 2); if(z - a < EPS) continue; if(lang && frei(k)) continue; kand.push([k, a, z]); }
    let n0 = kand.length || 1; // eigene Länge grob (für den Vergleich «kürzer»)
    const konflikt = [];
    for(const [, a, z] of kand){
      const os = andere.filter(o => o !== wirt && ueber(o, a, z));
      if(os.some(o => o.absenz)) continue;
      if(os.length){ const hart = os.filter(o => !(o.tage < n0 / 2 - EPS) && !(o.s >= s - EPS && o.e <= e + EPS && o.e - o.s < e - s - EPS)); hart.forEach(o => { if(!konflikt.includes(o)) konflikt.push(o); }); continue; }
      const L = segs[segs.length - 1]; if(L && Math.abs(L[1] - a) < EPS) L[1] = z; else segs.push([a, z]);
    }
    return { n: segs.reduce((x, [a, z]) => x + Math.round((z - a) * 2 * 48) / 48, 0), segs, konflikt, wirt };
  }

  window.KGPlatz = { platz, zaehlen };
})();
