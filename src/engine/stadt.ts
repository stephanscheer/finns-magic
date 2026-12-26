import type { Gegenstand, GegenstandDef, Geruecht, Held, Seltenheit, Spielstand, ZauberDef } from "../typen";
import { GEGENSTAENDE } from "../daten/gegenstaende";
import { RAETSEL } from "../daten/raetsel";
import { ZAUBER } from "../daten/zauber";
import { epFuerStufe, maxLp, maxZp, trainingsKosten } from "../regeln/formeln";
import { SCHWIERIGKEIT } from "../regeln/schwierigkeit";
import { FAEHIGKEIT_GERUECHTE, GERUECHTE, HAFEN_GERUECHTE, KARTEN, MOOR_GERUECHTE, SIEG_GERUECHTE, WALD_GERUECHTE } from "../welt/index";
import { zauberSchule } from "../regeln/klassen";
import { gegenstandWerte, gewichtet, grundtyp, nimmAuf, passtZu, PLAETZE, veredle, verbrauche, verkaufsPreis } from "./gegenstaende";
import { wurf } from "./rng";
import { KRISTALL_HEIM } from "./welt/ereignisse";
import { tagVon } from "./zeit";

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

/** Tränke im Laden ab Ebene (0 = von Anfang an); unbegrenzt vorrätig */
const LADEN_TRAENKE: Record<string, number> = { heiltrank: 0, zaubertrank: 0, gegengift: 0, "grosser-heiltrank": 2 };

/** V114: Güte der Waren im aktuellen Ort (1 = Sonnendorf, 2 = Burg Sturmwacht …) */
function ladenStufe(s: Spielstand): number {
  return KARTEN[s.pos.karte]?.ladenStufe ?? 1;
}

/** Tränke der Schmiede (unbegrenzt, V49); bessere Orte führen die großen Tränke früher (V114) */
export function schmiedeTraenke(s: Spielstand): Gegenstand[] {
  const f = fortschritt(s) + ladenStufe(s) - 1;
  return Object.entries(LADEN_TRAENKE).filter(([, ab]) => f >= ab).map(([id]) => ({ def: id }));
}

/** Sortiment der Schmiede im aktuellen Ort (V114); fehlt → gewürfelt */
export function schmiedeWaren(s: Spielstand): Gegenstand[] {
  const ort = s.schmieden?.[s.pos.karte];
  if (ort) return ort.waren;
  wuerfleSchmiede(s);
  return s.schmieden![s.pos.karte]!.waren;
}

/** Nachschub nach so vielen Kämpfen seit dem letzten Würfeln (V49) */
export const NACHSCHUB_KAEMPFE = 3;
const WAREN_ANZAHL: [number, number] = [8, 12];
/** V114: je Ladenstufe (Index = Stufe − 1): Chance auf Material bzw. Zusatz, höchste Seltenheit überhaupt */
const WAREN_MATERIAL = [0.15, 0.45, 0.6];
const WAREN_ZUSATZ = [0.05, 0.3, 0.5];
const WAREN_MAX: Seltenheit[] = [2, 4, 4];
/** V129: in der ersten Stadt immer zu haben – billige Fernwaffen für jede Klasse (Schleuder: Dieb, Kleriker, Zauberer; Kurzbogen: Barbar, Dieb) */
export const BILLIGE_FERNWAFFEN = ["schleuder", "kurzbogen"] as const;

function sortiere(waren: Gegenstand[]): void {
  const platz = (g: Gegenstand) => PLAETZE.indexOf(gegenstandWerte(g).def.platz!);
  waren.sort((a, b) => platz(a) - platz(b) || gegenstandWerte(a).preis - gegenstandWerte(b).preis);
}

/**
 * V49/V114: Sortiment der Schmiede im aktuellen Ort neu würfeln (Seed-RNG): 8–12 Ausrüstungsstücke,
 * mindestens ein Stück, das jedem Helden passt. Ladenstufe L des Ortes: Seltenheit ≤ tiefste besuchte Ebene + L
 * (Sonnendorf höchstens 2), ab Stufe 2 nur Stücke ab Seltenheit L (sofern es welche gibt); Material/Zusatz je Stufe öfter.
 * V129: Ladenstufe 1 führt immer die billigen Fernwaffen.
 */
