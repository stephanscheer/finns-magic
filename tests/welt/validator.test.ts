/**
 * Karten-Validator über alle echten KARTEN (V2–V5).
 * Referenz-Prüfungen gegen Daten-Tabellen greifen, sobald die jeweilige Tabelle befüllt ist.
 */
import { describe, expect, it } from "vitest";
import type { Bedingung, Beute, Effekt, Ereignis, Karte, Richtung, Wert } from "../../src/typen";
import { BEUTETABELLEN } from "../../src/daten/beute";
import { GEGENSTAENDE } from "../../src/daten/gegenstaende";
import { MONSTER } from "../../src/daten/monster";
import { RAETSEL } from "../../src/daten/raetsel";
import { ZAUBER } from "../../src/daten/zauber";
import { objektWand } from "../../src/engine/welt/bedingung";
import { KRISTALL_HEIM } from "../../src/engine/welt/ereignisse";
import { ereignisseBei, gegenueber, istBegehbar, istFrei, istRandTor, kante, kantenFlag, parseKarte, RICHTUNGEN, schritt, torBei } from "../../src/engine/welt/karte";
import { GELAENDE, gelaendeBei, sektorBei } from "../../src/engine/welt/aussen";
import { KARTEN, START, TEMPEL, TEMPEL_WINDHAFEN } from "../../src/welt/index";
import { AUFTRAEGE } from "../../src/welt/auftraege";

const FESTE_KARTEN = { stadt: 0, e1: 1, e2: 2, e3: 3 } as const;
const STADT = "stadt";
const WERTE: (Wert | "ruestung" | "treffer")[] = ["kraft", "klugheit", "weisheit", "ausdauer", "tempo", "geschick", "glueck", "ruestung", "treffer"];

const defs = Object.values(KARTEN);
/** geparste Karten; Formfehler landen in `parseFehler` und machen den V2-Test rot */
const parseFehler: Record<string, string> = {};
const karten: Record<string, Karte> = {};
for (const d of defs) {
  try {
    karten[d.id] = parseKarte(d);
  } catch (e) {
    parseFehler[d.id] = (e as Error).message;
  }
}
const geparst = Object.values(karten);

type Zelle = { k: Karte; x: number; y: number; e: Ereignis; i: number };
function alleEreignisse(): Zelle[] {
  const aus: Zelle[] = [];
  for (const k of geparst) {
    for (const [z, liste] of Object.entries(k.ereignisse)) {
      const [x, y] = z.split(",").map(Number) as [number, number];
      liste.forEach((e, i) => aus.push({ k, x, y, e, i }));
    }
  }
  return aus;
}
const wo = (z: { k: Karte; x: number; y: number }) => `${z.k.def.id} ${z.x},${z.y}`;
/** V136: Schmuck (Boot im Hafenbecken) darf auf freien, nicht begehbaren Zellen stehen (Wasser) – nie im Fels */
const dekoAufFreiemFeld = (z: Zelle) => z.e.art === "deko" && !istBegehbar(z.k, z.x, z.y) && istFrei(z.k, z.x, z.y);

// ── Referenzen einsammeln ────────────────────────────────────────────────

function beuteIds(b: Beute[] | undefined, gegenstaende: string[], tabellen: string[]): void {
  for (const x of b ?? []) {
    if ("gegenstand" in x) gegenstaende.push(x.gegenstand);
    if ("tabelle" in x) tabellen.push(x.tabelle);
  }
}
function bedingungIds(b: Bedingung | undefined, gegenstaende: string[]): void {
  if (!b) return;
  if ("hat" in b) gegenstaende.push(b.hat);
  if ("nicht" in b) bedingungIds(b.nicht, gegenstaende);
  if ("alle" in b) b.alle.forEach((c) => bedingungIds(c, gegenstaende));
}
function referenzen() {
  const monster: string[] = [];
  const gegenstaende: string[] = [];
  const tabellen: string[] = [];
  const raetsel: string[] = [];
  for (const d of defs) for (const b of d.begegnungen ?? []) monster.push(b.monster);
  for (const { e } of alleEreignisse()) {
    bedingungIds(e.wenn, gegenstaende);
    if (e.art === "kampf") e.gruppe.forEach((g) => monster.push(g.monster));
    if (e.art === "truhe") beuteIds(e.inhalt, gegenstaende, tabellen);
    if (e.art === "raetsel") {
      raetsel.push(e.raetsel);
      beuteIds(e.belohnung, gegenstaende, tabellen);
    }
    if (e.art === "tuer" && e.schluessel) gegenstaende.push(e.schluessel);
    if (e.art === "gespraech") {
      for (const f of e.effekte ?? []) {
        if ("gib" in f) beuteIds(f.gib, gegenstaende, tabellen);
        if ("nimm" in f) gegenstaende.push(f.nimm);
      }
    }
  }
  return { monster, gegenstaende, tabellen, raetsel };
}

