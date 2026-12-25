import type { MonsterDef } from "../typen";
import { MONSTER } from "../daten/monster";
import { epFuerStufe } from "./formeln";

/**
 * V125–V128: Gebietsstufe S = Ziel-Heldenstufe eines Ortes. Daraus folgen Monster-Werte, Erfahrung und Beute,
 * damit alles zum Schwierigkeitsbereich passt.
 */

/** V125: Gebietsstufe einer Karte ohne eigene Angabe: Stadt & E1 1, E2 2, E3 4 */
export const STUFE_NACH_EBENE: Record<number, number> = { 0: 1, 1: 1, 2: 2, 3: 4 };

/** Erfahrung, die von Stufe S−1 auf S fehlt (Abstand der EP-Tabelle); Stufe 1 = EP für den ersten Aufstieg */
export function stufenAbstand(stufe: number): number {
  const s = Math.max(1, Math.round(stufe));
  return epFuerStufe(s) - (s > 1 ? epFuerStufe(s - 1) : 0);
}

/** V128: Rätsel → jeder Held 40 % eines Stufenabstands */
export const RAETSEL_ANTEIL = 0.4;
export function raetselEp(stufe: number): number {
  return Math.round(RAETSEL_ANTEIL * stufenAbstand(stufe));
}

/** V126: Wachstum je Stufe über der Monster-Stufe: teils anteilig (`…Mal`), teils fest dazu – so laufen starke Monster nicht davon */
export const SKALIERUNG = { lpMal: 0.2, lp: 4, ruestung: 0.5, treffer: 1, schadenMal: 0.08, schaden: 0.4 } as const;

/** V126: Beute-Tabelle nach Gebietsstufe für hochgestufte Monster */
export function beuteNachStufe(stufe: number): string {
  return stufe <= 2 ? "e1" : stufe <= 4 ? "e2" : stufe <= 6 ? "e3" : "land";
}

const CACHE = new Map<string, MonsterDef>();

/**
 * V126: Werte eines Monsters im Gebiet der Stufe `stufe`. Liegt das Gebiet Δ Stufen über der eigenen Stufe des
 * Monsters, wächst es mit (LP, Rüstung, Treffer, Schaden laut `SKALIERUNG`, Erfahrung & Beute nach Stufe); sonst bleibt es.
 */
export function monsterWerte(id: string, stufe?: number): MonsterDef {
  const def = MONSTER[id];
  if (!def) throw new Error(`unbekanntes Monster: ${id}`);
  const delta = stufe === undefined ? 0 : stufe - def.stufe;
  if (delta <= 0) return def;
  const schluessel = `${id}|${stufe}`;
  const vorhanden = CACHE.get(schluessel);
  if (vorhanden) return vorhanden;
  const schaden = (x: number) => Math.max(1, Math.round(x * (1 + SKALIERUNG.schadenMal * delta) + SKALIERUNG.schaden * delta));
  const werte: MonsterDef = {
    ...def,
    lp: Math.round(def.lp * (1 + SKALIERUNG.lpMal * delta) + SKALIERUNG.lp * delta),
    ruestung: def.ruestung + Math.round(SKALIERUNG.ruestung * delta),
    angriff: {
      ...def.angriff,
      schaden: [schaden(def.angriff.schaden[0]), schaden(def.angriff.schaden[1])],
      treffer: def.angriff.treffer + SKALIERUNG.treffer * delta,
    },
    ep: Math.round((def.ep * stufenAbstand(stufe!)) / stufenAbstand(def.stufe)),
    beute: def.endgegner ? def.beute : beuteNachStufe(stufe!),
  };
  CACHE.set(schluessel, werte);
  return werte;
}
