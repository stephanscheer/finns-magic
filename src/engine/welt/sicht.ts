import type { FernZelle, Gebaeude, Kachelsatz, Karte, Marke, ObjektLage, Richtung, SichtObjekt, SichtWand, SichtZelle, Sichtfeld, Spielstand, StadtFlaeche, WandArt, WandDeko } from "../../typen";
import { KARTEN } from "../../welt/index";
import { erfuellt, istTorRaetsel, personBei, personBild, objektWand, truheOffenFlag } from "./bedingung";
import { ereignisseBei, flaecheBei, fuehrtHinab, gegenueber, imFeld, istBegehbar, istFrei, kante, kanteAktuell, kantenFlag, linksVon, rechtsVon, schritt } from "./karte";
import { nachtStaerke } from "../zeit";
import { feldZufall, gelaendeBei, istDraussen, istMauer, ortBei } from "./aussen";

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
/** V101: draußen reicht der Blick weiter (Boden, Bäume & Berge bis zum Horizont-Dunst) */
export const FERN_TIEFE = 8;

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
  hoehle: 4,
  hexenturm: 4,
  tempelruine: 4,
  "uralter-baum": 4,
  zwergentor: 4,
  teleport: 5,
  baum: 6,
  boot: 6,
  marktstand: 6,
  busch: 6,
  leuchtturm: 6,
};

/** V136: Schmuck (Bäume, Boote, Marktstände) – nur zu sehen, nicht anzutippen */
const SCHMUCK: ReadonlySet<SichtObjekt> = new Set(["baum", "boot", "marktstand", "busch", "leuchtturm"]);
export function istSchmuck(o: SichtObjekt): boolean {
  return SCHMUCK.has(o);
}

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
    // V111: Stadt/Burg zeichnet das Gelände (auch fern), kein Objekt
    else if (e.art === "treppe" && e.ort) continue;
    else if (e.art === "treppe" && e.eingang) o = e.eingang;
    else if (e.art === "treppe")
      o = fuehrtHinab(k.def, KARTEN[e.ziel.karte] ?? k.def) ? (istDraussen(k) ? "hoehle" : "treppe-ab") : "treppe-auf";
    else if (e.art === "teleport") o = "teleport";
    else if (e.art === "deko") o = e.objekt;
    if (o && (!best || OBJEKT_RANG[o] < OBJEKT_RANG[best])) best = o;
  }
  // V136: Baum auf seiner Zelle
  if (!best && flaecheBei(k, x, y) === "*") best = "baum";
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

/** V101: Bergfelder verdecken draußen die Sicht dahinter (sie selbst sind zu sehen) */
function verdecktDraussen(z: string): boolean {
  return z === "^" || z === "M" || z === "A";
}

/** Geschäft auf der Zelle (Laden-Ereignis), sonst undefined */
function ladenBei(k: Karte, x: number, y: number): Gebaeude | undefined {
  for (const e of ereignisseBei(k, x, y)) if (e.art === "laden") return e.gebaeude;
  return undefined;
}

