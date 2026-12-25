import type { Folge, Karte, Meldung, Pos, Richtung, Spielstand } from "../../typen";
import { aktuelleKarte, hatFlag, karte, setzeFlag } from "../spiel";
import { beginneSchonzeit, betrete, tuerEreignis, zufallsBegegnung } from "./ereignisse";
import { erfuellt } from "./bedingung";
import { ereignisseBei, flaecheBei, gegenueber, istBegehbar, istFrei, istRandTor, kanteAktuell, kantenFlag, linksVon, rechtsVon, RICHTUNGEN, schritt, torBei, zellSchluessel } from "./karte";
import { istDraussen, sperre, sperrEreignis } from "./aussen";
import { istBesucht, istDunkel, markiereBesucht, markiereGesehen } from "./sicht";
import { MINUTEN_JE_SCHRITT, vergehe } from "../zeit";

export type Bewegung = "vor" | "zurueck" | "links" | "rechts" | "seitLinks" | "seitRechts";
/** Ergebnis eines Schritts/einer Handlung: Meldungen (Text + Geräusch; leerer Text = nur Geräusch) und Folgen für die UI. */
export type Schrittergebnis = { meldungen: Meldung[]; folgen: Folge[] };

/** Ein ausgeführter Schritt: `von` vorige Position, `nach` Position nach dem Schritt (Ereignis-Zelle). */
export type LetzterSchritt = { von: Pos; nach: Pos };

/**
 * Nach Laden, ungelöstem Rätsel oder Flucht einen Schritt zurück auf `von` – nur wenn die Gruppe noch
 * auf der Ereignis-Zelle `nach` steht (im Kampf gegangen, Treppe, Heimweg → stehen bleiben, ⊥ Sprung).
 */
export function schrittZurueck(s: Spielstand, letzter: LetzterSchritt | null): boolean {
  if (!letzter) return false;
  const { von, nach } = letzter;
  if (s.pos.karte !== nach.karte || s.pos.x !== nach.x || s.pos.y !== nach.y || von.karte !== nach.karte) return false;
  s.pos = { ...von };
  return true;
}

/**
 * V94/V139: Aus einem Gebäude (Laden, Wohnhaus) hinaus (Stephan: „muss mich erst drehen, das nervt“): steht die Gruppe auf einer
 * Laden-Zelle (auch nach dem Laden eines Spielstands), tritt sie durch die Tür vor das Haus und schaut auf die Straße.
 * Sonst nichts. true = hinausgegangen.
 */
export function ausGebaeude(s: Spielstand): boolean {
  const k = aktuelleKarte(s);
  const { x, y } = s.pos;
  if (!istLaden(k, x, y)) return false;
  for (const r of RICHTUNGEN) {
    if (kanteAktuell(s, k, x, y, r) === "wand") continue;
    const n = schritt(x, y, r);
    if (!istBegehbar(k, n.x, n.y)) continue;
    s.pos = { karte: k.def.id, x: n.x, y: n.y, blick: r };
    return true;
  }
  return false;
}

function richtung(b: Exclude<Bewegung, "links" | "rechts">, blick: Richtung): Richtung {
  return b === "vor" ? blick : b === "zurueck" ? gegenueber(blick) : b === "seitLinks" ? linksVon(blick) : rechtsVon(blick);
}

const stoss = (text: string, folgen: Folge[] = []): Schrittergebnis => ({ meldungen: [{ text, ton: "stoss" }], folgen });

/** Laden oder Wohnhaus (V139): Tür fällt hinter euch zu, hinaus geht es von selbst */
function istLaden(k: Karte, x: number, y: number): boolean {
  return ereignisseBei(k, x, y).some((e) => e.art === "laden" || e.art === "haus");
}

/** V57: Rätsel, das dieses Tor öffnet (auf dieser oder der Nachbarzelle) → beim Versuch durchzugehen erneut stellen. */
function torRaetsel(s: Spielstand, x: number, y: number, r: Richtung): Folge[] {
  const k = aktuelleKarte(s);
  const flag = kantenFlag("tor", k.def.id, x, y, r);
  const n = schritt(x, y, r);
  for (const [cx, cy] of [[x, y], [n.x, n.y]] as const) {
    const i = ereignisseBei(k, cx, cy).findIndex((e) => e.art === "raetsel" && e.flag === flag && erfuellt(s, e.wenn));
    if (i >= 0) return [{ art: "raetsel", zelle: zellSchluessel(cx, cy), index: i }];
  }
  return [];
}

/** Zeit vergeht: Uhr läuft (V86), Licht & zeitweise Boni zählen herunter, Gift kostet 1 LP je Schritt (nie unter 1 LP). */
function schrittZeit(s: Spielstand): void {
  vergehe(s, MINUTEN_JE_SCHRITT);
  if (s.licht > 0) s.licht--;
  for (const h of s.gruppe) {
    for (const b of h.boni) b.schritte--;
    h.boni = h.boni.filter((b) => b.schritte > 0);
    if (h.zustaende.includes("vergiftet") && !h.zustaende.includes("tot") && h.lp > 1) h.lp--;
  }
}

/**
 * V101: Durch ein Tor in die andere Karte (Stadttor → Stadtfeld draußen, V111). Zählt als Schritt; Ereignisse am Ziel
 * laufen (außer dem Eingang zurück), danach Schonzeit (keine Zufallsbegegnung direkt vor dem Tor).
 */
