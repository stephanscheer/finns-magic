import type { Effekt, Ereignis, Folge, Fund, Held, Karte, KampfStart, Meldung, MonsterGruppe, Pos, Richtung, SichtObjekt, Spielstand, Wert } from "../../typen";
import { KARTEN, START } from "../../welt/index";
import { chance, waehle, wurf } from "../rng";
import { effektiveWerte, entdeckChance, epFuerStufe, kannHandeln, maxLp, maxZp } from "../../regeln/formeln";
import { auftragZuFlag } from "./auftraege";
import { SCHWIERIGKEIT } from "../../regeln/schwierigkeit";
import { entferneGegenstand, gegenstandName, wuerfleBeute } from "../gegenstaende";
import { aktuelleKarte, hatFlag, istAusser, karte, setzeFlag } from "../spiel";
import { ereignisseBei, fuehrtHinab, gegenueber, kante, kanteAktuell, kantenFlag, schritt, zellSchluessel } from "./karte";
import { istDunkel, markiereBesucht, markiereGesehen } from "./sicht";
import type { Schrittergebnis } from "./bewegung";
import { erfuellt, istTorRaetsel, personBei, truheOffenFlag } from "./bedingung";
import { schlafe, tagVon } from "../zeit";
import { gelaendeBei, istAbseits, istDraussen, sektorBei } from "./aussen";
import { raetselEp, STUFE_NACH_EBENE } from "../../regeln/stufen";
import { vergissRaetsel } from "../raetsel";

export const RAST_PROVIANT = 1;
/** V55: Schonzeit (Schritte ohne Zufallsbegegnung) nach Kampf-Ende/Flucht und Treppe/Teleport */
export const RUHE_SCHRITTE = 25;
/** V55: Zufallsrate auf schon betretenen Feldern */
export const BESUCHT_FAKTOR = 0.5;
/** V104: Zufallsrate draußen auf Straße & Brücke */
export const STRASSEN_FAKTOR = 0.5;
/** V127: abseits der Wege öfter und zwei Stufen härter */
export const ABSEITS_FAKTOR = 1.5;
export const ABSEITS_STUFEN = 2;

/** V55: Schonzeit beginnen (nach Kampf-Ende, Flucht, Niederlage, Treppe, Teleport). */
export function beginneSchonzeit(s: Spielstand): void {
  s.ruhe = RUHE_SCHRITTE;
}

const WERT_NAMEN: Record<Wert | "ruestung" | "treffer", string> = {
  kraft: "Kraft",
  klugheit: "Klugheit",
  weisheit: "Weisheit",
  ausdauer: "Ausdauer",
  tempo: "Tempo",
  geschick: "Geschick",
  glueck: "Glück",
  ruestung: "Rüstung",
  treffer: "Treffen",
};

// ── Helden ───────────────────────────────────────────────────────────────

/** Schaden ohne Rüstung (Fallen): LP ≤ 0 → bewusstlos, LP ≤ −Ausdauer → tot. */
export function schadeHeld(h: Held, n: number): void {
  if (h.zustaende.includes("tot")) return;
  h.lp -= n;
  if (h.lp <= -effektiveWerte(h).ausdauer) {
    h.zustaende = ["tot"];
  } else if (h.lp <= 0 && !h.zustaende.includes("bewusstlos")) {
    h.zustaende = h.zustaende.filter((z) => z !== "schlaeft");
    h.zustaende.push("bewusstlos");
  }
}

export function schadeAlle(s: Spielstand, n: number): Meldung[] {
  for (const h of s.gruppe) if (!istAusser(h)) schadeHeld(h, n);
  return [{ text: `Jeder verliert ${n} Lebenspunkte.`, ton: "treffer" }];
}

/** Index des handlungsfähigen Helden mit dem höchsten Wert (Gleichstand → vorderer), sonst null. */
export function besterHeld(s: Spielstand, wert: (h: Held) => number, nur?: (h: Held) => boolean): number | null {
  let best: number | null = null;
  let bestWert = -Infinity;
  s.gruppe.forEach((h, i) => {
    if (!kannHandeln(h) || (nur && !nur(h))) return;
    const w = wert(h);
    if (w > bestWert) {
      best = i;
      bestWert = w;
    }
  });
  return best;
}

// ── Kampf ────────────────────────────────────────────────────────────────

/** Beute-/Kampf-Ebene 1–3 (Stadt zählt wie Ebene 1); V101 draußen: Ebene des Sektors an `pos`. */
export function ebeneVon(k: Karte, pos?: { x: number; y: number }): number {
  if (pos && istDraussen(k)) return sektorBei(pos.x, pos.y)?.ebene ?? 1;
  return Math.max(1, k.def.ebene);
}

