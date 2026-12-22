import type { Schwierigkeit, Spielstand } from "../typen";
import { KARTE, KARTEN, type Karte, type KartenEffekt, type Rohstoff } from "../daten/karten";
import { chance, waehle, zufall } from "./rng";

/**
 * V85: Turmduell im Gasthaus (Arcomage-Art, eigene Karten). Pur & DOM-frei, eigener Seed-Zustand (V1).
 * Seite 0 = Gruppe, 1 = Wirtin Rosi. Zug: Produktion → 1 Karte spielen ODER abwerfen → nachziehen → Gegner.
 * Sieg: eigener Turm ≥ `TURM_ZIEL` oder Turm des Gegners auf 0.
 */
export const TURM_ZIEL = 50;
export const HAND = 5;
export const ROHSTOFFE: Rohstoff[] = ["steine", "edelsteine", "tiere"];
/** Schritte bis zum nächsten Spiel (eine Rast hebt die Sperre sofort auf) */
export const KARTEN_PAUSE = 50;
export const KARTEN_GOLD = 50;

export type DuellSeite = {
  turm: number;
  mauer: number;
  vorrat: Record<Rohstoff, number>;
  werk: Record<Rohstoff, number>;
  hand: string[];
};

export type Duell = {
  rng: number;
  seiten: [DuellSeite, DuellSeite];
  dran: 0 | 1;
  /** zuletzt gespielte/abgeworfene Karte (Anzeige in der Mitte) */
  letzte: { seite: 0 | 1; karte: string; abgeworfen: boolean } | null;
  sieger: 0 | 1 | null;
  /** Züge beider Seiten zusammen */
  zuege: number;
};

export type DuellAktion = { art: "spielen" | "abwerfen"; index: number };

/** Start von Turm & Mauer: die Gruppe immer 20/8, Rosi je Schwierigkeit schwächer (Kinder sollen oft gewinnen). */
const START: Record<Schwierigkeit, { turm: number; mauer: number }> = {
  leicht: { turm: 12, mauer: 2 },
  normal: { turm: 16, mauer: 5 },
  schwer: { turm: 20, mauer: 8 },
};

function startSeite(d: Duell, start: { turm: number; mauer: number }): DuellSeite {
  const s: DuellSeite = {
    turm: start.turm,
    mauer: start.mauer,
    vorrat: { steine: 5, edelsteine: 5, tiere: 5 },
    werk: { steine: 2, edelsteine: 2, tiere: 2 },
    hand: [],
  };
  for (let i = 0; i < HAND; i++) s.hand.push(ziehe(d));
  return s;
}

function ziehe(d: Duell): string {
  return waehle(d, KARTEN).id;
}

function produziere(s: DuellSeite): void {
  for (const r of ROHSTOFFE) s.vorrat[r] += s.werk[r];
}

/** Neues Duell; die Gruppe beginnt (Produktion schon gutgeschrieben). */
export function neuesDuell(seed: number, sw: Schwierigkeit): Duell {
  const d = { rng: seed, dran: 0, letzte: null, sieger: null, zuege: 0 } as unknown as Duell;
  d.seiten = [startSeite(d, START.schwer), startSeite(d, START[sw])];
  produziere(d.seiten[0]);
  return d;
}

export function karteVon(id: string): Karte {
  const k = KARTE[id];
  if (!k) throw new Error(`unbekannte Karte: ${id}`);
  return k;
}

export function bezahlbar(s: DuellSeite, id: string): boolean {
  const k = karteVon(id);
  return s.vorrat[k.farbe] >= k.kosten;
}

/** Schaden: erst Mauer, Rest Turm (nie unter 0). */
function treffe(ziel: DuellSeite, schaden: number): void {
  const anMauer = Math.min(ziel.mauer, schaden);
  ziel.mauer -= anMauer;
  ziel.turm = Math.max(0, ziel.turm - (schaden - anMauer));
}

function wende(e: KartenEffekt, ich: DuellSeite, gegner: DuellSeite): void {
  if (e.turm) ich.turm = Math.max(0, ich.turm + e.turm);
  if (e.mauer) ich.mauer = Math.max(0, ich.mauer + e.mauer);
  for (const r of ROHSTOFFE) {
    ich.werk[r] = Math.max(1, ich.werk[r] + (e.werk?.[r] ?? 0));
    ich.vorrat[r] = Math.max(0, ich.vorrat[r] + (e.vorrat?.[r] ?? 0));
    gegner.vorrat[r] = Math.max(0, gegner.vorrat[r] + (e.gegnerVorrat?.[r] ?? 0));
  }
  if (e.gegnerMauer) gegner.mauer = Math.max(0, gegner.mauer + e.gegnerMauer);
  if (e.schaden) treffe(gegner, e.schaden);
  if (e.turmSchaden) gegner.turm = Math.max(0, gegner.turm - e.turmSchaden);
}

