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
  // Gezeichnete Gartenbilder statt echter Fotos: vorher-1, bau-1, fertig-1, fertig-2 …
  const gartenbild = pfad => { const v = /vorher/.test(pfad), b = !v && !/fertig/.test(pfad), z = /2/.test(String(pfad).replace(/_t/, '').split('/').pop().slice(0, 9)), baum = (x, y, r, f) => `<rect x="${x - 4}" y="${y}" width="8" height="${r + 18}" fill="#6B5344"/><circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 240 240"><rect width="240" height="240" fill="${z ? '#C9DDEA' : '#D6E7F4'}"/><path d="M0 92Q60 60 120 84T240 74V240H0z" fill="#A9BCA0"/><rect y="104" width="240" height="136" fill="${v ? '#A79A76' : b ? '#B59B78' : '#86B06A'}"/>${baum(38, 78, 28, v ? '#7E8B5B' : '#4F7F4A')}${baum(206, 84, 22, '#5F8F55')}`
      + (v ? '<path d="M20 170q12-30 20 0q10-34 22 0q8-22 18 0M120 200q12-30 20 0q10-34 22 0q8-22 18 0M150 140q10-20 16 0q10-24 18 0" fill="#6F7A45"/>'
        : b ? '<path d="M60 150h130v60H60z" fill="#8A7256"/><path d="M60 150h130v10H60z" fill="#6E5A43"/><path d="M14 214l34-44 34 44z" fill="#C8BBA5"/><path d="M196 150v70M184 220h24" stroke="#323E4E" stroke-width="5"/>'
        : z ? '<path d="M96 240Q112 170 124 108h18Q150 170 180 240z" fill="#D9D4C8"/><g fill="#B487B8"><circle cx="64" cy="176" r="10"/><circle cx="82" cy="166" r="9"/><circle cx="48" cy="190" r="9"/></g><g fill="#E6C75A"><circle cx="196" cy="180" r="9"/><circle cx="212" cy="194" r="10"/></g>'
        : '<rect x="58" y="142" width="134" height="62" rx="4" fill="#E4E0D6"/><rect x="68" y="150" width="114" height="46" rx="2" fill="#5FA9C4"/><path d="M76 166q10-6 20 0t20 0 20 0 20 0 18 0" stroke="#D6EEF5" stroke-width="3" fill="none"/><g fill="#B487B8"><circle cx="26" cy="204" r="9"/><circle cx="40" cy="212" r="9"/></g>') + '</svg>'); };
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
    kontakte: { titel: 'Kontakte', blase: true, stimme: 'Sulafat', tool: 'kunden', seite: 'kontakte-handy-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '#liste .k', bild: gartenbild, rpc: { recht_darf: () => false },
      daten: () => { const l = [['Aebi', 'Anita', 'Amselweg 2', '3600', 'Thun'], ['Beispiel', 'Bruno', 'Gartenstrasse 5', '3612', 'Steffisburg'], ['Berg', 'Barbara', 'Bergweg 7', '3615', 'Heimenschwand'], ['Dorfmatt', 'Daniel', 'Dorfstrasse 4', '3614', 'Unterlangenegg'], ['Feld', 'Franziska', 'Feldweg 9', '3627', 'Heimberg'], ['Garten', 'Georg', 'Höheweg 11', '3604', 'Thun'], ['Hofer', 'Hanna', 'Hofstrasse 3', '3653', 'Oberhofen'], ['Lindenhof', 'Lena', 'Lindenweg 3', '3627', 'Heimberg'], ['Muster', 'Maria', 'Musterweg 1', '3600', 'Thun'], ['Rosengarten', 'Reto', 'Rosenweg 6', '3652', 'Hilterfingen'], ['Seerose', 'Silvia', 'Seeweg 12', '3653', 'Oberhofen'], ['Sonnmatt', 'Simon', 'Sonnmattweg 8', '3616', 'Schwarzenegg'], ['Wiesental', 'Werner', 'Wiesenweg 10', '3617', 'Fahrni']];
        return { kunde: l.map(([n, v, s, plz, ort], i) => ({ id: 'k' + i, name: v + ' ' + n, firma: null, vorname: v, nachname: n, strasse: s, plz, ort, kontaktdaten: { mobil: `079 000 00 ${10 + i}`, emails: [`${v}.${n}@beispiel.ch`.toLowerCase()] }, geo_lat: null, geo_lon: null })),
          lieferant: [['Muster Baumschule', 'Pflanzweg 1', 'Thun'], ['Beispiel Natursteine', 'Steinstrasse 20', 'Spiez'], ['Kieswerk Muster', 'Grubenweg 5', 'Uttigen']].map(([n, s, ort], i) => ({ id: 'l' + i, name: n, firma: n, strasse: s, plz: '3600', ort, kontaktdaten: { telefon1: `033 000 00 ${10 + i}` }, archiviert_am: null })), easybill_lieferant: [],
          pendenz: [{ id: 'z1', kunde_id: 'k8', erledigt: false, titel: 'Kies nachbestellen', zeit: null }],
          pflege_kategorie: [{ id: 'c1', name: 'Garten', farbe: '#62A055', reihenfolge: 1 }, { id: 'c2', name: 'Pool', farbe: '#4F93B8', reihenfolge: 2 }, { id: 'c3', name: 'Bewässerung', farbe: '#E0A83B', reihenfolge: 3 }],
          pflege_foto: [['vorher-1', 'vorher', '2027-04-05'], ['vorher-2', 'vorher', '2027-04-05'], ['bau-1', 'bau', '2027-05-11'], ['fertig-1', 'fertig', '2027-06-10'], ['fertig-2', 'fertig', '2027-06-11']].map(([p, z, d]) => ({ id: p, kunde_id: 'k8', storage_pfad: p + '.jpg', zeitpunkt: z, aufgenommen_am: d + 'T10:00:00', beschriftung: null })),
          pflege_foto_kategorie: [{ foto_id: 'fertig-1', kategorie_id: 'c2' }] }; },
      schritte: [
        { t: 'Hier findest du alle Kunden und Lieferanten.', f: async a => { await a.warte(900); } },
        { t: 'Tippe rechts auf einen Buchstaben. Die Liste springt dorthin.', f: async a => { await a.zieh('#az [data-b="S"]'); await a.warte(1300); await a.oben(); } },
        { t: 'Schneller geht es mit der Suche. Tippe Name, Ort oder Telefonnummer ein.', weit: 135, f: async a => { await a.schreib('#q', 'Muster'); await a.warte(900); } },
        { t: 'Tippe auf den Kontakt, um ihn zu öffnen.', f: async a => { await a.tipp('.k[data-id="k8"]'); await a.warte(1200); } },
        { t: 'Hier siehst du Telefon, Mail, Adresse und offene Pendenzen.', f: async a => { await a.warte(1200); } },
        { t: 'Mit diesen Knöpfen rufst du an, schreibst ein Mail oder startest die Navigation.', f: async a => { await a.zeig('.aktion', 1800); } },
        { t: '«Ordner» zeigt die Dokumente des Kunden im Google Drive.', f: async a => { await a.zeig('[data-ordner]', 1500); } },
        { t: 'Unter «Fotos» findest du alle Bilder vom Garten.', f: async a => { await a.tipp('[data-fotos]'); await a.warte(1500); } },
        { t: 'Tippe auf ein Bild, dann siehst du es gross.', f: async a => { await a.tipp('[data-gid="fertig-1"]'); await a.warte(1500); await a.still('[data-glbzu]'); } },
        { t: 'Mit der Kamera machst du ein neues Foto.', f: async a => { await a.tipp('[data-gcam]'); await a.foto('#gIn', 'bau-2'); await a.warte(1200); } },
        { t: 'Wähle den Zeitpunkt und das Thema.', f: async a => { await a.tipp('[data-hz="bau"]'); await a.tipp('[data-hb="c2"]'); await a.warte(500); } },
        { t: 'Jetzt hochladen. Das Foto liegt gleich beim richtigen Kunden.', f: async a => { await a.tipp('[data-hok]'); await a.warte(1800); await a.still('[data-gzu]'); await a.still('[data-zu]'); } },
        { t: 'In der Liste wechselst du hier zu den Lieferanten.', f: async a => { await a.tipp('[data-art="lief"]'); await a.warte(1200); } }
      ] },
    doku: { titel: 'Dokumente: GAV und Reglement', tool: 'doku', seite: 'doku-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.kg-kzeile',
      // Erfundene, neutrale Texte: der Film läuft ohne Anmeldung, darum nie das echte Reglement
      daten: () => { const T = [['Zeiterfassung', 'Hier steht, wie und bis wann du deine Stunden erfasst.'], ['Arbeitsstart und Arbeitsschluss', 'Hier steht, wann der Arbeitstag beginnt und wie der Arbeitsweg zählt.'], ['Mittagspause', 'Hier steht, wie lange die Pause dauert.'], ['Bekleidung', 'Hier steht, welche Kleider du bekommst und was du selber kaufst.'], ['Krankheit', 'Hier steht, wem du dich meldest und ab wann es ein Arztzeugnis braucht.'], ['Unfall', 'Hier steht, was nach einem Unfall zu tun ist.'], ['Spesenregelung', 'Hier steht, welche Auslagen vergütet werden.'], ['Ferienregelung', 'Hier steht, bis wann du Ferien eingibst und wann Sperrzeit ist.'], ['Schäden', 'Hier steht, was du bei einem Schaden machst.']].map(([titel, t]) => ({ titel, html: `<p>${t}</p><p>Das ist ein Mustertext für den Film. Den richtigen Text findest du im Tool.</p>` }));
        return { benutzer: [{ id: ICH, rolle: 'mitarbeiter', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }],
          doku_ordner: [{ id: 'o1', name: 'Mitarbeiter', farbe: 'violett', sortierung: 1, fuer_alle: true }],
          doku_vorlage: [{ id: 'v1', ordner_id: 'o1', ordner: { name: 'Mitarbeiter' }, schluessel: 'gav', name: 'Gesamtarbeitsvertrag (GAV)', beschreibung: 'GAV Grüne Branche', art: 'pdf', stand: '2027-01-01', datei_pfad: 'gav.pdf', sortierung: 1 },
            { id: 'v2', ordner_id: 'o1', ordner: { name: 'Mitarbeiter' }, schluessel: 'reglement', name: 'Reglement / Firmenordnung', beschreibung: 'Arbeitszeit, Spesen, Ferien, Kleider und mehr', art: 'abschnitte', stand: '2027-01-01', datei_pfad: 'r.pdf', sortierung: 2 }],
          doku_version: [{ id: 'd1', vorlage_id: 'v2', datei_pfad: 'r.pdf', stand: '2027-01-01', inhalt: T }] }; },
      schritte: [
        { t: 'Unter «Doku-Tools» findest du die Dokumente für alle Mitarbeitenden.', f: async a => { await a.zeig('.kg-kachel', 2600); } },
        { t: 'Das Reglement antippen: Es öffnet sich direkt zum Lesen.', f: async a => { await a.seite('.kg-kzeile[href*="v=v2"]', 'doku-datei-live-v1.html', '?v=v2', '.dl-inh a'); await a.warte(1800); } },
        { t: 'Im Inhalt ein Thema antippen, zum Beispiel «Ferienregelung».', f: async a => { await a.tipp('.dl-inh a[data-t="7"]'); await a.warte(2000); } },
        { t: 'Mit «Inhalt» kommst du zurück zur Übersicht.', f: async a => { await a.tipp('#lAuf'); await a.warte(1500); } },
        { t: 'Mit «PDF» lädst du das ganze Reglement herunter.', f: async a => { await a.oben(); await a.zeig('#lPdf', 2200); } },
        { t: 'Zurück zu den Dokumenten geht es oben links.', f: async a => { await a.seite('#ordnerLink', 'doku-live-v1.html', '', '.kg-kzeile'); await a.warte(900); } },
        { t: 'Der Gesamtarbeitsvertrag (GAV) ist ein PDF. Auf «Öffnen» tippen und lesen.', f: async a => { await a.seite('.kg-kzeile[href*="v=v1"]', 'doku-datei-live-v1.html', '?v=v1', '#oeffnenBtn'); await a.zeig('#oeffnenBtn', 2200); } }
      ] },
    wissen: { titel: 'Nachschlagewerk und Maschinen', tool: 'wissen', seite: 'wissen-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.nwstart .kg-kachel',
      fn: { 'wissen-ki-antwort': () => ({ gefunden: true, antwort: 'Gespritzt wird **am Abend**, wenn es trocken und windstill ist.', quellen: ['e1'] }) },
      daten: () => { const e = (id, kat, typ, titel, untertitel, x = {}) => ({ id, qr_nr: null, typ, titel, untertitel, kategorie_id: kat, auch_kategorie_ids: [], tags: [], steckbrief: [], anwendung_html: null, sicherheit_html: null, psa: [], links: [], ausgeblendet: null, wert: null, kuerzel: null, titelfoto_pfad: null, gehoert_zu_id: null, archiviert_am: null, sortierung: 0, ufi: null, ...x });
        const kat = (id, name, art, thema_id, x = {}) => ({ id, name, art, thema_id, sortierung: 1, felder: [], bausteine: null, einzeln: false, infos_titel: null, ...x });
        const mB = [['sicher', 'zu'], ['notizen', 'offen'], ['mehrfachS', 'offen'], ['steck', 'offen'], ['anw', 'zu'], ['docs', 'zu']].map(([k, m]) => ({ k, m }));
        return { benutzer: [{ id: ICH, rolle: 'mitarbeitende', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }],
          wissen_thema: ['Pool & Wasser', 'Garten & Pflanzen', 'Bau & Material', 'Firma'].map((name, i) => ({ id: 't' + (i + 1), name, sortierung: i })),
          wissen_kategorie: [kat('k1', 'Spritzmittel', 'produkt', 't2'), kat('k2', 'Dünger & Substrate', 'produkt', 't2'), kat('z1', 'Kurzinfos Pool', 'kurz', 't1'), kat('z2', 'Kurzinfos Garten', 'kurz', 't2'), kat('z3', 'Kurzinfos Bau', 'kurz', 't3'), kat('z4', 'Kurzinfos Firma', 'kurz', 't4'),
            kat('g1', 'Maschinen', 'geraet', null, { bausteine: mB }), kat('g2', 'Kleingeräte & Werkzeug', 'geraet', null, { bausteine: mB })],
          wissen_eintrag: [
            e('e1', 'k1', 'produkt', 'Musterol Garten', 'Muster AG · Insektizid', { anwendung_html: '<p>Am Abend spritzen, trocken und windstill.</p><ul><li>Gut schütteln</li><li>Blätter auch von unten benetzen</li><li>Geräte danach spülen</li></ul>', psa: ['brille', 'handschuhe', 'kleidung'], sicherheit_html: '<p>Nicht in Gewässer gelangen lassen.</p>', steckbrief: [{ label: 'Gebinde', wert: '5 Liter' }], ufi: 'MUST-ER00-MUST-ER00' }),
            e('e2', 'k1', 'produkt', 'Beispiel Protect', 'Muster AG · Fungizid'), e('e3', 'k1', 'produkt', 'Mustersan', 'Beispiel AG · Fungizid'), e('e4', 'k2', 'produkt', 'Rasendünger Muster', 'Beispiel AG · Langzeitdünger'), e('e5', 'k2', 'produkt', 'Pflanzerde Muster', 'Muster Erden'),
            e('s1', 'z1', 'kurz', 'pH-Wert Pool', null, { wert: '7,0 bis 7,4' }), e('s2', 'z2', 'kurz', 'Rasen säen', null, { wert: 'April bis September' }), e('s3', 'z3', 'kurz', 'Gefälle Platten', null, { wert: '2 %' }), e('s4', 'z4', 'kurz', 'Büro', null, { wert: '033 000 00 00' }),
            e('m1', 'g1', 'geraet', 'Raupenbagger Muster 25', '2,5 Tonnen', { psa: ['helm', 'schuhe', 'gehoer'], sicherheit_html: '<p>Niemand im Schwenkbereich.</p>', steckbrief: [{ label: 'Gewicht', wert: '2500 kg' }, { label: 'Breite', wert: '1,50 m' }, { label: 'Treibstoff', wert: 'Diesel' }], anwendung_html: '<p>Vor dem Start Öl und Kühlwasser prüfen.</p>' }),
            e('m2', 'g1', 'geraet', 'Dumper Muster', '1 Tonne'), e('m3', 'g1', 'geraet', 'Vibroplatte Muster', '160 kg'), e('m4', 'g2', 'geraet', 'Motorsäge Muster', 'Schwert 40 cm'), e('m5', 'g2', 'geraet', 'Heckenschere Muster', 'Akku')],
          wissen_exemplar: ['m1', 'm2', 'm3', 'm4', 'm5'].map((id, i) => ({ id: 'x' + i, eintrag_id: id, qr_nr: 90 + i, nummer: ['MB-01', 'MD-01', 'VP-01', 'MS-01', 'HS-01'][i], zustaendig: null, steckbrief: i ? [] : [{ label: 'Marke / Modell', wert: 'Muster 25' }, { label: 'Anschaffungsjahr', wert: '2024' }], sortierung: i, archiviert_am: null })),
          wissen_service: [{ id: 'w1', eintrag_id: 'm1', arbeit: 'Jährlicher Service', kws: [30], wer: 'Werkstatt', zeit: null, art: 'Service', wichtig: false, aus_jahre: [], im_planer: true, sortierung: 1, anleitung_html: null }],
          wissen_service_erledigt: [{ id: 'r1', eintrag_id: 'm1', exemplar_id: 'x0', service_id: 'w1', arbeit: 'Jährlicher Service', jahr: 2026, kw: 30, erledigt: true, datum: '2026-07-22', stand: '820 h', bemerkung: null, art: 'Service' }],
          wissen_datei: [{ id: 'f1', eintrag_id: 'e1', exemplar_id: null, notiz_id: null, bereich: 'sdb', art: 'pdf', name: 'Sicherheitsdatenblatt.pdf', beschreibung: null, storage_pfad: 'sdb.pdf', vorschau_pfad: null, auch_bei: [], erstellt_am: '2027-01-10T08:00:00' }],
          wissen_kapitel: [['Spritzen richtig vorbereiten', 1, '<p>Wetter prüfen: trocken, windstill und nicht zu heiss.</p><p>Schutzausrüstung bereitlegen.</p>'], ['Buchsbaumzünsler', 2, '<p>Ab April die Büsche innen kontrollieren.</p>'], ['Düngen', 1, '<p>Im Frühling und im Frühsommer.</p>']].map(([titel, ebene, html], i) => ({ id: 'c' + i, thema_id: 't2', titel, ebene, html, sortierung: i })) }; },
      schritte: [
        { t: 'Im Nachschlagewerk findest du unser Wissen, geordnet nach Themen. Kurze Infos stehen gleich da.', f: async a => { await a.zeig('.kg-kachel:has([data-v="t1"])', 2600); } },
        { t: 'Auf ein Thema tippen, zum Beispiel «Garten & Pflanzen».', f: async a => { await a.tipp('[data-act="rub"][data-v="t2"]'); await a.warte(1400); } },
        { t: 'Eintrag antippen: Bei «Arbeitssicherheit» stehen Schutzausrüstung und Datenblatt.', f: async a => { await a.tipp('[data-act="open"][data-id="e1"]'); await a.warte(900); await a.zeig('[data-sec="sicher"] .meta', 2000); await a.zeig('[data-sec="sicher"] .doc', 1800); } },
        { t: 'Weiter unten steht, wie du das Produkt anwendest.', f: async a => { await a.zeig('[data-sec="anw"]', 2600); } },
        { t: 'Brauchst du etwas oft? Auf den Stern tippen. Dann steht es zuoberst bei deinen Favoriten.', f: async a => { await a.oben(); await a.warte(700); await a.tipp('[data-act="fav"]'); await a.warte(1100); } },
        { t: 'Du kannst auch suchen oder eine Frage stellen.', f: async a => { await a.tipp('[data-act="zurueck"]'); await a.schreib('#q', 'Wann darf ich spritzen?'); await a.warte(700); } },
        { t: '«KI-Antwort» antippen: Die Antwort kommt nur aus unseren Einträgen.', f: async a => { await a.tipp('[data-act="kiFragen"]'); await a.warte(3200); } },
        { t: 'Die Maschinen haben ein eigenes Tool. Es ist gleich aufgebaut.', f: async a => { await a.seite(null, 'wissen-live-v1.html', '', '.kg-kachel', 'maschinen-live-v1.html'); await a.warte(2200); } },
        { t: 'Maschine antippen: Nummer, Service und technische Daten.', f: async a => { await a.tipp('[data-act="open"][data-id="m1"]'); await a.warte(1200); await a.zeig('.stueckkarte', 2600); } },
        { t: 'Unten bei «Mehr» findest du Arbeitssicherheit und Anwendung.', f: async a => { await a.tipp('.mehr [data-k="sicher"]'); await a.warte(2000); } }
      ] },
    pend: { titel: 'Pendenzen', tool: 'pend', seite: 'pendenzen-app.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '#meine .pz', bild: gartenbild, sprich: 'Kies für den Sitzplatz bestellen',
      daten: () => ({ _std: { pendenz: { erledigt: false } },
        benutzer: [{ id: ICH, rolle: 'mitarbeitende', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster', recht_gruppe_id: 'g1' }],
        recht_gruppe: [{ id: 'g1', schluessel: 'va_bau', pendenzen_ansicht: 'mitarbeiter' }],
        pendenz_board: [{ id: 'b1', typ: 'person', besitzer_id: ICH }],
        pendenz_liste: [{ id: 'l1', board_id: 'b1', art_id: 'team', titel: 'Team-box' }, { id: 'l2', board_id: 'b1', art_id: 'notizen', titel: 'Notizen' }, { id: 'l3', board_id: 'b1', art_id: 'sammel', titel: 'App-Box' }],
        kunde: [{ id: 'k1', name: 'Familie Muster' }], pendenz_datei: [],
        pendenz: [
          { id: 'q1', liste_id: 'l1', titel: 'Bewässerung bei Familie Muster prüfen', notiz: 'Ein Regner hinten links läuft nicht.', kunde_id: 'k1', zeit: 1, zeit_sortierung: 1, sortierung: 1, erledigt: false, erstellt_am: '2027-06-16T15:00:00' },
          { id: 'q2', liste_id: 'l1', titel: 'Motorsäge in den Service bringen', notiz: null, zeit: 1, zeit_sortierung: 2, sortierung: 2, erledigt: false, erstellt_am: '2027-06-16T16:00:00' },
          { id: 'q3', liste_id: 'l2', titel: 'Grösse Arbeitshosen: 40', notiz: null, zeit: null, zeit_sortierung: null, sortierung: 1, erledigt: false, erstellt_am: '2027-05-03T08:00:00' }] }),
      schritte: [
        { t: 'Hier siehst du, was du heute noch erledigen musst.', f: async a => { await a.zeig('#meine', 2600); } },
        { t: 'Neue Pendenz: Text schreiben und rechts auf den dunklen Knopf tippen.', f: async a => { await a.schreib('#text', 'Schnur für die Absteckung kaufen'); await a.tipp('#speichern'); await a.warte(1500); } },
        { t: 'Oder sprechen: Mikrofon antippen, reden und nochmals antippen. Dann speichern.', f: async a => { await a.tipp('#mic'); await a.warte(2100); await a.tipp('#mic'); await a.warte(500); await a.tipp('#speichern'); await a.warte(1300); } },
        { t: 'Mit der Kamera nimmst du ein Foto dazu auf.', f: async a => { await a.schreib('#text', 'Platte ist gebrochen'); await a.zeig('#kam', 1000); await a.foto('#datei', 'bau-2'); await a.warte(900); await a.tipp('#speichern'); await a.warte(1500); } },
        { t: 'Pendenz antippen: Du siehst die Notiz und den Kunden.', f: async a => { await a.tipp('[data-det="q1"]'); await a.warte(2600); await a.tipp('.blatt [data-zu]'); } },
        { t: 'Erledigt? Links auf das Kreuz tippen, dann verschwindet sie.', f: async a => { await a.tipp('[data-erl="q1"]'); await a.warte(1500); } },
        { t: 'Muss es nicht heute sein? Antippen und «Zu Notizen verschieben».', f: async a => { await a.tipp('[data-det="q2"]'); await a.warte(1000); await a.tipp('.blatt [data-zu-ebene]'); await a.warte(1400); } },
        { t: 'Unter «Notizen» liegt alles, was du dir merken willst.', f: async a => { await a.tipp('[data-r="notiz"]'); await a.zeig('#meine', 2200); } },
        { t: 'Kein Netz auf der Baustelle? Trotzdem erfassen. Es wird später von selbst gesendet.', f: async a => { await a.oben(); await a.zeig('#netz', 2800); } }
      ] },
    werk: { titel: 'Werkzeuge', tool: 'werkzeuge', seite: 'werkzeuge-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.kg-kachel',
      daten: () => ({ benutzer: [{ id: ICH, rolle: 'mitarbeitende', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }], werkzeug_favorit: [] }),
      schritte: [
        { t: 'Hier findest du Rechner für Pool, Bau und Pflege.', f: async a => { await a.zeig('.kg-kachel:has(a[href^="werkzeug-pool-chlor"])', 2600); } },
        { t: 'Werkzeug antippen, zum Beispiel «Rechter Winkel».', f: async a => { await a.seite('a[href^="werkzeug-bau-diagonale"]', 'werkzeug-bau-diagonale-live-v1.html', '', '#t'); await a.warte(1200); } },
        { t: 'Zwei Seiten eingeben. Die dritte wird sofort gerechnet: 3 und 4 Meter ergeben 5 Meter.', f: async a => { await a.schreib('#r', '3'); await a.schreib('#s', '4'); await a.zeig('label.t', 2200); } },
        { t: 'Brauchst du ein Werkzeug oft? Auf den Stern tippen.', f: async a => { await a.tipp('.kgw-titel [data-stern]'); await a.warte(1200); } },
        { t: 'Zurück in der Liste steht es jetzt zuoberst, und auch auf deiner Startseite.', f: async a => { await a.seite('.kgw-zurueck', 'werkzeuge-live-v1.html', '', '.kg-kachel'); await a.zeig('.kg-kachel', 2400); } },
        { t: '«Kies-Gewicht»: Material wählen.', f: async a => { await a.seite('a[href^="werkzeug-bau-kies"]', 'werkzeug-bau-kies-live-v1.html', '', '#sorte'); await a.warte(500); await a.waehl('#sorte', '201'); await a.zeig('#sorte', 1400); } },
        { t: 'Mit Plus und Minus die Menge anpassen. Unten steht das Gewicht in Tonnen.', f: async a => { await a.tipp('[data-pm="m3"][data-schritt="0.5"]'); await a.tipp('[data-pm="m3"][data-schritt="0.5"]'); await a.zeig('.kgw-gross', 2600); } }
      ] },
    sicher: { titel: 'Notfall und Sicherheit', tool: 'sich', seite: 'sicherheit-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.asn-grid',
      rpc: { as_quittieren: (db, p) => { db.as_teilnahme.forEach(t => { if(t.id === p.p_teilnahme) t.quittiert_am = HEUTE + 'T09:32:00'; }); return true; } },
      daten: () => { const kurs = { id: 'ku1', art: 'intern', titel: 'Sicher arbeiten am Hang', von: '2027-06-15', bis: '2027-06-15', ort: 'Magazin', referent: 'Beat Beispiel', inhalt: 'Vor der Arbeit den Hang anschauen.\nNie direkt unter einer Maschine arbeiten.', fragen: [{ frage: 'Wo stehst du nie?', antworten: ['Unterhalb der Maschine', 'Seitlich mit Abstand'], richtig: 0 }] },
          alt = { id: 'ku2', art: 'extern', titel: 'Nothilfekurs', von: '2026-03-12', bis: '2026-03-12', ort: 'Thun' };
        return { benutzer: [{ id: ICH, rolle: 'mitarbeitende', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }],
          planer_person: [{ id: 'p1', name: 'Anna', benutzer_id: ICH, aktiv: true }],
          planer_einsatz: [ein('e1', 'p1', 'k1', HEUTE, HEUTE, { mit_person_id: null })],
          kunde: [{ id: 'k1', name: 'Familie Muster', strasse: 'Gartenweg 1', plz: '3600', ort: 'Thun', geo_lat: 46.75, geo_lon: 7.62 }],
          as_kurs: [kurs, alt], as_teilnahme: [{ id: 'at1', kurs_id: 'ku1', person_id: 'p1', quittiert_am: null, teilgenommen: true, gueltig_bis: null, kurs }, { id: 'at2', kurs_id: 'ku2', person_id: 'p1', quittiert_am: '2026-03-12T17:00:00', teilgenommen: true, gueltig_bis: '2028-03-12', kurs: alt }],
          app_einstellung: [{ schluessel: 'notfall', wert: JSON.stringify({ suva_url: '#', erste_hilfe: 'In jedem Fahrzeug und im Magazin', nummern: [{ name: 'Büro', tel: '033 000 00 00' }], spitaeler: [{ name: 'Spital Muster', adr: 'Spitalweg 1, 3600 Thun', lat: 46.765, lon: 7.63 }] }) },
            { schluessel: 'sicherheit_regeln', wert: JSON.stringify([{ titel: 'Grundregeln auf jeder Baustelle', text: '- Schutzausrüstung tragen\n- Baustelle absperren\n- Bei Gefahr: Stopp sagen' }, { titel: 'Leitern und Arbeiten in der Höhe', text: '- Leiter vor dem Gebrauch prüfen' }, { titel: 'Heben und Tragen', text: '- Schwere Sachen zu zweit tragen' }]) }] }; },
      schritte: [
        { t: 'Im Notfall: Auf der Startseite oben auf das rote Zeichen tippen. Dann bist du hier.', f: async a => { await a.warte(600); await a.zeig('#notfall .asq-kopf', 2600); } },
        { t: 'Nummer antippen, zum Beispiel 144 für die Sanität. Das Handy ruft direkt an.', f: async a => { await a.zeig('.asn-grid', 3000); } },
        { t: 'Hier steht dein Standort. Die Koordinaten kannst du der Sanität oder der Rega durchgeben.', f: async a => { await a.zeig('#notfall .asn-k', 3200); } },
        { t: 'Weiter unten: das nächste Spital mit Route und die Nummern von Knechtgarten.', f: async a => { await a.zeig('#notfall .asn-k:has(.asn-r)', 2200); await a.zeig('#notfall .asn-k:has(.asn-tel)', 1800); } },
        { t: 'Einen Unfall meldest du hier bei der SUVA. Danach das Büro informieren.', f: async a => { await a.zeig('#suva', 2800); } },
        { t: 'Nach einem internen Kurs erscheint oben ein gelber Balken. Antippen.', f: async a => { await a.oben(); await a.warte(600); await a.tipp('[data-asq]'); await a.warte(1400); } },
        { t: 'Inhalt lesen, Fragen beantworten, Haken setzen und quittieren.', f: async a => { await a.tipp('.asq-a[data-a="0"]'); await a.tipp('#asqCb'); await a.tipp('#asqGo'); await a.warte(1200); } },
        { t: 'Unter «Regeln & Merkblätter» liest du, wie wir sicher arbeiten.', f: async a => { await a.tipp('[data-rg="0"]'); await a.warte(2600); } },
        { t: 'Klebt ein QR-Code auf der Maschine? Hier scannen, dann siehst du ihre Schutzausrüstung.', f: async a => { await a.tipp('.asq-ov [data-zu]'); await a.zeig('#scanBtn', 2600); } }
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
