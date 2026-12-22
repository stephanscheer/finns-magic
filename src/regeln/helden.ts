import type { Held, HeldId, Klasse, Platz, Werte } from "../typen";
import { maxLp, maxZp } from "./formeln";

export const START_GOLD = 150;
export const START_PROVIANT = 10;

type Vorlage = { id: HeldId; name: string; klasse: Klasse; werte: Werte; ausruestung: Partial<Record<Platz, string>>; zauber: string[] };

/** SPEC §C Tabelle (V31): gleiche Startwerte & Startausrüstung in jedem neuen Spiel. */
export const HELDEN_VORLAGEN: readonly Vorlage[] = [
  {
    id: "torvik", name: "Tom", klasse: "barbar",
    werte: { kraft: 18, klugheit: 7, weisheit: 8, ausdauer: 17, tempo: 12, geschick: 12, glueck: 10 },
    ausruestung: { nah: "streitaxt", fern: "wurfaxt", koerper: "lederruestung" },
    zauber: [],
  },
  {
    id: "lysa", name: "Lia", klasse: "dieb",
    werte: { kraft: 11, klugheit: 12, weisheit: 9, ausdauer: 11, tempo: 17, geschick: 16, glueck: 15 },
    ausruestung: { nah: "dolch", fern: "kurzbogen", koerper: "lederruestung" },
    zauber: [],
  },
  {
    id: "hagen", name: "Ben", klasse: "kleriker",
    werte: { kraft: 13, klugheit: 9, weisheit: 17, ausdauer: 13, tempo: 10, geschick: 10, glueck: 11 },
    ausruestung: { nah: "keule", fern: "schleuder", koerper: "kettenhemd", schild: "holzschild" },
    zauber: ["heilen", "segen"],
  },
  {
    id: "mira", name: "Ida", klasse: "zauberer",
    werte: { kraft: 8, klugheit: 18, weisheit: 11, ausdauer: 9, tempo: 12, geschick: 13, glueck: 12 },
    ausruestung: { nah: "stab", fern: "schleuder", koerper: "robe" },
    zauber: ["funke", "licht"],
  },
];

/** Standardnamen (V56): leeres Namensfeld, Platzhalter ohne Spiel, Vorlese-Audios (V70). */
export const STANDARD_NAMEN = Object.fromEntries(HELDEN_VORLAGEN.map((v) => [v.id, v.name])) as Record<HeldId, string>;

/** Ein Held aus der Vorlage auf beliebiger Stufe (Stufe 1 = Spielstart), volle LP/ZP. */
export function erzeugeHeld(v: Vorlage, stufe = 1): Held {
  const ausruestung: Held["ausruestung"] = {};
  for (const [platz, def] of Object.entries(v.ausruestung) as [Platz, string][]) ausruestung[platz] = { def };
  const h: Held = {
    id: v.id, name: v.name, klasse: v.klasse, stufe, ep: 0,
    werte: { ...v.werte }, lp: 0, zp: 0, zustaende: [], ausruestung, zauber: [...v.zauber], boni: [],
  };
  h.lp = maxLp(h);
  h.zp = maxZp(h);
  return h;
}

/** 4 feste Helden exakt laut SPEC §C (V31), volle LP/ZP, Startausrüstung angelegt, Startzauber. */
export function startHelden(): Held[] {
  return HELDEN_VORLAGEN.map((v) => erzeugeHeld(v));
}