/** V125: Gebietsstufe (Ziel-Heldenstufe) des Ortes; draußen die Stufe des Sektors an `pos` */
export function gebietsStufe(k: Karte, pos?: { x: number; y: number }): number {
  if (pos && istDraussen(k)) return sektorBei(pos.x, pos.y)?.stufe ?? 1;
  return k.def.stufe ?? STUFE_NACH_EBENE[k.def.ebene] ?? 1;
}

function kampfStart(s: Spielstand, k: Karte, gruppe: MonsterGruppe, flag?: string, endgegner?: boolean, aufschlag = 0): KampfStart {
  const kampf: KampfStart = { gruppe, ebene: ebeneVon(k, s.pos), stufe: gebietsStufe(k, s.pos) + aufschlag, rng: s.rng };
  if (flag) kampf.flag = flag;
  if (endgegner) kampf.endgegner = true;
  return kampf;
}

/**
 * Zufallsbegegnung je Schritt im Dungeon und draußen (V104: Tabelle des Sektors, auf Straßen halbe Rate;
 * V127 abseits der Wege öfter & zwei Stufen härter), Rate aus SCHWIERIGKEIT; auf schon betretenem Feld halbe Rate (V55). Stadt: nie.
 */
export function zufallsBegegnung(s: Spielstand, k: Karte, schonBetreten: boolean): Folge | null {
  const draussen = istDraussen(k);
  const tabelle = draussen ? sektorBei(s.pos.x, s.pos.y)?.begegnungen : k.def.begegnungen;
  if ((!draussen && k.def.ebene < 1) || !tabelle?.length) return null;
  let rate = SCHWIERIGKEIT[s.schwierigkeit].zufall * (schonBetreten ? BESUCHT_FAKTOR : 1);
  const abseits = draussen && istAbseits(k, s.pos.x, s.pos.y);
  if (draussen && "#H".includes(gelaendeBei(k, s.pos.x, s.pos.y))) rate *= STRASSEN_FAKTOR;
  if (abseits) rate *= ABSEITS_FAKTOR;
  if (!chance(s, rate)) return null;
  const e = waehle(s, tabelle);
  const anzahl = wurf(s, e.anzahl[0], e.anzahl[1]);
  return { art: "kampf", kampf: kampfStart(s, k, [{ monster: e.monster, anzahl }], undefined, undefined, abseits ? ABSEITS_STUFEN : 0) };
}

// ── Effekte (Gespräche) ──────────────────────────────────────────────────

/**
 * Gesprächs-Effekte. V60: Setzt ein Effekt das Annehmen-Flag eines Auftrags → „Neuer Auftrag: …“;
 * das Erledigt-Flag → Fenster „Auftrag erledigt!“ mit Belohnung (vor dem Fund-Dialog für Gegenstände).
 */
function wendeEffekteAn(s: Spielstand, k: Karte, effekte: Effekt[]): Schrittergebnis {
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const erledigt: Folge[] = [];
  for (const e of effekte) {
    if ("setze" in e) {
      setzeFlag(s, e.setze);
      const neu = auftragZuFlag(e.setze, "angenommen");
      if (neu) meldungen.push({ text: `Neuer Auftrag: ${neu.titel}`, ton: "klick" });
      const fertig = auftragZuFlag(e.setze, "erledigt");
      if (fertig) erledigt.push({ art: "text", text: ["Auftrag erledigt!", `${fertig.titel}.`, `Belohnung: ${fertig.belohnung}.`] });
    } else if ("loesche" in e) s.flags = s.flags.filter((f) => f !== e.loesche);
    else if ("gib" in e) folgen.push({ art: "fund", fund: wuerfleBeute(s, e.gib, ebeneVon(k, s.pos)) });
    else if ("nimm" in e) {
      if (entferneGegenstand(s, e.nimm)) meldungen.push({ text: `Ihr gebt ${gegenstandName({ def: e.nimm })} ab.` });
    } else if ("gold" in e) {
      s.gold = Math.max(0, s.gold + e.gold);
      meldungen.push({ text: e.gold >= 0 ? `Ihr bekommt ${e.gold} Gold.` : `Ihr zahlt ${-e.gold} Gold.`, ton: "muenzen" });
    } else if ("ep" in e) {
      meldungen.push(...gibErfahrung(s, e.ep));
    } else {
      // V50: Tote heilt nur Erwecken/Tempel-Wiederbeleben
      for (const h of s.gruppe) {
        if (h.zustaende.includes("tot")) continue;
        h.zustaende = [];
        h.lp = maxLp(h);
        h.zp = maxZp(h);
      }
      meldungen.push({ text: "Alle Lebenden sind wieder gesund.", ton: "heilen" });
    }
  }
  return { meldungen, folgen: [...erledigt, ...folgen] };
}

