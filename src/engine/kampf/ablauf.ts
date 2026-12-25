import type { Spielstand } from "../../typen";
import { istAufrecht, kannHandeln, maxLp } from "../../regeln/formeln";
import { zauberSchule } from "../../regeln/klassen";
import { chance, zufall } from "../rng";
import { setzeFlag } from "../spiel";
import { entferneZustand, fernZauberVon } from "../zauber";
import {
  benutzbarImKampf, benutzen, kannSchiessen, nahkampf, schuss, zauberGrund, zaubern, type HeldAktion,
} from "./aktionen";
import { gehe, gehGrund } from "./gehen";
import { monsterZug, nachruecken } from "./monsterzug";
import { heldTempo, sichtbareMonster, waehleZiel, werteVon, type Kampf, type KampfEreignis, type Teilnehmer } from "./zustand";

/** Schadenszauber des Schnellkampfs, stärkster zuerst */
const GIFT_SCHADEN = 1;
const AUFWACH_CHANCE = 0.5;

/**
 * Neue Runde: Gift (nie unter 1 LP), Schlafende wachen evtl. auf, Wartende rücken nach.
 * Reihenfolge: leicht & normal fest (V84: Helden der Reihe nach, dann Monster, 2. Zug des Endgegners zuletzt);
 * schwer nach Tempo (V29: Gleichstand → Held vor Monster, dann Seed). Endgegner handelt 2× je Runde.
 */
function neueRunde(k: Kampf, s: Spielstand, ev: KampfEreignis[]): void {
  k.runde++;
  ev.push({ art: "runde", runde: k.runde });
  s.gruppe.forEach((h, i) => {
    if (!istAufrecht(h)) return;
    if (h.zustaende.includes("vergiftet") && h.lp > GIFT_SCHADEN) {
      h.lp -= GIFT_SCHADEN;
      ev.push({ art: "gift", held: i, schaden: GIFT_SCHADEN, text: `Das Gift tut ${h.name} weh.` });
    }
    if (h.zustaende.includes("schlaeft") && chance(k, AUFWACH_CHANCE)) {
      entferneZustand(h, "schlaeft");
      ev.push({ art: "heldZustand", held: i, zustand: "wach", text: `${h.name} wacht auf.` });
    }
  });
  nachruecken(k, ev);
  k.zug = 0;
  k.fertig = s.gruppe.map(() => false);

  if (!k.faktoren.tempoReihenfolge) {
    const helden: Teilnehmer[] = s.gruppe.flatMap((h, i) => (kannHandeln(h) ? [{ art: "held" as const, index: i }] : []));
    const monster = sichtbareMonster(k);
    const zweiterZug = monster.filter((m) => werteVon(m).endgegner);
    k.reihenfolge = [...helden, ...[...monster, ...zweiterZug].map((m): Teilnehmer => ({ art: "monster", nr: m.nr }))];
    return;
  }
  type Eintrag = { t: Teilnehmer; tempo: number; typ: number; los: number };
  const liste: Eintrag[] = [];
  s.gruppe.forEach((h, i) => {
    if (kannHandeln(h)) liste.push({ t: { art: "held", index: i }, tempo: heldTempo(s, i), typ: 0, los: zufall(k) });
  });
  for (const m of sichtbareMonster(k)) {
    const def = werteVon(m);
    liste.push({ t: { art: "monster", nr: m.nr }, tempo: def.tempo, typ: 1, los: zufall(k) });
    if (def.endgegner) liste.push({ t: { art: "monster", nr: m.nr }, tempo: Math.floor(def.tempo / 2), typ: 1, los: zufall(k) });
  }
  liste.sort((a, b) => b.tempo - a.tempo || a.typ - b.typ || a.los - b.los);
  k.reihenfolge = liste.map((e) => e.t);
}

/** Held, der gerade entscheiden muss; null = Kampf vorbei oder (intern) kein Held dran. */
export function aktiverHeld(k: Kampf, s: Spielstand): number | null {
  if (k.ergebnis) return null;
  const t = k.reihenfolge[k.zug];
  if (!t || t.art !== "held") return null;
  return !k.fertig[t.index] && kannHandeln(s.gruppe[t.index]!) ? t.index : null;
}

