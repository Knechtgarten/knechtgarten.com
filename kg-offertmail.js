// Mails rund um die Offerte (2026-12-18): «Preisanfrage» an Lieferanten und «Offerte zustellen» an Kunden.
// Genutzt von Pendenzen (Fenster) und Einstellungen › Mailvorlagen. Gespeichert in app_einstellung:
//   preisanfrage_mail { vorgabe: [{ lieferant_id, titel }], sie: { betreff, text }, du: { … } }
//   offerte_mail      { sie: { betreff, text }, du: { … } }
//   ab_mail           { sie: { betreff, text }, du: { … } }  (2026-12-19, Pendenzen › Projekt › AB versendet; {nummer} {datum} {objekt})
//   termin_mail       { sie: { betreff, text }, du: { … } }  (2026-12-19, Pendenzen › Projekt › Vorarbeitertermin; {termine} {vorarbeiter} {objekt})
//   besichtigung_mail { sie, du }  (2026-12-22, Pendenzen › Liste «Offerten» › Brief-Icon), besprechung_mail { sie, du }  (Offerten-Board › Karte › Termin); beide {termine} {objekt}
//   unterlagen_mail   { sie: { betreff, text }, du: { … } }  (2026-12-22, Pendenzen › Projekt › Unterlagen senden; {unterlagen} {bemerkung} {objekt})
//   bestellung_mail   { sie, du, spezial: [{ lieferant_id, du, anrede, termin, betreff, text }] }  (2026-12-19, Pendenzen › Projekt › Material)
// Platzhalter: Preisanfrage {was} {material} {objekt}; Offerte {die Offerte} {Offerte} {offerte} {objekt};
//              Bestellung {artikel} {material} {kommission} {termin} {objekt} – Zeilen mit leerem {termin}/{kommission} fallen weg
window.KGOffertMail = (() => {
  const PA = {
    vorgabe: [],
    sie: { betreff: 'Preisanfrage {material} – Objekt {objekt}',
      text: 'Können Sie mir bitte Preis und Lieferzeit für folgendes Material mitteilen?\n\n{was}\n\nBesten Dank.\n\nFreundliche Grüsse' },
    du: { betreff: 'Preisanfrage {material} – Objekt {objekt}',
      text: 'Kannst du mir bitte Preis und Lieferzeit für folgendes Material angeben?\n\n{was}\n\nBesten Dank.\n\nFreundliche Grüsse' } };
  const OZ = {
    sie: { betreff: '{Offerte} {offerte}',
      text: 'Gerne sende ich Ihnen im Anhang {die Offerte} zu den besprochenen Gartenarbeiten. Dabei habe ich mich an unserem Austausch und den aktuell gewünschten Arbeiten orientiert.\n\nIch würde mich sehr freuen, diese Arbeiten für Sie ausführen zu können.\n\nSollten sich beim Durchsehen Fragen ergeben oder falls sich Wünsche ändern, sei es inhaltlich oder im Hinblick auf das Budget, passe ich {die Offerte} jederzeit gerne und kostenlos an.\n\nGerne bespreche ich offene Punkte auch telefonisch oder bei einem persönlichen Termin. Ebenso können wir einen Termin bei uns im Geschäft vereinbaren, um verschiedene Muster der Bauteile gemeinsam anzuschauen.\n\nIch freue mich auf Ihre Rückmeldung und stehe Ihnen gerne zur Verfügung.\n\nMeine Kontaktdaten finden Sie unten in der Signatur.\n\nFreundliche Grüsse' },
    du: { betreff: '{Offerte} {offerte}',
      text: 'Gerne sende ich dir im Anhang {die Offerte} zu den besprochenen Gartenarbeiten. Dabei habe ich mich an unserem Austausch und den aktuell gewünschten Arbeiten orientiert.\n\nIch würde mich sehr freuen, diese Arbeiten für dich ausführen zu können.\n\nSollten sich beim Durchsehen Fragen ergeben oder falls sich Wünsche ändern, sei es inhaltlich oder im Hinblick auf das Budget, passe ich {die Offerte} jederzeit gerne und kostenlos an.\n\nGerne bespreche ich offene Punkte auch telefonisch oder bei einem persönlichen Termin. Ebenso können wir einen Termin bei uns im Geschäft vereinbaren, um verschiedene Muster der Bauteile gemeinsam anzuschauen.\n\nIch freue mich auf deine Rückmeldung.\n\nMeine Kontaktdaten findest du unten in der Signatur.\n\nHerzliche Grüsse aus Heimenschwand' } };
  const AB = {
    sie: { betreff: 'Auftragsbestätigung {nummer}',
      text: 'Besten Dank für den Auftrag und das Vertrauen in unser Team.\n\nDer Form halber sende ich Ihnen die offizielle Auftragsbestätigung zu, damit alles klar geregelt und sauber dokumentiert ist und auch wir beide die entsprechende Sicherheit haben.\n\nBitte bestätigen Sie mir per E-Mail Ihr Einverständnis mit dem Auftrag gemäss beiliegender Auftragsbestätigung.\n\nDie Bestätigung kann anhand dieser Textvorlage erfolgen:\n\nGerne erteile ich den Auftrag gemäss Auftragsbestätigung Nr. {nummer} vom {datum} und bin mit den vereinbarten Leistungen und Bedingungen einverstanden.\n\nWenn etwas unklar ist oder Sie noch eine Frage haben, bin ich gerne per Mail oder Telefon erreichbar. Meine Kontaktangaben finden Sie unten in der Signatur.\n\nIch freue mich auf die Zusammenarbeit.\n\nFreundliche Grüsse' },
    du: { betreff: 'Auftragsbestätigung {nummer}',
      text: 'Besten Dank für den Auftrag und das Vertrauen in unser Team.\n\nDer Form halber sende ich dir die offizielle Auftragsbestätigung zu, damit alles klar geregelt und sauber dokumentiert ist und auch wir beide die entsprechende Sicherheit haben.\n\nBitte bestätige mir per E-Mail dein Einverständnis mit dem Auftrag gemäss beiliegender Auftragsbestätigung.\n\nDie Bestätigung kann anhand dieser Textvorlage erfolgen:\n\nGerne erteile ich den Auftrag gemäss Auftragsbestätigung Nr. {nummer} vom {datum} und bin mit den vereinbarten Leistungen und Bedingungen einverstanden.\n\nWenn etwas unklar ist oder noch Fragen offen sind, bin ich gerne per Mail oder Telefon erreichbar. Meine Kontaktangaben stehen unten in der Signatur.\n\nIch freue mich auf die Zusammenarbeit.\n\nHerzliche Grüsse aus Heimenschwand' } };
  const TV = {
    sie: { betreff: 'Terminvorschlag Besprechung vor Ort',
      text: 'Bald starten wir mit den Arbeiten in Ihrem Garten. Vorher möchte ich die Details gerne gemeinsam mit Ihnen vor Ort besprechen.\nMit dabei ist auch {vorarbeiter}, unser Vorarbeiter auf Ihrer Baustelle.\n\nVon meiner Seite sind folgende Termine möglich:\n\n{termine}\n\nTeilen Sie mir gerne mit, welcher Termin für Sie am besten passt. Sollte keiner der Vorschläge möglich sein, können Sie mir gerne einen Alternativtermin vorschlagen.\n\nIch freue mich auf Ihre Rückmeldung.\n\nHerzliche Grüsse aus Heimenschwand' },
    du: { betreff: 'Terminvorschlag Besprechung vor Ort',
      text: 'Bald starten wir mit den Arbeiten in deinem Garten. Vorher möchte ich die Details gerne gemeinsam mit dir vor Ort besprechen.\nMit dabei ist auch {vorarbeiter}, unser Vorarbeiter auf deiner Baustelle.\n\nVon meiner Seite sind folgende Termine möglich:\n\n{termine}\n\nSag mir gerne, welcher Termin für dich am besten passt. Sollte keiner der Vorschläge möglich sein, kannst du mir gerne einen anderen Termin vorschlagen.\n\nIch freue mich auf deine Rückmeldung.\n\nHerzliche Grüsse aus Heimenschwand' } };
  const wahl = { sie: 'Von meiner Seite sind folgende Termine möglich:\n\n{termine}\n\nTeilen Sie mir gerne mit, welcher Termin für Sie am besten passt. Sollte keiner der Vorschläge möglich sein, können Sie mir gerne einen Alternativtermin vorschlagen.\n\nIch freue mich auf Ihre Rückmeldung.\n\n',
    du: 'Von meiner Seite sind folgende Termine möglich:\n\n{termine}\n\nSag mir gerne, welcher Termin für dich am besten passt. Sollte keiner der Vorschläge möglich sein, kannst du mir gerne einen anderen Termin vorschlagen.\n\nIch freue mich auf deine Rückmeldung.\n\n' };
  const BT = { // Besichtigung vor Ort, bevor die Offerte geschrieben wird
    sie: { betreff: 'Terminvorschlag Besichtigung vor Ort',
      text: 'Vielen Dank für Ihre Anfrage und Ihr Interesse an unserer Arbeit.\n\nAm besten sehe ich mir die Situation direkt vor Ort an. So kann ich mir ein genaues Bild machen, Ihre Wünsche aufnehmen und die Situation vor Ort berücksichtigen.\n\n' + wahl.sie + 'Freundliche Grüsse' },
    du: { betreff: 'Terminvorschlag Besichtigung vor Ort',
      text: 'Vielen Dank für deine Anfrage und dein Interesse an unserer Arbeit.\n\nAm besten sehe ich mir die Situation direkt vor Ort an. So kann ich mir ein genaues Bild machen, deine Wünsche aufnehmen und die Situation vor Ort berücksichtigen.\n\n' + wahl.du + 'Herzliche Grüsse aus Heimenschwand' } };
  const BP = { // Besprechung einer zugestellten Offerte
    sie: { betreff: 'Terminvorschlag Besprechung der Offerte',
      text: 'Für die Besprechung der Offerte sende ich Ihnen gerne Terminvorschläge. So können wir alles gemeinsam anschauen und offene Fragen direkt klären.\n\n' + wahl.sie + 'Freundliche Grüsse' },
    du: { betreff: 'Terminvorschlag Besprechung der Offerte',
      text: 'Für die Besprechung der Offerte sende ich dir gerne Terminvorschläge. So können wir alles gemeinsam anschauen und offene Fragen direkt klären.\n\n' + wahl.du + 'Herzliche Grüsse aus Heimenschwand' } };
  // '2027-01-05T08:00' → «Dienstag, 5. Januar 2027, 08:00 Uhr»
  const terminText = x => { const [d, z] = String(x || '').split('T'); if(!d) return ''; const t = new Date(d + 'T12:00:00');
    return t.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (z ? ', ' + z.slice(0, 5) + ' Uhr' : ''); };
  const UL = {
    sie: { betreff: 'Unterlagen zu Ihrem Garten',
      text: 'Im Anhang sende ich Ihnen folgende Unterlagen:\n\n{unterlagen}\n\n{bemerkung}\n\nFalls Sie dazu Fragen haben, melden Sie sich gerne bei mir.\n\nHerzliche Grüsse aus Heimenschwand' },
    du: { betreff: 'Unterlagen zu deinem Garten',
      text: 'Im Anhang sende ich dir folgende Unterlagen:\n\n{unterlagen}\n\n{bemerkung}\n\nFalls du dazu Fragen hast, melde dich gerne bei mir.\n\nHerzliche Grüsse aus Heimenschwand' } };
  const BS = {
    spezial: [],
    sie: { betreff: 'Bestellung {material} – Objekt {objekt}',
      text: 'Gerne bestelle ich folgende Artikel:\n\n{artikel}\n\nKommission: {kommission}\nLieferung bitte {termin}\n\nBei Fragen erreichen Sie mich gerne telefonisch oder per Mail.\n\nDie Rechnung senden Sie bitte an buchhaltung@knechtgarten.ch\n\nBesten Dank.\n\nFreundliche Grüsse' },
    du: { betreff: 'Bestellung {material} – Objekt {objekt}',
      text: 'Hier eine Bestellung:\n\n{artikel}\n\nKommission: {kommission}\nLieferung gerne {termin}\n\nDie Rechnung bitte an buchhaltung@knechtgarten.ch\n\nBesten Dank.\n\nFreundliche Grüsse' } };
  const json = w => { try { return JSON.parse(w || '{}') || {}; } catch(_){ return {}; } };
  const lies = (wert, STD) => { const w = json(wert); return { ...STD, ...w, sie: { ...STD.sie, ...w.sie }, du: { ...STD.du, ...w.du } }; };
  const sauber = s => s.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const fuellen = (s, v) => sauber(String(s || '').replace(/\{([^{}]+)\}/g, (x, k) => k in v ? v[k] : x));
  // o: { du, was, objekt } → { betreff, text }
  function preisanfrage(T, o){ const t = T[o.du ? 'du' : 'sie'], was = String(o.was || '').trim();
    const v = { was, material: was.split('\n')[0].replace(/^[-–•\s]+/, '').slice(0, 60).trim(), objekt: o.objekt || '' };
    return { betreff: fuellen(t.betreff, v).replace(/\s+–\s+Objekt\s*$/, ''), text: fuellen(t.text, v) }; }
  // o: { du, paar, titel: [Titel der Offerten], objekt } → { betreff, text }
  function offerte(T, o){ const t = T[o.du ? 'du' : 'sie'], n = (o.titel || []).length, mehr = n > 1;
    const v = { 'die Offerte': mehr ? 'die Offerten' : 'die Offerte', 'Die Offerte': mehr ? 'Die Offerten' : 'Die Offerte', Offerte: mehr ? 'Offerten' : 'Offerte',
      offerte: (o.titel || []).filter(Boolean).join(' / ') || o.objekt || 'Gartenarbeiten', objekt: o.objekt || '' };
    const z = o.du && o.paar && window.KGNachfassen?.mehrzahl ? KGNachfassen.mehrzahl : s => s;
    return { betreff: z(fuellen(t.betreff, v)), text: z(fuellen(t.text, v)) }; }
  // Eigener Text für diesen Lieferanten (z. B. Baumschule Däpp) oder null
  const bsSpezial = (T, lfId) => (T.spezial || []).find(x => x.lieferant_id && x.lieferant_id === lfId) || null;
  // o: { du, lieferant_id, artikel: ['Text', …], kommission, termin, objekt } → { betreff, text }
  function bestellung(T, o){ const sp = bsSpezial(T, o.lieferant_id), t = sp && sp.text ? sp : T[o.du ? 'du' : 'sie'];
    const art = (o.artikel || []).map(a => String(a).trim()).filter(Boolean);
    const v = { artikel: art.map(a => '– ' + a.replace(/^[-–•\s]+/, '')).join('\n'), material: art.length === 1 ? art[0].replace(/\s*\([^)]*\)\s*$/, '').slice(0, 60) : 'Material',
      kommission: String(o.kommission || '').trim(), termin: String(o.termin || '').trim(), objekt: o.objekt || '' };
    const weg = s => String(s || '').split('\n').filter(z => !(/\{termin\}/.test(z) && !v.termin) && !(/\{kommission\}/.test(z) && !v.kommission)).join('\n');
    return { betreff: fuellen(t.betreff || T.sie.betreff, v).replace(/\s+–\s+Objekt\s*$/, ''), text: fuellen(weg(t.text), v) }; }
  // o: { du, paar, nummern: ['AB-…'], daten: ['2026-12-19'], objekt } → { betreff, text }
  function ab(T, o){ const t = T[o.du ? 'du' : 'sie'], ch = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('de-CH') : '';
    const v = { nummer: (o.nummern || []).filter(Boolean).join(' / ') || '[Nr.]', datum: [...new Set((o.daten || []).map(ch).filter(Boolean))].join(' / ') || '[Datum]', objekt: o.objekt || '' };
    const z = o.du && o.paar && window.KGNachfassen?.mehrzahl ? s => KGNachfassen.mehrzahl(s).replace(/\bbestätige\b/g, 'bestätigt') : s => s;
    const pz = s => o.paar ? s.replace(/\bauch wir beide\b/g, 'auch wir alle').replace(/Gerne erteile ich den Auftrag(.*?) und bin mit/g, 'Gerne erteilen wir den Auftrag$1 und sind mit') : s;
    return { betreff: z(fuellen(t.betreff, v)), text: pz(z(fuellen(t.text, v))) }; }
  // o: { du, paar, termine: ['2027-01-05T08:00', …], vorarbeiter, objekt } → { betreff, text }; Zeilen mit leerem {vorarbeiter} fallen weg
  function termin(T, o){ const t = T[o.du ? 'du' : 'sie'], v = { termine: (o.termine || []).map(terminText).filter(Boolean).map(x => '– ' + x).join('\n'), vorarbeiter: String(o.vorarbeiter || '').trim(), objekt: o.objekt || '' };
    const weg = s => String(s || '').split('\n').filter(z => !(/\{vorarbeiter\}/.test(z) && !v.vorarbeiter)).join('\n');
    const z = o.du && o.paar && window.KGNachfassen?.mehrzahl ? s => KGNachfassen.mehrzahl(s).replace(/\bSag mir\b/g, 'Sagt mir').replace(/\bkannst du\b/g, 'könnt ihr').replace(/\bdeinem Garten\b/g, 'eurem Garten').replace(/\bdeiner Baustelle\b/g, 'eurer Baustelle').replace(/\bdeine Rückmeldung\b/g, 'eure Rückmeldung').replace(/\bdeine (Anfrage|Wünsche)\b/g, 'eure $1').replace(/\bdein Interesse\b/g, 'euer Interesse') : s => s;
    return { betreff: z(fuellen(t.betreff, v)), text: z(fuellen(weg(t.text), v)) }; }
  // o: { du, paar, dateien: ['Plan.pdf', …], bemerkung, objekt } → { betreff, text }
  function unterlagen(T, o){ const t = T[o.du ? 'du' : 'sie'], fest = { objekt: o.objekt || '' };
    const z = o.du && o.paar && window.KGNachfassen?.mehrzahl ? s => KGNachfassen.mehrzahl(s.replace(/\bdu dazu Fragen hast\b/g, 'ihr dazu Fragen habt')).replace(/\bmelde euch\b/g, 'meldet euch') : s => s;
    // Dateinamen und Bemerkung erst nach der Mehrzahl einsetzen, damit sie unverändert bleiben
    const v = { unterlagen: (o.dateien || []).map(n => '– ' + String(n).replace(/\.[a-z0-9]{2,5}$/i, '')).join('\n'), bemerkung: String(o.bemerkung || '').trim() };
    return { betreff: fuellen(z(fuellen(t.betreff, fest)), v), text: fuellen(z(fuellen(t.text, fest)), v) }; }
  return { PA, OZ, BS, AB, TV, BT, BP, UL, unterlagen, ab, termin, terminText, lies, preisanfrage, offerte, bestellung, bsSpezial };
})();
