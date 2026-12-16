/* kg-filme.js – Drehbücher der Erklärfilme (Abspieler: kg-film.js). Nur erfundene Personen und Zahlen. */
(function(){
  const ICH = 'muster-anna', tag = (d, b = '07:00', e = '16:45', x = {}) => ({ id: 't' + d, benutzer_id: ICH, tag: d, beginn: b, ende: e, znueni_min: 15, mittag_min: 60, fix: null, fix_anteil: 0, abwesend: false, notiz: null, erfasst_von: ICH, ...x });
  const FEIER = [{ datum: '2027-05-06', name: 'Auffahrt' }, { datum: '2027-05-17', name: 'Pfingstmontag' }];
  const werktage = (von, bis) => { const l = []; for(const d = new Date(von + 'T12:00'); d <= new Date(bis + 'T12:00'); d.setDate(d.getDate() + 1)){ const s = d.toISOString().slice(0, 10); if(d.getDay() % 6 && !FEIER.some(f => f.datum === s)) l.push(s); } return l; };

  const HEUTE = '2027-06-17';
  // Gemeinsame Musterdaten für Planer und Kalender. 06:00–18:00 = ganzer Tag im Planer.
  const ein = (id, p, k, von, bis, x = {}) => ({ id, person_id: p, art: 'baustelle', kunde_id: k, titel: null, beginn: von + 'T06:00:00', ende: bis + 'T18:00:00', abgemacht: true, notiz: null, wdh: null, planer_datei: [], ...x });
  const team = (gruppe, recht) => { const T = KG.planerTeams, p = (id, name, g, farbe, i, x = {}) => ({ id, name, gruppe_id: g, farbe, sortierung: i, aktiv: true, ist_ablage: false, archiviert_am: null, zusatz: null, benutzer_id: null, ist_vorarbeiter: !!farbe, ...x });
    return {
      benutzer: [{ id: ICH, anzeigename: 'Anna Muster', email: 'anna@muster.ch', rolle: 'mitarbeitende', recht_gruppe_id: 'g1', aktiv: true }],
      recht_gruppe: [{ id: 'g1', schluessel: gruppe, ist_admin: false }],
      recht_eintrag: [['_tool', 'sichtbar', 'J'], ['einsaetze', 'anzeigen', 'A'], ['einsaetze', 'bearbeiten', recht]].map(([b, a, w]) => ({ gruppe_id: 'g1', tool_key: 'plan', bereich_key: b, aktion: a, wert: w })),
      planer_gruppe: [{ id: 'gb', name: 'Gartenbau', sortierung: 10 }, { id: 'gp', name: 'Gartenpflege', sortierung: 20 }],
      planer_person: [p('p1', 'Anna Muster', 'gb', T.gartenbau[0], 1, { benutzer_id: ICH }), p('p2', 'Beat Beispiel', 'gb', null, 2), p('p3', 'Carla Keller', 'gb', T.gartenbau[1], 3), p('p4', 'David Meier', 'gb', null, 4), p('p5', 'Eva Frei', 'gp', T.gartenpflege[0], 1), p('p6', 'Fritz Huber', 'gp', T.gartenpflege[1], 2), p('p7', 'Gina Roth', 'gp', null, 3)],
      planer_einsatz: [
        ein('e1', 'p1', 'k1', '2027-06-14', '2027-06-17', { notiz: 'Natursteinmauer fertig setzen, Kies für den Sitzplatz einbauen.' }), ein('e2', 'p1', 'k2', '2027-06-18', '2027-06-22', { notiz: 'Stauden pflanzen.' }),
        ein('h1', 'p2', null, '2027-06-14', '2027-06-18', { art: 'hilfe', mit_person_id: 'p1' }),
        ein('e3', 'p3', 'k3', '2027-06-14', '2027-06-25', { notiz: 'Schwimmteich: Folie verlegen.' }), ein('h2', 'p4', null, '2027-06-14', '2027-06-25', { art: 'hilfe', mit_person_id: 'p3' }),
        ein('e4', 'p5', 'k4', '2027-06-14', '2027-06-16'), ein('e5', 'p5', 'k5', '2027-06-17', '2027-06-18'), ein('e6', 'p6', 'k5', '2027-06-14', '2027-06-15'), ein('e7', 'p6', 'k4', '2027-06-16', '2027-06-18'),
        ein('ab', 'p7', null, '2027-06-17', '2027-06-18', { art: 'absenz', titel: 'Schule' }), ein('h3', 'p7', null, '2027-06-14', '2027-06-16', { art: 'hilfe', mit_person_id: 'p5' })],
      kunde: [['k1', 'Muster', 'Musterweg 1', '3600', 'Thun'], ['k2', 'Beispiel', 'Gartenstrasse 5', '3612', 'Steffisburg'], ['k3', 'Seerose', 'Seeweg 12', '3653', 'Oberhofen'], ['k4', 'Lindenhof', 'Lindenweg 3', '3627', 'Heimberg'], ['k5', 'Sonnmatt', 'Sonnmattweg 8', '3616', 'Schwarzenegg']]
        .map(([id, n, s, plz, ort]) => ({ id, name: 'Familie ' + n, firma: null, vorname: null, nachname: 'Familie ' + n, strasse: s, plz, ort })) }; };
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
    plan: { titel: 'Einsatzplaner ansehen', tool: 'plan', seite: 'einsatzplaner-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '.mq-b',
      daten: () => ({ ...team('va_bau', 'K'),
        planer_magazin: [['kurz', 'Anhänger wischen'], ['kurz', 'Schläuche aufrollen'], ['mittel', 'Plattenlager aufräumen'], ['lang', 'Werkstatt putzen']].map(([dauer, titel], i) => ({ id: 'm' + i, titel, dauer, sort: i, erledigt_am: null, prio: 0, liste: [] })) }),
      schritte: [
        { t: 'Der Einsatzplaner zeigt, wer heute wo arbeitet. Du stehst immer zuoberst.', f: async a => { await a.zeig('.mq-z.ich', 2800); } },
        { t: 'Darunter kommt das ganze Team, nach Gruppen geordnet.', f: async a => { await a.zeig('.mq-body', 2400); } },
        { t: 'Balken antippen: Adresse, Notiz und wer dabei ist. Von dort startest du auch die Navigation.', f: async a => { await a.tipp('.mq-z.ich .mq-b'); await a.zeig('.m-det-in', 3000); await a.tipp('.m-det [data-zu]'); } },
        { t: 'Nach links wischen: nächster Tag. Nach rechts: ein Tag zurück.', f: async a => { await a.wisch('#mqWisch', -190); await a.warte(1300); await a.wisch('#mqWisch', -190); await a.warte(900); } },
        { t: '«Heute» bringt dich wieder zum heutigen Tag.', f: async a => { await a.tipp('#mqHeute'); await a.warte(700); } },
        { t: 'Handy quer drehen: Jetzt siehst du die ganze Woche.', f: async a => { await a.drehen(true); await a.warte(2600); } },
        { t: 'Oben wechselst du zwischen Tag, Woche und Monat.', f: async a => { await a.tipp('[data-mqz="monat"]'); await a.warte(1500); await a.tipp('[data-mqz="woche"]'); await a.warte(500); } },
        { t: '«Mein Einsatz» zeigt nur deine eigene Tagesliste.', f: async a => { await a.drehen(false); await a.tipp('#mqEin'); await a.zeig('.m-liste', 2000); await a.tipp('#mZurPlan'); } },
        { t: '«Magazin»: Arbeiten für zwischendurch. Wähle, wie viel Zeit du hast.', f: async a => { await a.tipp('#mqMag'); await a.tipp('[data-mk="mittel"]'); await a.warte(1000); await a.tipp('#magZur'); } },
        { t: 'Das Haus oben links bringt dich zurück zur Startseite.', f: async a => { await a.zeig('.mq-home', 2400); } }
      ] },
    planpc: { titel: 'Einsatzplaner am PC', fuer: 'Pflege und Poolservice: eigene Termine planen', breit: true, tool: 'plan', seite: 'einsatzplaner-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#tl .bar', bereitKlick: '#todayB', d0: '2027-04-19',
      daten: () => { const d = team('va_pflege', 'E'); Object.assign(d.planer_person[0], { gruppe_id: 'gp', sortierung: 0, farbe: KG.planerTeams.gartenpflege[2] || KG.planerTeams.gartenpflege[0] }); Object.assign(d.planer_person[1], { farbe: KG.planerTeams.gartenbau[0] }); d.planer_person.forEach(p => { p.ist_vorarbeiter = false; });   /* ohne die roten «Personal fehlt»-Punkte, lenkt nur ab */
        d.planer_einsatz = d.planer_einsatz.filter(e => !['e1', 'e2', 'h1'].includes(e.id)).concat(
          ein('e1', 'p1', 'k1', '2027-06-14', '2027-06-16', { notiz: 'Rasen mähen, Beete jäten.' }), ein('e2', 'p1', 'k2', '2027-06-17', '2027-06-17', { notiz: 'Hecke schneiden. Schlüssel beim Nachbarn.' }),
          ein('e8', 'p2', 'k2', '2027-06-14', '2027-06-24'), ein('o1', 'p1', 'k3', '2027-06-25', '2027-06-25', { art: 'termin', abgemacht: false, notiz: 'Rosen schneiden und düngen.' })); return d; },
      schritte: [
        { t: 'Links steht das Team, oben die Tage. Ändern kannst du nur deine eigene Zeile.', f: async a => { await a.zeig('.row[data-mid="p1"]', 3000); } },
        { t: 'Oben links wechselst du zwischen Woche, Monat und weiteren Ansichten.', f: async a => { await a.klick('[data-z="quartal"]'); await a.warte(1200); await a.klick('[data-z="woche"]'); await a.warte(900); } },
        { t: 'Mit den Pfeilen blätterst du. «Heute» bringt dich zurück.', f: async a => { await a.klick('#nextB'); await a.warte(1200); await a.klick('#todayB'); await a.warte(700); } },
        { t: 'Balken anklicken: Rechts gehen die Details auf.', f: async a => { await a.klick('.bar[data-id="e2"]'); await a.zeig('.sidepanel', 2400); await a.klick('#pX'); } },
        { t: 'Neuer Termin: In deiner Zeile auf den freien Tag klicken und «Auftrag» wählen.', f: async a => { await a.klick('#nextB'); await a.warte(700); await a.klick({ p: 'p1', tag: '2027-06-21' }); await a.warte(900); await a.klick('.leiste [data-art="termin"]'); } },
        { t: 'Kunde suchen und anklicken. Fertig, der Termin ist gespeichert.', f: async a => { await a.schreib('#pKunde', 'Linden'); await a.warte(500); await a.klick('.kwahl .kw'); await a.warte(1000); } },
        { t: 'Nochmals anklicken: Hier änderst du die Zeit und schreibst die Notiz. Gespeichert wird von selbst.', f: async a => { await a.klick({ p: 'p1', tag: '2027-06-21' }); await a.schreib('#pNotiz', 'Bewässerung prüfen'); await a.warte(1400); await a.zeig('.pzeit', 1800); await a.klick('#pX'); } },
        { t: 'Verschieben: Balken mit der Maus auf den neuen Tag ziehen.', f: async a => { await a.zug({ p: 'p1', tag: '2027-06-21' }, { p: 'p1', tag: '2027-06-23' }); await a.warte(900); } },
        { t: 'Länger oder kürzer: Den Balken am Rand packen und ziehen.', f: async a => { await a.zug({ p: 'p1', tag: '2027-06-23', h: .975 }, { p: 'p1', tag: '2027-06-24', h: .975 }); await a.warte(900); } },
        { t: 'Gestreift heisst: noch zu planen. Rechtsklick, Tag wählen und «Terminieren».', f: async a => { await a.klick('.bar[data-id="o1"]', { rechts: true }); await a.warte(1500); await a.klick('#abOk'); await a.warte(900); } },
        { t: 'Löschen: Rechtsklick auf den Balken und auf den Abfalleimer.', f: async a => { await a.klick({ p: 'p1', tag: '2027-06-23' }, { rechts: true }); await a.warte(900); await a.klick('.cmpop [data-cm="del"]'); await a.warte(1200); } },
        { t: 'Mit der Suche findest du jeden Kunden. «Legende» erklärt Farben und Zeichen.', f: async a => { await a.schreib('#qIn', 'Seerose'); await a.warte(1200); await a.zeig('#legB', 1600); } }
      ] },
    kal: { titel: 'Kalender: eigene Termine', fuer: 'Pflege und Poolservice', tool: 'plan', seite: 'kalender-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#grid .ev',
      daten: () => { const d = team('va_pflege', 'E'); d.planer_einsatz = [
        ein('a1', 'p1', 'k1', '2027-06-14', '2027-06-15', { notiz: 'Rasen mähen, Beete jäten.' }), { ...ein('a2', 'p1', 'k3', '2027-06-16', '2027-06-16'), ende: '2027-06-16T12:00:00' },
        { ...ein('a3', 'p1', 'k2', HEUTE, HEUTE, { art: 'termin', notiz: 'Hecke schneiden. Schlüssel beim Nachbarn.' }), beginn: HEUTE + 'T13:00:00', ende: HEUTE + 'T16:00:00' },
        { ...ein('a4', 'p1', 'k3', '2027-06-18', '2027-06-18', { art: 'termin', abgemacht: false, notiz: 'Rosen schneiden und düngen.' }), beginn: '2027-06-18T09:00:00', ende: '2027-06-18T11:00:00' }]; return d; },
      schritte: [
        { t: 'Der Kalender zeigt deine Woche. Hier trägst du deine Termine selber ein.', f: async a => { await a.zeig('#wrap', 2600); } },
        { t: 'Termin antippen: Adresse, Navigation, Notiz und Fotos.', f: async a => { await a.zieh('.ev[data-id="a3"]'); await a.warte(2200); await a.tipp('#sh [data-a="zu"]'); } },
        { t: 'Neuer Termin: Plus antippen und den Kunden suchen.', f: async a => { await a.tipp('#fab'); await a.schreib('#fT', 'Muster'); await a.warte(500); await a.tipp('.vorsch [data-k="k1"]'); } },
        { t: '«Ganzer Tag» ausschalten und die Zeit wählen.', f: async a => { await a.tipp('#sh [data-a="ganz"]'); await a.waehl('[data-z="sh"]', '08'); await a.waehl('[data-z="eh"]', '10'); } },
        { t: 'Mit «Notiz» schreibst du auf, was zu tun ist. Dann speichern.', f: async a => { await a.tipp('#sh [data-a="n"]'); await a.schreib('#fN', 'Bewässerung prüfen'); await a.tipp('#sh [data-a="ok"]'); await a.warte(1200); } },
        { t: 'Verschieben: Termin lange drücken und an den neuen Ort ziehen.', f: async a => { await a.zieh('.col[data-d="2027-06-17"] .ev:not([data-id="a3"])', 65, 240); await a.warte(1200); } },
        { t: 'Unter «Zu planen» liegen Arbeiten, die noch keinen festen Termin haben.', f: async a => { await a.tipp('#tP'); await a.zeig('.ev.plan', 2200); } },
        { t: 'Antippen und «Einplanen»: Tag und Zeit wählen, fertig.', f: async a => { await a.zieh('.ev.plan'); await a.warte(900); await a.tipp('#sh [data-a="ein"]'); await a.warte(1200); await a.tipp('#sh [data-a="ok"]'); await a.warte(1200); } },
        { t: 'Für eine andere Woche nach links oder rechts wischen. Mit der Lupe findest du jeden Termin.', f: async a => { await a.wisch('#wk', -190); await a.warte(700); await a.zeig('#lupe', 1800); } }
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
