import type { Beute, Fund, Gegenstand, GegenstandDef, Held, Meldung, Platz, Seltenheit, Spielstand, Wert, Werte } from "../typen";
import { BEUTETABELLEN, type BeuteTabelle } from "../daten/beute";
import { GEGENSTAENDE, MATERIALIEN, OHNE_MATERIAL, ZUSAETZE } from "../daten/gegenstaende";
import { ZAUBER } from "../daten/zauber";
import { effektiveWerte, maxLp, maxZp } from "../regeln/formeln";
import { KLASSEN, zauberSchule } from "../regeln/klassen";
import { chance, wurf, zufall, type MitRng } from "./rng";

/** V20: höchstens so viele Gegenstände im Rucksack je Held */
export const INVENTAR_MAX = 12;

export const PLAETZE: readonly Platz[] = ["nah", "fern", "koerper", "schild", "helm", "ring", "amulett"];
export const PLATZ_NAME: Record<Platz, string> = {
  nah: "Nahwaffe", fern: "Fernwaffe", koerper: "Körper", schild: "Schild", helm: "Helm", ring: "Ring", amulett: "Amulett",
};
export const WERTE_REIHE: readonly Wert[] = ["kraft", "klugheit", "weisheit", "ausdauer", "tempo", "geschick", "glueck"];
export const WERT_NAME: Record<Wert, string> = {
  kraft: "Kraft", klugheit: "Klugheit", weisheit: "Weisheit", ausdauer: "Ausdauer", tempo: "Tempo", geschick: "Geschick", glueck: "Glück",
};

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

/** Legt einen Gegenstand aus dem Rucksack an; was vorher dort lag, kommt an seine Stelle in den Rucksack. */
export function lege(h: Held, inventarIndex: number): Pruefung {
  const g = h.inventar[inventarIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  const pruefung = kannAnlegen(h, g);
  if (!pruefung.ok) return pruefung;
  const platz = grundtyp(g).platz!;
  const alt = h.ausruestung[platz];
  h.ausruestung[platz] = g;
  if (alt) h.inventar[inventarIndex] = alt;
  else h.inventar.splice(inventarIndex, 1);
  begrenzeLpZp(h);
  return { ok: true };
}

/** Ausdauer-/Klugheit-Boni ändern das Maximum → LP/ZP nie darüber. */
function begrenzeLpZp(h: Held): void {
  h.lp = Math.min(h.lp, maxLp(h));
  h.zp = Math.min(h.zp, maxZp(h));
}

/** Ablegen in den Rucksack; false wenn der Platz leer oder der Rucksack voll ist (V20). */
export function legeAb(h: Held, platz: Platz): boolean {
  const g = h.ausruestung[platz];
  if (!g || h.inventar.length >= INVENTAR_MAX) return false;
  delete h.ausruestung[platz];
  h.inventar.push(g);
  begrenzeLpZp(h);
  return true;
}

/** V20: Inventar ≤ 12 → false wenn voll */
export function nimmAuf(s: Spielstand, held: number, g: Gegenstand): boolean {
  const h = s.gruppe[held]!;
  if (h.inventar.length >= INVENTAR_MAX) return false;
  h.inventar.push(g);
  return true;
}

/** Gegenstand an einen anderen Helden geben; false wenn dessen Rucksack voll ist. */
export function gib(s: Spielstand, von: number, inventarIndex: number, an: number): boolean {
  const quelle = s.gruppe[von]!;
  const g = quelle.inventar[inventarIndex];
  if (!g || von === an || !nimmAuf(s, an, g)) return false;
  quelle.inventar.splice(inventarIndex, 1);
  return true;
}

export function wegwerfen(h: Held, inventarIndex: number): Pruefung {
  const g = h.inventar[inventarIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  if (istWichtig(g)) return { ok: false, grund: "Das brauchst du noch!" };
  h.inventar.splice(inventarIndex, 1);
  return { ok: true };
}

export type Benutzung = { ok: true; meldungen: Meldung[] } | { ok: false; grund: string };

/**
 * Trank trinken (auf `ziel`, Standard: der Held selbst) oder Schriftrolle lesen.
 * Rolle lehrt den Zauber nur, wenn Schule zur Klasse passt und die Stufe reicht (V18). Verbraucht den Gegenstand.
 */
export function benutzeGegenstand(s: Spielstand, held: number, inventarIndex: number, ziel = held): Benutzung {
  const h = s.gruppe[held]!;
  const g = h.inventar[inventarIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  const def = grundtyp(g);
  if (def.trank) {
    const z = s.gruppe[ziel]!;
    if (z.zustaende.includes("tot")) return { ok: false, grund: "Da hilft nur der Tempel." };
    const t = def.trank;
    const lpPlus = t.lp ? Math.min(t.lp, maxLp(z) - z.lp) : 0;
    const zpPlus = t.zp ? Math.min(t.zp, maxZp(z) - z.zp) : 0;
    const heilt = (t.heilt ?? []).filter((zu) => z.zustaende.includes(zu));
    if (lpPlus <= 0 && zpPlus <= 0 && !heilt.length) return { ok: false, grund: "Das hilft gerade nicht." };
    h.inventar.splice(inventarIndex, 1);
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
    if (h.zustaende.includes("tot")) return { ok: false, grund: `${h.name} kann nicht lesen.` };
    if (zauberSchule(h.klasse) !== zauber.schule) {
      return { ok: false, grund: zauber.schule === "arkan" ? "Nur Zauberer können das lernen." : "Nur Kleriker können das lernen." };
    }
    if (h.zauber.includes(zauber.id)) return { ok: false, grund: `${h.name} kennt ${zauber.name} schon.` };
    if (h.stufe < zauber.stufe) return { ok: false, grund: `Stufe ${zauber.stufe} nötig` };
    h.inventar.splice(inventarIndex, 1);
    h.zauber.push(zauber.id);
    return { ok: true, meldungen: [{ text: `${h.name} lernt ${zauber.name}!`, ton: "richtig" }] };
  }
  return { ok: false, grund: "Das kann man nicht benutzen." };
}

// ── Zufallsbeute (V32) ───────────────────────────────────────────────────

/** Höchste Seltenheit, die auf einer Ebene gewürfelt werden darf (Stadt = 1). */
export function maxSeltenheitEbene(ebene: number): Seltenheit {
  return Math.min(4, Math.max(1, ebene)) as Seltenheit;
}

function gewichtet<T>(z: MitRng, liste: readonly T[], gewicht: (t: T) => number): T {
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
  const def = GEGENSTAENDE[gewichtet(s, kandidaten, (e) => e.gewicht).def]!;
  const g: Gegenstand = { def: def.id };
  const platz = def.platz;
  if (platz) {
    if (chance(s, tab.material)) {
      const mats = Object.values(MATERIALIEN).filter((m) => m.fuer.includes(platz) && !OHNE_MATERIAL[def.id] && m.seltenheit <= grenze);
      if (mats.length) g.material = gewichtet(s, mats, (m) => 5 - m.seltenheit).id;
    }
    if (chance(s, tab.zusatz)) {
      const zus = Object.values(ZUSAETZE).filter((z) => z.fuer.includes(platz) && z.seltenheit <= grenze);
      if (zus.length) g.zusatz = gewichtet(s, zus, (z) => 5 - z.seltenheit).id;
    }
  }
  fund.gegenstaende.push(g);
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
