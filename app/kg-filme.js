/* kg-filme.js – Drehbücher der Erklärfilme (Abspieler: kg-film.js). Nur erfundene Personen und Zahlen. */
(function(){
  const ICH = 'muster-anna', tag = (d, b = '07:00', e = '16:45', x = {}) => ({ id: 't' + d, benutzer_id: ICH, tag: d, beginn: b, ende: e, znueni_min: 15, mittag_min: 60, fix: null, fix_anteil: 0, abwesend: false, notiz: null, erfasst_von: ICH, ...x });
  const FEIER = [{ datum: '2027-05-06', name: 'Auffahrt' }, { datum: '2027-05-17', name: 'Pfingstmontag' }];
  const werktage = (von, bis) => { const l = []; for(const d = new Date(von + 'T12:00'); d <= new Date(bis + 'T12:00'); d.setDate(d.getDate() + 1)){ const s = d.toISOString().slice(0, 10); if(d.getDay() % 6 && !FEIER.some(f => f.datum === s)) l.push(s); } return l; };

  const HEUTE = '2027-06-17';
  KG.filme = {
    start: { titel: 'Überblick Startseite', tool: 'home', seite: 'heute-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#einsatz .ez', lager: { 'kg-so-gehts': '1' },
      daten: () => ({
        benutzer: [{ id: ICH, anzeigename: 'Anna Muster', email: 'anna@muster.ch', rolle: 'mitarbeitende', recht_gruppe_id: 'g1', aktiv: true }],
        recht_gruppe: [{ id: 'g1', schluessel: 'va_bau', ist_admin: false, handy_widgets: ['einsatz', 'erfassen', 'schnell'] }],
        recht_eintrag: [...['plan', 'pend', 'wissen', 'werkzeuge', 'doku', 'zeit', 'pflege'].map(t => ({ gruppe_id: 'g1', tool_key: t, bereich_key: '_tool', aktion: 'sichtbar', wert: 'J' })), { gruppe_id: 'g1', tool_key: 'pflege', bereich_key: 'kunden', aktion: 'anzeigen', wert: 'A' }],
        app_favorit: ['plan', 'pend', 'wissen'].map((k, i) => ({ id: i, app_key: k, sortierung: i, erstellt_am: '2027-01-01' })),
        planer_person: [{ id: 'p1', benutzer_id: ICH, name: 'Anna', aktiv: true }],
        planer_einsatz: [
          { id: 'e1', person_id: 'p1', art: 'baustelle', kunde_id: 'k1', titel: 'Muster', beginn: '2027-06-17T07:00:00', ende: '2027-06-17T18:00:00', notiz: 'Natursteinmauer fertig setzen, Kies für den Sitzplatz einbauen.' },
          { id: 'e2', person_id: 'p1', art: 'baustelle', kunde_id: 'k2', titel: 'Beispiel', beginn: '2027-06-18T07:00:00', ende: '2027-06-18T18:00:00', notiz: 'Stauden pflanzen.' },
          { id: 'h1', person_id: 'p2', mit_person_id: 'p1', art: 'hilfe', beginn: '2027-06-17T07:00:00', ende: '2027-06-18T18:00:00', person: { name: 'Beat' } }],
        kunde: [{ id: 'k1', name: 'Familie Muster', strasse: 'Musterweg 1', plz: '3600', ort: 'Thun' }, { id: 'k2', name: 'Familie Beispiel', strasse: 'Gartenstrasse 5', plz: '3612', ort: 'Steffisburg' }],
        pendenz_board: [{ id: 'b1', typ: 'person', besitzer_id: ICH }], pendenz_liste: [{ id: 'l1', board_id: 'b1', art_id: 'sammel', titel: 'App-Box' }], pendenz: [] }),
      schritte: [
        { t: 'Das ist deine Startseite. Bei «Mein Einsatz» siehst du, wo du heute arbeitest und mit wem.', f: async a => { await a.zeig('[data-w="einsatz"]', 2800); } },
        { t: 'Mit den Pfeilen beim Datum siehst du die nächsten Tage. Wischen geht auch.', f: async a => { await a.tipp('[data-tagpf="1"]'); await a.warte(1200); await a.tipp('[data-tagpf="-1"]'); } },
        { t: 'Der kleine Pfeil rechts öffnet die Details. Von dort startest du auch die Navigation.', f: async a => { await a.tipp('.ezd'); await a.zeig('.blatt .knoepfe', 2000); await a.tipp('.blatt [data-zu]'); } },
        { t: 'Etwas nicht vergessen? Hier eine Pendenz schreiben und auf der Tastatur senden, oder ins Mikrofon sprechen.', f: async a => { await a.schreib('#pzText', 'Kies nachbestellen'); await a.enter('#pzText'); await a.warte(1200); await a.zeig('#pzMic', 1200); } },
        { t: 'Die Leiste unten ist auf jeder Seite da: Kontakte, Foto, Reservieren und Zeit.', f: async a => { await a.zeig('.kg-hl-haupt', 2800); } },
        { t: 'Im Schnellzugriff liegen die Apps, die du oft brauchst. Unter «Apps» findest du alle.', f: async a => { await a.zeig('[data-w="schnell"]'); await a.tipp('[data-apps]'); } },
        { t: 'Den Stern antippen: Die App kommt auf deine Startseite. Nochmals antippen nimmt sie wieder weg.', f: async a => { await a.tipp('[data-stern="werkzeuge"]'); await a.warte(1000); } },
        { t: 'Mit «Start» kommst du immer zurück. Die neue App ist jetzt im Schnellzugriff.', f: async a => { await a.tipp('[data-hl="start"]'); await a.zeig('#schnell a[href^="werkzeuge"]', 2200); } },
        { t: 'Der rote Helm: Notfallnummern, Unfall melden und alles zur Sicherheit.', f: async a => { await a.zeig('#nfKopf a', 2600); } },
        { t: 'Im Menü oben rechts findest du unter «So geht’s» alle Filme. Dort meldest du dich auch ab.', f: async a => { await a.tipp('#menuBtn'); await a.zeig('.mnu [data-so]', 2800); } }
      ] },
    zeit: { titel: 'Zeit erfassen', tool: 'zeit', seite: 'zeit-live-v1.html', heute: '2027-06-17T16:50:00', ich: ICH, bereit: '.tag.heute',
      daten: () => ({
        benutzer: [{ id: ICH, anzeigename: 'Anna Muster', email: 'anna@muster.ch', rolle: 'mitarbeitende', recht_gruppe_id: null, aktiv: true, eintritt: '2020-03-01', austritt: null, geburtsdatum: '1990-04-12', pensum: 100 }],
        zeit_anstellung: [{ id: 1, benutzer_id: ICH, ab: '2020-03-01', pensum: 100, lohnart: 'monat', min_mo: 504, min_di: 504, min_mi: 504, min_do: 504, min_fr: 504, min_sa: 0 }],
        zeit_korrektur: [{ id: 1, benutzer_id: ICH, art: 'start', datum: '2027-05-01', std_min: 1200, ferien_tage: 1.22, notiz: '', erstellt_am: '2027-05-01T08:00:00' }],
        planer_person: [{ id: 'p1', benutzer_id: ICH, name: 'Anna' }], planer_feiertag: FEIER,
        planer_absenz_typ: [{ name: 'Ferien', zeit_wirkung: 'ferien' }],
        planer_einsatz: [{ id: 'f1', person_id: 'p1', art: 'absenz', titel: 'Ferien', beginn: '2027-07-19T06:00:00', ende: '2027-07-30T18:00:00' }],
        // Juni: Mo 14. (Kurs) und Di 15. fehlen absichtlich
        zeit_tag: werktage('2027-05-01', '2027-06-16').filter(d => !['2027-06-14', '2027-06-15'].includes(d)).map(d => tag(d)) }),
      rpc: { zeit_visieren: (db, p) => { (db.zeit_visum = db.zeit_visum || []).push({ id: 'v1', benutzer_id: ICH, monat: p.p_monat, am: '2027-06-17T17:00:00', saldo_min: p.p_saldo, ferien_rest: p.p_ferien, ist_min: p.p_ist, ferien_bezogen: p.p_bezogen }); } },
      schritte: [
        { t: 'Deine Arbeitszeit erfasst du auf dem Handy. Unten rechts auf «Zeit» kommst du immer hierher.', f: async a => { await a.zeig('[data-hl="zeit"]', 2600); } },
        { t: 'Du siehst die aktuelle Woche. Heute ist dunkel umrandet, vergessene Tage sind rot.', f: async a => { await a.zeig('.tag.heute'); await a.zeig('.tag.fehlt'); } },
        { t: 'Am Feierabend: auf den heutigen Tag tippen.', f: async a => { await a.tipp('.tag.heute'); } },
        { t: 'Beginn einstellen: am Rad ziehen, bis die Zeit stimmt.', f: async a => { await a.rad('[data-k="b"].rw', '06:45'); } },
        { t: 'Znüni und Mittag mit − und + anpassen.', f: async a => { await a.tipp('.st[data-k="m"] [data-d="-1"]'); } },
        { t: 'Ende einstellen. Das Total rechnet es selber aus.', f: async a => { await a.rad('[data-k="e"].rw', '16:30'); await a.zeig('#erg'); } },
        { t: 'Auf «Erfassen» tippen. Fertig.', f: async a => { await a.tipp('#ok'); await a.warte(1200); } },
        { t: 'Vertippt? Den Tag nochmals antippen, ändern und speichern. Mit dem Abfalleimer löschst du ihn.', f: async a => { await a.tipp('.tag.heute'); await a.zeig('#del'); await a.rad('[data-k="e"].rw', '16:45'); await a.tipp('#ok'); } },
        { t: 'Einen Tag vergessen? Antippen und nachtragen. Das geht 7 Tage zurück, danach hilft das Büro.', f: async a => { await a.tipp('[data-tag="2027-06-15"]'); await a.warte(900); await a.tipp('#ok'); } },
        { t: 'Schule, Kurs, Ausflug oder bezahlt frei: oben auf «Fixtag» wechseln und auswählen.', f: async a => { await a.tipp('[data-tag="2027-06-14"]'); await a.tipp('#seg [data-m="fix"]'); await a.tipp('#fart [data-f="kurs"]'); await a.tipp('#fant [data-a="ganz"]'); await a.tipp('#ok'); } },
        { t: 'Nicht am Arbeiten? Auf das Minus tippen und einen Grund schreiben. Das Büro trägt die Art der Abwesenheit im Planer ein.', f: async a => { await a.tipp('[data-abw="2027-06-18"]'); await a.schreib('#grund', 'Arzt'); await a.tipp('#ok'); } },
        { t: 'Oben siehst du immer deinen Saldo und deine Ferien.', f: async a => { await a.oben(); await a.zeig('#stand', 2600); } },
        { t: '«Mein Monat» zeigt alle Tage und die Summen vom Monat.', f: async a => { await a.tipp('.tab[data-v="monat"]'); await a.zeig('#inhalt .sum', 2400); } },
        { t: 'Nach dem Monatsende gibt dir das Büro den Monat zum Visieren. Schau ihn an. Stimmt etwas nicht, melde es hier.', f: async a => {
          a.db.zeit_monat = [{ id: 'm1', benutzer_id: ICH, monat: '2027-05-01', frei_am: '2027-06-03T08:00:00', einwand: null, verlauf: [] }];
          await a.tipp('.tab[data-v="woche"]'); await a.zeig('#visum .abschl', 2600); await a.zeig('[data-vnein]'); } },
        { t: 'Stimmt alles? Auf «Visieren» tippen. Der Monat ist dann abgeschlossen.', f: async a => { await a.tipp('[data-visum]'); await a.warte(1200); } },
        { t: 'Das ist alles. Alle Filme findest du auf der Startseite im Menü oben rechts unter «So geht’s».', f: async a => { await a.oben(); await a.zeig('[data-hl="start"]', 2600); } }
      ] }
  };
})();
