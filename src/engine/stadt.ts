import type { Gegenstand, Held, Spielstand, ZauberDef } from "../typen";
import { GEGENSTAENDE } from "../daten/gegenstaende";
import { ZAUBER } from "../daten/zauber";
import { epFuerStufe, maxLp, maxZp, trainingsKosten } from "../regeln/formeln";
import { SCHWIERIGKEIT } from "../regeln/schwierigkeit";
import { GERUECHTE, KARTEN } from "../welt/index";
import { zauberSchule } from "../regeln/klassen";
import { gegenstandWerte, INVENTAR_MAX, nimmAuf, PLAETZE, verkaufsPreis } from "./gegenstaende";
import { waehle } from "./rng";

/** Ergebnis einer Stadt-Aktion: `text` für die Anzeige, bei Fehlschlag ein kindgerechter Grund. */
export type Ergebnis = { ok: true; text: string } | { ok: false; grund: string };

const ZU_WENIG_GOLD: Ergebnis = { ok: false, grund: "Zu wenig Gold." };

// ── Schmiede ─────────────────────────────────────────────────────────────

/** Tiefste besuchte Dungeon-Ebene (0 = nur Stadt). Bestimmt das Sortiment der Schmiede. */
export function fortschritt(s: Spielstand): number {
  let ebene = 0;
  for (const [karte, bits] of Object.entries(s.gesehen)) {
    if (bits.includes("1")) ebene = Math.max(ebene, KARTEN[karte]!.ebene);
  }
  return ebene;
}

/** Tränke im Laden ab Ebene (0 = von Anfang an) */
const LADEN_TRAENKE: Record<string, number> = { heiltrank: 0, zaubertrank: 0, gegengift: 0, "grosser-heiltrank": 2 };

/** Ware der Schmiede: Ausrüstung bis zur Seltenheit der tiefsten besuchten Ebene (mind. 1, höchstens 3) + Tränke. */
export function schmiedeSortiment(s: Spielstand): Gegenstand[] {
  const f = fortschritt(s);
  const grenze = Math.min(3, Math.max(1, f));
  const ruestzeug = Object.values(GEGENSTAENDE)
    .filter((d) => d.platz && d.seltenheit <= grenze)
    .sort((a, b) => PLAETZE.indexOf(a.platz!) - PLAETZE.indexOf(b.platz!) || a.preis - b.preis);
  const traenke = Object.entries(LADEN_TRAENKE).filter(([, ab]) => f >= ab).map(([id]) => GEGENSTAENDE[id]!);
  return [...ruestzeug, ...traenke].map((d) => ({ def: d.id }));
}

export function kaufen(s: Spielstand, held: number, ware: Gegenstand): Ergebnis {
  const preis = gegenstandWerte(ware).preis;
  if (s.gold < preis) return ZU_WENIG_GOLD;
  if (s.gruppe[held]!.inventar.length >= INVENTAR_MAX) return { ok: false, grund: "Rucksack ist voll." };
  nimmAuf(s, held, { ...ware });
  s.gold -= preis;
  return { ok: true, text: `Gekauft: ${gegenstandWerte(ware).name}.` };
}

