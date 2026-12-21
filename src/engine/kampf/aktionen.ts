import type { Spielstand, ZauberDef } from "../../typen";
import { GEGENSTAENDE } from "../../daten/gegenstaende";
import { verbrauche } from "../gegenstaende";
import { MONSTER, schlafFest } from "../../daten/monster";
import { ZAUBER, ZAUBER_WIRKUNG } from "../../daten/zauber";
import {
  geschossVon, hatFernwaffe, kannHandeln, kritChance, maxZp, schadenFern, schadenNah, trefferChance, trefferFern, trefferNah,
} from "../../regeln/formeln";
import { chance, wurf } from "../rng";
import { entferneZustand, heileHeld, kannZaubern, wirkeAufHelden, zahleZauber, zielGrund } from "../zauber";
import { monsterName, sichtbareMonster, waehleZiel, type Kampf, type KampfEreignis, type KampfMonster } from "./zustand";

/** Aktion des Helden, der gerade am Zug ist. */
export type HeldAktion =
  | { art: "angreifen"; ziel?: number }
  /** Gruppen-Aktion: ∀ Helden mit Fernwaffe, die noch nicht dran waren; `allein` → nur der aktive Held (Schnellkampf) */
  | { art: "schiessen"; ziel?: number; allein?: boolean }
  | { art: "zaubern"; zauber: string; ziel?: number; zielHeld?: number }
  /** Gegenstand aus dem gemeinsamen Rucksack: Trank (Ziel-Held, Standard: der aktive) oder Schriftrolle (einmal wirken) */
  | { art: "benutzen"; rucksack: number; ziel?: number; zielHeld?: number }
  | { art: "abwehren" }
  | { art: "fliehen" }
  /** Gruppen-Aktionen (V43): 1 Feld vor bzw. zurück, verbraucht den Zug aller Helden, die noch dran wären */
  | { art: "vorgehen" }
  | { art: "zurueckweichen" };

/** Rüstungs-Plus beim Abwehren */
export const ABWEHR_BONUS = 4;

export function schadeMonster(m: KampfMonster, schaden: number, ev: KampfEreignis[]): void {
  m.lp -= schaden;
  if (m.lp > 0) {
    if (m.schlaf > 0) {
      m.schlaf = 0;
      ev.push({ art: "monsterSchlaf", monster: m.nr, schlaeft: false, text: `${monsterName(m, "nom", true)} wacht auf.` });
    }
    return;
  }
  m.tot = true;
  m.schlaf = 0;
  const def = MONSTER[m.def]!;
  ev.push({ art: "monsterTod", monster: m.nr, tod: def.tod, endgegner: !!def.endgegner, text: `${monsterName(m, "nom", true)} ist besiegt!` });
}

function trefferText(wer: string, verb: string, ziel: KampfMonster, schaden: number, krit: boolean): string {
  return `${krit ? "Volltreffer! " : ""}${wer} ${verb} ${monsterName(ziel, "akk")}: ${schaden} Schaden.`;
}

export function nahkampf(k: Kampf, s: Spielstand, i: number, ziel: KampfMonster, ev: KampfEreignis[]): void {
  const h = s.gruppe[i]!;
  const def = MONSTER[ziel.def]!;
  const treffer = chance(k, trefferChance(trefferNah(h), def.ruestung));
  if (!treffer) {
    ev.push({ art: "nahkampf", held: i, ziel: ziel.nr, treffer, schaden: 0, krit: false, text: `${h.name} verfehlt ${monsterName(ziel, "akk")}.` });
    return;
  }
  const krit = chance(k, kritChance(h));
  const [min, max] = schadenNah(h);
  const schaden = wurf(k, min, max) * (krit ? 2 : 1);
  ev.push({ art: "nahkampf", held: i, ziel: ziel.nr, treffer, schaden, krit, text: trefferText(h.name, "trifft", ziel, schaden, krit) });
  schadeMonster(ziel, schaden, ev);
}

