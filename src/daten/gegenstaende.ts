import type { GegenstandDef, Material, Zusatz } from "../typen";

/** Grundtypen (ids der Startausrüstung laut docs/architektur.md). Inhalt setzt Slice Ausrüstung. */
export const GEGENSTAENDE: Record<string, GegenstandDef> = {};
export const MATERIALIEN: Record<string, Material> = {};
export const ZUSAETZE: Record<string, Zusatz> = {};
