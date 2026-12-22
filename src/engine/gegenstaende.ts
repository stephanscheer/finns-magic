import type { Beute, Fund, Gegenstand, GegenstandDef, Held, Meldung, Platz, Seltenheit, Spielstand, Wert, Werte } from "../typen";
import { BEUTETABELLEN, type BeuteTabelle } from "../daten/beute";
import { GEGENSTAENDE, MATERIALIEN, OHNE_MATERIAL, ZUSAETZE } from "../daten/gegenstaende";
import { ZAUBER } from "../daten/zauber";
import { effektiveWerte, maxLp, maxZp } from "../regeln/formeln";
import { KLASSEN, zauberSchule } from "../regeln/klassen";
import { chance, wurf, zufall, type MitRng } from "./rng";

/** V20: Plätze im gemeinsamen Rucksack der Gruppe */
export const RUCKSACK_PLAETZE = 40;

export const PLAETZE: readonly Platz[] = ["nah", "fern", "koerper", "schild", "helm", "ring", "amulett"];
export const PLATZ_NAME: Record<Platz, string> = {
  nah: "Nahwaffe", fern: "Fernwaffe", koerper: "Körper", schild: "Schild", helm: "Helm", ring: "Ring", amulett: "Amulett",
};
export const WERTE_REIHE: readonly Wert[] = ["kraft", "klugheit", "weisheit", "ausdauer", "tempo", "geschick", "glueck"];
export const WERT_NAME: Record<Wert, string> = {
  kraft: "Kraft", klugheit: "Klugheit", weisheit: "Weisheit", ausdauer: "Ausdauer", tempo: "Tempo", geschick: "Geschick", glueck: "Glück",
};

/** Plätze, die eine Klasse überhaupt belegen kann (Zauberin & Diebin: ⊥ Schild) – der Heldenbogen zeigt nur diese */
export function plaetzeVon(klasse: Held["klasse"]): Platz[] {
  return PLAETZE.filter((p) => Object.values(GEGENSTAENDE).some((d) => d.platz === p && d.klassen.includes(klasse)));
}

export type Pruefung = { ok: true } | { ok: false; grund: string };
export type GegenstandWerte = { def: GegenstandDef; name: string; schaden?: [number, number]; ruestung?: number; boni: Partial<Werte>; preis: number };

export function grundtyp(g: Gegenstand): GegenstandDef {
  return GEGENSTAENDE[g.def]!;
}

export function gegenstandWerte(g: Gegenstand): GegenstandWerte {
  const def = grundtyp(g);
  const mat = g.material ? MATERIALIEN[g.material]! : undefined;
  const zus = g.zusatz ? ZUSAETZE[g.zusatz]! : undefined;
  const w: GegenstandWerte = { def, name: gegenstandName(g), boni: { ...def.boni }, preis: 0 };
  if (def.schaden) {
    const plus = (mat?.schaden ?? 0) + (zus?.schaden ?? 0);
    w.schaden = [def.schaden[0] + plus, def.schaden[1] + plus];
  }
  const ruestung = (def.ruestung ?? 0) + (def.ruestung !== undefined ? (mat?.ruestung ?? 0) : 0) + (zus?.ruestung ?? 0);
  if (ruestung > 0) w.ruestung = ruestung;
  for (const [wert, n] of Object.entries(zus?.boni ?? {}) as [Wert, number][]) w.boni[wert] = (w.boni[wert] ?? 0) + n;
  w.preis = Math.round(def.preis * (mat?.preisFaktor ?? 1) * (zus?.preisFaktor ?? 1));
  return w;
}

/** z. B. „Stahl-Langschwert der Stärke“, „Flammen-Kurzbogen“ */
export function gegenstandName(g: Gegenstand): string {
  const def = grundtyp(g);
  const zus = g.zusatz ? ZUSAETZE[g.zusatz]! : undefined;
  const teile: string[] = [];
  if (zus?.stellung === "vor") teile.push(zus.name);
  if (g.material) teile.push(MATERIALIEN[g.material]!.name);
  teile.push(def.name);
  const name = teile.join("-");
  return zus?.stellung === "nach" ? `${name} ${zus.name}` : name;
}

