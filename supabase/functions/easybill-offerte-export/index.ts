// ============================================================================
// Offertentool 2027 - Offerte als Angebot nach Easybill exportieren
// (schreibender Zugriff - bisher gab es nur die lesende Kundensuche, siehe
// easybill-kunden-suche).
//
// Liest den bereits beim letzten Speichern in Tool A berechneten
// kosten_snapshot der Offerte (Gruppen mit Label + Zeilen), baut daraus die
// Easybill-Dokument-Positionen (TEXT-Positionen als fette Zwischentitel pro
// Kategorie, PRODUCT-Positionen fuer die einzelnen Kosten-Zeilen) und legt
// per Easybill-API ein neues Angebot an (POST /documents) oder ueberschreibt
// ein bereits frueher exportiertes (PUT /documents/{id}).
//
// Layout-Feinschliff vom 2026-09-15 (Vorgabe: soll aehnlich formatiert sein
// wie bisherige, manuell erfasste Knechtgarten-Offerten in Easybill):
// - Offerten-Titel wird als "title" am Dokument selbst mitgegeben (erscheint
//   in Easybill neben der Angebotsnummer).
// - Kategorie-Zwischentitel (Personalaufwand usw.) werden mit <b>...</b> in
//   der description umschlossen, damit sie fett erscheinen - Easybills
//   eigener PDF-Renderer unterstuetzt das offenbar bei TEXT-Positionen (nicht
//   offiziell dokumentiert, aber so beobachtet). Falls das bei einem
//   naechsten Test stattdessen die Tags woertlich anzeigt, muss das wieder
//   raus.
// - Das neu angelegte/aktualisierte Angebot wird direkt danach automatisch
//   "fertiggestellt" (POST /documents/{id}/done, siehe holeEndgueltigeNummer
//   unten) - Easybill vergibt sonst laut API-Doku keine Angebotsnummer
//   (Feld "number" bleibt bei Entwuerfen leer). Nutzerentscheid vom
//   2026-09-15: lieber sofort mit echter Nummer, als dauerhaft nur die
//   interne Easybill-ID anzuzeigen.
//
// Voraussetzung: der Kunde der Offerte muss eine easybill_id haben (also aus
// Easybill importiert/verknuepft sein) - sonst gibt es keine gueltige
// customer_id fuer Easybill.
//
// Preise werden NETTO uebertragen, Easybill rechnet die MwSt selbst drauf
// (vat_percent pro Position) - siehe EASYBILL_MWST_SATZ unten: der
// kosten_snapshot traegt aktuell keinen MwSt-Satz pro Zeile, darum vorerst
// ein fester Satz fuer alle Positionen (8.1% Normalsatz, bislang der einzige
// bei Knechtgarten verwendete Satz).
//
// Aufruf vom Client: sb.functions.invoke('easybill-offerte-export',
//   { body: { offerte_id, modus: 'neu' | 'ueberschreiben' } })
// Antwort bei Erfolg: { document_id, document_number }
// ============================================================================

import { istExtern } from '../_shared/nicht-extern.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const EASYBILL_BASE_URL = 'https://api.easybill.de/rest/v1';
const EASYBILL_MWST_SATZ = 8.1;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Rundet auf Rappen und wandelt in die von Easybill erwartete Ganzzahl-
// Darstellung um (150 = CHF 1.50).
function chfZuRappen(chf: number): number {
  return Math.round((chf || 0) * 100);
}

// Ersteller im Easybill-Angebot (Feld login_id, in Easybill als Bearbeiter
// sichtbar): Login mit derselben E-Mail wie der Ersteller der Offerte im
// Knecht-Tool, sonst wie die Person, die gerade exportiert. Ohne Treffer
// bleibt das Feld weg (Easybill nimmt dann den API-Login).
async function easybillLoginFuer(emails: (string | null | undefined)[], auth: string): Promise<number | undefined> {
  const gesucht = emails.map(e => (e || '').trim().toLowerCase()).filter(Boolean);
  if (!gesucht.length) return undefined;
  try {
    const res = await fetch(`${EASYBILL_BASE_URL}/logins?limit=1000`, { headers: { Authorization: auth } });
    if (!res.ok) return undefined;
    const logins = ((await res.json())?.items || []) as { id: number; email: string }[];
    for (const e of gesucht) {
      const l = logins.find(x => (x.email || '').trim().toLowerCase() === e);
      if (l) return l.id;
    }
  } catch (_) { /* ohne Login-Zuordnung weiter */ }
  return undefined;
}

