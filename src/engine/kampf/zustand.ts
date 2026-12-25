import type { Geschoss, HeldZustand, KampfErgebnis, KampfStart, MonsterDef, MonsterGruppe, Spielstand, TodArt, ZauberEffekt } from "../../typen";
import { MONSTER, MONSTER_GENUS } from "../../daten/monster";
import { SCHWIERIGKEIT, type Faktoren } from "../../regeln/schwierigkeit";
import { dreheZuFreierSeite, freieLaenge, type Drehung } from "./sichtlinie";
import { effektiveWerte } from "../../regeln/formeln";
import { monsterWerte } from "../../regeln/stufen";

/** Wer ist am Zug: Held (Index in s.gruppe) oder Monster (nr im Kampf). */
export type Teilnehmer = { art: "held"; index: number } | { art: "monster"; nr: number };

/** Entfernung „wartet dahinter“: unsichtbar, nicht angreifbar, rückt nach, sobald Reihe 3 frei wird. */
export const WARTET = 4;

export type KampfMonster = {
  nr: number;
  def: string;
  lp: number;
  maxLp: number;
  /** 1–3 sichtbar, WARTET = dahinter */
  entfernung: number;
  spalte: -1 | 0 | 1;
  /** verbleibende Schlaf-Runden */
  schlaf: number;
  tot: boolean;
  /** V126: Stufe, auf der das Monster kämpft (fehlt in alten Spielständen → eigene Stufe) */
  stufe?: number;
};

/** V126: Werte des Monsters auf seiner Kampf-Stufe */
export function werteVon(m: Pick<KampfMonster, "def" | "stufe">): MonsterDef {
  return monsterWerte(m.def, m.stufe);
}

export type Kampf = {
  start: KampfStart;
  /** eigener RNG-Zustand, startet mit start.rng (Reload → identischer Kampf, V11) */
  rng: number;
  faktoren: Faktoren;
  monster: KampfMonster[];
  runde: number;
  reihenfolge: Teilnehmer[];
  zug: number;
  /** Held hat in dieser Runde schon gehandelt */
  fertig: boolean[];
  /** Held wehrt ab bis zu seinem nächsten Zug */
  abwehr: boolean[];
  ergebnis: KampfErgebnis | null;
  /** EP je Held nach Sieg */
  epJeHeld: number;
  /** V52: freier Gang geradeaus (1–3) = weiteste Entfernung, auf der Monster stehen dürfen */
  tiefe: number;
  /** Gruppe hat sich bei Kampfbeginn zur freien Seite gedreht (Blick war auf eine Wand) */
  drehung: Drehung | null;
};

/** Ereignis-Liste je Aktion → UI spielt Meldungen & Effekte der Reihe nach ab (V37: nur Darstellung). */
export type KampfEreignis =
  | { art: "runde"; runde: number }
  | { art: "nahkampf"; held: number; ziel: number; treffer: boolean; schaden: number; krit: boolean; text: string }
  | { art: "schuss"; held: number; ziel: number; geschoss: Geschoss; treffer: boolean; schaden: number; krit: boolean; text: string }
  | { art: "zauber"; held: number; zauber: string; effekt: ZauberEffekt; ziele: number[]; text: string }
  | { art: "zauberTreffer"; ziel: number; schaden: number; text: string }
  | { art: "heldWirkung"; held: number | null; lp?: number; text: string }
  | { art: "monsterAngriff"; monster: number; held: number; fern: boolean; treffer: boolean; schaden: number; krit: boolean; text: string }
  | { art: "bewegung"; monster: number; entfernung: number; spalte: -1 | 0 | 1 }
  | { art: "monsterTod"; monster: number; tod: TodArt; endgegner: boolean; text: string }
  | { art: "monsterSchlaf"; monster: number; schlaeft: boolean; text: string }
  | { art: "heldZustand"; held: number; zustand: HeldZustand | "wach"; text: string }
  | { art: "gift"; held: number; schaden: number; text: string }
  | { art: "abwehr"; held: number; text: string }
  | { art: "benutzt"; held: number; text: string }
  | { art: "flucht"; gelungen: boolean; text: string }
  /** Gruppe geht 1 Feld (V43); Sicht neu zeichnen, Monster-Entfernungen folgen als `bewegung` */
  | { art: "gruppeGeht"; richtung: "vor" | "zurueck"; text: string }
  | { art: "ende"; ergebnis: KampfErgebnis; text: string };

/** Spalten je Anzahl Monster in einer Reihe */
const SPALTEN: Record<number, (-1 | 0 | 1)[]> = { 1: [0], 2: [-1, 1], 3: [-1, 0, 1] };

/**
 * Anzahl ± Schwierigkeit je Begegnung: die größte Gruppe (ohne Endgegner) bekommt ein Monster mehr bzw. weniger,
 * jede Gruppe behält ≥ 1. So wird jede Begegnung gleichmäßig schwerer/leichter, egal wie viele Monster-Arten sie hat.
 */
export function angepassteGruppe(gruppe: MonsterGruppe, faktoren: Faktoren): MonsterGruppe {
  const neu = gruppe.map((e) => ({ ...e }));
  let groesste: { monster: string; anzahl: number } | undefined;
  for (const e of neu) if (!MONSTER[e.monster]?.endgegner && (!groesste || e.anzahl > groesste.anzahl)) groesste = e;
  if (groesste) groesste.anzahl = Math.max(1, groesste.anzahl + faktoren.anzahl);
  return neu;
}