export function wuerfleSchmiede(s: Spielstand): void {
  const stufe = Math.min(ladenStufe(s), WAREN_MAX.length);
  const grenze = Math.min(WAREN_MAX[stufe - 1]!, fortschritt(s) + stufe) as Seltenheit;
  const alle = Object.values(GEGENSTAENDE).filter((d) => d.platz && d.seltenheit <= grenze);
  const gute = (liste: GegenstandDef[]) => {
    const besser = liste.filter((d) => d.seltenheit >= stufe);
    return besser.length ? besser : liste;
  };
  const defs = gute(alle);
  const selten = (d: GegenstandDef) => 5 - d.seltenheit;
  const anzahl = wurf(s, WAREN_ANZAHL[0], WAREN_ANZAHL[1]);
  const waren: Gegenstand[] = s.gruppe.map((h) => ({ def: gewichtet(s, gute(alle.filter((d) => passtZu(h, { def: d.id }).ok)), selten).id }));
  while (waren.length < anzahl) waren.push({ def: gewichtet(s, defs, selten).id });
  for (const g of waren) veredle(s, g, WAREN_MATERIAL[stufe - 1]!, WAREN_ZUSATZ[stufe - 1]!, grenze);
  if (stufe === 1) for (const def of BILLIGE_FERNWAFFEN) if (!waren.some((g) => g.def === def)) waren.push({ def });
  sortiere(waren);
  s.schmieden = { ...s.schmieden, [s.pos.karte]: { waren, kaempfeBeiNachschub: s.statistik.kaempfe } };
}

/** Beim Betreten: 1. Besuch → würfeln; ≥ 3 Kämpfe seit Nachschub → neu würfeln (true = „Neue Ware ist da!“). */
export function betreteSchmiede(s: Spielstand): boolean {
  const ort = s.schmieden?.[s.pos.karte];
  if (!ort) {
    wuerfleSchmiede(s);
    return false;
  }
  if (s.statistik.kaempfe - ort.kaempfeBeiNachschub < NACHSCHUB_KAEMPFE) return false;
  wuerfleSchmiede(s);
  return true;
}

/** Stück aus dem Sortiment kaufen: nur mit Platz & Gold, danach ist es weg (V49). */
export function kaufeWare(s: Spielstand, index: number): Ergebnis {
  const waren = schmiedeWaren(s);
  const ware = waren[index];
  if (!ware) return { ok: false, grund: "Ausverkauft." };
  const r = kaufen(s, ware);
  if (r.ok) waren.splice(index, 1);
  return r;
}

/** Unbegrenzte Ware (Tränke) kaufen; landet im gemeinsamen Rucksack; voll → kein Kauf, Gold bleibt (V20). */
export function kaufen(s: Spielstand, ware: Gegenstand): Ergebnis {
  const preis = gegenstandWerte(ware).preis;
  if (s.gold < preis) return ZU_WENIG_GOLD;
  if (!nimmAuf(s, { ...ware })) return { ok: false, grund: "Der Rucksack ist voll." };
  s.gold -= preis;
  return { ok: true, text: `Gekauft: ${gegenstandWerte(ware).name}.` };
}

/** Grund, warum Auftrags-Gegenstände nicht verkauft werden können (V60) */
export const AUFTRAG_GEHOERT = "Gehört nicht dir.";

