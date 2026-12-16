// Pflege: Standardwochen eines Kunden, gemeinsam für Pflegekarte, Einsatzplaner, Handy-Kalender und Pflege-Handy (2026-12-16).
// «Schloss» in der Pflegekarte: pflege_kunde_arbeit.woche_abw = { "38": { kw, titel, dauer_min, erfahrung_personen, plan_wert, allein, notiz } }
// – diese eine Standardwoche hat beim Kunden eigene Werte (auch eine andere KW). Zuständig, Pflegeslot und Turnus bleiben gemeinsam.
(function(){
  const FELDER = ['titel', 'dauer_min', 'erfahrung_personen', 'plan_wert', 'allein', 'notiz'];
  const abw = a => a && a.woche_abw && typeof a.woche_abw === 'object' ? a.woche_abw : {};
  // Wochen einer (aufgeteilten) Arbeit: eigene Woche oder Standardwochen ohne die beim Kunden entfernten
  const wochen = (a, std) => a.eigen_kws || (std && std.standard_kws || []).filter(k => !(a.kws_minus || []).includes(k));
  // Liste aufteilen: die Arbeit ohne ihre eigenen Wochen + je ein Eintrag pro eigener Woche (gleiche id, eigen_k = Standardwoche)
  function auf(liste, stdVon){
    const out = [];
    (liste || []).forEach(a => {
      const std = a.arbeit_id && !a.standard_aus && !a.eigen_k && !(a.fixe_tage || []).length ? stdVon(a.arbeit_id) : null;
      const ks = std ? Object.keys(abw(a)).map(Number).filter(k => (std.standard_kws || []).includes(k) && !(a.kws_minus || []).includes(k)) : [];
      if(!ks.length){ out.push(a); return; }
      out.push({ ...a, kws_minus: [...(a.kws_minus || []), ...ks] });
      ks.forEach(k => { const w = abw(a)[k], x = { ...a, titel: null, kws_minus: [], eigen_k: k, eigen_kws: [+w.kw || k] }; FELDER.forEach(f => { if(f in w) x[f] = w[f]; }); out.push(x); });
    });
    return out;
  }
  const name = (a, std) => std ? (a.eigen_k && a.titel) || std.name : a.titel;
  // EINE Notiz pro Termin (Stefan 2026-12-16): Notizen der Arbeiten + Ablauf der Standardarbeit + Notiz zum Kunden; mehrere Arbeiten mit Namen davor
  // liste = [{ name, notiz, ablauf }] (ablauf = Text oder Zeilen)
  function notiz(liste, kunde){
    const teile = (liste || []).map(a => { const ab = (Array.isArray(a.ablauf) ? a.ablauf : String(a.ablauf || '').split('\n')).map(s => s.trim()).filter(Boolean).map(s => '– ' + s).join('\n');
      return { n: a.name, t: [String(a.notiz || '').trim(), ab].filter(Boolean).join('\n') }; });
    const t = teile.filter(x => x.t).map(x => teile.length > 1 ? `${x.n}: ${x.t}` : x.t), k = String(kunde || '').trim();
    if(k) t.push('Kunde: ' + k);
    return t.join('\n\n');
  }
  window.KGPflege = { FELDER, abw, wochen, auf, name, notiz };
})();
