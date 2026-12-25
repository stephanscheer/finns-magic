import type { Geschoss, Held, Werte } from "../typen";
import { ausruestungsBoni, gegenstandWerte } from "../engine/gegenstaende";
import { KLASSEN } from "./klassen";

/**
 * Alle Spielformeln an einem Ort. Zahlen bewusst klein & verständlich:
 * Werte 3–25, Bonus je Wert −4 … +7, LP ≈ 10–80, Stufe 1–7.
 * Schloss-/Fallen-/Geheimtür-Stärke: 1 (leicht) … 10 (sehr schwer); E1 2–4, E2 4–6, E3 5–7.
 */

/** Bonus eines Werts: 10–11 → 0, 12–13 → +1, 18–19 → +4, 8–9 → −1 */
export function wertBonus(w: number): number {
  return Math.floor((w - 10) / 2);
}

function begrenze(p: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, p));
}

/** Summe zeitweiser Boni (Brunnen, Segen, Schutzschild) für einen Wert. */
export function zeitBonus(h: Held, wert: Held["boni"][number]["wert"]): number {
  let summe = 0;
  for (const b of h.boni) if (b.wert === wert) summe += b.bonus;
  return summe;
}

/** Grundwerte + Ausrüstungs-Boni (src/engine/gegenstaende.ts `ausruestungsBoni`) + zeitweise Boni. */
export function effektiveWerte(h: Held): Werte {
  const aus = ausruestungsBoni(h).werte;
  const w = { ...h.werte };
  for (const k of Object.keys(w) as (keyof Werte)[]) w[k] += (aus[k] ?? 0) + zeitBonus(h, k);
  return w;
}

/** Klasse + Stufe + Ausdauer */
export function maxLp(h: Held): number {
  const k = KLASSEN[h.klasse];
  return Math.max(3, k.lpBasis + k.lpJeStufe * (h.stufe - 1) + 2 * wertBonus(effektiveWerte(h).ausdauer));
}

/** Zauberer: Klugheit, Kleriker: Weisheit; ohne Zauberschule 0 */
export function maxZp(h: Held): number {
  const k = KLASSEN[h.klasse];
  if (!k.schule) return 0;
  const w = effektiveWerte(h);
  const geist = k.schule === "arkan" ? w.klugheit : w.weisheit;
  return Math.max(2, k.zpJeStufe * h.stufe + 2 * wertBonus(geist));
}

/** Rüstung der Ausrüstung + Tempo-Bonus + zeitweise Boni */
export function ruestungsklasse(h: Held): number {
  return Math.max(0, ausruestungsBoni(h).ruestung + wertBonus(effektiveWerte(h).tempo) + zeitBonus(h, "ruestung"));
}

/** Trefferwert Nahkampf: Stufe + Mittel aus Kraft- & Geschick-Bonus */
export function trefferNah(h: Held): number {
  const w = effektiveWerte(h);
  return h.stufe + Math.round((wertBonus(w.kraft) + wertBonus(w.geschick)) / 2) + zeitBonus(h, "treffer");
}

/** Trefferwert Fernkampf: Stufe + Geschick-Bonus */
export function trefferFern(h: Held): number {
  return h.stufe + wertBonus(effektiveWerte(h).geschick) + zeitBonus(h, "treffer");
}

/** Chance 0–1, dass ein Angriff mit `treffer` gegen `ruestung` trifft. */
export function trefferChance(treffer: number, ruestung: number): number {
  return begrenze(0.6 + 0.05 * (treffer - ruestung), 0.1, 0.95);
}

/** Schaden Nahkampf: Waffe + Kraft-Bonus; ohne Waffe Faust 1–2. */
export function schadenNah(h: Held): [number, number] {
  const g = h.ausruestung.nah;
  const [min, max] = (g && gegenstandWerte(g).schaden) || [1, 2];
  const b = wertBonus(effektiveWerte(h).kraft);
  return [Math.max(1, min + b), Math.max(1, max + b)];
}

export function hatFernwaffe(h: Held): boolean {
  const g = h.ausruestung.fern;
  return !!g && !!gegenstandWerte(g).schaden;
}

/** Schaden Fernkampf: nur die Waffe (⊥ Munition). null ohne Fernwaffe. */
export function schadenFern(h: Held): [number, number] | null {
  const g = h.ausruestung.fern;
  return (g && gegenstandWerte(g).schaden) || null;
}

/** Geschoss der Fernwaffe für Animation & Ton */
export function geschossVon(h: Held): Geschoss {
  const g = h.ausruestung.fern;
  return (g && gegenstandWerte(g).def.geschoss) || "pfeil";
}