// ── Betreten einer Zelle ─────────────────────────────────────────────────

/** Ereignis-Kennung für automatische Flags (einmal-Texte, Gesprächs-Effekte, Truhen-Schlösser). */
export function ereignisId(k: Karte, zelle: string, index: number): string {
  return `${k.def.id}:${zelle}:${index}`;
}

/** V47: Lesetext (Text, Gespräch, Inschrift, Brunnen) erscheint beim Betreten nur beim ersten Mal; merkt sich das. */
function erstmals(s: Spielstand, id: string): boolean {
  if (hatFlag(s, `gelesen:${id}`)) return false;
  setzeFlag(s, `gelesen:${id}`);
  return true;
}

/**
 * Löst die Ereignisse der aktuellen Zelle aus (nach einem Schritt). Treppe/Teleport beendet die Auswertung.
 * `ankunft`: durch ein Tor angekommen (V111: z. B. auf dem Stadtfeld draußen) → Treppe/Teleport dort nicht auslösen.
 */
export function betrete(s: Spielstand, k: Karte, ankunft = false): Schrittergebnis {
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const zelle = zellSchluessel(s.pos.x, s.pos.y);
  const liste = ereignisseBei(k, s.pos.x, s.pos.y);
  // V57: Person (Gespräch & Geschichte ihrer Zelle) und Inschriften nur über Antippen/✋ – beim Betreten nur ein Hinweis
  const personenZelle = liste.some((e) => e.art === "gespraech");
  const person = personBei(s, k, s.pos.x, s.pos.y);
  // V139: im Wohnhaus spricht die Person von selbst (Innenbild), kein Hinweis
  if (person && !liste.some((e) => e.art === "haus")) meldungen.push({ text: `${person} ist hier. Tippe ✋.` });
  if (liste.some((e) => e.art === "inschrift" && erfuellt(s, e.wenn))) meldungen.push({ text: "Hier steht etwas geschrieben. Tippe ✋." });
  for (let i = 0; i < liste.length; i++) {
    const e = liste[i]!;
    if (!erfuellt(s, e.wenn)) continue;
    if (personenZelle && (e.art === "gespraech" || e.art === "geschichte" || e.art === "ende")) continue;
    const id = ereignisId(k, zelle, i);
    switch (e.art) {
      case "text":
        if (e.einmal) {
          if (hatFlag(s, `einmal:${id}`)) break;
          setzeFlag(s, `einmal:${id}`);
        } else if (!erstmals(s, id)) break;
        folgen.push({ art: "text", text: e.text });
        break;
      case "kampf":
        if (!hatFlag(s, e.flag)) folgen.push({ art: "kampf", kampf: kampfStart(s, k, e.gruppe, e.flag, e.endgegner) });
        break;
      case "truhe":
        // V48: erst auf ✋/Antippen; beim Betreten nur ein Hinweis
        if (hatFlag(s, e.flag)) break;
        meldungen.push({ text: hatFlag(s, truheOffenFlag(e)) ? "Die Truhe ist offen. Tippe ✋." : "Eine Truhe. Tippe ✋." });
        break;
      case "treppe":
        // V120: Treppe, Höhleneingang, Stadt nicht von selbst – erst fragen (Leertaste/✋ fragt erneut)
        if (!ankunft) folgen.push(treppenFrage(k, e, zelle, i));
        break;
      case "teleport":
        if (ankunft) break;
        return { meldungen: [...meldungen, ...wechsle(s, e.ziel, e.text ?? "Ein heller Blitz! Ihr seid an einem anderen Ort.", "zauber-heimweg")], folgen };
      case "raetsel":
        if (hatFlag(s, e.flag)) break;
        // Tor-Rätsel wie bisher beim Betreten; Rätselstein nur über ✋/Antippen (V57)
        if (istTorRaetsel(e)) folgen.push({ art: "raetsel", zelle, index: i });
        else meldungen.push({ text: "Hier ist ein Rätsel. Tippe es an." });
        break;
      case "laden":
        folgen.push({ art: "laden", gebaeude: e.gebaeude });
        break;
      case "haus":
        folgen.push({ art: "haus", zelle, index: i });
        break;
      case "brunnen":
        // V48: erst auf ✋/Antippen; beim Betreten nur ein Hinweis
        if (!(e.flag && hatFlag(s, e.flag))) meldungen.push({ text: "Ein Brunnen. Tippe ✋." });
        break;
      case "falle": {
        if (e.flag && hatFlag(s, e.flag)) break;
        if (e.flag) setzeFlag(s, e.flag);
        const finder = besterHeld(s, (h) => entdeckChance(h, e.entdecken));
        if (finder !== null && chance(s, entdeckChance(s.gruppe[finder]!, e.entdecken))) {
          meldungen.push({ text: `${s.gruppe[finder]!.name} entdeckt eine Falle. Ihr weicht aus.` });
        } else {
          meldungen.push({ text: e.text, ton: "stoss" }, ...schadeAlle(s, e.schaden));
        }
        break;
      }
      case "geschichte":
        // Geschichte ohne Person (z. B. vor der Treppe) läuft beim Betreten, einmalig über ihr Flag
        if (e.flag && hatFlag(s, e.flag)) break;
        if (e.flag) setzeFlag(s, e.flag);
        folgen.push({ art: "geschichte", folien: e.folien });
        break;
      case "ende":
        folgen.push(e.heimkehr ? { art: "ende", heimkehr: true } : { art: "ende" });
        break;
      // gespraech (nur auf Personen-Zellen, s. o.), inschrift, tuer, geheim, hebel → über Antippen/✋/Bewegung
      default:
        break;
    }
  }
  return { meldungen, folgen };
}