// ── Erreichbarkeit: Fixpunkt über (Zelle, Schlüssel, Flags) ─────────────

// "karte:x,y:s" – s = "s" (hingelaufen, Ereignisse lösen aus) | "z" (per Treppe angekommen)
// | "a" (durchs Tor angekommen: Ereignisse lösen aus, nur der Eingang zurück nicht, V111)
type Knoten = string;
const knoten = (karte: string, x: number, y: number, art: "s" | "z" | "a"): Knoten => `${karte}:${x},${y}:${art}`;

type Lage = { flags: Set<string>; dinge: Set<string>; ausgeloest: Set<string> };
function erfuellt(l: Lage, b: Bedingung | undefined): boolean {
  if (!b) return true;
  if ("flag" in b) return l.flags.has(b.flag);
  if ("hat" in b) return l.dinge.has(b.hat);
  if ("nicht" in b) return !erfuellt(l, b.nicht);
  return b.alle.every((c) => erfuellt(l, c));
}
function sichereDinge(b: Beute[] | undefined, l: Lage): void {
  for (const x of b ?? []) {
    if ("gegenstand" in x) l.dinge.add(x.gegenstand);
    if ("tabelle" in x) for (const d of BEUTETABELLEN[x.tabelle]?.immer ?? []) l.dinge.add(d);
  }
}
function effekte(f: Effekt[] | undefined, l: Lage): void {
  for (const e of f ?? []) {
    if ("setze" in e) l.flags.add(e.setze);
    if ("gib" in e) sichereDinge(e.gib, l);
  }
}

/**
 * Kann die Gruppe (ohne Dieb/Zauber, V5) von (x,y) Richtung `seite` gehen?
 * V101 draußen: offene Kante, Sektor offen, Gelände ohne fehlende Fähigkeit (Flags), keine aktive `sperre`.
 */
function passierbar(k: Karte, l: Lage, x: number, y: number, seite: Richtung): boolean {
  const n = schritt(x, y, seite);
  if (!istBegehbar(k, n.x, n.y)) return false;
  if (k.def.gelaende) {
    const g = GELAENDE[gelaendeBei(k, n.x, n.y)];
    if (kante(k, x, y, seite) !== "offen" || !g?.braucht || !sektorBei(n.x, n.y)) return false;
    if (!g.braucht.every((f) => l.flags.has(f))) return false;
    return !ereignisseBei(k, n.x, n.y).some((e) => e.art === "sperre" && erfuellt(l, e.wenn));
  }
  const art = kante(k, x, y, seite);
  const flag = (a: "offen" | "geheim" | "tor") => l.flags.has(kantenFlag(a, k.def.id, x, y, seite));
  switch (art) {
    case "offen":
    case "tuer":
      return true;
    case "wand":
      return false;
    case "geheim":
      return flag("geheim");
    case "tor":
      return flag("tor");
    case "verschlossen": {
      if (flag("offen")) return true;
      const t = tuerVon(k, x, y, seite);
      return !!t && (t.schloss !== undefined || (!!t.schluessel && l.dinge.has(t.schluessel)));
    }
  }
}
function tuerVon(k: Karte, x: number, y: number, seite: Richtung): Extract<Ereignis, { art: "tuer" }> | undefined {
  const n = schritt(x, y, seite);
  for (const [cx, cy, s] of [[x, y, seite], [n.x, n.y, gegenueber(seite)]] as const) {
    for (const e of ereignisseBei(k, cx, cy)) if (e.art === "tuer" && e.seite === s) return e;
  }
  return undefined;
}

type Ergebnis = { lage: Lage; erreicht: Set<Knoten>; kanten: Map<Knoten, Set<Knoten>> };

