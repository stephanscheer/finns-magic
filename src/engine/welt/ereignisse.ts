import type { Bedingung, Effekt, Ereignis, Folge, Fund, Held, Karte, KampfStart, Meldung, MonsterGruppe, Richtung, Spielstand, Wert } from "../../typen";
import { chance, waehle, wurf } from "../rng";
import { entdeckChance, kannHandeln, maxLp, maxZp } from "../../regeln/formeln";
import { SCHWIERIGKEIT } from "../../regeln/schwierigkeit";
import { gegenstandName, wuerfleBeute } from "../gegenstaende";
import { aktuelleKarte, hatFlag, istAusser, karte, setzeFlag } from "../spiel";
import { ereignisseBei, gegenueber, kante, kanteAktuell, kantenFlag, schritt, zellSchluessel } from "./karte";
import { markiereGesehen } from "./sicht";
import type { Schrittergebnis } from "./bewegung";

/** Rast im Dungeon: Zufallsbegegnung wahrscheinlicher als bei einem Schritt */
export const RAST_BEGEGNUNG_FAKTOR = 3;
export const RAST_PROVIANT = 1;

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

// ── Bedingungen & Gegenstände ────────────────────────────────────────────

export function hatGegenstand(s: Spielstand, id: string): boolean {
  return s.gruppe.some((h) => h.inventar.some((g) => g.def === id) || Object.values(h.ausruestung).some((g) => g?.def === id));
}

export function erfuellt(s: Spielstand, b: Bedingung | undefined): boolean {
  if (!b) return true;
  if ("flag" in b) return hatFlag(s, b.flag);
  if ("hat" in b) return hatGegenstand(s, b.hat);
  if ("nicht" in b) return !erfuellt(s, b.nicht);
  return b.alle.every((c) => erfuellt(s, c));
}

/** Gegenstand aus dem Inventar eines Helden entfernen (erster Fund). */
function nimmGegenstand(s: Spielstand, id: string): boolean {
  for (const h of s.gruppe) {
    const i = h.inventar.findIndex((g) => g.def === id);
    if (i >= 0) {
      h.inventar.splice(i, 1);
      return true;
    }
  }
  return false;
}

// ── Helden ───────────────────────────────────────────────────────────────

/** Schaden ohne Rüstung (Fallen): LP ≤ 0 → bewusstlos, LP ≤ −Ausdauer → tot. */
export function schadeHeld(h: Held, n: number): void {
  if (h.zustaende.includes("tot")) return;
  h.lp -= n;
  if (h.lp <= -h.werte.ausdauer) {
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

/** Zufallsbegegnung nur im Dungeon, Rate aus SCHWIERIGKEIT (× faktor). */
export function zufallsBegegnung(s: Spielstand, k: Karte, faktor = 1): Folge | null {
  const tabelle = k.def.begegnungen;
  if (k.def.ebene < 1 || !tabelle?.length) return null;
  if (!chance(s, SCHWIERIGKEIT[s.schwierigkeit].zufall * faktor)) return null;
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
      if (nimmGegenstand(s, e.nimm)) meldungen.push({ text: `Ihr gebt ${gegenstandName({ def: e.nimm })} ab.` });
    } else if ("gold" in e) {
      s.gold = Math.max(0, s.gold + e.gold);
      meldungen.push({ text: e.gold >= 0 ? `Ihr bekommt ${e.gold} Gold.` : `Ihr zahlt ${-e.gold} Gold.`, ton: "muenzen" });
    } else if ("ep" in e) {
      for (const h of s.gruppe) if (!h.zustaende.includes("tot")) h.ep += e.ep;
      meldungen.push({ text: `Jeder bekommt ${e.ep} Erfahrung.` });
    } else {
      for (const h of s.gruppe) {
        h.zustaende = [];
        h.lp = maxLp(h);
        h.zp = maxZp(h);
      }
      meldungen.push({ text: "Alle sind wieder gesund.", ton: "heilen" });
    }
  }
  return { meldungen, folgen };
}

// ── Betreten einer Zelle ─────────────────────────────────────────────────

/** Ereignis-Kennung für automatische Flags (einmal-Texte, Gesprächs-Effekte, Truhen-Schlösser). */
export function ereignisId(k: Karte, zelle: string, index: number): string {
  return `${k.def.id}:${zelle}:${index}`;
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
        }
        folgen.push({ art: "text", text: e.text });
        break;
      case "kampf":
        if (!hatFlag(s, e.flag)) folgen.push({ art: "kampf", kampf: kampfStart(s, k, e.gruppe, e.flag, e.endgegner) });
        break;
      case "truhe":
        if (!hatFlag(s, e.flag)) folgen.push({ art: "truhe", zelle, index: i });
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
        return { meldungen, folgen };
      }
      case "raetsel":
        if (!hatFlag(s, e.flag)) folgen.push({ art: "raetsel", zelle, index: i });
        break;
      case "laden":
        folgen.push({ art: "laden", gebaeude: e.gebaeude });
        break;
      case "brunnen":
        if (e.flag && hatFlag(s, e.flag)) break;
        for (const h of s.gruppe) {
          if (h.zustaende.includes("tot")) continue;
          h.boni = h.boni.filter((b) => b.wert !== e.wert);
          h.boni.push({ wert: e.wert, bonus: e.bonus, schritte: e.schritte });
        }
        if (e.flag) setzeFlag(s, e.flag);
        folgen.push({ art: "text", text: [...e.text, `${WERT_NAMEN[e.wert]} +${e.bonus} für eine Weile.`] });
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
        folgen.push({ art: "text", text: [`${e.npc} sagt:`, ...e.text] });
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
        // beim Betreten lesen (z. B. vor einem Rätsel); später erneut per Untersuchen
        folgen.push({ art: "text", text: e.text });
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

/** Knopf „Untersuchen ✋“: Wand vor der Gruppe (Inschrift, Hebel, Geheimtür, verschlossene Tür) und Truhe in der Zelle. */
export function untersuche(s: Spielstand): Schrittergebnis {
  const k = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  const meldungen: Meldung[] = [];
  const folgen: Folge[] = [];
  const wand = wandEreignisse(s, k, x, y, blick);
  const vorne = kanteAktuell(s, k, x, y, blick);

  for (const w of wand) if (w.e.art === "inschrift") folgen.push({ art: "text", text: w.e.text });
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
  const zelle = zellSchluessel(x, y);
  ereignisseBei(k, x, y).forEach((e, index) => {
    if (e.art === "truhe" && !hatFlag(s, e.flag) && erfuellt(s, e.wenn)) folgen.push({ art: "truhe", zelle, index });
  });
  if (!meldungen.length && !folgen.length) meldungen.push({ text: "Ihr sucht. Hier ist nichts zu finden." });
  return { meldungen, folgen };
}

// ── Rast & Rätsel ────────────────────────────────────────────────────────

/** Rast: kostet Proviant, heilt LP/ZP, weckt auf; Gift halbiert die Heilung. Dungeon → Zufallsbegegnung möglich. */
export function raste(s: Spielstand): Schrittergebnis {
  if (s.proviant < RAST_PROVIANT) {
    return { meldungen: [{ text: "Ihr habt keinen Proviant. Im Gasthaus gibt es welchen." }], folgen: [] };
  }
  const k = aktuelleKarte(s);
  const ueberfall = zufallsBegegnung(s, k, RAST_BEGEGNUNG_FAKTOR);
  if (ueberfall) return { meldungen: [{ text: "Beim Rasten kommen Monster!" }], folgen: [ueberfall] };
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
