/**
 * `npm run balance` (V16, V40): Monte-Carlo je feste Begegnung × Schwierigkeit mit fester Referenzgruppe.
 *
 * Referenzgruppe = 4 feste Helden im erwarteten Stand beim 1. Erreichen der Begegnung (V40):
 * - nur Startausrüstung & Startzauber (⊥ Ladenkäufe, ⊥ Gilde, ⊥ Zufallsbeute, ⊥ Edelsteine & Tränke),
 * - Stufe: Training nur bei einem Stadtbesuch zwischen zwei Ebenen, nie mitten in einer Ebene
 *   (ein Kind läuft meist einfach weiter). EP-Tabelle (src/regeln/formeln.ts) ist darauf abgestimmt:
 *   E1 Stufe 1 (Spielstart) · E2 Stufe 2 (≈ 50 EP aus E1) · E3 Stufe 4 (≈ 195 EP aus E1+E2)
 *   · Morvan Stufe 5 (≈ 385 EP, ein Stadtbesuch während E3, z. B. zum Heilen),
 * - volle LP/ZP vor jedem Kampf (1. Kampf: frisches Spiel, danach Rast),
 * - Ort: feste Kämpfe an ihrer echten Zelle, je Eintrittsrichtung (Blick = Laufrichtung; Wand voraus → Drehung, V52);
 *   Zufallsbegegnungen (jede Art mit größter Anzahl) an 3 typischen Stellen je Karte (3/2/1 freie Felder voraus);
 *   gewertet wird je Schwierigkeit die schlechteste Stelle,
 * - Referenz-KI = Schnellkampf (`schnellkampf` aus der Engine) — genau das, was ein Kind drückt.
 * Exit ≠ 0, wenn eine Siegquote außerhalb der Schwellen liegt.
 */
import { pathToFileURL } from "node:url";
import type { KampfStart, MonsterGruppe, Pos, Richtung, Schwierigkeit, Spielstand } from "../src/typen";
import { freieLaenge, schnellkampf, starteKampf, weiter } from "../src/engine/kampf";
import { karte } from "../src/engine/spiel";
import { RICHTUNGEN, gegenueber, istBegehbar, kante, schritt } from "../src/engine/welt/karte";
import { HELDEN_VORLAGEN, erzeugeHeld } from "../src/regeln/helden";
import { KARTEN } from "../src/welt";
import { ARENA_KAEMPFE, ARENA_START } from "../src/welt/arena";
import { sektorBei, sperre } from "../src/engine/welt/aussen";
import { SEKTOR_GROESSE, SEKTOREN, type Sektor } from "../src/welt/aussen/sektoren";

export const LAEUFE = 400;
const SCHWIERIGKEITEN: Schwierigkeit[] = ["leicht", "normal", "schwer"];
const SCHWELLE: Record<Schwierigkeit, [number, number]> = { leicht: [0.95, 1], normal: [0.8, 1], schwer: [0.5, 0.9] };

/** Referenz-Stufe je Ebene beim 1. Erreichen; Endgegner eigene Stufe */
const STUFE: Record<number, number> = { 1: 1, 2: 2, 3: 4 };
const STUFE_ENDGEGNER = 5;

/** Begegnung an einer oder mehreren Stellen; gewertet wird die schlechteste Stelle. `stufe`: eigene Referenz (Arena, V83). */
export type Begegnung = { name: string; ebene: number; gruppe: MonsterGruppe; endgegner: boolean; orte: Pos[]; stufe?: number };

/** Langer Gang (3 freie Felder voraus) für Referenz-Begegnungen ohne eigene Karte */
const GANG: Pos = { karte: "e1", x: 7, y: 1, blick: "O" };

/** Referenz-Begegnungen je Ebene, falls eine Karte keine festen Kämpfe hat */
const REFERENZ: Begegnung[] = [
  { name: "ref-e1", ebene: 1, gruppe: [{ monster: "riesenratte", anzahl: 2 }, { monster: "pestratte", anzahl: 1 }], endgegner: false, orte: [GANG] },
  { name: "ref-e2", ebene: 2, gruppe: [{ monster: "kobold", anzahl: 2 }, { monster: "koboldschuetze", anzahl: 1 }], endgegner: false, orte: [GANG] },
  { name: "ref-e3", ebene: 3, gruppe: [{ monster: "skelettkrieger", anzahl: 2 }, { monster: "skelettschuetze", anzahl: 1 }], endgegner: false, orte: [GANG] },
  { name: "ref-endgegner", ebene: 3, gruppe: [{ monster: "morvan", anzahl: 1 }], endgegner: true, orte: [GANG] },
];

/**
 * Stellen, an denen ein fester Kampf beginnt: die Kampf-Zelle, betreten aus jeder Richtung,
 * aus der man hineinkommt (Nachbar begehbar, keine feste Wand dazwischen); Blick = Laufrichtung.
 */