/** höchste Seltenheit aus Grundtyp, Material und Zusatz */
export function seltenheitVon(g: Gegenstand): Seltenheit {
  return Math.max(
    grundtyp(g).seltenheit,
    g.material ? MATERIALIEN[g.material]!.seltenheit : 1,
    g.zusatz ? ZUSAETZE[g.zusatz]!.seltenheit : 1,
  ) as Seltenheit;
}

/** Verkaufspreis in der Schmiede: immer kleiner als der Kaufpreis (V20); 0 = unverkäuflich */
export function verkaufsPreis(g: Gegenstand): number {
  const def = grundtyp(g);
  if (def.art === "schluessel" || def.art === "quest") return 0;
  return Math.floor(gegenstandWerte(g).preis / 2);
}

/** Schlüssel & Quest-Dinge kann man weder wegwerfen noch verkaufen (⊥ Softlock). */
export function istWichtig(g: Gegenstand): boolean {
  const art = grundtyp(g).art;
  return art === "schluessel" || art === "quest";
}

/** Summe aller angelegten Gegenstände (Werte-Boni & Rüstung). Darf effektiveWerte NICHT aufrufen. */
export function ausruestungsBoni(h: Held): { werte: Partial<Werte>; ruestung: number } {
  const werte: Partial<Werte> = {};
  let ruestung = 0;
  for (const p of PLAETZE) {
    const g = h.ausruestung[p];
    if (!g) continue;
    const w = gegenstandWerte(g);
    ruestung += w.ruestung ?? 0;
    for (const [wert, n] of Object.entries(w.boni) as [Wert, number][]) werte[wert] = (werte[wert] ?? 0) + n;
  }
  return { werte, ruestung };
}

/**
 * Klasse, Mindeststufe und Mindestwerte (Werte inkl. Boni der übrigen Ausrüstung, d. h. ohne den Gegenstand,
 * der auf demselben Platz liegt). Zweihand/Schild prüft erst `kannAnlegen`.
 */
export function passtZu(h: Held, g: Gegenstand): Pruefung {
  const def = grundtyp(g);
  if (!def.platz) return { ok: false, grund: "Kann man nicht anlegen." };
  if (!def.klassen.includes(h.klasse)) return { ok: false, grund: `Nur für ${def.klassen.map((k) => KLASSEN[k].name).join(", ")}.` };
  const braucht = def.braucht ?? {};
  if (braucht.stufe !== undefined && h.stufe < braucht.stufe) return { ok: false, grund: `Stufe ${braucht.stufe} nötig` };
  const wertNoetig = WERTE_REIHE.filter((w) => braucht[w] !== undefined);
  if (wertNoetig.length) {
    const uebrige: Held = { ...h, ausruestung: { ...h.ausruestung } };
    delete uebrige.ausruestung[def.platz];
    const werte = effektiveWerte(uebrige);
    for (const w of wertNoetig) {
      if (werte[w] < braucht[w]!) return { ok: false, grund: `${WERT_NAME[w]} ${braucht[w]} nötig` };
    }
  }
  return { ok: true };
}

/** V18: Klasse, braucht (Werte inkl. Boni der übrigen Ausrüstung, Stufe), Zweihand ⊥ Schild. */
export function kannAnlegen(h: Held, g: Gegenstand): Pruefung {
  const passt = passtZu(h, g);
  if (!passt.ok) return passt;
  const def = grundtyp(g);
  if (def.zweihand && h.ausruestung.schild) return { ok: false, grund: "Erst den Schild ablegen." };
  if (def.platz === "schild" && h.ausruestung.nah && grundtyp(h.ausruestung.nah).zweihand) {
    return { ok: false, grund: "Die Waffe braucht beide Hände." };
  }
  return { ok: true };
}