// Easybill vergibt einem Dokument im Entwurfsstatus laut API-Doku keine
// Beleg-/Angebotsnummer (Feld "number" bleibt leer) - erst POST
// /documents/{id}/done "fertigstellt" das Dokument und loest die
// Nummernvergabe aus. Nutzerentscheid vom 2026-09-15: automatisch sofort
// fertigstellen (statt dauerhaft Entwurf), damit in Tool A sofort die echte
// Nummer (z.B. "26-18527") statt der internen Easybill-ID erscheint.
async function holeEndgueltigeNummer(documentId: number, auth: string): Promise<string | null> {
  const holeNummer = async () => {
    const res = await fetch(`${EASYBILL_BASE_URL}/documents/${documentId}`, { headers: { Authorization: auth } });
    if (!res.ok) return null;
    const ergebnis = await res.json().catch(() => null);
    return ergebnis?.number ?? null;
  };
  const bereitsVorhanden = await holeNummer();
  if (bereitsVorhanden) return bereitsVorhanden;
  try {
    // Laut easybill-API-Referenz (documentsIdDonePut) ist das ein PUT, nicht
    // POST - die Response enthaelt bereits das aktualisierte Dokument
    // inklusive der neu vergebenen Nummer, darum hier direkt daraus lesen
    // statt nochmal separat nachzufragen.
    const doneRes = await fetch(`${EASYBILL_BASE_URL}/documents/${documentId}/done`, { method: 'PUT', headers: { Authorization: auth } });
    if (doneRes.ok) {
      const doneErgebnis = await doneRes.json().catch(() => null);
      if (doneErgebnis?.number) return doneErgebnis.number;
    }
  } catch (_e) {
    // Fertigstellen fehlgeschlagen (z.B. bereits fertiggestellt, oder
    // Easybill laesst es fuer diesen Dokumenttyp/Status nicht zu) - kein
    // harter Fehler, wir zeigen dann weiterhin die interne ID als Fallback.
  }
  return await holeNummer();
}

// Prueft, ob das verknuepfte Easybill-Dokument noch existiert. Wird ein Angebot
// in Easybill von Hand geloescht, antwortet die API mit 404 ("Document#... not
// found") - dann ist die gespeicherte Verknuepfung ungueltig und die Offerte
// soll sich wieder verhalten, als waere sie nie uebertragen worden.
// null = unklar (Netzwerk-/anderer Fehler): Verknuepfung dann NICHT anfassen.
async function dokumentExistiert(documentId: number, auth: string): Promise<boolean | null> {
  try {
    const res = await fetch(`${EASYBILL_BASE_URL}/documents/${documentId}`, { headers: { Authorization: auth } });
    if (res.status === 404) return false;
    if (res.ok) return true;
    return null;
  } catch (_e) {
    return null;
  }
}

