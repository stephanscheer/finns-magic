import type { Held, Karte, Meldung, Pos, Schwierigkeit, Spielstand } from "../typen";
import { START_GOLD, START_PROVIANT, startHelden } from "../regeln/helden";
import { SCHWIERIGKEIT } from "../regeln/schwierigkeit";
import { KARTEN, START, TEMPEL, TEMPEL_BLATTHEIM, TEMPEL_MOORBACH, TEMPEL_WINDHAFEN } from "../welt/index";
import { hatGegenstand, startRucksack } from "./gegenstaende";
import { sektorBei } from "./welt/aussen";
import { istBegehbar, parseKarte } from "./welt/karte";
import { markiereGesehen } from "./welt/sicht";

const cache = new Map<string, Karte>();

/** Neues Spiel: 4 feste Helden (V31), Start-Pos aus src/welt, Startgold/-proviant, RNG aus seed. */
export function neuesSpiel(platz: 1 | 2 | 3, schwierigkeit: Schwierigkeit, seed: number): Spielstand {
  const s: Spielstand = {
    v: 1,
    platz,
    schwierigkeit,
    gruppe: startHelden(),
    rucksack: startRucksack(),
    pos: { ...START },
    gold: START_GOLD,
    edelsteine: 0,
    proviant: START_PROVIANT,
    flags: [],
    gesehen: {},
    rng: seed | 0,
    licht: 0,
    gildeMitglied: false,
    statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
  markiereGesehen(s, aktuelleKarte(s));
  return s;
}

/** Geparste Karte der aktuellen Position (gecacht). */
export function aktuelleKarte(s: Spielstand): Karte {
  return karte(s.pos.karte);
}

export function karte(id: string): Karte {
  let k = cache.get(id);
  if (!k) {
    const def = KARTEN[id];
    if (!def) throw new Error(`Karte "${id}" unbekannt`);
    k = parseKarte(def);
    cache.set(id, k);
  }
  return k;
}

/**
 * V68: Position eines geladenen Stands nicht (mehr) begehbar (Karte umgebaut) → Startfeld der Karte:
 * Stadt → START, Dungeon → Ankunftsfeld einer Treppe/eines Teleporters in diese Karte, sonst START. Rückgabe: verschoben?
 */
export function rettePosition(s: Spielstand): boolean {
  const def = KARTEN[s.pos.karte];
  if (def && istBegehbar(karte(def.id), s.pos.x, s.pos.y)) return false;
  const ziel = def && def.id !== START.karte ? eingang(def.id) : undefined;
  s.pos = { ...(ziel ?? START) };
  return true;
}

/** Erstes begehbares Ziel einer Treppe/eines Teleporters, das in Karte `id` führt. */
function eingang(id: string): Pos | undefined {
  for (const k of Object.keys(KARTEN)) {
    for (const liste of Object.values(karte(k).ereignisse)) {
      for (const e of liste) {
        if ((e.art === "treppe" || e.art === "teleport") && e.ziel.karte === id && istBegehbar(karte(id), e.ziel.x, e.ziel.y)) return e.ziel;
      }
    }
  }
  return undefined;
}

export function istAusser(h: Held): boolean {
  return h.zustaende.includes("tot") || h.zustaende.includes("bewusstlos");
}

/** Ganze Gruppe tot oder bewusstlos → Tempel (V15). */
export function gruppeBesiegt(s: Spielstand): boolean {
  return s.gruppe.every(istAusser);
}

/** Kapitel „Schatten von Nox“: Karten & Sektoren rund um Moorbach (Tempel dort nur mit Hildes Brief = Pass) */
const MOORBACH_KARTEN = ["moorbach", "hexenturm", "hexenturm-2", "hexenturm-3", "seetempel", "seetempel-2"];
const MOORBACH_SEKTOREN = ["C7", "D7", "E7", "C8", "D8"];
/** Kapitel „Der Waldkristall“: Karten & Sektoren hinter dem Graukamm (Tempel in Blattheim nur mit Blattbrosche = Pass) */
const BLATTHEIM_KARTEN = ["blattheim", "zwergentunnel", "uralter-baum", "uralter-baum-2", "uralter-baum-3"];
const BLATTHEIM_SEKTOREN = ["G5", "H4", "H5", "I4", "I5"];

/**
 * T106: nächster Tempel – Windhafen für Windhafen, Kanal und die Westküste (nur mit Brief = Pass), Moorbach für den Süden,
 * Blattheim hinter dem Graukamm (mit Blattbrosche), sonst Sonnendorf
 */
function naechsterTempel(s: Spielstand): { pos: Pos; ort: string } {
  const { karte: kid, x, y } = s.pos;
  const osten = kid === "welt" && BLATTHEIM_SEKTOREN.includes(sektorBei(x, y)?.id ?? "");
  if (hatGegenstand(s, "blattbrosche") && (BLATTHEIM_KARTEN.includes(kid) || osten)) return { pos: TEMPEL_BLATTHEIM, ort: "Blattheim" };
  const sueden = kid === "welt" && MOORBACH_SEKTOREN.includes(sektorBei(x, y)?.id ?? "");
  if (hatGegenstand(s, "hexenbrief") && (MOORBACH_KARTEN.includes(kid) || sueden)) return { pos: TEMPEL_MOORBACH, ort: "Moorbach" };
  const westen = kid === "welt" && ["B6", "C6"].includes(sektorBei(x, y)?.id ?? "") && hatGegenstand(s, "hafenbrief");
  if (kid === "windhafen" || kid === "kanal" || westen) return { pos: TEMPEL_WINDHAFEN, ort: "Windhafen" };
  return { pos: TEMPEL, ort: "Sonnendorf" };
}

/** V15: Gruppe tot/bewusstlos → Tempel, LP 1 bzw. wiederbelebt laut Schwierigkeit, Goldverlust. */
export function gruppeImTempel(s: Spielstand): Meldung[] {
  const f = SCHWIERIGKEIT[s.schwierigkeit];
  const tempel = naechsterTempel(s);
  const meldungen: Meldung[] = [{ text: `Ihr erwacht im Tempel von ${tempel.ort}.` }];
  // Tote bleiben tot (Tempel belebt gegen Gold), außer leicht – oder wenn sonst niemand mehr steht.
  const keinerLebt = s.gruppe.every((h) => h.zustaende.includes("tot"));
  for (const h of s.gruppe) {
    const tot = h.zustaende.includes("tot");
    if (tot && !f.wiederbelebenGratis && !keinerLebt) {
      meldungen.push({ text: `${h.name} ist noch tot. Der Tempel kann helfen.` });
      continue;
    }
    h.zustaende = [];
    h.lp = 1;
    if (tot) meldungen.push({ text: `${h.name} lebt wieder!` });
  }
  for (const h of s.gruppe) h.boni = [];
  const verlust = Math.floor(s.gold * f.goldverlust);
  s.gold -= verlust;
  if (verlust > 0) meldungen.push({ text: `Ihr habt ${verlust} Gold verloren.` });
  s.pos = { ...tempel.pos };
  s.licht = 0;
  delete s.kampf;
  markiereGesehen(s, aktuelleKarte(s));
  return meldungen;
}

export function hatFlag(s: Spielstand, f: string): boolean { return s.flags.includes(f); }
export function setzeFlag(s: Spielstand, f: string): void { if (!s.flags.includes(f)) s.flags.push(f); }
