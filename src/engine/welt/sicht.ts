import type { Karte, ObjektLage, Richtung, SichtObjekt, SichtWand, SichtZelle, Sichtfeld, Spielstand, WandArt, WandDeko } from "../../typen";
import { KARTEN } from "../../welt/index";
import { erfuellt, istTorRaetsel, personBei, objektWand, truheOffenFlag } from "./bedingung";
import { ereignisseBei, istBegehbar, kanteAktuell, linksVon, rechtsVon, schritt } from "./karte";
import { nachtStaerke } from "../zeit";

/** Wie die Ansicht eine Kante zeichnet: verschlossene Tür sieht aus wie Tür, ungefundene Geheimtür wie Wand. */
const SICHT: Record<WandArt, SichtWand> = {
  offen: "offen",
  wand: "wand",
  tuer: "tuer",
  verschlossen: "tuer",
  geheim: "wand",
  tor: "tor",
};

export const MAX_TIEFE = 3;

/** Welt-Zelle zu (tiefe, versatz) relativ zur Gruppe; versatz > 0 = rechts. */
function zelleRelativ(s: Spielstand, tiefe: number, versatz: number): { x: number; y: number } {
  const { x, y, blick } = s.pos;
  let p = { x, y };
  for (let i = 0; i < tiefe; i++) p = schritt(p.x, p.y, blick);
  const seite = versatz > 0 ? rechtsVon(blick) : linksVon(blick);
  for (let i = 0; i < Math.abs(versatz); i++) p = schritt(p.x, p.y, seite);
  return p;
}

/** Höchstens ein Objekt je Zelle; kleinere Zahl gewinnt (V46). */
const OBJEKT_RANG: Record<SichtObjekt, number> = {
  truhe: 0,
  "truhe-offen": 0,
  "truhe-leer": 0,
  person: 1,
  sockel: 2,
  brunnen: 3,
  "treppe-ab": 4,
  "treppe-auf": 4,
  teleport: 5,
};

/** Sichtbares Objekt einer Zelle (nur Ereignisse mit erfüllter `wenn`-Bedingung, Zustand aus Flags). */
function objektBei(s: Spielstand, k: Karte, x: number, y: number): SichtObjekt | undefined {
  let best: SichtObjekt | undefined;
  for (const e of ereignisseBei(k, x, y)) {
    if (!erfuellt(s, e.wenn)) continue;
    let o: SichtObjekt | undefined;
    // V58: zu → offen (Inhalt drin) → leer (genommen; alte Stände mit gesetztem Flag ebenso)
    if (e.art === "truhe") o = s.flags.includes(e.flag) ? "truhe-leer" : s.flags.includes(truheOffenFlag(e)) ? "truhe-offen" : "truhe";
    else if (e.art === "ende" && !e.heimkehr) o = "sockel";
    // V57: ungelöster Rätselstein (nicht an Tür/Tor) als Sockel sichtbar
    else if (e.art === "raetsel" && !istTorRaetsel(e) && !s.flags.includes(e.flag)) o = "sockel";
    else if (e.art === "brunnen") o = "brunnen";
    else if (e.art === "treppe") o = (KARTEN[e.ziel.karte]?.ebene ?? k.def.ebene) > k.def.ebene ? "treppe-ab" : "treppe-auf";
    else if (e.art === "teleport") o = "teleport";
    if (o && (!best || OBJEKT_RANG[o] < OBJEKT_RANG[best])) best = o;
  }
  // V57: Person, solange mit ihr etwas zu reden ist (Gespräch oder ihre Geschichte)
  if (personBei(s, k, x, y) && (!best || OBJEKT_RANG.person < OBJEKT_RANG[best])) best = "person";
  return best;
}

/** V77: Wand des Objekts relativ zum Blick */
function objektLage(wand: Richtung, blick: Richtung): ObjektLage {
  if (wand === blick) return "vorne";
  if (wand === linksVon(blick)) return "links";
  if (wand === rechtsVon(blick)) return "rechts";
  return "hinten";
}

/** Hebel & Inschriften an den Wänden der Zelle, relativ zum Blick (Hebel vor Inschrift an derselben Wand). */
function dekoBei(s: Spielstand, k: Karte, x: number, y: number, blick: Richtung): SichtZelle["deko"] {
  const seiten: [Richtung, "vorne" | "links" | "rechts"][] = [
    [blick, "vorne"],
    [linksVon(blick), "links"],
    [rechtsVon(blick), "rechts"],
  ];
  let deko: SichtZelle["deko"];
  for (const e of ereignisseBei(k, x, y)) {
    if ((e.art !== "hebel" && e.art !== "inschrift") || !erfuellt(s, e.wenn)) continue;
    const wo = seiten.find(([r]) => r === e.seite)?.[1];
    if (!wo) continue;
    const d: WandDeko = e.art === "inschrift" ? "inschrift" : s.flags.includes(e.flag) ? "hebel-unten" : "hebel";
    deko ??= {};
    if (deko[wo] === undefined || d !== "inschrift") deko[wo] = d;
  }
  return deko;
}

/** V63: dunkel = Dunkelzone/-karte ohne Licht → Sichtfenster schwarz, nichts zu sehen, kein Antippen. */
export function istDunkel(s: Spielstand, k: Karte): boolean {
  return s.licht <= 0 && !!k.dunkel[s.pos.y * k.breite + s.pos.x];
}

