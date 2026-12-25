import type { Ereignis, Fund, Held, Karte, Meldung, Spielstand } from "../../typen";
import { chance } from "../rng";
import { aufbrechChance, entdeckChance, entschaerfChance, kannHandeln, knackChance, knackStufe, bruchStufe, maxLp } from "../../regeln/formeln";
import { ZAUBER } from "../../daten/zauber";
import { hatGegenstand, wuerfleBeute } from "../gegenstaende";
import { kannZaubern, zahleZauber } from "../zauber";
import { aktuelleKarte, hatFlag, setzeFlag } from "../spiel";
import { besterHeld, ebeneVon, ereignisId, schadeHeld } from "./ereignisse";
import { truheOffenFlag } from "./bedingung";
import { kantenFlag } from "./karte";

/** Truhe oder verschlossene Tür (aus Folge `truhe` / `tuerZu`). */
export type Verschluss = { art: "truhe" | "tuer"; zelle: string; index: number };
export type OptionId = "oeffnen" | "nehmen" | "schluessel" | "knacken" | "aufbrechen" | "zauber" | "entschaerfen";
/** `held` = wer es tut; `grund` → Knopf gesperrt (z. B. „zu schwer“) */
export type SchlossOption = { id: OptionId; text: string; held?: number; grund?: string };
/** `wer`: V145 gewählter Held (Heldenwahl im Dialog); fehlt → keine Wahl nötig (offene Truhe, leer) */
export type SchlossLage = { text: string[]; optionen: SchlossOption[]; wer?: number };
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

/** V145: Zauber „Öffnen“ schafft Schlösser bis Stufe des Zaubernden + 2 */
export function zauberOeffnetBis(h: Held): number {
  return h.stufe + 2;
}

/**
 * V145: Vorschlag, wer es tut: verschlossen → wer das Schloss am sichersten aufbekommt (Dieb vor Zauber vor Kraft),
 * sonst wer die meisten Lebenspunkte hat (falls eine Falle zuschnappt).
 */
function vorschlag(s: Spielstand, e: Truhe | Tuer, zu: boolean): number {
  const schloss = e.schloss;
  if (zu && schloss !== undefined) {
    const dieb = besterHeld(s, (h) => knackChance(h, schloss), istDieb);
    if (dieb !== null && knackChance(s.gruppe[dieb]!, schloss) > 0) return dieb;
    const zauberer = s.gruppe.findIndex((h) => kannHandeln(h) && h.zauber.includes(ZAUBER_OEFFNEN) && zauberOeffnetBis(h) >= schloss);
    if (zauberer >= 0) return zauberer;
    const starker = besterHeld(s, (h) => aufbrechChance(h, schloss, e.art === "truhe"));
    if (starker !== null) return starker;
  }
  return besterHeld(s, (h) => h.lp / Math.max(1, maxLp(h)) + h.lp / 1000) ?? 0;
}

/**
 * Text & mögliche Handlungen für den Truhen-/Tür-Dialog. V145: `wahl` = wer es tut (Stephan: „ich will aussuchen,
 * wer die Kiste öffnet“); ohne Wahl der Vorschlag. Was der Held nicht kann, kommt als gesperrter Knopf mit Grund.
 */
export function schlossLage(s: Spielstand, v: Verschluss, wahl?: number): SchlossLage {
  const { k, e, id } = hole(s, v);
  const zu = istVerschlossen(s, k, e, v, id);
  const text: string[] = [];
  const optionen: SchlossOption[] = [];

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

  const wer = wahl !== undefined && s.gruppe[wahl] && kannHandeln(s.gruppe[wahl]) ? wahl : vorschlag(s, e, zu);
  const h = s.gruppe[wer]!;
  const zuSchwer = "zu schwer";
  if (zu) {
    if (e.art === "tuer" && e.schluessel && hatGegenstand(s, e.schluessel)) optionen.push({ id: "schluessel", text: "Schlüssel benutzen", held: wer });
    if (e.schloss !== undefined) {
      const schloss = e.schloss;
      if (istDieb(h)) optionen.push({ id: "knacken", text: "Knacken", held: wer, ...(knackChance(h, schloss) > 0 ? {} : { grund: zuSchwer }) });
      if (h.zauber.includes(ZAUBER_OEFFNEN)) {
        const pruef = kannZaubern(s, wer, ZAUBER_OEFFNEN, "erkundung");
        const grund = zauberOeffnetBis(h) < schloss ? zuSchwer : pruef.ok ? undefined : pruef.grund;
        optionen.push({ id: "zauber", text: "Zauber Öffnen", held: wer, ...(grund ? { grund } : {}) });
      }
      optionen.push({ id: "aufbrechen", text: "Aufbrechen", held: wer, ...(aufbrechChance(h, schloss, e.art === "truhe") > 0 ? {} : { grund: zuSchwer }) });
      if (optionen.every((o) => o.grund)) {
        // V145: wann es klappt – Dieb mit jeder Stufe besser, Kraft mit jeder zweiten
        const ab = istDieb(h) ? h.stufe + schloss - knackStufe(h) : e.art === "truhe" ? h.stufe + 2 * (schloss - bruchStufe(h)) : null;
        text.push(`Für ${h.name} ist das Schloss zu schwer.`, ab ? `Ab Stufe ${ab} schafft ${h.name} es.` : "Kommt später wieder!");
      }
    }
  } else if (e.art === "truhe") {
    optionen.push({ id: "oeffnen", text: "Öffnen", held: wer });
  }
  if (falleAktiv(s, e, id) && hatFlag(s, `falleGesehen:${id}`) && istDieb(h)) {
    optionen.push({ id: "entschaerfen", text: "Entschärfen", held: wer });
  }
  return { text, optionen, wer };
}