/** Ein Schuss eines Helden (jede Entfernung 1–3, ⊥ Munition, V33). */
export function schuss(k: Kampf, s: Spielstand, i: number, ziel: KampfMonster, ev: KampfEreignis[]): void {
  const h = s.gruppe[i]!;
  const def = MONSTER[ziel.def]!;
  const geschoss = geschossVon(h);
  const treffer = chance(k, trefferChance(trefferFern(h), def.ruestung));
  if (!treffer) {
    ev.push({ art: "schuss", held: i, ziel: ziel.nr, geschoss, treffer, schaden: 0, krit: false, text: `${h.name} schießt daneben.` });
    return;
  }
  const krit = chance(k, kritChance(h));
  const [min, max] = schadenFern(h)!;
  const schaden = wurf(k, min, max) * (krit ? 2 : 1);
  ev.push({ art: "schuss", held: i, ziel: ziel.nr, geschoss, treffer, schaden, krit, text: trefferText(h.name, "schießt auf", ziel, schaden, krit) });
  schadeMonster(ziel, schaden, ev);
}

/** Kann dieser Held gerade schießen? (V33: Fernwaffe, ⊥ bewusstlos/schlafend/tot) */
export function kannSchiessen(s: Spielstand, i: number): boolean {
  const h = s.gruppe[i]!;
  return kannHandeln(h) && hatFernwaffe(h);
}

/**
 * Zauber wirken (Kosten zahlt der Aufrufer). Monster-Zauber treffen immer;
 * Schaden = Wurf + Stufe, Sonnenstrahl gegen Untote doppelt.
 */
export function wirkeZauber(
  k: Kampf, s: Spielstand, i: number, def: ZauberDef, zielMonster: KampfMonster | undefined, zielHeld: number | undefined, ev: KampfEreignis[],
): void {
  const h = s.gruppe[i]!;
  const w = ZAUBER_WIRKUNG[def.id] ?? {};
  let ziele: KampfMonster[] = [];
  if (def.ziel === "monster" && zielMonster) {
    ziele = def.effekt === "blitz" ? sichtbareMonster(k).filter((m) => m.entfernung === zielMonster.entfernung) : [zielMonster];
  } else if (def.ziel === "alleMonster") ziele = sichtbareMonster(k);

  ev.push({ art: "zauber", held: i, zauber: def.id, effekt: def.effekt, ziele: ziele.map((m) => m.nr), text: `${h.name} zaubert ${def.name}.` });

  if (w.schaden) {
    for (const m of ziele) {
      const untot = def.effekt === "sonnenstrahl" && MONSTER[m.def]!.untot;
      const schaden = (wurf(k, w.schaden[0], w.schaden[1]) + h.stufe) * (untot ? 2 : 1);
      ev.push({ art: "zauberTreffer", ziel: m.nr, schaden, text: `${monsterName(m, "nom", true)} bekommt ${schaden} Schaden.` });
      schadeMonster(m, schaden, ev);
    }
    return;
  }
  if (def.effekt === "schlaf") {
    const [min, max] = w.runden!;
    for (const m of ziele) {
      const name = monsterName(m, "nom", true);
      if (schlafFest(MONSTER[m.def]!) || !chance(k, 0.75)) {
        ev.push({ art: "monsterSchlaf", monster: m.nr, schlaeft: false, text: `${name} bleibt wach.` });
        continue;
      }
      m.schlaf = wurf(k, min, max);
      ev.push({ art: "monsterSchlaf", monster: m.nr, schlaeft: true, text: `${name} schläft ein.` });
    }
    return;
  }
  for (const r of wirkeAufHelden(k, s, i, def, zielHeld)) ev.push({ art: "heldWirkung", held: r.held, lp: r.lp, text: r.text });
}

/** Grund, warum ein Zauber im Kampf gerade nicht geht (null = geht). */
export function zauberGrund(k: Kampf, s: Spielstand, i: number, zauber: string, zielHeld?: number): string | null {
  const p = kannZaubern(s, i, zauber, "kampf");
  if (!p.ok) return p.grund;
  return kampfZielGrund(k, s, ZAUBER[zauber]!, zielHeld);
}