function eintritte(kid: string, x: number, y: number): Pos[] {
  const k = karte(kid);
  return RICHTUNGEN.filter((r: Richtung) => {
    const von = schritt(x, y, gegenueber(r));
    return istBegehbar(k, von.x, von.y) && kante(k, von.x, von.y, r) !== "wand";
  }).map((r) => ({ karte: kid, x, y, blick: r }));
}

/**
 * Typische Stellen für Zufallsbegegnungen einer Karte: je eine Stelle mit 3, 2 und 1 freiem Feld voraus
 * (langer Gang, kurzer Gang, Raum/Ecke), jeweils die erste in Lesereihenfolge.
 */
function typischeStellen(kid: string): Pos[] {
  const k = karte(kid);
  const s = { pos: { karte: kid, x: 0, y: 0, blick: "N" as Richtung }, flags: [] as string[] } as Spielstand;
  const stellen: Pos[] = [];
  for (const laenge of [3, 2, 1]) {
    suche: for (let y = 0; y < k.hoehe; y++) {
      for (let x = 0; x < k.breite; x++) {
        if (!istBegehbar(k, x, y)) continue;
        for (const r of RICHTUNGEN) {
          s.pos = { karte: kid, x, y, blick: r };
          if (freieLaenge(s) === laenge) {
            stellen.push({ ...s.pos });
            break suche;
          }
        }
      }
    }
  }
  return stellen;
}

/**
 * V104: typische Stelle draußen je Sektor – erstes begehbares Feld (ohne Fähigkeiten) mit 3 freien Feldern voraus
 * (offene Wiese: Monster kommen von weitem).
 */
function sektorStelle(sektor: Sektor): Pos[] {
  const k = karte("welt");
  const x0 = (sektor.id.charCodeAt(0) - 65) * SEKTOR_GROESSE;
  const y0 = (Number(sektor.id.slice(1)) - 1) * SEKTOR_GROESSE;
  const s = { pos: { karte: "welt", x: 0, y: 0, blick: "N" as Richtung }, flags: [] as string[] } as Spielstand;
  for (let y = y0; y < y0 + SEKTOR_GROESSE; y++) {
    for (let x = x0; x < x0 + SEKTOR_GROESSE; x++) {
      if (sperre(s, k, x, y)) continue;
      for (const r of RICHTUNGEN) {
        s.pos = { karte: "welt", x, y, blick: r };
        if (freieLaenge(s) === 3) return [{ ...s.pos }];
      }
    }
  }
  throw new Error(`Sektor ${sektor.id}: keine freie Stelle`);
}

/**
 * Alle festen Kämpfe an ihrer echten Zelle (jede Eintrittsrichtung) + Zufallsbegegnungen jeder Karte
 * (jede Monster-Art mit größter Anzahl) an typischen Stellen + Referenz für Ebenen ohne feste Kämpfe.
 * V104 draußen: Referenz-Stufe & Beute-Ebene aus dem Sektor, Zufallsbegegnungen je offenem Sektor.
 */
export function begegnungen(): Begegnung[] {
  const liste: Begegnung[] = [];
  for (const def of Object.values(KARTEN)) {
    const k = karte(def.id);
    for (const [zelle, ereignisse] of Object.entries(k.ereignisse)) {
      const [x, y] = zelle.split(",").map(Number) as [number, number];
      const sektor = def.gelaende ? sektorBei(x, y) : undefined;
      for (const e of ereignisse) {
        if (e.art !== "kampf") continue;
        const b: Begegnung = { name: `${def.id}:${e.flag || zelle}`, ebene: sektor?.ebene ?? def.ebene, gruppe: e.gruppe, endgegner: !!e.endgegner, orte: eintritte(def.id, x, y) };
        const stufe = sektor?.stufe ?? def.stufe;
        if (stufe !== undefined) b.stufe = stufe;
        liste.push(b);
      }
    }
    if (def.gelaende) {
      for (const sektor of Object.values(SEKTOREN)) {
        const stellen = sektorStelle(sektor);
        for (const z of sektor.begegnungen) {
          liste.push({ name: `welt:${sektor.id}:zufall-${z.monster}`, ebene: sektor.ebene, gruppe: [{ monster: z.monster, anzahl: z.anzahl[1] }], endgegner: false, orte: stellen, stufe: sektor.stufe });
        }
      }
      continue;
    }
    const stellen = def.begegnungen?.length ? typischeStellen(def.id) : [];
    for (const z of def.begegnungen ?? []) {
      const b: Begegnung = { name: `${def.id}:zufall-${z.monster}`, ebene: def.ebene, gruppe: [{ monster: z.monster, anzahl: z.anzahl[1] }], endgegner: false, orte: stellen };
      if (def.stufe !== undefined) b.stufe = def.stufe;
      liste.push(b);
    }
  }
  for (const r of REFERENZ) {
    if (!liste.some((b) => b.ebene === r.ebene && b.endgegner === r.endgegner)) liste.push(r);
  }
  // V83: Arena-Kämpfe bei ihrer empfohlenen Stufe am Kampfplatz
  for (const a of ARENA_KAEMPFE) {
    liste.push({ name: `arena:${a.id}`, ebene: a.ebene, gruppe: a.gruppe, endgegner: false, orte: [ARENA_START], stufe: a.stufe });
  }
  return liste;
}