// ── Wand vor der Gruppe ──────────────────────────────────────────────────

type WandEreignis = { zelle: string; index: number; e: Ereignis };

/** Wand-Ereignisse (tuer, geheim, hebel, inschrift) an Kante (x,y,seite): von dieser Zelle oder der Nachbarzelle aus definiert. */
export function wandEreignisse(s: Spielstand, k: Karte, x: number, y: number, seite: Richtung): WandEreignis[] {
  const n = schritt(x, y, seite);
  const treffer: WandEreignis[] = [];
  for (const [cx, cy, sx] of [[x, y, seite], [n.x, n.y, gegenueber(seite)]] as const) {
    ereignisseBei(k, cx, cy).forEach((e, index) => {
      if ("seite" in e && e.seite === sx && erfuellt(s, e.wenn)) treffer.push({ zelle: zellSchluessel(cx, cy), index, e });
    });
  }
  return treffer;
}

/** `tuer`-Ereignis einer verschlossenen Tür (Zelle + Index für Folge `tuerZu`). */
export function tuerEreignis(s: Spielstand, k: Karte, x: number, y: number, seite: Richtung): WandEreignis | undefined {
  return wandEreignisse(s, k, x, y, seite).find((w) => w.e.art === "tuer");
}

/** Hinweis, wenn an der Wand vor der Gruppe etwas zu untersuchen ist (Inschrift, Hebel). */
export function hinweisVorne(s: Spielstand): string | null {
  const k = aktuelleKarte(s);
  const da = wandEreignisse(s, k, s.pos.x, s.pos.y, s.pos.blick).some((w) => w.e.art === "inschrift" || w.e.art === "hebel");
  return da ? "An der Wand ist etwas. Untersucht sie! ✋" : null;
}

/** Hebel umlegen (einmalig): setzt sein Flag und öffnet alle `schaltet`-Kanten (Tor, Geheimtür, verschlossene Tür). */
function zieheHebel(s: Spielstand, k: Karte, e: Extract<Ereignis, { art: "hebel" }>): Meldung {
  if (hatFlag(s, e.flag)) return { text: "Der Hebel ist schon umgelegt." };
  setzeFlag(s, e.flag);
  for (const c of e.schaltet) {
    const art = kante(k, c.x, c.y, c.seite);
    const flagArt = art === "geheim" ? "geheim" : art === "verschlossen" ? "offen" : "tor";
    setzeFlag(s, kantenFlag(flagArt, k.def.id, c.x, c.y, c.seite));
  }
  return { text: e.text ?? "Klack! Irgendwo bewegt sich etwas.", ton: "klick" };
}

/** Brunnen benutzen: Bonus für alle Lebenden; Text beim ersten Mal (V47), danach nur die kurze Bonus-Meldung. */
function trinke(s: Spielstand, e: Extract<Ereignis, { art: "brunnen" }>, id: string, aus: Schrittergebnis): void {
  for (const h of s.gruppe) {
    if (h.zustaende.includes("tot")) continue;
    h.boni = h.boni.filter((b) => b.wert !== e.wert);
    h.boni.push({ wert: e.wert, bonus: e.bonus, schritte: e.schritte });
  }
  if (e.flag) setzeFlag(s, e.flag);
  const bonus = `${WERT_NAMEN[e.wert]} +${e.bonus} für eine Weile.`;
  if (erstmals(s, id)) aus.folgen.push({ art: "text", text: [...e.text, bonus] });
  else aus.meldungen.push({ text: bonus, ton: "heilen" });
}

