import type { Karte, Spielstand } from "../../typen";
import { feldName } from "../../regeln/feld";
import { SEKTOR_GROESSE, SEKTOREN, type Sektor } from "../../welt/aussen/sektoren";
import { KARTEN } from "../../welt/index";
import { erfuellt } from "./bedingung";
import { ereignisseBei, imFeld } from "./karte";

/**
 * V101: Außenwelt – eine große Karte aus Gelände-Feldern statt Wänden. Sektoren (16 × 16) bestimmen Namen,
 * Begegnungen und ob ein Gebiet schon offen ist. Gesperrtes Gelände (Wasser, Berge …) braucht eine Fähigkeit (Flag).
 */
export type GelaendeArt = {
  name: string;
  /** Flag(s), die zum Betreten nötig sind; leer = frei; `null` = nie betretbar */
  braucht: string[] | null;
  /** Satz beim Versuch, ohne Fähigkeit hineinzugehen */
  sperre?: string;
};

export const SCHWIMMEN = "kann-schwimmen";
export const KLETTERN = "kann-klettern";
/** V148: durch dichten Urwald finden */
export const WALDLAEUFER = "kann-waldlaufen";
export const BOOT = "hat-boot";
export const FELLMANTEL = "hat-fellmantel";
export const WASSERSCHLAUCH = "hat-wasserschlauch";
export const HITZESCHUTZ = "hat-hitzeschutz";

/** V148: Sperr-Sätze verraten nicht, wer es beibringt – das erzählt man sich im Gasthaus (FAEHIGKEIT_GERUECHTE). */
const WASSER = "Das Wasser ist zu tief. Ihr könnt noch nicht schwimmen.";

/**
 * V148: Fähigkeiten der Gruppe (Stephan: „Schwimmen, Bergsteigen, Waldläufer – nur mit den Skills die Gebiete
 * betreten; geschenkt, wenn man das Quest schafft“). `auftrag` = Erledigt-Flag des Auftrags, der sie schenkt.
 */
export const FAEHIGKEITEN: { flag: string; name: string; zeichen: string; auftrag: string }[] = [
  { flag: SCHWIMMEN, name: "Schwimmen", zeichen: "🏊", auftrag: "auftrag-haken-erledigt" },
  { flag: KLETTERN, name: "Bergsteigen", zeichen: "🧗", auftrag: "auftrag-wolf-erledigt" },
  { flag: WALDLAEUFER, name: "Waldläufer", zeichen: "🌲", auftrag: "auftrag-bienen-erledigt" },
];

/** Gelände-Zeichen (Legende wie docs/aussenwelt/README.md) */
export const GELAENDE: Record<string, GelaendeArt> = {
  "~": { name: "Meer", braucht: [BOOT], sperre: "Das Meer ist tief. Ihr braucht ein Boot." },
  ",": { name: "Untiefe", braucht: [SCHWIMMEN], sperre: WASSER },
  "-": { name: "Fluss", braucht: [SCHWIMMEN], sperre: WASSER },
  _: { name: "Eis", braucht: [] },
  ".": { name: "Wiese", braucht: [] },
  ";": { name: "Acker", braucht: [] },
  '"': { name: "Wald", braucht: [] },
  "&": { name: "Urwald", braucht: [WALDLAEUFER], sperre: "Der Wald ist viel zu dicht. Ihr findet keinen Weg hindurch." },
  n: { name: "Hügel", braucht: [] },
  "^": { name: "Berg", braucht: [KLETTERN], sperre: "Der Berg ist zu steil. Ihr könnt noch nicht klettern." },
  M: { name: "Schneeberg", braucht: [KLETTERN, FELLMANTEL], sperre: "Der Berg ist steil und eisig. Das schafft ihr noch nicht." },
  A: { name: "Gipfel", braucht: null, sperre: "Diese Felsen sind viel zu steil." },
  "*": { name: "Schnee", braucht: [FELLMANTEL], sperre: "Dort ist es eisig kalt. Ihr braucht warme Mäntel." },
  "%": { name: "Sumpf", braucht: [] },
  ":": { name: "Wüste", braucht: [WASSERSCHLAUCH], sperre: "Die Wüste ist heiß. Ihr braucht viel Wasser." },
  s: { name: "Strand", braucht: [] },
  v: { name: "Vulkan", braucht: [HITZESCHUTZ], sperre: "Der Boden glüht. Das ist viel zu heiß!" },
  "#": { name: "Straße", braucht: [] },
  H: { name: "Brücke", braucht: [] },
  S: { name: "Stadt", braucht: null, sperre: "Hier ist eine Mauer." },
  h: { name: "Haus", braucht: null, sperre: "Hier ist eine Mauer." },
};

/** Mauern (Stadt, Haus): Kanten dorthin sind Wände wie im Dungeon */
export function istMauer(z: string): boolean {
  return z === "S" || z === "h";
}

export const SEKTOR_ZU = "Hier geht es noch nicht weiter. Bald könnt ihr dorthin!";

export function istDraussen(k: Karte): boolean {
  return !!k.def.gelaende;
}