/** V145: die Falle trifft, wer gerade an der Truhe ist */
function falleSpringt(s: Spielstand, e: Truhe & { falle: NonNullable<Truhe["falle"]> }, id: string, wer: number): Meldung[] {
  setzeFlag(s, `falleWeg:${id}`);
  const h = s.gruppe[wer]!;
  schadeHeld(h, e.falle.schaden);
  return [{ text: `Eine Falle schnappt zu! ${h.name} verliert ${e.falle.schaden} Lebenspunkte.`, ton: "treffer" }];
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
function oeffneTruhe(s: Spielstand, e: Truhe, id: string, meldungen: Meldung[], wer: number): Versuch {
  if (falleAktiv(s, e, id)) meldungen.push(...falleSpringt(s, e, id, wer));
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
  if (opt.grund) return { meldungen, offen: false };
  const wer = opt.held ?? vorschlag(s, e, istVerschlossen(s, k, e, v, id));
  const held = s.gruppe[wer]!;
  /** Schloss offen: Tür ist passierbar, Truhe geht gleich auf (V58) */
  const aufgeschlossen = (text: string, ton: Meldung["ton"]): Versuch => {
    schliesseAuf(s, k, e, v, id);
    meldungen.push({ text, ton });
    return e.art === "truhe" ? oeffneTruhe(s, e, id, meldungen, wer) : { meldungen, offen: true };
  };

  switch (opt.id) {
    case "oeffnen":
      if (e.art !== "truhe" || istVerschlossen(s, k, e, v, id)) return { meldungen, offen: false };
      return oeffneTruhe(s, e, id, meldungen, wer);
    case "nehmen":
      if (e.art !== "truhe" || !hatFlag(s, truheOffenFlag(e)) || hatFlag(s, e.flag)) return { meldungen, offen: false };
      setzeFlag(s, e.flag);
      s.statistik.funde++;
      return { meldungen, offen: true, fund: wuerfleBeute(s, e.inhalt, ebeneVon(k, s.pos)) };
    case "schluessel":
      return aufgeschlossen("Der Schlüssel passt!", "tuer");
    case "knacken": {
      const p = knackChance(held, e.schloss ?? 0);
      if (p > 0 && chance(s, p)) return aufgeschlossen(`Klick! ${held.name} knackt das Schloss.`, "klick");
      meldungen.push({ text: "Das Schloss klemmt. Noch einmal?" });
      if (falleAktiv(s, e, id)) meldungen.push(...falleSpringt(s, e, id, wer));
      return { meldungen, offen: false };
    }
    case "aufbrechen": {
      const p = aufbrechChance(held, e.schloss ?? 0, e.art === "truhe");
      if (!(p > 0 && chance(s, p))) {
        meldungen.push({ text: "Zu fest! Noch einmal versuchen?", ton: "stoss" });
        return { meldungen, offen: false };
      }
      schliesseAuf(s, k, e, v, id);
      if (e.art === "truhe") {
        meldungen.push({ text: `Krach! ${held.name} bricht das Schloss auf.`, ton: "hieb" });
        return oeffneTruhe(s, e, id, meldungen, wer);
      }
      meldungen.push({ text: `Krach! ${held.name} bricht die Tür auf.`, ton: "tuer" });
      return { meldungen, offen: true };
    }
    case "zauber": {
      if (zauberOeffnetBis(held) < (e.schloss ?? 0)) return { meldungen, offen: false };
      const pruef = kannZaubern(s, wer, ZAUBER_OEFFNEN, "erkundung");
      if (!pruef.ok) return { meldungen: [{ text: pruef.grund }], offen: false };
      zahleZauber(s, wer, ZAUBER[ZAUBER_OEFFNEN]!);
      return aufgeschlossen("Das Schloss springt auf!", "zauber-oeffnen");
    }
    case "entschaerfen": {
      if (!falleAktiv(s, e, id)) return { meldungen, offen: false };
      if (chance(s, entschaerfChance(held, e.falle.entdecken))) {
        setzeFlag(s, `falleWeg:${id}`);
        meldungen.push({ text: `${held.name} entschärft die Falle.`, ton: "klick" });
      } else {
        meldungen.push(...falleSpringt(s, e, id, wer));
      }
      return { meldungen, offen: false };
    }
  }
}
