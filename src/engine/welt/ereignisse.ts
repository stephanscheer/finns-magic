import type { Effekt, Ereignis, Folge, Fund, Held, Karte, KampfStart, Meldung, MonsterGruppe, Richtung, SichtObjekt, Spielstand, Wert } from "../../typen";
import { chance, waehle, wurf } from "../rng";
import { effektiveWerte, entdeckChance, kannHandeln, maxLp, maxZp } from "../../regeln/formeln";
import { SCHWIERIGKEIT } from "../../regeln/schwierigkeit";
import { entferneGegenstand, gegenstandName, wuerfleBeute } from "../gegenstaende";
import { aktuelleKarte, hatFlag, istAusser, karte, setzeFlag } from "../spiel";
import { ereignisseBei, gegenueber, kante, kanteAktuell, kantenFlag, schritt, zellSchluessel } from "./karte";
import { markiereBesucht, markiereGesehen } from "./sicht";
import type { Schrittergebnis } from "./bewegung";
import { erfuellt } from "./bedingung";

export const RAST_PROVIANT = 1;
/** V55: Schonzeit (Schritte ohne Zufallsbegegnung) nach Kampf-Ende/Flucht und Treppe/Teleport */
export const RUHE_SCHRITTE = 25;
/** V55: Zufallsrate auf schon betretenen Feldern */
export const BESUCHT_FAKTOR = 0.5;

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

/** Beute-/Kampf-Ebene 1–3 (Stadt zählt wie Ebene 1). */
export function ebeneVon(k: Karte): number {
  return Math.max(1, k.def.ebene);
}

function kampfStart(s: Spielstand, k: Karte, gruppe: MonsterGruppe, flag?: string, endgegner?: boolean): KampfStart {
  const kampf: KampfStart = { gruppe, ebene: ebeneVon(k), rng: s.rng };
  if (flag) kampf.flag = flag;
  if (endgegner) kampf.endgegner = true;
  return kampf;
}

/** Zufallsbegegnung je Schritt nur im Dungeon, Rate aus SCHWIERIGKEIT; auf schon betretenem Feld halbe Rate (V55). */
export function zufallsBegegnung(s: Spielstand, k: Karte, schonBetreten: boolean): Folge | null {
  const tabelle = k.def.begegnungen;
  if (k.def.ebene < 1 || !tabelle?.length) return null;
  if (!chance(s, SCHWIERIGKEIT[s.schwierigkeit].zufall * (schonBetreten ? BESUCHT_FAKTOR : 1))) return null;
  const e = waehle(s, tabelle);
  const anzahl = wurf(s, e.anzahl[0], e.anzahl[1]);
  return { art: "kampf", kampf: kampfStart(s, k, [{ monster: e.monster, anzahl }]) };
}

// ── Effekte (Gespräche) ──────────────────────────────────────────────────

