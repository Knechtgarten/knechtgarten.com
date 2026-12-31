/* kg-stil.js – gemeinsamer Stil für ALLE Knechtgarten-Tools (Vorlage: Offerten-Tool, Tool C).
   Einbinden im <head> direkt nach kg-pw-schutz.js:
     <script src="/kg-stil.js?v=1"></script>

   1) KG.pfade: die Knopf-Icons (Stift, Abfalleimer, Kopieren, Foto, Schloss …) als SVG-Pfade,
      24x24, Linie 1.5px, keine Füllung, Farbe über currentColor. Nie neu zeichnen, immer von hier.
      KG.icon('edit', 14) liefert das fertige <svg>.
   2) Tools mit eigener Icon-Liste übernehmen die Formen:
      - Sprite mit <symbol id="i-…">: wird beim Laden automatisch umgestellt.
      - JS-Objekt mit Pfaden (z. B. ICONS im Wissens-Tool): direkt danach KG.uebernehmen(ICONS).
   3) Runder Icon-Knopf wie .icobtn im Offerten-Tool: Klasse .kg-ibtn (Löschen: .kg-ibtn.danger).
   Überschrift-Icons (z. B. bei aufklappbaren Abschnitten) dürfen eigene sein – hier geht es um Knöpfe. */
try { sessionStorage.removeItem("kg-test"); } catch(e){}   // Rest der früheren Zeit-Testumgebung (entfernt 2026-12-16)
(function(){
  const P = {
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M5 15V5a1.5 1.5 0 0 1 1.5-1.5H15"/>',
    foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
    kamera: '<path d="M3.5 8a1.5 1.5 0 0 1 1.5-1.5h2.5L9 4.5h6l1.5 2H19A1.5 1.5 0 0 1 20.5 8v10A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z"/><circle cx="12" cy="13" r="3.5"/>',
    lock: '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    sanduhr: '<path d="M6 3h12M6 21h12M8 3l4 9-4 9M16 3l-4 9 4 9"/>',
    phone: '<path d="M5 3.5h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.8 6.8l1.4-2.2 4.3 1.7V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.1A1.5 1.5 0 0 1 5 3.5z"/>',
    unlock: '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.8"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    check2: '<path d="M3 12.5l4 4L13 9"/><path d="M11 15.5l1 1L21 7"/>',   // zwei Häkchen (Offerte zugesagt)
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    abmelden: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
    frage: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.7M12 16.8v.2"/>',   // In Abklärung
    blase: '<path d="M4.5 6h15v10H10.5L6.5 19.5V16h-2z"/><path d="M8.6 11h.01M12 11h.01M15.4 11h.01" stroke-width="2"/>',   // Notiz «In Abklärung» (Sprechblase)
    nullbetrag: '<text x="12" y="15.2" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="-.3" fill="currentColor" stroke="none" font-family="system-ui,Segoe UI,sans-serif">0.00</text>',   // Offerte unvollständig (Zeilen mit 0)
    halbkreis: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',   // noch nicht fertig (Offerte: noch offen)
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    undo: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    zurueck: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    schrittZurueck: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',   // Zurück (eigene Schritte, kg-verlauf.js)
    schrittVor: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',   // Vorwärts
    verlauf: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',   // Verlauf (Uhr)
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    suche: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    buch: '<path d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1v13c-2.5-1-6-1-9 1-3-2-6.5-2-9-1z"/><path d="M12 6.5v13"/>',
    rechnung: '<path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    notiz: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h6"/>',
    haus: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',   // Objekt/Liegenschaft (Pflegekarte, 2026-12-02)
    plus: '<path d="M12 5v14M5 12h14"/>',
    teilen: '<path d="M12 15V3M8.5 6.5L12 3l3.5 3.5"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>',
    punkte: '<path d="M12 5.5v.01M12 12v.01M12 18.5v.01"/>',
    punkteq: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01"/>',
    minus: '<path d="M5 12h14"/>',
    tausch: '<path d="M4 8h15M15 4l4 4-4 4"/><path d="M20 16H5M9 12l-4 4 4 4"/>',   // Richtung umkehren (Höhenpfeile im Prüfplan)
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-3.5 3.4-6 7-6s6.4 2.5 7 6"/>',   // Kunde / Person (Vorschläge in Suchen)
    zeiger: '<path d="M5 4l13 6.5-5.6 1.9L10 18z"/>',   // Auswählen (Prüfplan)
    hoehen: '<path d="M3.5 19h8v-9h9"/><path d="M16 14v6M14 18l2 2 2-2"/>',   // Höhenunterschied
    masskette: '<path d="M4 6v12M20 6v12M4 12h16"/><path d="M2.5 13.500l3-3M18.500 13.500l3-3"/>',   // Vermassung
    messen: '<path d="M3.500 15.500l12-12 5 5-12 12z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>',   // Massstab
    wuerfel: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>',   // räumlich
    vonvorne: '<path d="M3 19h18"/><path d="M5 19v-5h6v5M11 14V8h8v11"/>',   // Ansicht von vorne
    grundriss: '<rect x="4" y="4" width="16" height="16"/><path d="M4 11h8M12 4v10M12 18v2"/>',   // von oben
    schnitt: '<path d="M3 9l6 2 4 4 8 1v4H3z"/><path d="M4 4h3M10.500 4h3M17 4h3"/>',   // Schnitt durchs Gelände
    ebenen: '<path d="M12 4l8.500 4.500L12 13 3.500 8.500z"/><path d="M3.500 12.500L12 17l8.500-4.500M3.500 16.500L12 21l8.500-4.500"/>',   // Ebenen ein/aus
    pfeilRechts: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    drehen: '<path d="M20 12a8 8 0 1 1-2.600-5.900"/><path d="M20.500 3.500v4.500H16"/>',
    einpassen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',   // Plan einpassen (alles zeigen)
    stern: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    griff: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    leuchtstift: '<path d="M14.5 4.5l5 5L11 18l-5-5z"/><path d="M6 13l-2.5 5.5 3 0L8 16.5"/><path d="M3 21h9"/>',
    checkliste: '<rect x="3.5" y="4" width="6" height="6" rx="1.2"/><path d="M5 7l1.3 1.3L8.3 6"/><rect x="3.5" y="14" width="6" height="6" rx="1.2"/><path d="M13 7h7.5M13 17h7.5"/>',
    raster: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    archiv:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    drucken:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    radierer: '<path d="M13.5 5.500l5.500 5.500-8 8H7.500L4 15.500a1 1 0 0 1 0-1.400z"/><path d="M8.800 10.200l5.500 5.500M11 19h9"/>',   // Zeichnen im Prüfplan
    lasso: '<path d="M12 5c5 0 8.500 2.300 8.500 5.500S17 16 12 16s-8.500-2.300-8.500-5.500S7 5 12 5z" stroke-dasharray="2.600 2.400"/><path d="M8 15.600c-.2 2.200-1.200 3.600-3 4.400"/>',
    sprung: '<path d="M4 17h8V8h8"/>',   // Höhenpfeile im Prüfplan
    gefaelle: '<path d="M4 17.500h16V8z"/>',
    senden: '<path d="M4 12h13M12 6l6 6-6 6"/>',
    klammer: '<path d="M20.5 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/>',
    datei: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    handy: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h6"/>',
    anhaenger: '<rect x="1.5" y="8" width="16.5" height="4.6" rx="1"/><path d="M18 12l4.5 1.1"/><circle cx="7.3" cy="16" r="2.2"/><circle cx="12.3" cy="16" r="2.2"/>',   // Anhänger (Reservieren)
    karte:  '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    ton:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>',
    tonAus:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    mikrofon:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    warn: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
    offen: '<path d="M3 6h11M8 12h13M4 18h14" stroke-width="3" stroke-linecap="butt" stroke-dasharray="3 2"/>',   // offene Aufträge (Planer: Gruppenkopf)
    fett: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
    kursiv: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
    aufzaehlung: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
    nummerierung: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4.5h1.5V9M4 9h3M4 14.5a1.5 1.5 0 0 1 3 0c0 1.5-3 2-3 4h3"/>',
    unterstrichen: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
    leuchtstift: '<path d="M14.5 4.5l5 5-7.5 7.5H7v-5z"/><path d="M12.5 6.5l5 5M4 20h8"/>',
    herunterladen: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    ordner: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    dokument: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    rolle: '<path d="M20 4.5H12a8 8 0 0 0 0 16a6 6 0 0 0 0-12a4.5 4.5 0 0 0 0 9a3 3 0 0 0 0-6" stroke-dasharray="3 1.3"/>',   // Rollladen (Lamellenabdeckung)
    hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v6"/><path d="M11 12.5V4a1.5 1.5 0 0 1 3 0v8.5"/><path d="M14 12.5V6a1.5 1.5 0 0 1 3 0v8"/><path d="M17 10.5a1.5 1.5 0 0 1 3 0V15c0 3.5-2 7-6.5 7h-1.5c-2.3 0-3.8-.7-5.1-2.1l-3-3.2a1.5 1.5 0 0 1 2.1-2.1L8 16"/>',
    easybill: '<path d="M15.30,7.87L15.88,7.79L19.24,6.09L20.85,8.58L21.26,9.33L18.15,11.67L17.15,12.81L18.15,14.12L20.45,16.51L20.55,16.95L18.78,19.05L17.73,19.94L14.45,17.34L13.38,16.64L12.93,16.55L11.86,17.94L9.47,22.00L5.84,19.55L4.44,18.53L4.44,18.30L7.72,13.54L6.53,12.47L2.83,10.38L2.82,9.71L4.02,6.22L7.41,7.28L9.10,7.58L9.46,6.37L9.84,2.00L10.75,2.10L14.10,2.72L14.71,6.10Z"/>',   // Easybill-Stern (Quelle Easybill-Angebot)
    barcode: '<path d="M4 5v14M7.5 5v14M10 5v14M13.5 5v14M17 5v14M20 5v14"/>',   // Artikelstamm (Quelle Artikel)
    qr: '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5M20.5 14.5v2M14.5 20.5h2M19 18.5v2h1.5"/>',   // QR-Code (Maschinen-Kleber)
    globus: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',   // Internet
    whatsapp: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',   // Mails
    gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>'
  };
  // andere Namen, unter denen die Tools dieselben Knopf-Icons führen
  const ALIAS = { image: 'foto', bild: 'foto', stift: 'edit', pen: 'edit', loeschen: 'trash', kopieren: 'copy', close: 'x', schliessen: 'x' };
  const name = n => P[n] ? n : ALIAS[n];

  window.KG = {
    pfade: P,
    pfad: n => P[name(n)] || '',
    icon: (n, size = 14, cls = '') => `<svg ${cls ? `class="${cls}" ` : ''}width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${P[name(n)] || ''}</svg>`,
    // JS-Icon-Liste eines Tools (Name -> Pfade) auf die gemeinsamen Formen umstellen
    uebernehmen(liste){ for(const k of Object.keys(liste)) if(name(k)) liste[k] = P[name(k)]; return liste; },
    // Datenbank-Fehler beim Anlegen/Verknüpfen eines Kunden auf Deutsch (sonst e.message unverändert)
    kundeFehlertext(e, vorhandenerName){
      const msg = (e && e.message) || String(e);
      if((e && e.code === '23505') || /kunde_easybill_id_key|duplicate key/i.test(msg)){
        return 'Dieser Kunde existiert bereits und wurde schon erfasst' + (vorhandenerName ? ': «' + vorhandenerName + '»' : '') + '. Bitte in der Kundenliste suchen und diesen Kunden verwenden.';
      }
      return msg;
    }
  };

  // Sprites <symbol id="i-…"> der Tools auf die gemeinsamen Formen umstellen
  function symbole(){
    document.querySelectorAll('symbol[id^="i-"]').forEach(s => { const n = name(s.id.slice(2)); if(n) s.innerHTML = P[n]; });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', symbole); else symbole();

  // runder Icon-Knopf wie .icobtn im Offerten-Tool
  const css = `.kg-ibtn{width:24px;height:24px;border-radius:50%;border:1px solid var(--line,#E1E5E9);background:#fff;color:var(--muted,#8B9097);
  cursor:pointer;padding:0;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;}
.kg-ibtn svg{width:14px;height:14px;}
.kg-ibtn:hover{border-color:var(--primary,#323E4E);color:var(--primary,#323E4E);background:var(--soft,#EEF3F7);}
.kg-ibtn.danger:hover{border-color:var(--danger,#B4655F);color:var(--danger,#B4655F);background:#FBEFEC;}
.kg-ibtn[disabled]{opacity:.35;cursor:default;}
/* Aktions-Knöpfe (Bearbeiten, Kopieren, Löschen …) erst beim Darüberfahren über die Zeile zeigen.
   Klasse .kg-hover auf den Knopf oder die Zelle; Zeile = tr oder .kg-zeile. Ohne Maus (Handy/Tablet) immer sichtbar. */
@media (hover:hover) and (pointer:fine){
.kg-hover{opacity:0;transition:opacity .12s;}
tr:hover .kg-hover,tr:focus-within .kg-hover,.kg-zeile:hover .kg-hover,.kg-zeile:focus-within .kg-hover{opacity:1;}
}
/* Gemeinsame Kacheln (wie die Kacheln beim Kunden in Kontakte): farbiger Kopf mit Icon, Titel, Links rechts; Inhalt scrollt.
   KG.kacheln(html) = Raster, KG.kachel({ titel, farbe, icon, links, inhalt, klick }) = eine Kachel */
.kg-kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;align-items:start;}
.kg-kachel{background:#fff;border:1px solid var(--line,#E1E5E9);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;height:230px;font-size:12.5px;line-height:1.5;min-width:0;}
.kg-kachel.frei{height:auto;}
.kg-kachel-kopf{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:7px;padding:6px 8px 6px 10px;min-height:34px;}
button.kg-kachel-kopf,a.kg-kachel-kopf{cursor:pointer;} button.kg-kachel-kopf:hover,a.kg-kachel-kopf:hover{filter:brightness(1.08);}
.kg-kachel-kopf svg{width:17px;height:17px;flex:none;}
.kg-kachel-kopf h4{margin:0;flex:1;font-size:13px;font-weight:700;color:inherit;letter-spacing:0;text-transform:none;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.kg-kachel-kopf h4 small{font-weight:600;opacity:.75;margin-left:4px;}
.kg-kachel-links{display:flex;gap:4px;}
.kg-kachel-links .kg-klink{all:unset;box-sizing:border-box;cursor:pointer;font-size:11px;font-weight:600;color:inherit;border:1px solid rgba(255,255,255,.45);padding:1px 8px;border-radius:99px;white-space:nowrap;}
.kg-kachel-kopf.hell .kg-klink{border-color:rgba(35,43,53,.3);} .kg-kachel-links .kg-klink:hover{background:rgba(255,255,255,.2);}
.kg-kachel-inhalt{flex:1;overflow:auto;min-height:0;padding:8px 12px 10px;}
.kg-kzeile{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;width:100%;padding:4px 6px;border-radius:6px;color:#232B35;text-decoration:none;min-height:30px;}
.kg-kzeile:hover{background:#F5F7F9;} div.kg-kzeile{cursor:default;} div.kg-kzeile:hover{background:none;}
.kg-kzeile .t{flex:1;min-width:0;display:flex;flex-direction:column;} .kg-kzeile .t b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.kg-kzeile .t small{color:#8B9097;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.kg-kleer{color:#8B9097;font-size:12px;}
@media (max-width:620px){ .kg-kacheln{grid-template-columns:minmax(0,1fr);} .kg-kachel{height:auto;max-height:320px;} }`;
  const st = document.createElement('style'); st.id = 'kg-stil'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* ---------------------------------------------------------------------------
     Farbkonzept (abgenommen 2026-11-01, Mockup «Gesamt-Tool»)
     KG.grund:   Grundfarben für Aufbau, Menü, Knöpfe – überall gleich.
     KG.palette: erweiterte Palette, 10 Familien × 5 Stufen (Index 0 = Stufe 1 dunkel … 4 = Stufe 5 hell)
                 für Tool-Icons (Stufe 2), Pendenzen-Listen, Personen im Einsatzplaner usw.
     KG.planerTeams: Farben pro Team im Einsatzplaner, in Vergabe-Reihenfolge (Variante C).
     KG.textAuf(hex): weiss oder dunkel – was auf dieser Farbe besser lesbar ist.
     --------------------------------------------------------------------------- */
  const PAL = {
    gruen:   ['#2E5A2F', '#3F7D3F', '#62A055', '#9CC98A', '#D3EBC7'],
    oliv:    ['#5A6118', '#7C8726', '#A3AE3A', '#C9D35E', '#E8EDB0'],
    gold:    ['#8A6410', '#B88A12', '#E0AE24', '#F2CF5E', '#FAEBB0'],
    orange:  ['#8A3F12', '#C05A1C', '#E57E34', '#F2A66B', '#F9D3B2'],
    beere:   ['#7A2638', '#A63A52', '#CC5E76', '#E596A6', '#F4CDD5'],
    violett: ['#3E2A6B', '#5C3F94', '#8063BD', '#AD95DD', '#DCD0F3'],
    blau:    ['#1F3F6E', '#2F5C9A', '#4F80C2', '#8CB0DE', '#CCDDF2'],
    petrol:  ['#1E5552', '#2A7570', '#3F9890', '#7FC1B9', '#C4E4DF'],
    erde:    ['#4E3524', '#6E4C35', '#94704F', '#BE9E80', '#E3D2C0'],
    grau:    ['#323E4E', '#4C5C70', '#6E7F93', '#A3B0BE', '#DCE2E8']
  };
  KG.palette = PAL;
  // Offerten-Status (Offertenliste, Offerte): 'offen' = ohne Status. Alle hell (Stufe 5), Icon dunkel (Stufe 1/2);
  // Bestätigt blau statt grün, damit es sich klar von Zugesagt unterscheidet.
  KG.offStatus = [
    { k: 'bestaetigt', t: 'Bestätigt', icon: 'check',  bg: PAL.blau[4],  fg: PAL.blau[1],  d: 'Mündlich bestätigt, Auftrag noch nicht fix' },
    { k: 'zugesagt',   t: 'Zugesagt',  icon: 'check2', bg: PAL.gruen[4], fg: PAL.gruen[1], d: 'Auftrag erteilt, abgeglichen mit Pendenzen und Planer' },
    { k: 'abgelehnt',  t: 'Abgelehnt', icon: 'x',      bg: PAL.beere[4], fg: PAL.beere[1], d: 'Kunde hat abgesagt' }
  ];
  // In Abklärung = selbst notiert (hat Vorrang), Unvollständig = vom System erkannt (Zeilen mit 0 CHF); gleiche Farbe, anderes Icon
  KG.offNochOffen = { icon: 'blase', bg: PAL.gold[4], fg: PAL.gold[0], t: 'In Abklärung' };
  // Unvollständig (vom System): heller = weiss mit gelbem Rand; «0.00» wird grösser gezeichnet (gr)
  KG.offUnvollst = { icon: 'nullbetrag', bg: '#fff', fg: PAL.gold[0], rand: PAL.gold[3], gr: 22, t: 'Unvollständig' };
  KG.grund = { primary: '#323E4E', primaryL: '#4C5C70', ink: '#232B35', muted: '#8B9097', mutedText: '#6B7079',
    line: '#E1E5E9', bg: '#F5F7F9', accentBlue: '#D6E7F4', accentLime: '#D1DB5F', danger: '#B4655F' };
  KG.planerTeams = {
    projektleiter: [PAL.gruen[0], PAL.oliv[1], PAL.gruen[2], PAL.petrol[1]], // deutlich unterscheidbar (Grün dunkel, Oliv, Grün mittel, Petrol)
    selber:        [PAL.gruen[3], PAL.oliv[3]], // Grün hell = selber abgemacht, Limette = System (Pflege-Plan), 2026-11-27
    gartenpflege:  [PAL.gold[2], PAL.orange[2], PAL.gold[3], PAL.orange[3], PAL.gold[4], PAL.orange[4]],
    gartenbau:     [PAL.violett[1], PAL.petrol[2], PAL.blau[1], PAL.violett[3], PAL.blau[2], PAL.violett[2], PAL.violett[4]],
    pool:          [PAL.blau[4], PAL.petrol[4]]
  };
  const lum = hex => { const n = parseInt(String(hex).replace('#', ''), 16) || 0;
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
  KG.textAuf = hex => { const L = lum(hex); return 1.05 / (L + 0.05) >= (L + 0.05) / (lum('#232B35') + 0.05) ? '#FFFFFF' : '#232B35'; };

  // Fehlertolerante Suche (Artikel, Lieferanten …): Gross/klein, Leerzeichen, Bindestriche, Umlaute egal
  // («koi breeder» = «Koi-Breeder», «badualpha6» = «Badu Alpha 6»). KG.suchPasst(text, q) = alle Wörter kommen vor.
  // Unscharf (unscharf=true): pro Wort ab 5 Zeichen ein Tippfehler erlaubt, ab 8 Zeichen zwei («Koi-Brieder»).
  // Muster: erst exakt filtern, bei 0 Treffern nochmals mit unscharf=true (siehe KG.suchFilter).
  const kompakt = s => String(s ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  KG.suchKompakt = kompakt;
  KG.suchWoerter = q => String(q ?? '').split(/\s+/).map(kompakt).filter(Boolean);
  const abstandHoechstens = (a, b, max) => { // Levenshtein mit Abbruch, sobald > max
    if(Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for(let i = 1; i <= a.length; i++){
      const cur = [i]; let min = i;
      for(let j = 1; j <= b.length; j++){ cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if(cur[j] < min) min = cur[j]; }
      if(min > max) return false; prev = cur;
    }
    return prev[b.length] <= max;
  };
  const wortPasstUnscharf = (t, w) => {
    if(t.includes(w)) return true;
    const max = w.length >= 8 ? 2 : w.length >= 5 ? 1 : 0;
    if(!max) return false;
    // schneller Vorfilter: ein Tippfehler zerstört höchstens 2 Buchstabenpaare
    let paare = 0; for(let i = 0; i + 2 <= w.length; i++) if(t.includes(w.substr(i, 2))) paare++;
    if(paare < w.length - 1 - 2 * max) return false;
    for(let len = w.length - max; len <= w.length + max; len++){
      if(len < 2) continue;
      for(let i = 0; i + len <= t.length; i++) if(abstandHoechstens(w, t.substr(i, len), max)) return true;
    }
    return false;
  };
  KG.suchPasst = (text, q, unscharf = false) => {
    const ws = Array.isArray(q) ? q : KG.suchWoerter(q);
    if(!ws.length) return true;
    const t = kompakt(text);
    return ws.every(w => unscharf ? wortPasstUnscharf(t, w) : t.includes(w));
  };
  // Liste filtern: textVon(eintrag) liefert den Suchtext. Ergebnis hat .unscharf = true, wenn erst die tolerante Suche traf.
  KG.suchFilter = (liste, q, textVon) => {
    const ws = KG.suchWoerter(q);
    if(!ws.length){ const r = liste.slice(); r.unscharf = false; return r; }
    let r = liste.filter(x => KG.suchPasst(textVon(x), ws));
    r.unscharf = false;
    if(!r.length){ r = liste.filter(x => KG.suchPasst(textVon(x), ws, true)); r.unscharf = r.length > 0; }
    return r;
  };
  // Gemeinsame Kacheln (CSS oben): icon = Name aus KG.pfade oder fertiges <svg>; klick = { act, wert } macht den Kopf zum Knopf
  KG.kacheln = html => `<div class="kg-kacheln">${html}</div>`;
  KG.kachel = ({ titel, farbe = PAL.grau[1], icon = '', links = '', inhalt = '', klick = null, frei = false, attr = '' }) => {
    const t = KG.textAuf(farbe), ic = icon.startsWith('<') ? icon : KG.icon(icon, 17);
    // klick + links (z. B. «+» im Kopf): Kopf als klickbares div, damit die Knöpfe nicht in einem Knopf stecken
    const alsKnopf = klick && !links;
    const kopf = alsKnopf ? `<button type="button" class="kg-kachel-kopf${t === '#FFFFFF' ? '' : ' hell'}" style="background:${farbe};color:${t}" data-act="${klick.act}" data-v="${klick.wert ?? ''}">`
      : `<div class="kg-kachel-kopf${t === '#FFFFFF' ? '' : ' hell'}" style="background:${farbe};color:${t}"${klick ? ` role="button" tabindex="0" data-act="${klick.act}" data-v="${klick.wert ?? ''}"` : ''}>`;
    return `<section class="kg-kachel${frei ? ' frei' : ''}" ${attr}>${kopf}${ic}<h4>${titel}</h4>${links ? `<span class="kg-kachel-links">${links}</span>` : ''}${alsKnopf ? '</button>' : '</div>'}<div class="kg-kachel-inhalt">${inhalt}</div></section>`;
  };

  /* ---------------------------------------------------------------------------
     Tool-Icons (Haupttools): Linien-Icon auf farbiger Kachel, Farbe = Stufe 2.
     KG.toolIcon('pend', 26) liefert die fertige Kachel.
     --------------------------------------------------------------------------- */
  const TI = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    offerten: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    artikel: '<path d="M4 5v14M7.5 5v14M10 5v14M13.5 5v14M17 5v14M20 5v14"/>',
    kunden: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 2.9-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.3c2 .8 3.5 2.9 3.5 5.7"/>',
    pend: '<path d="M4 6l1.5 1.5L8 5"/><path d="M11 6h9"/><path d="M4 12l1.5 1.5L8 11"/><path d="M11 12h9"/><circle cx="6" cy="18" r="1.5"/><path d="M11 18h9"/>',
    plan: '<path d="M3 4v16h18"/><rect x="6" y="6" width="8" height="3" rx="1"/><rect x="10" y="11" width="9" height="3" rx="1"/><rect x="7" y="15.5" width="6" height="2.5" rx="1"/>',
    pflege: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19l8-8"/>',
    wissen: '<path d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1v13c-2.5-1-6-1-9 1-3-2-6.5-2-9-1z"/><path d="M12 6.5v13"/>',
    masch: '<rect x="2.5" y="16" width="12" height="4" rx="2"/><path d="M4.5 16v-3.5h5.5l1 3.5"/><path d="M6 12.5V10h3.5"/><path d="M10 12l4.5-6 4.5 3.5"/><path d="M19 9.5l1.5 4.5h-3.5z"/>',   // Maschinen & Fahrzeuge: Bagger
    qrbest: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M13.5 14h1.5l1.6 5.5h4.4l1-4H16"/><circle cx="17" cy="21.3" r=".4"/><circle cx="20.5" cy="21.3" r=".4"/>',   // QR-Bestellung: QR + Wagen
    rechner: '<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3" rx=".5"/><path d="M8 13h1M11.5 13h1M15 13h1M8 17h1M11.5 17h1M15 17h1"/>',
    projekte: '<path d="M12 3.5A8.5 8.5 0 0 1 16.88 18.96" stroke-width="2" stroke-dasharray="0.1 3.6"/><path d="M16.88 18.96A8.5 8.5 0 1 1 12 3.5"/>',   // Projekte: Rand, Anfang gepunktet (läuft noch)
    zeit: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.8 1.8"/><path d="M10 3h4M12 3v3"/><path d="M18.5 6.5l1.5-1.5"/>',   // Zeit: Stoppuhr
    umfr: '<path d="M4 4.5h16v11.5H10l-4.5 4v-4H4z"/><path d="M7.5 9.5l1.6 1.6 3-3"/><path d="M14 10h3"/>',   // Umfragen: Sprechblase mit Häkchen
    sich: '<path d="M4 10a8 7 0 0 1 16 0"/><rect x="1" y="10" width="22" height="2" rx="1"/><path d="M12 3.3v6.7"/><rect x="3" y="14" width="7" height="5.5" rx="2.75"/><rect x="14" y="14" width="7" height="5.5" rx="2.75"/><path d="M10 16.75h4"/>',   // Sicherheit: Helm mit Gehörschutz (wie PSA im Nachschlagewerk)
    verw: P.gear,
    // Einstellungs-Kacheln ohne eigenes Tool: Verwaltung = Regler, Anbindungen = Stecker (hellgrau)
    verwaltung: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    anbindung: '<path d="M9 3v4M15 3v4"/><path d="M7 7h10v4a5 5 0 0 1-10 0z"/><path d="M12 16v5"/>',
    testphase: '<rect x="4.5" y="4" width="15" height="17" rx="1.5"/><path d="M9 4V2.8h6V4"/><path d="M8 10l1.3 1.3L11.6 9M8 15.5l1.3 1.3 2.3-2.3M14 10.3h2.5M14 15.8h2.5"/>',
    etiketten: '<path d="M3 12.5V4.5a1.5 1.5 0 0 1 1.5-1.5h8l8.5 8.5-9.5 9.5z"/><circle cx="8" cy="8" r="1.6"/>',
    versand: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',   // Versand › Mailvorlagen: Briefumschlag
    // Werkzeuge = grosser Schraubenschlüssel (grau); Doku-Tools = Dokument mit Zahnrad (Beere, noch ohne Seite / TOOLS-Eintrag)
    werkzeuge: '<path d="M16.8 3.4a5.2 5.2 0 0 0-6.9 6.6L2.8 17.1a2.2 2.2 0 0 0 3.1 3.1l7.1-7.1a5.2 5.2 0 0 0 6.6-6.9l-3.1 3.1-2.8-.6-.6-2.8z"/>',
    pool: '<path d="M3 17c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1"/><path d="M7 14V6a2 2 0 0 1 4 0M13 14V6a2 2 0 0 1 4 0M7 9h6M7 12h6"/>',
    pruef: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',   // Pläne: gefalteter Plan
    material: '<ellipse cx="12" cy="5.7" rx="3" ry="3.1"/><ellipse cx="12" cy="5.7" rx="3" ry="3.1" transform="rotate(72 12 12)"/><ellipse cx="12" cy="5.7" rx="3" ry="3.1" transform="rotate(144 12 12)"/><ellipse cx="12" cy="5.7" rx="3" ry="3.1" transform="rotate(216 12 12)"/><ellipse cx="12" cy="5.7" rx="3" ry="3.1" transform="rotate(288 12 12)"/><circle cx="12" cy="12" r="2"/>',   // Pflanzen & Material: Blüte
    scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="9.9" r="2.9"/><path d="M12 12.8v3.9M8.8 16.7h6.4"/>',   // Kachel Gartenscan beim Kunden: Baum im Sucher
    bew: '<g transform="translate(-.45 .36) scale(.171)"><path d="M24.4 8.6H121.2V79.8C121.2 106.1 99.4 127.6 72.8 127.6S24.4 106.1 24.4 79.8zM45.9 8.6L121.2 58.1M24.4 64.2L102.5 115.9" stroke-width="9.9" stroke-linejoin="miter" stroke-linecap="butt"/><path d="M44.5 23.3L43.6 23.5L44.3 29.5L50.5 34L51.1 35.5L50.3 37.5L48.5 38L44.5 35.2L44.1 38.5L57.5 48L60.4 53.5L60.4 68.5L59.5 69L55.5 66.1L53.7 66.5L53.5 75.8L62.5 77.9L65.5 77.4L74.4 65.5L76.5 65.1L75.7 69.5L76.3 72.5L81.1 80.5L80.5 81.1L77.5 79.8L76.5 80.3L76.1 89.5L79.5 90.8L86.5 91.2L87.8 90.5L91 81.5L88.3 76.5L88 69.5L84.7 67.5L85.5 66.8L88.5 67.1L90.3 67.5L90.1 76.5L93.4 82.5L99.4 92.5L95.5 93L92.1 95.5L92.5 97L100.5 101.9L106.8 94.5L108 92.5L107.9 88.5L106.1 70.5L108.5 70.7L109.2 69.5L107.8 62.5L77.7 41.5L76.5 38.1L67.7 33.5L68 30.5L66.5 28.1L63.5 28.1L60.5 30L55.5 27.6L52.5 28zM41.5 43.2L34.6 49.5L39 56.5L42.5 59.7L55.5 62L58.8 61.5L58.8 53.5L56.9 49.5L53.5 49.2L44.5 51.7L43.7 44.5L42.5 42.9zM38.5 23.4L36.3 25.5L37.2 28.5L48.5 36.4L49.2 35.5L48.5 34.9L40 28.5L39.1 26.5L40.7 23.5zM54.7 31.5L56.5 30.8L57 32.5L55.5 33.1z" transform="translate(10.9 9.2) scale(.85)" fill="currentColor" stroke="none" fill-rule="evenodd"/></g>',   // Bewilligung: Berner Wappen (Umrandung + Schrägband vom Original abgenommen, Strichdicke wie die übrigen Icons)
    doku: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/><path d="M13 3v5h5v3"/><path d="M8 12h4M8 16h2"/><circle cx="18" cy="17.5" r="2"/><path d="M18 13.5v1.2M18 20.3v1.2M14 17.5h1.2M20.8 17.5H22M15.2 14.7l.8.8M20 19.5l.8.8M15.2 20.3l.8-.8M20 15.5l.8-.8"/>'
  };
  // Haupttools: Schlüssel, Name, Einstiegsseite, Icon, Farbe, Modul in modul_sichtbarkeit, zugehörige Seiten
  const TOOLS = [
    { k: 'home', n: 'Startseite', url: 'index.html', farbe: PAL.oliv[1], akzent: PAL.oliv[3], seiten: ['index'] },
    { k: 'offerten', n: 'Offertentool', url: 'tool-start-live-v1.html', farbe: PAL.blau[1], akzent: PAL.blau[3], modul: 'offertentool',
      seiten: ['tool-start-live-v1', 'tool-a-live-v1', 'tool-a2-allgemein-live-v1', 'tool-a3-artikel-live-v1', 'tool-b-live-v1', 'einstellungen-live-v1'] },
    { k: 'artikel', n: 'Artikelstamm', url: 'tool-c-live-v1.html', farbe: PAL.blau[0], akzent: PAL.blau[3], modul: 'offertentool', seiten: ['tool-c-live-v1'] },
    // Kontakte = eigenes Haupttool: Kunden, Lieferanten und Pflegekunden (früher «Pflege & Service»)
    { k: 'kunden', n: 'Kontakte', url: 'tool-d-kunden-live-v1.html', farbe: PAL.gold[0], akzent: PAL.gold[3],
      seiten: ['tool-d-kunden-live-v1', 'pflege-kunden-live-v1', 'kontakte-handy-live-v1', 'gartenscan-live-v1'] },   // gartenscan: 3D-Ansicht, geöffnet aus der Kachel beim Kunden
    // Zeit: erfassen nur auf dem Handy (zeit-live); am PC für Administrator/HR Übersicht (Planer mit ?zeit=1) | Monatsabschluss (2026-12-16)
    { k: 'zeit', n: 'Zeit', url: matchMedia('(max-width:760px)').matches || matchMedia('(pointer:coarse)').matches ? 'zeit-live-v1.html' : 'einsatzplaner-live-v1.html?zeit=1', farbe: PAL.erde[1], akzent: PAL.erde[3], seiten: ['zeit-live-v1', 'zeit-personal-live-v1', 'zeit-kalender'] },
    { k: 'pend', n: 'Pendenzen', url: 'pendenzen-live-v1.html', farbe: PAL.orange[1], akzent: PAL.orange[3], modul: 'pendenzen', seiten: ['pendenzen-live-v1'] },
    // Umfragen (2026-12-10): Kleiderbestellung, Firmenessen, Ausflug, eigene Fragen; Antworten über den Balken auf dem Handy
    { k: 'umfr', buero: true, n: 'Umfragen', url: 'umfragen-live-v1.html', farbe: PAL.gold[1], akzent: PAL.gold[3], seiten: ['umfragen-live-v1'] },
    // Sicherheit (2026-12-15): Handy-Seite für alle Mitarbeitenden – Notfall, Unfall melden (SUVA), eigene Kurse, Maschinen-QR. Büro: Planer › Sicherheit
    { k: 'sich', n: 'Sicherheit', url: 'sicherheit-live-v1.html', farbe: PAL.beere[1], akzent: PAL.beere[3], alle: true, seiten: ['sicherheit-live-v1'] },
    { k: 'plan', n: 'Einsatzplaner', url: 'einsatzplaner-live-v1.html', farbe: PAL.petrol[1], akzent: PAL.petrol[3], modul: 'einsatzplaner', seiten: ['einsatzplaner-live-v1', 'bauprogramm-live-v1', 'reservieren-live-v1', 'kalender-live-v1'] },
    { k: 'wissen', n: 'Nachschlagewerk', url: 'wissen-live-v1.html', farbe: PAL.violett[1], akzent: PAL.violett[3], modul: 'wissen', seiten: ['wissen-live-v1'] },
    // Maschinen & Fahrzeuge (seit 2026-11-22 wieder eigenes Tool = Inventar): gleiche Daten wie das Nachschlagewerk (Kategorien mit art 'geraet'),
    // eigene Seite (.htaccess → wissen-live-v1.html). Der Einsatzplaner zeigt die Stücke mit «Im Planer».
    { k: 'masch', n: 'Maschinen', url: 'maschinen-live-v1.html', farbe: PAL.oliv[1], akzent: PAL.oliv[3], modul: 'wissen', seiten: ['maschinen-live-v1'] },
    { k: 'werkzeuge', n: 'Werkzeuge', url: 'werkzeuge-live-v1.html', farbe: PAL.grau[1], akzent: PAL.grau[3],
      seiten: ['werkzeuge-live-v1', 'werkzeug-pool-chlor-live-v1', 'werkzeug-pool-salz-live-v1', 'werkzeug-pool-alk-live-v1', 'werkzeug-pool-afm-live-v1',
        'werkzeug-pool-volumen-live-v1', 'werkzeug-bau-diagonale-live-v1', 'werkzeug-bau-kies-live-v1', 'werkzeug-bau-stahl-live-v1', 'werkzeug-bau-schalit-live-v1', 'werkzeug-pflege-spritz-live-v1', 'werkzeug-allg-gefaelle-live-v1'] },
    // Bewilligung (früher «Pläne & Bewill.»): Grundstückskarte, Baugesuche vorbereiten (Geodaten, Näherbaurecht, Zustimmung Nachbarn, eBau)
    // Pool-Konfigurator: Rechteckbecken planen (Grundriss, Schnitt, 3D), Kundenblatt, Preisanfrage, Elektriker-Blatt
    { k: 'pool', buero: true, pc: true, n: 'Pool-Konfigurator', url: 'pool-konfigurator-live-v1.html', farbe: PAL.blau[2], akzent: PAL.blau[4], seiten: ['pool-konfigurator-live-v1'] },
    { k: 'bew', buero: true, n: 'Bewilligung', url: 'bewilligungen-live-v1.html', farbe: PAL.grau[2], akzent: PAL.grau[4], seiten: ['bewilligungen-live-v1'] },
    // Pläne (2026-12-30, vorher «Prüfplan», Dateien und Tabellen heissen weiter pruefplan/pruef_plan): Skizze → Flächen, Masse, Höhen prüfen, danach 3D und Offerte; nur Rolle admin (RLS ist_admin)
    { k: 'pruef', nurAdmin: true, pc: true, n: 'Pläne', url: 'pruefplan-live-v1.html', farbe: PAL.oliv[0], akzent: PAL.oliv[3], seiten: ['pruefplan-live-v1'] },
    // Pflanzen & Material (2026-12-30, im Aufbau): Materialien mit Grössen und Fotos, Konzept als PDF für Kunden; Daten für Büro und Administrator (RLS)
    { k: 'material', nurAdmin: true, pc: true, n: 'Pflanzen & Material', url: 'material-live-v1.html', farbe: PAL.gruen[0], akzent: PAL.gruen[3], seiten: ['material-live-v1'] },
    { k: 'doku', n: 'Doku-Tools', url: 'doku-live-v1.html', farbe: PAL.beere[1], akzent: PAL.beere[3],
      seiten: ['doku-live-v1', 'doku-dokument-live-v1', 'doku-datei-live-v1', 'doku-formular-live-v1', 'doku-katalog-live-v1', 'doku-liste-live-v1'] },
    // QR-Bestellung: Artikel per Lager-Kleber bestellen, Büro legt es über die Erweiterung in den Shop-Warenkorb (nur angebundene Shops)
    { k: 'qrbest', n: 'QR-Bestellung', url: 'qr-bestellung-live-v1.html', farbe: PAL.petrol[2], akzent: PAL.petrol[4], seiten: ['qr-bestellung-live-v1'] },
    { k: 'verw', n: 'Einstellungen', url: 'einstellungen-uebersicht-live-v1.html', farbe: '#FFFFFF', akzent: PAL.grau[3], admin: true,
      seiten: ['einstellungen-uebersicht-live-v1', 'handy-ansichten-live-v1', 'verwaltung-live-v1', 'tools-live-v1', 'mailassistent-verwaltung-live-v1', 'dokumentensuche-verwaltung-live-v1', 'zoll-live-v1', 'etiketten-live-v1', 'pflege-kategorien-live-v1', 'projekt-einstellungen-live-v1', 'zeit-einstellungen-live-v1', 'testphase-live-v1', 'versand-live-v1'] }
  ];
  KG.tools = TOOLS;
  KG.toolIcons = TI;
  KG.toolIcon = (k, size = 26) => {
    const t = TOOLS.find(x => x.k === k) || (k === 'verwaltung' || k === 'anbindung' || k === 'versand' ? { farbe: PAL.grau[3] } : k === 'foto' ? { farbe: PAL.orange[1] } : {}); const hell = t.farbe === '#FFFFFF' || t.farbe === PAL.grau[3];
    const g = Math.round(size * 0.74);
    return `<span class="kg-ti" style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.26)}px;background:${t.farbe || PAL.grau[1]};color:${hell ? '#323E4E' : '#FFFFFF'}">`
      + `<svg width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TI[k] || (k === 'foto' ? P.foto : '')}</svg></span>`;   // foto: kein Haupttool, nur für den Erklärfilm
  };

  /* ---------------------------------------------------------------------------
     Gemeinsame Leiste: in jedem <header class="app"> wird «Zurück» + Tool-Titel
     durch den Tool-Umschalter ersetzt (Icon + Name + Pfeil, Klick = Menü aller Tools).
     Rechte Seite (Reiter, Benutzer, Abmelden) bleibt wie im jeweiligen Tool.
     Seiten ohne Eintrag in KG.tools (z. B. Datenschutz) bleiben unverändert.
     --------------------------------------------------------------------------- */
  let seite = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '') || 'index';
  if(seite === 'einsatzplaner-live-v1' && /[?&]zeit=1/.test(location.search)) seite = 'zeit-kalender';   // Zeit › Kalender: gleiche Datei, gehört aber zum Tool «Zeit»
  // Diese Seiten brauchen die ganze Bildschirmbreite (sonst gilt die gemeinsame Breite, siehe --kg-breite)
  if(['einsatzplaner-live-v1', 'zeit-kalender', 'zeit-personal-live-v1', 'bauprogramm-live-v1', 'pendenzen-live-v1', 'tool-c-live-v1', 'pflege-kunden-live-v1'].includes(seite)) document.documentElement.classList.add('kg-voll');
  const aktuell = TOOLS.find(t => t.seiten.includes(seite));
  // Browser-Tab: Knecht-Tool-Blatt als Icon (wenn die Seite kein eigenes hat, z. B. Pendenzen-App) und Name «Knecht-Tool · Tool»
  const tabKnecht = () => {
    if(!document.querySelector('link[rel~="icon"]')){
      [['icon', '/favicon.ico', ''], ['icon', '/kg-icon-32.png', 'image/png'], ['apple-touch-icon', '/kg-icon-180.png', '']].forEach(([rel, href, type]) => {
        const l = document.createElement('link'); l.rel = rel; l.href = href; if(type) l.type = type; document.head.appendChild(l); }); }
    if(aktuell) document.title = aktuell.k === 'home' ? 'Knecht-Tool' : `Knecht-Tool · ${aktuell.n}`;
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tabKnecht); else tabKnecht();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const cssLeiste = `.kg-ti{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-sizing:border-box;}
header.app .wrap{min-height:46px;}
.kg-tw{position:relative;} .kg-punkt{position:absolute;top:3px;right:3px;width:10px;height:10px;border-radius:50%;background:#D1DB5F;box-shadow:0 0 0 2px #fff;pointer-events:none;}
.kg-tw .kg-punkt{top:2px;left:25px;right:auto;box-shadow:0 0 0 2px #323E4E;}
.kg-tw{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 10px 0 4px;border:0;border-radius:9px;background:rgba(255,255,255,.08);
  color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;flex-shrink:0;white-space:nowrap;}
.kg-tw:hover,.kg-tw[aria-expanded="true"]{background:rgba(255,255,255,.16);}
.kg-tw .kg-chev{width:14px;height:14px;opacity:.8;transition:transform .15s;}
.kg-tw[aria-expanded="true"] .kg-chev{transform:rotate(180deg);}
.kg-twmenu{position:fixed;z-index:9999;width:560px;max-width:calc(100vw - 24px);box-sizing:border-box;background:#fff;color:#232B35;
  border:1px solid #E1E5E9;border-radius:12px;box-shadow:0 16px 40px rgba(35,43,53,.18);padding:14px;font-size:13px;}
.kg-twmenu .kg-h{font-size:11px;font-weight:600;letter-spacing:.06em;color:#6B7079;text-transform:uppercase;padding:0 6px 8px;}
.kg-twmenu .kg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;}
.kg-twmenu .kg-it{display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;text-decoration:none;color:#232B35;font-weight:600;}
.kg-twmenu .kg-it:hover{background:#F5F7F9;}
.kg-twmenu .kg-it.on{background:#EEF3F7;}
.kg-twmenu .kg-it .kg-ti[style*="#FFFFFF"]{border:1px solid #E1E5E9;}
.kg-twmenu .kg-sep{height:1px;background:#E1E5E9;margin:12px 0;}
.kg-twmenu .kg-ext{display:flex;flex-wrap:wrap;gap:6px;padding:0 4px;}
.kg-twmenu .kg-links summary{cursor:pointer;list-style:none;} .kg-twmenu .kg-links summary::-webkit-details-marker{display:none;} .kg-twmenu .kg-links summary::after{content:" ›";} .kg-twmenu .kg-links[open] summary::after{content:" ‹";} .kg-twmenu .kg-links[open] .kg-ext{padding-bottom:6px;}
.kg-twmenu .kg-ext a{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:1px solid #E1E5E9;border-radius:13px;font-size:12px;color:#232B35;text-decoration:none;}
.kg-twmenu .kg-ext a:hover{border-color:#323E4E;}
.kg-twmenu .kg-ext svg{width:12px;height:12px;color:#6B7079;}
@media (max-width:600px){.kg-twmenu .kg-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
/* Tool-Menü: «Meine Tools» gross (Name darunter, nicht fett, Reihenfolge per Ziehen), «Weitere Tools» klein (4 pro Zeile) */
.kg-twmenu.kg-toolmenu{width:620px;padding:14px 16px 10px;}
.kg-toolmenu .kg-mk{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 6px 6px;}
.kg-toolmenu .kg-mk .kg-h{padding:0;}
.kg-toolmenu .kg-start{display:inline-flex;align-items:center;gap:6px;color:#323E4E;font-size:12.5px;text-decoration:none;padding:3px 8px;border-radius:7px;}
.kg-toolmenu .kg-start:hover{background:#EEF3F7;} .kg-toolmenu .kg-start svg{width:15px;height:15px;}
.kg-toolmenu .kg-meine{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:2px;min-height:96px;border-radius:10px;padding:2px;}
.kg-toolmenu .kg-gr{display:flex;flex-direction:column;align-items:center;gap:7px;padding:11px 6px 9px;border-radius:10px;text-decoration:none;color:#232B35;font-weight:400;font-size:12.5px;text-align:center;line-height:1.25;position:relative;}
.kg-toolmenu .kg-gr:hover{background:#F5F7F9;} .kg-toolmenu .kg-gr.on{background:#EEF3F7;}
.kg-toolmenu .kg-weitere{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px 6px;min-height:36px;border-radius:10px;padding:2px;}
.kg-toolmenu .kg-kl{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;text-decoration:none;color:#232B35;font-size:12.5px;min-width:0;position:relative;}
.kg-toolmenu .kg-kl:hover{background:#F5F7F9;} .kg-toolmenu .kg-kl.on{background:#EEF3F7;}
.kg-toolmenu .kg-kl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.kg-toolmenu .kg-kl small{margin-left:auto;color:#8B9097;font-size:10.5px;font-variant-numeric:tabular-nums;}
.kg-toolmenu .kg-kl .kg-ti{flex:none;}
.kg-toolmenu .kg-schalter{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#6B7079;cursor:pointer;user-select:none;}
.kg-toolmenu .kg-schalter input{appearance:none;-webkit-appearance:none;width:28px;height:16px;border-radius:8px;background:#C9CED4;position:relative;margin:0;cursor:pointer;transition:background .15s;}
.kg-toolmenu .kg-schalter input::after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left .15s;}
.kg-toolmenu .kg-schalter input:checked{background:#323E4E;} .kg-toolmenu .kg-schalter input:checked::after{left:14px;}
.kg-toolmenu .kg-alle{border:0;background:none;color:#323E4E;font:600 12.5px inherit;font-family:inherit;cursor:pointer;padding:4px 8px;border-radius:6px;margin:4px 0 0 2px;}
.kg-toolmenu .kg-alle:hover{background:#EEF3F7;}
.kg-toolmenu .kg-leer{grid-column:1/-1;color:#8B9097;font-size:12.5px;padding:12px;text-align:center;border:1px dashed #E1E5E9;border-radius:10px;}
.kg-toolmenu .kg-zieht{opacity:.35;} .kg-toolmenu .kg-ziel{outline:2px dashed #323E4E;outline-offset:-2px;background:#EEF3F7;}
/* Beim Ziehen: beide Ablageflächen gestrichelt, die andere Fläche mit «Hier ablegen» (2026-12-08) */
.kg-ziehmodus .kg-meine,.kg-ziehmodus .kg-weitere{outline:2px dashed #C9D2DC;outline-offset:-2px;background:#F5F7F9;}
.kg-ziehmodus .kg-meine.kg-ziel,.kg-ziehmodus .kg-weitere.kg-ziel{outline-color:#323E4E;background:#D6E7F4;}
.kg-ziehmodus.kg-von-meine .kg-weitere::after,.kg-ziehmodus.kg-von-weitere .kg-meine::after{content:'Hier ablegen';grid-column:1/-1;text-align:center;font-size:12.5px;font-weight:600;color:#4C5C70;padding:10px 0;pointer-events:none;}
.kg-ziehmodus .kg-leer{display:none;}
.kg-toolmenu .kg-ml{box-shadow:inset 3px 0 0 #323E4E;} .kg-toolmenu .kg-mr{box-shadow:inset -3px 0 0 #323E4E;}
@media (max-width:600px){.kg-toolmenu .kg-weitere{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media (hover:hover) and (pointer:fine){.kg-toolmenu [draggable="true"]{cursor:grab;}}
/* Einheitliche Leiste: [Umschalter][Reiter …][Tool-Icons] … [Hilfe][Person] */
header.app.kg-leiste .wrap{display:flex!important;align-items:center!important;max-width:none!important;padding:0 16px!important;margin:0!important;gap:14px!important;flex-wrap:nowrap!important;height:auto!important;}
header.app.kg-leiste .kg-reiter{display:flex!important;align-items:stretch;gap:2px;flex:1 1 auto;min-width:0;margin:0!important;background:transparent!important;border:0!important;overflow-x:auto;scrollbar-width:none;}
header.app.kg-leiste .kg-reiter.hidden{visibility:hidden;}
header.app.kg-leiste .kg-schnell{position:absolute;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:8px;z-index:3;} .kg-schnell a{display:flex;border-radius:8px;opacity:.8;transition:opacity .12s,transform .12s;} .kg-schnell a:hover{opacity:1;transform:translateY(-1px);} .kg-schnell .kg-ti{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;background:transparent;color:var(--sf,#fff);box-shadow:inset 0 0 0 1.5px var(--sf,#fff);} .kg-schnell a.on{opacity:1;} .kg-schnell a.on .kg-ti{background:rgba(255,255,255,.14);} /* Strich und Rahmen in der Tool-Farbe (2026-12-01) */
header.app.kg-leiste .kg-reiter::-webkit-scrollbar,header.app.kg-leiste .kg-reiter .wrap::-webkit-scrollbar{display:none;}
header.app.kg-leiste .kg-reiter .wrap{display:flex!important;align-items:stretch;gap:2px;flex:1;padding:0!important;min-height:0!important;max-width:none!important;margin:0!important;
  background:transparent!important;overflow:visible!important;}
header.app.kg-leiste .userbar .kg-rund{width:32px!important;height:32px!important;padding:0!important;border-radius:50%!important;border:1px solid rgba(255,255,255,.22)!important;
  background:transparent!important;color:#C9D1DB!important;font-size:12px!important;font-weight:700!important;opacity:1!important;}
header.app.kg-leiste .userbar .kg-rund.kg-person{background:#4C5C70!important;color:#fff!important;}
header.app.kg-leiste .userbar .kg-rund:hover,header.app.kg-leiste .userbar .kg-rund[aria-expanded="true"]{border-color:rgba(255,255,255,.55)!important;color:#fff!important;}
header.app.kg-leiste .kg-reiter a:not(.navic):not(.icobtn),header.app.kg-leiste .kg-reiter > .wrap > button:not(.navic){all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;
  height:46px;padding:0 12px;border-bottom:2px solid transparent;border-top:2px solid transparent;color:#C9D1DB;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;}
header.app.kg-leiste .kg-reiter a:not(.navic):not(.icobtn):hover,header.app.kg-leiste .kg-reiter > .wrap > button:not(.navic):hover{color:#fff;}
header.app.kg-leiste .kg-reiter a.on:not(.navic),header.app.kg-leiste .kg-reiter > .wrap > button.on:not(.navic){color:#fff;border-bottom-color:#D1DB5F;}
header.app.kg-leiste .kg-reiter a:not(.navic) svg,header.app.kg-leiste .kg-reiter > .wrap > button:not(.navic):not([data-act="handy"]) > svg{display:none;}
header.app.kg-leiste .kg-reiter .hidden{display:none!important;}
header.app.kg-leiste .kg-reiter .navsp,header.app.kg-leiste .kg-reiter .neu{flex:1;margin-left:auto;}
header.app.kg-leiste .kg-reiter .navic,header.app.kg-leiste .kg-reiter .icobtn:not(#supportChatBtn){all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;
  width:32px;height:46px;color:#C9D1DB;}
header.app.kg-leiste .kg-reiter .navic:hover{color:#fff;}
header.app.kg-leiste .kg-reiter .navic.on{color:#fff;box-shadow:inset 0 -2px 0 #D1DB5F;}
header.app.kg-leiste .kg-reiter .navmodus{margin-left:auto;display:flex;align-items:center;background:rgba(255,255,255,.08);border-radius:8px;padding:2px;}
header.app.kg-leiste .kg-reiter .navmodus button{all:unset;cursor:pointer;display:flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:6px;color:#C9D1DB;font-size:12px;font-weight:600;}
header.app.kg-leiste .kg-reiter .navmodus button.on{background:#fff;color:#323E4E;}
header.app.kg-leiste .kg-reiter .navmodus svg{width:14px;height:14px;}
header.app.kg-leiste #supportChatBtn,header.app.kg-leiste #userbarText,header.app.kg-leiste #logoutBtn,header.app.kg-leiste #hknoepfe [data-seto]{display:none!important;}
header.app.kg-leiste .userbar{display:flex;align-items:center;gap:8px;margin-left:auto!important;flex-shrink:0;}
header.app.kg-leiste .userbar.hidden{display:none!important;}
.kg-rund{all:unset;box-sizing:border-box;width:32px;height:32px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;
  color:#C9D1DB;border:1px solid rgba(255,255,255,.22);font-size:12px;font-weight:700;}
.kg-rund:hover,.kg-rund[aria-expanded="true"]{color:#fff;border-color:rgba(255,255,255,.55);}
.kg-rund svg{width:16px;height:16px;}
.kg-rund.kg-person{background:#4C5C70;color:#fff;}
.kg-pmenu{width:260px;padding:8px;}
.kg-pmenu .kg-pkopf{padding:8px 10px 10px;border-bottom:1px solid #E1E5E9;margin-bottom:6px;}
.kg-pmenu .kg-pkopf b{display:block;font-size:13px;color:#232B35;}
.kg-pmenu .kg-pkopf span{font-size:12px;color:#6B7079;}
.kg-pmenu button,.kg-pmenu a{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:#232B35;}
.kg-pmenu button:hover,.kg-pmenu a:hover{background:#F5F7F9;}
.kg-pmenu svg{width:16px;height:16px;color:#6B7079;flex-shrink:0;}
.kg-pmenu .kg-sep{margin:6px 0;}
header.app.kg-leiste .kg-reiter a.kg-ohne{display:none!important;}
/* aktiver Reiter in der Tool-Farbe */
header.app.kg-leiste .kg-reiter a.on:not(.navic),header.app.kg-leiste .kg-reiter > .wrap > button.on:not(.navic){border-bottom-color:var(--kg-akzent,#D1DB5F)!important;}
header.app.kg-leiste .kg-reiter .navic.on{box-shadow:inset 0 -2px 0 var(--kg-akzent,#D1DB5F)!important;}
/* Inhalt beginnt an derselben linken Kante wie die weisse Leiste: links bündig, nie zentriert.
   Listen-Seiten heben die Maximalbreite selbst auf (main.wrap{max-width:none}). */
header.app.kg-leiste ~ main.wrap{margin-left:0!important;margin-right:auto!important;}
/* Weisse Leiste = Seite: [Ansicht-Segmente][Suche/Filter] … [Nebenaktionen][Hauptaktion] */
.kg-seite{display:flex;align-items:center;gap:10px;min-height:50px;padding:8px 16px;box-sizing:border-box;background:#fff;border-bottom:1px solid #E1E5E9;flex-wrap:wrap;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-size:13px;}
/* Gemeinsame Breite aller Tools: Inhalt höchstens --kg-breite (≈ halber Bildschirm), mittig; Leiste und weisse Zeile richten sich danach.
   Seiten, die die ganze Breite brauchen (Planer, Pendenzen-Board, Artikelstamm, Pflege), bekommen html.kg-voll */
:root{--kg-breite:1920px;--kg-rand:max(16px,calc((100% - var(--kg-breite)) / 2 + 16px));}
html:not(.kg-voll) main#appMain,html:not(.kg-voll) main#mainContent{max-width:var(--kg-breite)!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box;width:100%;}
html:not(.kg-voll) .kg-seite{padding-left:var(--kg-rand)!important;padding-right:var(--kg-rand)!important;}
html:not(.kg-voll) header.app.kg-leiste .wrap{padding-left:var(--kg-rand)!important;padding-right:var(--kg-rand)!important;}
.kg-seite.hidden{display:none!important;}
.kg-seite .kg-l,.kg-seite .kg-m,.kg-seite .kg-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.kg-seite .kg-m{flex:1 1 260px;min-width:0;}
.kg-seite .kg-r{margin-left:auto;}
.kg-seite .kg-r .kg-haupt{order:9;}
.kg-seite .kg-m input[type="text"],.kg-seite .kg-m input[type="search"]{height:32px!important;box-sizing:border-box;border:1px solid #D5DBE1!important;border-radius:8px!important;
  padding-top:0!important;padding-bottom:0!important;font:inherit!important;font-size:12.5px!important;width:100%;max-width:360px;margin:0!important;background:#fff;}
.kg-seite .kg-m > *{margin-bottom:0!important;}
.kg-seite input[type="text"]{background:#fff!important;}
.kg-seite .kg-m > .filterbar{display:flex;align-items:center;gap:8px;flex:1;min-width:0;margin:0!important;flex-wrap:wrap;}
.kg-seite .kundensearch-wrap{position:relative;flex:1 1 220px;max-width:380px;margin:0!important;}
.kg-seite .kg-m > input[type="text"]{flex:1 1 220px;}
.kg-seite select{height:32px;box-sizing:border-box;border:1px solid #D5DBE1;border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;background:#fff;color:#323E4E;margin:0;max-width:240px;}
.kg-seite .kg-m input[type="date"]{height:32px;box-sizing:border-box;border:1px solid #D5DBE1;border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;}
.kg-seite .kg-seg,.kg-seg{display:inline-flex!important;border:1px solid #D5DBE1!important;border-radius:8px!important;overflow:hidden;height:32px;box-sizing:border-box;background:#fff;padding:0!important;gap:0!important;width:auto!important;margin:0!important;}
.kg-seg > button,.kg-seg > a{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:0 13px;font-size:12.5px;font-weight:600;color:#4C5C70;cursor:pointer;
  border-left:1px solid #D5DBE1;white-space:nowrap;}
.kg-seg > :first-child{border-left:0;}
.kg-seg svg,.kg-seite .kg-haupt svg,.kg-seite .kg-neben svg{width:14px;height:14px;flex-shrink:0;}
.kg-seg > button:hover,.kg-seg > a:hover{color:#232B35;background:#F5F7F9;}
.kg-seg > .on,.kg-seg > [aria-pressed="true"]{background:var(--kg-tool,#323E4E)!important;color:#fff!important;}
.kg-seite .kg-haupt{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 20px;border-radius:8px;background:#323E4E;color:#fff;
  font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap;box-shadow:0 1px 3px rgba(35,43,53,.18);}
.kg-seite .kg-haupt:hover{background:#4C5C70;}
.kg-seite .kg-neben{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:8px;border:1px solid #D5DBE1;background:#fff;
  color:#323E4E;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;}
.kg-seite .kg-neben:hover{border-color:#323E4E;}
.kg-seite .kg-haupt:disabled,.kg-seite .kg-neben:disabled{opacity:.45;cursor:not-allowed;}
.kg-seite #kundeSucheWrap{flex:1 1 300px;max-width:480px;margin:0!important;}
.kg-seite #kundeSucheWrap input{padding-left:10px!important;padding-right:10px!important;}
.kg-seite .pathline{font-size:12.5px;color:#4C5C70;margin:0!important;}
.kg-seite .pathline a{color:#323E4E;font-weight:600;}
#kg-nurlesen{display:flex;align-items:center;gap:8px;padding:9px 16px;background:#D6E7F4;color:#24405E;font-size:12.5px;font-weight:600;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;border-bottom:1px solid #C3D7E8;}
#kg-nurlesen svg{width:16px;height:16px;flex-shrink:0;}
#kg-sperre{position:fixed;left:0;right:0;top:46px;bottom:0;z-index:9000;background:#F5F7F9;display:flex;align-items:flex-start;justify-content:center;padding-top:80px;}
#kg-sperre > div{background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:28px 32px;max-width:420px;text-align:center;font-size:14px;color:#232B35;}
#kg-sperre b{font-size:18px;color:#323E4E;}
#kg-sperre p{color:#4C5C70;line-height:1.5;margin:10px 0 18px;}
#kg-sperre a{display:inline-block;background:#323E4E;color:#fff;text-decoration:none;border-radius:8px;padding:9px 18px;font-weight:600;}`;
  const st2 = document.createElement('style'); st2.id = 'kg-leiste'; st2.textContent = cssLeiste;
  (document.head || document.documentElement).appendChild(st2);

  const EXT = '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>';
  let sicht = null; // { rolle, module: Map modul_key -> sichtbar, extern: [] } – erst beim ersten Öffnen geladen

  // Gleichzeitige Aufrufe (Leiste + Seite) warten auf dieselbe Abfrage – vorher bekam der zweite Aufruf
  // ein halb geladenes Objekt ohne Rechte zurück (Büro sah dann keine Bearbeiten-Knöpfe).
  let sichtLaden = null;
  const EXTERN = /^(temp|schnupper)$/;
  function ladeSichtbarkeit(){
    if(sicht && sicht.rolle) return Promise.resolve(sicht);   // vor dem Anmelden nichts merken
    if(!sichtLaden){ const p = ladeSichtbarkeitJetzt().then(s => { sicht = s; if(sichtLaden === p) sichtLaden = null; return s; }); sichtLaden = p; }
    return sichtLaden;
  }
  async function ladeSichtbarkeitJetzt(){
    const sicht = { rolle: null, module: null, extern: [] };
    try {
      // eigener Client (gleiche Anmeldung wie die Seite), weil nicht jede Seite sb global anlegt
      if(!window.supabase || !window.supabase.createClient) return sicht;
      KG._sb = KG._sb || window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
      const client = KG._sb;
      const { data: { session } } = await client.auth.getSession();
      if(!session) return sicht;
      const [{ data: ben }, { data: mods }, { data: menue }] = await Promise.all([
        client.from('benutzer').select('rolle,recht_gruppe_id,testphase_frei').eq('id', session.user.id).maybeSingle(),
        client.from('modul_sichtbarkeit').select('modul_key,name,kurzname,url,icon_url,ist_extern,fuer_buero_team,fuer_mitarbeitende,fuer_service_team'),
        client.from('tool_menue').select('app_key,sortierung,an,aufrufe').eq('benutzer_id', session.user.id)
      ]);
      sicht.menue = menue || [];
      sicht.rolle = ben && ben.rolle; sicht.frei = !!(ben && ben.testphase_frei);
      // Gruppen & Rechte: ohne Gruppe (alte Konten) gilt weiter die alte Rollen-Logik
      if(ben && ben.recht_gruppe_id){
        const [{ data: gr }, { data: ein }] = await Promise.all([
          client.from('recht_gruppe').select('ist_admin,schluessel').eq('id', ben.recht_gruppe_id).maybeSingle(),
          client.from('recht_eintrag').select('tool_key,bereich_key,aktion,wert').eq('gruppe_id', ben.recht_gruppe_id)
        ]);
        sicht.extern_ma = sicht.rolle !== 'admin' && EXTERN.test((gr && gr.schluessel) || '');
        sicht.rechte = { admin: !!(gr && gr.ist_admin) || sicht.rolle === 'admin',
          werte: new Map((ein || []).map(e => [e.tool_key + '|' + e.bereich_key + '|' + e.aktion, e.wert])) };
        const { data: mitgl } = await client.rpc('meine_gruppen_mitglieder');
        sicht.ich = session.user.id;
        sicht.gruppe = new Set((mitgl || []).map(x => typeof x === 'string' ? x : x.meine_gruppen_mitglieder));
      }
      const spalte = { buero_team: 'fuer_buero_team', mitarbeitende: 'fuer_mitarbeitende', service_team: 'fuer_service_team' }[sicht.rolle];
      const darf = m => sicht.rolle === 'admin' || (spalte && m[spalte]);
      sicht.module = new Map((mods || []).map(m => [m.modul_key, darf(m)]));
      sicht.extern = (mods || []).filter(m => m.ist_extern && m.url && darf(m)).sort((a, b) => (a.kurzname || a.name).localeCompare(b.kurzname || b.name, 'de'));
    } catch(e){ /* ohne Daten: alle Tools zeigen, die Seiten prüfen den Zugriff selbst */ }
    return sicht;
  }

  /* ---------------------------------------------------------------------------
     Rechte abfragen (nach await KG.ladeRechte()):
     KG.darf('offerten', 'artikel', 'anzeigen') -> 'K' | 'E' | 'G' | 'A'  (Erstellen/Schalter/sichtbar: 'J' | 'N')
     null = keine Gruppe zugeteilt (dann alte Rollen-Logik). Administrator: immer alles.
     --------------------------------------------------------------------------- */
  KG.ladeRechte = ladeSichtbarkeit;
  // Temporäre und Schnupperlernende: von den Kunden nur Name und Adresse. Die Tabelle «kunde» ist für sie gesperrt (RLS), kunde_adressen liefert gleiche Zeilen ohne den Rest.
  KG.istExtern = () => !!(sicht && sicht.extern_ma);
  KG.kundeLesen = async sb => { await ladeSichtbarkeit(); const e = KG.istExtern(); return { select: f => e ? sb.rpc('kunde_adressen').select(f) : sb.from('kunde').select(f) }; };
  KG.toolSichtbar = t => sichtbar(t, sicht || { rolle: null, module: null, extern: [] });   // für Einstellungen (Tool-Auswahl)
  KG.darf = (tool, bereich, aktion) => {
    const r = sicht && sicht.rechte; if(!r) return null;
    const jn = aktion === 'erstellen' || aktion === 'an' || aktion === 'sichtbar';
    if(r.admin) return jn ? 'J' : 'A';
    return r.werte.get(tool + '|' + bereich + '|' + aktion) || (jn ? 'N' : 'K');
  };
  // Schalter «Am Handy» pro Gruppe (Einstellungen › Gruppen & Rechte › Handy): offerten, kontakte, wissen (ändern) · pool (öffnen). Gilt auch für Admins.
  KG.handyDarf = was => !!(sicht && sicht.rechte && sicht.rechte.werte.get('handy|' + was + '|an') === 'J');
  // Darf diese Person das Tool öffnen? (Seitenschutz in Tools ohne Bereiche: pool, bew)
  KG.toolErlaubt = async (tool, rolle) => { await ladeSichtbarkeit(); const w = KG.darf(tool, '_tool', 'sichtbar'); return w === null ? ['admin', 'buero_team'].includes(rolle) : w === 'J'; };
  // Welche Seite gehört zu welchem Tool/Bereich (für Menü, Reiter und Seitenschutz)
  const SEITENRECHT = {
    'tool-start-live-v1': ['offerten', 'offerten'], 'tool-a-live-v1': ['offerten', 'offerten'],
    'tool-a2-allgemein-live-v1': ['offerten', 'offerten'], 'tool-a3-artikel-live-v1': ['offerten', 'offerten'],
    'tool-b-live-v1': ['offerten', 'vorlagen'], 'einstellungen-live-v1': ['offerten', 'vorlagen|einstellungen'],
    'tool-c-live-v1': ['offerten', 'artikel'],
    'tool-d-kunden-live-v1': [['offerten', 'kunden'], ['pflege', 'kunden']], 'kontakte-handy-live-v1': [['offerten', 'kunden'], ['pflege', 'kunden'], ['plan', 'adressen']], // Adressen oder Pflege genügt
    'fotos-live-v1': [['offerten', 'kunden'], ['pflege', 'kunden'], ['plan', 'adressen']], 'qr-bestellung-live-v1': ['best', '_tool'],
    'pendenzen-live-v1': ['pend', '_tool'], 'zeit-live-v1': ['zeit', '_tool'], 'zeit-personal-live-v1': ['zeit', '_tool'], 'zeit-kalender': ['zeit', 'verwalten'], 'einsatzplaner-live-v1': ['plan', '_tool'], 'reservieren-live-v1': ['plan', 'reservieren'], 'kalender-live-v1': ['plan', '_tool'], 'bauprogramm-live-v1': ['plan', '_tool'],
    'pflege-kunden-live-v1': ['pflege', 'kunden'], 'pflege-kategorien-live-v1': ['pflege', 'kategorien'], 'projekt-einstellungen-live-v1': ['offerten', 'projekte'],
    'pool-konfigurator-live-v1': ['pool', '_tool'], 'bewilligungen-live-v1': ['bew', '_tool'],
    'pflege-handy-live-v1': ['pflege', 'jahresplan'], 'wissen-live-v1': ['wissen', '_tool'], 'maschinen-live-v1': ['wissen', '_tool'],
    'mailassistent-verwaltung-live-v1': ['mail', '_tool'],
    'werkzeuge-live-v1': ['werkzeuge', '_tool'], 'werkzeug-pool-chlor-live-v1': ['werkzeuge', 'pool_chlor'],
    'werkzeug-pool-salz-live-v1': ['werkzeuge', 'pool_salz'], 'werkzeug-pool-alk-live-v1': ['werkzeuge', 'pool_alk'],
    'werkzeug-pool-afm-live-v1': ['werkzeuge', 'pool_afm'], 'werkzeug-pool-volumen-live-v1': ['werkzeuge', 'pool_volumen'],
    'werkzeug-bau-diagonale-live-v1': ['werkzeuge', 'bau_diagonale'], 'werkzeug-bau-kies-live-v1': ['werkzeuge', 'bau_kies'], 'werkzeug-bau-stahl-live-v1': ['werkzeuge', 'bau_stahl'], 'werkzeug-bau-schalit-live-v1': ['werkzeuge', 'bau_schalit'], 'werkzeug-pflege-spritz-live-v1': ['werkzeuge', 'pflege_spritz'], 'werkzeug-allg-gefaelle-live-v1': ['werkzeuge', 'allg_gefaelle'],
    'doku-live-v1': ['doku', '_tool'], 'doku-dokument-live-v1': ['doku', '_tool'], 'doku-datei-live-v1': ['doku', '_tool'], 'doku-formular-live-v1': ['doku', '_tool'], 'doku-liste-live-v1': ['doku', '_tool'], 'doku-katalog-live-v1': ['doku', 'vorlagen']
  };
  const TOOLRECHT = { offerten: ['offerten', 'offerten'], artikel: ['offerten', 'artikel'], kunden: [['offerten', 'kunden'], ['pflege', 'kunden']], projekte: ['offerten', 'kunden'],
    pend: ['pend', '_tool'], plan: ['plan', '_tool'], pflege: ['pflege', '_tool'], wissen: ['wissen', '_tool'], masch: ['wissen', '_tool'],
    werkzeuge: ['werkzeuge', '_tool'], doku: ['doku', '_tool'], zeit: ['zeit', '_tool'], qrbest: ['best', '_tool'], pool: ['pool', '_tool'], bew: ['bew', '_tool'] };
  const erlaubt = ziel => { // ziel = [tool, bereich] oder Liste davon (eine genügt); true/false, null = ohne Gruppe
    if(!ziel || !sicht || !sicht.rechte) return null;
    if(Array.isArray(ziel[0])) return ziel.some(z => erlaubt(z) === true);
    if(sicht.rechte.admin) return true;
    const [t, b] = ziel;
    if(KG.darf(t, '_tool', 'sichtbar') !== 'J') return false;
    if(b === '_tool') return true;
    return b.split('|').some(x => KG.darf(t, x, 'anzeigen') !== 'K' && KG.darf(t, x, 'anzeigen') !== null || KG.darf(t, x, 'an') === 'J');
  };
  KG.seiteErlaubt = seitenname => erlaubt(SEITENRECHT[seitenname]);
  // Recht für einen bestimmten Datensatz (Eigene/Gruppe): true/false, null = ohne Gruppe (alte Logik = erlaubt)
  KG.darfBei = (tool, bereich, aktion, besitzer) => {
    const w = KG.darf(tool, bereich, aktion); if(w === null) return null;
    if(w === 'A' || w === 'J') return true;
    if(w === 'E') return !!besitzer && besitzer === sicht.ich;
    if(w === 'G') return !!besitzer && !!sicht.gruppe && sicht.gruppe.has(besitzer);
    return false;
  };
  // Hinweis «Nur ansehen» unter der weissen Leiste
  KG.nurLesen = text => {
    if(document.getElementById('kg-nurlesen')) return;
    const d = document.createElement('div'); d.id = 'kg-nurlesen';
    d.innerHTML = `${SVG(P.eye)}<span>${esc(text)}</span>`;
    const ziel = document.querySelector('.kg-seite') || document.querySelector('header.app');
    if(ziel) ziel.after(d); else document.body.prepend(d);
  };
  // Offerten-Eingabe: nach dem Laden prüfen, ob man diese Offerte bearbeiten darf
  KG.pruefeOfferteBearbeiten = async offerteId => {
    await ladeSichtbarkeit(); if(!sicht.rechte || sicht.rechte.admin || !offerteId) return;
    const { data } = await KG._sb.from('offerte').select('erstellt_von').eq('id', offerteId).maybeSingle();
    if(data && KG.darfBei('offerten', 'offerten', 'bearbeiten', data.erstellt_von) === false)
      KG.nurAnsehen('Diese Offerte kannst du nur ansehen.');
  };
  // Offerte nur ansehen (2026-12-17): Felder und Aktionen aus, nichts wird gespeichert. Am Handy ohne Schalter «Offerten ändern», überall ohne Recht «Bearbeiten».
  const istHandy = () => matchMedia('(max-width:760px)').matches || screen.width <= 760 || (Math.min(innerWidth, innerHeight) < 620 && matchMedia('(pointer:coarse)').matches);
  KG.istHandy = istHandy;
  // Testphase bis 10.1.2027: alle ausser Büro üben mit Zeit, Fotos und Reservationen (Datenbank: testphase_ich). Danach immer false, kann dann weg.
  KG.testphase = async () => { if(Date.now() >= new Date('2027-01-11T00:00:00+01:00').getTime()) return false; await ladeSichtbarkeit(); return !!(sicht && sicht.rolle) && !['admin', 'buero_team'].includes(sicht.rolle); };
  KG.testText = t => `<p style="margin:8px 0;padding:10px 12px;border-radius:10px;background:#D6E7F4;color:#323E4E;font-size:14px;line-height:1.4"><b>Testphase:</b> ${t}</p>`;
  // Telefonnummern (2026-12-18): Liste statt fester Felder. kontaktdaten.telefone = [{ art, nummer, wer }], oberste = Standard.
  // telefon1/telefon2/mobil/fax bleiben als Abbild für Easybill (KG.telAbbild beim Speichern). Ohne Liste (z. B. neu aus Easybill) wird sie aus diesen Feldern gelesen.
  KG.TEL_ARTEN = [['mobil_privat', 'Mobil privat'], ['mobil_geschaeft', 'Mobil Geschäft'], ['mobil_herr', 'Mobil Herr'], ['mobil_frau', 'Mobil Frau'], ['festnetz_privat', 'Festnetz privat'], ['festnetz_geschaeft', 'Festnetz Geschäft'], ['fax', 'Fax'], ['andere', 'Andere …']];
  // seit 2026-12-18 nachmittags: eine Auswahl statt Art + Wer; «wer» gibt es nur noch bei «Andere» als eigene Bezeichnung
  KG.telArt = a => (KG.TEL_ARTEN.find(x => x[0] === a) || [0, 'Telefon'])[1];
  KG.istHandyNr = n => /^(\+417[5-9]|00417[5-9]|07[5-9])/.test(String(n || '').replace(/[^\d+]/g, ''));
  KG.telefone = (kd, firma) => { kd = kd && typeof kd === 'object' ? kd : {};
    if(Array.isArray(kd.telefone)) return kd.telefone.filter(t => t && String(t.nummer || '').trim());
    const g = firma ? '_geschaeft' : '_privat';
    return [['mobil', kd.mobil], ['tel', kd.telefon1], ['tel', kd.telefon2], ['fax', kd.fax]].filter(([, n]) => String(n || '').trim())
      .map(([f, n]) => ({ art: f === 'mobil' || KG.istHandyNr(n) ? 'mobil' + g : f === 'fax' ? 'fax' : 'festnetz' + g, nummer: String(n).trim(), wer: '' })); };
  KG.telAnruf = (kd, firma) => (KG.telefone(kd, firma).find(t => t.art !== 'fax') || {}).nummer || '';
  KG.telHandy = (kd, firma) => { const L = KG.telefone(kd, firma); return (L.find(t => /^mobil/.test(t.art)) || L.find(t => t.art === 'andere' && KG.istHandyNr(t.nummer)) || {}).nummer || ''; };
  KG.telText = t => t.art === 'andere' ? (String(t.wer || '').trim() || 'Andere') : KG.telArt(t.art);
  KG.telAbbild = liste => { const L = liste.filter(t => String(t.nummer || '').trim()), nr = t => t ? String(t.nummer).trim() : null;
    const mob = L.find(t => /^mobil/.test(t.art)) || L.find(t => t.art === 'andere' && KG.istHandyNr(t.nummer)), fax = L.find(t => t.art === 'fax');
    const rest = [...L.filter(t => /^festnetz/.test(t.art)), ...L.filter(t => t !== mob && t.art !== 'fax' && !/^festnetz/.test(t.art))];
    return { telefon1: nr(rest[0]), telefon2: nr(rest[1]), mobil: nr(mob), fax: nr(fax) }; };
  // Liste im Bearbeiten-Fenster (Telefon oder E-Mail): Zeile am Griff ziehen, oberste = Standard.
  // KG.kontaktListe(box, liste, 'tel'|'mail', neuArt) → { zeichne(), neu() }; liste wird direkt geändert (tel: {art,nummer,wer}, mail: Text)
  KG.kontaktListe = (box, liste, art, neuArt) => {
    const tel = art === 'tel', ign = 'autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-dashlane-ignore="true" data-form-type="other"';
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const zeichne = () => { box.innerHTML = liste.map((v, i) => `<div class="kg-kl${i === 0 && liste.length > 1 ? ' kg-kl-erst' : ''}" data-i="${i}"${i === 0 && liste.length > 1 ? ` title="${tel ? 'Standardnummer' : 'Standard – Rechnungen per Mail gehen an diese Adresse'}"` : ''}>`
      + (liste.length > 1 ? `<span class="kg-kl-griff" title="Ziehen zum Ordnen – die oberste ist der Standard">${KG.icon('griff', 14)}</span>` : '')
      + (tel ? `<select data-k="art" aria-label="Art">${KG.TEL_ARTEN.map(([k, t]) => `<option value="${k}"${k === v.art ? ' selected' : ''}>${t}</option>`).join('')}</select>` : '')
      + `<input ${ign} data-k="nummer" class="kg-kl-wert" ${tel ? 'inputmode="tel" placeholder="Nummer"' : 'type="email" placeholder="E-Mail"'} value="${esc(tel ? v.nummer : v)}">`
      + (tel && v.art === 'andere' ? `<input ${ign} data-k="wer" class="kg-kl-wer" placeholder="Bezeichnung" aria-label="Bezeichnung" title="z. B. Hauswart, Mobil Bruno" value="${esc(v.wer)}">` : '')
      + `<button type="button" class="kg-ibtn danger" data-weg title="Entfernen">${KG.icon('trash', 14)}</button></div>`).join(''); };
    if(!box._kgKl){ box._kgKl = true;
      const idx = el => +el.closest('.kg-kl').dataset.i;
      box.addEventListener('input', e => { const k = e.target.dataset.k; if(!k) return; const i = idx(e.target); if(tel) box._liste[i][k] = e.target.value; else box._liste[i] = e.target.value;
        // neue Zeile: Art folgt der Nummer (07x = Mobil, sonst Festnetz), bis jemand die Art selbst wählt
        const t = box._liste[i]; if(tel && k === 'nummer' && t._neu && /^(mobil|festnetz)_/.test(t.art) && e.target.value.replace(/\D/g, '').length >= 3){
          t.art = (KG.istHandyNr(e.target.value) ? 'mobil' : 'festnetz') + t.art.replace(/^\w+?_/, '_'); const s = e.target.parentNode.querySelector('select'); if(s) s.value = t.art; } });
      box.addEventListener('change', e => { if(e.target.dataset.k === 'art'){ const t = box._liste[idx(e.target)], i = idx(e.target); t.art = e.target.value; t._neu = false;
        if(t.art !== 'andere') t.wer = ''; box._zeichne(); if(t.art === 'andere') box.querySelectorAll('.kg-kl')[i]?.querySelector('.kg-kl-wer')?.focus(); } });
      box.addEventListener('click', e => { const b = e.target.closest('[data-weg]'); if(!b) return; box._liste.splice(idx(b), 1); box._zeichne(); });
      box.addEventListener('pointerdown', e => { const g = e.target.closest('.kg-kl-griff'); if(!g) return; e.preventDefault();
        const z = g.closest('.kg-kl'); z.classList.add('zieht');
        const mv = ev => { const vor = [...box.children].filter(x => x !== z).find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }); if(vor !== z.nextElementSibling) box.insertBefore(z, vor || null); };
        const up = () => { ['pointermove', 'pointerup', 'pointercancel'].forEach((t, j) => document.removeEventListener(t, j ? up : mv));
          const L = box._liste, neu = [...box.children].map(x => L[+x.dataset.i]); L.splice(0, L.length, ...neu); box._zeichne(); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); }); }
    box._liste = liste; box._zeichne = zeichne; zeichne();
    return { zeichne, neu: () => { liste.push(tel ? { art: neuArt ? neuArt() : 'mobil_privat', nummer: '', wer: '', _neu: true } : ''); zeichne(); const w = box.querySelectorAll('.kg-kl-wert'); w[w.length - 1]?.focus(); } };
  };
  { const st = document.createElement('style'); st.textContent = '.kg-kl{display:flex;gap:6px;align-items:center;margin-bottom:6px;} .kg-kl select,.kg-kl input{border:1px solid var(--line,#E1E5E9);border-radius:6px;padding:6px 8px;font:inherit;font-size:12.5px;background:#fff;min-width:0;box-sizing:border-box;} .kg-kl>select{width:138px!important;flex:none!important;} .kg-kl>.kg-kl-wert{flex:1 1 auto!important;width:auto!important;} .kg-kl>.kg-kl-wer{width:130px!important;flex:none!important;} .kg-kl-erst{background:rgba(214,231,244,.55);border-radius:8px;margin-left:-4px;margin-right:-4px;padding:3px 4px;} .kg-kl-erst input,.kg-kl-erst select{border-color:#D6E7F4!important;} .kg-kl-griff{cursor:grab;touch-action:none;color:var(--muted,#8B9097);display:inline-flex;flex:none;} .kg-kl.zieht{opacity:.55;} .kg-kl-std{font-size:10.5px;color:var(--muted,#8B9097);flex:none;}'; document.head.appendChild(st); }
  // Notiz mit Leuchtstift und Checkliste (2026-12-18). Gespeichert bleibt Text: ==markiert==, Zeilen «[ ] …» / «[x] …» = Checkliste.
  // KG.notizHtml(text, { haken }) zeigt an (haken: Kästchen klickbar → Ereignis «kg-haken» mit detail.zeile), KG.notizHaken(text, zeile) kippt eine Zeile,
  // KG.notizText(text) = ohne Zeichen (Suche, Mauszeiger), KG.notizFeld(el, text, { placeholder, aus }) macht aus el ein Eingabefeld mit .value, input/change.
  { const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const inl = s => esc(s).replace(/==(.+?)==/g, '<mark class="kg-nz-m">$1</mark>');
    const CK = /^\[( |x|X)\] ?(.*)$/;
    KG.notizHtml = (text, o = {}) => String(text || '').split('\n').map((z, i) => { const m = CK.exec(z);
      return m ? `<div class="kg-nz-ck${m[1] !== ' ' ? ' ok' : ''}"><span class="kg-nz-box${o.haken ? ' klick' : ''}" data-kgzeile="${i}" role="checkbox" aria-checked="${m[1] !== ' '}"></span><span>${inl(m[2]) || '&nbsp;'}</span></div>`
        : `<div>${inl(z) || '<br>'}</div>`; }).join('');
    KG.notizHaken = (text, i) => String(text || '').split('\n').map((z, j) => j !== i ? z : z.replace(/^\[( |x|X)\]/, (a, x) => x === ' ' ? '[x]' : '[ ]')).join('\n');
    KG.notizText = text => String(text || '').replace(/==(.+?)==/g, '$1').replace(/^\[( |x|X)\] ?/gm, (a, x) => x === ' ' ? '☐ ' : '☑ ');
    document.addEventListener('click', e => { const b = e.target.closest('.kg-nz-box.klick'); if(!b || b.closest('[contenteditable="true"]')) return; e.preventDefault(); e.stopPropagation();
      b.dispatchEvent(new CustomEvent('kg-haken', { bubbles: true, detail: { zeile: +b.dataset.kgzeile } })); }, true);
    // Eingabefeld: contenteditable, Zeilen = <div>; markiert = <mark> (auch Hintergrundfarbe vom Browser), Checkliste = div.kg-nz-ck[data-ck]
    const hell = el => el.tagName === 'MARK' || (el.style && el.style.backgroundColor && !/transparent|rgba\(0, 0, 0, 0\)/.test(el.style.backgroundColor));
    const lies = ed => { const Z = []; let cur = null;
      const neu = (ck) => { cur = { t: [], ck }; Z.push(cur); };
      const geh = (n, hl) => { if(n.nodeType === 3){ if(!cur) neu(null); cur.t.push([n.data.replace(/\u00a0/g, ' '), hl]); return; } if(n.nodeType !== 1) return;
        if(n.classList.contains('kg-nz-box')) return;
        if(n.tagName === 'BR'){ if(!cur) neu(null); neu(null); return; }
        if(/^(DIV|P)$/.test(n.tagName)){ neu(n.classList.contains('kg-nz-ck') ? (n.dataset.ck === '1' ? 'x' : ' ') : null); n.childNodes.forEach(c => geh(c, hl)); if(n.lastChild && n.lastChild.tagName === 'BR' && cur.t.length === 0) Z.pop(); cur = null; return; }
        n.childNodes.forEach(c => geh(c, hl || hell(n))); };
      ed.childNodes.forEach(c => geh(c, false));
      return Z.map(z => { let s = '', h = false, buf = ''; const fl = () => { if(buf) s += h && buf.trim() ? buf.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1==$2==$3') : buf; buf = ''; };
        z.t.forEach(([t, hl]) => { if(!!hl !== h){ fl(); h = !!hl; } buf += t; }); fl(); return (z.ck ? `[${z.ck}] ` : '') + s.replace(/====/g, ''); }).join('\n').replace(/\n+$/, ''); };
    const zeichne = (ed, text) => { ed.innerHTML = String(text || '').split('\n').map(z => { const m = CK.exec(z);
      return m ? `<div class="kg-nz-ck" data-ck="${m[1] !== ' ' ? 1 : 0}"><span class="kg-nz-box" contenteditable="false"></span>${inl(m[2]) || '<br>'}</div>` : `<div>${inl(z) || '<br>'}</div>`; }).join(''); };
    const ordne = ed => { // lose Textteile direkt im Feld in eine Zeile packen, Checklisten-Zeilen ohne Kästchen ergänzen
      let lauf = null; [...ed.childNodes].forEach(n => { if(n.nodeType === 1 && /^(DIV|P)$/.test(n.tagName)){ lauf = null; return; } if(!lauf){ lauf = document.createElement('div'); ed.insertBefore(lauf, n); } lauf.appendChild(n); });
      ed.querySelectorAll(':scope > .kg-nz-ck').forEach(d => { if(!d.firstChild || !d.firstChild.classList?.contains('kg-nz-box')){ const b = document.createElement('span'); b.className = 'kg-nz-box'; b.contentEditable = 'false'; d.insertBefore(b, d.firstChild); } }); };
    const zeilen = ed => { const s = getSelection(); if(!s.rangeCount || !ed.contains(s.anchorNode)) return []; const r = s.getRangeAt(0); ordne(ed);
      return [...ed.children].filter(d => r.intersectsNode(d)); };
    KG.notizFeld = (el, text, o = {}) => {
      const w = document.createElement('div'); w.className = 'kg-nz';
      const ed = document.createElement('div'); ed.className = 'kg-nz-ed'; ed.id = el.id; ed.contentEditable = o.aus ? 'false' : 'true'; ed.dataset.ph = o.placeholder || ''; ed.setAttribute('role', 'textbox'); ed.setAttribute('aria-multiline', 'true');
      const leiste = document.createElement('div'); leiste.className = 'kg-nz-leiste';
      leiste.innerHTML = `<button type="button" class="kg-ibtn" data-nz="mark" title="Leuchtstift: markierten Text hervorheben">${KG.icon('leuchtstift', 14)}</button><button type="button" class="kg-ibtn" data-nz="ck" title="Checkliste: Zeile zum Abhaken">${KG.icon('checkliste', 14)}</button>`;
      w.append(leiste, ed); el.replaceWith(w); zeichne(ed, text);
      let alt = lies(ed), stand = alt; const leer = () => ed.classList.toggle('leer', !ed.textContent.trim() && !ed.querySelector('.kg-nz-ck'));
      Object.defineProperty(ed, 'value', { get: () => lies(ed), set: v => { zeichne(ed, v); alt = stand = lies(ed); leer(); } });
      const geaendert = () => { leer(); const v = lies(ed); if(v === stand) return; stand = v; ed.dispatchEvent(new Event('input', { bubbles: true })); };
      leer(); if(o.aus){ leiste.remove(); return ed; }
      ed.addEventListener('input', e => { if(e.isTrusted){ ordne(ed); e.stopImmediatePropagation(); geaendert(); } }, true);
      ed.addEventListener('focusout', () => { const v = lies(ed); if(v !== alt){ alt = v; ed.dispatchEvent(new Event('change', { bubbles: true })); } });
      ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
      ed.addEventListener('mousedown', e => { const b = e.target.closest('.kg-nz-box'); if(!b) return; e.preventDefault(); const d = b.parentNode; d.dataset.ck = d.dataset.ck === '1' ? '0' : '1'; geaendert(); });
      ed.addEventListener('keydown', e => { if(e.key !== 'Enter' || e.shiftKey) return; const z = zeilen(ed)[0]; if(!z || !z.classList.contains('kg-nz-ck')) return;
        e.preventDefault(); if(!z.textContent.trim()){ z.classList.remove('kg-nz-ck'); delete z.dataset.ck; z.querySelector('.kg-nz-box')?.remove(); if(!z.firstChild) z.innerHTML = '<br>'; geaendert(); return; }
        const r = getSelection().getRangeAt(0), rest = document.createRange(); rest.setStart(r.endContainer, r.endOffset); rest.setEnd(z, z.childNodes.length);
        const n = document.createElement('div'); n.className = 'kg-nz-ck'; n.dataset.ck = '0'; n.innerHTML = '<span class="kg-nz-box" contenteditable="false"></span>'; n.appendChild(rest.extractContents()); if(!n.textContent) n.appendChild(document.createElement('br'));
        z.after(n); const c = document.createRange(); c.setStart(n, 1); c.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(c); geaendert(); });
      leiste.addEventListener('mousedown', e => e.preventDefault());   // Fokus und Auswahl bleiben im Feld
      leiste.addEventListener('click', e => { const b = e.target.closest('[data-nz]'); if(!b) return; if(!ed.contains(getSelection().anchorNode)) ed.focus();
        if(b.dataset.nz === 'mark'){ const s = getSelection(); if(s.isCollapsed) return; const an = s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode, schon = !!an.closest('mark') || hell(an);
          document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, schon ? 'transparent' : 'rgba(209, 219, 95, 0.55)'); }
        else { const Z = zeilen(ed); if(!Z.length) return; const an = !Z.every(z => z.classList.contains('kg-nz-ck'));
          Z.forEach(z => { if(an && !z.classList.contains('kg-nz-ck')){ z.classList.add('kg-nz-ck'); z.dataset.ck = '0'; const bx = document.createElement('span'); bx.className = 'kg-nz-box'; bx.contentEditable = 'false'; z.insertBefore(bx, z.firstChild); }
            else if(!an){ z.classList.remove('kg-nz-ck'); delete z.dataset.ck; z.querySelector('.kg-nz-box')?.remove(); if(!z.firstChild) z.innerHTML = '<br>'; } }); }
        geaendert(); });
      return ed; };
    const st = document.createElement('style'); st.textContent = `mark.kg-nz-m,.kg-nz-ed mark{background:rgba(209,219,95,.55);color:inherit;border-radius:2px;padding:0 1px;}
.kg-nz-ck{display:flex;gap:7px;align-items:flex-start;} .kg-nz-ck.ok>span:last-child,.kg-nz-ed .kg-nz-ck[data-ck="1"]{color:var(--muted,#8B9097);text-decoration:line-through;}
.kg-nz-box{flex:none;width:14px;height:14px;margin-top:2px;border:1.5px solid var(--muted,#8B9097);border-radius:3px;box-sizing:border-box;background:#fff;cursor:default;display:inline-block;}
.kg-nz-box.klick,.kg-nz-ed .kg-nz-box{cursor:pointer;} .kg-nz-ck.ok .kg-nz-box,.kg-nz-ed .kg-nz-ck[data-ck="1"] .kg-nz-box{background:#323E4E url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/11px no-repeat;border-color:#323E4E;}
.kg-nz{position:relative;} .kg-nz-ed{min-height:64px;border:1px solid var(--line,#E1E5E9);border-radius:6px;padding:6px 8px;background:#fff;font:inherit;font-size:12.5px;line-height:1.45;outline:none;white-space:pre-wrap;overflow-wrap:anywhere;}
.kg-nz-ed:focus{border-color:var(--primary,#323E4E);} .kg-nz-ed[contenteditable="false"]{background:#F5F7F9;} .kg-nz-ed.leer:before{content:attr(data-ph);color:var(--muted,#8B9097);position:absolute;pointer-events:none;}
.kg-nz-leiste{position:absolute;top:-28px;right:0;display:flex;gap:4px;opacity:.6;} .kg-nz:focus-within .kg-nz-leiste,.kg-nz-leiste:hover{opacity:1;}`; document.head.appendChild(st); }
  // Kalenderwoche und Uhrzeit: eintippen oder aus der Liste wählen (statt langem Dropdown, 2026-12-18).
  // KG.kwFeld(wert, 'data-act="…"') → Wert 1–53 über .value; KG.zeitFeld('07:30', 'id="…"') → «HH:MM» über .value, KG.zeitMin('07:30') = 450.
  // Zeitfeld: Viertelstunden, Bereich über data-von/data-bis in Minuten (Standard 06:00–18:00)
  const p2 = n => String(n).padStart(2, '0'), hm = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
  KG.zeitMin = t => { t = String(t || '').trim(); let m = /^(\d{1,2})[:.,h ](\d{1,2})$/.exec(t) || /^(\d{1,2})(\d{2})$/.exec(t) || /^(\d{1,2})()$/.exec(t); if(!m) return null;   // 7:30, 7.30, 730, 0730, 7
    const h = +m[1], mi = m[2] === '' ? 0 : m[2].length === 1 ? +m[2] * 10 : +m[2]; return h > 23 || mi > 59 ? null : h * 60 + mi; };
  KG.kwFeld = (v, attr) => `<input type="text" inputmode="numeric" maxlength="2" autocomplete="off" class="kg-kw" list="kg-kw-liste" value="${v || ''}" aria-label="Kalenderwoche" ${attr || ''}>`;
  KG.zeitFeld = (v, attr, von = 360, bis = 1080) => `<input type="text" inputmode="numeric" maxlength="5" autocomplete="off" class="kg-zeit" list="kg-zeit-${von}-${bis}" data-von="${von}" data-bis="${bis}" value="${v || ''}" ${attr || ''}>`;
  (() => {
    const art = el => el && el.classList ? (el.classList.contains('kg-kw') ? 'kw' : el.classList.contains('kg-zeit') ? 'zeit' : '') : '';
    const liste = el => { const id = el.getAttribute('list'); if(!id || document.getElementById(id)) return; const d = document.createElement('datalist'); d.id = id;
      d.innerHTML = art(el) === 'kw' ? Array.from({ length: 53 }, (_, i) => `<option value="${i + 1}">`).join('')
        : (() => { let h = ''; for(let m = +el.dataset.von; m <= +el.dataset.bis; m += 15) h += `<option value="${hm(m)}">`; return h; })();
      document.body.appendChild(d); };
    const gueltig = (el, v) => { if(art(el) === 'kw'){ const n = parseInt(v, 10); return n >= 1 && n <= 53 ? String(n) : null; }
      let m = KG.zeitMin(v); if(m == null) return null; m = Math.round(m / 15) * 15; return m < +el.dataset.von || m > +el.dataset.bis ? null : hm(m); };
    const st = document.createElement('style'); st.textContent = 'input.kg-kw{width:58px;font-variant-numeric:tabular-nums;} input.kg-zeit{width:72px;font-variant-numeric:tabular-nums;}'; document.head.appendChild(st);
    // Beim Hineinklicken: Wert als Platzhalter, damit die ganze Liste aufgeht; ungültig/leer → alter Wert zurück
    document.addEventListener('focusin', e => { const el = e.target; if(!art(el)) return; liste(el); el.dataset.alt = el.value; el.placeholder = el.value; el.value = ''; });
    document.addEventListener('focusout', e => { const el = e.target; if(!art(el)) return; el.value = gueltig(el, el.value) || el.dataset.alt || ''; el.placeholder = '';
      if(el.value !== el.dataset.alt){ el.dataset.alt = el.value; el.dispatchEvent(new Event('change', { bubbles: true })); } }, true);
    // Aus der Liste gewählt, zwei Ziffern KW oder «07:30» getippt: gleich übernehmen
    document.addEventListener('input', e => { const el = e.target, a = art(el); if(!a) return; if(a === 'kw') el.value = el.value.replace(/\D/g, '');
      if(e.inputType === 'insertReplacementText' || !e.inputType || (a === 'kw' ? el.value.length === 2 : /^\d{1,2}[:.]\d{2}$|^\d{4}$/.test(el.value))) el.blur(); });
    document.addEventListener('keydown', e => { if(art(e.target) && e.key === 'Enter'){ e.preventDefault(); e.target.blur(); } });
    // Das echte change des Felds schlucken (unser eigenes kommt beim Verlassen), sonst laufen Handler doppelt oder mit halbem Wert
    document.addEventListener('change', e => { if(e.isTrusted && art(e.target)) e.stopImmediatePropagation(); }, true);
  })();
  // Planer und Kalender sind draussen bis zum Ende der Testphase nur zum Ansehen (Datenbank: planer_schreiben_frei). Ab 11.1.2027 von selbst wieder wie vorher.
  KG.planerGesperrt = (handy) => window === window.top && Date.now() < new Date('2027-01-11T00:00:00+01:00').getTime() && !!(sicht && sicht.rolle) && !['admin', 'buero_team'].includes(sicht.rolle) && !(sicht.frei && !handy && !KG.istHandy());
  KG.planerHinweis = () => {
    if(document.getElementById('kg-sperre')) return true;
    const d = document.createElement('div'); d.id = 'kg-sperre'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Noch nicht freigeschaltet');
    d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(35,43,53,.45);display:flex;align-items:center;justify-content:center;padding:20px';
    d.innerHTML = `<div style="background:#fff;border-radius:14px;padding:20px;max-width:340px;width:100%;text-align:left;color:#323E4E;font-size:16px;line-height:1.45;box-shadow:0 18px 50px rgba(35,43,53,.3)"><b style="display:flex;align-items:center;gap:8px;font-size:17px;margin-bottom:8px">${KG.icon('lock', 18)}Noch nicht freigeschaltet</b>Diese Funktion schalten wir nach der Instruktion frei. Bis dann kannst du hier alles ansehen.<button type="button" style="all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:16px;padding:12px;border-radius:10px;background:#323E4E;color:#fff;font-weight:600;text-align:center">Verstanden</button></div>`;
    const zu = () => d.remove(); d.addEventListener('click', e => { if(e.target === d || e.target.closest('button')) zu(); }); d.addEventListener('keydown', e => { if(e.key === 'Escape') zu(); });
    document.body.appendChild(d); d.querySelector('button').focus(); return true;
  };
  // Testphase: Lebenszeichen alle 20 s, solange jemand das Tool wirklich benutzt (Übersicht testphase-live-v1.html). Büro wird nicht gezählt. Nach dem 11.1.2027 löschen.
  (() => {
    if(window !== window.top || Date.now() >= new Date('2027-01-11T00:00:00+01:00').getTime()) return;
    let benutzt = Date.now(), zaehlt = false, uhr = null;
    const s = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/, '');
    const puls = async () => {
      if(document.hidden || Date.now() - benutzt > 120000) return;
      try {
        if(!zaehlt){ const ja = await KG.testphase(); if(!sicht || !sicht.rolle) return; if(!ja){ clearInterval(uhr); return; } zaehlt = true; }
        await KG._sb.rpc('testphase_puls', { p_tool: s.startsWith('anleitung') ? 'film' : (TOOLS.find(t => t.seiten.includes(s)) || {}).k || '', p_handy: istHandy() });
      } catch(e){}
    };
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(a => addEventListener(a, () => { benutzt = Date.now(); }, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if(!document.hidden){ benutzt = Date.now(); puls(); } });
    uhr = setInterval(puls, 20000); setTimeout(puls, 2500);
  })();
  const OFF_SEITE = /\/tool-a(2-allgemein|3-artikel|-alt)?-live-v1/.test(location.pathname);
  let ansehen = false, nurHandy = false;
  if(OFF_SEITE){ // vor dem Anlegen des Datenbank-Clients einhängen
    const echt = window.fetch.bind(window);
    window.fetch = (u, o) => {
      const adr = String((u && u.url) || u), art = String((o && o.method) || (u && u.method) || 'GET').toUpperCase();
      if(ansehen && art !== 'GET' && art !== 'HEAD' && /\/rest\/v1\/(offerte|easy_|kunde)/.test(adr)){
        const kopf = new Headers((o && o.headers) || (u && u.headers) || {}), einzeln = /pgrst\.object/.test(kopf.get('Accept') || '');
        return Promise.resolve(new Response(einzeln ? '{}' : '[]', { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      return echt(u, o);
    };
  }
  KG.nurAnsehen = text => {
    ansehen = true; nurHandy = false; document.documentElement.classList.add('kg-ansehen');
    if(!document.getElementById('kg-ansehen-css')){
      const st = document.createElement('style'); st.id = 'kg-ansehen-css';
      st.textContent = `html.kg-ansehen :is(input,select,textarea,[contenteditable=true],.cbetrag-val):not(.dokSuche):not([data-kg-suche]):not(#loginwrap *):not(#loginWrap *){pointer-events:none}
html.kg-ansehen :is(.kg-ibtn,.danger,.icobtn,[draggable=true] .griff){display:none!important}`;
      document.head.appendChild(st);
    }
    KG.nurLesen(text);
  };
  if(OFF_SEITE && istHandy()){
    ansehen = true;
    const los = () => { KG.nurAnsehen('Am Handy nur ansehen. Ändern geht am Computer.'); nurHandy = true; handyAnwenden(); };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
  }
  // Nach dem Laden der Rechte: Klassen kg-handy-… am <html> und Sperre lösen, wenn die Gruppe am Handy ändern darf
  function handyAnwenden(){
    ['offerten', 'kontakte', 'wissen'].forEach(k => document.documentElement.classList.toggle('kg-handy-' + k, KG.handyDarf(k)));
    if(nurHandy && KG.handyDarf('offerten') && document.documentElement.classList.contains('handyans')){   // Leseansicht am Handy: Ändern in der Computer-Ansicht
      const h = document.querySelector('#kg-nurlesen span'), q = new URLSearchParams(location.search); q.delete('handy'); q.set('voll', '1');
      if(h && !h.querySelector('a')) h.innerHTML = `<a href="?${esc(q.toString())}" style="color:inherit">Offerte bearbeiten</a> (Computer-Ansicht)`;
    } else if(nurHandy && KG.handyDarf('offerten')){ ansehen = nurHandy = false; document.documentElement.classList.remove('kg-ansehen'); const h = document.getElementById('kg-nurlesen'); if(h) h.remove(); }
  }
  // Vorschau «Ansicht als Gruppe» (zum Prüfen, z. B. in der Konsole): KG.rechteVorschau('<gruppe-id>')
  KG.rechteVorschau = async gruppeId => {
    await ladeSichtbarkeit();
    const [{ data: ein }, { data: gr }] = await Promise.all([KG._sb.from('recht_eintrag').select('tool_key,bereich_key,aktion,wert').eq('gruppe_id', gruppeId),
      KG._sb.from('recht_gruppe').select('schluessel,ist_admin').eq('id', gruppeId).maybeSingle()]);
    sicht.extern_ma = EXTERN.test((gr && gr.schluessel) || '');
    sicht.vorBuero = !!gr && (gr.ist_admin || /^buero/.test(gr.schluessel || ''));
    sicht.rechte = { admin: !!(gr && gr.ist_admin), werte: new Map((ein || []).map(e => [e.tool_key + '|' + e.bereich_key + '|' + e.aktion, e.wert])) };
    vorschau = true; await rechteAnwenden();
  };
  let vorschau = false;

  function sichtbar(t, s){
    if(t.k === 'home' || (aktuell && t.k === aktuell.k)) return true;
    if(t.nurAdmin) return s.rolle === 'admin';   // im Aufbau (Prüfplan)
    if(t.admin) return !!s.rolle && KG.darf('verw', '_tool', 'sichtbar') !== 'N';   // Einstellungen: eigene Tool-Auswahl, Inhalt je nach Rechten; Temporäre gar nicht
    if(t.pc && istHandy() && !KG.handyDarf(t.k)) return false;   // Pool-Konfigurator: am Handy nur mit Schalter
    const neu = erlaubt(TOOLRECHT[t.k]);
    if(neu !== null) return neu;
    if(t.buero && s.rolle && !(s.vorBuero !== undefined ? s.vorBuero : ['admin', 'buero_team'].includes(s.rolle))) return false;   // ohne eigenes Recht: nur fürs Büro (Umfragen)
    if(!s.module || !t.modul) return true;
    return s.module.get(t.modul) !== false;
  }

  // Reiter ohne Recht ausblenden und Seite sperren, wenn die Gruppe sie nicht sehen darf
  async function rechteAnwenden(){
    if(!vorschau){ sicht = null; sichtLaden = null; await ladeSichtbarkeit(); }
    if(!sicht.rechte) return;
    handyAnwenden();
    document.querySelectorAll('.kg-handyleiste').forEach(leisteRechte);
    document.querySelectorAll('.kg-reiter a[href]').forEach(a => {
      const ziel = (a.getAttribute('href') || '').split(/[?#]/)[0].replace(/\.html?$/, '');
      const ok = erlaubt(SEITENRECHT[ziel]); a.classList.toggle('kg-ohne', ok === false);
    });
    // Elemente mit data-kg-recht="tool.bereich.aktion" ausblenden, wenn die Gruppe das nicht darf
    // (als CSS-Regel, damit es auch für später gerenderte Zeilen gilt). Eigene/Gruppe = sichtbar, die DB prüft den Datensatz.
    let st = document.getElementById('kg-rechte-css');
    if(!st){ st = document.createElement('style'); st.id = 'kg-rechte-css'; document.head.appendChild(st); }
    st.textContent = sicht.rechte.admin ? '' : [...sicht.rechte.werte].filter(([, w]) => w === 'K' || w === 'N')
      .map(([k]) => `[data-kg-recht~="${k.split('|').join('.')}"]{display:none!important;}`).join('\n')
      // Kontakte nur ansehen: Objekte, Verbindungen und Ordner nicht ändern (2026-12-17)
      + (KG.darf('offerten', 'kunden', 'bearbeiten') === 'K' ? '\n[data-bezneu],[data-bezweg],[data-bezkorr],[data-objneu],[data-objarch],[data-ordarch],[data-ordneu],[data-oed],[data-oweg],[data-ohaupt],[data-objord],.ordhaken{display:none!important;}' : '')
      + (KG.darf('offerten', 'offerten', 'erstellen') === 'N' ? '\na[href*="tool-start-live-v1.html?kunde="][href*="neu=1"]{display:none!important;}' : '')
      + (KG.darf('doku', 'briefe', 'an') === 'N' ? '\n[data-dokneu]{display:none!important;}' : '')
      + (KG.darf('pflege', 'kunden', 'erstellen') === 'N' ? '\n[data-pfneu]{display:none!important;}' : '');
    // Seiten, die man sehen, aber nicht bearbeiten darf: Hinweis «nur ansehen» (die Datenbank verhindert das Speichern)
    const NURLESEN = { 'tool-b-live-v1': ['offerten', 'vorlagen'], 'einstellungen-live-v1': ['offerten', 'vorlagen'],
      'pflege-kategorien-live-v1': ['pflege', 'kategorien'], 'pflege-kunden-live-v1': ['pflege', 'kunden'] };
    const nl = NURLESEN[seite];
    if(nl && !sicht.rechte.admin && KG.darf(nl[0], nl[1], 'bearbeiten') === 'K') KG.nurLesen('Du kannst diese Seite nur ansehen – Änderungen werden nicht gespeichert.');
    const ok = erlaubt(SEITENRECHT[seite]);
    const alt = document.getElementById('kg-sperre');
    if(ok === false && !alt){
      const d = document.createElement('div'); d.id = 'kg-sperre';
      d.innerHTML = `<div><b>Kein Zugriff</b><p>Diese Seite ist für deine Gruppe nicht freigegeben. Wenn du sie brauchst, melde dich im Büro.</p><a href="index.html">Zur Startseite</a></div>`;
      document.body.appendChild(d);
    } else if(ok !== false && alt) alt.remove();
  }
  function rechteBeobachten(){
    rechteAnwenden();
    const ub = document.getElementById('userbar'); // wird von den Seiten nach dem Login eingeblendet
    if(ub) new MutationObserver(() => { if(!ub.classList.contains('hidden')) rechteAnwenden(); }).observe(ub, { attributes: true, attributeFilter: ['class'] });
  }
  if(SEITENRECHT[seite]){ if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rechteBeobachten); else rechteBeobachten(); }

  // Tool-Menü: «Meine Tools» (tool_menue.an = true, gross, Reihenfolge per Ziehen) und «Weitere Tools» (an = false, klein,
  // nach Häufigkeit oder frei). Ohne Zeile: nur KG.MEINE_STANDARD bei «Meine Tools», Rest bei «Weitere». Startseite oben rechts statt Kachel.
  // Schalter «nach Häufigkeit»: Zeile '_weitere_haeufig' (an), ohne Zeile = an. Häufigkeit = tool_menue.aufrufe (RPC tool_aufruf).
  // Grüner Punkt am Tool-Icon (heute nur QR-Bestellung): nur für Zuständige und nur wenn etwas offen ist (RPC qr_bestellung_punkt).
  let PUNKTE = new Set(), punktLaden = null;
  KG.punkte = () => punktLaden || (punktLaden = (async () => { try {
    if(!window.supabase || !window.supabase.createClient) return PUNKTE;
    KG._sb = KG._sb || window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
    const { data: { session } } = await KG._sb.auth.getSession(); if(!session) return PUNKTE;
    const { data } = await KG._sb.rpc('qr_bestellung_punkt'); PUNKTE = new Set(data ? ['qrbest'] : []);
  } catch(e){} return PUNKTE; })());
  KG.MEINE_STANDARD = ['kunden', 'pend', 'plan'];   // ohne Zeile (neue Logins): nur diese bei «Meine Tools», Rest unten (2026-12-08)
  const HAEUFIG = '_weitere_haeufig';
  let alleWeitere = false;
  function menuListen(s){
    const M = new Map((s.menue || []).map(m => [m.app_key, m]));
    const tools = TOOLS.filter(t => t.k !== 'home' && t.k !== 'verw' && sichtbar(t, s));   // Einstellungen: Zahnrad in der Leiste
    const istMeine = t => M.has(t.k) ? M.get(t.k).an : KG.MEINE_STANDARD.includes(t.k);
    const pos = t => M.has(t.k) ? M.get(t.k).sortierung : 1000 + TOOLS.indexOf(t), zahl = t => (M.get(t.k) || {}).aufrufe || 0;
    const haeufig = M.has(HAEUFIG) ? M.get(HAEUFIG).an : true;
    const meine = tools.filter(istMeine).sort((a, b) => pos(a) - pos(b));
    const weitere = tools.filter(t => !istMeine(t)).sort((a, b) => haeufig ? zahl(b) - zahl(a) || pos(a) - pos(b) : pos(a) - pos(b));
    return { meine, weitere, haeufig, zahl };
  }
  function menuHtml(s){
    const verwUrl = 'einstellungen-uebersicht-live-v1.html', L = menuListen(s), href = t => t.k === 'verw' ? verwUrl : t.url;
    const home = TOOLS.find(t => t.k === 'home');
    const gross = L.meine.map(t => `<a class="kg-gr${t.k === aktuell.k ? ' on' : ''}" href="${href(t)}" draggable="true" data-tk="${t.k}">${KG.toolIcon(t.k, 44)}<span>${esc(t.n)}</span>${PUNKTE.has(t.k) ? '<i class="kg-punkt" title="Neue Bestellungen offen"></i>' : ''}</a>`).join('')
      || '<div class="kg-leer">Tools hierher ziehen</div>';
    const w = alleWeitere ? L.weitere : L.weitere.slice(0, 8);
    const klein = w.map(t => `<a class="kg-kl${t.k === aktuell.k ? ' on' : ''}" href="${href(t)}" draggable="true" data-tk="${t.k}" title="${esc(t.n)}">${KG.toolIcon(t.k, 22)}<span>${esc(t.n)}</span>${PUNKTE.has(t.k) ? '<i class="kg-punkt" title="Neue Bestellungen offen"></i>' : ''}${L.haeufig && L.zahl(t) ? `<small>${L.zahl(t)}×</small>` : ''}</a>`).join('')
      || '<div class="kg-leer">Hierher ziehen, was du selten brauchst</div>';
    const ext = s.extern.length ? `<div class="kg-sep"></div><details class="kg-links"><summary class="kg-h">Links</summary><div class="kg-ext">${s.extern.map(m =>
      `<a href="${esc(m.url)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${EXT}</svg>${esc(m.kurzname || m.name)}</a>`).join('')}</div></details>` : '';
    return `<div class="kg-mk" data-zu="meine"><span class="kg-h">Meine Tools</span>${home ? `<a class="kg-start" href="${home.url}">${SVG(TI.home)}Startseite</a>` : ''}</div>
      <div class="kg-meine" data-bereich="meine">${gross}</div><div class="kg-sep"></div>
      <div class="kg-mk" data-zu="weitere"><span class="kg-h">Weitere Tools</span><label class="kg-schalter" title="An: was du oft öffnest, steht oben. Aus: Reihenfolge selber ziehen."><input type="checkbox" data-haeufig${L.haeufig ? ' checked' : ''}>nach Häufigkeit</label></div>
      <div class="kg-weitere" data-bereich="weitere">${klein}</div>
      ${L.weitere.length > 8 ? `<button type="button" class="kg-alle" data-alle>${alleWeitere ? 'Weniger anzeigen' : `Alle anzeigen (${L.weitere.length})`}</button>` : ''}${ext}`;
  }
  // Ziehen (Maus): innerhalb «Meine Tools» an die genaue Stelle, zwischen den Bereichen hin und her; «Weitere» nur bei «nach Häufigkeit» aus.
  // Speichert pro Person in tool_menue (an + sortierung beider Listen).
  function menuBinden(menu, s, neu){
    let gezogen = null;
    const L = () => menuListen(s);
    const speichern = async (meine, weitere, haeufigAn) => {
      const M = new Map((s.menue || []).map(m => [m.app_key, m]));
      const rows = meine.map((k, i) => ({ app_key: k, sortierung: (i + 1) * 10, an: true, aufrufe: (M.get(k) || {}).aufrufe || 0 }))
        .concat(weitere.map((k, i) => ({ app_key: k, sortierung: (i + 1) * 10, an: false, aufrufe: (M.get(k) || {}).aufrufe || 0 })));
      if(haeufigAn !== undefined) rows.push({ app_key: HAEUFIG, sortierung: 0, an: haeufigAn, aufrufe: 0 });
      rows.forEach(r => M.set(r.app_key, { ...(M.get(r.app_key) || {}), ...r })); s.menue = [...M.values()];
      neu();
      try { if(KG._sb) await KG._sb.from('tool_menue').upsert(rows.map(({ aufrufe, ...r }) => r)); } catch(e){}
    };
    const zielPos = (e, box, liste) => { const el = e.target.closest('[data-tk]'); if(!el || el.dataset.tk === gezogen) return { idx: liste.length };
      const r = el.getBoundingClientRect(), nach = box.dataset.bereich === 'meine' ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2 || e.clientX > r.left + r.width * .75;
      return { idx: liste.indexOf(el.dataset.tk) + (nach ? 1 : 0), el, nach }; };
    const boxVon = e => { const b = e.target.closest('[data-bereich]'); if(b) return b; const z = e.target.closest('[data-zu]'); if(z) return menu.querySelector(`[data-bereich="${z.dataset.zu}"]`);
      return e.target.closest('.kg-sep, [data-alle]') ? menu.querySelector('[data-bereich="weitere"]') : null; };
    const aus = () => menu.querySelectorAll('.kg-ziel,.kg-ml,.kg-mr').forEach(x => x.classList.remove('kg-ziel', 'kg-ml', 'kg-mr'));
    menu.addEventListener('dragstart', e => { const el = e.target.closest('[data-tk]'); if(!el) return; gezogen = el.dataset.tk; el.classList.add('kg-zieht'); menu.classList.add('kg-ziehmodus', el.closest('[data-bereich]')?.dataset.bereich === 'meine' ? 'kg-von-meine' : 'kg-von-weitere'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', gezogen); } catch(_){} });
    menu.addEventListener('dragend', () => { gezogen = null; aus(); menu.classList.remove('kg-ziehmodus', 'kg-von-meine', 'kg-von-weitere'); menu.querySelectorAll('.kg-zieht').forEach(x => x.classList.remove('kg-zieht')); });
    {
      menu.addEventListener('dragover', e => { const box = boxVon(e); if(!gezogen || !box) return; e.preventDefault(); aus(); box.classList.add('kg-ziel');
        const l = L(), frei = box.dataset.bereich === 'meine' || !l.haeufig; if(frei){ const z = zielPos(e, box, (box.dataset.bereich === 'meine' ? l.meine : l.weitere).map(t => t.k)); if(z.el) z.el.classList.add(z.nach ? 'kg-mr' : 'kg-ml'); } });
      menu.addEventListener('drop', e => { const box = boxVon(e); if(!gezogen || !box) return; e.preventDefault(); const k = gezogen, l = L();
        const meine = l.meine.map(t => t.k), weitere = l.weitere.map(t => t.k), ziel = box.dataset.bereich === 'meine' ? meine : weitere, frei = ziel === meine || !l.haeufig;
        let { idx } = frei ? zielPos(e, box, ziel) : { idx: ziel.length };
        const von = meine.includes(k) ? meine : weitere, alt = von.indexOf(k); von.splice(alt, 1); if(von === ziel && alt < idx) idx--; ziel.splice(Math.max(0, idx), 0, k);
        gezogen = null; aus(); menu.classList.remove('kg-ziehmodus', 'kg-von-meine', 'kg-von-weitere'); speichern(meine, weitere); });
    }
    menu.addEventListener('change', e => { if(e.target.matches('[data-haeufig]')){ const l = L(); speichern(l.meine.map(t => t.k), l.weitere.map(t => t.k), e.target.checked); } });
    menu.addEventListener('click', e => { if(e.target.closest('[data-alle]')){ e.stopPropagation(); alleWeitere = !alleWeitere; neu(); } });
  }

  function leiste(){
    const head = document.querySelector('header.app');
    if(!head || !aktuell || head.querySelector('.kg-tw')) return;
    const wrap = head.querySelector('.wrap') || head;
    const back = wrap.querySelector('.backlink'), brand = wrap.querySelector('.brand');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'kg-tw'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Tool wechseln';
    btn.innerHTML = `${KG.toolIcon(aktuell.k, 28)}<span>${esc(aktuell.n)}</span><svg class="kg-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${P.chev}</svg>`;
    if(back) back.replaceWith(btn); else wrap.insertBefore(btn, wrap.firstChild);
    if(brand) brand.style.display = 'none';

    // Tool-Menü: erst ohne Daten (schnell), dann mit Rechten und persönlicher Auswahl; Ziehen/Schalter zeichnen neu
    popup(btn, 'kg-toolmenu', 'links', async (setze, zu, menu) => { let s = { rolle: null, module: null, extern: [] }; const neu = () => setze(menuHtml(s));
      neu(); s = await ladeSichtbarkeit(); await KG.punkte(); neu(); if(menu) menuBinden(menu, s, neu); });
    // Punkt auch am Umschalter, damit man es in jedem Tool sieht
    setTimeout(() => KG.punkte().then(p => { if(p.size && !btn.querySelector('.kg-punkt')) btn.insertAdjacentHTML('beforeend', '<i class="kg-punkt" title="Neue Bestellungen offen"></i>'); }), 1500);
    // Häufigkeit für «Weitere Tools»: Öffnen dieses Tools zählen (die Datenbank zählt höchstens einmal pro 20 Minuten)
    setTimeout(async () => { try {
      if(aktuell.k === 'home' || !window.supabase || !window.supabase.createClient) return;
      KG._sb = KG._sb || window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
      const { data: { session } } = await KG._sb.auth.getSession(); if(session) await KG._sb.rpc('tool_aufruf', { p_key: aktuell.k });
    } catch(e){} }, 4000);
    vereinheitlichen(head, wrap, btn);
  }

  // Aufklappmenü unter einem Knopf (links- oder rechtsbündig), schliesst bei Klick daneben / Esc
  function popup(btn, cls, seite, fuellen){
    let menu = null;
    const zu = () => { if(menu){ menu.remove(); menu = null; } btn.setAttribute('aria-expanded', 'false'); };
    const auf = () => {
      menu = document.createElement('div'); menu.className = 'kg-twmenu ' + cls; menu.setAttribute('role', 'menu');
      const r = btn.getBoundingClientRect();
      menu.style.top = (r.bottom + 6) + 'px';
      if(seite === 'rechts') menu.style.right = Math.max(12, window.innerWidth - r.right) + 'px'; else menu.style.left = Math.max(12, r.left) + 'px';
      document.body.appendChild(menu); btn.setAttribute('aria-expanded', 'true');
      fuellen(html => { if(menu) menu.innerHTML = html; }, zu, menu);
    };
    btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', e => { e.stopPropagation(); menu ? zu() : auf(); });
    document.addEventListener('click', e => { if(menu && !menu.contains(e.target)) zu(); });
    document.addEventListener('keydown', e => { if(e.key === 'Escape' && menu){ zu(); btn.focus(); } });
    window.addEventListener('resize', zu);
  }

  /* Einheitliche Leiste:
     - Reiter direkt nach dem Umschalter, links: Offertentool-Reiter aus <nav> im Kopf, sonst die weisse
       <nav class="subnav"> wird als Ganzes in die Leiste verschoben (Element bleibt erhalten, damit die
       Tool-Skripte es weiter über #subnav finden). Tool-Icons (.navic) stehen rechts in den Reitern.
     - Offertentool: Zahnrad wird zum Reiter «Vorlagen & Berechnung».
     - Rechts nur noch: Hilfe (wenn das Tool einen Support-Chat hat) und das Personen-Menü
       (Meine Einstellungen, Verwaltung, Abmelden). Die alten Knöpfe bleiben versteckt im DOM und werden angeklickt. */
  const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const I_HILFE = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.1-2.4 3.6"/><path d="M12 17h.01"/>';
  const I_AUS = '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>';
  const I_PERSON = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>';

  /* Weisse Leiste: Elemente mit data-kg-seite="links|mitte|rechts" werden (in Dokument-Reihenfolge)
     in eine weisse Leiste direkt unter dem Kopf verschoben – Event-Handler bleiben erhalten.
     Klassen: .kg-seg (Segment-Gruppe, aktives Kind .on), .kg-haupt (Hauptaktion), .kg-neben (Nebenaktion).
     Die Leiste ist nur sichtbar, wenn #userbar sichtbar ist (also nach dem Login). */
  function seitenleiste(head){
    const els = [...document.querySelectorAll('[data-kg-seite]')];
    if(!els.length || document.querySelector('.kg-seite')) return;
    const bar = document.createElement('div'); bar.className = 'kg-seite';
    const zone = {}; ['links', 'mitte', 'rechts'].forEach(z => { zone[z] = document.createElement('div'); zone[z].className = 'kg-' + z[0]; bar.appendChild(zone[z]); });
    els.forEach(el => (zone[el.dataset.kgSeite] || zone.mitte).appendChild(el));
    Object.values(zone).forEach(z => { if(!z.children.length) z.remove(); });
    head.after(bar);
    const ub = document.getElementById('userbar');
    if(ub){ const sync = () => bar.classList.toggle('hidden', ub.classList.contains('hidden')); sync();
      new MutationObserver(sync).observe(ub, { attributes: true, attributeFilter: ['class'] }); }
  }
  KG.seitenleiste = () => { const h = document.querySelector('header.app'); if(h) seitenleiste(h); };

  /* Schnellzugriff (2026-12-01): «Meine Tools» als Strich-Icons in der Tool-Farbe (Offertentool/Artikelstamm weiss) rechts in der dunklen Leiste,
     immer SCHNELL_R px vom rechten Rand (Platz für alle Knöpfe rechts: Telefon, Hilfe, Mitteilungen, Zahnrad, Person) – steht in jedem Tool gleich.
     Hat es nicht genug Platz (schmales Fenster, lange Reiter), bleibt er weg. */
  const SCHNELL_R = 300;
  const schnellFarbe = t => { if(t.k === 'offerten' || t.k === 'artikel') return '#FFFFFF'; const f = Object.values(PAL).find(a => a.includes(t.farbe)); return f ? f[2] : '#FFFFFF'; };
  function schnellzugriff(head, btn, reiter, ub){
    if(document.querySelector('.kg-schnell')) return;
    const sz = document.createElement('div'); sz.className = 'kg-schnell'; sz.setAttribute('role', 'navigation'); sz.setAttribute('aria-label', 'Meine Tools'); sz.style.visibility = 'hidden';
    if(getComputedStyle(head).position === 'static') head.style.position = 'relative';
    head.appendChild(sz);
    const lage = () => {
      if(!sz.children.length){ sz.style.visibility = 'hidden'; return; }
      const hr = head.getBoundingClientRect(); let ende = btn.getBoundingClientRect().right, grenze = ub.getBoundingClientRect().left || hr.right, nachSp = false;
      if(reiter) [...reiter.querySelectorAll('a,button,.navsp')].forEach(x => { if(x.classList.contains('navsp') || x.classList.contains('neu')){ nachSp = true; return; }
        if(!x.offsetParent) return; const r = x.getBoundingClientRect(); if(!r.width) return; if(nachSp) grenze = Math.min(grenze, r.left); else ende = Math.max(ende, r.right); });
      /* normal fest SCHNELL_R vom Rand; hat es rechts mehr Knöpfe, rücken die Icons nach links statt zu verschwinden (2026-12-09) */
      const rr = Math.max(SCHNELL_R, Math.ceil(hr.right - grenze + 12));
      sz.style.right = rr + 'px'; const x = hr.right - rr - sz.offsetWidth;
      sz.style.visibility = (window.innerWidth < 900 || x < ende + 24) ? 'hidden' : 'visible';
    };
    ladeSichtbarkeit().then(s => {
      const L = menuListen(s);
      sz.innerHTML = L.meine.map(t => `<a href="${t.url}" class="${t.k === aktuell.k ? 'on' : ''}" title="${esc(t.n)}" aria-label="${esc(t.n)}" style="--sf:${schnellFarbe(t)}"><span class="kg-ti"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TI[t.k] || ''}</svg></span></a>`).join('');
      lage(); setTimeout(lage, 600); setTimeout(lage, 2000);
    });
    window.addEventListener('resize', lage);
  }

  function vereinheitlichen(head, wrap, btn){
    head.classList.add('kg-leiste');
    document.documentElement.style.setProperty('--kg-tool', aktuell.farbe === '#FFFFFF' ? '#323E4E' : aktuell.farbe);
    document.documentElement.style.setProperty('--kg-akzent', aktuell.akzent || '#D1DB5F');
    // Offertentool (2026-12-01): Offerten | Artikelstamm | Vorlagen & Berechnung links in der weissen Zeile statt als Reiter in der Leiste;
    // Kontakte nur noch über den Tool-Umschalter. Der alte <nav> bleibt versteckt im DOM (Hilfe-Knopf wird weiter angeklickt).
    const ofNav = (aktuell.k === 'offerten' || aktuell.k === 'artikel') ? wrap.querySelector(':scope > nav:not(.subnav)') : null;
    if(ofNav){
      const g = ofNav.querySelector('a.gear'), vz = (g && g.getAttribute('href')) || 'einstellungen-live-v1.html';
      const wo = seite === 'tool-c-live-v1' ? 1 : /^(einstellungen-live-v1|tool-b-live-v1)$/.test(seite) ? 2 : 0;
      const s = document.createElement('span'); s.className = 'kg-seg kg-ofreiter'; s.dataset.kgSeite = 'links';
      s.innerHTML = [['tool-start-live-v1.html', 'Offerten'], ['tool-c-live-v1.html', 'Artikelstamm'], [vz, 'Vorlagen & Berechnung']]
        .map(([h, t], i) => `<a href="${h}"${i === wo ? ' class="on"' : ''}>${t}</a>`).join('');
      document.body.prepend(s); ofNav.style.display = 'none';
    }
    seitenleiste(head);
    const kopfNav = ofNav ? null : wrap.querySelector(':scope > nav:not(.subnav)');
    const sub = document.querySelector('nav.subnav');
    let reiter = null;
    if(kopfNav){
      reiter = kopfNav;
      const gear = kopfNav.querySelector('a.gear');
      const tabs = [...kopfNav.querySelectorAll(':scope > a:not(.icobtn):not(.gear)')];
      // «Vorlagen & Berechnung» bleibt vorerst als Reiter im Offertentool (wird noch oft angepasst); auch über Einstellungen erreichbar
      if(gear){ gear.textContent = 'Vorlagen & Berechnung'; gear.removeAttribute('title'); if(tabs.length) tabs[tabs.length - 1].after(gear); }
      // Unterseiten ohne eigenen Reiter (z. B. Offerten-Eingabe, Tool B): passenden Reiter aktiv markieren
      const mein = SEITENRECHT[seite];
      if(mein && !Array.isArray(mein[0]) && !kopfNav.querySelector('a.on')) kopfNav.querySelectorAll('a[href]').forEach(a => {
        const z = SEITENRECHT[(a.getAttribute('href') || '').split(/[?#]/)[0].replace(/\.html?$/, '')];
        if(z && !Array.isArray(z[0]) && z[0] === mein[0] && z[1].split('|').includes(mein[1].split('|')[0])) a.classList.add('on');
      });
    } else if(sub && !head.contains(sub)){
      reiter = sub;
    }
    if(reiter){ reiter.classList.add('kg-reiter'); btn.after(reiter);
      /* nur ein Reiter mit dem Namen des Tools (z. B. Kontakte): sagt nichts, weg (2026-12-01) */
      const rt = [...reiter.querySelectorAll('a:not(.navic):not(.icobtn):not(.gear), :scope > .wrap > button:not(.navic)')].filter(a => a.textContent.trim());
      if(rt.length === 1 && rt[0].textContent.trim() === aktuell.n) rt[0].style.display = 'none'; }

    const ub = document.getElementById('userbar');
    if(!ub) return;
    wrap.appendChild(ub);
    schnellzugriff(head, btn, reiter, ub);
    const hilfeOrig = document.getElementById('supportChatBtn');
    if(hilfeOrig){
      const h = document.createElement('button'); h.type = 'button'; h.className = 'kg-rund'; h.title = 'Hilfe & Support'; h.setAttribute('aria-label', 'Hilfe & Support');
      h.innerHTML = SVG(I_HILFE); h.addEventListener('click', e => { e.stopPropagation(); hilfeOrig.click(); });
      ub.appendChild(h);
    }
    // Einstellungen: Zahnrad in der Leiste (nicht im Tool-Menü), nur für wer sie sehen darf
    const verwTool = TOOLS.find(t => t.k === 'verw');
    if(verwTool){
      const g = document.createElement('a'); g.className = 'kg-rund' + (aktuell.k === 'verw' ? ' kg-an' : ''); g.href = 'einstellungen-uebersicht-live-v1.html'; g.title = 'Einstellungen'; g.setAttribute('aria-label', 'Einstellungen');
      g.innerHTML = SVG(P.gear); g.style.display = 'none'; ub.appendChild(g);
      ladeSichtbarkeit().then(s => { if(s.rolle === 'admin' || s.rolle === 'buero_team' || (s.rechte && s.rechte.admin)) g.style.display = ''; }).catch(() => {});
    }
    const p = document.createElement('button'); p.type = 'button'; p.className = 'kg-rund kg-person'; p.title = 'Mein Konto'; p.setAttribute('aria-label', 'Mein Konto');
    const txt = document.getElementById('userbarText');
    const initialen = () => {
      const t = (txt && txt.textContent || '').trim(); const n = t.replace(/\s*\(.*$/, '').split('@')[0];
      p.innerHTML = n ? esc(n.split(/[\s.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')) : SVG(I_PERSON);
    };
    initialen();
    if(txt) new MutationObserver(initialen).observe(txt, { childList: true, characterData: true, subtree: true });
    ub.appendChild(p);

    popup(p, 'kg-pmenu', 'rechts', async (setze, zu) => {
      const t = (txt && txt.textContent || '').trim();
      const name = t.replace(/\s*\(.*$/, '') || 'Angemeldet', rolle = (t.match(/\(([^)]*)\)/) || [])[1] || '';
      const eigene = document.querySelector('#hknoepfe [data-seto]');
      const bau = s => {
        const verw = s.rolle === 'admin' || s.rolle === 'buero_team' ? 'einstellungen-uebersicht-live-v1.html' : (s.module && s.module.get('tools') ? 'tools-live-v1.html' : null);
        return `<div class="kg-pkopf"><b>${esc(name)}</b>${rolle ? `<span>${esc(rolle)}</span>` : ''}</div>`
          + (eigene ? `<button type="button" data-k="eigene">${SVG(P.gear)}Meine Einstellungen · ${esc(aktuell.n)}</button>` : '')
          + (verw && !/^einstellungen/.test(verw) ? `<a href="${verw}">${SVG(P.gear)}Tools & Kacheln</a>` : '')   // Büro/Admin: Zahnrad in der Leiste
          + `<a href="anleitung-live-v1.html">${SVG(P.play)}So geht’s</a>`
          + `<div class="kg-sep"></div><button type="button" data-k="aus">${SVG(I_AUS)}Abmelden</button>`;
      };
      const binden = () => {
        const m = document.querySelector('.kg-pmenu'); if(!m) return;
        const e = m.querySelector('[data-k="eigene"]'); if(e) e.addEventListener('click', () => { zu(); const x = document.querySelector('#hknoepfe [data-seto]'); if(x) x.click(); });
        const a = m.querySelector('[data-k="aus"]'); if(a) a.addEventListener('click', () => { zu(); const x = document.getElementById('logoutBtn'); if(x) x.click(); });
      };
      setze(bau({ rolle: null, module: null })); binden();
      const s = await ladeSichtbarkeit(); setze(bau(s)); binden();
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', leiste); else leiste();

  // Infos vom Büro (Balken auf der Startseite, Pop-ups in jedem Tool) – eigene Datei, hier für alle Seiten geladen.
  // Seiten, die KG.infos selbst brauchen (Startseite, Verwaltung): await KG.infosBereit
  KG.infosBereit = new Promise(ok => {
    const s = document.createElement('script'); s.src = '/kg-infos.js?v=7';
    s.onload = () => ok(KG.infos); s.onerror = () => ok(null);
    (document.head || document.documentElement).appendChild(s);
  });

  // Handy-Leiste unten: Start · Kontakte · Foto · Reservieren · Zeit. Die zweite Reihe zum Hochziehen ist weg (2026-12-16): Apps + Kalender im Schnellzugriff, Links + Dashlane im Menü der Startseite, Sicherheit im Helm.
  // Auf allen Seiten, nur auf schmalen Bildschirmen. Seiten mit eigener Leiste (Pflege-Handy) behalten ihre; der Handy-Start nutzt KG.handyLeisteIn.
  // Beim Tippen in ein Feld verschwindet sie. «Links» öffnet ein Blatt mit den externen Links (Logo-Kacheln, mit Stern zuerst).
  const hic = (p, g = 24) => `<svg viewBox="0 0 24 24" width="${g}" height="${g}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p || ''}</svg>`;
  function leisteCss(){
    if(document.getElementById('kg-handyleiste-css')) return;
    const st = document.createElement('style'); st.id = 'kg-handyleiste-css';
    st.textContent = `.kg-handyleiste{display:none;position:fixed;left:0;right:0;bottom:0;z-index:90;background:#fff;border-top:1px solid #E1E5E9;
    padding:0 max(8px,env(safe-area-inset-left,0px)) calc(6px + env(safe-area-inset-bottom,0px));font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;touch-action:none}
@media (max-width:760px){ .kg-handyleiste{display:block} body.kg-mit-leiste{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px)) !important} }
.kg-handyleiste.kg-hl-immer{display:block}
body.kg-tippt .kg-handyleiste{display:none !important}
.kg-hl-haupt{display:flex;justify-content:space-around;padding-top:8px}
.kg-handyleiste a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:#6B7079;text-decoration:none;padding:4px 0}
.kg-handyleiste a.akt{color:#323E4E;font-weight:600}
.kg-handyleiste a.kam span{width:52px;height:52px;margin-top:-22px;border-radius:50%;background:#323E4E;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(50,62,78,.25)}

.kg-lb{position:fixed;inset:0;z-index:120;background:rgba(35,43,53,.45);display:flex;align-items:flex-end;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
.kg-lb-in{background:#fff;width:100%;max-width:560px;margin:0 auto;max-height:85vh;overflow-y:auto;border-radius:18px 18px 0 0;padding:10px 14px calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px}
.kg-lb-in .gr{width:40px;height:4px;border-radius:2px;background:#D5DBE1;align-self:center}
.kg-lb-in b{font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#8B9097;font-weight:600}
.kg-lbk{display:grid;grid-template-columns:2fr 1fr;align-items:center;gap:10px;height:52px;padding:0 12px;border:1px solid #E1E5E9;border-radius:12px;text-decoration:none;color:#232B35}
.kg-lbk .lg{display:flex;align-items:center;height:36px;min-width:0} .kg-lbk .lg img{max-height:36px;max-width:100%;object-fit:contain}
.kg-lbk .tx{font-size:13.5px;font-weight:600;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kg-lb-leer{font-size:14px;color:#8B9097;padding:8px 2px}`;
    document.head.appendChild(st);
  }
  function leisteHtml(akt){
    return `<div class="kg-hl-haupt"><a href="heute-live-v1.html" data-hl="start"${akt === 'start' ? ' class="akt"' : ''}>${hic(P.home || TI.home)}Start</a>`
      + `<a href="kontakte-handy-live-v1.html" data-hl="kontakte"${akt === 'kontakte' ? ' class="akt"' : ''}>${hic(TI.kunden)}Kontakte</a>`
      + `<a class="kam${akt === 'foto' ? ' akt' : ''}" href="fotos-live-v1.html" data-hl="foto"><span>${hic(P.foto, 26)}</span>Foto</a>`
      + `<a href="reservieren-live-v1.html" data-hl="reservieren"${akt === 'reservieren' ? ' class="akt"' : ''}>${hic(P.anhaenger)}Reservieren</a>`
      + `<a href="zeit-live-v1.html" data-hl="zeit"${akt === 'zeit' ? ' class="akt"' : ''}>${hic(TI.zeit)}Zeit</a></div>`;
  }
  // Blatt «Links»: externe Links der Gruppe als breite Kacheln (Logo ⅔, Name ⅓); mit Stern (Handy › Apps) zuerst
  async function linksBlatt(){
    const s = await ladeSichtbarkeit(); let fav = [];
    try { if(KG._sb){ const { data } = await KG._sb.from('app_favorit').select('app_key').order('sortierung'); fav = (data || []).map(x => x.app_key); } } catch(e){}
    const rang = m => { const i = fav.indexOf('ext:' + m.modul_key); return i < 0 ? 999 : i; };
    const L = (s.extern || []).filter(m => !/dashlane/i.test(m.name + ' ' + m.url))   /* Dashlane steht selber im Menü */.sort((a, b) => rang(a) - rang(b) || (a.kurzname || a.name).localeCompare(b.kurzname || b.name, 'de'));
    const logo = m => { if(m.icon_url) return m.icon_url; try { return 'https://www.google.com/s2/favicons?domain=' + new URL(m.url).hostname + '&sz=128'; } catch(e){ return ''; } };
    const b = document.createElement('div'); b.className = 'kg-lb';
    b.innerHTML = `<div class="kg-lb-in"><span class="gr"></span><b>Links</b>${L.map(m => `<a class="kg-lbk" href="${esc(m.url)}" target="_blank" rel="noopener"><span class="lg">${logo(m) ? `<img src="${esc(logo(m))}" alt="">` : ''}</span><span class="tx">${esc(m.kurzname || m.name)}</span></a>`).join('') || '<div class="kg-lb-leer">Für dich sind noch keine Links freigegeben.</div>'}</div>`;
    document.body.appendChild(b);
    b.addEventListener('click', e => { if(e.target === b || e.target.closest('.kg-lbk')) b.remove(); });
  }
  KG.linksBlatt = linksBlatt;
  // eigene Leiste einer Seite (Handy-Start) mit demselben Aufbau
  KG.handyLeisteIn = (n, akt) => { leisteCss(); n.classList.add('kg-handyleiste', 'kg-hl-immer'); n.innerHTML = leisteHtml(akt); leisteRechte(n); return n; };
  // Nur zeigen, was die Gruppe darf (2026-12-17). Ohne Kontakte (Temporäre): Start · Planer · Zeit
  async function leisteRechte(n){
    await ladeSichtbarkeit(); if(!sicht || !sicht.rechte) return;
    const weg = k => { const a = n.querySelector(`[data-hl="${k}"]`); if(a) a.remove(); };
    const kontakte = erlaubt(SEITENRECHT['kontakte-handy-live-v1']) !== false;
    if(!kontakte){ weg('kontakte'); weg('foto'); }
    if(KG.darf('plan', 'reservieren', 'an') !== 'J') weg('reservieren');
    if(KG.darf('zeit', '_tool', 'sichtbar') !== 'J') weg('zeit');
    if(!kontakte && !n.querySelector('[data-hl="planer"]') && KG.darf('plan', '_tool', 'sichtbar') === 'J'){
      const a = document.createElement('a'); a.href = 'einsatzplaner-live-v1.html'; a.dataset.hl = 'planer'; a.innerHTML = hic(TI.plan) + 'Planer';
      if(seite === 'einsatzplaner-live-v1') a.className = 'akt';
      n.querySelector('[data-hl="start"]').after(a);
    }
    if(n.querySelectorAll('[data-hl]').length < 2) n.style.display = 'none';   // Schnupperlernende: nur «Start» braucht keine Leiste
  }
  function handyLeiste(){
    if(!document.body || document.querySelector('nav.unten, .mh-tabbar, [data-kg-ohne-leiste]')) return;
    const s = location.pathname.split('/').pop().replace(/\.html$/, '');
    const akt = /^(tool-d-kunden|pflege-kunden|kontakte-handy)/.test(s) ? 'kontakte' : /^fotos/.test(s) ? 'foto' : /^reservieren/.test(s) ? 'reservieren' : /^zeit-live/.test(s) ? 'zeit' : '';
    leisteCss();
    const n = document.createElement('nav'); n.className = 'kg-handyleiste'; n.setAttribute('aria-label', 'Hauptnavigation');
    n.innerHTML = leisteHtml(akt); leisteRechte(n);
    document.body.appendChild(n); document.body.classList.add('kg-mit-leiste');
    const feld = e => e.target.matches && e.target.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]),textarea,select,[contenteditable=""],[contenteditable=true]');
    document.addEventListener('focusin', e => { if(feld(e)) document.body.classList.add('kg-tippt'); });
    document.addEventListener('focusout', e => { if(feld(e)) document.body.classList.remove('kg-tippt'); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', handyLeiste); else handyLeiste();

  // Anmeldung – EINE Stelle für alle Seiten (statt je eigenem signInWithPassword).
  // Gibt wie Supabase { data, error } zurück; Fehlermeldungen auf Deutsch.
  // Hier kommen später zweiter Faktor (Code-App) und Passkeys dazu – die Seiten bleiben dann unverändert.
  KG.anmelden = async (sb, { email, password }) => {
    const r = await sb.auth.signInWithPassword({ email: String(email || '').trim(), password });
    if(r.error){
      const m = r.error.message || '';
      const de = /invalid login credentials/i.test(m) ? 'E-Mail oder Passwort stimmt nicht.'
        : /email not confirmed/i.test(m) ? 'Die E-Mail-Adresse ist noch nicht bestätigt.'
        : /rate limit|too many/i.test(m) ? 'Zu viele Versuche – bitte kurz warten.'
        : /fetch|network/i.test(m) ? 'Keine Verbindung zum Server.' : m;
      return { data: r.data, error: { ...r.error, message: de } };
    }
    try { localStorage.setItem('kg_login_art', 'passwort'); } catch(_){}
    return r;
  };
  // Zurück kommt Google auf google-zurueck.html, die danach die ursprüngliche Seite öffnet.
  const SB_URL = 'https://oalapdxinqlnzwxhyuzy.supabase.co';
  KG.googleAnmelden = () => {
    const p = new URLSearchParams({ provider: 'google', redirect_to: location.origin + '/google-zurueck.html', hd: 'knechtgarten.ch' });
    let mail = null;
    try { localStorage.removeItem('kg_login_art'); sessionStorage.setItem('kg_google_ziel', location.pathname + location.search + location.hash); mail = localStorage.getItem('kg_google_mail'); } catch(_){}
    if(mail) p.set('login_hint', mail);
    location.href = SB_URL + '/auth/v1/authorize?' + p;
  };
  // Anmeldekarte: EIN Weg aufs Mal (2026-12-17). Normal nur «Mit Google anmelden»; Passwort steckt hinter dem kleinen Link.
  // Wer auf diesem Gerät zuletzt mit Passwort angemeldet war, sieht wieder das Passwort. Ohne Google in Supabase bleibt es beim Passwort.
  const googleKnopf = () => {
    const b = document.getElementById('loginBtn'); if(!b || document.getElementById('kgGoogleBtn')) return;
    const st = document.createElement('style');
    st.textContent = '.kg-lg-google>:not(h1):not(h2):not(h3):not(b):not(img):not(#loginStatus):not(#kgGoogleBtn):not(#kgLgWechsel):not(#kgLgHinweis){display:none!important}.kg-lg-pw>#kgGoogleBtn{display:none!important}'
      + '#kgGoogleBtn{display:block;box-sizing:border-box;width:100%;margin:8px 0 0;padding:13px;font:inherit;font-size:15px;font-weight:600;line-height:1.2;text-align:center;background:#323E4E;color:#fff;border:1px solid #323E4E;border-radius:8px;cursor:pointer}'
      + '#kgLgWechsel{display:block;width:100%;margin:12px 0 0;padding:4px;border:0;background:none;font:inherit;font-size:12.5px;font-weight:400;text-align:center;color:#6B7079;text-decoration:underline;cursor:pointer}';
    document.head.append(st);
    const karte = b.parentElement, g = document.createElement('button'), w = document.createElement('button');
    g.type = w.type = 'button'; g.id = 'kgGoogleBtn'; w.id = 'kgLgWechsel'; g.textContent = 'Mit Google anmelden'; g.onclick = KG.googleAnmelden;
    const zeig = pw => { karte.classList.toggle('kg-lg-google', !pw); karte.classList.toggle('kg-lg-pw', pw); w.textContent = pw ? 'Mit Google anmelden' : 'Mit Passwort anmelden'; };
    w.onclick = () => { if(karte.classList.contains('kg-lg-pw')) return KG.googleAnmelden(); zeig(true); karte.querySelector('input')?.focus(); };
    b.after(g); karte.append(w);
    if(matchMedia('(max-width:760px)').matches){ const h = document.createElement('p'); h.id = 'kgLgHinweis'; h.textContent = 'Arbeitest du draussen? Dann verlange im Büro einen neuen Link.';
      h.style.cssText = 'margin:14px 0 0;font-size:13.5px;line-height:1.4;text-align:center;color:#6B7079'; karte.append(h); }
    let art = null; try { art = localStorage.getItem('kg_login_art'); } catch(_){}
    zeig(art === 'passwort');
    if(!window.IntersectionObserver) return;
    const io = new IntersectionObserver(async e => { // erst fragen, wenn die Anmeldung wirklich zu sehen ist
      if(!e.some(x => x.isIntersecting)) return; io.disconnect();
      try { const r = await fetch(SB_URL + '/auth/v1/settings', { headers: { apikey: 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P' } });
        if(r.ok && !(await r.json()).external?.google){ zeig(true); w.remove(); } } catch(_){}
    });
    io.observe(karte);
  };
  const googleStart = () => {
    googleKnopf(); if(document.getElementById('loginBtn')) return; // Dokumente/Werkzeuge bauen die Anmeldung erst später ein
    const mo = new MutationObserver(() => { if(document.getElementById('loginBtn')){ mo.disconnect(); googleKnopf(); } });
    mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 15000);
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', googleStart); else googleStart();
  // Taste «/» springt von überall ins Suchfeld der Liste (Feld mit data-kg-suche), nicht beim Tippen in einem Feld
  document.addEventListener('keydown', e => {
    if(e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const i = [...document.querySelectorAll('[data-kg-suche]')].find(x => x.offsetParent !== null); if(!i) return;
    e.preventDefault(); i.focus(); if(i.select) i.select();
  });
  // ---------- Monatsabschluss (2026-12-10): vom Büro freigegebener Monat → Fenster «März bestätigen» beim Öffnen jedes Tools ----------
  // Bestätigen = zeit_visieren (Zeitpunkt, Gerät, Zahlen), «Später» = 12 Std. Ruhe, «Stimmt nicht» = Notiz ans Büro (Monatsliste).
  // «Korrigieren lassen» (2026-12-16): Notiz vom Büro zu einem Monat, gleiche Art Fenster. «Später» = 12 Std. Ruhe auf diesem Gerät.
  async function korrFenster(c, uid){
    const { data } = await c.from('zeit_freigabe').select('*').eq('benutzer_id', uid).not('notiz', 'is', null).is('erledigt_am', null).gte('gueltig_bis', new Date().toISOString()).order('von'); if(!data || !data.length) return false;
    const { data: mz } = await c.from('zeit_monat').select('monat').eq('benutzer_id', uid).not('frei_am', 'is', null).is('einwand', null);   // schon zum Visieren gegeben → erledigt
    const f = data.find(x => !(mz || []).some(q => q.monat === String(x.von).slice(0, 7) + '-01') && !(+localStorage.getItem('kg-korr-' + x.id) > Date.now())); if(!f || document.getElementById('kgMonFen')) return false;
    const handy = matchMedia('(max-width:760px)').matches || matchMedia('(pointer:coarse)').matches, mon = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][+f.von.slice(5, 7) - 1];
    const d = document.createElement('div'); d.id = 'kgMonFen'; d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(35,43,53,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Arial,Helvetica,sans-serif';
    d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${mon} korrigieren" style="background:#fff;color:#323E4E;border-radius:14px;padding:18px;width:100%;max-width:360px;box-shadow:0 10px 30px rgba(35,43,53,.25);display:flex;flex-direction:column;gap:12px;font-size:14px">
      <div style="font-size:18px;font-weight:600">${mon} ${f.von.slice(0, 4)} korrigieren</div><div data-n style="white-space:pre-line;line-height:1.45"></div>
      ${handy ? `<a href="/zeit-live-v1.html?v=monat&d=${f.von}" style="background:#323E4E;color:#fff;border-radius:8px;padding:13px;font-size:15px;font-weight:600;text-align:center;text-decoration:none">Jetzt korrigieren</a>` : '<div style="font-size:13px;color:#5f646b">Öffne dafür «Zeit» auf dem Handy.</div>'}
      <button type="button" style="border:1px solid #D9DEE3;background:#fff;color:#323E4E;border-radius:8px;padding:11px;font:inherit">Später</button></div>`;
    d.querySelector('[data-n]').textContent = f.notiz; d.querySelector('button').onclick = () => { localStorage.setItem('kg-korr-' + f.id, Date.now() + 432e5); d.remove(); }; document.body.appendChild(d); return true; }
  async function monatsFenster(){
    try {
      if(/zeit-live-v1\.html/.test(location.pathname) || document.getElementById('kgMonFen')) return;
      if(!window.supabase || !window.supabase.createClient) return;
      KG._sb = KG._sb || window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P');
      const c = KG._sb, { data: { session } } = await c.auth.getSession(); if(!session) return; const uid = session.user.id;
      if(await korrFenster(c, uid)) return;
      const { data: rows, error } = await c.from('zeit_monat').select('*').eq('benutzer_id', uid).not('frei_am', 'is', null).is('einwand', null).order('monat'); if(error || !rows || !rows.length) return;
      const jetzt = new Date(), kand = rows.filter(r => !r.spaeter_bis || new Date(r.spaeter_bis) < jetzt); if(!kand.length) return;
      const { data: vis } = await c.from('zeit_visum').select('monat,am').eq('benutzer_id', uid);
      const r = kand.find(x => !(vis || []).some(v => v.monat === x.monat && new Date(v.am) > new Date(x.frei_am))); if(!r) return;
      if(!window.KGZeit) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '/kg-zeit.js?v=27'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      const Z = window.KGZeit, mo = String(r.monat).slice(0, 10), y = +mo.slice(0, 4), m = +mo.slice(5, 7) - 1, e = Z.ds(new Date(y, m + 1, 0));
      const D = await Z.lade(c, [uid], [mo, Z.VISUM_AB].sort()[0], e), V = Z.verlauf(D, uid, e), M = Z.monat(D, uid, V, y, m), wa = Z.wiederAuf(D, uid, mo);   // wa: abgeschlossen und vom Büro wieder geöffnet
      if(document.getElementById('kgMonFen')) return;
      const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
      const zl = (l, v, b) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${l}</span>${b ? `<b>${v}</b>` : `<span>${v}</span>`}</div>`;
      const korr = M.korrL.map(k => `<div style="border-top:1px solid #EEF1F4;padding-top:5px;margin-top:3px">${zl((k.auszahlung ? 'Auszahlung' : 'Korrektur Büro'), [k.std_min ? Z.hm(k.std_min, true) : '', +k.ferien_tage ? (+k.ferien_tage > 0 ? '+' : '') + Z.tg(+k.ferien_tage) + ' T Ferien' : ''].filter(Boolean).join(' · '))}<div style="font-size:12px;color:#5f646b">${esc(k.notiz)}</div></div>`).join('');
      const d = document.createElement('div'); d.id = 'kgMonFen';
      d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(35,43,53,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Arial,Helvetica,sans-serif';
      d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${Z.MON[m]} visieren" style="background:#fff;color:#323E4E;border-radius:14px;padding:18px;width:100%;max-width:360px;box-shadow:0 10px 30px rgba(35,43,53,.25);display:flex;flex-direction:column;gap:12px;font-size:14px">
        <div style="font-size:18px;font-weight:600">${Z.MON[m]} ${y} ${wa ? 'nochmals ' : ''}visieren</div>
        ${wa ? `<div style="background:#F5F7F9;border-radius:8px;padding:9px 11px;font-size:13px;line-height:1.45"><span style="white-space:pre-line">${esc(wa.notiz)}</span>${Z.monDiff(wa.vorher, Z.monBild(D, uid, V, mo)).map(q => `<br>${esc(q[0])}: ${q[1]} → <b>${q[2]}</b>`).join('')}</div>` : ''}
        <div style="display:flex;flex-direction:column;gap:5px">${zl('Gearbeitet', Z.hm(M.ist) || '0 Std.', true)}${zl('Soll', Z.hm(M.soll) || '0 Std.')}${zl('Monat', Z.hm(M.diff, true) || '0 Std.')}${korr}
          <div style="border-top:1px solid #EEF1F4;padding-top:5px;margin-top:3px">${zl('Saldo Ende ' + Z.MON[m], Z.hm(M.saldo1, true) || '0 Std.', true)}</div>${zl('Ferien übrig', Z.tg(M.ferien1) + ' T', true)}
          ${M.fehlt ? `<div style="color:#C0392B;font-size:12.5px">${M.fehlt} Arbeitstag${M.fehlt > 1 ? 'e' : ''} ohne Eintrag.</div>` : ''}
          <a href="/zeit-live-v1.html?v=monat&d=${mo}" style="font-size:13px;color:#323E4E">Tage ansehen</a></div>
        <div id="kgMfE" style="display:none;flex-direction:column;gap:6px"><label style="font-size:13px">Was stimmt nicht?<textarea id="kgMfT" rows="3" style="width:100%;box-sizing:border-box;font:inherit;font-size:15px;border:1px solid #D9DEE3;border-radius:8px;padding:8px;margin-top:4px"></textarea></label>
          <button type="button" data-kgm="senden" style="border:0;background:#323E4E;color:#fff;border-radius:8px;padding:12px;font:inherit;font-weight:600">Ans Büro senden</button></div>
        <div id="kgMfK" style="display:flex;flex-direction:column;gap:8px">
          <button type="button" data-kgm="ok" style="border:0;background:#323E4E;color:#fff;border-radius:8px;padding:13px;font:inherit;font-size:15px;font-weight:600">Visieren</button>
          <div style="display:flex;gap:8px"><button type="button" data-kgm="spaeter" style="flex:1;border:1px solid #D9DEE3;background:#fff;color:#323E4E;border-radius:8px;padding:11px;font:inherit">Später</button>
          <button type="button" data-kgm="nein" style="flex:1;border:1px solid #D9DEE3;background:#fff;color:#323E4E;border-radius:8px;padding:11px;font:inherit">Stimmt nicht</button></div></div>
        <div id="kgMfM" style="font-size:13px;color:#C0392B"></div></div>`;
      document.body.appendChild(d);
      const zu = () => d.remove(), msg = t => { d.querySelector('#kgMfM').textContent = t; };
      d.addEventListener('click', async ev => { const b = ev.target.closest && ev.target.closest('[data-kgm]'); if(!b) return; const a = b.dataset.kgm; b.disabled = true;
        let res;
        if(a === 'ok') res = await c.rpc('zeit_visieren', { p_monat: mo, p_geraet: navigator.userAgent, p_saldo: Math.round(M.saldo1), p_ferien: Math.round(M.ferien1 * 100) / 100, p_ist: Math.round(M.ist), p_bezogen: Math.round(M.fer * 100) / 100 });
        else if(a === 'spaeter') res = await c.rpc('zeit_spaeter', { p_monat: mo });
        else if(a === 'nein'){ d.querySelector('#kgMfK').style.display = 'none'; d.querySelector('#kgMfE').style.display = 'flex'; d.querySelector('#kgMfT').focus(); return; }
        else if(a === 'senden'){ const t = d.querySelector('#kgMfT').value.trim(); if(!t){ b.disabled = false; return msg('Bitte kurz schreiben, was nicht stimmt.'); } res = await c.rpc('zeit_einwand', { p_monat: mo, p_text: t }); }
        b.disabled = false; if(res && res.error) return msg(res.error.message);
        if(a === 'ok'){ d.firstElementChild.innerHTML = `<div style="font-size:16px;font-weight:600">Danke, ${Z.MON[m]} ist visiert.</div>`; setTimeout(zu, 1600); return; }
        if(a === 'senden'){ d.firstElementChild.innerHTML = '<div style="font-size:16px;font-weight:600">Danke, das Büro schaut es an.</div>'; setTimeout(zu, 1800); return; }
        zu(); });
    } catch(e){ console.warn('Monatsfenster', e); }
  }
  KG.monatsFenster = monatsFenster;
  window.addEventListener('load', () => setTimeout(monatsFenster, 1500));
})();