/** Sichtfeld für die Ansicht: Tiefe 0–3 × Spalte −2..+2 relativ zu Position & Blick. */
export function sichtfeld(s: Spielstand, k: Karte): Sichtfeld {
  const blick = s.pos.blick;
  const zellen: SichtZelle[][] = [];
  for (let t = 0; t <= MAX_TIEFE; t++) {
    const reihe: SichtZelle[] = [];
    for (let v = -2; v <= 2; v++) {
      const { x, y } = zelleRelativ(s, t, v);
      if (!istBegehbar(k, x, y)) {
        reihe.push({ begehbar: false, vorne: "wand", links: "wand", rechts: "wand" });
        continue;
      }
      const zelle: SichtZelle = {
        begehbar: true,
        vorne: SICHT[kanteAktuell(s, k, x, y, blick)],
        links: SICHT[kanteAktuell(s, k, x, y, linksVon(blick))],
        rechts: SICHT[kanteAktuell(s, k, x, y, rechtsVon(blick))],
      };
      const objekt = objektBei(s, k, x, y);
      if (objekt) zelle.objekt = objekt;
      // V66: eigenes Personenbild aus dem Gespräch der Zelle
      if (objekt === "person") {
        const bild = ereignisseBei(k, x, y).find((e) => e.art === "gespraech" && e.bild);
        if (bild?.art === "gespraech" && bild.bild) zelle.person = bild.bild;
      }
      // V77: Person, Brunnen & Sockel stehen an einer Wand ihrer Zelle (sonst frei in der Mitte) → auf der eigenen Zelle immer sichtbar
      if (objekt === "person" || objekt === "brunnen" || objekt === "sockel") {
        const wand = objektWand(k, x, y);
        zelle.objektLage = wand ? objektLage(wand, blick) : "mitte";
      }
      const deko = dekoBei(s, k, x, y, blick);
      if (deko) zelle.deko = deko;
      reihe.push(zelle);
    }
    zellen.push(reihe);
  }
  // V86: draußen (Ebene 0) wird es abends dunkler
  return { satz: k.def.satz, zellen, dunkel: istDunkel(s, k), nacht: k.def.ebene === 0 ? nachtStaerke(s) : 0 };
}

/** Zelle in einem Bitset je Karte (`gesehen`, `besucht`) setzen: String Länge breite*hoehe, "1" = gesetzt. */
function setzeBit(feld: Record<string, string>, k: Karte, x: number, y: number): void {
  const alt = feld[k.def.id] ?? "0".repeat(k.breite * k.hoehe);
  const i = y * k.breite + x;
  if (alt[i] === "1") return;
  feld[k.def.id] = alt.slice(0, i) + "1" + alt.slice(i + 1);
}

export function istGesehen(s: Spielstand, k: Karte, x: number, y: number): boolean {
  return s.gesehen[k.def.id]?.[y * k.breite + x] === "1";
}

/** V55: Zelle der Gruppe als betreten merken (halbe Zufallsrate beim nächsten Mal). */
export function markiereBesucht(s: Spielstand, k: Karte): void {
  s.besucht ??= {};
  setzeBit(s.besucht, k, s.pos.x, s.pos.y);
}

export function istBesucht(s: Spielstand, k: Karte, x: number, y: number): boolean {
  return s.besucht?.[k.def.id]?.[y * k.breite + x] === "1";
}

/**
 * Zellen im Sichtfeld mit freier Sichtlinie (Automap V10, Objekt antippen V48): `t` Tiefe, `v` Spalte −2..+2.
 * Sichtlinie = von der Gruppe aus nur vorwärts oder seitlich nach außen durch offene Kanten
 * (Wände, geschlossene Türen, Tore und Geheimtüren verdecken), Tiefe 0–3; dunkel (V63) → gar nichts.
 * Sichtkegel: Spalte |v| ≤ Tiefe + 1 (neben der Gruppe nur die direkten Nachbarn), höchstens ±2.
 */
export function sichtbareZellen(s: Spielstand, k: Karte): { x: number; y: number; t: number; v: number }[] {
  if (istDunkel(s, k)) return [];
  const blick = s.pos.blick;
  const links = linksVon(blick);
  const rechts = rechtsVon(blick);
  const offen: { x: number; y: number; t: number; v: number }[] = [{ x: s.pos.x, y: s.pos.y, t: 0, v: 0 }];
  const besucht = new Set<string>();
  const aus: { x: number; y: number; t: number; v: number }[] = [];
  while (offen.length) {
    const c = offen.pop()!;
    const schl = `${c.t},${c.v}`;
    if (besucht.has(schl)) continue;
    besucht.add(schl);
    aus.push(c);
    const weiter = (r: typeof blick, t: number, v: number) => {
      const n = schritt(c.x, c.y, r);
      if (kanteAktuell(s, k, c.x, c.y, r) === "offen" && istBegehbar(k, n.x, n.y)) offen.push({ ...n, t, v });
    };
    if (c.t < MAX_TIEFE) weiter(blick, c.t + 1, c.v);
    const breite = Math.min(2, c.t + 1);
    if (c.v <= 0 && c.v > -breite) weiter(links, c.t, c.v - 1);
    if (c.v >= 0 && c.v < breite) weiter(rechts, c.t, c.v + 1);
  }
  return aus;
}

/** Automap: alle Zellen mit freier Sichtlinie als gesehen markieren (V10). */
export function markiereGesehen(s: Spielstand, k: Karte): void {
  for (const c of sichtbareZellen(s, k)) setzeBit(s.gesehen, k, c.x, c.y);
}