function erkunde(): Ergebnis {
  const lage: Lage = { flags: new Set(), dinge: new Set(), ausgeloest: new Set() };
  // Startausrüstung enthält keine Schlüssel; Geheimtüren mit `geheim`-Ereignis sind per Untersuchen immer findbar
  for (const { k, x, y, e } of alleEreignisse()) if (e.art === "geheim") lage.flags.add(kantenFlag("geheim", k.def.id, x, y, e.seite));
  let groesse = -1;
  let erg: Ergebnis = { lage, erreicht: new Set(), kanten: new Map() };
  while (true) {
    erg = { lage, erreicht: new Set(), kanten: new Map() };
    const start = knoten(START.karte, START.x, START.y, "z");
    const offen: Knoten[] = [start];
    erg.erreicht.add(start);
    const kante_ = (von: Knoten, nach: Knoten) => {
      if (!erg.kanten.has(von)) erg.kanten.set(von, new Set());
      erg.kanten.get(von)!.add(nach);
      if (!erg.erreicht.has(nach)) {
        erg.erreicht.add(nach);
        offen.push(nach);
      }
    };
    while (offen.length) {
      const n = offen.pop()!;
      const [kid, xy, art] = n.split(":") as [string, string, "s" | "z" | "a"];
      const k = karten[kid]!;
      const [x, y] = xy.split(",").map(Number) as [number, number];
      let bleibt = true;
      if (art === "s" || art === "a") {
        const liste = ereignisseBei(k, x, y);
        for (let i = 0; i < liste.length && bleibt; i++) {
          const e = liste[i]!;
          if (!erfuellt(lage, e.wenn)) continue;
          lage.ausgeloest.add(`${kid}:${xy}:${i}`);
          switch (e.art) {
            case "truhe":
              lage.flags.add(e.flag);
              sichereDinge(e.inhalt, lage);
              break;
            case "kampf":
              lage.flags.add(e.flag);
              for (const g of e.gruppe) for (const d of BEUTETABELLEN[MONSTER[g.monster]?.beute ?? ""]?.immer ?? []) lage.dinge.add(d);
              break;
            case "raetsel":
              lage.flags.add(e.flag);
              sichereDinge(e.belohnung, lage);
              break;
            case "gespraech":
              effekte(e.effekte, lage);
              break;
            case "ende":
              // V93: nach dem Ende ist der Kristall daheim → Weiterspielen (T106: Hellas Brief)
              lage.flags.add(KRISTALL_HEIM);
              break;
            case "geschichte":
            case "brunnen":
            case "falle":
              if (e.flag) lage.flags.add(e.flag);
              break;
            case "treppe":
            case "teleport":
              if (art === "a") break;
              if (karten[e.ziel.karte]) kante_(n, knoten(e.ziel.karte, e.ziel.x, e.ziel.y, "z"));
              bleibt = false;
              break;
            case "laden":
              // nach dem Laden steht die Gruppe wieder auf der vorigen Zelle
              bleibt = false;
              break;
            default:
              break;
          }
        }
      }
      for (const e of ereignisseBei(k, x, y)) {
        if (e.art !== "hebel" || !erfuellt(lage, e.wenn)) continue;
        lage.flags.add(e.flag);
        for (const c of e.schaltet) {
          const a = kante(k, c.x, c.y, c.seite);
          lage.flags.add(kantenFlag(a === "geheim" ? "geheim" : a === "verschlossen" ? "offen" : "tor", kid, c.x, c.y, c.seite));
        }
      }
      if (!bleibt) continue;
      for (const r of RICHTUNGEN) {
        const z = schritt(x, y, r);
        // V101: Tor in eine andere Karte (Stadttor ↔ Außenwelt)
        const tor = torBei(k, x, y, r);
        if (tor?.ziel && erfuellt(lage, tor.wenn) && karten[tor.ziel.karte]) {
          kante_(n, knoten(tor.ziel.karte, tor.ziel.x, tor.ziel.y, "a"));
          continue;
        }
        // V102: draußen spricht die Gruppe eine Person auf dem Nachbarfeld an (auch auf einem gesperrten, z. B. Troll)
        if (k.def.gelaende && kante(k, x, y, r) === "offen") {
          const liste = ereignisseBei(k, z.x, z.y);
          if (liste.some((e) => e.art === "gespraech")) {
            liste.forEach((e, i) => {
              if (!erfuellt(lage, e.wenn)) return;
              if (e.art === "gespraech") effekte(e.effekte, lage);
              else if (e.art === "raetsel") (lage.flags.add(e.flag), sichereDinge(e.belohnung, lage));
              else return;
              lage.ausgeloest.add(`${kid}:${z.x},${z.y}:${i}`);
            });
          }
        }
        if (!passierbar(k, lage, x, y, r)) continue;
        kante_(n, knoten(kid, z.x, z.y, "s"));
      }
    }
    const neu = erg.erreicht.size + lage.flags.size + lage.dinge.size + lage.ausgeloest.size;
    if (neu === groesse) return erg;
    groesse = neu;
  }
}