/** Geländezeichen; außerhalb der Karte "" */
export function gelaendeBei(k: Karte, x: number, y: number): string {
  return imFeld(k, x, y) ? (k.def.gelaende?.[y]?.[x] ?? "") : "";
}

/** V127: draußen abseits der Wege – im Umkreis 1 keine Straße oder Brücke (Ortsfelder liegen auf der Straße) */
export function istAbseits(k: Karte, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ("#H".includes(gelaendeBei(k, x + dx, y + dy) || ".")) return false;
  return true;
}

/** Sektor-Kennung wie auf der Übersicht: Spalte A–J, Reihe 1–10 */
export function sektorId(x: number, y: number): string {
  return `${String.fromCharCode(65 + Math.floor(x / SEKTOR_GROESSE))}${Math.floor(y / SEKTOR_GROESSE) + 1}`;
}

/** Offener Sektor an (x, y), sonst undefined */
export function sektorBei(x: number, y: number): Sektor | undefined {
  return SEKTOREN[sektorId(x, y)];
}

/** Fester Zufallswert 0–1 je Feld (Bäume, Büsche stehen immer gleich) */
export function feldZufall(x: number, y: number): number {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * V101/V102: Warum die Gruppe das Feld (x, y) nicht betreten kann – gesperrter Sektor, Gelände ohne Fähigkeit,
 * `sperre`-Ereignis; frei → null.
 */
export function sperre(s: Spielstand, k: Karte, x: number, y: number): string | null {
  const z = gelaendeBei(k, x, y);
  const art = GELAENDE[z];
  if (!art) return "Hier ist das Ende der Welt.";
  if (art.braucht === null) return art.sperre ?? "Hier geht es nicht weiter.";
  if (!sektorBei(x, y)) return SEKTOR_ZU;
  // Mit dem Boot geht es auch über Untiefen
  const frei = art.braucht.every((f) => s.flags.includes(f)) || (z === "," && s.flags.includes(BOOT));
  if (!frei) return art.sperre ?? "Hier geht es nicht weiter.";
  return sperrEreignis(s, k, x, y);
}

/** V111: Stadt oder Burg auf dem Feld (Eingang wie eine Treppe) → Bild-id, sonst undefined */
export function ortBei(k: Karte, x: number, y: number): string | undefined {
  for (const e of ereignisseBei(k, x, y)) if (e.art === "treppe" && e.ort) return e.ort;
  return undefined;
}

/** V102: Text des `sperre`-Ereignisses der Zelle, solange seine Bedingung gilt; sonst null */
export function sperrEreignis(s: Spielstand, k: Karte, x: number, y: number): string | null {
  const zu = ereignisseBei(k, x, y).find((e) => e.art === "sperre" && erfuellt(s, e.wenn));
  return zu?.art === "sperre" ? zu.text : null;
}

/** Name des Ortes für den Titel: draußen der Sektor, sonst die Karte */
export function ortsName(k: Karte, x: number, y: number): string {
  if (!istDraussen(k)) return k.def.name;
  return sektorBei(x, y)?.name ?? k.def.name;
}

/**
 * V65/V101: Ort & Feld wie bei „Schiffe versenken“ für Aufträge, Heimweg, Automap & Spielstände.
 * Draußen: Sektor mit Kennung, z. B. „Silberufer (F5)“, Feld innerhalb des Sektors (A–P, 1–16).
 */
export function ortVon(kid: string, x: number, y: number): { name: string; feld: string } {
  const def = KARTEN[kid];
  if (!def) return { name: kid, feld: feldName(x, y) };
  if (!def.gelaende) return { name: def.name, feld: feldName(x, y) };
  const sektor = sektorBei(x, y);
  return { name: sektor ? `${sektor.name} (${sektor.id})` : def.name, feld: feldName(x % SEKTOR_GROESSE, y % SEKTOR_GROESSE) };
}

/**
 * V107: Wo liegt Karte `kid` in der Außenwelt? Feld des Tors bzw. der Treppe, die (auch über Zwischenkarten,
 * z. B. Verlies → Burg → Welt) hinaus führt; undefined, wenn kein Weg in die Außenwelt besteht.
 */
export function weltOrt(kid: string): { karte: string; x: number; y: number } | undefined {
  const gesehen = new Set<string>([kid]);
  const schlange = [kid];
  while (schlange.length) {
    const id = schlange.shift()!;
    const def = KARTEN[id];
    if (!def) continue;
    const ziele = [
      ...(def.tore ?? []).flatMap((t) => (t.ziel ? [t.ziel] : [])),
      ...Object.values(def.ereignisse).flatMap((liste) => liste.flatMap((e) => (e.art === "treppe" ? [e.ziel] : []))),
    ];
    const draussen = ziele.find((z) => KARTEN[z.karte]?.gelaende);
    if (draussen) return { karte: draussen.karte, x: draussen.x, y: draussen.y };
    for (const z of ziele) {
      if (gesehen.has(z.karte)) continue;
      gesehen.add(z.karte);
      schlange.push(z.karte);
    }
  }
  return undefined;
}