function pruefeEnde(k: Kampf, s: Spielstand, ev: KampfEreignis[]): void {
  if (k.ergebnis) return;
  if (k.monster.every((m) => m.tot)) beende(k, s, "sieg", ev);
  else if (!s.gruppe.some(istAufrecht)) beende(k, s, "niederlage", ev);
}

/**
 * Kampfende: Sieg → EP gleichmäßig an alle nicht toten Helden, Flag setzen, Statistik.
 * Immer: Schlafende wachen auf, RNG zurück in den Spielstand, `s.kampf` weg (V11).
 */
function beende(k: Kampf, s: Spielstand, ergebnis: Kampf["ergebnis"] & string, ev: KampfEreignis[]): void {
  k.ergebnis = ergebnis;
  s.statistik.kaempfe++;
  let text = ergebnis === "flucht" ? "Ihr seid entkommen." : "Die Gruppe ist besiegt.";
  if (ergebnis === "sieg") {
    const ep = k.monster.reduce((summe, m) => summe + werteVon(m).ep, 0);
    const empfaenger = s.gruppe.filter((h) => !h.zustaende.includes("tot"));
    k.epJeHeld = Math.floor(ep / Math.max(1, empfaenger.length));
    for (const h of empfaenger) h.ep += k.epJeHeld;
    if (k.start.flag) setzeFlag(s, k.start.flag);
    s.statistik.siege++;
    text = `Sieg! Jeder bekommt ${k.epJeHeld} Erfahrung.`;
  }
  for (const h of s.gruppe) entferneZustand(h, "schlaeft");
  k.abwehr = s.gruppe.map(() => false);
  s.rng = k.rng;
  s.kampf = undefined;
  ev.push({ art: "ende", ergebnis, text });
}

/** Spielt Monster-Züge (und neue Runden) ab, bis ein Held entscheiden muss oder der Kampf endet. */
export function weiter(k: Kampf, s: Spielstand): KampfEreignis[] {
  const ev: KampfEreignis[] = [];
  pruefeEnde(k, s, ev);
  while (!k.ergebnis) {
    const t = k.reihenfolge[k.zug];
    if (!t) {
      neueRunde(k, s, ev);
      continue;
    }
    if (t.art === "held") {
      if (aktiverHeld(k, s) !== null) {
        k.abwehr[t.index] = false;
        return ev;
      }
      k.zug++;
      continue;
    }
    const m = k.monster[t.nr]!;
    if (!m.tot && m.entfernung <= 3) monsterZug(k, s, m, ev);
    k.zug++;
    pruefeEnde(k, s, ev);
  }
  return ev;
}

export type AktionPruefung = { ok: true } | { ok: false; grund: string };

/** Für die Knöpfe: geht diese Aktion für den aktiven Helden gerade? (V33: Angreifen nur bei Monster auf Entfernung 1) */
export function kannAktion(k: Kampf, s: Spielstand, art: HeldAktion["art"] | "schnell"): AktionPruefung {
  const i = aktiverHeld(k, s);
  if (i === null) return { ok: false, grund: "Gerade ist niemand dran." };
  const h = s.gruppe[i]!;
  switch (art) {
    case "angreifen":
      return waehleZiel(k, undefined, "nah") ? { ok: true } : { ok: false, grund: "Kein Monster nah genug." };
    case "schiessen": {
      // V147: Fernangriff geht, sobald einer schießen oder zaubern kann
      const reihe = nochDran(k, s, i);
      if (reihe.some((j) => fernZauberBereit(k, s, j))) return { ok: true };
      if (!reihe.some((j) => kannSchiessen(s, j))) return { ok: false, grund: "Niemand kann aus der Ferne angreifen." };
      return waehleZiel(k, undefined, "fern") ? { ok: true } : { ok: false, grund: "Zu nah zum Schießen." };
    }
    case "zaubern":
      return zauberSchule(h.klasse) && h.zauber.length > 0 ? { ok: true } : { ok: false, grund: `${h.name} kann nicht zaubern.` };
    case "benutzen":
      return s.rucksack.some((g) => benutzbarImKampf(g.def)) ? { ok: true } : { ok: false, grund: "Nichts zum Benutzen." };
    case "fliehen":
      return k.start.endgegner || k.monster.some((m) => !m.tot && werteVon(m).endgegner)
        ? { ok: false, grund: "Vor Morvan gibt es keine Flucht!" }
        : { ok: true };
    case "vorgehen":
    case "zurueckweichen": {
      const grund = gehGrund(k, s, art === "vorgehen" ? "vor" : "zurueck");
      return grund ? { ok: false, grund } : { ok: true };
    }
    case "abwehren":
    case "schnell":
      return { ok: true };
  }
}

