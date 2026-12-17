/* kg-zeit.js – Zeiterfassung «Zeit»: gemeinsame Rechnung für Handy (zeit-live-v1), Planer-Reiter «Personal» und Kachel «Anstellung & Zeit».
   Soll pro Tag aus zeit_anstellung (Minuten pro Wochentag, ab Datum), Feiertage (planer_feiertag) = Soll 0.
   Abwesenheiten aus dem Planer (planer_einsatz art 'absenz'), Wirkung aus planer_absenz_typ.zeit_wirkung:
     ferien = Soll erfüllt + Ferientage, bezahlt = Soll erfüllt, kompensation = nichts (Saldo sinkt), unbezahlt = Soll fällt weg.
   Saldo läuft ab dem letzten Anker: Startsaldo (zeit_korrektur art 'start') oder Jahresabschluss (zeit_abschluss, gilt ab 1.1. Folgejahr).
   Ferien: am Anker der Rest des Jahres anteilig, jeden 1.1. der volle Jahresanspruch (Wochen × 5 × Pensum, 5 Wo., ab dem Jahr mit 50 J. 6 Wo.).
   Nach dem Austritt wird nichts mehr gerechnet. 2026-12-07
   Ergänzt 2026-12-08: Lohnart Stundenlohn (kein Soll, keine Ferien), Karenztage bei Krankheit (erste 1–2 Arbeitstage eines Krankheitsfalls = Minus),
   6. Ferienwoche ab dem Geburtstag (tageweise), neue Leute ab Eintritt (ab 2027), Sperre 8 Tage + Freigabe, Monatsvisum.
   Ergänzt 2026-12-09: Fixtag (zeit_tag.fix schule/kurs/ausflug, fix_anteil 1 / 0.5) zählt fix Z.STD (Jahresdurchschnitt 8:24), nicht das Tagessoll;
   «Abwesend» (zeit_tag.abwesend, Grund in notiz) zählt 0 wie Frei, bis das Büro im Planer den Grund einträgt. Planer-Absenz mit Wirkung 'fix' (Schule, Kurs) = gleich.
   Ergänzt 2026-12-09: Unfall 50 % (planer_sperre art 'unfall50', grauer Rahmen) = Gutschrift 50 % vom Tagessoll. Bezahlte Absenzen (Krank, Unfall, Militär, Unfall 50 %)
   zusammen mit der gearbeiteten Zeit höchstens bis zum Tagessoll – nie Überzeit daraus.
   Ergänzt 2026-12-10 (Abgleich TimeRocket): Krank 50 % (planer_sperre art 'krank50') wie Unfall 50 %. Fixtag/Schule/Kurs = 8:24, aber höchstens das Tagessoll,
   sobald dieses über 0 liegt (halber Tag bei Teilzeit = 4:12). Karenztage für alle gleich (Einstellungen › Zeit).
   Ergänzt 2026-12-10: Fixtage (Schule, Kurs, Bezahlt frei = Wirkung 'fix') zählen NUR vom Handy; im Planer sind sie nur Planung
   (vorher doppelt: Planer-Gutschrift + Handy). Steht's im Planer und fehlt auf dem Handy → Tag «fehlt».
   Prüfung 2026-12-10: stabile Sortierung beim seitenweisen Laden (sonst fehlende Zeilen ab 1000), Karenz mit 31 Tagen Vorlauf und nach Pensum-Arbeitstagen,
   Korrekturen nach dem Austritt zählen, Stundenlohn ohne Saldo, Visum-Vergleich über Zahlen (Saldo, Ist, bezogene Ferien). */
