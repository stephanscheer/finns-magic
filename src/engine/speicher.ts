import type { Einstellungen, HeldId, Spielstand } from "../typen";
import { STANDARD_NAMEN } from "../regeln/helden";
import { rettePosition } from "./spiel";
import { FAEHIGKEITEN, ortVon } from "./welt/aussen";
import { stapeleRucksack } from "./gegenstaende";

/** Teilmenge von Storage; im RAM-Fallback eine Map (V13). */
export type Ablage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Platz = 1 | 2 | 3;
export type Ladeergebnis = { stand: Spielstand } | { fehler: "unlesbar" } | null;
/** Kurzinfo für den Startbildschirm */
export type PlatzInfo = { stufe: number; ort: string; spielzeitSek: number; beendet: boolean } | { fehler: "unlesbar" } | null;

export const STANDARD_EINSTELLUNGEN: Einstellungen = {
  schriftGroesse: "normal",
  vorlesen: true,
  effekte: "voll",
  kampfTempo: "schnell",
  vorlesePreis: 2,
  ton: true,
  lautstaerke: 0.7,
  musik: true,
  tastenhilfe: true,
  silbenFarben: true,
};

/** Standardnamen bis 2026-12-22; alte Stände bekommen die neuen, einfacheren (V56) – eigene Namen bleiben. */
const ALTE_STANDARD_NAMEN: Record<HeldId, string> = { torvik: "Torvik", lysa: "Lysa", hagen: "Hagen", mira: "Mira" };

export const PLAETZE: readonly Platz[] = [1, 2, 3];
const EINSTELLUNGEN_SCHLUESSEL = "finns-magic.settings.v1";
export function spielSchluessel(platz: Platz): string {
  return `finns-magic.save.${platz}.v1`;
}