/** Aktiver Held + alle, die in dieser Runde noch dran kommen (und handeln können). */
function nochDran(k: Kampf, s: Spielstand, aktiv: number): number[] {
  const spaeter = k.reihenfolge.slice(k.zug).flatMap((t) => (t.art === "held" ? [t.index] : []));
  return [aktiv, ...spaeter.filter((i) => i !== aktiv)].filter((i) => !k.fertig[i] && kannHandeln(s.gruppe[i]!));
}

/** V147: Fernangriffs-Zauber des Helden, wenn er ihn gerade wirken kann */
function fernZauberBereit(k: Kampf, s: Spielstand, i: number): string | null {
  const z = fernZauberVon(s.gruppe[i]!);
  return z && !zauberGrund(k, s, i, z) ? z : null;
}

/**
 * V147: Fernangriff der Gruppe (Stephan: „etwas wie alle Fernangriff“) – alle, die in dieser Runde noch dran sind:
 * Schützen schießen (Salve), Zauberer wirken ihren Fernangriffs-Zauber (Zauberbuch), wer beides nicht kann, schlägt
 * zu (Monster nah) oder wehrt ab. Gibt false, wenn niemand aus der Ferne angreifen kann.
 */
function fernangriff(k: Kampf, s: Spielstand, aktiv: number, zielWahl: number | undefined, ev: KampfEreignis[]): boolean {
  const reihe = nochDran(k, s, aktiv);
  const zauberer = reihe.flatMap((j) => {
    const z = fernZauberBereit(k, s, j);
    return z ? [{ j, z }] : [];
  });
  const schuetzen = reihe.filter((j) => !zauberer.some((x) => x.j === j) && kannSchiessen(s, j));
  if (!zauberer.length && !(schuetzen.length && waehleZiel(k, zielWahl, "fern"))) return false;
  const getan = new Set<number>();
  for (const j of schuetzen) {
    const ziel = waehleZiel(k, zielWahl, "fern");
    if (!ziel) break;
    schuss(k, s, j, ziel, ev);
    getan.add(j);
  }
  for (const { j, z } of zauberer) {
    const ziel = waehleZiel(k, zielWahl);
    if (!ziel) break;
    if (zaubern(k, s, j, { art: "zaubern", zauber: z, ziel: ziel.nr }, ev)) getan.add(j);
  }
  for (const j of reihe) {
    if (getan.has(j) || !waehleZiel(k, zielWahl)) continue;
    const nah = waehleZiel(k, zielWahl, "nah");
    if (nah) nahkampf(k, s, j, nah, ev);
    else {
      k.abwehr[j] = true;
      ev.push({ art: "abwehr", held: j, text: `${s.gruppe[j]!.name} wehrt ab.` });
    }
    getan.add(j);
  }
  for (const j of getan) k.fertig[j] = true;
  return true;
}

/** Flucht-Chance: Tempo der Gruppe gegen Tempo der Monster */
export function fluchtChance(k: Kampf, s: Spielstand): number {
  const helden = s.gruppe.map((_, i) => i).filter((i) => istAufrecht(s.gruppe[i]!));
  const monster = sichtbareMonster(k);
  const ht = helden.reduce((a, i) => a + heldTempo(s, i), 0) / Math.max(1, helden.length);
  const mt = monster.reduce((a, m) => a + werteVon(m).tempo, 0) / Math.max(1, monster.length);
  return Math.min(0.9, Math.max(0.25, 0.55 + 0.04 * (ht - mt)));
}

/**
 * Führt die Aktion des aktiven Helden aus und spielt danach weiter bis zum nächsten Helden.
 * Nicht mögliche Aktion → keine Ereignisse, der Held bleibt am Zug.
 */
