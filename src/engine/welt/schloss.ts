import type { Ereignis, Fund, Karte, Meldung, Spielstand } from "../../typen";
import { chance } from "../rng";
import { aufbrechChance, entdeckChance, knackChance } from "../../regeln/formeln";
import { ZAUBER } from "../../daten/zauber";
import { hatGegenstand, wuerfleBeute } from "../gegenstaende";
import { kannZaubern, zahleZauber } from "../zauber";
import { aktuelleKarte, hatFlag, setzeFlag } from "../spiel";
import { besterHeld, ebeneVon, ereignisId, schadeAlle } from "./ereignisse";
import { truheOffenFlag } from "./bedingung";
import { kantenFlag } from "./karte";

/** Truhe oder verschlossene Tür (aus Folge `truhe` / `tuerZu`). */
export type Verschluss = { art: "truhe" | "tuer"; zelle: string; index: number };
export type OptionId = "oeffnen" | "nehmen" | "schluessel" | "knacken" | "aufbrechen" | "zauber" | "entschaerfen";
export type SchlossOption = { id: OptionId; text: string; held?: number };
export type SchlossLage = { text: string[]; optionen: SchlossOption[] };
export type Versuch = { meldungen: Meldung[]; offen: boolean; fund?: Fund };

export const ZAUBER_OEFFNEN = "oeffnen";

type Truhe = Extract<Ereignis, { art: "truhe" }>;
type Tuer = Extract<Ereignis, { art: "tuer" }>;

function hole(s: Spielstand, v: Verschluss): { k: Karte; e: Truhe | Tuer; id: string } {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[v.zelle]?.[v.index];
  if (!e || e.art !== v.art) throw new Error(`kein ${v.art}-Ereignis bei ${v.zelle}#${v.index}`);
  return { k, e, id: ereignisId(k, v.zelle, v.index) };
}

function istVerschlossen(s: Spielstand, k: Karte, e: Truhe | Tuer, v: Verschluss, id: string): boolean {
  if (e.art === "truhe") return e.schloss !== undefined && !hatFlag(s, `aufgeschlossen:${id}`);
  const [x, y] = v.zelle.split(",").map(Number) as [number, number];
  return !hatFlag(s, kantenFlag("offen", k.def.id, x, y, e.seite));
}

function falleAktiv(s: Spielstand, e: Truhe | Tuer, id: string): e is Truhe & { falle: NonNullable<Truhe["falle"]> } {
  return e.art === "truhe" && !!e.falle && !hatFlag(s, `falleWeg:${id}`);
}

const istDieb = (h: Spielstand["gruppe"][number]) => h.klasse === "dieb";

/** Beim Öffnen des Dialogs einmal: Bemerkt jemand die Falle der Truhe? */
export function pruefeFalle(s: Spielstand, v: Verschluss): Meldung[] {
  const { e, id } = hole(s, v);
  if (!falleAktiv(s, e, id) || hatFlag(s, `falleGeprueft:${id}`)) return [];
  setzeFlag(s, `falleGeprueft:${id}`);
  const schwer = e.falle.entdecken;
  const finder = besterHeld(s, (h) => entdeckChance(h, schwer));
  if (finder === null || !chance(s, entdeckChance(s.gruppe[finder]!, schwer))) return [];
  setzeFlag(s, `falleGesehen:${id}`);
  return [{ text: `${s.gruppe[finder]!.name} sieht eine Falle an der Truhe!` }];
}

