import type { Spielstand } from "../../typen";
import { MONSTER } from "../../daten/monster";
import { effektiveWerte, istAufrecht, ruestungsklasse, trefferChance } from "../../regeln/formeln";
import { chance, waehle, wurf } from "../rng";
import { entferneZustand } from "../zauber";
import { ABWEHR_BONUS } from "./aktionen";
import { monsterName, WARTET, type Kampf, type KampfEreignis, type KampfMonster } from "./zustand";

const GIFT_CHANCE = 0.4;
const SCHLAF_CHANCE = 0.2;
const MONSTER_KRIT = 0.05;

/**
 * Schaden am Helden: weckt Schlafende; LP ≤ 0 → bewusstlos, LP ≤ −Ausdauer → tot (SPEC §C).
 * V83: in der Arena stirbt niemand – höchstens bewusstlos.
 */
export function schadeHeld(s: Spielstand, i: number, schaden: number, ev: KampfEreignis[]): void {
  const h = s.gruppe[i]!;
  h.lp -= schaden;
  if (h.lp <= -effektiveWerte(h).ausdauer && s.kampf?.arena === undefined) {
    h.zustaende = ["tot"];
    ev.push({ art: "heldZustand", held: i, zustand: "tot", text: `${h.name} ist tot. Der Tempel kann helfen.` });
    return;
  }
  if (h.lp <= 0) {
    if (!h.zustaende.includes("bewusstlos")) {
      entferneZustand(h, "schlaeft");
      h.zustaende.push("bewusstlos");
      ev.push({ art: "heldZustand", held: i, zustand: "bewusstlos", text: `${h.name} ist bewusstlos.` });
    }
    return;
  }
  if (h.zustaende.includes("schlaeft")) {
    entferneZustand(h, "schlaeft");
    ev.push({ art: "heldZustand", held: i, zustand: "wach", text: `${h.name} wacht auf.` });
  }
}

/** Freie Spalte in Reihe `entfernung` (bevorzugt die eigene, sonst die nächste). */
export function freieSpalte(k: Kampf, entfernung: number, wunsch: -1 | 0 | 1): -1 | 0 | 1 | null {
  const belegt = new Set(k.monster.filter((m) => !m.tot && m.entfernung === entfernung).map((m) => m.spalte));
  const reihenfolge: (-1 | 0 | 1)[] = wunsch === 0 ? [0, -1, 1] : [wunsch, 0, (-wunsch) as -1 | 1];
  return reihenfolge.find((sp) => !belegt.has(sp)) ?? null;
}

/** Wartende Monster füllen freie Plätze in der hintersten sichtbaren Reihe (`tiefe`, ≤ 3) auf. */
export function nachruecken(k: Kampf, ev: KampfEreignis[]): void {
  for (const m of k.monster) {
    if (m.tot || m.entfernung !== WARTET) continue;
    const sp = freieSpalte(k, k.tiefe, m.spalte);
    if (sp === null) return;
    m.entfernung = k.tiefe;
    m.spalte = sp;
    ev.push({ art: "bewegung", monster: m.nr, entfernung: k.tiefe, spalte: sp });
  }
}

/**
 * Zug eines Monsters: Schlafende schlafen weiter; Nahkämpfer rücken vor, bis Entfernung 1, dann Angriff;
 * Fernangreifer halten Abstand und schießen aus jeder Entfernung.
 */
export function monsterZug(k: Kampf, s: Spielstand, m: KampfMonster, ev: KampfEreignis[]): void {
  if (m.schlaf > 0) {
    m.schlaf--;
    if (m.schlaf === 0) ev.push({ art: "monsterSchlaf", monster: m.nr, schlaeft: false, text: `${monsterName(m, "nom", true)} wacht auf.` });
    return;
  }
  const def = MONSTER[m.def]!;
  if (!def.angriff.fern && m.entfernung > 1) {
    const sp = freieSpalte(k, m.entfernung - 1, m.spalte);
    if (sp !== null) {
      m.entfernung--;
      m.spalte = sp;
      ev.push({ art: "bewegung", monster: m.nr, entfernung: m.entfernung, spalte: sp });
    }
    return;
  }
  const ziele = s.gruppe.map((_, i) => i).filter((i) => istAufrecht(s.gruppe[i]!));
  if (ziele.length === 0) return;
  const i = waehle(k, ziele);
  const h = s.gruppe[i]!;
  // V33: auf Entfernung 1 greifen auch Fernangreifer im Nahkampf an
  const fern = !!def.angriff.fern && m.entfernung > 1;
  const name = monsterName(m, "nom", true);
  const rk = ruestungsklasse(h) + (k.abwehr[i] ? ABWEHR_BONUS : 0);
  if (!chance(k, trefferChance(def.angriff.treffer, rk))) {
    ev.push({ art: "monsterAngriff", monster: m.nr, held: i, fern, treffer: false, schaden: 0, krit: false, text: `${name} verfehlt ${h.name}.` });
    return;
  }
  const krit = chance(k, MONSTER_KRIT);
  const grund = wurf(k, def.angriff.schaden[0], def.angriff.schaden[1]) * k.faktoren.monsterSchaden;
  const schaden = Math.max(1, Math.round(grund * (krit ? 1.5 : 1)));
  const wer = def.endgegner && fern ? `${def.name}s Schattenmagie trifft` : `${name} ${fern ? "schießt auf" : "trifft"}`;
  ev.push({
    art: "monsterAngriff", monster: m.nr, held: i, fern, treffer: true, schaden, krit,
    text: `${krit ? "Autsch! " : ""}${wer} ${h.name}: ${schaden} Schaden.`,
  });
  schadeHeld(s, i, schaden, ev);
  if (!istAufrecht(h)) return;
  const zustand = def.angriff.zustand;
  if (zustand === "gift" && !h.zustaende.includes("vergiftet") && chance(k, GIFT_CHANCE)) {
    h.zustaende.push("vergiftet");
    ev.push({ art: "heldZustand", held: i, zustand: "vergiftet", text: `${h.name} ist vergiftet.` });
  } else if (zustand === "schlaf" && !h.zustaende.includes("schlaeft") && chance(k, SCHLAF_CHANCE)) {
    h.zustaende.push("schlaeft");
    ev.push({ art: "heldZustand", held: i, zustand: "schlaeft", text: `${h.name} schläft ein.` });
  }
}