/**
 * Aufstellung: Anzahl laut `angepassteGruppe`, LP × Faktor.
 * V52: Blick auf Wand → Gruppe dreht sich zur freien Seite; Monster nur im freien Gang voraus (`tiefe`).
 * Nahkämpfer vorne, Fernangreifer hinten; je Reihe bis 3, Rest wartet dahinter.
 * ≤ 3 Monster starten auf Entfernung 3, mehr ab Entfernung 2 (jeweils höchstens `tiefe`).
 * Setzt `s.kampf = start` inkl. Schnappschuss von Helden, Edelsteinen, Rucksack & Position (V11).
 */
export function starteKampf(s: Spielstand, start: KampfStart): Kampf {
  // V11: Schnappschuss der Gruppe bei Kampfbeginn; Reload im Kampf → Gruppe wie bei Kampfbeginn
  if (start.helden) s.gruppe = structuredClone(start.helden);
  else start.helden = structuredClone(s.gruppe);
  if (start.edelsteine !== undefined) s.edelsteine = start.edelsteine;
  else start.edelsteine = s.edelsteine;
  if (start.rucksack) s.rucksack = structuredClone(start.rucksack);
  else start.rucksack = structuredClone(s.rucksack);
  if (start.pos) s.pos = { ...start.pos };
  else start.pos = { ...s.pos };
  const drehung = dreheZuFreierSeite(s);
  const tiefe = Math.max(1, freieLaenge(s));
  const faktoren = SCHWIERIGKEIT[s.schwierigkeit];
  const liste: string[] = [];
  for (const e of angepassteGruppe(start.gruppe, faktoren)) {
    if (!MONSTER[e.monster]) throw new Error(`unbekanntes Monster: ${e.monster}`);
    for (let i = 0; i < e.anzahl; i++) liste.push(e.monster);
  }
  const nah = liste.filter((id) => !MONSTER[id]!.angriff.fern);
  const fern = liste.filter((id) => MONSTER[id]!.angriff.fern);
  const sortiert = [...nah, ...fern];

  const ersteReihe = Math.min(tiefe, sortiert.length <= 3 ? 3 : 2);
  const monster: KampfMonster[] = [];
  for (let reiheStart = 0, reihe = ersteReihe; reiheStart < sortiert.length; reiheStart += 3, reihe++) {
    const ids = sortiert.slice(reiheStart, reiheStart + 3);
    const spalten = SPALTEN[ids.length]!;
    ids.forEach((id, j) => {
      const stufe = Math.max(MONSTER[id]!.stufe, start.stufe ?? 0);
      const maxLp = Math.max(1, Math.round(monsterWerte(id, stufe).lp * faktoren.monsterLp));
      monster.push({ nr: monster.length, def: id, lp: maxLp, maxLp, entfernung: reihe <= tiefe ? reihe : WARTET, spalte: spalten[j]!, schlaf: 0, tot: false, stufe });
    });
  }
  s.kampf = start;
  return {
    start, rng: start.rng, faktoren, monster, runde: 0, reihenfolge: [], zug: 0,
    fertig: s.gruppe.map(() => false), abwehr: s.gruppe.map(() => false), ergebnis: null, epJeHeld: 0, tiefe, drehung,
  };
}

/** lebende Monster auf Entfernung 1–3 (angreifbar, im Bild) */
export function sichtbareMonster(k: Kampf): KampfMonster[] {
  return k.monster.filter((m) => !m.tot && m.entfernung <= 3);
}

/**
 * Ziel-Monster: Wunsch, falls lebend & sichtbar & im Bereich, sonst das nächste im Bereich.
 * "nah" = Entfernung 1 (Nahkampf); "fern" = Schießen (V33): nur die vorderste Reihe (hintere sind verdeckt)
 * und nur, wenn sie auf Entfernung 2–3 steht; ohne Bereich jede Entfernung (Zauber).
 */
export function waehleZiel(k: Kampf, wunsch: number | undefined, bereich?: "nah" | "fern"): KampfMonster | undefined {
  const sichtbar = sichtbareMonster(k);
  const vorne = Math.min(...sichtbar.map((m) => m.entfernung));
  const passend = sichtbar.filter((m) =>
    bereich === "nah" ? m.entfernung === 1 : bereich === "fern" ? vorne >= 2 && m.entfernung === vorne : true,
  );
  return passend.find((m) => m.nr === wunsch) ?? [...passend].sort((a, b) => a.entfernung - b.entfernung || Math.abs(a.spalte) - Math.abs(b.spalte))[0];
}

/** „der Kobold“ / „den Kobold“ / „Morvan“ (gross → Satzanfang) */
export function monsterName(m: KampfMonster, fall: "nom" | "akk", gross = false): string {
  const def = MONSTER[m.def]!;
  const g = MONSTER_GENUS[m.def] ?? "m";
  if (g === "name") return def.name;
  const artikel = g === "w" ? "die" : g === "s" ? "das" : fall === "nom" ? "der" : "den";
  // schwache Nomen: „den Koboldschützen“
  const name = g === "m" && fall === "akk" && def.name.endsWith("e") ? `${def.name}n` : def.name;
  return `${gross ? artikel[0]!.toUpperCase() + artikel.slice(1) : artikel} ${name}`;
}

export function heldTempo(s: Spielstand, i: number): number {
  return effektiveWerte(s.gruppe[i]!).tempo;
}