function gespraechText(e: Extract<Ereignis, { art: "gespraech" }>): string[] {
  return [`${e.npc} sagt:`, ...e.text];
}

/**
 * V120: Frage vor Treppe, Höhleneingang oder Stadt: Stadt/Höhle „… betreten?“, hinaus „Hinaus ins Freie?“,
 * sonst Treppe nach oben/unten.
 */
function treppenFrage(k: Karte, e: Extract<Ereignis, { art: "treppe" | "teleport" }>, zelle: string, index: number): Folge {
  const ziel = karte(e.ziel.karte);
  const [frage, knopf] = istDraussen(k)
    ? [`${ziel.def.name} betreten?`, "Hineingehen"]
    : istDraussen(ziel)
      ? ["Hier geht es hinaus ins Freie. Hinausgehen?", "Hinaus"]
      : fuehrtHinab(k.def, ziel.def)
        ? ["Eine Treppe nach unten. Hinabsteigen?", "Hinab"]
        : ["Eine Treppe nach oben. Hinaufsteigen?", "Hinauf"];
  return { art: "treppe", frage, knopf, zelle, index };
}

/** Gruppe wechselt per Treppe/Teleport an `ziel` (neue Karte gesehen & besucht, Schonzeit) */
function wechsle(s: Spielstand, ziel: Pos, text: string, ton: Meldung["ton"]): Meldung[] {
  s.pos = { ...ziel };
  const k = karte(ziel.karte);
  markiereGesehen(s, k);
  markiereBesucht(s, k);
  beginneSchonzeit(s);
  return [{ text, ton }];
}

/** V120: Antwort „ja“ auf die Treppen-Frage → hinauf/hinab bzw. hinein */
export function nimmTreppe(s: Spielstand, zelle: string, index: number): Schrittergebnis {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[zelle]?.[index];
  if (e?.art !== "treppe") throw new Error(`keine Treppe bei ${zelle}#${index}`);
  const ziel = karte(e.ziel.karte);
  const text = e.text ?? (fuehrtHinab(k.def, ziel.def) ? "Ihr steigt die Treppe hinab." : "Ihr steigt die Treppe hinauf.");
  const dunkelVorher = istDunkel(s, k);
  const meldungen = wechsle(s, e.ziel, text, "schritt");
  // V63: im Dunkeln angekommen (Höhlen, Mine) → Licht-Hinweis
  if (!dunkelVorher && istDunkel(s, ziel)) meldungen.push({ text: "Es ist stockdunkel. Zaubere Licht oder nimm eine Fackel." });
  return { meldungen, folgen: [] };
}

/** Wartet dieses Ereignis auf ✋/Antippen? Treppe (V120), ungeöffnete Truhe, benutzbarer Brunnen, ungelöster Rätselstein (V48, V57). */
function wartetAufAntippen(s: Spielstand, e: Ereignis): boolean {
  if (!erfuellt(s, e.wenn)) return false;
  if (e.art === "treppe") return true;
  if (e.art === "truhe") return !hatFlag(s, e.flag);
  if (e.art === "brunnen") return !(e.flag && hatFlag(s, e.flag));
  if (e.art === "raetsel") return !istTorRaetsel(e) && !hatFlag(s, e.flag);
  return false;
}

/** Truhe, Brunnen oder Rätselstein auf der eigenen Zelle → hat bei ✋ Vorrang. Liefert die Folgen/Meldungen dafür. */
function objektAktion(s: Spielstand, k: Karte): Schrittergebnis {
  const { x, y } = s.pos;
  const aus: Schrittergebnis = { meldungen: [], folgen: [] };
  const zelle = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, index) => {
    if (!wartetAufAntippen(s, e)) return;
    if (e.art === "truhe") aus.folgen.push({ art: "truhe", zelle, index });
    if (e.art === "brunnen") trinke(s, e, ereignisId(k, zelle, index), aus);
    if (e.art === "raetsel") aus.folgen.push({ art: "raetsel", zelle, index });
    if (e.art === "treppe") aus.folgen.push(treppenFrage(k, e, zelle, index));
  });
  return aus;
}

/**
 * Kante zur Person vor der Gruppe frei? Draußen zählt nur die Mauer – eine Person auf einem gesperrten Feld
 * (Troll auf der Brücke, V102) lässt sich trotzdem ansprechen.
 */
function zurPersonFrei(s: Spielstand, k: Karte, x: number, y: number, r: Richtung): boolean {
  return (istDraussen(k) ? kante(k, x, y, r) : kanteAktuell(s, k, x, y, r)) === "offen";
}

