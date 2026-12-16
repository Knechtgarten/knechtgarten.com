// Mail «Offerte nachfassen»: Standardtexte und Textbau – genutzt von Pendenzen (Fenster) und Einstellungen › Mailvorlagen.
// Gespeichert in app_einstellung «nachfass_mail» { sie: {…}, du: {…} }. Platzhalter: {wann} {offerte} {kontakt} {angebot} {satz}
window.KGNachfassen = (() => {
  const STD = {
    sie: { betreff: 'Kurze Nachfrage zu unserer Offerte',
      text: '{wann} habe ich Ihnen {offerte} geschickt. {kontakt}\n\nGerne frage ich nach, ob noch etwas unklar ist. {angebot}\n\n{satz}\n\nIch freue mich auf Ihre Rückmeldung.\n\nFreundliche Grüsse',
      variante: 'Falls etwas nicht ganz passt, arbeite ich gerne eine Variante aus oder passe die Offerte Ihrem Budget an.',
      telefon: 'Wenn Sie möchten, können wir auch kurz telefonieren.',
      ort: 'Gerne komme ich auch nochmals vorbei, dann besprechen wir alles direkt im Garten.' },
    du: { betreff: 'Kurze Nachfrage zu unserer Offerte',
      text: '{wann} habe ich dir {offerte} geschickt. {kontakt}\n\nGerne frage ich nach, ob noch etwas unklar ist. {angebot}\n\n{satz}\n\nIch freue mich auf deine Rückmeldung.\n\nFreundliche Grüsse',
      variante: 'Falls etwas nicht ganz passt, arbeite ich gerne eine Variante aus oder passe die Offerte deinem Budget an.',
      telefon: 'Wenn du möchtest, können wir auch kurz telefonieren.',
      ort: 'Gerne komme ich auch nochmals vorbei, dann besprechen wir alles direkt im Garten.' } };
  const lies = wert => { let w = {}; try { w = JSON.parse(wert || '{}') || {}; } catch(_){} return { sie: { ...STD.sie, ...w.sie }, du: { ...STD.du, ...w.du } }; };
  const tag = iso => new Date(iso + 'T12:00:00');
  const datum = iso => { const d = tag(iso); return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const WO = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
  // Satzanfang: «Vor drei Wochen», nach mehr als sechs Wochen das Datum
  function wann(iso){ if(!iso) return 'Vor einiger Zeit'; const t = Math.round((Date.now() - tag(iso)) / 864e5), w = Math.round(t / 7);
    return t < 1 ? 'Heute' : t < 11 ? 'Vor ein paar Tagen' : w <= 6 ? `Vor ${WO[Math.max(2, w)]} Wochen` : 'Am ' + datum(iso); }
  const KON = { mail: 'hatten wir noch per Mail Kontakt.', telefon: 'haben wir noch telefoniert.', treffen: 'haben wir uns noch getroffen.' };
  // Paar, per Du: dir → euch, deine → eure …
  const mehrzahl = s => s.replace(/\bdu möchtest\b/g, 'ihr möchtet').replace(/\b(dir|dich)\b/g, 'euch').replace(/\bdein(e[mnrs]?)\b/g, 'eur$1').replace(/\bdein\b/g, 'euer');
  // o: { du, paar, seit, thema, kontakt: ''|mail|telefon|treffen, kontaktAm, angebot: [variante|telefon|ort], satz }
  function text(T, o){
    const t = T[o.du ? 'du' : 'sie'], w = { wann: wann(o.seit), offerte: o.thema ? `die Offerte «${o.thema}»` : 'die Offerte',
      kontakt: KON[o.kontakt] ? (o.kontaktAm ? 'Am ' + datum(o.kontaktAm) : 'Seither') + ' ' + KON[o.kontakt] : '',
      angebot: (o.angebot || []).map(k => t[k]).filter(Boolean).join(' '), satz: (o.satz || '').trim() };
    const r = t.text.replace(/\{(wann|offerte|kontakt|angebot|satz)\}/g, (_, k) => w[k]).replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return o.du && o.paar ? mehrzahl(r) : r;
  }
  return { STD, lies, text };
})();
