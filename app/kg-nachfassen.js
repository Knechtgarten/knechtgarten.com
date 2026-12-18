// Mail «Offerte nachfassen»: Standardtexte und Textbau – genutzt von Pendenzen (Fenster) und Einstellungen › Mailvorlagen.
// Gespeichert in app_einstellung «nachfass_mail» { sie: { betreff, text }, du: { … } }. Platzhalter: {wann} {kontakt}
window.KGNachfassen = (() => {
  const STD = {
    sie: { betreff: 'Haben Sie noch Fragen zur Offerte?',
      text: '{wann} durfte ich Ihnen die Offerte zu Ihrem Gartenprojekt zustellen. {kontakt}\nKonnten Sie die Offerte schon in Ruhe anschauen? Gerne beantworte ich Ihre Fragen dazu.\n\nFalls etwas noch nicht ganz passt, finden wir bestimmt eine Lösung. Ich passe die Offerte gerne an Ihre Wünsche an.\nSie erreichen mich am besten telefonisch oder per Mail.\n\nIch freue mich auf Ihre Rückmeldung.\n\nFreundliche Grüsse' },
    du: { betreff: 'Hast du noch Fragen zur Offerte?',
      text: '{wann} durfte ich dir die Offerte zu deinem Gartenprojekt zustellen. {kontakt}\nKonntest du die Offerte schon in Ruhe anschauen? Gerne beantworte ich deine Fragen dazu.\n\nFalls etwas noch nicht ganz passt, finden wir bestimmt eine Lösung. Ich passe die Offerte gerne an deine Wünsche an.\nDu erreichst mich am besten telefonisch oder per Mail.\n\nIch freue mich auf deine Rückmeldung.\n\nFreundliche Grüsse' } };
  const lies = wert => { let w = {}; try { w = JSON.parse(wert || '{}') || {}; } catch(_){} return { sie: { ...STD.sie, ...w.sie }, du: { ...STD.du, ...w.du } }; };
  const tag = iso => new Date(iso + 'T12:00:00');
  const datum = iso => { const d = tag(iso); return d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const WO = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
  // Satzanfang: «Vor drei Wochen», nach mehr als sechs Wochen das Datum
  function wann(iso){ if(!iso) return 'Vor einiger Zeit'; const t = Math.round((Date.now() - tag(iso)) / 864e5), w = Math.round(t / 7);
    return t < 1 ? 'Heute' : t < 11 ? 'Vor ein paar Tagen' : w <= 6 ? `Vor ${WO[Math.max(2, w)]} Wochen` : 'Am ' + datum(iso); }
  const KON = { mail: 'hatten wir noch per Mail Kontakt.', telefon: 'haben wir noch telefoniert.', treffen: 'haben wir uns noch getroffen.' };
  // Paar, per Du: dir → euch, deine → eure, hast du → habt ihr …
  const VERB = { hast: 'habt', konntest: 'konntet', kannst: 'könnt', möchtest: 'möchtet', willst: 'wollt', bist: 'seid', erreichst: 'erreicht' }, gross = (a, b) => a[0] === a[0].toUpperCase() ? b[0].toUpperCase() + b.slice(1) : b;
  const mehrzahl = s => s.replace(/(^|[^a-zäöüß])(hast|konntest|kannst|möchtest|willst|bist|erreichst) du\b/gi, (_, v, x) => v + gross(x, VERB[x.toLowerCase()]) + ' ihr')
    .replace(/\b(du) (hast|konntest|kannst|möchtest|willst|bist|erreichst)\b/gi, (_, d, x) => gross(d, 'ihr') + ' ' + VERB[x.toLowerCase()])
    .replace(/\b(dir|dich)\b/gi, x => gross(x, 'euch')).replace(/\bdein(e[mnrs]?)\b/gi, (x, e) => gross(x, 'eur' + e)).replace(/\bdein\b/gi, x => gross(x, 'euer'));
  // o: { du, paar, seit, kontakt: ''|mail|telefon|treffen, kontaktAm } → { betreff, text }
  function mail(T, o){
    const t = T[o.du ? 'du' : 'sie'], w = { wann: wann(o.seit), kontakt: KON[o.kontakt] ? (o.kontaktAm ? 'Am ' + datum(o.kontaktAm) : 'Seither') + ' ' + KON[o.kontakt] : '' };
    const r = t.text.replace(/\{(wann|kontakt)\}/g, (_, k) => w[k]).replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const z = o.du && o.paar ? mehrzahl : s => s;
    return { betreff: z(t.betreff), text: z(r) };
  }
  return { STD, lies, mail, mehrzahl };
})();