/** Zelle der Person, die ✋ anspricht: eigene Zelle, sonst direkt davor (offene Kante); null = keine. */
function personZiel(s: Spielstand, k: Karte): { x: number; y: number } | null {
  const { x, y, blick } = s.pos;
  if (personBei(s, k, x, y)) return { x, y };
  const n = schritt(x, y, blick);
  return zurPersonFrei(s, k, x, y, blick) && personBei(s, k, n.x, n.y) ? n : null;
}

/**
 * V57: Person ansprechen – Gespräche & Geschichten ihrer Zelle in Reihenfolge (wenn-Bedingungen, z. B. erst Auftrag,
 * später Gruß); Gesprächs-Effekte nur beim ersten Mal, Geschichten einmalig über ihr Flag.
 */
function sprich(s: Spielstand, k: Karte, x: number, y: number): Schrittergebnis {
  const aus: Schrittergebnis = { meldungen: [], folgen: [] };
  const zelle = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, i) => {
    if (!erfuellt(s, e.wenn)) return;
    const id = ereignisId(k, zelle, i);
    if (e.art === "gespraech") {
      setzeFlag(s, `gelesen:${id}`);
      // V83: Kampfmeisterin → Arena-Auswahl, ihr Gruß steht darüber
      if (e.arena) {
        aus.folgen.push({ art: "arena", text: gespraechText(e) });
        return;
      }
      // V78: Frage (Auftrag annehmen?) – Effekte erst nach „Ja“ über `beantworte`
      if (e.frage && e.effekte?.length && !hatFlag(s, `gespraech:${id}`)) {
        aus.folgen.push({ art: "frage", text: gespraechText(e), zelle, index: i });
        return;
      }
      aus.folgen.push({ art: "text", text: gespraechText(e) });
      if (e.effekte?.length && !hatFlag(s, `gespraech:${id}`)) {
        setzeFlag(s, `gespraech:${id}`);
        const r = wendeEffekteAn(s, k, e.effekte);
        aus.meldungen.push(...r.meldungen);
        aus.folgen.push(...r.folgen);
      }
    } else if (e.art === "geschichte" && !(e.flag && hatFlag(s, e.flag))) {
      if (e.flag) setzeFlag(s, e.flag);
      aus.folgen.push({ art: "geschichte", folien: e.folien });
    } else if (e.art === "raetsel" && !istTorRaetsel(e) && !hatFlag(s, e.flag)) {
      // V102: Person mit Rätsel (Brückentroll) – nach ihrem Satz kommt das Rätsel
      aus.folgen.push({ art: "raetsel", zelle, index: i });
    } else if (e.art === "ende") {
      // V89: Heimkehr – nach dem Gruß der Person das Ende
      aus.folgen.push({ art: "ende", heimkehr: true });
    }
  });
  return aus;
}

/**
 * V78: Antwort auf eine Gesprächs-Frage. „Ja“ → Effekte (einmalig, wie ein Gespräch ohne Frage);
 * „Nein“ → nichts ändert sich, die Person fragt beim nächsten Ansprechen erneut.
 */
export function beantworte(s: Spielstand, zelle: string, index: number, ja: boolean): Schrittergebnis {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[zelle]?.[index];
  if (e?.art !== "gespraech" || !e.frage) throw new Error(`keine Frage bei ${zelle}#${index}`);
  const id = ereignisId(k, zelle, index);
  if (!ja) return { meldungen: [{ text: "Schade. Kommt wieder, wenn ihr Zeit habt." }], folgen: [] };
  if (hatFlag(s, `gespraech:${id}`)) return { meldungen: [], folgen: [] };
  setzeFlag(s, `gespraech:${id}`);
  return wendeEffekteAn(s, k, e.effekte ?? []);
}

/** ✋ spricht eine Person an (UI-Knopf „Ansprechen“) – nicht, wenn auf der eigenen Zelle ein Objekt Vorrang hat. */
export function personDa(s: Spielstand): boolean {
  const k = aktuelleKarte(s);
  const vorrang = ereignisseBei(k, s.pos.x, s.pos.y).some((e) => wartetAufAntippen(s, e));
  return !vorrang && personZiel(s, k) !== null;
}

/**
 * V47/V57: Lesetexte erneut zeigen – auf der Zelle (Text, Inschriften, benutzter Brunnen) und an der Wand davor (Inschrift).
 * `einmal`-Texte bleiben einmalig.
 */
function lesetexte(s: Spielstand, k: Karte, wand: WandEreignis[]): string[][] {
  const { x, y } = s.pos;
  const texte: string[][] = [];
  const schon = new Set<string>();
  const lies = (zelle: string, index: number, e: Ereignis) => {
    const id = ereignisId(k, zelle, index);
    if (schon.has(id) || !erfuellt(s, e.wenn)) return;
    if (e.art !== "inschrift" && e.art !== "brunnen" && !(e.art === "text" && !e.einmal)) return;
    schon.add(id);
    setzeFlag(s, `gelesen:${id}`);
    texte.push(e.text);
  };
  const hier = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, i) => lies(hier, i, e));
  for (const w of wand) if (w.e.art === "inschrift") lies(w.zelle, w.index, w.e);
  return texte;
}