function wendeEffekteAn(s: Spielstand, k: Karte, effekte: Effekt[]): Schrittergebnis {
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  for (const e of effekte) {
    if ("setze" in e) setzeFlag(s, e.setze);
    else if ("loesche" in e) s.flags = s.flags.filter((f) => f !== e.loesche);
    else if ("gib" in e) folgen.push({ art: "fund", fund: wuerfleBeute(s, e.gib, ebeneVon(k)) });
    else if ("nimm" in e) {
      if (entferneGegenstand(s, e.nimm)) meldungen.push({ text: `Ihr gebt ${gegenstandName({ def: e.nimm })} ab.` });
    } else if ("gold" in e) {
      s.gold = Math.max(0, s.gold + e.gold);
      meldungen.push({ text: e.gold >= 0 ? `Ihr bekommt ${e.gold} Gold.` : `Ihr zahlt ${-e.gold} Gold.`, ton: "muenzen" });
    } else if ("ep" in e) {
      for (const h of s.gruppe) if (!h.zustaende.includes("tot")) h.ep += e.ep;
      meldungen.push({ text: `Jeder bekommt ${e.ep} Erfahrung.` });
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
  return { meldungen, folgen };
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

/** Löst die Ereignisse der aktuellen Zelle aus (nach einem Schritt). Treppe/Teleport beendet die Auswertung. */
export function betrete(s: Spielstand, k: Karte): Schrittergebnis {
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const zelle = zellSchluessel(s.pos.x, s.pos.y);
  const liste = ereignisseBei(k, s.pos.x, s.pos.y);
  for (let i = 0; i < liste.length; i++) {
    const e = liste[i]!;
    if (!erfuellt(s, e.wenn)) continue;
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
        if (!hatFlag(s, e.flag)) meldungen.push({ text: "Eine Truhe. Tippe ✋." });
        break;
      case "treppe":
      case "teleport": {
        const ziel = karte(e.ziel.karte);
        const text =
          e.text ??
          (e.art === "teleport"
            ? "Ein heller Blitz! Ihr seid an einem anderen Ort."
            : ziel.def.ebene > k.def.ebene
              ? "Ihr steigt die Treppe hinab."
              : "Ihr steigt die Treppe hinauf.");
        meldungen.push({ text, ton: e.art === "teleport" ? "zauber-heimweg" : "schritt" });
        s.pos = { ...e.ziel };
        markiereGesehen(s, ziel);
        markiereBesucht(s, ziel);
        beginneSchonzeit(s);
        return { meldungen, folgen };
      }
      case "raetsel":
        if (!hatFlag(s, e.flag)) folgen.push({ art: "raetsel", zelle, index: i });
        break;
      case "laden":
        folgen.push({ art: "laden", gebaeude: e.gebaeude });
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
      case "gespraech": {
        if (erstmals(s, id)) folgen.push({ art: "text", text: gespraechText(e) });
        if (e.effekte?.length && !hatFlag(s, `gespraech:${id}`)) {
          setzeFlag(s, `gespraech:${id}`);
          const r = wendeEffekteAn(s, k, e.effekte);
          meldungen.push(...r.meldungen);
          folgen.push(...r.folgen);
        }
        break;
      }
      case "geschichte":
        if (e.flag && hatFlag(s, e.flag)) break;
        if (e.flag) setzeFlag(s, e.flag);
        folgen.push({ art: "geschichte", folien: e.folien });
        break;
      case "inschrift":
        // beim ersten Betreten lesen (z. B. vor einem Rätsel); später erneut per Untersuchen
        if (erstmals(s, id)) folgen.push({ art: "text", text: e.text });
        break;
      case "ende":
        folgen.push({ art: "ende" });
        break;
      // tuer, geheim, hebel wirken über Bewegung bzw. Untersuchen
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
 * Gesprächspartner auf der Zelle oder direkt davor (offene Kante) – UI zeigt dann „Ansprechen“.
 * Nicht, wenn auf der eigenen Zelle eine Truhe/ein Brunnen wartet (die haben bei ✋ Vorrang, V48).
 */
export function personDa(s: Spielstand): boolean {
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  const hier = ereignisseBei(k, x, y);
  const objektHier = hier.some(
    (e) =>
      erfuellt(s, e.wenn) &&
      ((e.art === "truhe" && !hatFlag(s, e.flag)) || (e.art === "brunnen" && !(e.flag && hatFlag(s, e.flag)))),
  );
  if (objektHier) return false;
  const n = schritt(x, y, blick);
  const davor = kanteAktuell(s, k, x, y, blick) === "offen" ? ereignisseBei(k, n.x, n.y) : [];
  return [...hier, ...davor].some((e) => e.art === "gespraech" && erfuellt(s, e.wenn));
}

/**
 * V47: Lesetexte erneut zeigen – auf der Zelle (Text, Gespräch, Brunnen, Inschriften), an der Wand davor (Inschrift)
 * und bei einer Person direkt davor. `einmal`-Texte bleiben einmalig; Effekte wirken nicht erneut.
 */
function lesetexte(s: Spielstand, k: Karte, wand: WandEreignis[]): string[][] {
  const { x, y, blick } = s.pos;
  const texte: string[][] = [];
  const schon = new Set<string>();
  const lies = (zelle: string, index: number, e: Ereignis, nurPerson: boolean) => {
    const id = ereignisId(k, zelle, index);
    if (schon.has(id) || !erfuellt(s, e.wenn)) return;
    let text: string[] | null = null;
    if (e.art === "gespraech") text = gespraechText(e);
    else if (nurPerson) return;
    else if (e.art === "inschrift" || e.art === "brunnen" || (e.art === "text" && !e.einmal)) text = e.text;
    if (!text) return;
    schon.add(id);
    setzeFlag(s, `gelesen:${id}`);
    texte.push(text);
  };
  const hier = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, i) => lies(hier, i, e, false));
  for (const w of wand) if (w.e.art === "inschrift") lies(w.zelle, w.index, w.e, false);
  if (kanteAktuell(s, k, x, y, blick) === "offen") {
    const n = schritt(x, y, blick);
    const davor = zellSchluessel(n.x, n.y);
    ereignisseBei(k, n.x, n.y).forEach((e, i) => lies(davor, i, e, true));
  }
  return texte;
}

/**
 * Knopf „Untersuchen ✋“: Truhe/Brunnen auf der Zelle zuerst (V48), sonst Lesetexte erneut (V47)
 * und Wand vor der Gruppe (Hebel, Geheimtür, verschlossene Tür).
 */
export function untersuche(s: Spielstand): Schrittergebnis {
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const zelle = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, index) => {
    if (!erfuellt(s, e.wenn)) return;
    if (e.art === "truhe" && !hatFlag(s, e.flag)) folgen.push({ art: "truhe", zelle, index });
    if (e.art === "brunnen" && !(e.flag && hatFlag(s, e.flag))) trinke(s, e, ereignisId(k, zelle, index), { meldungen, folgen });
  });
  if (meldungen.length || folgen.length) return { meldungen, folgen };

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
  if (!meldungen.length && !folgen.length) meldungen.push({ text: "Ihr sucht. Hier ist nichts zu finden." });
  return { meldungen, folgen };
}

/**
 * V48: Objekt im Sichtfenster angetippt (`tiefe`/`spalte` wie `Sichtfeld`, spalte −2..+2).
 * Eigene Zelle → wie ✋; Person direkt vor der Gruppe → Gespräch; alles Weitere → „Geht näher heran.“
 */
export function tippeObjekt(s: Spielstand, tiefe: number, spalte: number, objekt: SichtObjekt): Schrittergebnis {
  if (tiefe === 0 && spalte === 0) return untersuche(s);
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  if (tiefe === 1 && spalte === 0 && objekt === "person" && kanteAktuell(s, k, x, y, blick) === "offen") {
    // Person direkt davor: nur ihr Gespräch (nicht Truhe/Brunnen der eigenen Zelle)
    const n = schritt(x, y, blick);
    const zelle = zellSchluessel(n.x, n.y);
    const folgen: Folge[] = [];
    ereignisseBei(k, n.x, n.y).forEach((e, i) => {
      if (e.art !== "gespraech" || !erfuellt(s, e.wenn)) return;
      setzeFlag(s, `gelesen:${ereignisId(k, zelle, i)}`);
      folgen.push({ art: "text", text: gespraechText(e) });
    });
    if (folgen.length) return { meldungen: [], folgen };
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
  s.licht = 0;
  const meldungen: Meldung[] = [{ text: "Ihr rastet und schlaft. Alle sind erholt.", ton: "heilen" }];
  if (gift) meldungen.push({ text: "Gift verhindert die volle Heilung." });
  if (s.gruppe.some((h) => h.zustaende.includes("tot"))) meldungen.push({ text: "Tote Helden kann nur der Tempel retten." });
  return { meldungen, folgen: [] };
}

/** Rätsel gelöst: Flag setzen, Belohnung würfeln (leer → null). */
export function raetselGeloest(s: Spielstand, zelle: string, index: number): Fund | null {
  const k = aktuelleKarte(s);
  const e = k.ereignisse[zelle]?.[index];
  if (e?.art !== "raetsel") throw new Error(`kein Rätsel bei ${zelle}#${index}`);
  setzeFlag(s, e.flag);
  if (!e.belohnung?.length) return null;
  s.statistik.funde++;
  return wuerfleBeute(s, e.belohnung, ebeneVon(k));
}