/** Kritischer Treffer (doppelter Schaden): 5 % + Glück */
export function kritChance(h: Held): number {
  return begrenze(0.05 + 0.02 * wertBonus(effektiveWerte(h).glueck), 0.02, 0.25);
}

/**
 * Erfahrung gesamt (EP zählen nur hoch), um von `stufe` auf `stufe+1` zu trainieren.
 * Abgestimmt auf die festen Kämpfe (je Held): nach E1 ≈ 50 EP → Stufe 2, nach E2 ≈ 195 → Stufe 4,
 * vor Morvan ≈ 385 → Stufe 5, Spielende ≈ 650 → Stufe 7. Zufallsbegegnungen geben Vorsprung.
 */
const EP_TABELLE = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500];
export function epFuerStufe(stufe: number): number {
  return EP_TABELLE[stufe] ?? 1500 + (stufe - 9) * 400;
}

/** Gold je Held für das Training von `stufe` auf `stufe+1` (passt zur Beute je Ebene; V128: 40 % günstiger) */
const KOSTEN_TABELLE = [0, 9, 18, 36, 60, 96, 144, 204, 276, 360];
export function trainingsKosten(stufe: number): number {
  return KOSTEN_TABELLE[stufe] ?? 360 + (stufe - 9) * 90;
}

/** ⊥ bewusstlos, tot, schläft */
export function kannHandeln(h: Held): boolean {
  return !h.zustaende.some((z) => z === "bewusstlos" || z === "tot" || z === "schlaeft");
}

/** ⊥ bewusstlos, tot (schlafende Helden zählen als aufrecht) */
export function istAufrecht(h: Held): boolean {
  return !h.zustaende.some((z) => z === "bewusstlos" || z === "tot");
}

/**
 * V145: Schlosskunst – wie schwere Schlösser ein Held schafft (Stephan: „die Diebin soll nicht alle Truhen mit
 * Stufe 1 gleich öffnen können“). Dieb: Stufe + halber Geschick-Bonus; andere können nicht knacken.
 */
export function knackStufe(h: Held): number {
  return h.klasse === "dieb" ? h.stufe + Math.floor(wertBonus(effektiveWerte(h).geschick) / 2) : 0;
}

/** V145: Kraft zum Aufbrechen einer Truhe: halbe Stufe + halber Kraft-Bonus. */
export function bruchStufe(h: Held): number {
  return Math.floor(h.stufe / 2) + Math.max(0, Math.floor(wertBonus(effektiveWerte(h).kraft) / 2));
}

/** Chancen 0–1 für Erkundung. V145: Schloss knacken nur der Dieb und nur bis zu seiner Schlosskunst. */
export function knackChance(h: Held, schloss: number): number {
  if (!kannHandeln(h) || knackStufe(h) < schloss) return 0;
  return begrenze(0.6 + 0.15 * (knackStufe(h) - schloss), 0.6, 0.95);
}

/** Falle entschärfen: nur der Dieb. */
export function entschaerfChance(h: Held, falle: number): number {
  if (h.klasse !== "dieb" || !kannHandeln(h)) return 0;
  return begrenze(0.5 + 0.1 * h.stufe + 0.05 * wertBonus(effektiveWerte(h).geschick) - 0.1 * falle, 0.05, 0.95);
}

/**
 * Aufbrechen mit Kraft, Barbar ist besonders stark. Tür: jeder kann es (V5: nie unmöglich);
 * V145 Truhe: nur bis zur eigenen Bruchkraft.
 */
export function aufbrechChance(h: Held, schloss: number, truhe = false): number {
  if (!kannHandeln(h)) return 0;
  if (truhe) return bruchStufe(h) < schloss ? 0 : begrenze(0.5 + 0.15 * (bruchStufe(h) - schloss), 0.5, 0.9);
  const barbar = h.klasse === "barbar" ? 0.2 : 0;
  return begrenze(0.3 + barbar + 0.05 * wertBonus(effektiveWerte(h).kraft) + 0.02 * h.stufe - 0.07 * schloss, 0.05, 0.9);
}

/** Fallen & Geheimtüren entdecken: Glück, Stufe; Dieb deutlich besser. */
export function entdeckChance(h: Held, schwierigkeit: number): number {
  if (!kannHandeln(h)) return 0;
  const dieb = h.klasse === "dieb" ? 0.3 : 0;
  return begrenze(0.3 + dieb + 0.05 * wertBonus(effektiveWerte(h).glueck) + 0.03 * h.stufe - 0.08 * schwierigkeit, 0.05, 0.95);
}
