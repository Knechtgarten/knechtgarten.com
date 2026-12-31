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
  // Einführung vor dem ersten Login (einrichten.html): springt durch mehrere Tools, jedes mit den Musterdaten seines eigenen Films
  const zu = async (a, f, frage) => { const F = KG.filme[f]; Object.keys(a.db).forEach(k => delete a.db[k]); Object.assign(a.db, F.daten()); await a.leise(() => a.seite(null, F.seite, frage || F.frage, F.bereit)); };
  KG.filme = {
    neu: { titel: 'Das neue Knecht-Tool', blase: true, stimme: 'Sulafat', tool: 'home', seite: 'heute-live-v1.html', heute: HEUTE + 'T16:50:00', ich: ICH, bereit: '#einsatz .ez', lager: { 'kg-so-gehts': '1' }, bild: gartenbild, rpc: { recht_darf: () => false },
      daten: () => KG.filme.start.daten(),
      schritte: [
        { t: 'Das ist das neue Knecht-Tool. Alles für deine Arbeit ist jetzt an einem Ort.', f: async a => { await a.warte(900); } },
        { t: 'Die Startseite zeigt dir, wo du arbeitest und mit wem.', f: async a => { await a.zeig('[data-w="einsatz"]', 1600); } },
        { t: 'Der Einsatzplan ist auf dem Handy jetzt viel besser lesbar.', f: async a => { await zu(a, 'plan'); await a.zeig('.mq-z.ich', 1600); } },
        { t: 'Drehst du das Handy quer, siehst du die ganze Woche.', f: async a => { await a.drehen(true); await a.warte(1800); await a.leise(() => a.drehen(false)); } },
        { t: 'Auch deine Arbeitszeit erfasst du hier. Tippe dafür einfach auf den Tag.', f: async a => { await zu(a, 'zeit'); await a.tipp('.tag.heute'); await a.warte(1200); await a.leise(() => a.tipp('#ok')); } },
        { t: 'Adressen, Telefonnummern und Gartenfotos findest du bei den Kontakten.', f: async a => { await zu(a, 'kontakte'); await a.tipp('.k[data-id="k8"]'); await a.warte(1500); } },
        { t: 'TimeRocket und Tom’s Planner brauchst du bald nicht mehr.', f: async a => { await zu(a, 'start'); await a.warte(1200); } },
        { t: 'Als Nächstes holst du das Tool auf dein Handy.', f: async a => { await a.warte(1200); } }
      ] },
    start: { titel: 'Überblick Startseite', blase: true, stimme: 'Sulafat', tool: 'home', seite: 'heute-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#einsatz .ez', lager: { 'kg-so-gehts': '1' },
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
        { t: 'Das ist deine Startseite.', f: async a => { await a.warte(700); } },
        { t: '«Mein Einsatz» zeigt, wo du heute arbeitest und mit wem.', f: async a => { await a.zeig('[data-w="einsatz"]', 1600); } },
        { t: 'Mit den Pfeilen siehst du die nächsten Tage.', f: async a => { await a.tipp('[data-tagpf="1"]'); await a.warte(1200); await a.tipp('[data-tagpf="-1"]'); } },
        { t: 'Der kleine Pfeil öffnet die Details.', f: async a => { await a.tipp('.ezd'); await a.warte(900); } },
        { t: 'Von hier startest du auch die Navigation.', f: async a => { await a.zeig('.blatt .knoepfe', 1500); await a.leise(() => a.tipp('.blatt [data-zu]')); } },
        { t: 'Schreibe hier auf, was du nicht vergessen willst.', f: async a => { await a.schreib('#pzText', 'Kies nachbestellen'); await a.enter('#pzText'); await a.warte(1000); } },
        { t: 'Oder tippe auf das Mikrofon und sprich.', f: async a => { await a.zeig('#pzMic', 1500); } },
        { t: 'Die Leiste unten ist auf jeder Seite da.', f: async a => { await a.zeig('.kg-hl-haupt', 1800); } },
        { t: 'Im Schnellzugriff liegen deine wichtigsten Apps.', f: async a => { await a.zeig('[data-w="schnell"]', 1600); } },
        { t: 'Unter «Apps» findest du alle.', f: async a => { await a.tipp('[data-apps]'); await a.warte(1200); } },
        { t: 'Tippe auf den Stern. Dann kommt die App auf deine Startseite.', f: async a => { await a.tipp('[data-stern="werkzeuge"]'); await a.warte(900); } },
        { t: 'Mit «Start» kommst du immer zurück.', f: async a => { await a.tipp('[data-hl="start"]'); await a.warte(700); } },
        { t: 'Die neue App ist jetzt im Schnellzugriff.', f: async a => { await a.zeig('#schnell a[href^="werkzeuge"]', 1600); } },
        { t: 'Der rote Helm führt zu den Notfallnummern und zur Sicherheit.', f: async a => { await a.zeig('#nfKopf a', 1700); } },
        { t: 'Oben rechts ist das Menü.', f: async a => { await a.tipp('#menuBtn'); await a.warte(900); } },
        { t: 'Unter «So geht’s» findest du alle Filme.', f: async a => { await a.zeig('.mnu [data-so]', 1800); } }
      ] },
    plan: { titel: 'Einsatzplaner ansehen', blase: true, stimme: 'Sulafat', tool: 'plan', seite: 'einsatzplaner-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '.mq-b',
      daten: () => ({ ...team('va_bau', 'K'),
        planer_magazin: [['kurz', 'Anhänger wischen'], ['kurz', 'Schläuche aufrollen'], ['mittel', 'Plattenlager aufräumen'], ['lang', 'Werkstatt putzen']].map(([dauer, titel], i) => ({ id: 'm' + i, titel, dauer, sort: i, erledigt_am: null, prio: 0, liste: [] })) }),
      schritte: [
        { t: 'Der Einsatzplaner zeigt, wer heute wo arbeitet.', f: async a => { await a.warte(700); } },
        { t: 'Du stehst immer zuoberst.', f: async a => { await a.zeig('.mq-z.ich', 1600); } },
        { t: 'Darunter kommt das ganze Team.', f: async a => { await a.zeig('.mq-body', 1600); } },
        { t: 'Wische nach links für den nächsten Tag.', f: async a => { await a.wisch('#mqWisch', -190); await a.warte(1200); await a.wisch('#mqWisch', -190); await a.warte(800); } },
        { t: '«Heute» bringt dich wieder zurück.', f: async a => { await a.tipp('#mqHeute'); await a.warte(700); } },
        { t: 'Drehe das Handy quer. Dann siehst du die ganze Woche.', f: async a => { await a.drehen(true); await a.warte(1800); } },
        { t: 'Hier wechselst du zwischen Tag, Woche und Monat.', f: async a => { await a.tipp('[data-mqz="monat"]'); await a.warte(1500); await a.tipp('[data-mqz="woche"]'); await a.warte(700); await a.leise(() => a.drehen(false)); } },
        { t: '«Mein Einsatz» zeigt nur deine eigene Tagesliste.', f: async a => { await a.tipp('#mqEin'); await a.warte(1600); } },
        { t: 'Der kleine Pfeil öffnet die Details.', f: async a => { await a.tipp('[data-mzd]'); await a.warte(900); } },
        { t: 'Hier siehst du Adresse und Notiz. Auch die Navigation startest du hier.', f: async a => { await a.zeig('.m-det-in', 1600); await a.leise(async () => { await a.tipp('.m-det [data-zu]'); await a.tipp('#mZurPlan'); }); } },
        { t: 'Unter «Magazin» findest du Arbeiten für zwischendurch.', f: async a => { await a.tipp('#mqMag'); await a.warte(900); } },
        { t: 'Wähle, wie viel Zeit du hast.', f: async a => { await a.tipp('[data-mk="mittel"]'); await a.warte(1300); await a.leise(() => a.tipp('#magZur')); } },
        { t: 'Das Haus bringt dich zurück zur Startseite.', f: async a => { await a.zeig('.mq-home', 1600); } }
      ] },
    planpc: { titel: 'Einsatzplaner am PC', blase: true, stimme: 'Sulafat', fuer: 'Pflege und Poolservice: eigene Termine planen', breit: true, tool: 'plan', seite: 'einsatzplaner-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#tl .bar', bereitKlick: '#todayB', d0: '2027-04-19',
      daten: () => { const d = team('va_pflege', 'E'); Object.assign(d.planer_person[0], { gruppe_id: 'gp', sortierung: 0, farbe: KG.planerTeams.gartenpflege[2] || KG.planerTeams.gartenpflege[0] }); Object.assign(d.planer_person[1], { farbe: KG.planerTeams.gartenbau[0] }); d.planer_person.forEach(p => { p.ist_vorarbeiter = false; });   /* ohne die roten «Personal fehlt»-Punkte, lenkt nur ab */
        d.planer_einsatz = d.planer_einsatz.filter(e => !['e1', 'e2', 'h1'].includes(e.id)).concat(
          ein('e1', 'p1', 'k1', '2027-06-14', '2027-06-16', { notiz: 'Rasen mähen, Beete jäten.' }), ein('e2', 'p1', 'k2', '2027-06-17', '2027-06-17', { notiz: 'Hecke schneiden. Schlüssel beim Nachbarn.' }),
          ein('e8', 'p2', 'k2', '2027-06-14', '2027-06-24'), ein('o1', 'p1', 'k3', '2027-06-25', '2027-06-25', { art: 'termin', abgemacht: false, notiz: 'Rosen schneiden und düngen.' })); return d; },
      schritte: [
        { t: 'Links steht das Team, oben sind die Tage.', f: async a => { await a.warte(900); } },
        { t: 'Ändern kannst du nur deine eigene Zeile.', f: async a => { await a.zeig('.row[data-mid="p1"]', 1800); } },
        { t: 'Hier wechselst du die Ansicht.', f: async a => { await a.klick('[data-z="quartal"]'); await a.warte(1200); await a.klick('[data-z="woche"]'); await a.warte(900); } },
        { t: 'Mit den Pfeilen blätterst du.', f: async a => { await a.klick('#nextB'); await a.warte(1200); } },
        { t: '«Heute» bringt dich zurück.', f: async a => { await a.klick('#todayB'); await a.warte(700); } },
        { t: 'Klicke auf einen Balken. Rechts gehen die Details auf.', f: async a => { await a.klick('.bar[data-id="e2"]'); await a.zeig('.sidepanel', 1600); await a.leise(async () => { await a.klick('#pX'); await a.klick('#nextB'); await a.warte(500); }); } },
        { t: 'Klicke in deiner Zeile auf einen freien Tag.', f: async a => { await a.klick({ p: 'p1', tag: '2027-06-21' }); await a.warte(900); } },
        { t: 'Wähle «Auftrag».', f: async a => { await a.klick('.leiste [data-art="termin"]'); await a.warte(700); } },
        { t: 'Suche den Kunden und klicke ihn an. Der Termin ist gespeichert.', f: async a => { await a.schreib('#pKunde', 'Linden'); await a.warte(500); await a.klick('.kwahl .kw'); await a.warte(1000); } },
        { t: 'Hier schreibst du die Notiz.', f: async a => { await a.schreib('#pNotiz', 'Bewässerung prüfen'); await a.warte(900); } },
        { t: 'Hier änderst du die Zeit. Gespeichert wird von selbst.', f: async a => { await a.zeig('.pzeit', 1600); await a.leise(() => a.klick('#pX')); } },
        { t: 'Zum Verschieben ziehst du den Balken auf einen anderen Tag.', f: async a => { await a.zug({ p: 'p1', tag: '2027-06-21' }, { p: 'p1', tag: '2027-06-23' }); await a.warte(900); } },
        { t: 'Am Rand ziehst du ihn länger oder kürzer.', f: async a => { await a.zug({ p: 'p1', tag: '2027-06-23', h: .975 }, { p: 'p1', tag: '2027-06-24', h: .975 }); await a.warte(900); } },
        { t: 'Gestreift heisst: noch zu planen. Klicke mit der rechten Maustaste darauf.', f: async a => { await a.klick('.bar[data-id="o1"]', { rechts: true }); await a.warte(900); } },
        { t: 'Wähle den Tag und klicke auf «Terminieren».', f: async a => { await a.klick('#abOk'); await a.warte(900); } },
        { t: 'Zum Löschen klickst du mit der rechten Maustaste auf den Balken.', f: async a => { await a.klick({ p: 'p1', tag: '2027-06-23' }, { rechts: true }); await a.warte(700); } },
        { t: 'Dann auf den Abfalleimer.', f: async a => { await a.klick('.cmpop [data-cm="del"]'); await a.warte(1200); } },
        { t: 'Mit der Suche findest du jeden Kunden.', f: async a => { await a.schreib('#qIn', 'Seerose'); await a.warte(1200); } },
        { t: 'Die Legende erklärt Farben und Zeichen.', f: async a => { await a.zeig('#legB', 1600); } }
      ] },
    kal: { titel: 'Kalender: eigene Termine', blase: true, stimme: 'Sulafat', fuer: 'Pflege und Poolservice', tool: 'plan', seite: 'kalender-live-v1.html', heute: HEUTE + 'T07:05:00', ich: ICH, bereit: '#grid .ev',
      daten: () => { const d = team('va_pflege', 'E'); d.planer_einsatz = [
        ein('a1', 'p1', 'k1', '2027-06-14', '2027-06-15', { notiz: 'Rasen mähen, Beete jäten.' }), { ...ein('a2', 'p1', 'k3', '2027-06-16', '2027-06-16'), ende: '2027-06-16T12:00:00' },
        { ...ein('a3', 'p1', 'k2', HEUTE, HEUTE, { art: 'termin', notiz: 'Hecke schneiden. Schlüssel beim Nachbarn.' }), beginn: HEUTE + 'T13:00:00', ende: HEUTE + 'T16:00:00' },
        { ...ein('a4', 'p1', 'k3', '2027-06-18', '2027-06-18', { art: 'termin', abgemacht: false, notiz: 'Rosen schneiden und düngen.' }), beginn: '2027-06-18T09:00:00', ende: '2027-06-18T11:00:00' }]; return d; },
      schritte: [
        { t: 'Der Kalender zeigt deine Woche.', f: async a => { await a.warte(900); } },
        { t: 'Tippe auf einen Termin.', f: async a => { await a.zieh('.ev[data-id="a3"]'); await a.warte(900); } },
        { t: 'Hier siehst du Adresse, Notiz und Fotos.', f: async a => { await a.warte(1200); await a.leise(() => a.tipp('#sh [data-a="zu"]')); } },
        { t: 'Mit dem Plus machst du einen neuen Termin.', f: async a => { await a.tipp('#fab'); await a.warte(700); } },
        { t: 'Suche den Kunden und tippe ihn an.', f: async a => { await a.schreib('#fT', 'Muster'); await a.warte(600); await a.tipp('.vorsch [data-k="k1"]'); } },
        { t: 'Schalte «Ganzer Tag» aus und wähle die Zeit.', f: async a => { await a.tipp('#sh [data-a="ganz"]'); await a.waehl('[data-z="sh"]', '08'); await a.waehl('[data-z="eh"]', '10'); } },
        { t: 'Schreibe auf, was zu tun ist.', f: async a => { await a.tipp('#sh [data-a="n"]'); await a.schreib('#fN', 'Bewässerung prüfen'); } },
        { t: 'Jetzt speichern.', f: async a => { await a.tipp('#sh [data-a="ok"]'); await a.warte(1200); } },
        { t: 'Zum Verschieben hältst du den Termin gedrückt und ziehst ihn.', f: async a => { await a.zieh('.col[data-d="2027-06-17"] .ev:not([data-id="a3"])', 65, 240); await a.warte(1200); } },
        { t: 'Unter «Zu planen» liegen Arbeiten ohne festen Termin.', f: async a => { await a.tipp('#tP'); await a.warte(1200); } },
        { t: 'Tippe auf die Arbeit.', f: async a => { await a.zieh('.ev.plan'); await a.warte(900); } },
        { t: 'Mit «Einplanen» wählst du Tag und Zeit.', f: async a => { await a.tipp('#sh [data-a="ein"]'); await a.warte(1300); } },
        { t: 'Speichern, und der Termin ist fest.', f: async a => { await a.tipp('#sh [data-a="ok"]'); await a.warte(1200); } },
        { t: 'Wische nach links für die nächste Woche.', f: async a => { await a.wisch('#wk', -190); await a.warte(900); } },
        { t: 'Mit der Lupe findest du jeden Termin.', f: async a => { await a.zeig('#lupe', 1600); } }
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
    foto: { titel: 'Fotos aufnehmen', blase: true, stimme: 'Sulafat', tool: 'foto', seite: 'fotos-live-v1.html', heute: HEUTE + 'T10:15:00', ich: ICH, bereit: '#cAus:not([disabled])', bild: gartenbild, kamera: 'bau-1', rpc: { recht_darf: () => false },
      daten: () => ({ benutzer: [{ id: ICH, anzeigename: 'Anna Muster', email: 'anna@muster.ch', rolle: 'mitarbeitende', aktiv: true }], pflege_foto: [] }),
      fn: { fotos: b => b.aktion === 'ziele' ? { ziele: [{ kunde_id: 'k1', name: 'Muster Maria, Thun', info: 'Einsatz heute', distanz: 20 }, { kunde_id: 'k2', name: 'Beispiel Bruno, Steffisburg', info: 'Einsatz heute', distanz: 4200 }], naechste: 'k1' } : { ok: true } },
      schritte: [
        { t: 'Tippst du unten auf «Foto», ist die Kamera gleich offen.', f: async a => { await a.warte(1200); } },
        { t: 'Hier wählst du, was du fotografierst: Vorher, Baustelle oder Fertig.', f: async a => { await a.tipp('#cam [data-zp="fertig"]'); await a.warte(700); await a.tipp('#cam [data-zp="bau"]'); await a.warte(700); } },
        { t: 'Jetzt nur noch abdrücken. Du kannst mehrere Fotos machen.', f: async a => { await a.tipp('#cAus'); await a.warte(900); await a.tipp('#cAus'); await a.warte(900); } },
        { t: 'Tippe auf «Weiter».', f: async a => { await a.tipp('#cWeiter button'); await a.warte(1200); } },
        { t: 'Liegt ein Foto quer, drehst du es hier.', f: async a => { await a.zeig('[data-dreh="0"]', 1200); } },
        { t: 'Die Baustelle ist nach deinem Standort gewählt. Stimmt sie nicht, tippe eine andere an oder suche den Kunden.', f: async a => { await a.zeig('[data-z="k1"]', 1500); } },
        { t: 'Jetzt ablegen. Die Fotos liegen beim Kunden und im Google Drive.', f: async a => { await a.tipp('#bAblegen'); await a.warte(2600); } },
        { t: 'Weitere Fotos gehen zwei Stunden lang an die gleiche Baustelle.', f: async a => { await a.tipp('#bWeiter'); await a.warte(900); await a.zeig('#cZiel', 1300); } }
      ] },
    doku: { titel: 'Dokumente: GAV und Reglement', blase: true, stimme: 'Sulafat', tool: 'doku', seite: 'doku-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.kg-kzeile',
      // Erfundene, neutrale Texte: der Film läuft ohne Anmeldung, darum nie das echte Reglement
      daten: () => { const T = [['Zeiterfassung', 'Hier steht, wie und bis wann du deine Stunden erfasst.'], ['Arbeitsstart und Arbeitsschluss', 'Hier steht, wann der Arbeitstag beginnt und wie der Arbeitsweg zählt.'], ['Mittagspause', 'Hier steht, wie lange die Pause dauert.'], ['Bekleidung', 'Hier steht, welche Kleider du bekommst und was du selber kaufst.'], ['Krankheit', 'Hier steht, wem du dich meldest und ab wann es ein Arztzeugnis braucht.'], ['Unfall', 'Hier steht, was nach einem Unfall zu tun ist.'], ['Spesenregelung', 'Hier steht, welche Auslagen vergütet werden.'], ['Ferienregelung', 'Hier steht, bis wann du Ferien eingibst und wann Sperrzeit ist.'], ['Schäden', 'Hier steht, was du bei einem Schaden machst.']].map(([titel, t]) => ({ titel, html: `<p>${t}</p><p>Das ist ein Mustertext für den Film. Den richtigen Text findest du im Tool.</p>` }));
        return { benutzer: [{ id: ICH, rolle: 'mitarbeiter', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }],
          doku_ordner: [{ id: 'o1', name: 'Mitarbeiter', farbe: 'violett', sortierung: 1, fuer_alle: true }],
          doku_vorlage: [{ id: 'v1', ordner_id: 'o1', ordner: { name: 'Mitarbeiter' }, schluessel: 'gav', name: 'Gesamtarbeitsvertrag (GAV)', beschreibung: 'GAV Grüne Branche', art: 'pdf', stand: '2027-01-01', datei_pfad: 'gav.pdf', sortierung: 1 },
            { id: 'v2', ordner_id: 'o1', ordner: { name: 'Mitarbeiter' }, schluessel: 'reglement', name: 'Reglement / Firmenordnung', beschreibung: 'Arbeitszeit, Spesen, Ferien, Kleider und mehr', art: 'abschnitte', stand: '2027-01-01', datei_pfad: 'r.pdf', sortierung: 2 }],
          doku_version: [{ id: 'd1', vorlage_id: 'v2', datei_pfad: 'r.pdf', stand: '2027-01-01', inhalt: T }] }; },
      schritte: [
        { t: 'Hier findest du die Dokumente für alle Mitarbeitenden.', f: async a => { await a.zeig('.kg-kachel', 1600); } },
        { t: 'Tippe auf das Reglement. Es öffnet sich zum Lesen.', f: async a => { await a.seite('.kg-kzeile[href*="v=v2"]', 'doku-datei-live-v1.html', '?v=v2', '.dl-inh a'); await a.warte(1200); } },
        { t: 'Tippe im Inhalt auf ein Thema.', f: async a => { await a.tipp('.dl-inh a[data-t="7"]'); await a.warte(1800); } },
        { t: 'Mit «Inhalt» kommst du zurück zur Übersicht.', f: async a => { await a.tipp('#lAuf'); await a.warte(1200); await a.oben(); } },
        { t: 'Hier lädst du das Reglement als PDF herunter.', f: async a => { await a.zeig('#lPdf', 1600); } },
        { t: 'Oben links geht es zurück.', f: async a => { await a.seite('#ordnerLink', 'doku-live-v1.html', '', '.kg-kzeile'); await a.warte(700); } },
        { t: 'Tippe auf den Gesamtarbeitsvertrag, kurz GAV.', f: async a => { await a.seite('.kg-kzeile[href*="v=v1"]', 'doku-datei-live-v1.html', '?v=v1', '#oeffnenBtn'); await a.warte(700); } },
        { t: 'Mit «Öffnen» kannst du ihn lesen.', f: async a => { await a.zeig('#oeffnenBtn', 1600); } }
      ] },
    wissen: { titel: 'Nachschlagewerk und Maschinen', blase: true, stimme: 'Sulafat', tool: 'wissen', seite: 'wissen-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.nwstart .kg-kachel',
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
        { t: 'Hier findest du unser Wissen, geordnet nach Themen.', f: async a => { await a.zeig('.kg-kachel:has([data-v="t1"])', 1600); } },
        { t: 'Tippe auf ein Thema.', f: async a => { await a.tipp('[data-act="rub"][data-v="t2"]'); await a.warte(1200); } },
        { t: 'Tippe auf einen Eintrag.', f: async a => { await a.tipp('[data-act="open"][data-id="e1"]'); await a.warte(900); } },
        { t: 'Hier stehen die Schutzausrüstung und das Datenblatt.', f: async a => { await a.zeig('[data-sec="sicher"] .meta', 1500); await a.zeig('[data-sec="sicher"] .doc', 1500); } },
        { t: 'Weiter unten steht, wie du das Produkt anwendest.', f: async a => { await a.zeig('[data-sec="anw"]', 1800); await a.leise(() => a.oben()); } },
        { t: 'Tippe auf den Stern. Dann steht der Eintrag bei deinen Favoriten.', f: async a => { await a.warte0(500); await a.tipp('[data-act="fav"]'); await a.warte(900); await a.leise(() => a.tipp('[data-act="zurueck"]')); } },
        { t: 'Du kannst auch suchen oder eine Frage stellen.', f: async a => { await a.schreib('#q', 'Wann darf ich spritzen?'); await a.warte(700); } },
        { t: 'Tippe auf «KI-Antwort». Sie kommt nur aus unseren Einträgen.', f: async a => { await a.tipp('[data-act="kiFragen"]'); await a.warte(2800); } },
        { t: 'Die Maschinen haben ein eigenes Tool.', f: async a => { await a.seite(null, 'wissen-live-v1.html', '', '.kg-kachel', 'maschinen-live-v1.html'); await a.warte(900); } },
        { t: 'Tippe auf eine Maschine.', f: async a => { await a.tipp('[data-act="open"][data-id="m1"]'); await a.warte(1000); } },
        { t: 'Hier siehst du Nummer, Service und technische Daten.', f: async a => { await a.zeig('.stueckkarte', 1800); } },
        { t: 'Unter «Mehr» findest du Arbeitssicherheit und Anwendung.', f: async a => { await a.tipp('.mehr [data-k="sicher"]'); await a.warte(1800); } }
      ] },
    pend: { titel: 'Pendenzen', blase: true, stimme: 'Sulafat', tool: 'pend', seite: 'pendenzen-app.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '#meine .pz', bild: gartenbild, sprich: 'Kies für den Sitzplatz bestellen',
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
        { t: 'Hier siehst du, was heute zu erledigen ist.', f: async a => { await a.zeig('#meine', 1600); } },
        { t: 'Schreibe hier eine neue Pendenz.', f: async a => { await a.schreib('#text', 'Schnur für die Absteckung kaufen'); } },
        { t: 'Mit dem dunklen Knopf speicherst du sie.', f: async a => { await a.tipp('#speichern'); await a.warte(1200); } },
        { t: 'Oder tippe auf das Mikrofon und sprich.', f: async a => { await a.tipp('#mic'); await a.warte(2100); } },
        { t: 'Tippe nochmals darauf. Dann speichern.', f: async a => { await a.tipp('#mic'); await a.warte(400); await a.tipp('#speichern'); await a.warte(1000); await a.leise(() => a.schreib('#text', 'Platte ist gebrochen')); } },
        { t: 'Mit der Kamera nimmst du ein Foto dazu auf.', f: async a => { await a.zeig('#kam', 1200); await a.foto('#datei', 'bau-2'); await a.warte(900); await a.leise(() => a.tipp('#speichern')); await a.warte(1200); } },
        { t: 'Tippe auf eine Pendenz, um sie zu öffnen.', f: async a => { await a.tipp('[data-det="q1"]'); await a.warte(900); } },
        { t: 'Hier siehst du die Notiz und den Kunden.', f: async a => { await a.zeig('.blatt .in', 1500); await a.leise(() => a.tipp('.blatt [data-zu]')); } },
        { t: 'Tippe auf das Kreuz, wenn sie erledigt ist.', f: async a => { await a.tipp('[data-erl="q1"]'); await a.warte(1300); } },
        { t: 'Muss es nicht heute sein? Tippe auf die Pendenz.', f: async a => { await a.tipp('[data-det="q2"]'); await a.warte(900); } },
        { t: 'Verschiebe sie zu den Notizen.', f: async a => { await a.tipp('.blatt [data-zu-ebene]'); await a.warte(1200); } },
        { t: 'Unter «Notizen» liegt alles, was du dir merken willst.', f: async a => { await a.tipp('[data-r="notiz"]'); await a.warte(1200); await a.oben(); } },
        { t: 'Ohne Netz kannst du trotzdem erfassen. Gesendet wird später von selbst.', f: async a => { await a.zeig('#netz', 1600); } }
      ] },
    werk: { titel: 'Werkzeuge', blase: true, stimme: 'Sulafat', tool: 'werkzeuge', seite: 'werkzeuge-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.kg-kachel',
      daten: () => ({ benutzer: [{ id: ICH, rolle: 'mitarbeitende', aktiv: true, email: 'anna@muster.ch', anzeigename: 'Anna Muster' }], werkzeug_favorit: [] }),
      schritte: [
        { t: 'Hier findest du Rechner für Pool, Bau und Pflege.', f: async a => { await a.warte(900); } },
        { t: 'Tippe auf ein Werkzeug, zum Beispiel «Rechter Winkel».', f: async a => { await a.seite('a[href^="werkzeug-bau-diagonale"]', 'werkzeug-bau-diagonale-live-v1.html', '', '#t'); await a.warte(900); } },
        { t: 'Gib zwei Seiten ein.', f: async a => { await a.schreib('#r', '3'); await a.schreib('#s', '4'); } },
        { t: 'Die dritte Seite wird sofort gerechnet.', f: async a => { await a.zeig('label.t', 1800); } },
        { t: 'Brauchst du ein Werkzeug oft? Tippe auf den Stern.', f: async a => { await a.tipp('.kgw-titel [data-stern]'); await a.warte(900); await a.leise(() => a.seite('.kgw-zurueck', 'werkzeuge-live-v1.html', '', '.kg-kachel')); } },
        { t: 'Jetzt steht es zuoberst und auch auf deiner Startseite.', f: async a => { await a.zeig('.kg-kachel', 1800); } },
        { t: 'Tippe auf «Kies-Gewicht».', f: async a => { await a.seite('a[href^="werkzeug-bau-kies"]', 'werkzeug-bau-kies-live-v1.html', '', '#sorte'); await a.warte(500); } },
        { t: 'Wähle das Material.', f: async a => { await a.waehl('#sorte', '201'); await a.warte(700); } },
        { t: 'Passe die Menge an.', f: async a => { await a.tipp('[data-pm="m3"][data-schritt="0.5"]'); await a.tipp('[data-pm="m3"][data-schritt="0.5"]'); } },
        { t: 'Hier steht das Gewicht in Tonnen.', f: async a => { await a.zeig('.kgw-gross', 1800); } }
      ] },
    sicher: { titel: 'Notfall und Sicherheit', blase: true, stimme: 'Sulafat', tool: 'sich', seite: 'sicherheit-live-v1.html', heute: HEUTE + 'T09:30:00', ich: ICH, bereit: '.asn-grid',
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
        { t: 'Im Notfall tippst du auf der Startseite auf den roten Helm. Dann bist du hier.', f: async a => { await a.warte(900); } },
        { t: 'Tippe auf eine Nummer. Das Handy ruft direkt an.', f: async a => { await a.zeig('.asn-grid', 1800); } },
        { t: 'Hier steht dein Standort. Gib die Koordinaten am Telefon durch.', f: async a => { await a.zeig('#notfall .asn-k', 1800); } },
        { t: 'Hier ist das nächste Spital mit der Route.', f: async a => { await a.zeig('#notfall .asn-k:has(.asn-r)', 1800); } },
        { t: 'Und hier sind unsere eigenen Notfallnummern.', f: async a => { await a.zeig('#notfall .asn-k:has(.asn-tel)', 1800); } },
        { t: 'Einen Unfall meldest du hier bei der SUVA. Informiere danach das Büro.', f: async a => { await a.zeig('#suva', 1800); await a.leise(() => a.oben()); } },
        { t: 'Nach einem Kurs erscheint oben ein gelber Balken. Tippe darauf.', f: async a => { await a.warte0(500); await a.tipp('[data-asq]'); await a.warte(1000); } },
        { t: 'Lies den Inhalt und beantworte die Fragen.', f: async a => { await a.tipp('.asq-a[data-a="0"]'); await a.warte(500); } },
        { t: 'Setze den Haken und tippe auf «Quittieren».', f: async a => { await a.tipp('#asqCb'); await a.tipp('#asqGo'); await a.warte(1200); } },
        { t: 'Hier liest du, wie wir sicher arbeiten.', f: async a => { await a.tipp('[data-rg="0"]'); await a.warte(2400); await a.leise(() => a.tipp('.asq-ov [data-zu]')); } },
        { t: 'Auf vielen Maschinen klebt ein QR-Code. Scanne ihn hier. Dann siehst du die Schutzausrüstung.', f: async a => { await a.zeig('#scanBtn', 1800); } }
      ] },
    zeit: { titel: 'Zeit erfassen', blase: true, stimme: 'Sulafat', tool: 'zeit', seite: 'zeit-live-v1.html', heute: '2027-06-17T16:50:00', ich: ICH, bereit: '.tag.heute',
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
        { t: 'Unter «Zeit» erfasst du deine Arbeitszeit.', f: async a => { await a.zeig('[data-hl="zeit"]', 1600); } },
        { t: 'Hier siehst du die aktuelle Woche. Heute ist dunkel umrandet.', f: async a => { await a.zeig('.tag.heute', 1600); } },
        { t: 'Vergessene Tage sind rot.', f: async a => { await a.zeig('.tag.fehlt', 1600); } },
        { t: 'Tippe am Feierabend auf den heutigen Tag.', f: async a => { await a.tipp('.tag.heute'); await a.warte(700); } },
        { t: 'Stelle den Beginn ein. Ziehe dazu am Rad.', f: async a => { await a.rad('[data-k="b"].rw', '06:45'); } },
        { t: 'Passe Znüni und Mittag mit Minus und Plus an.', f: async a => { await a.tipp('.st[data-k="m"] [data-d="-1"]'); await a.warte(500); } },
        { t: 'Stelle das Ende ein.', f: async a => { await a.rad('[data-k="e"].rw', '16:30'); } },
        { t: 'Das Total wird selber gerechnet.', f: async a => { await a.zeig('#erg', 1500); } },
        { t: 'Tippe auf «Erfassen». Fertig.', f: async a => { await a.tipp('#ok'); await a.warte(1200); } },
        { t: 'Vertippt? Tippe den Tag nochmals an.', f: async a => { await a.tipp('.tag.heute'); await a.warte(700); } },
        { t: 'Ändere die Zeit und speichere.', f: async a => { await a.rad('[data-k="e"].rw', '16:45'); } },
        { t: 'Mit dem Abfalleimer löschst du den Tag.', f: async a => { await a.zeig('#del', 1600); await a.leise(() => a.tipp('#ok')); } },
        { t: 'Einen Tag vergessen? Tippe darauf und trage ihn nach.', f: async a => { await a.tipp('[data-tag="2027-06-15"]'); await a.warte(900); await a.leise(() => a.tipp('#ok')); } },
        { t: 'Das geht sieben Tage zurück. Danach hilft das Büro.', f: async a => { await a.warte(700); } },
        { t: 'Schule, Kurs oder Ausflug? Öffne den Tag.', f: async a => { await a.tipp('[data-tag="2027-06-14"]'); await a.warte(700); } },
        { t: 'Wechsle auf «Fixtag» und wähle aus, was es war.', f: async a => { await a.tipp('#seg [data-m="fix"]'); await a.tipp('#fart [data-f="kurs"]'); await a.tipp('#fant [data-a="ganz"]'); await a.leise(() => a.tipp('#ok')); } },
        { t: 'Du arbeitest nicht? Tippe auf das Minus.', f: async a => { await a.tipp('[data-abw="2027-06-18"]'); await a.warte(700); } },
        { t: 'Schreibe den Grund. Das Büro trägt die Abwesenheit im Planer ein.', f: async a => { await a.schreib('#grund', 'Arzt'); await a.leise(() => a.tipp('#ok')); await a.leise(() => a.oben()); } },
        { t: 'Oben siehst du deinen Saldo und deine Ferien.', f: async a => { await a.zeig('#stand', 1600); } },
        { t: '«Mein Monat» zeigt alle Tage und die Summen.', f: async a => { await a.tipp('.tab[data-v="monat"]'); await a.zeig('#inhalt .sum', 1600); a.db.zeit_monat = [{ id: 'm1', benutzer_id: ICH, monat: '2027-05-01', frei_am: '2027-06-03T08:00:00', einwand: null, verlauf: [] }]; await a.leise(() => a.tipp('.tab[data-v="woche"]')); } },
        { t: 'Nach dem Monatsende gibt dir das Büro den Monat zum Visieren.', f: async a => { await a.zeig('#visum .abschl', 1800); } },
        { t: 'Stimmt etwas nicht? Melde es hier.', f: async a => { await a.zeig('[data-vnein]', 1600); } },
        { t: 'Stimmt alles? Tippe auf «Visieren».', f: async a => { await a.tipp('[data-visum]'); await a.warte(1200); await a.leise(() => a.oben()); } },
        { t: 'Alle Filme findest du auf der Startseite im Menü oben rechts.', f: async a => { await a.zeig('[data-hl="start"]', 1600); } }
      ] }
  };
})();