(function(){
  const Z = window.KGZeit = {};
  const pad = n => String(n).padStart(2, '0');
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const WKEY = [null, 'min_mo', 'min_di', 'min_mi', 'min_do', 'min_fr', 'min_sa'];
  Z.MON = MON; Z.WT = WT; Z.WKEY = WKEY; Z.STD = 504;   // Tagessoll bei 100 % (Minuten), aus Einstellungen › Zeit (app_einstellung 'zeit'), Standard 42 Std. / 5 Tage
  Z.CFG = { wochenstunden: 42, arbeitstage: 5, ferien_wochen: 5, ferien_wochen_alt: 6, ferien_alter: 50, karenz_tage: 0 };
  let cfgGeladen = null;
  Z.ladeCfg = (sb, neu) => { if(cfgGeladen && !neu) return cfgGeladen;
    cfgGeladen = sb.from('app_einstellung').select('wert').eq('schluessel', 'zeit').maybeSingle().then(({ data }) => {
      let w = {}; try { w = data && data.wert ? (typeof data.wert === 'string' ? JSON.parse(data.wert) : data.wert) : {}; } catch(e){}
      Z.CFG = Object.assign({ wochenstunden: 42, arbeitstage: 5, ferien_wochen: 5, ferien_wochen_alt: 6, ferien_alter: 50, karenz_tage: 0 }, w);
      Z.STD = Math.round(Z.CFG.wochenstunden * 60 / (Z.CFG.arbeitstage || 5)); return Z.CFG; }).catch(() => Z.CFG);
    return cfgGeladen; };
  Z.arbeitstag = wd => wd >= 1 && wd <= Math.min(6, Z.CFG.arbeitstage || 5);   // 1 = Montag
  Z.ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  Z.pd = s => { const [y, m, t] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, t); };
  Z.add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  Z.addS = (s, n) => Z.ds(Z.add(Z.pd(s), n));
  Z.heute = () => Z.ds(new Date());
  Z.montag = d => { const x = Z.add(d, -((d.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x; };
  Z.kw = d => { const t = new Date(d); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); const j = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); };
  // Minuten → «8:45», mit vz «+1:15» / «−0:30»
  // Stunden und Minuten immer ausgeschrieben (2026-12-15): «8 Std. 45 Min.», «8 Std.», «45 Min.»; Uhrzeiten bleiben «07:15» (Z.tt)
  Z.std = a => { const h = Math.floor(a / 60), mi = a % 60; return h && mi ? `${h} Std. ${mi} Min.` : mi ? `${mi} Min.` : `${h} Std.`; };
  // Für Spalten (2026-12-16): Minuten immer zweistellig, damit Std. und Min. gerade untereinander stehen
  Z.hs = (m, vz) => { if(m == null || isNaN(m)) return ''; m = Math.round(m); const a = Math.abs(m), h = Math.floor(a / 60), mi = String(a % 60).padStart(2, '0'); return (m < 0 ? '−' : vz && a ? '+' : '') + (h || !a ? `${h} Std. ` : '') + `${mi} Min.`; };
  Z.hm = (m, vz) => { if(m == null || isNaN(m)) return ''; m = Math.round(m); const neg = m < 0, a = Math.abs(m), s = Z.std(a); return neg ? '−' + s : vz && a ? '+' + s : s; };
  Z.tm = t => t ? +String(t).slice(0, 2) * 60 + +String(t).slice(3, 5) : null;   // '07:15:00' → 435
  Z.tt = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  Z.tg = n => { const r = Math.round(n * 100) / 100; return String(r).replace('.', ','); };   // Ferientage «14,5»
  Z.datum = s => { const d = Z.pd(s); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
  Z.tagTxt = s => { const d = Z.pd(s); return `${WT[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
  Z.arbeit = r => r && r.beginn && r.ende ? Math.max(0, Z.tm(r.ende) - Z.tm(r.beginn) - (r.znueni_min || 0) - (r.mittag_min || 0)) : 0;
  Z.fixTag = basis => basis > 0 ? Math.min(Z.STD, basis) : Z.STD;   // Fixtag: 8:24, höchstens das Tagessoll (wenn > 0)
  Z.fixMin = (r, basis) => r && r.fix ? Math.round(Z.fixTag(basis) * (+r.fix_anteil || 0)) : 0;
  Z.ist = (r, basis) => r ? Z.arbeit(r) + Z.fixMin(r, basis) : 0;
  Z.FIX = { schule: 'Schule', kurs: 'Kurs', ausflug: 'Ausflug', bezahlt: 'Bezahlt frei' };
  Z.FIX_GRUND = ['Umzug', 'Hochzeit', 'Geburt', 'Todesfall', 'Vaterschaft'];   // «Bezahlt frei»: Grund kommt in die Notiz
  // Kurztext eines erfassten Tages: «07:00–17:00» / «Kurs» / «Schule halber Tag · 13:00–17:00» / «Abwesend»
  Z.zeitTxt = r => { if(!r) return ''; if(r.abwesend) return 'Abwesend';
    const z = r.beginn && r.ende ? `${r.beginn.slice(0, 5)}–${r.ende.slice(0, 5)}` : '', f = r.fix ? Z.FIX[r.fix] + (+r.fix_anteil < 1 ? ' halber Tag' : '') : '';
    return [f, z].filter(Boolean).join(' · '); };
  Z.name = b => b ? (b.anzeigename || b.email || '') : '';
  Z.wochenSoll = a => a ? WKEY.slice(1, 6).reduce((s, k) => s + (+a[k] || 0), 0) + (+a.min_sa || 0) : Z.STD * (Z.CFG.arbeitstage || 5);

  async function alle(q){ const out = []; for(let i = 0; ; i += 1000){ const { data, error } = await q().range(i, i + 999); if(error) throw error; out.push(...(data || [])); if(!data || data.length < 1000) return out; } }

  // Daten für Personen (benutzer-IDs) laden; Tage ab dem frühesten Anker bis «bis»
  Z.lade = async (sb, ids, von, bis) => {
    ids = [...new Set(ids.filter(Boolean))];
    const D = { ids, benutzer: new Map(), anst: new Map(), korr: new Map(), absch: new Map(), frei: new Map(), visum: new Map(), mon: new Map(), typen: new Map(), feier: new Map(), pers: new Map(), tage: new Map(), abs: new Map(), u50: new Map(), von, bis };
    if(!ids.length) return D;
    await Z.ladeCfg(sb);
    const [b, an, ko, ab, ty, fe, pp, fr, vi, mo] = await Promise.all([
      alle(() => sb.from('benutzer').select('id,anzeigename,email,geburtsdatum,eintritt,austritt,zeit_start,zeit_ende,aktiv,pensum').in('id', ids)),
      alle(() => sb.from('zeit_anstellung').select('*').in('benutzer_id', ids).order('ab').order('id')),
      alle(() => sb.from('zeit_korrektur').select('*').in('benutzer_id', ids).order('datum').order('erstellt_am').order('id')),
      alle(() => sb.from('zeit_abschluss').select('*').in('benutzer_id', ids).order('jahr').order('id')),
      alle(() => sb.from('planer_absenz_typ').select('name,zeit_wirkung,grauton,gestreift')),
      alle(() => sb.from('planer_feiertag').select('datum,name')),
      alle(() => sb.from('planer_person').select('id,benutzer_id,name').in('benutzer_id', ids)),
      alle(() => sb.from('zeit_freigabe').select('*').in('benutzer_id', ids).or(`gueltig_bis.gte.${new Date().toISOString()},notiz.not.is.null`)).catch(() => []),
      alle(() => sb.from('zeit_visum').select('*').in('benutzer_id', ids).order('am').order('id')).catch(() => []),
      alle(() => sb.from('zeit_monat').select('*').in('benutzer_id', ids).order('monat').order('id')).catch(() => [])]);
    const grp = (rows, k) => { const m = new Map(ids.map(i => [i, []])); rows.forEach(r => m.get(r[k])?.push(r)); return m; };
    // Gerechnet wird mit Start/Ende des Zeitkontos (Standard = Eintritt/Austritt, Sonderfall eigenes Datum); Firmendaten bleiben in ein_firma/aus_firma (2026-12-10)
    b.forEach(x => { x.ein_firma = x.eintritt; x.aus_firma = x.austritt; if(x.zeit_start) x.eintritt = x.zeit_start; if(x.zeit_ende) x.austritt = x.zeit_ende; D.benutzer.set(x.id, x); }); D.anst = grp(an, 'benutzer_id'); D.korr = grp(ko, 'benutzer_id'); D.absch = grp(ab, 'benutzer_id'); D.frei = grp(fr, 'benutzer_id'); D.visum = grp(vi, 'benutzer_id'); D.mon = grp(mo || [], 'benutzer_id');
    ty.forEach(t => D.typen.set(t.name.toLowerCase(), t)); fe.forEach(f => D.feier.set(String(f.datum).slice(0, 10), f.name));
    pp.forEach(p => { if(!D.pers.has(p.benutzer_id)) D.pers.set(p.benutzer_id, []); D.pers.get(p.benutzer_id).push(p.id); });
    let v0 = von; ids.forEach(id => { const a = Z.anker(D, id, bis); if(a.datum && a.datum < v0) v0 = a.datum; }); D.ab = v0;
    const pids = [...D.pers.values()].flat();
    const [tg, ae, u5] = await Promise.all([
      alle(() => sb.from('zeit_tag').select('*').in('benutzer_id', ids).gte('tag', v0).lte('tag', bis).order('tag').order('benutzer_id')),
      pids.length ? alle(() => sb.from('planer_einsatz').select('id,person_id,beginn,ende,titel').eq('art', 'absenz').in('person_id', pids)
        .lt('beginn', Z.addS(bis, 1) + 'T23:59:59').gt('ende', Z.addS(v0, -31) + 'T00:00:00').order('beginn').order('id')) : [],
      pids.length ? alle(() => sb.from('planer_sperre').select('person_id,beginn,ende,art').in('art', ['unfall50', 'krank50']).in('person_id', pids)
        .lt('beginn', Z.addS(bis, 1) + 'T23:59:59').gt('ende', v0 + 'T00:00:00').order('beginn').order('id')).catch(() => []) : []]);
    ids.forEach(i => { D.tage.set(i, new Map()); D.abs.set(i, []); D.u50.set(i, []); });
    tg.forEach(r => D.tage.get(r.benutzer_id)?.set(r.tag, r));
    const pzb = new Map(); D.pers.forEach((l, bid) => l.forEach(p => pzb.set(p, bid)));
    ae.forEach(r => { const bid = pzb.get(r.person_id); if(bid) D.abs.get(bid).push({ s: new Date(r.beginn), e: new Date(r.ende), titel: r.titel || 'Abwesend' }); });
    u5.forEach(r => { const bid = pzb.get(r.person_id); if(bid) D.u50.get(bid).push({ s: new Date(r.beginn), e: new Date(r.ende), n: r.art === 'krank50' ? 'Krank 50 %' : 'Unfall 50 %' }); });
    return D;
  };

  // Anker = letzter Startsaldo oder Jahresabschluss bis «bis»
  Z.anker = (D, id, bis) => {
    let a = null;
    (D.absch.get(id) || []).forEach(x => { const d = `${x.jahr + 1}-01-01`; if(d <= bis && (!a || d > a.datum)) a = { datum: d, saldo: x.saldo_min, ferien: +x.ferien_rest, art: 'abschluss', jahr: x.jahr }; });
    (D.korr.get(id) || []).forEach(x => { if(x.art === 'start' && x.datum <= bis && (!a || x.datum >= a.datum)) a = { datum: x.datum, saldo: x.std_min, ferien: +x.ferien_tage, art: 'start', id: x.id }; });
    if(a) return a;
    const b = D.benutzer.get(id), an = (D.anst.get(id) || [])[0];
    return { datum: (b && b.eintritt) || (an && an.ab) || null, saldo: 0, ferien: 0, art: 'ohne' };
  };
  Z.anstAm = (D, id, s) => { let a = null; (D.anst.get(id) || []).forEach(x => { if(x.ab <= s) a = x; }); return a; };
  Z.ferienWochen = (D, id, s, a) => { if(a && a.ferien_wochen != null) return +a.ferien_wochen; const g = D.benutzer.get(id)?.geburtsdatum; if(!g) return +Z.CFG.ferien_wochen;
    const gs = String(g).slice(0, 10), stich = (+gs.slice(0, 4) + +Z.CFG.ferien_alter) + gs.slice(4); return s >= stich ? +Z.CFG.ferien_wochen_alt : +Z.CFG.ferien_wochen; };   // ab dem Geburtstag (tageweise)
  Z.stunde = a => !!a && a.lohnart === 'stunde';   // Stundenlohn: kein Soll, keine Ferien (im Lohn als Zuschlag)
  Z.angestellt = (D, id, s) => { const b = D.benutzer.get(id); return !(b && ((b.eintritt && s < b.eintritt) || (b.austritt && s > b.austritt))); };
  // Ferienanspruch (Tage) für die Tage von a bis e (inklusive), anteilig
  Z.anspruch = (D, id, a, e) => { let sum = 0;
    for(let s = a; s <= e; s = Z.addS(s, 1)){ if(!Z.angestellt(D, id, s)) continue; const an = Z.anstAm(D, id, s); if(Z.stunde(an)) continue; const y = +s.slice(0, 4), n = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 366 : 365;
      sum += Z.ferienWochen(D, id, s, an) * 5 * (an ? +an.pensum : 100) / 100 / n; }
    return sum; };
  // Karenztage: die ersten N Arbeitstage eines Krankheitsfalls (zusammenhängende «Krank»-Tage, Wochenende/Feiertag unterbrechen nicht)
  Z.karenz = (D, id) => { D._kar = D._kar || new Map(); if(D._kar.has(id)) return D._kar.get(id);
    const K = new Set(), out = new Set(), wt = s => { if(D.feier.has(s)) return false; const wd = Z.pd(s).getDay(), k = WKEY[wd], a = Z.anstAm(D, id, s);
      return a ? !!k && !Z.stunde(a) && +a[k] > 0 : Z.arbeitstag(wd); };   // freier Tag bei Teilzeit unterbricht nicht und ist kein Karenztag
    (D.abs.get(id) || []).forEach(x => { if(!/^krank/i.test(String(x.titel))) return; for(let d = Z.ds(x.s); d <= Z.ds(new Date(+x.e - 1)); d = Z.addS(d, 1)) K.add(d); });
    let n = 0; [...K].sort().forEach(d => { if(!wt(d)) return; let p = Z.addS(d, -1), i = 0; while(i < 10 && !wt(p)){ p = Z.addS(p, -1); i++; }
      n = K.has(p) ? n + 1 : 1; const a = Z.anstAm(D, id, d), max = a && a.karenz_tage != null ? +a.karenz_tage : +(Z.CFG.karenz_tage || 0); if(n <= max) out.add(d); });
    D._kar.set(id, out); return out; };
  // Abwesenheiten an einem Tag (Anteil 0–1 vom Planer-Tag 06–18 Uhr)
  Z.absTag = (D, id, s) => { const d0 = Z.pd(s); d0.setHours(6, 0, 0, 0); const d1 = new Date(d0); d1.setHours(18, 0, 0, 0); const out = []; let summe = 0;
    (D.abs.get(id) || []).forEach(x => { const ov = Math.min(+x.e, +d1) - Math.max(+x.s, +d0); if(ov <= 0) return;
      let an = Math.min(1, Math.round(ov / 432e5 * 4) / 4) || .25; an = Math.min(an, 1 - summe); if(an <= 0) return; summe += an;
      const t = D.typen.get(String(x.titel).toLowerCase()) || D.typen.get(String(x.titel).toLowerCase().split(/[\s(]/)[0]); const kar = /^krank/i.test(String(x.titel)) && Z.karenz(D, id).has(s);
      // unbekannter Titel (Tippfehler, «Zahnarzt» …) = keine Gutschrift + Hinweis, nie stillschweigend bezahlt (2026-12-10)
      out.push({ name: kar ? x.titel + ' (Karenztag)' : t ? x.titel : x.titel + ' (Art unbekannt)', anteil: an, pm: Math.max(+x.s, +d0) >= +d0 + 6 * 36e5, w: kar || !t ? 'kompensation' : t.zeit_wirkung, karenz: kar, unbekannt: !t && !kar }); });
    return out; };
  // Unfall 50 % / Krank 50 %: Anteil vom Planer-Tag (06–18 Uhr), 0 = keiner; Namen in D._u50n
  Z.u50Tag = (D, id, s) => { const d0 = Z.pd(s); d0.setHours(6, 0, 0, 0); const d1 = +d0 + 432e5; let an = 0; const n = new Set();
    (D.u50?.get(id) || []).forEach(x => { const ov = Math.min(+x.e, d1) - Math.max(+x.s, +d0); if(ov > 0){ an += Math.round(ov / 432e5 * 4) / 4 || .25; n.add(x.n || 'Unfall 50 %'); } }); Z._u50n = [...n].join(', '); return Math.min(1, an); };
  // Ein Tag: Soll, Ist, Gutschrift (Abwesenheit), Differenz, Ferientage, fehlt
  Z.tag = (D, id, s, start) => {
    const heute = Z.heute(), r = D.tage.get(id)?.get(s) || null, fei = D.feier.get(s) || null;
    const o = { d: s, r, fei, ist: 0, soll: 0, basis: 0, gut: 0, fer: 0, diff: 0, abs: [], fehlt: false, aus: !Z.angestellt(D, id, s) };
    if(o.aus) return o;
    const a = Z.anstAm(D, id, s), wd = Z.pd(s).getDay(), k = WKEY[wd];
    o.basis = !k || Z.stunde(a) ? 0 : a ? (+a[k] || 0) : (Z.arbeitstag(wd) ? Z.STD : 0);
    o.soll = fei ? 0 : o.basis; const s0 = o.soll; o.ist = Z.ist(r, o.basis);
    o.abs = s0 > 0 ? Z.absTag(D, id, s) : [];   // Wochenende/Feiertag: Absenz zählt nicht (keine Ferientage, keine Fixtag-Gutschrift) und wird nicht gezeigt (2026-12-09)
    const voll = a ? Z.wochenSoll(a) / Math.max(1, +a.pensum || 100) * 100 / (Z.CFG.arbeitstage || 5) : Z.STD;
    let bez = 0; const u5 = s0 > 0 ? Z.u50Tag(D, id, s) : 0; if(u5){ o.u50 = u5; o.u50n = Z._u50n; bez += s0 * .5 * u5; }
    o.abs.forEach(x => { const m = s0 * x.anteil; if(x.w === 'unbezahlt') o.soll -= m; else if(x.w === 'ferien'){ o.gut += m; o.ferM = (o.ferM || 0) + m; if(s0 > 0) o.fer += x.anteil * o.basis / voll; } else if(x.w === 'bezahlt') bez += m; /* 'fix' = nur Planung, zählt vom Handy */ else if(x.w === 'kompensation') o.komp = (o.komp || 0) + m; });
    if(bez) o.gut += Math.max(0, Math.min(bez, o.soll - o.ist - o.gut));   // Krank/Unfall/Militär/Unfall 50 % + gearbeitet = höchstens Tagessoll
    o.soll = Math.round(o.soll); o.gut = Math.round(o.gut);
    const offen = Math.max(0, o.soll - o.gut - (o.komp || 0));   // Frei/Karenztag = nicht «fehlt», aber Minus
    if(r || s < heute) o.diff = o.ist + o.gut - o.soll; else o.diff = 0;
    if(Z.stunde(a)){ o.diff = 0; o.std = true; }   // Stundenlohn: Stunden werden monatlich ausbezahlt, kein Überzeit-Saldo (2026-12-10)
    o.fehlt = !r && offen > 0 && s < heute && !!start && s >= start;
    // Konflikt (2026-12-10): ganzer Tag im Planer abwesend (Ferien, Frei, Krank …), trotzdem Arbeit/Fixtag erfasst → Monatsliste «prüfen»
    o.konflikt = !!r && !r.abwesend && o.abs.filter(x => x.w !== 'fix').reduce((x, y) => x + y.anteil, 0) >= 1;
    o.ohnePlan = !!(r && r.fix && s0 > 0 && !o.abs.some(x => x.w === 'fix'));   // Schule/Kurs/Ausflug/Bezahlt frei vom Handy, im Planer nichts geplant → «prüfen» (2026-12-10)
    o.krankT = o.abs.filter(x => /^(krank|unfall)/i.test(String(x.name))).reduce((x, y) => x + y.anteil, 0) + (o.u50 ? o.u50 * .5 : 0);   // für Hinweis Ferienkürzung
    return o;
  };
  // Verlauf vom Anker bis «bis»: pro Tag Saldo (Minuten) und Ferien-Rest am Abend
  Z.verlauf = (D, id, bis) => {
    const A = Z.anker(D, id, bis), map = new Map(), b = D.benutzer.get(id);
    // Ohne Startsaldo/Abschluss: gerechnet wird erst ab dem ersten erfassten Tag (nicht ab Eintritt, sonst lauter Minus)
    let start = A.art !== 'ohne' ? A.datum : null;
    if(!start){ const ein = b && b.eintritt; start = ein && ein >= '2027-01-01' && ein <= bis ? ein : ([...(D.tage.get(id) || new Map()).keys()].sort()[0] || null); A.datum = start; }   // neu ab 2027: ab Eintritt
    const res = { anker: A, start, tage: map, saldo: A.saldo, ferien: A.ferien, aus: b && b.austritt || null };
    if(!A.datum) return res;
    const ende = bis;   // nach dem Austritt: Tage zählen nichts mehr (Z.tag → aus), Korrekturen (Auszahlung) aber schon
    let saldo = A.saldo, fer = A.ferien;
    const korr = (D.korr.get(id) || []).filter(k => k.art === 'korrektur' && k.datum >= A.datum);
    for(let s = A.datum; s <= ende; s = Z.addS(s, 1)){
      if(s === A.datum || s.slice(5) === '01-01') fer += Z.anspruch(D, id, s, s.slice(0, 4) + '-12-31');
      const t = Z.tag(D, id, s, start);
      // Ferien aufgebraucht: was über den Rest hinausgeht, wird der Überzeit abgezogen, der Ferien-Rest geht nie durch Ferien ins Minus (Regel Stefan, 2026-12-17)
      const ueb = t.fer - Math.max(0, fer); if(t.fer > 0 && ueb > .005){ const m = Math.round(t.ferM * Math.min(1, ueb / t.fer)), ganz = ueb > t.fer - .005;
        t.ferU = ueb; t.fer -= ueb; t.gut -= m; if(t.r || s < Z.heute()) t.diff -= m; t.abs.forEach(x => { if(x.w === 'ferien') x.name += ganz ? ' (aus Überzeit)' : ' (teils aus Überzeit)'; }); }
      saldo += t.diff; fer -= t.fer;
      let k = 0, kf = 0; korr.forEach(x => { if(x.datum === s){ k += x.std_min; kf += +x.ferien_tage; } }); saldo += k; fer += kf; t.korr = k; t.korrF = kf;
      t.saldo = saldo; t.ferien = fer; map.set(s, t);
    }
    res.saldo = saldo; res.ferien = fer; return res;
  };
  // Tag aus dem Verlauf; vor dem Start ohne Differenz
  Z.tagV = (D, id, V, s) => { let t = V.tage.get(s); if(!t){ t = Z.tag(D, id, s, V.start); if(!V.anker.datum || s < V.anker.datum){ t.diff = 0; t.vor = true; } } return t; };
  // Stand an einem Tag (Abend)
  Z.stand = (V, s) => { let best = null; V.tage.forEach((t, d) => { if(d <= s) best = t; }); return best ? { saldo: best.saldo, ferien: best.ferien } : { saldo: V.anker.saldo, ferien: V.anker.ferien }; };
  // Monat: Tage + Summen
  Z.monat = (D, id, V, y, m) => {
    const a = `${y}-${pad(m + 1)}-01`, e = Z.ds(new Date(y, m + 1, 0)), vor = Z.stand(V, Z.addS(a, -1)), tage = [];
    let soll = 0, ist = 0, gut = 0, diff = 0, fer = 0, korr = 0, korrF = 0, fehlt = 0, konflikt = 0, ohnePlan = 0;
    for(let s = a; s <= e; s = Z.addS(s, 1)){ let t = V.tage.get(s);
      if(!t){ t = Z.tag(D, id, s, V.start); if(!V.anker.datum || s < V.anker.datum){ t.diff = 0; t.vor = true; } }   // vor dem Start: nicht mitrechnen
      tage.push(t); if(t.aus || t.vor) continue; soll += t.soll; ist += t.ist; gut += t.gut; diff += t.diff; fer += t.fer; korr += t.korr || 0; korrF += t.korrF || 0; if(t.fehlt) fehlt++; if(t.konflikt) konflikt++; if(t.ohnePlan) ohnePlan++; }
    const nach = Z.stand(V, e);
    const korrL = (D.korr.get(id) || []).filter(k => k.art === 'korrektur' && k.datum >= a && k.datum <= e);
    return { a, e, tage, soll, ist, gut, diff, fer, korr, korrF, korrL, fehlt, konflikt, ohnePlan, saldo0: vor.saldo, saldo1: nach.saldo, ferien0: vor.ferien, ferien1: nach.ferien };
  };
  // Krank-/Unfalltage im Kalenderjahr bis «bis» (Hinweis: ab rund einem Monat darf der Arbeitgeber die Ferien kürzen, OR 329b) – nur Mitteilung
  Z.krankTage = (D, id, V, bis) => { let n = 0; const j = bis.slice(0, 4); V.tage.forEach((t, d) => { if(d.startsWith(j) && d <= bis) n += t.krankT || 0; }); return n; };
  // Jahre ohne Feiertage in planer_feiertag (sonst zählt der Feiertag als Arbeitstag)
  Z.feiertageFehlen = (D, y) => ![...D.feier.keys()].some(d => d.startsWith(String(y)));
  // Mitarbeitende: nur 7 Tage zurück (Mittwoch → letzter Mittwoch, 2026-12-16), ausser das Büro hat freigeschaltet
  Z.SPERRE_TAGE = 7;
  Z.offenFuerMA = (D, id, s) => s >= Z.addS(Z.heute(), -Z.SPERRE_TAGE) || (D.frei.get(id) || []).some(f => new Date(f.gueltig_bis) >= new Date() && s >= f.von && s <= f.bis);
  // Monatsvisum: ältester abgelaufener Monat ohne (gültiges) Visum; geändert nach dem Visum = nochmals visieren
  Z.VISUM_AB = '2026-12-01';
  Z.letztesVisum = (D, id, mon) => (D.visum.get(id) || []).filter(v => v.monat === mon).slice(-1)[0] || null;
  // Seit dem Visum etwas geändert? Erfasste Tage/Korrekturen nach dem Visum oder Zahlen anders (Planer-Absenz, Pensum, Feiertag …) – 2026-12-10
  Z.visumGeaendert = (D, id, V, m, v) => { if(!v) return false; const e = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 0));
    if([...(D.tage.get(id) || new Map()).values()].some(r => r.tag >= m && r.tag <= e && r.geaendert_am && new Date(r.geaendert_am) > new Date(v.am))) return true;
    if((D.korr.get(id) || []).some(k => k.datum >= m && k.datum <= e && new Date(k.erstellt_am) > new Date(v.am))) return true;
    if(v.saldo_min == null) return false; const M = Z.monat(D, id, V, +m.slice(0, 4), +m.slice(5, 7) - 1);
    // Nur der eigene Monat zählt: ändert ein früherer, wieder geöffneter Monat, wandert der Saldo mit und dieser Monat bleibt abgeschlossen (2026-12-16)
    const vm = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)), p = (D.visum.get(id) || []).filter(x => x.monat === vm && x.saldo_min != null && new Date(x.am) <= new Date(v.am)).slice(-1)[0];
    return (p ? Math.abs(Math.round(M.saldo1 - M.saldo0) - (v.saldo_min - p.saldo_min)) > 2 : Math.abs(Math.round(M.saldo1) - v.saldo_min) > 1) || Math.abs(Math.round(M.ist) - (v.ist_min || 0)) > 1
      || (v.ferien_bezogen != null && Math.abs(Math.round(M.fer * 100) / 100 - +v.ferien_bezogen) > .011); };
  // Monatsabschluss (2026-12-10): Büro gibt frei (zeit_monat) → Mitarbeiter bestätigt (zeit_visum). Status für Monatsliste/Kachel.
  Z.monRow = (D, id, m) => (D.mon.get(id) || []).find(x => x.monat === m) || null;
  // Monat zu (2026-12-16): visiert, oder zum Visieren draussen und noch kein «Stimmt nicht» – die DB sperrt dann Zeiten, Korrekturen, Absenzen und Pensum (zeit_monate_zu)
  Z.monZu = (D, id, m) => { const r = Z.monRow(D, id, m); return (!!Z.letztesVisum(D, id, m) && !Z.wiederAuf(D, id, m)) || !!(r && r.frei_am && !r.einwand); };
  // Abgeschlossenen Monat wieder geöffnet (2026-12-16): letzter Eintrag aus verlauf {am, von, notiz, visum, vorher}, bis neu visiert ist; sonst null
  Z.wiederAuf = (D, id, m) => { const r = Z.monRow(D, id, m), v = Z.letztesVisum(D, id, m); return r && r.auf_am && v && new Date(r.auf_am) >= new Date(v.am) ? (r.verlauf || []).slice(-1)[0] || { am: r.auf_am, notiz: '' } : null; };
  // Zahlen eines Monats zum Vergleichen (vor dem Öffnen gespeichert) und Liste der Unterschiede [Was, vorher, jetzt]
  Z.monBild = (D, id, V, m) => { const M = Z.monat(D, id, V, +m.slice(0, 4), +m.slice(5, 7) - 1), abs = {}, plus = (n, x) => { if(x) abs[n] = Math.round(((abs[n] || 0) + x) * 100) / 100; };
    M.tage.forEach(t => { if(t.aus || t.vor) return; t.abs.forEach(x => { if(x.w !== 'fix') plus(x.name, x.anteil); }); if(t.u50) plus(t.u50n, t.u50); if(t.r && t.r.fix) plus(Z.FIX[t.r.fix] || t.r.fix, +t.r.fix_anteil || 1); if(t.r && t.r.abwesend) plus('Abwesend', 1); });
    return { ist: Math.round(M.ist), monat: Math.round(M.diff + M.korr), abs }; };
  Z.monDiff = (a, b) => { if(!a || !b) return []; const out = [];
    [...new Set([...Object.keys(a.abs || {}), ...Object.keys(b.abs || {})])].sort().forEach(n => { const x = (a.abs || {})[n] || 0, y = (b.abs || {})[n] || 0; if(Math.abs(x - y) > .01) out.push([n, Z.tg(x) + ' T', Z.tg(y) + ' T']); });
    if(Math.abs(a.ist - b.ist) > 1) out.push(['Gearbeitet', Z.hm(a.ist) || '0 Std.', Z.hm(b.ist) || '0 Std.']); if(Math.abs(a.monat - b.monat) > 1) out.push(['Monat ±', Z.hm(a.monat, true) || '0 Std.', Z.hm(b.monat, true) || '0 Std.']);
    return out; };
  Z.diffTxt = l => l.map(x => `${x[0]}: ${x[1]} → ${x[2]}`).join(' · ');
  // «Korrigieren lassen» (2026-12-16): letzter Auftrag des Büros zu diesem Monat (zeit_freigabe mit Notiz). z: offen | erledigt | abgelaufen
  Z.korrAuftrag = (D, id, m) => { const q = Z.monRow(D, id, m), f = (D.frei.get(id) || []).filter(x => x.notiz && !(q && q.auf_am && new Date(x.erstellt_am) < new Date(q.auf_am)) && String(x.von).slice(0, 7) === m.slice(0, 7)).sort((a, b) => String(b.erstellt_am).localeCompare(String(a.erstellt_am)))[0];
    return f ? { ...f, z: f.erledigt_am ? 'erledigt' : new Date(f.gueltig_bis) >= new Date() ? 'offen' : 'abgelaufen' } : null; };
  Z.monStatus = (D, id, V, m) => { const v = Z.letztesVisum(D, id, m), r = Z.monRow(D, id, m);
    const wa = Z.wiederAuf(D, id, m); if(v && !wa && !Z.visumGeaendert(D, id, V, m, v)) return { s: 'best', v, r };
    const k = Z.korrAuftrag(D, id, m); if(r && r.einwand && !(k && new Date(k.erstellt_am) > new Date(r.einwand_am))) return { s: 'einwand', v, r };
    if(r && r.frei_am && (!v || new Date(r.frei_am) > new Date(v.am))) return { s: 'frei', v, r };
    return { s: wa ? 'auf' : v ? 'geaendert' : 'offen', v, r, k, wa }; };
  // Wer ist dran? (2026-12-16) Monatsabschluss mit zwei Spalten: ma = Mitarbeiter, bu = Büro, je [Text, Farbe, Hinweis]. g grün erledigt · o orange dran · r rot Problem/zu lange · n grau. Beide grün = fertig
  Z.monPaar = (D, id, V, m, fehlt) => { const st = Z.monStatus(D, id, V, m), k = st.k, d = x => Z.datum(Z.ds(new Date(x))).replace(/\.\d{4}$/, '.'), vis = st.v ? `visiert ${d(st.v.am)}` : '';
    const p = (ma, bu) => ({ st, ma, bu, fertig: st.s === 'best' });
    if(st.s === 'best') return p([vis, 'g'], ['geprüft', 'g']);
    if(st.s === 'frei'){ const seit = Math.floor((new Date() - new Date(st.r.frei_am)) / 864e5); return p(seit >= 5 ? [`visieren, seit ${seit} T`, 'r'] : ['visieren', 'o', `zum Visieren gegeben am ${d(st.r.frei_am)}`], ['geprüft', 'g']); }
    if(st.s === 'einwand') return p(['stimmt nicht', 'r', st.r.einwand], ['klären', 'o', st.r.einwand]);
    if(k) return k.z === 'offen' ? p([`korrigieren bis ${d(k.gueltig_bis)}`, 'o', k.notiz], ['wartet', 'n']) : p(k.z === 'erledigt' ? ['korrigiert', 'g', k.notiz] : ['nicht korrigiert', 'r', k.notiz], ['prüfen', 'o']);
    if(st.s === 'auf') return p([vis, 'n'], ['wieder geöffnet', 'o', st.wa.notiz]);
    if(st.s === 'geaendert') return p([vis, 'n'], ['geändert, prüfen', 'r', 'Nach dem Visum geändert, nochmals zum Visieren geben']);
    return p(fehlt ? [`${fehlt} ${fehlt > 1 ? 'Tage fehlen' : 'Tag fehlt'}`, 'r'] : ['erfasst', 'g'], ['prüfen', 'o']); };
  // Korrektur bestätigt? = Monat ihres Datums ist (danach) bestätigt
  Z.korrBest = (D, id, k) => { const v = Z.letztesVisum(D, id, String(k.datum).slice(0, 7) + '-01'); return v && new Date(v.am) >= new Date(k.erstellt_am) ? v : null; };
  Z.visumOffen = (D, id, V) => { if(!V.start) return null; const h = Z.heute(), b = D.benutzer.get(id);
    let m = (V.start > Z.VISUM_AB ? V.start : Z.VISUM_AB).slice(0, 7) + '-01';
    while(m < h.slice(0, 7) + '-01'){ const e = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 0));
      if(!(b && b.austritt && b.austritt < m)){ const v = Z.letztesVisum(D, id, m);
        const wa = Z.wiederAuf(D, id, m), geaendert = !!wa || Z.visumGeaendert(D, id, V, m, v);
        const r = Z.monRow(D, id, m);   // erst nach Freigabe durchs Büro (2026-12-10)
        if((!v || geaendert) && r && r.frei_am && (!v || new Date(r.frei_am) > new Date(v.am))) return { monat: m, y: +m.slice(0, 4), m: +m.slice(5, 7) - 1, nochmals: !!v, r, wa }; }
      m = Z.ds(new Date(+m.slice(0, 4), +m.slice(5, 7), 1)); }
    return null; };
  Z.kurz = n => /^unbezahlt/i.test(String(n || '')) ? 'Unbez. Urlaub' : n;   // mittellang, wenn der ganze Name nicht passt
  Z.abk = n => { const t = String(n || ''); return /^unbezahlt/i.test(t) ? 'UU' : /^ferien/i.test(t) ? 'F' : /^krank/i.test(t) ? 'K' : /^unfall/i.test(t) ? 'U' : /^frei/i.test(t) ? 'Fr' : /^schul/i.test(t) ? 'S' : /^milit/i.test(t) ? 'M' : t.slice(0, 2); };

  // Monatskarte (Monat) als druckbares Blatt → im Druckfenster «Als PDF speichern»
  Z.stempelkarte = (D, id, V, y, m) => {
    const M = Z.monat(D, id, V, y, m), b = D.benutzer.get(id), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const zeile = t => { const r = t.r, we = !t.basis && !r && !t.abs.length;
      const abw = [t.fei ? 'Feiertag: ' + t.fei : '', t.u50 ? t.u50n : '', ...t.abs.map(x => x.name + (x.anteil < 1 ? ' ' + Z.tg(x.anteil) : '')), r && r.fix && r.beginn ? Z.FIX[r.fix] + ' halber Tag' : '', r && r.notiz ? r.notiz : '', t.korr ? 'Korrektur ' + Z.hm(t.korr, true) : ''].filter(Boolean).join(' · ');
      return `<tr class="${we ? 'we' : ''}${t.fehlt ? ' fehlt' : ''}"><td>${Z.tagTxt(t.d)}</td><td>${r && r.beginn ? r.beginn.slice(0, 5) : r ? esc(Z.zeitTxt(r)) : ''}</td><td>${r && r.ende ? r.ende.slice(0, 5) : ''}</td><td>${r && r.beginn ? Z.hm(r.znueni_min) : ''}</td><td>${r && r.beginn ? Z.hm(r.mittag_min) : ''}</td>`
        + `<td class="r">${r ? Z.hm(t.ist) : ''}</td><td class="r">${t.soll ? Z.hm(t.soll) : ''}</td><td class="r">${t.diff ? Z.hm(t.diff, true) : ''}</td><td>${t.fehlt ? 'fehlt · ' : ''}${esc(abw)}</td></tr>`; };
    return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="UTF-8"><title>Monatskarte ${MON[m]} ${y} – ${esc(Z.name(b))}</title><style>
@page{size:A4 portrait;margin:14mm 12mm}
body{font:10.5pt/1.35 Arial,Helvetica,sans-serif;color:#323E4E;margin:0}
h1{font-size:16pt;font-weight:600;margin:0 0 2px}
.kopf{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #323E4E;padding-bottom:6px;margin-bottom:10px}
.kopf small{color:#8B9097}
table{width:100%;border-collapse:collapse;font-size:9.5pt}
th{text-align:left;font-weight:600;color:#8B9097;border-bottom:1px solid #C9CED4;padding:3px 4px}
td{padding:2.5px 4px;border-bottom:1px solid #EEF1F4;vertical-align:top}
.r{text-align:right;font-variant-numeric:tabular-nums}
tr.we td{color:#8B9097;background:#F5F7F9}
tr.fehlt td{color:#9A3B2E}
.sum{display:grid;grid-template-columns:1fr 1fr;gap:4px 28px;margin-top:12px;font-size:10pt}
.sum div{display:flex;justify-content:space-between;border-bottom:1px solid #EEF1F4;padding:2px 0}
.sum b{font-variant-numeric:tabular-nums}
.fuss{margin-top:18px;font-size:8pt;color:#8B9097}
</style></head><body>
<div class="kopf"><div><h1>Monatskarte ${MON[m]} ${y}</h1><b>${esc(Z.name(b))}</b></div><small>Knecht AG Naturnahe Gärten · Badhaus 42 · 3615 Heimenschwand</small></div>
<table><thead><tr><th>Tag</th><th>Beginn</th><th>Ende</th><th>Znüni</th><th>Mittag</th><th class="r">Ist</th><th class="r">Soll</th><th class="r">+/−</th><th>Abwesenheit · Notiz</th></tr></thead>
<tbody>${M.tage.filter(t => !t.aus).map(zeile).join('')}</tbody></table>
<div class="sum">
<div><span>Soll</span><b>${Z.hm(M.soll)}</b></div><div><span>Saldo Monatsbeginn</span><b>${Z.hm(M.saldo0, true)}</b></div>
<div><span>Gearbeitet</span><b>${Z.hm(M.ist)}</b></div><div><span>Differenz Monat${M.korr ? ' (inkl. Korrekturen)' : ''}</span><b>${Z.hm(M.diff + M.korr, true)}</b></div>
<div><span>Abwesenheiten (bezahlt)</span><b>${Z.hm(M.gut)}</b></div><div><span>Saldo Monatsende</span><b>${Z.hm(M.saldo1, true)}</b></div>
<div><span>Ferien bezogen</span><b>${Z.tg(M.fer)} T</b></div><div><span>Ferien Rest</span><b>${Z.tg(M.ferien1)} T</b></div>
</div>
<p class="fuss">Erstellt am ${Z.datum(Z.heute())}${M.fehlt ? ` · ${M.fehlt} Tag${M.fehlt > 1 ? 'e' : ''} nicht erfasst` : ''}</p>
</body></html>`;
  };
  // Jahresblatt (Jahresabschluss): 12 Monate, Übertrag aufs nächste Jahr, Bestätigung
  Z.jahresblatt = (D, id, V, y, ab) => {
    const b = D.benutzer.get(id), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const M = []; for(let m = 0; m < 12; m++) M.push(Z.monat(D, id, V, y, m));
    const s = k => M.reduce((x, m) => x + m[k], 0), v0 = Z.stand(V, `${y - 1}-12-31`), e = Z.stand(V, `${y}-12-31`);
    const saldo = ab ? ab.saldo_min : e.saldo, rest = ab ? +ab.ferien_rest : e.ferien;
    return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="UTF-8"><title>Jahresabschluss ${y} – ${esc(Z.name(b))}</title><style>
@page{size:A4 portrait;margin:16mm 14mm}
body{font:10.5pt/1.4 Arial,Helvetica,sans-serif;color:#323E4E;margin:0}
h1{font-size:16pt;font-weight:600;margin:0 0 2px}
.kopf{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #323E4E;padding-bottom:6px;margin-bottom:12px}
.kopf small{color:#8B9097}
table{width:100%;border-collapse:collapse;font-size:9.5pt}
th{text-align:right;font-weight:600;color:#8B9097;border-bottom:1px solid #C9CED4;padding:4px}
th:first-child,td:first-child{text-align:left}
td{padding:4px;border-bottom:1px solid #EEF1F4;text-align:right;font-variant-numeric:tabular-nums}
tfoot td{font-weight:600;border-top:1px solid #C9CED4}
.box{margin-top:16px;background:#F5F7F9;border-radius:6px;padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:4px 28px}
.box div{display:flex;justify-content:space-between}
.unt{margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:30px;font-size:9.5pt}
.unt div{border-top:1px solid #323E4E;padding-top:4px}
</style></head><body>
<div class="kopf"><div><h1>Jahresabschluss ${y}</h1><b>${esc(Z.name(b))}</b></div><small>Knecht AG Naturnahe Gärten · Badhaus 42 · 3615 Heimenschwand</small></div>
<table><thead><tr><th>Monat</th><th>Soll</th><th>Gearbeitet</th><th>Abwesend</th><th>Korrektur</th><th>+/−</th><th>Saldo</th><th>Ferien bez.</th><th>Ferien Rest</th></tr></thead><tbody>
${M.map((m, i) => `<tr><td>${MON[i]}</td><td>${Z.hm(m.soll)}</td><td>${Z.hm(m.ist)}</td><td>${Z.hm(m.gut)}</td><td>${m.korr ? Z.hm(m.korr, true) : ''}</td><td>${Z.hm(m.diff + m.korr, true) || '0 Std.'}</td><td>${Z.hm(m.saldo1, true) || '0 Std.'}</td><td>${Z.tg(m.fer)}</td><td>${Z.tg(m.ferien1)}</td></tr>`).join('')}
</tbody><tfoot><tr><td>Total</td><td>${Z.hm(s('soll'))}</td><td>${Z.hm(s('ist'))}</td><td>${Z.hm(s('gut'))}</td><td>${s('korr') ? Z.hm(s('korr'), true) : ''}</td><td>${Z.hm(s('diff') + s('korr'), true) || '0 Std.'}</td><td></td><td>${Z.tg(s('fer'))}</td><td></td></tr></tfoot></table>
<div class="box"><div><span>Saldo Vorjahr / Start</span><b>${Z.hm(v0.saldo, true) || '0 Std.'}</b></div><div><span>Ferien Vorjahr / Start</span><b>${Z.tg(v0.ferien)} T</b></div>
<div><span>Übertrag Saldo auf ${y + 1}</span><b>${Z.hm(saldo, true) || '0 Std.'}</b></div><div><span>Übertrag Ferien auf ${y + 1}</span><b>${Z.tg(rest)} T</b></div></div>
<div class="unt"><div>Büro${ab ? `: abgeschlossen am ${Z.datum(String(ab.buero_am).slice(0, 10))}` : ''}</div><div>Mitarbeiter/in «Stimmt so»${ab && ab.ma_am ? `: ${esc(ab.ma_name || '')}, ${Z.datum(String(ab.ma_am).slice(0, 10))}` : ''}</div></div>
</body></html>`;
  };
  Z.drucken = html => { const w = window.open('', '_blank'); if(!w) return alert('Bitte Pop-ups für diese Seite erlauben.'); w.document.open(); w.document.write(html); w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 300); };
})();
