/** Kampf-Engine (pur, DOM-frei, V1): Aufstellung, Initiative, Aktionen, Monster-KI, Ende. */
export { starteKampf, sichtbareMonster, waehleZiel, monsterName, WARTET } from "./zustand";
export type { Kampf, KampfEreignis, KampfMonster, Teilnehmer } from "./zustand";
export { aktiverHeld, weiter, handle, kannAktion, schuetzen, fluchtChance, standardAktion, schnellkampf } from "./ablauf";
export type { AktionPruefung } from "./ablauf";
export { benutzbarImKampf, benutzenGrund, zauberGrund, kannSchiessen, ABWEHR_BONUS } from "./aktionen";
export type { HeldAktion } from "./aktionen";
export { gehGrund, type Gehrichtung } from "./gehen";
export { freieLaenge, type Drehung } from "./sichtlinie";