// Korrespondenz an Stammkontakt (2026-12-02): Hat der Kunde in Kontakte einen Stammkontakt mit Häkchen
// «Korrespondenz an Stammkontakt», geht das Angebot an dessen Adresse – über einen Easybill-Kontakt beim Kunden
// (customer bleibt der Kunde, die Rechnung später also auch). Der Kontakt wird über die Notiz wiedergefunden und
// bei jedem Export mit der aktuellen Adresse aus unserem Tool nachgeführt (unser Tool führt die Adressen).
const LAND_CODE: Record<string, string> = { schweiz: 'CH', deutschland: 'DE', 'österreich': 'AT', oesterreich: 'AT', liechtenstein: 'LI', frankreich: 'FR', italien: 'IT' };
const ANREDE_CODE: Record<string, number> = { herr: 1, frau: 2, firma: 3, familie: 5 };
export async function korrespondenzKontakt(sb: any, kundeId: string, ebKunde: number, auth: string, wahl: boolean | null = null): Promise<number | null> {
  const { data: bz } = await sb.from('kunde_beziehung')
    .select('korrespondenz, stamm:kunde_zu ( id, name, firma, anrede, vorname, nachname, zusatz1, zusatz2, strasse, plz, ort, land, kontaktdaten )')
    .eq('kunde_von', kundeId).eq('art', 'stamm').maybeSingle();
  // Wahl in der Offerte (offerte.korrespondenz_stamm) geht vor, sonst das Häkchen beim Stammkontakt
  if (!(wahl ?? bz?.korrespondenz)) return null;
  const s = bz?.stamm;
  if (!s) return null;
  if (!s.strasse || !s.ort) throw new Error(`Der Stammkontakt «${s.name}» hat keine vollständige Adresse (Strasse und Ort nötig).`);
  const marke = `Knecht-Tool Stammkontakt ${s.id}`;
  const kd = s.kontaktdaten || {};
  const kontakt = {
    company_name: s.firma || null,
    first_name: s.firma ? null : (s.vorname || null),
    last_name: s.firma ? null : (s.nachname || s.name || null),
    salutation: ANREDE_CODE[(s.anrede || '').toLowerCase()] ?? 0,
    suffix_1: s.zusatz1 || null, suffix_2: s.zusatz2 || null,
    street: s.strasse, zip_code: s.plz || null, city: s.ort,
    country: LAND_CODE[(s.land || 'Schweiz').toLowerCase()] || 'CH',
    phone_1: kd.telefon1 || null, mobile: kd.mobil || null,
    emails: Array.isArray(kd.emails) ? kd.emails.filter(Boolean) : [],
    note: marke,
  };
  const basis = `${EASYBILL_BASE_URL}/customers/${ebKunde}/contacts`;
  const liste = await fetch(`${basis}?limit=1000`, { headers: { Authorization: auth } });
  if (!liste.ok) throw new Error(`Easybill-Kontakte konnten nicht gelesen werden (${liste.status}).`);
  const vorhanden = ((await liste.json())?.items || []).find((c: any) => (c.note || '').includes(marke));
  const res = await fetch(vorhanden ? `${basis}/${vorhanden.id}` : basis, {
    method: vorhanden ? 'PUT' : 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(kontakt),
  });
  const r = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Easybill-Kontakt für den Stammkontakt abgelehnt: ${JSON.stringify(r)}`);
  return r.id ?? vorhanden?.id ?? null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (await istExtern(req)) return json({ error: 'Kein Zugriff.' }, 403);
    const { offerte_id, modus } = await req.json().catch(() => ({}));
    if (!offerte_id) return json({ error: 'offerte_id fehlt.' }, 400);
    if (!['neu', 'ueberschreiben', 'status'].includes(modus)) return json({ error: 'modus muss "neu", "ueberschreiben" oder "status" sein.' }, 400);

    const apiKey = Deno.env.get('EASYBILL_API_KEY');
    const email = Deno.env.get('EASYBILL_EMAIL');
    if (!apiKey || !email) {
      return json({ error: 'Easybill ist noch nicht konfiguriert (EASYBILL_API_KEY/EASYBILL_EMAIL fehlen).' }, 500);
    }
    const auth = 'Basic ' + btoa(`${email}:${apiKey}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const sb = createClient(supabaseUrl, serviceRoleKey);

    const { data: offerte, error: offErr } = await sb
      .from('offerte')
      .select(`
        id, titel, offertnummer, kosten_snapshot, easybill_document_id, easybill_document_number,
        beschreibung_block, optionen_text_liste, schlusstext,
        korrespondenz_stamm, adresse_fix, objekt:objekt_id ( name, strasse, plz, ort ),
        kunde:kunde_id ( id, easybill_id, name, strasse, plz, ort ),
        ersteller:erstellt_von ( email, name_dokumente, anzeigename )
      `)
      .eq('id', offerte_id)
      .single();
    if (offErr || !offerte) return json({ error: 'Offerte nicht gefunden.' }, 404);

    // "status": kein neuer Export, sondern nur nachfragen, ob Easybill dem
    // beim letzten Export noch nummernlosen Entwurf inzwischen eine
    // Angebotsnummer vergeben hat (das passiert bei Easybill nicht immer
    // sofort bei der Erstellung, siehe Beobachtung vom 2026-09-15: PDF aus
    // Easybill zeigte "26-18527", obwohl unser gespeichertes
    // easybill_document_number nach dem Export noch leer war). Wird von
    // Tool A automatisch im Hintergrund aufgerufen, wenn eine Offerte mit
    // Easybill-Verknuepfung aber ohne lokal bekannte Nummer geladen wird.
    if (modus === 'status') {
      if (!offerte.easybill_document_id) return json({ error: 'Für diese Offerte gibt es noch kein Easybill-Angebot.' }, 400);
      if (await dokumentExistiert(offerte.easybill_document_id, auth) === false) {
        await sb.from('offerte').update({ easybill_document_id: null, easybill_document_number: null, easybill_exported_at: null }).eq('id', offerte_id);
        return json({ geloescht: true, document_id: null, document_number: null });
      }
      const neueNummer = await holeEndgueltigeNummer(offerte.easybill_document_id, auth);
      if (neueNummer && neueNummer !== offerte.easybill_document_number) {
        await sb.from('offerte').update({ easybill_document_number: neueNummer }).eq('id', offerte_id);
      }
      return json({ document_id: offerte.easybill_document_id, document_number: neueNummer });
    }

    const kunde = offerte.kunde as any;
    if (!kunde?.easybill_id) {
      return json({ error: 'Dieser Kunde ist nicht mit Easybill verknüpft (keine easybill_id). Bitte zuerst in Easybill erfassen oder hier mit einem bestehenden Easybill-Kunden verknüpfen.' }, 400);
    }

    if (modus === 'ueberschreiben' && !offerte.easybill_document_id) {
      return json({ error: 'Für diese Offerte gibt es noch kein Easybill-Angebot zum Überschreiben.' }, 400);
    }

    const snapshot = offerte.kosten_snapshot as { gruppen?: { label: string; zeilen: any[] }[] } | null;
    if (!snapshot?.gruppen?.length) {
      return json({ error: 'Diese Offerte hat noch keine berechnete Kostentabelle (bitte zuerst in Tool A einmal speichern).' }, 400);
    }

    // Positionen: pro Kategorie-Gruppe zuerst eine TEXT-Position (fetter
    // Zwischentitel), danach je eine PRODUCT-Position pro Kostenzeile -
    // geloeschte/ausgeblendete Zeilen (geloescht:true) werden uebersprungen,
    // genau wie in der Offerten-Ansicht selbst.
    const items: any[] = [];
    if (offerte.beschreibung_block?.trim()) {
      items.push({ type: 'TEXT', description: offerte.beschreibung_block.trim() });
    }
    for (const gruppe of snapshot.gruppen) {
      // Optionale Zeilen stehen im Snapshot als geloescht:true + optional:true -
      // sie gehen mit, aber als "Nicht berechnen" (POSITION_NOCALC, zaehlt nicht zum Total).
      const zeilen = (gruppe.zeilen || []).filter((z: any) => !z.geloescht || z.optional);
      if (!zeilen.length) continue;
      // Fett dargestellt, wie es Easybills eigener PDF-Renderer bei <b>...</b>
      // in der description auch fuer manuell erfasste Zwischentitel tut.
      items.push({ type: 'TEXT', description: `<b>${gruppe.label}</b>` });
      for (const z of zeilen) {
        // Rabatt pro Zeile im Easybill-Format (geprüft an echten Angeboten):
        // Prozent = PERCENT (Wert 10 = 10 %), CHF pro Einheit = QUANTITY (Rappen), CHF pauschal = AMOUNT (Rappen)
        const rabatt = Number(z.rabatt) || 0;
        const rabattFelder = !rabatt ? {} :
          z.rabatt_art === 'einheit' ? { discount: chfZuRappen(rabatt), discount_type: 'QUANTITY' } :
          z.rabatt_art === 'pauschal' ? { discount: chfZuRappen(rabatt), discount_type: 'AMOUNT' } :
          { discount: rabatt, discount_type: 'PERCENT' };
        items.push({
          type: z.optional ? 'POSITION_NOCALC' : 'PRODUCT',
          description: z.bezeichnung,
          quantity: z.menge,
          unit: z.einheit || undefined,
          single_price_net: chfZuRappen(z.preis),
          // MwSt pro Zeile (Normal/Reduziert, Satz am Offertdatum) – ältere Snapshots ohne Satz: Normalsatz
          vat_percent: z.mwst_satz != null ? Number(z.mwst_satz) : EASYBILL_MWST_SATZ,
          ...rabattFelder,
        });
      }
    }
    if (offerte.optionen_text_liste?.trim()) {
      // «Arbeitsbeschrieb» als fetter Zwischentitel wie die Kategorien (Arbeitsleistung, Materialaufwand …)
      items.push({ type: 'TEXT', description: '<b>Arbeitsbeschrieb</b>' });
      items.push({ type: 'TEXT', description: offerte.optionen_text_liste.trim() });
    }

    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const aufrufer = token ? (await sb.auth.getUser(token).catch(() => null))?.data?.user?.email : undefined;
    const login_id = await easybillLoginFuer([(offerte.ersteller as any)?.email, aufrufer], auth);

    // Korrespondenz an Stammkontakt: Easybill-Kontakt beim Kunden anlegen bzw. nachführen
    let kontaktId: number | null = null;
    try { kontaktId = await korrespondenzKontakt(sb, kunde.id, kunde.easybill_id, auth, (offerte as any).korrespondenz_stamm ?? null); }
    catch (e) { return json({ error: String((e as Error).message || e) }, 400); }
    // Angebot an den Stammkontakt: erste Zeile «Betrifft» mit Kunde und Arbeitsort (Objekt > frühere Adresse > Kundenadresse)
    if (kontaktId) {
      const o = (offerte as any).objekt || (offerte as any).adresse_fix || kunde;
      const adr = [o?.strasse, [o?.plz, o?.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      items.unshift({ type: 'TEXT', description: `<b>Betrifft:</b> ${[kunde.name, (offerte as any).objekt?.name, adr].filter(Boolean).join(', ')}` });
    }
    // «Text unter dem Total» (Easybill-Feld text): eigener Text der Offerte, sonst Standard aus Einstellungen › Offerten;
    // {Name} = wer die Offerte erstellt hat
    let schluss = String((offerte as any).schlusstext || '').trim();
    if (!schluss) {
      const { data: st } = await sb.from('app_einstellung').select('wert').eq('schluessel', 'offerte_schlusstext').maybeSingle();
      schluss = String(st?.wert || '').trim();
    }
    const erstellerName = (offerte.ersteller as any)?.name_dokumente || (offerte.ersteller as any)?.anzeigename || '';
    const textUnten = schluss.replace(/\{Name\}/g, erstellerName)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>');
    const payload = {
      type: 'OFFER',
      title: offerte.titel || undefined,
      text: textUnten,
      customer_id: kunde.easybill_id,
      contact_id: kontaktId, // Korrespondenz an Stammkontakt (sonst null = Kundenadresse)
      currency: 'CHF',
      login_id,
      items,
    };

    // Beim Ueberschreiben zuerst pruefen, ob das Angebot in Easybill noch
    // existiert. Wurde es dort geloescht, wird stattdessen ein neues angelegt
    // (alte Verknuepfung faellt weg).
    let istUeberschreiben = modus === 'ueberschreiben';
    let angebotWarGeloescht = false;
    if (istUeberschreiben && await dokumentExistiert(offerte.easybill_document_id, auth) === false) {
      istUeberschreiben = false;
      angebotWarGeloescht = true;
    }
    const url = istUeberschreiben ? `${EASYBILL_BASE_URL}/documents/${offerte.easybill_document_id}` : `${EASYBILL_BASE_URL}/documents`;
    const method = istUeberschreiben ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const ergebnis = await res.json().catch(() => null);
    if (!res.ok) {
      return json({ error: `Easybill hat den Export abgelehnt: ${JSON.stringify(ergebnis)}` }, res.status);
    }

    const easybillNummer = await holeEndgueltigeNummer(ergebnis.id, auth);

    const { error: updateErr } = await sb.from('offerte').update({
      easybill_document_id: ergebnis.id,
      easybill_document_number: easybillNummer,
      easybill_exported_at: new Date().toISOString(),
    }).eq('id', offerte_id);
    if (updateErr) return json({ error: friendlyDbError(updateErr) }, 500);

    return json({ document_id: ergebnis.id, document_number: easybillNummer, neu_angelegt: angebotWarGeloescht });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function friendlyDbError(e: unknown): string {
  return `Angebot wurde in Easybill angelegt, aber die Rückspeicherung ins Offertentool ist fehlgeschlagen: ${String(e)}`;
}