const zellErreicht = (r: Ergebnis, karte: string, x: number, y: number) =>
  r.erreicht.has(knoten(karte, x, y, "s")) || r.erreicht.has(knoten(karte, x, y, "z")) || r.erreicht.has(knoten(karte, x, y, "a"));

// ── Tests ────────────────────────────────────────────────────────────────

describe("Karten-Validator", () => {
  it("feste Karten stadt, e1–e3 vorhanden, 16×16 (Sonnendorf erweitert: 24×19), richtige Ebene", () => {
    for (const [id, ebene] of Object.entries(FESTE_KARTEN)) {
      const d = KARTEN[id];
      expect(d, id).toBeDefined();
      expect(d!.id).toBe(id);
      expect(d!.ebene, id).toBe(ebene);
      const k = karten[id];
      expect(k && [k.breite, k.hoehe], id).toEqual(id === STADT ? [24, 19] : [16, 16]);
    }
    for (const [schl, d] of Object.entries(KARTEN)) expect(d.id).toBe(schl);
  });

  it("V2: Raster formgerecht (Zeilenlänge, Rand geschlossen, Legende, Marken)", () => {
    expect(parseFehler).toEqual({});
  });

  it("V3: Start, Tempel und alle Ereignis-Zellen begehbar", () => {
    const fehler: string[] = [];
    for (const p of [START, TEMPEL, TEMPEL_WINDHAFEN]) {
      const k = karten[p.karte];
      if (!k || !istBegehbar(k, p.x, p.y)) fehler.push(`${p.karte} ${p.x},${p.y}`);
    }
    for (const z of alleEreignisse()) if (!istBegehbar(z.k, z.x, z.y) && !dekoAufFreiemFeld(z)) fehler.push(wo(z));
    expect(fehler).toEqual([]);
  });

  it("V3: Treppen-/Teleport-Ziele auf begehbaren Zellen", () => {
    const fehler: string[] = [];
    for (const z of alleEreignisse()) {
      if (z.e.art !== "treppe" && z.e.art !== "teleport") continue;
      const ziel = karten[z.e.ziel.karte];
      if (!ziel || !istBegehbar(ziel, z.e.ziel.x, z.e.ziel.y)) fehler.push(`${wo(z)} → ${z.e.ziel.karte} ${z.e.ziel.x},${z.e.ziel.y}`);
    }
    expect(fehler).toEqual([]);
  });

  it("Wand-Ereignisse passen zu ihren Kanten", () => {
    const fehler: string[] = [];
    for (const z of alleEreignisse()) {
      const e = z.e;
      if (!("seite" in e)) continue;
      const art = kante(z.k, z.x, z.y, e.seite);
      if (e.art === "tuer" && art !== "verschlossen") fehler.push(`${wo(z)} tuer an "${art}"`);
      if (e.art === "tuer" && e.schloss === undefined && !e.schluessel) fehler.push(`${wo(z)} tuer ohne schloss & schluessel`);
      if (e.art === "geheim" && art !== "geheim") fehler.push(`${wo(z)} geheim an "${art}"`);
      if ((e.art === "hebel" || e.art === "inschrift") && art === "offen") fehler.push(`${wo(z)} ${e.art} an offener Kante`);
    }
    // V77: jede Person steht an einer echten Wand (oder vor dem Stadttor), nie frei im Weg – V101 draußen frei im Gelände
    for (const z of alleEreignisse()) {
      if (z.e.art !== "gespraech" || z.k.def.gelaende) continue;
      const wand = objektWand(z.k, z.x, z.y);
      const art = wand && kante(z.k, z.x, z.y, wand);
      if (art !== "wand" && art !== "tor") fehler.push(`${wo(z)} Person an "${art ?? "keiner Wand"}"`);
    }
    for (const z of alleEreignisse()) {
      if (z.e.art !== "hebel") continue;
      for (const c of z.e.schaltet) {
        const art = kante(z.k, c.x, c.y, c.seite);
        if (art !== "tor" && art !== "geheim" && art !== "verschlossen") fehler.push(`${wo(z)} hebel schaltet "${art}" ${c.x},${c.y},${c.seite}`);
      }
    }
    for (const z of alleEreignisse()) {
      if (z.e.art === "brunnen" && !WERTE.includes(z.e.wert)) fehler.push(`${wo(z)} brunnen wert ${z.e.wert}`);
    }
    expect(fehler).toEqual([]);
  });

  it("L-Türen haben ein tuer-Ereignis, Geheimtüren sind findbar, Tore haben einen Öffner", () => {
    const setzbar = new Set<string>();
    for (const { k, e } of alleEreignisse()) {
      if ("flag" in e && e.flag) setzbar.add(e.flag);
      if (e.art === "gespraech") for (const f of e.effekte ?? []) if ("setze" in f) setzbar.add(f.setze);
      if (e.art === "hebel") for (const c of e.schaltet) for (const a of ["tor", "geheim", "offen"] as const) setzbar.add(kantenFlag(a, k.def.id, c.x, c.y, c.seite));
    }
    const fehler: string[] = [];
    for (const k of geparst) {
      for (let y = 0; y < k.hoehe; y++) {
        for (let x = 0; x < k.breite; x++) {
          for (const r of ["S", "O"] as const) {
            const art = kante(k, x, y, r);
            const ort = `${k.def.id} ${x},${y},${r}`;
            const n = schritt(x, y, r);
            const wandEreignis = (a: string) =>
              ereignisseBei(k, x, y).some((e) => e.art === a && "seite" in e && e.seite === r) ||
              ereignisseBei(k, n.x, n.y).some((e) => e.art === a && "seite" in e && e.seite === gegenueber(r));
            if (art === "verschlossen" && !wandEreignis("tuer")) fehler.push(`${ort}: L ohne tuer-Ereignis`);
            if (art === "geheim" && !wandEreignis("geheim") && !setzbar.has(kantenFlag("geheim", k.def.id, x, y, r))) fehler.push(`${ort}: S nicht findbar`);
            // Stadttor im Rand (V72) bzw. Tor in eine andere Karte (V101) braucht keinen Öffner
            if (art === "tor" && !istRandTor(k, x, y, r) && !torBei(k, x, y, r) && !setzbar.has(kantenFlag("tor", k.def.id, x, y, r))) fehler.push(`${ort}: T ohne Hebel/Rätsel`);
          }
        }
      }
    }
    expect(fehler).toEqual([]);
  });

  it("V3: referenzierte Monster, Gegenstände, Beutetabellen, Rätsel und Zauber existieren", () => {
    const r = referenzen();
    const fehlt = (ids: string[], tabelle: Record<string, unknown>) => (Object.keys(tabelle).length ? [...new Set(ids)].filter((id) => !tabelle[id]) : []);
    expect(fehlt(r.monster, MONSTER), "Monster").toEqual([]);
    expect(fehlt(r.gegenstaende, GEGENSTAENDE), "Gegenstände").toEqual([]);
    expect(fehlt(r.tabellen, BEUTETABELLEN), "Beutetabellen").toEqual([]);
    expect(fehlt(r.raetsel, RAETSEL), "Rätsel").toEqual([]);
    const monsterTabellen = r.monster.flatMap((m) => (MONSTER[m] ? [MONSTER[m].beute] : []));
    expect(fehlt(monsterTabellen, BEUTETABELLEN), "Monster-Beute").toEqual([]);
    const rollen = r.gegenstaende.flatMap((g) => (GEGENSTAENDE[g]?.rolle ? [GEGENSTAENDE[g].rolle.zauber] : []));
    expect(fehlt(rollen, ZAUBER), "Zauber").toEqual([]);
  });

  describe("V4/V5: Erreichbarkeit (ohne Dieb & Zauber)", () => {
    const r = erkunde();

    it("V60: jeder Auftrag hat ein Geber-Gespräch, das ihn vergibt & abschließt; Gegenstand erreichbar, Abgabe möglich", () => {
      const fehler: string[] = [];
      const ids = new Set<string>();
      for (const a of AUFTRAEGE) {
        if (ids.has(a.id)) fehler.push(`${a.id}: doppelt`);
        ids.add(a.id);
        const von = (npc: string) => alleEreignisse().flatMap(({ e }) => (e.art === "gespraech" && e.npc === npc ? [e] : []));
        const setzt = (npc: string, flag: string) => von(npc).some((e) => e.effekte?.some((f) => "setze" in f && f.setze === flag));
        if (!von(a.geber).length) fehler.push(`${a.id}: kein Gespräch von „${a.geber}“`);
        if (!setzt(a.geber, a.angenommen)) fehler.push(`${a.id}: „${a.geber}“ setzt ${a.angenommen} nicht`);
        // V135: Botengang – der Empfänger schließt ab
        const abgeber = a.empfaenger ?? a.geber;
        if (!setzt(abgeber, a.erledigt)) fehler.push(`${a.id}: „${abgeber}“ setzt ${a.erledigt} nicht`);
        if (a.gegenstand) {
          if (Object.keys(GEGENSTAENDE).length && GEGENSTAENDE[a.gegenstand]?.art !== "quest") fehler.push(`${a.id}: ${a.gegenstand} ist kein quest-Gegenstand`);
          if (!r.lage.dinge.has(a.gegenstand)) fehler.push(`${a.id}: ${a.gegenstand} nicht erreichbar`);
        }
        if (!r.lage.flags.has(a.erledigt)) fehler.push(`${a.id}: Abgabe (${a.erledigt}) nie möglich`);
      }
      expect(fehler).toEqual([]);
    });

    it("jede Karte und jede Ereignis-Zelle ist vom Start erreichbar", () => {
      const fehler: string[] = [];
      for (const k of geparst) if (![...r.erreicht].some((n) => n.startsWith(`${k.def.id}:`))) fehler.push(`Karte ${k.def.id}`);
      for (const z of alleEreignisse()) if (!zellErreicht(r, z.k.def.id, z.x, z.y) && !dekoAufFreiemFeld(z)) fehler.push(`${wo(z)} (${z.e.art})`);
      expect([...new Set(fehler)]).toEqual([]);
    });

    it("Endgegner wird erreicht und danach das Ende", () => {
      const ende = alleEreignisse().filter((z) => z.e.art === "ende");
      const boss = alleEreignisse().filter((z) => z.e.art === "kampf" && z.e.endgegner);
      expect(boss.length, "Endgegner-Kampf").toBeGreaterThan(0);
      expect(ende.length, "Ende-Ereignis").toBeGreaterThan(0);
      for (const z of boss) expect(r.lage.ausgeloest.has(`${z.k.def.id}:${z.x},${z.y}:${z.i}`), wo(z)).toBe(true);
      expect(ende.some((z) => r.lage.ausgeloest.has(`${z.k.def.id}:${z.x},${z.y}:${z.i}`))).toBe(true);
    });

    it("von jeder erreichbaren Zelle führt ein Weg zurück in die Stadt", () => {
      const rueck = new Map<Knoten, Knoten[]>();
      for (const [von, nach] of r.kanten) for (const n of nach) rueck.set(n, [...(rueck.get(n) ?? []), von]);
      const gut = new Set([...r.erreicht].filter((n) => n.startsWith(`${STADT}:`)));
      const offen = [...gut];
      while (offen.length) for (const v of rueck.get(offen.pop()!) ?? []) if (!gut.has(v)) (gut.add(v), offen.push(v));
      // Laden-Zellen sind nur Durchgang: die Gruppe steht danach wieder auf der vorigen Zelle
      const laden = (n: Knoten) => {
        const [kid, xy] = n.split(":") as [string, string];
        return (karten[kid]!.ereignisse[xy] ?? []).some((e) => e.art === "laden");
      };
      expect([...r.erreicht].filter((n) => !gut.has(n) && !laden(n))).toEqual([]);
    });
  });
});