function pruefeSieg(d: Duell): void {
  const [a, b] = d.seiten;
  const ich = d.dran;
  const du = (1 - ich) as 0 | 1;
  if (d.seiten[ich].turm >= TURM_ZIEL || d.seiten[du].turm <= 0) d.sieger = ich;
  else if (d.seiten[du].turm >= TURM_ZIEL || d.seiten[ich].turm <= 0) d.sieger = du;
  else if (a.turm <= 0 && b.turm <= 0) d.sieger = ich;
}

/** Zug der Seite `d.dran`: Karte spielen (nur bezahlbar) oder abwerfen; nachziehen; Gegner bekommt seine Produktion. */
export function zug(d: Duell, a: DuellAktion): void {
  if (d.sieger !== null) throw new Error("Duell ist vorbei");
  const ich = d.seiten[d.dran];
  const gegner = d.seiten[1 - d.dran]!;
  const id = ich.hand[a.index];
  if (id === undefined) throw new Error(`keine Karte an Stelle ${a.index}`);
  const k = karteVon(id);
  if (a.art === "spielen") {
    if (!bezahlbar(ich, id)) throw new Error(`${k.name} ist zu teuer`);
    ich.vorrat[k.farbe] -= k.kosten;
    wende(k.effekt, ich, gegner);
  }
  ich.hand.splice(a.index, 1, ziehe(d));
  d.letzte = { seite: d.dran, karte: id, abgeworfen: a.art === "abwerfen" };
  d.zuege++;
  pruefeSieg(d);
  if (d.sieger !== null) return;
  d.dran = (1 - d.dran) as 0 | 1;
  produziere(d.seiten[d.dran]);
}

/** Stellungs-Bewertung für `seite` (Wirtin): Turm (nahe am Ziel mehr wert), Turm + Mauer als Schutz, Produktion früh, Vorrat. */
function bewertung(d: Duell, seite: 0 | 1): number {
  if (d.sieger === seite) return 1e6;
  if (d.sieger !== null) return -1e6;
  const ich = d.seiten[seite];
  const du = d.seiten[1 - seite]!;
  const prod = (s: DuellSeite) => ROHSTOFFE.reduce((a, r) => a + s.werk[r], 0);
  const vorrat = (s: DuellSeite) => ROHSTOFFE.reduce((a, r) => a + Math.min(s.vorrat[r], 15), 0);
  const turm = (t: number) => t + Math.max(0, t - (TURM_ZIEL - 15)) * 0.5;
  const schutz = (s: DuellSeite) => s.turm + s.mauer * 0.8;
  return (
    turm(ich.turm) - turm(du.turm) * 1.2 + (schutz(ich) - schutz(du)) * 0.5
    + (prod(ich) - prod(du)) * 6 * Math.max(0.2, 1 - d.zuege / 40)
    + (vorrat(ich) - vorrat(du)) * 0.2
    - (du.turm < 15 ? du.turm * 0.5 : 0)
  );
}

/** Zufällige statt der besten Wahl: leicht oft, normal manchmal, schwer nie. */
const ZUFALL: Record<Schwierigkeit, number> = { leicht: 0.5, normal: 0.25, schwer: 0 };

/** Wirtin Rosi: probiert jede Karte (spielen | abwerfen) auf einer Kopie und nimmt die beste Stellung; je Schwierigkeit mit Zufall. */
export function kiAktion(d: Duell, sw: Schwierigkeit): DuellAktion {
  const seite = d.dran;
  const hand = d.seiten[seite].hand;
  const spielbar = hand.map((id, i) => ({ id, i })).filter(({ id }) => bezahlbar(d.seiten[seite], id));
  if (spielbar.length && chance(d, ZUFALL[sw])) return { art: "spielen", index: waehle(d, spielbar).i };
  let beste: { a: DuellAktion; w: number } | null = null;
  hand.forEach((id, i) => {
    for (const art of ["spielen", "abwerfen"] as const) {
      if (art === "spielen" && !bezahlbar(d.seiten[seite], id)) continue;
      const a: DuellAktion = { art, index: i };
      const probe = structuredClone(d);
      zug(probe, a);
      const w = bewertung(probe, seite) - (art === "abwerfen" ? 0.5 : 0);
      if (!beste || w > beste.w) beste = { a, w };
    }
  });
  return beste!.a;
}

// ── Anbindung an den Spielstand ──────────────────────────────────────────

/** Schritte bis zum nächsten Spiel; 0 = frei */
export function kartenPause(s: Spielstand): number {
  return Math.max(0, s.kartenPause ?? 0);
}

/** Spiel beginnt: Sperre setzt sofort (Abbrechen/Neuladen zählt als gespielt). */
export function starteDuell(s: Spielstand): Duell {
  if (kartenPause(s) > 0) throw new Error("Turmduell noch gesperrt");
  s.kartenPause = KARTEN_PAUSE;
  return neuesDuell(Math.floor(zufall(s) * 0xffffffff) | 0, s.schwierigkeit);
}

/** Sieg → Gold; gibt das gewonnene Gold zurück. */
export function duellEnde(s: Spielstand, d: Duell): number {
  if (d.sieger !== 0) return 0;
  s.gold += KARTEN_GOLD;
  return KARTEN_GOLD;
}