/** Sichtfeld für die Ansicht: Tiefe 0–3 × Spalte −2..+2 relativ zu Position & Blick. */
export function sichtfeld(s: Spielstand, k: Karte): Sichtfeld {
  const blick = s.pos.blick;
  const draussen = istDraussen(k);
  // V101: draußen zeigt die Ansicht Wände nur an Mauern & Toren (Gelände selbst sperrt, sieht aber nicht wie eine Wand aus)
  const art = (x: number, y: number, r: Richtung) => (draussen ? kante(k, x, y, r) : kanteAktuell(s, k, x, y, r));
  // V112: Tür in ein Geschäft (diese oder die Nachbarzelle) zeigt dessen eigene Tür; V115: durchschrittene Tür steht offen
  const wand = (x: number, y: number, r: Richtung): SichtWand => {
    // V136: am Kartenrand geht das Wasser weiter (offene See statt Mauer)
    if (!draussen && flaecheBei(k, x, y) === "=" && !imFeld(k, schritt(x, y, r).x, schritt(x, y, r).y)) return "offen";
    const w = SICHT[art(x, y, r)];
    if (w !== "tuer") return w;
    const n = schritt(x, y, r);
    const laden = ladenBei(k, n.x, n.y) ?? ladenBei(k, x, y);
    if (laden) return `tuer-${laden}`;
    return s.flags.includes(kantenFlag("durch", k.def.id, x, y, r)) ? "tuer-offen" : w;
  };
  const zellen: SichtZelle[][] = [];
  for (let t = 0; t <= MAX_TIEFE; t++) {
    const reihe: SichtZelle[] = [];
    for (let v = -2; v <= 2; v++) {
      const { x, y } = zelleRelativ(s, t, v);
      const g = draussen ? gelaendeBei(k, x, y) : "";
      // V136: Wasser & Baum in der Stadt – nicht begehbar, aber offen (Wände ringsum & Objekt sichtbar)
      const frei = !draussen && istFrei(k, x, y);
      if (!frei && (draussen ? !imFeld(k, x, y) || istMauer(g) : !istBegehbar(k, x, y))) {
        reihe.push({ begehbar: false, vorne: "wand", links: "wand", rechts: "wand" });
        continue;
      }
      const zelle: SichtZelle = {
        begehbar: !frei,
        vorne: wand(x, y, blick),
        links: wand(x, y, linksVon(blick)),
        rechts: wand(x, y, rechtsVon(blick)),
      };
      if (frei) zelle.frei = true;
      const flaeche = STADT_FLAECHE[flaecheBei(k, x, y)];
      if (!draussen && flaeche) zelle.flaeche = flaeche;
      if (draussen) {
        zelle.gelaende = g;
        zelle.zufall = feldZufall(x, y);
      }
      const objekt = objektBei(s, k, x, y);
      if (objekt) zelle.objekt = objekt;
      // V66: eigenes Personenbild aus dem Gespräch der Zelle – das gerade gültige (z. B. Königin mit Krone erst nach dem Auftrag)
      if (objekt === "person") {
        const bild = personBild(s, k, x, y);
        if (bild) zelle.person = bild;
      }
      // V77: Person, Brunnen & Sockel stehen an einer Wand ihrer Zelle (sonst frei in der Mitte) → auf der eigenen Zelle immer sichtbar
      if (objekt === "person" || objekt === "brunnen" || objekt === "sockel") {
        const wand = objektWand(k, x, y);
        zelle.objektLage = wand ? objektLage(wand, blick) : "mitte";
      } else if (objekt && istSchmuck(objekt)) {
        // V136: Schmuck steht frei in der Zelle oder (Marktstand) an der Wand des `deko`-Ereignisses
        const deko = ereignisseBei(k, x, y).find((e) => e.art === "deko");
        zelle.objektLage = deko?.art === "deko" && deko.wand ? objektLage(deko.wand, blick) : "mitte";
      }
      const deko = dekoBei(s, k, x, y, blick);
      if (deko) zelle.deko = deko;
      reihe.push(zelle);
    }
    zellen.push(reihe);
  }
  // V86: draußen (Ebene 0) wird es abends dunkler
  const feld: Sichtfeld = { satz: k.def.satz, zellen, dunkel: istDunkel(s, k), nacht: k.def.ebene === 0 && !INNEN.has(k.def.satz) ? nachtStaerke(s) : 0, blick };
  if (k.def.zinnen) feld.zinnen = true;
  if (draussen) {
    feld.draussen = true;
    feld.fern = fernsicht(s, k);
  } else if (k.flaechen && /[=,*%]/.test(k.flaechen)) {
    const flaechen = stadtFlaechen(s, k);
    if (flaechen.length) feld.flaechen = flaechen;
  }
  return feld;
}

function klemme(w: number, n: number): number {
  return Math.min(n - 1, Math.max(0, w));
}

/** V137: Innenräume auf Ebene 0 (Palas) – Kerzenlicht, nachts nicht dunkler */
const INNEN: ReadonlySet<Kachelsatz> = new Set(["palast"]);

/** V136: Stadtfläche → Boden im Sichtfenster (Baum steht auf Wiese) */
const STADT_FLAECHE: Partial<Record<string, StadtFlaeche>> = { "=": "wasser", "*": "wiese", ",": "wiese", "%": "bruecke" };
/** V136: so weit reicht der Blick übers Hafenbecken (Wände zeichnet die Ansicht nur bis Tiefe 3) */
export const STADT_FERN = 6;