function durchsTor(s: Spielstand, ziel: Pos): Schrittergebnis {
  s.pos = { ...ziel };
  s.statistik.schritte++;
  schrittZeit(s);
  const k = karte(ziel.karte);
  markiereBesucht(s, k);
  markiereGesehen(s, k);
  const e = betrete(s, k, true);
  beginneSchonzeit(s);
  return { meldungen: [{ text: "Ihr geht durch das Tor.", ton: "tuer" }, ...e.meldungen], folgen: e.folgen };
}

/** V7: ⊥ durch Wand/geschlossene Tür; links/rechts = drehen. Löst Ereignisse & Zufallsbegegnungen aus. */
export function bewege(s: Spielstand, b: Bewegung): Schrittergebnis {
  const k = aktuelleKarte(s);
  if (b === "links" || b === "rechts") {
    s.pos.blick = b === "links" ? linksVon(s.pos.blick) : rechtsVon(s.pos.blick);
    markiereGesehen(s, k);
    return { meldungen: [{ text: "", ton: "drehen" }], folgen: [] };
  }
  const { x, y } = s.pos;
  const lichtVorher = s.licht;
  const dunkelVorher = istDunkel(s, k);
  const r = richtung(b, s.pos.blick);
  const art = kanteAktuell(s, k, x, y, r);
  const ziel = schritt(x, y, r);

  if (art === "verschlossen") {
    const t = b === "vor" ? tuerEreignis(s, k, x, y, r) : undefined;
    return stoss("Die Tür ist verschlossen.", t ? [{ art: "tuerZu", zelle: t.zelle, index: t.index }] : []);
  }
  // Türen öffnen sich nur, wenn die Gruppe auf sie zugeht; V115: eine offen stehende (schon durchschrittene) Tür geht
  // auch rückwärts und seitwärts (Stephan: „durch eine geöffnete Tür sollte ich auch rückwärts durchkommen“)
  if (art === "tuer" && b !== "vor" && !hatFlag(s, kantenFlag("durch", k.def.id, x, y, r))) return stoss("Dreht euch zur Tür, um sie zu öffnen.");
  // V101: Tor in eine andere Karte (Stadttor ↔ Außenwelt) bzw. verschlossenes Tor mit eigenem Satz
  const tor = art === "tor" ? torBei(k, x, y, r) : undefined;
  if (tor) {
    if (!tor.ziel || !erfuellt(s, tor.wenn)) return stoss(tor.text ?? "Das Tor ist zu.");
    if (b !== "vor") return stoss("Dreht euch zum Tor.");
    return durchsTor(s, tor.ziel);
  }
  if (art === "tor" && istRandTor(k, x, y, r)) return stoss("Das Stadttor ist zu.");
  if (art === "tor") return stoss("Ein Gitter versperrt den Weg.", torRaetsel(s, x, y, r));
  // V101/V102: draußen sagt das Gelände, warum es nicht weitergeht (Wasser, Berg, Sektor zu, Troll …)
  const grund = istDraussen(k) ? sperre(s, k, ziel.x, ziel.y) : null;
  if (grund) return stoss(grund);
  // V136: Hafenbecken & Bäume in der Stadt
  if (art === "offen" && istFrei(k, ziel.x, ziel.y)) return stoss(flaecheBei(k, ziel.x, ziel.y) === "=" ? "Dort ist Wasser." : "Dort steht ein Baum.");
  if ((art !== "offen" && art !== "tuer") || !istBegehbar(k, ziel.x, ziel.y)) return stoss("Hier ist eine Wand.");
  const zu = sperrEreignis(s, k, ziel.x, ziel.y);
  if (zu) return stoss(zu);

  const meldungen: Meldung[] = [{ text: "", ton: art === "tuer" ? "tuer" : "schritt" }];
  // V115: durch eine Tür gegangen → sie bleibt offen (nicht bei Geschäften: die Ladentür fällt hinter euch zu)
  if (art === "tuer" && !istLaden(k, x, y) && !istLaden(k, ziel.x, ziel.y)) setzeFlag(s, kantenFlag("durch", k.def.id, x, y, r));
  s.pos.x = ziel.x;
  s.pos.y = ziel.y;
  s.statistik.schritte++;
  schrittZeit(s);
  // V55: Schonzeit zählt je Schritt herunter; solange sie läuft, keine Zufallsbegegnung
  const schonzeit = (s.ruhe ?? 0) > 0;
  if (schonzeit) s.ruhe = s.ruhe! - 1;
  const schonBetreten = istBesucht(s, k, ziel.x, ziel.y);
  markiereBesucht(s, k);
  markiereGesehen(s, k);
  const e = betrete(s, k);
  meldungen.push(...e.meldungen);
  const folgen = e.folgen;
  // keine Begegnung auf Treppe (Frage, V120) oder nach Teleport (setzt neue Schonzeit, auch auf derselben Karte)
  if (!folgen.length && !schonzeit && !s.ruhe && s.pos.karte === k.def.id) {
    const zufall = zufallsBegegnung(s, k, schonBetreten);
    if (zufall) {
      meldungen.push({ text: "Monster greifen an!" });
      folgen.push(zufall);
    }
  }
  // V63: Licht geht aus bzw. Gruppe kommt ins Dunkle (auch über Treppe/Teleport)
  if (istDunkel(s, aktuelleKarte(s))) {
    if (lichtVorher > 0 && s.licht === 0) meldungen.push({ text: "Das Licht ist aus!" });
    else if (!dunkelVorher) meldungen.push({ text: "Es ist stockdunkel. Zaubere Licht oder nimm eine Fackel." });
  }
  return { meldungen, folgen };
}