/** V20: Verkaufspreis < Kaufpreis; Schlüssel & Quest-Dinge sind unverkäuflich. */
export function verkaufen(s: Spielstand, held: number, inventarIndex: number): Ergebnis {
  const h = s.gruppe[held]!;
  const g = h.inventar[inventarIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  const preis = verkaufsPreis(g);
  if (preis <= 0) return { ok: false, grund: "Das kauft hier niemand." };
  h.inventar.splice(inventarIndex, 1);
  s.gold += preis;
  return { ok: true, text: `Verkauft für ${preis} Gold.` };
}

// ── Magiergilde ──────────────────────────────────────────────────────────

export const GILDE_BEITRAG = 50;

export function gildeBeitreten(s: Spielstand): Ergebnis {
  if (s.gildeMitglied) return { ok: false, grund: "Ihr seid schon Mitglied." };
  if (s.gold < GILDE_BEITRAG) return ZU_WENIG_GOLD;
  s.gold -= GILDE_BEITRAG;
  s.gildeMitglied = true;
  return { ok: true, text: "Willkommen in der Gilde!" };
}

/** Zauber der eigenen Schule, nach Stufe sortiert (leer für Barbar & Dieb). */
export function gildeZauber(h: Held): ZauberDef[] {
  const schule = zauberSchule(h.klasse);
  return Object.values(ZAUBER)
    .filter((z) => z.schule === schule)
    .sort((a, b) => a.stufe - b.stufe || a.preis - b.preis);
}

/** V18: nur eigene Schule ab Mindeststufe. */
export function kannZauberKaufen(s: Spielstand, held: number, zauber: string): Ergebnis {
  const h = s.gruppe[held]!;
  const z = ZAUBER[zauber]!;
  if (!s.gildeMitglied) return { ok: false, grund: "Nur für Mitglieder." };
  if (zauberSchule(h.klasse) !== z.schule) return { ok: false, grund: `${h.name} kann das nicht lernen.` };
  if (h.zauber.includes(z.id)) return { ok: false, grund: "Schon gelernt." };
  if (h.stufe < z.stufe) return { ok: false, grund: `Stufe ${z.stufe} nötig` };
  if (s.gold < z.preis) return ZU_WENIG_GOLD;
  return { ok: true, text: `${z.name} lernen` };
}

export function kaufeZauber(s: Spielstand, held: number, zauber: string): Ergebnis {
  const pruefung = kannZauberKaufen(s, held, zauber);
  if (!pruefung.ok) return pruefung;
  const h = s.gruppe[held]!;
  const z = ZAUBER[zauber]!;
  s.gold -= z.preis;
  h.zauber.push(z.id);
  return { ok: true, text: `${h.name} lernt ${z.name}!` };
}

// ── Tempel ───────────────────────────────────────────────────────────────

export const SPENDE = 25;
export const SEGEN = { bonus: 2, schritte: 200 } as const;

export function istTot(h: Held): boolean {
  return h.zustaende.includes("tot");
}

/** LP & ZP auffüllen, wecken. 0 = nichts zu tun. */
export function heilenPreis(h: Held): number {
  const nichtsZuTun = h.lp >= maxLp(h) && h.zp >= maxZp(h) && !h.zustaende.some((z) => z === "bewusstlos" || z === "schlaeft");
  return istTot(h) || nichtsZuTun ? 0 : 5 * h.stufe;
}
export function entgiftenPreis(h: Held): number {
  return h.zustaende.includes("vergiftet") ? 10 + 2 * h.stufe : 0;
}
/** Wiederbeleben: auf „leicht“ gratis (SCHWIERIGKEIT). */
export function wiederbelebenPreis(s: Spielstand, h: Held): number {
  return SCHWIERIGKEIT[s.schwierigkeit].wiederbelebenGratis ? 0 : 40 * h.stufe;
}

export function tempelHeilen(s: Spielstand, held: number): Ergebnis {
  const h = s.gruppe[held]!;
  if (istTot(h)) return { ok: false, grund: `${h.name} muss erst wiederbelebt werden.` };
  const preis = heilenPreis(h);
  if (preis === 0) return { ok: false, grund: `${h.name} ist schon gesund.` };
  if (s.gold < preis) return ZU_WENIG_GOLD;
  s.gold -= preis;
  h.lp = maxLp(h);
  h.zp = maxZp(h);
  h.zustaende = h.zustaende.filter((z) => z !== "bewusstlos" && z !== "schlaeft");
  return { ok: true, text: `${h.name} ist wieder frisch.` };
}

export function tempelEntgiften(s: Spielstand, held: number): Ergebnis {
  const h = s.gruppe[held]!;
  const preis = entgiftenPreis(h);
  if (preis === 0) return { ok: false, grund: `${h.name} ist nicht vergiftet.` };
  if (s.gold < preis) return ZU_WENIG_GOLD;
  s.gold -= preis;
  h.zustaende = h.zustaende.filter((z) => z !== "vergiftet");
  return { ok: true, text: `Das Gift ist weg.` };
}

export function tempelWiederbeleben(s: Spielstand, held: number): Ergebnis {
  const h = s.gruppe[held]!;
  if (!istTot(h)) return { ok: false, grund: `${h.name} lebt doch!` };
  const preis = wiederbelebenPreis(s, h);
  if (s.gold < preis) return ZU_WENIG_GOLD;
  s.gold -= preis;
  h.zustaende = [];
  h.lp = maxLp(h);
  h.zp = maxZp(h);
  return { ok: true, text: `${h.name} lebt wieder!` };
}

/** Spende → Segen für alle Lebenden: Treffer & Rüstung + 2 für 200 Schritte (frischt bestehenden Segen auf). */
export function spenden(s: Spielstand): Ergebnis {
  if (s.gold < SPENDE) return ZU_WENIG_GOLD;
  s.gold -= SPENDE;
  for (const h of s.gruppe) {
    if (istTot(h)) continue;
    for (const wert of ["treffer", "ruestung"] as const) {
      const da = h.boni.find((b) => b.wert === wert && b.bonus === SEGEN.bonus);
      if (da) da.schritte = Math.max(da.schritte, SEGEN.schritte);
      else h.boni.push({ wert, bonus: SEGEN.bonus, schritte: SEGEN.schritte });
    }
  }
  return { ok: true, text: "Danke! Ein Segen schützt euch." };
}

// ── Trainingshalle ───────────────────────────────────────────────────────

export type TrainingsStand = { schwelle: number; kosten: number; epFehlen: number };
export function trainingsStand(h: Held): TrainingsStand {
  const schwelle = epFuerStufe(h.stufe);
  return { schwelle, kosten: trainingsKosten(h.stufe), epFehlen: Math.max(0, schwelle - h.ep) };
}

/** V19: nur wenn EP ≥ Schwelle & Gold ≥ Kosten. Neue Stufe erhöht LP/ZP um den Zuwachs des Maximums. */
export function trainiere(s: Spielstand, held: number): Ergebnis {
  const h = s.gruppe[held]!;
  if (istTot(h)) return { ok: false, grund: `${h.name} muss erst wiederbelebt werden.` };
  const t = trainingsStand(h);
  if (t.epFehlen > 0) return { ok: false, grund: `Noch ${t.epFehlen} Erfahrung nötig.` };
  if (s.gold < t.kosten) return ZU_WENIG_GOLD;
  const lpVorher = maxLp(h);
  const zpVorher = maxZp(h);
  s.gold -= t.kosten;
  h.stufe += 1;
  h.lp += maxLp(h) - lpVorher;
  h.zp += maxZp(h) - zpVorher;
  return { ok: true, text: `${h.name} ist jetzt Stufe ${h.stufe}!` };
}

// ── Gasthaus ─────────────────────────────────────────────────────────────

export const PROVIANT_PAKET = 5;
export const PROVIANT_PREIS = 10;
export const PROVIANT_MAX = 40;

export function kaufeProviant(s: Spielstand): Ergebnis {
  if (s.proviant + PROVIANT_PAKET > PROVIANT_MAX) return { ok: false, grund: "Mehr könnt ihr nicht tragen." };
  if (s.gold < PROVIANT_PREIS) return ZU_WENIG_GOLD;
  s.gold -= PROVIANT_PREIS;
  s.proviant += PROVIANT_PAKET;
  return { ok: true, text: `${PROVIANT_PAKET} Proviant gekauft.` };
}

/** Zufälliges Gerücht (Seed-RNG, V1). */
export function hoereGeruecht(s: Spielstand): string {
  return waehle(s, GERUECHTE);
}
