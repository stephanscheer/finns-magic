import type { Beute, Fund, Gegenstand, GegenstandDef, Held, Platz, Spielstand, Werte } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

export type GegenstandWerte = { def: GegenstandDef; name: string; schaden?: [number, number]; ruestung?: number; boni: Partial<Werte>; preis: number };
export function gegenstandWerte(_g: Gegenstand): GegenstandWerte { return nichtUmgesetzt("gegenstandWerte"); }
export function gegenstandName(_g: Gegenstand): string { return nichtUmgesetzt("gegenstandName"); }
/** Summe aller angelegten Gegenstände (Werte-Boni & Rüstung). Darf effektiveWerte NICHT aufrufen. */
export function ausruestungsBoni(_h: Held): { werte: Partial<Werte>; ruestung: number } { return nichtUmgesetzt("ausruestungsBoni"); }
/** V18: Klasse, braucht (Werte inkl. Boni der übrigen Ausrüstung, Stufe), Zweihand ⊥ Schild. */
export function kannAnlegen(_h: Held, _g: Gegenstand): { ok: true } | { ok: false; grund: string } { return nichtUmgesetzt("kannAnlegen"); }
export function lege(_h: Held, _inventarIndex: number): { ok: true } | { ok: false; grund: string } { return nichtUmgesetzt("lege"); }
export function legeAb(_h: Held, _platz: Platz): boolean { return nichtUmgesetzt("legeAb"); }
/** V32: Wurf nur über Seed-RNG im Spielstand; `ebene` begrenzt Seltenheit. */
export function wuerfleBeute(_s: Spielstand, _beute: Beute[], _ebene: number): Fund { return nichtUmgesetzt("wuerfleBeute"); }
/** V20: Inventar ≤ 12 → false wenn voll */
export function nimmAuf(_s: Spielstand, _held: number, _g: Gegenstand): boolean { return nichtUmgesetzt("nimmAuf"); }
