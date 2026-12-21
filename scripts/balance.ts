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
 * - Referenz-KI = Schnellkampf (`schnellkampf` aus der Engine) — genau das, was ein Kind drückt.
 * Exit ≠ 0, wenn eine Siegquote außerhalb der Schwellen liegt.
 */
import { pathToFileURL } from "node:url";
import type { KampfStart, MonsterGruppe, Schwierigkeit, Spielstand } from "../src/typen";
import { schnellkampf, starteKampf, weiter } from "../src/engine/kampf";
import { HELDEN_VORLAGEN, erzeugeHeld } from "../src/regeln/helden";
import { KARTEN } from "../src/welt";

export const LAEUFE = 400;
const SCHWIERIGKEITEN: Schwierigkeit[] = ["leicht", "normal", "schwer"];
const SCHWELLE: Record<Schwierigkeit, [number, number]> = { leicht: [0.95, 1], normal: [0.8, 1], schwer: [0.5, 0.9] };

/** Referenz-Stufe je Ebene beim 1. Erreichen; Endgegner eigene Stufe */
const STUFE: Record<number, number> = { 1: 1, 2: 2, 3: 4 };
const STUFE_ENDGEGNER = 5;

export type Begegnung = { name: string; ebene: number; gruppe: MonsterGruppe; endgegner: boolean };

/** Referenz-Begegnungen je Ebene, falls eine Karte keine festen Kämpfe hat */
const REFERENZ: Begegnung[] = [
  { name: "ref-e1", ebene: 1, gruppe: [{ monster: "riesenratte", anzahl: 2 }, { monster: "pestratte", anzahl: 1 }], endgegner: false },
  { name: "ref-e2", ebene: 2, gruppe: [{ monster: "kobold", anzahl: 2 }, { monster: "koboldschuetze", anzahl: 1 }], endgegner: false },
  { name: "ref-e3", ebene: 3, gruppe: [{ monster: "skelettkrieger", anzahl: 2 }, { monster: "skelettschuetze", anzahl: 1 }], endgegner: false },
  { name: "ref-endgegner", ebene: 3, gruppe: [{ monster: "morvan", anzahl: 1 }], endgegner: true },
];

/** Alle festen Kämpfe aus allen Karten (+ Referenz für Ebenen ohne feste Kämpfe) */
export function begegnungen(): Begegnung[] {
  const liste: Begegnung[] = [];
  for (const karte of Object.values(KARTEN)) {
    for (const [zelle, ereignisse] of Object.entries(karte.ereignisse)) {
      for (const e of ereignisse) {
        if (e.art !== "kampf") continue;
        liste.push({ name: `${karte.id}:${e.flag || zelle}`, ebene: karte.ebene, gruppe: e.gruppe, endgegner: !!e.endgegner });
      }
    }
  }
  for (const r of REFERENZ) {
    if (!liste.some((b) => b.ebene === r.ebene && b.endgegner === r.endgegner)) liste.push(r);
  }
  return liste;
}

export function referenzStufe(b: Begegnung): number {
  return b.endgegner ? STUFE_ENDGEGNER : STUFE[b.ebene] ?? 1;
}

function stand(b: Begegnung, sw: Schwierigkeit, seed: number): Spielstand {
  const stufe = referenzStufe(b);
  return {
    v: 1, platz: 1, schwierigkeit: sw, gruppe: HELDEN_VORLAGEN.map((v) => erzeugeHeld(v, stufe)),
    pos: { karte: "e1", x: 1, y: 1, blick: "N" }, gold: 0, edelsteine: 0, proviant: 0, rucksack: [], flags: [], gesehen: {}, rng: seed,
    licht: 0, gildeMitglied: false, statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
}

export type Messung = { siege: number; runden: number; lpVerlust: number };

export function simuliere(b: Begegnung, sw: Schwierigkeit, laeufe = LAEUFE): Messung {
  const m: Messung = { siege: 0, runden: 0, lpVerlust: 0 };
  for (let n = 0; n < laeufe; n++) {
    const s = stand(b, sw, 1000 + n);
    const vorher = s.gruppe.reduce((a, h) => a + h.lp, 0);
    const start: KampfStart = { gruppe: b.gruppe, ebene: b.ebene, endgegner: b.endgegner, rng: 77_000 + n * 13 };
    const k = starteKampf(s, start);
    weiter(k, s);
    while (!k.ergebnis) schnellkampf(k, s);
    if (k.ergebnis === "sieg") m.siege++;
    m.runden += k.runde;
    m.lpVerlust += (vorher - s.gruppe.reduce((a, h) => a + Math.max(0, h.lp), 0)) / vorher;
  }
  return { siege: m.siege / laeufe, runden: m.runden / laeufe, lpVerlust: m.lpVerlust / laeufe };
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
  console.log(`Balance (V16, V40): ${LAEUFE} Kämpfe je Begegnung × Schwierigkeit, fester Seed, Schnellkampf\n`);
  console.log(`${"Begegnung".padEnd(28)}${"Stufe".padStart(6)}  ${SCHWIERIGKEITEN.map((sw) => `${sw.padEnd(8)} Sieg  Rnd  LP−`.padStart(26)).join("")}`);
  for (const b of begegnungen()) {
    let zeile = `${b.name.padEnd(28)}${String(referenzStufe(b)).padStart(6)}  `;
    const fehler: string[] = [];
    for (const sw of SCHWIERIGKEITEN) {
      const r = simuliere(b, sw);
      const ok = imFenster(sw, r.siege);
      const [min, max] = SCHWELLE[sw];
      if (!ok) fehler.push(`${sw} ${prozent(r.siege).trim()} (Soll ${Math.round(min * 100)}–${Math.round(max * 100)} %)`);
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