/**
 * Knopf „Untersuchen ✋“: Truhe/Brunnen/Rätselstein auf der Zelle zuerst (V48, V57), dann Person ansprechen (V57),
 * sonst Lesetexte erneut (V47) und Wand vor der Gruppe (Hebel, Geheimtür, verschlossene Tür).
 */
export function untersuche(s: Spielstand): Schrittergebnis {
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  const objekt = objektAktion(s, k);
  if (objekt.meldungen.length || objekt.folgen.length) return objekt;
  const person = personZiel(s, k);
  if (person) return sprich(s, k, person.x, person.y);

  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const wand = wandEreignisse(s, k, x, y, blick);
  const vorne = kanteAktuell(s, k, x, y, blick);

  for (const text of lesetexte(s, k, wand)) folgen.push({ art: "text", text });
  for (const w of wand) if (w.e.art === "hebel") meldungen.push(zieheHebel(s, k, w.e));
  if (vorne === "geheim") {
    const geheim = wand.find((w) => w.e.art === "geheim");
    if (geheim?.e.art === "geheim") {
      const finden = geheim.e.finden;
      const finder = besterHeld(s, (h) => entdeckChance(h, finden));
      if (finder !== null && chance(s, entdeckChance(s.gruppe[finder]!, finden))) {
        setzeFlag(s, kantenFlag("geheim", k.def.id, x, y, blick));
        meldungen.push({ text: `${s.gruppe[finder]!.name} findet eine Geheimtür!`, ton: "tuer" });
      }
    }
  }
  if (vorne === "verschlossen") {
    const t = wand.find((w) => w.e.art === "tuer");
    if (t) folgen.push({ art: "tuerZu", zelle: t.zelle, index: t.index });
  }
  if (!meldungen.length && !folgen.length) {
    const leer = ereignisseBei(k, x, y).some((e) => e.art === "truhe" && hatFlag(s, e.flag) && erfuellt(s, e.wenn));
    meldungen.push({ text: leer ? "Die Truhe ist leer." : "Ihr sucht. Hier ist nichts zu finden." });
  }
  return { meldungen, folgen };
}

/**
 * V48/V57: Objekt im Sichtfenster angetippt (`tiefe`/`spalte` wie `Sichtfeld`, spalte −2..+2).
 * Eigene Zelle → wie ✋; Person direkt vor der Gruppe → ansprechen (auch wenn auf der eigenen Zelle etwas steht);
 * alles Weitere → „Geht näher heran.“
 */
export function tippeObjekt(s: Spielstand, tiefe: number, spalte: number, objekt: SichtObjekt): Schrittergebnis {
  if (tiefe === 0 && spalte === 0) return untersuche(s);
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  const n = schritt(x, y, blick);
  if (tiefe === 1 && spalte === 0 && objekt === "person" && zurPersonFrei(s, k, x, y, blick) && personBei(s, k, n.x, n.y)) {
    return sprich(s, k, n.x, n.y);
  }
  return { meldungen: [{ text: "Geht näher heran." }], folgen: [] };
}

// ── Rast & Rätsel ────────────────────────────────────────────────────────

/** Rast: kostet Proviant, heilt LP/ZP, weckt auf; Gift halbiert die Heilung. ⊥ Zufallsbegegnung (V54). */
export function raste(s: Spielstand): Schrittergebnis {
  if (s.proviant < RAST_PROVIANT) {
    return { meldungen: [{ text: "Ihr habt keinen Proviant. Im Gasthaus gibt es welchen." }], folgen: [] };
  }
  s.proviant -= RAST_PROVIANT;
  let gift = false;
  for (const h of s.gruppe) {
    if (h.zustaende.includes("tot")) continue;
    h.zustaende = h.zustaende.filter((z) => z === "vergiftet");
    const max = maxLp(h);
    if (h.zustaende.includes("vergiftet")) {
      gift = true;
      h.lp = Math.max(h.lp, Math.ceil(max / 2));
    } else {
      h.lp = max;
    }
    h.zp = maxZp(h);
    h.boni = [];
  }
  const hatteLicht = s.licht > 0;
  s.licht = 0;
  // V86: Rast = Schlaf bis zum nächsten Morgen
  schlafe(s);
  const meldungen: Meldung[] = [{ text: `Ihr schlaft bis zum Morgen. Tag ${tagVon(s)} beginnt. Alle sind erholt.`, ton: "heilen" }];
  if (hatteLicht && istDunkel(s, aktuelleKarte(s))) meldungen.push({ text: "Das Licht ist aus!" });
  if (gift) meldungen.push({ text: "Gift verhindert die volle Heilung." });
  if (s.gruppe.some((h) => h.zustaende.includes("tot"))) meldungen.push({ text: "Tote Helden kann nur der Tempel retten." });
  return { meldungen, folgen: [] };
}