export function handle(k: Kampf, s: Spielstand, a: HeldAktion): KampfEreignis[] {
  const i = aktiverHeld(k, s);
  if (i === null) return [];
  const h = s.gruppe[i]!;
  const ev: KampfEreignis[] = [];
  let gehandelt = true;
  switch (a.art) {
    case "angreifen": {
      const ziel = waehleZiel(k, a.ziel, "nah");
      if (!ziel) return [];
      nahkampf(k, s, i, ziel, ev);
      break;
    }
    case "schiessen": {
      // V33: nur auf Entfernung 2–3; gewähltes Ziel zu nah → nächstes Ziel in 2–3
      if (a.allein) {
        const ziel = waehleZiel(k, a.ziel, "fern");
        if (!kannSchiessen(s, i) || !ziel) return [];
        schuss(k, s, i, ziel, ev);
      } else if (!fernangriff(k, s, i, a.ziel, ev)) return [];
      gehandelt = k.fertig[i] || !!a.allein;
      break;
    }
    case "zaubern":
      if (!zaubern(k, s, i, a, ev)) return [];
      break;
    case "benutzen":
      if (!benutzen(k, s, i, a, ev)) return [];
      break;
    case "vorgehen":
    case "zurueckweichen": {
      const r = a.art === "vorgehen" ? "vor" : "zurueck";
      if (gehGrund(k, s, r)) return [];
      gehe(k, s, r, ev);
      break;
    }
    case "abwehren":
      k.abwehr[i] = true;
      ev.push({ art: "abwehr", held: i, text: `${h.name} wehrt ab.` });
      break;
    case "fliehen": {
      if (!kannAktion(k, s, "fliehen").ok) return [];
      const gelungen = chance(k, fluchtChance(k, s));
      ev.push({ art: "flucht", gelungen, text: gelungen ? "Die Flucht gelingt!" : "Die Flucht klappt nicht." });
      if (gelungen) {
        beende(k, s, "flucht", ev);
        return ev;
      }
      break;
    }
  }
  if (gehandelt) {
    k.fertig[i] = true;
    k.zug++;
  }
  pruefeEnde(k, s, ev);
  ev.push(...weiter(k, s));
  return ev;
}

/** Unter diesem LP-Anteil heilt der Schnellkampf einen Helden */
const HEIL_SCHWELLE = 0.4;

/**
 * Standardaktion wie ein vernünftiger Spieler (Schnellkampf):
 * Heiler heilt den schwächsten Helden unter 40 % LP, Zauberer wirft seinen Fernangriffs-Zauber (V147, jede Entfernung),
 * sonst Monster auf Entfernung 1 → Angreifen, sonst Schießen auf Entfernung 2–3 (allein), sonst Abwehren.
 */
export function standardAktion(k: Kampf, s: Spielstand, i: number, ziel?: number): HeldAktion {
  const h = s.gruppe[i]!;
  if (h.zauber.includes("heilen")) {
    const schwach = s.gruppe
      .map((x, j) => ({ j, anteil: x.lp / maxLp(x), tot: x.zustaende.includes("tot") }))
      .filter((x) => !x.tot && x.anteil < HEIL_SCHWELLE)
      .sort((a, b) => a.anteil - b.anteil)[0];
    if (schwach && !zauberGrund(k, s, i, "heilen", schwach.j)) return { art: "zaubern", zauber: "heilen", zielHeld: schwach.j };
  }
  const zielMonster = waehleZiel(k, ziel);
  if (zielMonster) {
    // V147: derselbe Zauber wie beim Fernangriff (im Zauberbuch gewählt)
    const id = fernZauberBereit(k, s, i);
    if (id) return { art: "zaubern", zauber: id, ziel: zielMonster.nr };
  }
  const nah = waehleZiel(k, ziel, "nah");
  if (nah) return { art: "angreifen", ziel: nah.nr };
  if (kannSchiessen(s, i) && waehleZiel(k, ziel, "fern")) return { art: "schiessen", ziel, allein: true };
  return { art: "abwehren" };
}

/** Schnellkampf: Standardaktion ∀ Helden für den Rest der Runde (Monster handeln dazwischen). */
export function schnellkampf(k: Kampf, s: Spielstand, ziel?: number): KampfEreignis[] {
  const ev: KampfEreignis[] = [];
  const runde = k.runde;
  for (let i = aktiverHeld(k, s); i !== null && k.runde === runde; i = aktiverHeld(k, s)) {
    ev.push(...handle(k, s, standardAktion(k, s, i, ziel)));
  }
  return ev;
}