function kampfZielGrund(k: Kampf, s: Spielstand, def: ZauberDef, zielHeld?: number): string | null {
  if ((def.ziel === "monster" || def.ziel === "alleMonster") && sichtbareMonster(k).length === 0) return "Kein Monster in Sicht.";
  return zielGrund(s, def, zielHeld);
}

export function zaubern(k: Kampf, s: Spielstand, i: number, a: Extract<HeldAktion, { art: "zaubern" }>, ev: KampfEreignis[]): boolean {
  if (zauberGrund(k, s, i, a.zauber, a.zielHeld)) return false;
  const def = ZAUBER[a.zauber]!;
  zahleZauber(s, i, def);
  wirkeZauber(k, s, i, def, waehleZiel(k, a.ziel), a.zielHeld, ev);
  return true;
}

/** Was ein Gegenstand im Kampf tun kann: Trank trinken/geben oder Schriftrolle einmal wirken (ohne ZP). */
export function benutzbarImKampf(defId: string): "trank" | "rolle" | null {
  const g = GEGENSTAENDE[defId];
  if (g?.art === "trank" && g.trank) return "trank";
  if (g?.art === "rolle" && g.rolle) {
    const z = ZAUBER[g.rolle.zauber];
    if (z && z.einsatz !== "erkundung") return "rolle";
  }
  return null;
}

/** Grund, warum Benutzen gerade nicht geht (null = geht). */
export function benutzenGrund(k: Kampf, s: Spielstand, i: number, rucksack: number, zielHeld?: number): string | null {
  const g = s.rucksack[rucksack];
  const art = g && benutzbarImKampf(g.def);
  if (!g || !art) return "Das geht im Kampf nicht.";
  const def = GEGENSTAENDE[g.def]!;
  if (art === "rolle") return kampfZielGrund(k, s, ZAUBER[def.rolle!.zauber]!, zielHeld);
  const ziel = s.gruppe[zielHeld ?? i];
  if (!ziel) return "Wähle einen Helden.";
  // V50: Tränke helfen Toten nie, nur der Zauber Erwecken
  if (ziel.zustaende.includes("tot")) return `${ziel.name} ist tot. Nur Erwecken hilft.`;
  return null;
}

export function benutzen(k: Kampf, s: Spielstand, i: number, a: Extract<HeldAktion, { art: "benutzen" }>, ev: KampfEreignis[]): boolean {
  if (benutzenGrund(k, s, i, a.rucksack, a.zielHeld)) return false;
  const h = s.gruppe[i]!;
  // V61: Stapel → nur eins abziehen, letztes Stück → Platz frei
  const g = s.rucksack[a.rucksack]!;
  verbrauche(s, a.rucksack);
  const def = GEGENSTAENDE[g.def]!;
  if (def.rolle) {
    const z = ZAUBER[def.rolle.zauber]!;
    ev.push({ art: "benutzt", held: i, text: `${h.name} liest die Schriftrolle.` });
    wirkeZauber(k, s, i, z, waehleZiel(k, a.ziel), a.zielHeld, ev);
    return true;
  }
  const t = def.trank!;
  const zi = a.zielHeld ?? i;
  const ziel = s.gruppe[zi]!;
  for (const z of t.heilt ?? []) entferneZustand(ziel, z);
  const lp = t.lp ? heileHeld(ziel, t.lp) : 0;
  if (t.zp) ziel.zp = Math.min(maxZp(ziel), ziel.zp + t.zp);
  ev.push({ art: "benutzt", held: i, text: zi === i ? `${h.name} trinkt ${def.name}.` : `${h.name} gibt ${ziel.name} ${def.name}.` });
  if (lp > 0) ev.push({ art: "heldWirkung", held: zi, lp, text: `${ziel.name} bekommt ${lp} Lebenspunkte.` });
  return true;
}