/** V93: Flag „Sonnenkristall ist wieder auf dem Turm“ – danach reden die Leute anders, das Ende kommt nicht noch einmal */
export const KRISTALL_HEIM = "kristall-heim";

/** V93: Spiel gewonnen (vor der Ende-Geschichte): Kristall daheim, raus aus dem Rucksack, Startbildschirm zeigt „Geschafft“. */
export function gewinne(s: Spielstand): void {
  s.beendet = true;
  setzeFlag(s, KRISTALL_HEIM);
  entferneGegenstand(s, "sonnenkristall");
}

/** V93: Weiterspielen nach der Urkunde – die Gruppe steht auf dem Marktplatz von Sonnendorf. */
export function weiterspielen(s: Spielstand): void {
  s.pos = { ...START };
  markiereGesehen(s, aktuelleKarte(s));
  beginneSchonzeit(s);
}

/** V91: Rätselstein im Dungeon (kein Tor-Rätsel am Pflichtweg) – falsche Antwort schickt die Gruppe HINFORT. */
export function raetselHinfort(k: Karte, e: Ereignis): boolean {
  return e.art === "raetsel" && k.def.ebene > 0 && !istTorRaetsel(e);
}

/** Anfang einer Dungeon-Ebene: Ziel der Treppe, die von oben auf diese Karte führt. */
export function ebenenAnfang(kid: string): Pos {
  const ebene = karte(kid).def.ebene;
  for (const def of Object.values(KARTEN)) {
    if (def.ebene >= ebene) continue;
    for (const liste of Object.values(def.ereignisse)) {
      for (const e of liste) if (e.art === "treppe" && e.ziel.karte === kid) return { ...e.ziel };
    }
  }
  throw new Error(`keine Treppe nach ${kid}`);
}

/**
 * V91: Falsche Antwort am Rätselstein → zurück an den Anfang der Ebene; das Rätsel bleibt ungelöst.
 * Gibt die Folgen zum Zeigen zurück (leer = keine Strafe, z. B. Tor-Rätsel).
 */
export function raetselFalsch(s: Spielstand, zelle: string, index: number): Folge[] {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[zelle]?.[index];
  if (e?.art !== "raetsel") throw new Error(`kein Rätsel bei ${zelle}#${index}`);
  if (!raetselHinfort(k, e)) return [];
  s.pos = ebenenAnfang(k.def.id);
  markiereGesehen(s, k);
  markiereBesucht(s, k);
  beginneSchonzeit(s);
  return [{ art: "text", text: ["HINFORT!", "Ein Wirbel trägt euch zurück an den Anfang."] }];
}

/** Jeder lebende Held bekommt `ep` Erfahrung; Hinweis, wer jetzt trainieren kann (V19). */
export function gibErfahrung(s: Spielstand, ep: number): Meldung[] {
  const meldungen: Meldung[] = [{ text: `Jeder bekommt ${ep} Erfahrung.` }];
  for (const h of s.gruppe) {
    if (h.zustaende.includes("tot")) continue;
    const vorher = h.ep;
    h.ep += ep;
    const schwelle = epFuerStufe(h.stufe);
    if (vorher < schwelle && h.ep >= schwelle) meldungen.push({ text: `${h.name} kann jetzt trainieren!`, ton: "stufe" });
  }
  return meldungen;
}


/** Rätsel gelöst: Flag setzen, Erfahrung (V97, V128: nach Gebietsstufe) für alle, Belohnung würfeln (keine → `fund` null). */
export function raetselGeloest(s: Spielstand, zelle: string, index: number): { fund: Fund | null; meldungen: Meldung[] } {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[zelle]?.[index];
  if (e?.art !== "raetsel") throw new Error(`kein Rätsel bei ${zelle}#${index}`);
  setzeFlag(s, e.flag);
  vergissRaetsel(s, e.raetsel);
  const meldungen = gibErfahrung(s, raetselEp(gebietsStufe(k, s.pos)));
  if (!e.belohnung?.length) return { fund: null, meldungen };
  s.statistik.funde++;
  return { fund: wuerfleBeute(s, e.belohnung, ebeneVon(k, s.pos)), meldungen };
}