/** Text & mögliche Handlungen für den Truhen-/Tür-Dialog. */
export function schlossLage(s: Spielstand, v: Verschluss): SchlossLage {
  const { k, e, id } = hole(s, v);
  const zu = istVerschlossen(s, k, e, v, id);
  const text: string[] = [];
  const optionen: SchlossOption[] = [];
  const name = (i: number) => s.gruppe[i]!.name;

  if (e.art === "truhe" && hatFlag(s, e.flag)) return { text: ["Die Truhe ist leer."], optionen: [] };
  if (e.art === "truhe" && hatFlag(s, truheOffenFlag(e))) {
    // V58: offen & voll → nur noch herausnehmen
    return { text: ["Die Truhe ist offen.", "Darin liegt etwas!"], optionen: [{ id: "nehmen", text: "Nehmen" }] };
  }
  if (e.art === "truhe") {
    text.push("Hier steht eine Truhe.");
    if (zu) text.push("Sie ist verschlossen.");
    if (falleAktiv(s, e, id) && hatFlag(s, `falleGesehen:${id}`)) text.push("Vorsicht, eine Falle!");
  } else {
    text.push("Die Tür ist verschlossen.");
    if (e.schluessel && !hatGegenstand(s, e.schluessel)) text.push("Ihr braucht einen Schlüssel.");
  }

  if (zu) {
    if (e.art === "tuer" && e.schluessel && hatGegenstand(s, e.schluessel)) optionen.push({ id: "schluessel", text: "Schlüssel benutzen" });
    if (e.schloss !== undefined) {
      const schloss = e.schloss;
      const dieb = besterHeld(s, (h) => knackChance(h, schloss), istDieb);
      if (dieb !== null) optionen.push({ id: "knacken", text: `Knacken (${name(dieb)})`, held: dieb });
      const zauberer = s.gruppe.findIndex((h, i) => h.zauber.includes(ZAUBER_OEFFNEN) && kannZaubern(s, i, ZAUBER_OEFFNEN, "erkundung").ok);
      if (zauberer >= 0) optionen.push({ id: "zauber", text: "Zauber Öffnen", held: zauberer });
      const starker = besterHeld(s, (h) => aufbrechChance(h, schloss));
      if (starker !== null) optionen.push({ id: "aufbrechen", text: `Aufbrechen (${name(starker)})`, held: starker });
    }
  } else if (e.art === "truhe") {
    optionen.push({ id: "oeffnen", text: "Öffnen" });
  }
  if (falleAktiv(s, e, id) && hatFlag(s, `falleGesehen:${id}`)) {
    const schwer = e.falle.entdecken;
    const dieb = besterHeld(s, (h) => knackChance(h, schwer), istDieb);
    if (dieb !== null) optionen.push({ id: "entschaerfen", text: `Entschärfen (${name(dieb)})`, held: dieb });
  }
  return { text, optionen };
}

function falleSpringt(s: Spielstand, e: Truhe & { falle: NonNullable<Truhe["falle"]> }, id: string): Meldung[] {
  setzeFlag(s, `falleWeg:${id}`);
  return [{ text: "Eine Falle schnappt zu!", ton: "stoss" }, ...schadeAlle(s, e.falle.schaden)];
}

function schliesseAuf(s: Spielstand, k: Karte, e: Truhe | Tuer, v: Verschluss, id: string): void {
  if (e.art === "truhe") {
    setzeFlag(s, `aufgeschlossen:${id}`);
    return;
  }
  const [x, y] = v.zelle.split(",").map(Number) as [number, number];
  setzeFlag(s, kantenFlag("offen", k.def.id, x, y, e.seite));
}

/** V122: Anteil leerer Truhen unter den Glückstruhen (nur Zufallsbeute & Gold, kein fester Fund) */
export const LEER_CHANCE = 0.2;

/** V122: Glückstruhe = Inhalt nur aus Beutetabellen und Gold → darf auch mal leer sein (Auftrags-/feste Funde nie) */
export function istGlueckstruhe(e: Truhe): boolean {
  return e.inhalt.length > 0 && e.inhalt.every((b) => "tabelle" in b || "gold" in b);
}

/** V58: Deckel auf (Falle schnappt jetzt zu, falls noch scharf) – Inhalt bleibt drin, bis „Nehmen“; V122: Glückstruhe mal leer. */
function oeffneTruhe(s: Spielstand, e: Truhe, id: string, meldungen: Meldung[]): Versuch {
  if (falleAktiv(s, e, id)) meldungen.push(...falleSpringt(s, e, id));
  setzeFlag(s, truheOffenFlag(e));
  if (istGlueckstruhe(e) && chance(s, LEER_CHANCE)) {
    // V122: leer – gleich als ausgeräumt markieren (Bild „leere Truhe“), kein Fund
    setzeFlag(s, e.flag);
    meldungen.push({ text: "Die Truhe ist leer. Schade!", ton: "truhe" });
    return { meldungen, offen: true };
  }
  meldungen.push({ text: "Die Truhe ist offen!", ton: "truhe" });
  return { meldungen, offen: true };
}

