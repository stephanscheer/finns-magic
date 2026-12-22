import type { Wert, ZauberDef } from "../typen";

/** Zauber-Liste (ids laut docs/architektur.md). Arkan = Zauberer, heilig = Kleriker. */
export const ZAUBER: Record<string, ZauberDef> = {
  // ── arkan ──
  funke: {
    id: "funke", name: "Funke", schule: "arkan", stufe: 1, zp: 2, einsatz: "kampf", ziel: "monster", preis: 30,
    text: "Heiße Funken treffen ein Monster.", effekt: "funken",
  },
  licht: {
    id: "licht", name: "Licht", schule: "arkan", stufe: 1, zp: 1, einsatz: "erkundung", ziel: "keins", preis: 30,
    text: "Ein helles Licht macht dunkle Gänge sichtbar.", effekt: "licht",
  },
  schlaf: {
    id: "schlaf", name: "Schlaf", schule: "arkan", stufe: 2, zp: 3, einsatz: "kampf", ziel: "alleMonster", preis: 80,
    text: "Monster schlafen ein. Untote und Golems nicht.", effekt: "schlaf",
  },
  schutzschild: {
    id: "schutzschild", name: "Schutzschild", schule: "arkan", stufe: 2, zp: 3, einsatz: "beide", ziel: "gruppe", preis: 80,
    text: "Ein Schild aus Licht schützt die Gruppe.", effekt: "schild",
  },
  eispfeil: {
    id: "eispfeil", name: "Eispfeil", schule: "arkan", stufe: 3, zp: 4, einsatz: "kampf", ziel: "monster", preis: 150,
    text: "Ein eisiger Pfeil trifft ein Monster hart.", effekt: "eis",
  },
  oeffnen: {
    id: "oeffnen", name: "Öffnen", schule: "arkan", stufe: 3, zp: 3, einsatz: "erkundung", ziel: "keins", preis: 150,
    text: "Öffnet die verschlossene Tür vor der Gruppe.", effekt: "oeffnen",
  },
  blitz: {
    id: "blitz", name: "Blitz", schule: "arkan", stufe: 4, zp: 5, einsatz: "kampf", ziel: "monster", preis: 250,
    text: "Ein Blitz trifft eine ganze Reihe Monster.", effekt: "blitz",
  },
  heimweg: {
    id: "heimweg", name: "Heimweg", schule: "arkan", stufe: 5, zp: 6, einsatz: "erkundung", ziel: "keins", preis: 400,
    text: "Bringt euch in die Stadt. In der Stadt: zurück an den Ort, an dem ihr wart.", effekt: "heimweg",
  },
  feuerball: {
    id: "feuerball", name: "Feuerball", schule: "arkan", stufe: 5, zp: 8, edelsteine: 2, einsatz: "kampf", ziel: "alleMonster", preis: 400,
    text: "Ein Feuerball trifft alle Monster.", effekt: "feuerball",
  },
  // ── heilig ──
  heilen: {
    id: "heilen", name: "Heilen", schule: "heilig", stufe: 1, zp: 2, einsatz: "beide", ziel: "held", preis: 30,
    text: "Heilt einen Helden.", effekt: "heilung",
  },
  segen: {
    id: "segen", name: "Segen", schule: "heilig", stufe: 1, zp: 2, einsatz: "beide", ziel: "gruppe", preis: 30,
    text: "Die Gruppe trifft eine Weile besser.", effekt: "segen",
  },
  entgiften: {
    id: "entgiften", name: "Entgiften", schule: "heilig", stufe: 2, zp: 2, einsatz: "beide", ziel: "held", preis: 80,
    text: "Nimmt das Gift von einem Helden.", effekt: "entgiften",
  },
  aufwecken: {
    id: "aufwecken", name: "Aufwecken", schule: "heilig", stufe: 2, zp: 3, einsatz: "beide", ziel: "gruppe", preis: 80,
    text: "Weckt schlafende und bewusstlose Helden auf.", effekt: "aufwecken",
  },
  sonnenstrahl: {
    id: "sonnenstrahl", name: "Sonnenstrahl", schule: "heilig", stufe: 3, zp: 4, einsatz: "kampf", ziel: "monster", preis: 150,
    text: "Heiliges Licht trifft ein Monster. Untote doppelt.", effekt: "sonnenstrahl",
  },
  gruppenheilung: {
    id: "gruppenheilung", name: "Gruppenheilung", schule: "heilig", stufe: 4, zp: 6, einsatz: "beide", ziel: "gruppe", preis: 250,
    text: "Heilt alle Helden ein Stück.", effekt: "heilung",
  },
  erwecken: {
    id: "erwecken", name: "Erwecken", schule: "heilig", stufe: 5, zp: 10, edelsteine: 3, einsatz: "beide", ziel: "held", preis: 400,
    text: "Holt einen toten Helden ins Leben zurück.", effekt: "erwecken",
  },
};

/** Stärke der Zauber: Schaden/Heilung = Wurf + Stufe des Zaubernden; Boni gelten `schritte` lang. */
export type ZauberWirkung = {
  schaden?: [number, number];
  heilung?: [number, number];
  bonus?: { wert: Wert | "ruestung" | "treffer"; bonus: number; schritte: number };
  /** Schlaf: Dauer in Runden */
  runden?: [number, number];
};
export const ZAUBER_WIRKUNG: Record<string, ZauberWirkung> = {
  funke: { schaden: [3, 6] },
  schlaf: { runden: [2, 3] },
  schutzschild: { bonus: { wert: "ruestung", bonus: 3, schritte: 40 } },
  eispfeil: { schaden: [7, 13] },
  blitz: { schaden: [7, 14] },
  feuerball: { schaden: [7, 13] },
  heilen: { heilung: [6, 10] },
  segen: { bonus: { wert: "treffer", bonus: 2, schritte: 40 } },
  sonnenstrahl: { schaden: [8, 14] },
  gruppenheilung: { heilung: [5, 9] },
};

/** Schritte, die der Licht-Zauber anhält */
export const LICHT_SCHRITTE = 80;