/** V20: Verkaufspreis < Kaufpreis; Schlüssel & Quest-Dinge sind unverkäuflich. */
export function verkaufen(s: Spielstand, rucksackIndex: number): Ergebnis {
  const g = s.rucksack[rucksackIndex];
  if (!g) return { ok: false, grund: "Nichts da." };
  if (grundtyp(g).art === "quest") return { ok: false, grund: AUFTRAG_GEHOERT };
  const preis = verkaufsPreis(g);
  if (preis <= 0) return { ok: false, grund: "Das kauft hier niemand." };
  verbrauche(s, rucksackIndex);
  s.gold += preis;
  // verkaufte Ausrüstung steht danach im Sortiment (zum vollen Kaufpreis); Tränke sind ohnehin unbegrenzt
  if (grundtyp(g).platz) {
    const waren = schmiedeWaren(s);
    waren.push({ ...g });
    sortiere(waren);
  }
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

/** V92: Edelsteine für starke Zauber (Feuerball, Erwecken) – für Mitglieder jederzeit zu kaufen */
export const EDELSTEIN_PREIS = 30;

export function kaufeEdelstein(s: Spielstand): Ergebnis {
  if (!s.gildeMitglied) return { ok: false, grund: "Nur für Mitglieder." };
  if (s.gold < EDELSTEIN_PREIS) return ZU_WENIG_GOLD;
  s.gold -= EDELSTEIN_PREIS;
  s.edelsteine++;
  return { ok: true, text: "1 Edelstein gekauft." };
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
  if (istTot(h)) return { ok: false, grund: `${h.name} muss erst wiederbelebt werden.` };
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

/** V63: Fackeln gibt es im Gasthaus, unbegrenzt */
export const GASTHAUS_FACKEL: Gegenstand = { def: "fackel" };

export function kaufeProviant(s: Spielstand): Ergebnis {
  if (s.proviant + PROVIANT_PAKET > PROVIANT_MAX) return { ok: false, grund: "Mehr könnt ihr nicht tragen." };
  if (s.gold < PROVIANT_PREIS) return ZU_WENIG_GOLD;
  s.gold -= PROVIANT_PREIS;
  s.proviant += PROVIANT_PAKET;
  return { ok: true, text: `${PROVIANT_PAKET} Proviant gekauft.` };
}

/** V142: Preis eines Rätsel-Tipps im Gasthaus */
export const RAETSEL_TIPP_PREIS = 5;

/** V142: Tipp zu einem offenen Rätsel kaufen – im Rätsel steht er dann gleich von Anfang an da. */
export function kaufeRaetselTipp(s: Spielstand, raetsel: string): Ergebnis {
  if (!s.raetselOffen?.includes(raetsel) || !RAETSEL[raetsel]) return { ok: false, grund: "Dieses Rätsel ist schon gelöst." };
  if (s.raetselTipps?.includes(raetsel)) return { ok: false, grund: "Den Tipp habt ihr schon." };
  if (s.gold < RAETSEL_TIPP_PREIS) return ZU_WENIG_GOLD;
  s.gold -= RAETSEL_TIPP_PREIS;
  (s.raetselTipps ??= []).push(raetsel);
  return { ok: true, text: "Merkt euch den Tipp gut!" };
}

/** V99/V148: Reihe der Sonnendorfer Gerüchte – Tipps vom Keller bis zur Kristallhalle, dann wer Fähigkeiten beibringt */
const REIHE: Geruecht[] = [...GERUECHTE, ...FAEHIGKEIT_GERUECHTE];

/** Gerüchte, die nicht der Reihe nach kommen, sondern eins je Spieltag (andere Städte, Sonnendorf nach dem Sieg) */
function tagesGeruechte(s: Spielstand): Geruecht[] | null {
  if (s.pos.karte === "windhafen") return [...HAFEN_GERUECHTE, ...FAEHIGKEIT_GERUECHTE];
  if (s.pos.karte === "moorbach") return [...MOOR_GERUECHTE, ...FAEHIGKEIT_GERUECHTE];
  if (s.pos.karte === "blattheim") return [...WALD_GERUECHTE, ...FAEHIGKEIT_GERUECHTE];
  if (s.flags.includes(KRISTALL_HEIM)) return [...SIEG_GERUECHTE, ...FAEHIGKEIT_GERUECHTE];
  return null;
}

/** V99: heute schon ein Gerücht gehört? Dann dieses (sonst null). */
export function geruechtHeute(s: Spielstand): string | null {
  if (s.geruechtTag !== tagVon(s) || s.geruechtNr === undefined) return null;
  return s.geruechtNr < 0 ? KEINE_GERUECHTE : (REIHE[s.geruechtNr]?.text ?? null);
}

/** V100: alle Tipps erledigt → das erzählt man sich dann */
export const KEINE_GERUECHTE = "Heute gibt es nichts Neues. Ihr habt alle Geheimnisse gefunden!";

/**
 * Gerücht im Gasthaus. V99: eins je Spieltag, der Reihe nach (Tipps vom Keller bis zur Kristallhalle, danach von vorn);
 * am selben Tag wieder dasselbe. Nach Morvans Niederlage (V89) reden alle nur vom Sieg.
 */
export function hoereGeruecht(s: Spielstand): string {
  const jeTag = tagesGeruechte(s);
  if (jeTag) {
    const offen = jeTag.filter((g) => !(g.bis && s.flags.includes(g.bis)));
    return offen.length ? offen[tagVon(s) % offen.length]!.text : KEINE_GERUECHTE;
  }
  if (s.flags.includes("morvan-besiegt")) return "Alle reden nur von euch! Bringt den Kristall zu Hella.";
  const heute = geruechtHeute(s);
  if (heute) return heute;
  // V100: nächstes Gerücht der Reihe, dessen Geheimnis noch nicht gelöst ist (`bis`-Flag fehlt)
  const ab = s.geruechtNr === undefined || s.geruechtNr < 0 ? 0 : s.geruechtNr + 1;
  s.geruechtTag = tagVon(s);
  s.geruechtNr = -1;
  for (let k = 0; k < REIHE.length; k++) {
    const nr = (ab + k) % REIHE.length;
    const g = REIHE[nr]!;
    if (g.bis && s.flags.includes(g.bis)) continue;
    s.geruechtNr = nr;
    return g.text;
  }
  return KEINE_GERUECHTE;
}