export function referenzStufe(b: Begegnung): number {
  return b.stufe ?? (b.endgegner ? STUFE_ENDGEGNER : STUFE[b.ebene] ?? 1);
}

function stand(b: Begegnung, pos: Pos, sw: Schwierigkeit, seed: number, versatz: number): Spielstand {
  const stufe = Math.max(1, referenzStufe(b) + versatz);
  return {
    v: 1, platz: 1, schwierigkeit: sw, gruppe: HELDEN_VORLAGEN.map((v) => erzeugeHeld(v, stufe)),
    pos: { ...pos }, gold: 0, edelsteine: 0, proviant: 0, rucksack: [], flags: [], gesehen: {}, rng: seed,
    licht: 0, gildeMitglied: false, statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
}

export type Messung = { siege: number; runden: number; lpVerlust: number; ort: Pos };

/** Schlechteste Stelle (niedrigste Siegquote) der Begegnung; `versatz` verschiebt die Referenz-Stufe (z. B. −1). */
export function simuliere(b: Begegnung, sw: Schwierigkeit, laeufe = LAEUFE, versatz = 0): Messung {
  return b.orte.map((pos) => simuliereAn(b, pos, sw, laeufe, versatz)).reduce((a, m) => (m.siege < a.siege ? m : a));
}

function simuliereAn(b: Begegnung, pos: Pos, sw: Schwierigkeit, laeufe: number, versatz: number): Messung {
  const m: Messung = { siege: 0, runden: 0, lpVerlust: 0, ort: pos };
  for (let n = 0; n < laeufe; n++) {
    const s = stand(b, pos, sw, 1000 + n, versatz);
    const vorher = s.gruppe.reduce((a, h) => a + h.lp, 0);
    const start: KampfStart = { gruppe: b.gruppe, ebene: b.ebene, endgegner: b.endgegner, rng: 77_000 + n * 13 };
    const k = starteKampf(s, start);
    weiter(k, s);
    while (!k.ergebnis) schnellkampf(k, s);
    if (k.ergebnis === "sieg") m.siege++;
    m.runden += k.runde;
    m.lpVerlust += (vorher - s.gruppe.reduce((a, h) => a + Math.max(0, h.lp), 0)) / vorher;
  }
  return { siege: m.siege / laeufe, runden: m.runden / laeufe, lpVerlust: m.lpVerlust / laeufe, ort: pos };
}

export function imFenster(sw: Schwierigkeit, siege: number): boolean {
  const [min, max] = SCHWELLE[sw];
  return siege >= min && siege <= max;
}

function prozent(x: number): string {
  return `${Math.round(x * 100)} %`.padStart(6);
}

function haupt(): void {
  let verstoesse = 0;
  console.log(`Balance (V16, V40): ${LAEUFE} Kämpfe je Begegnung × Stelle × Schwierigkeit, fester Seed, Schnellkampf`);
  console.log("Gewertet: schlechteste Stelle (Eintrittsrichtung bzw. typische Stelle) je Schwierigkeit.\n");
  console.log(`${"Begegnung".padEnd(32)}${"Stufe".padStart(6)}${"Orte".padStart(5)}  ${SCHWIERIGKEITEN.map((sw) => `${sw.padEnd(8)} Sieg  Rnd  LP−`.padStart(26)).join("")}`);
  for (const b of begegnungen()) {
    let zeile = `${b.name.padEnd(32)}${String(referenzStufe(b)).padStart(6)}${String(b.orte.length).padStart(5)}  `;
    const fehler: string[] = [];
    for (const sw of SCHWIERIGKEITEN) {
      const r = simuliere(b, sw);
      const ok = imFenster(sw, r.siege);
      const [min, max] = SCHWELLE[sw];
      const ort = `${r.ort.x},${r.ort.y} ${r.ort.blick}`;
      if (!ok) fehler.push(`${sw} ${prozent(r.siege).trim()} bei ${ort} (Soll ${Math.round(min * 100)}–${Math.round(max * 100)} %)`);
      zeile += `${ok ? " " : "!"}${prozent(r.siege)} ${r.runden.toFixed(1).padStart(5)} ${prozent(r.lpVerlust)}`.padStart(26);
    }
    console.log(zeile);
    if (fehler.length) {
      verstoesse++;
      console.log(`  ✗ ${b.gruppe.map((g) => `${g.anzahl}× ${g.monster}`).join(", ")}: ${fehler.join("; ")}`);
    }
  }
  console.log(verstoesse ? `\n${verstoesse} Begegnung(en) verletzen V16.` : "\nAlle Begegnungen erfüllen V16.");
  process.exit(verstoesse ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) haupt();