function istObjekt(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/**
 * V41: Stände vor dem gemeinsamen Rucksack hatten `Held.inventar` → alles in `rucksack` übernehmen
 * (auch über RUCKSACK_PLAETZE hinaus, ⊥ Gegenstand verloren) und die alten Felder entfernen.
 */
function uebernimmInventare(x: Record<string, unknown>): void {
  if (!Array.isArray(x.gruppe)) return;
  const alt = x.gruppe.flatMap((h) => (istObjekt(h) && Array.isArray(h.inventar) ? (h.inventar as unknown[]) : []));
  if (!Array.isArray(x.rucksack)) x.rucksack = [];
  (x.rucksack as unknown[]).push(...alt);
  for (const h of x.gruppe) if (istObjekt(h)) delete h.inventar;
}

/** Grobe Formprüfung: genug, damit Erkundung & Startbildschirm nicht abstürzen (V12). */
function istSpielstand(x: unknown): x is Spielstand {
  if (!istObjekt(x) || x.v !== 1) return false;
  const p = x.pos;
  return (
    Array.isArray(x.gruppe) &&
    x.gruppe.length === 4 &&
    x.gruppe.every((h) => istObjekt(h) && typeof h.lp === "number" && Array.isArray(h.zustaende) && istObjekt(h.ausruestung)) &&
    Array.isArray(x.rucksack) &&
    istObjekt(p) &&
    typeof p.karte === "string" &&
    typeof p.x === "number" &&
    typeof p.y === "number" &&
    typeof x.rng === "number" &&
    Array.isArray(x.flags) &&
    istObjekt(x.gesehen) &&
    istObjekt(x.statistik)
  );
}

/** `finns-magic.save.<platz>.v1`; Version ≠ 1 | kaputtes JSON → { fehler } (V12) */
export function ladeSpiel(a: Ablage, platz: Platz): Ladeergebnis {
  const roh = a.getItem(spielSchluessel(platz));
  if (roh === null) return null;
  return leseSpielstand(roh, platz);
}

/** V79: Spielstand eines Platzes als Datei-Inhalt (JSON wie gespeichert); leer → null */
export function exportiereSpiel(a: Ablage, platz: Platz): string | null {
  return a.getItem(spielSchluessel(platz));
}

/** V79: Spielstand-Datei in einen Platz übernehmen (gleiche Prüfung & Migration wie Laden); ungültig | Speicher voll → false */
export function importiereSpiel(a: Ablage, platz: Platz, roh: string): boolean {
  const l = leseSpielstand(roh, platz);
  return !("fehler" in l) && speichereSpiel(a, l.stand);
}

/** Rohtext → Spielstand für `platz` inkl. Migrationen alter Stände; kaputt → { fehler } (V12) */
function leseSpielstand(roh: string, platz: Platz): { stand: Spielstand } | { fehler: "unlesbar" } {
  let daten: unknown;
  try {
    daten = JSON.parse(roh);
  } catch {
    return { fehler: "unlesbar" };
  }
  if (istObjekt(daten)) {
    uebernimmInventare(daten);
    // V114: früher eine gemeinsame Schmiede → gehört jetzt Sonnendorf
    if (istObjekt(daten.schmiede)) daten.schmieden = { stadt: daten.schmiede };
    delete daten.schmiede;
  }
  if (!istSpielstand(daten)) return { fehler: "unlesbar" };
  daten.platz = platz;
  rettePosition(daten);
  // V61: alte Stände ohne Stapel → Tränke/Rollen/Fackeln zusammenführen
  stapeleRucksack(daten);
  for (const h of daten.gruppe) if (h.name === ALTE_STANDARD_NAMEN[h.id]) h.name = STANDARD_NAMEN[h.id];
  // V148: Auftrag schon vor den Fähigkeiten erledigt → die Fähigkeit nachträglich schenken
  for (const f of FAEHIGKEITEN) if (daten.flags.includes(f.auftrag) && !daten.flags.includes(f.flag)) daten.flags.push(f.flag);
  return { stand: daten };
}

/** Schreibt den Spielstand; voller/gesperrter Speicher → Spiel läuft weiter (V13). Rückgabe: gespeichert? */
export function speichereSpiel(a: Ablage, s: Spielstand): boolean {
  try {
    a.setItem(spielSchluessel(s.platz), JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function loescheSpiel(a: Ablage, platz: Platz): void {
  a.removeItem(spielSchluessel(platz));
}

export function platzInfo(a: Ablage, platz: Platz): PlatzInfo {
  const l = ladeSpiel(a, platz);
  if (!l || "fehler" in l) return l;
  const s = l.stand;
  return {
    stufe: Math.max(...s.gruppe.map((h) => h.stufe)),
    ort: ortVon(s.pos.karte, s.pos.x, s.pos.y).name,
    spielzeitSek: s.statistik.spielzeitSek,
    beendet: !!s.beendet,
  };
}

/** `finns-magic.settings.v1`; fehlend/kaputt → STANDARD_EINSTELLUNGEN */
export function ladeEinstellungen(a: Ablage): Einstellungen {
  const e = { ...STANDARD_EINSTELLUNGEN };
  let daten: unknown;
  try {
    daten = JSON.parse(a.getItem(EINSTELLUNGEN_SCHLUESSEL) ?? "null");
  } catch {
    return e;
  }
  if (!istObjekt(daten)) return e;
  if (daten.schriftGroesse === "normal" || daten.schriftGroesse === "gross" || daten.schriftGroesse === "riesig") e.schriftGroesse = daten.schriftGroesse;
  if (daten.effekte === "voll" || daten.effekte === "reduziert") e.effekte = daten.effekte;
  if (daten.kampfTempo === "normal" || daten.kampfTempo === "schnell" || daten.kampfTempo === "blitz") e.kampfTempo = daten.kampfTempo;
  if (typeof daten.vorlesePreis === "number" && Number.isInteger(daten.vorlesePreis) && daten.vorlesePreis >= 0 && daten.vorlesePreis <= 50) e.vorlesePreis = daten.vorlesePreis;
  if (typeof daten.vorlesen === "boolean") e.vorlesen = daten.vorlesen;
  if (typeof daten.ton === "boolean") e.ton = daten.ton;
  if (typeof daten.musik === "boolean") e.musik = daten.musik;
  if (typeof daten.tastenhilfe === "boolean") e.tastenhilfe = daten.tastenhilfe;
  if (typeof daten.silbenFarben === "boolean") e.silbenFarben = daten.silbenFarben;
  if (typeof daten.lautstaerke === "number" && daten.lautstaerke >= 0 && daten.lautstaerke <= 1) e.lautstaerke = daten.lautstaerke;
  return e;
}

export function speichereEinstellungen(a: Ablage, e: Einstellungen): void {
  try {
    a.setItem(EINSTELLUNGEN_SCHLUESSEL, JSON.stringify(e));
  } catch {
    // gesperrter/voller Speicher: Einstellungen gelten bis zum Neuladen (V13)
  }
}