/**
 * Legt einen Gegenstand aus dem gemeinsamen Rucksack an. Was vorher auf dem Platz lag, kommt an dieselbe
 * Rucksack-Stelle (Tausch) → Rucksack wächst nie, nichts geht verloren (V20).
 */
export function lege(s: Spielstand, held: number, rucksackIndex: number): Pruefung {
  const h = s.gruppe[held]!;
  const g = s.rucksack[rucksackIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  const pruefung = kannAnlegen(h, g);
  if (!pruefung.ok) return pruefung;
  const platz = grundtyp(g).platz!;
  const alt = h.ausruestung[platz];
  h.ausruestung[platz] = g;
  if (alt) s.rucksack[rucksackIndex] = alt;
  else s.rucksack.splice(rucksackIndex, 1);
  begrenzeLpZp(h);
  return { ok: true };
}

/**
 * V51: Verbesserung ggü. dem, was der Held gerade auf demselben Platz trägt (leerer Platz zählt 0).
 * Waffe: Ø-Schaden-Differenz (gerundet); Körper/Schild/Helm: Rüstungs-Differenz;
 * Schmuck: Differenz der Summe aller Boni (Werte + Rüstung). Nicht anlegbare Dinge → 0.
 */
export function verbesserung(h: Held, g: Gegenstand): number {
  const platz = grundtyp(g).platz;
  if (!platz) return 0;
  const jetzt = h.ausruestung[platz];
  const wert = (x: Gegenstand | undefined): number => {
    if (!x) return 0;
    const w = gegenstandWerte(x);
    if (platz === "nah" || platz === "fern") return w.schaden ? (w.schaden[0] + w.schaden[1]) / 2 : 0;
    if (platz === "ring" || platz === "amulett") return Object.values(w.boni).reduce((a, n) => a + n, 0) + (w.ruestung ?? 0);
    return w.ruestung ?? 0;
  };
  return Math.round(wert(g) - wert(jetzt)) || 0;
}

/** Ausdauer-/Klugheit-Boni ändern das Maximum → LP/ZP nie darüber. */
function begrenzeLpZp(h: Held): void {
  h.lp = Math.min(h.lp, maxLp(h));
  h.zp = Math.min(h.zp, maxZp(h));
}

/** Ablegen in den Rucksack; false wenn der Platz leer oder der Rucksack voll ist (V20). */
export function legeAb(s: Spielstand, held: number, platz: Platz): boolean {
  const h = s.gruppe[held]!;
  const g = h.ausruestung[platz];
  if (!g || s.rucksack.length >= RUCKSACK_PLAETZE) return false;
  delete h.ausruestung[platz];
  s.rucksack.push(g);
  begrenzeLpZp(h);
  return true;
}

// ── Stapel (V61) ─────────────────────────────────────────────────────────

/** Höchstens so viele gleiche Tränke/Rollen/Fackeln auf einem Rucksack-Platz */
export const STAPEL_MAX = 20;

/** Tränke, Rollen & Fackeln ohne Material/Zusatz stapeln */
export function stapelbar(g: Gegenstand): boolean {
  const art = grundtyp(g).art;
  return (art === "trank" || art === "rolle" || art === "licht") && !g.material && !g.zusatz;
}

/** Stückzahl eines Rucksack-Eintrags (fehlt `anzahl` → 1) */
export function anzahlVon(g: Gegenstand): number {
  return g.anzahl ?? 1;
}

/**
 * V20/V61: In den Rucksack legen. Stapelbares kommt auf passende Stapel (≤ 20), Rest auf freie Plätze.
 * Alles oder nichts: passt nicht die ganze Menge → false, Rucksack unverändert.
 */
export function nimmAuf(s: Spielstand, g: Gegenstand): boolean {
  if (!stapelbar(g)) {
    if (s.rucksack.length >= RUCKSACK_PLAETZE) return false;
    s.rucksack.push(g);
    return true;
  }
  let rest = anzahlVon(g);
  const stapel = s.rucksack.filter((x) => x.def === g.def && stapelbar(x));
  const platz = stapel.reduce((a, x) => a + STAPEL_MAX - anzahlVon(x), 0) + (RUCKSACK_PLAETZE - s.rucksack.length) * STAPEL_MAX;
  if (platz < rest) return false;
  for (const x of stapel) {
    const dazu = Math.min(rest, STAPEL_MAX - anzahlVon(x));
    if (dazu > 0) x.anzahl = anzahlVon(x) + dazu;
    rest -= dazu;
  }
  while (rest > 0) {
    const n = Math.min(rest, STAPEL_MAX);
    s.rucksack.push(n > 1 ? { def: g.def, anzahl: n } : { def: g.def });
    rest -= n;
  }
  return true;
}

/** Ein Stück vom Rucksack-Platz nehmen (Stapel −1, letztes Stück → Platz frei). Für Benutzen, Verkaufen, Wegwerfen. */
export function verbrauche(s: Spielstand, rucksackIndex: number): void {
  const g = s.rucksack[rucksackIndex]!;
  const n = anzahlVon(g);
  if (n > 2) g.anzahl = n - 1;
  else if (n === 2) delete g.anzahl;
  else s.rucksack.splice(rucksackIndex, 1);
}

/** Liste zu Stapeln zusammenführen (alte Spielstände, Fund-Listen). Nicht stapelbare bleiben einzeln, Reihenfolge bleibt. */
export function stapele(liste: Gegenstand[]): Gegenstand[] {
  const aus: Gegenstand[] = [];
  for (const g of liste) {
    if (!stapelbar(g)) {
      aus.push(g);
      continue;
    }
    let rest = anzahlVon(g);
    for (const x of aus) {
      if (rest === 0) break;
      if (x.def !== g.def || !stapelbar(x)) continue;
      const dazu = Math.min(rest, STAPEL_MAX - anzahlVon(x));
      if (dazu > 0) x.anzahl = anzahlVon(x) + dazu;
      rest -= dazu;
    }
    while (rest > 0) {
      const n = Math.min(rest, STAPEL_MAX);
      aus.push(n > 1 ? { def: g.def, anzahl: n } : { def: g.def });
      rest -= n;
    }
  }
  return aus;
}

/** V61: beim Laden alter Stände den Rucksack zu Stapeln zusammenführen. */
export function stapeleRucksack(s: Spielstand): void {
  s.rucksack = stapele(s.rucksack);
}

/** Startausrüstung im gemeinsamen Rucksack (V63: 2 Fackeln) */
export function startRucksack(): Gegenstand[] {
  return [{ def: "fackel", anzahl: 2 }];
}

/** Liegt der Grundtyp im Rucksack oder ist er bei einem Helden angelegt? (Schlüssel, Quest) */
export function hatGegenstand(s: Spielstand, defId: string): boolean {
  return s.rucksack.some((g) => g.def === defId) || s.gruppe.some((h) => Object.values(h.ausruestung).some((g) => g?.def === defId));
}

/** Entfernt ein Stück dieses Grundtyps (zuerst aus dem Rucksack, Stapel −1; sonst von der Ausrüstung). false = nicht vorhanden. */
export function entferneGegenstand(s: Spielstand, defId: string): boolean {
  const i = s.rucksack.findIndex((g) => g.def === defId);
  if (i >= 0) {
    verbrauche(s, i);
    return true;
  }
  for (const h of s.gruppe) {
    const platz = PLAETZE.find((p) => h.ausruestung[p]?.def === defId);
    if (platz) {
      delete h.ausruestung[platz];
      begrenzeLpZp(h);
      return true;
    }
  }
  return false;
}

export function wegwerfen(s: Spielstand, rucksackIndex: number): Pruefung {
  const g = s.rucksack[rucksackIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  if (istWichtig(g)) return { ok: false, grund: "Das brauchst du noch!" };
  verbrauche(s, rucksackIndex);
  return { ok: true };
}

/** V63: so viele Schritte leuchtet eine Fackel */
export const FACKEL_SCHRITTE = 60;

export type Benutzung = { ok: true; meldungen: Meldung[] } | { ok: false; grund: string };

/**
 * Gegenstand aus dem Rucksack benutzen: Trank wirkt auf `zielHeld`, Rolle lehrt `zielHeld` den Zauber –
 * nur wenn Schule zur Klasse passt und die Stufe reicht (V18). Verbraucht den Gegenstand nur bei Erfolg.
 */
export function benutzeGegenstand(s: Spielstand, rucksackIndex: number, zielHeld: number): Benutzung {
  const g = s.rucksack[rucksackIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  const def = grundtyp(g);
  const z = s.gruppe[zielHeld]!;
  // V50: Tote heilt kein Trank und keine Rolle – nur Erwecken bzw. Tempel
  if (z.zustaende.includes("tot") && (def.trank || def.rolle)) return { ok: false, grund: `${z.name} ist tot. Nur Erwecken hilft.` };
  if (def.trank) {
    const t = def.trank;
    const lpPlus = t.lp ? Math.min(t.lp, maxLp(z) - z.lp) : 0;
    const zpPlus = t.zp ? Math.min(t.zp, maxZp(z) - z.zp) : 0;
    const heilt = (t.heilt ?? []).filter((zu) => z.zustaende.includes(zu));
    if (lpPlus <= 0 && zpPlus <= 0 && !heilt.length) return { ok: false, grund: "Das hilft gerade nicht." };
    verbrauche(s, rucksackIndex);
    const meldungen: Meldung[] = [];
    if (lpPlus > 0) {
      z.lp += lpPlus;
      meldungen.push({ text: `${z.name} bekommt ${lpPlus} Lebenspunkte.`, ton: "heilen" });
      if (z.lp > 0) z.zustaende = z.zustaende.filter((zu) => zu !== "bewusstlos");
    }
    if (zpPlus > 0) {
      z.zp += zpPlus;
      meldungen.push({ text: `${z.name} bekommt ${zpPlus} Zauberpunkte.`, ton: "heilen" });
    }
    if (heilt.length) {
      z.zustaende = z.zustaende.filter((zu) => !heilt.includes(zu));
      meldungen.push({ text: `${z.name} ist wieder gesund.`, ton: "heilen" });
    }
    return { ok: true, meldungen };
  }
  if (def.rolle) {
    const zauber = ZAUBER[def.rolle.zauber]!;
    if (zauberSchule(z.klasse) !== zauber.schule) {
      return { ok: false, grund: zauber.schule === "arkan" ? "Nur Zauberer können das lernen." : "Nur Kleriker können das lernen." };
    }
    if (z.zauber.includes(zauber.id)) return { ok: false, grund: `${z.name} kennt ${zauber.name} schon.` };
    if (z.stufe < zauber.stufe) return { ok: false, grund: `Stufe ${zauber.stufe} nötig` };
    verbrauche(s, rucksackIndex);
    z.zauber.push(zauber.id);
    return { ok: true, meldungen: [{ text: `${z.name} lernt ${zauber.name}!`, ton: "richtig" }] };
  }
  if (def.art === "licht") {
    // V63: Fackel nur beim Erkunden; Licht reicht mindestens 60 Schritte
    if (s.kampf) return { ok: false, grund: "Im Kampf geht das nicht." };
    verbrauche(s, rucksackIndex);
    s.licht = Math.max(s.licht, FACKEL_SCHRITTE);
    return { ok: true, meldungen: [{ text: "Die Fackel brennt.", ton: "zauber-licht" }] };
  }
  return { ok: false, grund: "Das kann man nicht benutzen." };
}

// ── Zufallsbeute (V32) ───────────────────────────────────────────────────

/** Höchste Seltenheit, die auf einer Ebene gewürfelt werden darf (Stadt = 1; E3 = 4, das Beste nahe am Endgegner). */
export function maxSeltenheitEbene(ebene: number): Seltenheit {
  return (ebene >= 3 ? 4 : Math.max(1, ebene)) as Seltenheit;
}

/** Gewichtete Auswahl über Seed-RNG (Liste darf nicht leer sein). */
export function gewichtet<T>(z: MitRng, liste: readonly T[], gewicht: (t: T) => number): T {
  const summe = liste.reduce((a, t) => a + gewicht(t), 0);
  let r = zufall(z) * summe;
  for (const t of liste) {
    r -= gewicht(t);
    if (r < 0) return t;
  }
  return liste[liste.length - 1]!;
}

function wuerfleTabelle(s: Spielstand, tab: BeuteTabelle, grenze: Seltenheit, fund: Fund): void {
  fund.gold += wurf(s, tab.gold[0], tab.gold[1]);
  if (chance(s, tab.edelstein)) fund.edelsteine += 1;
  for (const id of tab.immer ?? []) fund.gegenstaende.push({ def: id });
  if (!chance(s, tab.gegenstand)) return;
  const kandidaten = tab.eintraege.filter((e) => GEGENSTAENDE[e.def]!.seltenheit <= grenze);
  const g: Gegenstand = { def: gewichtet(s, kandidaten, (e) => e.gewicht).def };
  veredle(s, g, tab.material, tab.zusatz, grenze);
  fund.gegenstaende.push(g);
}

/**
 * Ausrüstung mit Chance `material` / `zusatz` (0–1) veredeln – nur passende Teile bis Seltenheit `grenze` (V32).
 * Seltene Teile sind seltener. Andere Gegenstände bleiben unverändert.
 */
export function veredle(s: Spielstand, g: Gegenstand, material: number, zusatz: number, grenze: Seltenheit): void {
  const def = grundtyp(g);
  const platz = def.platz;
  if (!platz) return;
  if (chance(s, material)) {
    const mats = Object.values(MATERIALIEN).filter((m) => m.fuer.includes(platz) && !OHNE_MATERIAL[def.id] && m.seltenheit <= grenze);
    if (mats.length) g.material = gewichtet(s, mats, (m) => 5 - m.seltenheit).id;
  }
  if (chance(s, zusatz)) {
    // „Flammen-Flammenschwert“ vermeiden
    const zus = Object.values(ZUSAETZE).filter((z) => z.fuer.includes(platz) && z.seltenheit <= grenze && !def.name.includes(z.name));
    if (zus.length) g.zusatz = gewichtet(s, zus, (z) => 5 - z.seltenheit).id;
  }
}

/** V32: Wurf nur über Seed-RNG im Spielstand; `ebene` begrenzt Seltenheit. `{ gegenstand }` ist immer dabei. */
export function wuerfleBeute(s: Spielstand, beute: Beute[], ebene: number): Fund {
  const fund: Fund = { gold: 0, edelsteine: 0, gegenstaende: [] };
  for (const b of beute) {
    if ("gegenstand" in b) fund.gegenstaende.push({ def: b.gegenstand });
    else if ("gold" in b) fund.gold += wurf(s, b.gold[0], b.gold[1]);
    else if ("edelsteine" in b) fund.edelsteine += b.edelsteine;
    else {
      const tab = BEUTETABELLEN[b.tabelle]!;
      const grenze = Math.min(tab.maxSeltenheit, maxSeltenheitEbene(ebene)) as Seltenheit;
      for (let i = 0; i < b.anzahl; i++) wuerfleTabelle(s, tab, grenze, fund);
    }
  }
  return fund;
}