/**
 * Eine Handlung im Truhen-/Tür-Dialog ausführen (V5: Aufbrechen ist bei Schlössern immer möglich, nur der Wurf kann scheitern).
 * `offen`: Tür ist auf, Truhe geöffnet (Dialog schließt) bzw. Inhalt genommen (dann mit `fund`, V58).
 */
export function versuche(s: Spielstand, v: Verschluss, opt: SchlossOption): Versuch {
  const { k, e, id } = hole(s, v);
  const meldungen: Meldung[] = [];
  const held = opt.held !== undefined ? s.gruppe[opt.held]! : undefined;
  /** Schloss offen: Tür ist passierbar, Truhe geht gleich auf (V58) */
  const aufgeschlossen = (text: string, ton: Meldung["ton"]): Versuch => {
    schliesseAuf(s, k, e, v, id);
    meldungen.push({ text, ton });
    return e.art === "truhe" ? oeffneTruhe(s, e, id, meldungen) : { meldungen, offen: true };
  };

  switch (opt.id) {
    case "oeffnen":
      if (e.art !== "truhe" || istVerschlossen(s, k, e, v, id)) return { meldungen, offen: false };
      return oeffneTruhe(s, e, id, meldungen);
    case "nehmen":
      if (e.art !== "truhe" || !hatFlag(s, truheOffenFlag(e)) || hatFlag(s, e.flag)) return { meldungen, offen: false };
      setzeFlag(s, e.flag);
      s.statistik.funde++;
      return { meldungen, offen: true, fund: wuerfleBeute(s, e.inhalt, ebeneVon(k, s.pos)) };
    case "schluessel":
      return aufgeschlossen("Der Schlüssel passt!", "tuer");
    case "knacken": {
      if (chance(s, knackChance(held!, e.schloss ?? 0))) return aufgeschlossen(`Klick! ${held!.name} knackt das Schloss.`, "klick");
      meldungen.push({ text: "Das Schloss klemmt. Noch einmal?" });
      if (falleAktiv(s, e, id)) meldungen.push(...falleSpringt(s, e, id));
      return { meldungen, offen: false };
    }
    case "aufbrechen": {
      if (!chance(s, aufbrechChance(held!, e.schloss ?? 0))) {
        meldungen.push({ text: "Zu fest! Noch einmal versuchen?", ton: "stoss" });
        return { meldungen, offen: false };
      }
      schliesseAuf(s, k, e, v, id);
      if (e.art === "truhe") {
        meldungen.push({ text: `Krach! ${held!.name} bricht das Schloss auf.`, ton: "hieb" });
        return oeffneTruhe(s, e, id, meldungen);
      }
      meldungen.push({ text: `Krach! ${held!.name} bricht die Tür auf.`, ton: "tuer" });
      return { meldungen, offen: true };
    }
    case "zauber": {
      const pruef = kannZaubern(s, opt.held!, ZAUBER_OEFFNEN, "erkundung");
      if (!pruef.ok) return { meldungen: [{ text: pruef.grund }], offen: false };
      zahleZauber(s, opt.held!, ZAUBER[ZAUBER_OEFFNEN]!);
      return aufgeschlossen("Das Schloss springt auf!", "zauber-oeffnen");
    }
    case "entschaerfen": {
      if (!falleAktiv(s, e, id)) return { meldungen, offen: false };
      if (chance(s, knackChance(held!, e.falle.entdecken))) {
        setzeFlag(s, `falleWeg:${id}`);
        meldungen.push({ text: `${held!.name} entschärft die Falle.`, ton: "klick" });
      } else {
        meldungen.push(...falleSpringt(s, e, id));
      }
      return { meldungen, offen: false };
    }
  }
}
