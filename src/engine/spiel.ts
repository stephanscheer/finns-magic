import type { Held, Karte, Meldung, Schwierigkeit, Spielstand } from "../typen";
import { START_GOLD, START_PROVIANT, startHelden } from "../regeln/helden";
import { SCHWIERIGKEIT } from "../regeln/schwierigkeit";
import { KARTEN, START, TEMPEL } from "../welt/index";
import { parseKarte } from "./welt/karte";
import { markiereGesehen } from "./welt/sicht";

const cache = new Map<string, Karte>();

/** Neues Spiel: 4 feste Helden (V31), Start-Pos aus src/welt, Startgold/-proviant, RNG aus seed. */
export function neuesSpiel(platz: 1 | 2 | 3, schwierigkeit: Schwierigkeit, seed: number): Spielstand {
  const s: Spielstand = {
    v: 1,
    platz,
    schwierigkeit,
    gruppe: startHelden(),
    rucksack: [],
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

export function istAusser(h: Held): boolean {
  return h.zustaende.includes("tot") || h.zustaende.includes("bewusstlos");
}

/** Ganze Gruppe tot oder bewusstlos → Tempel (V15). */
export function gruppeBesiegt(s: Spielstand): boolean {
  return s.gruppe.every(istAusser);
}

/** V15: Gruppe tot/bewusstlos → Tempel, LP 1 bzw. wiederbelebt laut Schwierigkeit, Goldverlust. */
export function gruppeImTempel(s: Spielstand): Meldung[] {
  const f = SCHWIERIGKEIT[s.schwierigkeit];
  const meldungen: Meldung[] = [{ text: "Ihr erwacht im Tempel von Eschenfurt." }];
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
  s.pos = { ...TEMPEL };
  s.licht = 0;
  delete s.kampf;
  markiereGesehen(s, aktuelleKarte(s));
  return meldungen;
}

export function hatFlag(s: Spielstand, f: string): boolean { return s.flags.includes(f); }
export function setzeFlag(s: Spielstand, f: string): void { if (!s.flags.includes(f)) s.flags.push(f); }