/**
 * V136: Wasser-, Wiesen- & Brückenzellen im Blickkegel bis `STADT_FERN` (Kegel wie draußen); `ufer` = Bitmaske
 * (1 fern, 2 nah, 4 links, 8 rechts): beim Wasser die Seiten mit Land (Kaimauer; unter einer Brücke fließt es weiter),
 * bei der Holzbrücke die Seiten mit Wasser (Geländer).
 */
function stadtFlaechen(s: Spielstand, k: Karte): NonNullable<Sichtfeld["flaechen"]> {
  const aus: NonNullable<Sichtfeld["flaechen"]> = [];
  const blick = s.pos.blick;
  const seiten: [Richtung, number][] = [[blick, 1], [gegenueber(blick), 2], [linksVon(blick), 4], [rechtsVon(blick), 8]];
  for (let t = 0; t <= STADT_FERN; t++) {
    const w = Math.min(STADT_FERN, Math.ceil(0.85 * (t + 1)) + 1);
    for (let v = -w; v <= w; v++) {
      const { x, y } = zelleRelativ(s, t, v);
      // jenseits des Kartenrands: offene See, wo der Rand Wasser ist
      const innen = imFeld(k, x, y);
      const flaeche = STADT_FLAECHE[flaecheBei(k, innen ? x : klemme(x, k.breite), innen ? y : klemme(y, k.hoehe))];
      if (!flaeche || (!innen && flaeche !== "wasser")) continue;
      let ufer = 0;
      if (innen && (flaeche === "wasser" || flaeche === "bruecke")) {
        for (const [r, bit] of seiten) {
          const n = schritt(x, y, r);
          if (!imFeld(k, n.x, n.y)) continue;
          const f = flaecheBei(k, n.x, n.y);
          if (flaeche === "wasser" ? f !== "=" && f !== "%" : f === "=") ufer |= bit;
        }
      }
      aus.push({ t, s: v, flaeche, ufer });
    }
  }
  return aus;
}

/** V106: Fluss & Bach – angrenzendes Land ist Ufer (Schilf) */
function istFluss(g: string | undefined): boolean {
  return g === "-" || g === ",";
}

/** V101: Geländezellen im Blickkegel (Spalte |s| ≤ 0,85·(t+1)+1), Tiefe 0–FERN_TIEFE; außerhalb der Karte nichts */
function fernsicht(s: Spielstand, k: Karte): FernZelle[] {
  const aus: FernZelle[] = [];
  for (let t = 0; t <= FERN_TIEFE; t++) {
    const w = Math.min(FERN_TIEFE, Math.ceil(0.85 * (t + 1)) + 1);
    for (let v = -w; v <= w; v++) {
      const { x, y } = zelleRelativ(s, t, v);
      const g = gelaendeBei(k, x, y);
      if (!g) continue;
      const zelle: FernZelle = { t, s: v, gelaende: g, zufall: feldZufall(x, y) };
      if (!istFluss(g) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => istFluss(gelaendeBei(k, x + dx!, y + dy!)))) zelle.ufer = true;
      const ort = ortBei(k, x, y);
      if (ort) zelle.ort = ort;
      aus.push(zelle);
    }
  }
  return aus;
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

/** V146: eigene Markierung setzen (`null` = entfernen); leere Karten verschwinden aus dem Spielstand. */
export function setzeMarke(s: Spielstand, karte: string, x: number, y: number, marke: Marke | null): void {
  const alle = (s.markierungen ??= {});
  const hier = (alle[karte] ??= {});
  if (marke) hier[`${x},${y}`] = marke;
  else delete hier[`${x},${y}`];
  if (!Object.keys(hier).length) delete alle[karte];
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
  const draussen = istDraussen(k);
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
    // V101: draußen sieht man über Wasser & Wiesen; Mauern und Berge verdecken, was dahinter liegt
    if (draussen && (c.t > 0 || c.v !== 0) && verdecktDraussen(gelaendeBei(k, c.x, c.y))) continue;
    const weiter = (r: typeof blick, t: number, v: number) => {
      const n = schritt(c.x, c.y, r);
      const frei = draussen
        ? kante(k, c.x, c.y, r) === "offen" && imFeld(k, n.x, n.y) && !istMauer(gelaendeBei(k, n.x, n.y))
        : kanteAktuell(s, k, c.x, c.y, r) === "offen" && (istBegehbar(k, n.x, n.y) || istFrei(k, n.x, n.y));
      if (frei) offen.push({ ...n, t, v });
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
