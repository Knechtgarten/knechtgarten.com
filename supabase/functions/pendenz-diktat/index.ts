// ============================================================================
// Pendenzen-App (app/pendenzen-app.html): KI-Diktat. Nimmt eine Sprachaufnahme
// vom Handy entgegen und lässt sie von Google Gemini in zwei Formen schreiben:
//   wortlich – was gesagt wurde, möglichst wörtlich (Hochdeutsch, Mundart übertragen)
//   titel    – daraus eine kurze, saubere Pendenz (eine Zeile)
// Der wörtliche Text landet in der Notiz der Pendenz, damit nichts verloren geht.
//
// Aufruf: sb.functions.invoke('pendenz-diktat', { body: { audio_base64, mime_type } })
//   oder:  sb.functions.invoke('pendenz-diktat', { body: { text } })  – «Aufräumen»: diktierten/getippten Text zu einer kurzen Pendenz machen
// ============================================================================

import Anthropic from 'npm:@anthropic-ai/sdk';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

// Gemini antwortet manchmal mit Markdown um das JSON herum – nur den Objekt-Teil herausschneiden
function extrahiereJsonObjekt(text: string): Record<string, unknown> {
  const start = text.indexOf('{'), ende = text.lastIndexOf('}');
  if (start === -1 || ende < start) throw new Error('Kein JSON-Objekt in der Antwort gefunden.');
  return JSON.parse(text.slice(start, ende + 1));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { audio_base64, mime_type, text: eingabe, modus, kunden, korrigieren, titel_pendenz } = await req.json().catch(() => ({}));
    const istNotiz = modus === 'notiz';
    const kundenListe: string[] = Array.isArray(kunden) ? kunden.map((k: unknown) => String(k)).slice(0, 12) : [];
    const nurText = typeof eingabe === 'string' && eingabe.trim().length > 0;
    if (!nurText && (!audio_base64 || typeof audio_base64 !== 'string')) return json({ error: 'audio_base64 oder text ist erforderlich.' }, 400);
    // Browser liefern z. B. "audio/webm;codecs=opus" – Gemini will nur den Grundtyp
    const mime = String(mime_type || 'audio/webm').split(';')[0].trim();

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return json({ error: 'GEMINI_API_KEY ist serverseitig nicht hinterlegt.' }, 400);

    const prompt = `Das ist eine kurze Sprachnotiz von Stefan oder einem Mitarbeiter von Knechtgarten, einem Gartenbauunternehmen in Heimenschwand (Kanton Bern, Schweiz).
Gesprochen wird Schweizer Hochdeutsch oder Berndeutsch, oft unterwegs (Auto, Baustelle), mit Füllwörtern und Neuanfängen.
Fachwörter aus Gartenbau, Bepflanzung, Schwimmteich, Poolbau, Bewässerung und Baustelle sind häufig (z. B. Quellstein, Schwimmteich, UVC, Rollrasen, Bagger, Offerte, AVOR, Rapport).
Gib zwei Dinge zurück:
1. "wortlich": was gesagt wurde, möglichst wörtlich, aber in Schweizer Hochdeutsch geschrieben (ss statt ß, Mundart ins Hochdeutsche übertragen), ohne Füllwörter wie "ähm".
2. "titel": daraus EINE kurze, klare Pendenz (max. ca. 12 Wörter), wie man sie auf eine Pendenzenliste schreibt, z. B. "Grunder: Quellsteine in Betrieb nehmen" oder "Offerte Müller nachfassen". Namen von Personen und Kunden beibehalten. Keine Erfindungen, nichts hinzufügen, was nicht gesagt wurde.
Wenn nichts Verständliches gesagt wurde, gib bei beiden einen leeren Text zurück.
Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Markdown: {"wortlich": string, "titel": string}`;

    // Modus «notiz» (Handy-Startseite, eigene Notizen der Mitarbeitenden, 2026-11-29):
    // EINE Notiz, kurzer Titel als erste Zeile; Aufzählungen (z. B. Material) als Liste mit «• »; sonst wörtlich. Dazu der erwähnte Kunde aus der Liste.
    const promptNotiz = `Das ist eine kurze Sprachnotiz eines Mitarbeiters von Knechtgarten (Gartenbau, Kanton Bern, Schweiz), die er sich selbst macht.
Gesprochen wird Schweizer Hochdeutsch oder Berndeutsch, oft mit Füllwörtern. Fachwörter aus Gartenbau, Pflästerung, Bepflanzung, Pool und Baustelle sind häufig.
Mache daraus GENAU EINE Notiz in Schweizer Hochdeutsch (ss statt ß):
- Erste Zeile: kurzer Titel (max. ca. 6 Wörter), z. B. "Morgen mitnehmen" oder "Hubacher: Schlüssel".
- Danach der Inhalt. Wenn mehrere Dinge aufgezählt werden (Material, Werkzeug, Schritte), schreibe jedes auf eine eigene Zeile mit "• " davor. Sonst ein bis zwei kurze Sätze.
- Nichts erfinden, nichts weglassen, keine Füllwörter.
${kundenListe.length ? `Baustellen dieser Person in den nächsten Tagen: ${kundenListe.map((k, i) => `${i}: ${k}`).join('; ')}.
Wird eine davon erwähnt (Name des Kunden oder Orts), gib ihre Nummer als "kunde" zurück, sonst -1.` : 'Gib "kunde": -1 zurück.'}
Wenn nichts Verständliches gesagt wurde, gib "text": "" zurück.
Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Markdown: {"text": string, "kunde": number}`;
    // Modus «pendenz» (Widget «Pendenz erfassen», 2026-12-03): Text korrigieren wie ein guter Lektor, NICHT kürzen;
    // dazu ein Titel aus 3–5 Wörtern (wird nur bei mehr als 6 Wörtern gebraucht). korrigieren=false: Text bleibt, nur der Titel.
    const istPendenz = modus === 'pendenz';
    const promptPendenz = (mitKorrektur: boolean) => `Das ist eine Pendenz, die ein Mitarbeiter von Knechtgarten (Gartenbau, Heimenschwand, Kanton Bern, Schweiz) ${mitKorrektur ? 'ins Handy gesprochen hat (von der Spracherkennung abgeschrieben, kann Hörfehler enthalten)' : 'getippt hat'}.
Fachwörter aus Gartenbau, Bepflanzung, Schwimmteich, Poolbau, Bewässerung, Maschinen und Baustelle sind häufig (z. B. Häcksler, Quellstein, UVC, Rollrasen, Bagger, Offerte, AVOR, Rapport).
${mitKorrektur ? `1. "korrigiert": den Text korrigiert – Rechtschreibung, Satzzeichen, Gross-/Kleinschreibung, offensichtliche Hörfehler und Fachbegriffe richtig, Schweizer Hochdeutsch (ss statt ß), Füllwörter weg. NICHT kürzen, nichts zusammenfassen, nichts hinzufügen, Sinn und Reihenfolge behalten.` : '1. "korrigiert": den Text unverändert zurückgeben.'}
2. "titel": ein kurzer Pendenz-Titel aus 3 bis 5 Wörtern, z. B. "Häcksler bei Holder bestellen" oder "Offerte Müller nachfassen". Namen beibehalten, nichts erfinden.
Wenn nichts Verständliches drinsteht, gib bei beiden "" zurück.
Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Markdown: {"korrigiert": string, "titel": string}`;
    const p = istNotiz ? promptNotiz : istPendenz ? promptPendenz(korrigieren !== false) : prompt;

    // Modus «ergaenzung» (Handy, 2026-12-03): gesprochene Ergänzung zu einer bestehenden Pendenz – korrigieren, Anrede weg, nichts kürzen
    if (modus === 'ergaenzung' && nurText) {
      try {
        const r: any = await new Anthropic().messages.create({
          model: 'claude-sonnet-5-5', max_tokens: 800,
          system: `Du bekommst eine gesprochene Ergänzung zu einer bestehenden Pendenz (To-do) von Knechtgarten, einem Gartenbauunternehmen in Heimenschwand (Kanton Bern, Schweiz). Der Text kommt von der Spracherkennung des Handys und kann Hörfehler enthalten; Fachwörter aus Gartenbau, Poolbau, Bewässerung, Maschinen und Baustelle sind häufig.
Schreibe die Ergänzung in sauberem Schweizer Hochdeutsch (ss statt ß): Rechtschreibung, Satzzeichen, Hörfehler und Fachbegriffe korrigieren, Füllwörter weg. Anrede an das Handy weglassen (z. B. «Ergänze noch», «Schreib dazu», «Füge hinzu»). NICHT kürzen, nichts hinzufügen. Mehrere Punkte als Zeilen mit «• ».
Antworte AUSSCHLIESSLICH mit einem JSON-Objekt: {"text": string}`,
          messages: [{ role: 'user', content: (titel_pendenz ? `Pendenz: ${String(titel_pendenz).slice(0, 300)}\n\n` : '') + 'Ergänzung: ' + eingabe.trim().slice(0, 4000) }],
        } as any);
        const t = (r.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
        return json({ text: String(extrahiereJsonObjekt(t).text ?? '').trim() || eingabe.trim() });
      } catch (_e) { return json({ text: eingabe.trim() }); }
    }
    // Modus «pendenz» mit Text (Handy-Startseite, 2026-12-03, Stefan: «muss wirklich gut funktionieren»): Claude versteht die Absicht
    // («Kannst du mir eine Pendenz machen, dass …» → nur die Aufgabe), korrigiert, entscheidet Titel/Notiz. Gemini bleibt Ersatz.
    if (istPendenz && nurText && Deno.env.get('ANTHROPIC_API_KEY')) {
      try {
        const heute = new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Zurich' });
        const r: any = await new Anthropic().messages.create({
          model: 'claude-sonnet-5-5', max_tokens: 800,
          system: `Du machst aus einer gesprochenen Eingabe eine Pendenz (To-do) für die Pendenzenliste von Knechtgarten, einem Gartenbauunternehmen in Heimenschwand (Kanton Bern, Schweiz). Heute ist ${heute}.
Der Text kommt von der Spracherkennung des Handys (Schweizerdeutsch oder Hochdeutsch gesprochen) und kann Hörfehler enthalten. Fachwörter aus Gartenbau, Bepflanzung, Schwimmteich, Poolbau, Bewässerung, Maschinen und Baustelle sind häufig (z. B. Häcksler, Quellstein, UVC, Rollrasen, Bagger, Offerte, AVOR, Rapport, Wärmetauscher).

So gehst du vor:
1. Verstehe die Absicht. Oft spricht die Person mit dem Handy wie mit einem Assistenten: «Kannst du mir eine Pendenz machen, dass ich morgen …», «Als Pendenz: …», «Schreib mir auf, …», «Erinnere mich …». Diese Anrede gehört NICHT in die Pendenz – nur die eigentliche Aufgabe.
2. Sagt die Person, es sei eine Test-Pendenz (z. B. «Testpendenz», «nur zum Testen»), beginnt der Titel mit «Test: ».
3. "titel": die Aufgabe als kurze, klare Pendenz, wie man sie auf eine Liste schreibt, z. B. «Material bei HGC abholen», «Wärmetauscher bei Wegmüller bestellen», «Offerte Müller nachfassen». Höchstens 6 Wörter (plus «Test: »; Namen zählen nicht mit). Namen von Personen, Firmen und Kunden immer vollständig behalten (Vor- und Nachname, wie gesagt). Hörfehler korrigieren.
4. "notiz": Nur wenn mehr gesagt wurde, als in den Titel passt (Details, Gründe, Mengen, Zeitpunkt wie «morgen», mehrere Punkte): der Inhalt in sauberem Schweizer Hochdeutsch (ss statt ß), korrigiert, aber NICHT gekürzt und ohne die Anrede aus Punkt 1. Mehrere Punkte als Zeilen mit «• ». Steht im Titel schon alles, ist "notiz" leer.
Nichts erfinden, nichts hinzufügen. Wenn nichts Verständliches drinsteht: beide leer.
${kundenListe.length ? `5. Baustellen dieser Person in den nächsten Tagen: ${kundenListe.map((k, i) => `${i}: ${k}`).join("; ")}. Wird eine davon erwähnt (Kunde oder Ort), gib ihre Nummer als "kunde" zurück, sonst -1.
` : ""}Antworte AUSSCHLIESSLICH mit einem JSON-Objekt: {"titel": string, "notiz": string, "kunde": number}`,
          messages: [{ role: 'user', content: eingabe.trim().slice(0, 4000) }],
        } as any);
        const t = (r.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
        return json({ titel: String(o.titel ?? "").trim(), notiz: String(o.notiz ?? "").trim(), kunde: Number.isInteger(o.kunde) ? o.kunde : -1, ki: "claude" });
        return json({ titel: String(o.titel ?? '').trim(), notiz: String(o.notiz ?? '').trim(), ki: 'claude' });
      } catch (_e) { /* weiter mit Gemini */ }
    }

    // Google benennt Modelle immer wieder um – mehrere Kandidaten durchprobieren (gleiches Muster wie preisliste-lesen)
    const MODELL_KANDIDATEN = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];
    let antwort: Response | null = null, letzterFehler = '';
    for (const modell of MODELL_KANDIDATEN) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modell}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: nurText
            ? [{ text: p.replace('Das ist eine kurze Sprachnotiz', 'Das ist der Text einer kurzen Sprachnotiz (vom Handy direkt abgeschrieben, kann Fehler enthalten)') + '\n\nText: ' + eingabe.trim().slice(0, 4000) }]
            : [{ text: p }, { inline_data: { mime_type: mime, data: audio_base64 } }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }),
      });
      if (res.ok) { antwort = res; break; }
      letzterFehler = `Modell "${modell}": Status ${res.status}. ${(await res.text().catch(() => '')).slice(0, 200)}`;
    }
    if (!antwort) return json({ error: `Gemini-Anfrage fehlgeschlagen. ${letzterFehler}` }, 400);

    const daten = await antwort.json();
    const text = (daten?.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || '').join('');
    if (!text) return json({ error: 'Gemini hat keine verwertbare Antwort geliefert.' }, 400);
    let o: Record<string, unknown>;
    try { o = extrahiereJsonObjekt(text); } catch (_e) { return json({ error: 'Antwort von Gemini war kein lesbares JSON.' }, 400); }

    if (istNotiz) return json({ text: String(o.text ?? '').trim(), kunde: Number.isInteger(o.kunde) ? o.kunde : -1 });
    if (istPendenz) return json({ korrigiert: String(o.korrigiert ?? '').trim(), titel: String(o.titel ?? '').trim() });
    return json({ wortlich: String(o.wortlich ?? '').trim(), titel: String(o.titel ?? '').trim() });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
