import type { Gebaeude, Kachelsatz, MonsterBild, ObjektLage, SichtObjekt, SichtWand, Sichtfeld, WandDeko } from "../typen";
import { DEKO_FORMEN, OBJEKT_FORMEN, schattieren } from "./objekte";
import slotsJson from "./slots.json";
import { SILHOUETTEN } from "./silhouetten";
import {
  dunstAnteil,
  dunstFarbe,
  FORM_SEITE,
  gelaendeSprites,
  SPRITE_BILD,
  spriteRechteck,
  zeichneDraussenBoden,
  zeichneForm,
  zeichneHimmel,
  zeichneMauer,
  zeichneSterne,
  zeichneStadtFlaeche,
  WASSER_FARBE,
  WASSER_TOENUNG,
  WIESE_FARBE,
  WIESE_TOENUNG,
  type BodenArt,
  type GelaendeSprite,
} from "./gelaende";

// ── Slot-Geometrie (einzige Quelle: slots.json, V9) ──────────────────────

export type Rechteck = { x: number; y: number; w: number; h: number };
export type SlotArt = "front" | "links" | "rechts" | "boden" | "decke";
export type Slot = {
  art: SlotArt;
  tiefe: number;
  spalte: number;
  /** Ecken im Uhrzeigersinn ab oben links (Bildschirm-Koordinaten, ungeschnitten) */
  ecken: [number, number][];
  /** Bildausschnitt im Canvas = Größe der vorgerenderten Datei */
  rahmen: Rechteck;
};
export type SlotsDatei = {
  breite: number;
  hoehe: number;
  kamera: { brennweite: number; z0: number; mitteX: number; mitteY: number; halbeHoehe: number; zNah: number };
  /** Licht-Abfall mit der Tiefe (Fackel/Laterne) */
  abdunklung: { a: number; b: number; exponent: number };
  /** je Satz: Nebelfarbe (Ferne), Nebel-Beginn/-Ende (Tiefe), Lichtfarbe nah */
  atmosphaere: Record<Kachelsatz, { nebel: Rgb; nebelAb: number; nebelBis: number; licht: Rgb }>;
  /** Objekte auf dem Boden (Weltmaß); Tiefe 0 steht knapp vor der Gruppe bei z = tiefe0Z */
  objekte: {
    tiefe0Z: number;
    /**
     * stehend: `hoehe` = Höhe des Bildinhalts (Weltmaß, Wand = 2·halbeHoehe), Breite aus dem Seitenverhältnis;
     * flach: `breite` × `hoehe` = Fläche auf dem Boden. `tiefe0` = auch in der eigenen Zelle zeichnen.
     */
    formen: Record<SichtObjekt, { hoehe: number; breite?: number; tiefe0: boolean; vorne?: boolean }>;
    /** `vorne`-Objekte (Person, Brunnen) stehen so weit hinter der Vorderkante ihrer Zelle (V66) */
    vorderkante: number;
  };
  /**
   * Monster stehen auf dem Boden der Zellmitte ihrer Entfernung: `groesse` = Höhe des Bildinhalts (Weltmaß),
   * `rand` Abstand zur Wand, `ueberlappung` erlaubte Überdeckung Nachbarn (Anteil), `raumExtra` mehr Platz
   * zur Seite, wenn dort offener Raum ist, `luecke` Abstand nebeneinander.
   */
  monster: { groesse: Record<MonsterBild, number>; rand: number; ueberlappung: number; raumExtra: number; luecke: number };
  texturen: Record<SlotArt, string[]>;
  /** V112: eigene Geschäftstüren je Satz (`tuer-<gebaeude>`, nur wo die Slot-Art „tuer“ hat) */
  ladenTueren: Partial<Record<Kachelsatz, Gebaeude[]>>;
  /** null = Slot liegt ganz außerhalb des Bildes */
  slots: Record<string, Slot | null>;
};
export const SLOTS = slotsJson as unknown as SlotsDatei;

/** Interne Auflösung des Sichtfensters (16:10), CSS skaliert. */
export const BREITE = SLOTS.breite;
export const HOEHE = SLOTS.hoehe;
/** Obergrenze drawImage je Bild inkl. Objekte (V8) */
export const MAX_DRAWIMAGE = 60;

export type MonsterImBild = {
  bild: MonsterBild;
  toenung?: string;
  entfernung: 1 | 2 | 3;
  /** −1 links, 0 Mitte, 1 rechts */
  spalte: -1 | 0 | 1;
  /** 0–1, 1 = voll sichtbar (Tod-Effekt blendet aus) */
  deckkraft?: number;
  /** Treffer-Blinken */
  blinkt?: boolean;
};

export function slotId(art: SlotArt, tiefe: number, spalte: number): string {
  if (art === "boden" || art === "decke") return art;
  const s = spalte === 0 ? "0" : (spalte > 0 ? "p" : "m") + Math.abs(spalte);
  return `${art}-${tiefe}-${s}`;
}
/** Dateiname ohne Endung; gleiche Regel wie `datei_name` in scripts/waende.py */
export function dateiName(slot: string, textur: string): string {
  return slot === textur ? slot : `${slot}-${textur}`;
}
/** Sätze unter freiem Himmel (Stadt, Burg): keine Decke, der gemalte Himmel wie draußen (B18) */
const HIMMEL_SAETZE: Record<Kachelsatz, boolean> = { stadt: true, burg: true, hafen: true, stein: false, kristall: false, kanal: false, palast: false, kerker: false, moor: true, tempel: false, hexe: false, elfen: true, baum: false };
/** Alle vorgerenderten Dateien eines Satzes laut slots.json (V112: plus seine Geschäftstüren; B18: ohne Himmels-Decke) */

export function slotDateien(satz: Kachelsatz): { slot: string; textur: string; datei: string }[] {
  const liste: { slot: string; textur: string; datei: string }[] = [];
  const laeden = (SLOTS.ladenTueren[satz] ?? []).map((g) => `tuer-${g}`);
  for (const [slot, def] of Object.entries(SLOTS.slots)) {
    // B18: unter freiem Himmel keine Decke – dort malt der Renderer den Himmel
    if (!def || (def.art === "decke" && HIMMEL_SAETZE[satz])) continue;
    const texturen = SLOTS.texturen[def.art];
    for (const textur of texturen.includes("tuer") ? [...texturen, ...laeden] : texturen) {
      liste.push({ slot, textur, datei: `${dateiName(slot, textur)}.webp` });
    }
  }
  return liste;
}

/**
 * Farbe in Tiefe z: Licht-Abfall, dann Übergang in die Nebelfarbe des Satzes
 * (gleiche Formel wie `licht_und_nebel` in scripts/waende.py).
 */
/** Abdunklung in Tiefe z: Helligkeit (Fackel-/Tageslicht-Abfall) & Nebelanteil des Kachelsatzes */
function tiefenAnteile(z: number, satz: Kachelsatz): { hell: number; nebelAnteil: number } {
  const d = SLOTS.abdunklung;
  const at = SLOTS.atmosphaere[satz];
  const hell = Math.min(1, (d.a / (z + d.b)) ** d.exponent);
  const t = Math.min(1, Math.max(0, (z - at.nebelAb) / (at.nebelBis - at.nebelAb)));
  return { hell, nebelAnteil: t * t * (3 - 2 * t) };
}

export function inTiefe(farbe: Rgb, z: number, satz: Kachelsatz): Rgb {
  const { hell, nebelAnteil: f } = tiefenAnteile(z, satz);
  const nebel = SLOTS.atmosphaere[satz].nebel;
  return [0, 1, 2].map((i) => farbe[i]! * hell * (1 - f) + nebel[i]! * f) as Rgb;
}

/** Weltpunkt (x quer, y Höhe über Augenhöhe, z Tiefe) → Bildschirm */
function projiziere(x: number, y: number, z: number): [number, number] {
  const k = SLOTS.kamera;
  return [k.mitteX + (k.brennweite * x) / z, k.mitteY - (k.brennweite * y) / z];
}

/**
 * Standtiefe: Zellmitte; Tiefe 0 (eigene Zelle) knapp vor der Gruppe;
 * `vorne`-Objekte (Person, Brunnen) an der Vorderkante ihrer Zelle → wirken direkt davor (V66).
 */
function objektZ(tiefe: number, objekt?: SichtObjekt): number {
  if (tiefe === 0) return SLOTS.objekte.tiefe0Z;
  if (objekt && SLOTS.objekte.formen[objekt].vorne) return SLOTS.kamera.z0 + tiefe - 1 + SLOTS.objekte.vorderkante;
  return SLOTS.kamera.z0 + tiefe - 0.5;
}

/** V77: Abstand eines Wand-Objekts (Person, Brunnen, Sockel) von seiner Wand (Zellbreite 1) */
const WANDABSTAND = 0.2;

/** V77: auf der eigenen Zelle steht ein Wand-Objekt immer vor der Gruppe, zur Seite seiner Wand versetzt */
const VERSATZ_EIGENE_ZELLE = 0.35;

/**
 * Standpunkt (quer x, Tiefe z) eines Objekts. Mit Lage (V77) steht es an seiner Wand: vorne knapp vor der
 * Wand gegenüber, hinten an der Vorderkante, links/rechts an der Seitenwand. Auf der eigenen Zelle immer
 * sichtbar: direkt vor der Gruppe, Wand links/rechts → zu dieser Seite versetzt. null = nicht im Bild.
 */
function standort(tiefe: number, spalte: number, objekt?: SichtObjekt, lage?: ObjektLage): { x: number; z: number } | null {
  if (!objekt || !lage) return { x: spalte, z: objektZ(tiefe, objekt) };
  const z0 = SLOTS.kamera.z0;
  if (tiefe === 0) {
    // Nachbarzellen neben der Gruppe: hinter der eigenen Seitenwand bzw. außerhalb des Bildes
    if (spalte !== 0) return null;
    const x = lage === "links" ? -VERSATZ_EIGENE_ZELLE : lage === "rechts" ? VERSATZ_EIGENE_ZELLE : 0;
    return { x, z: z0 - WANDABSTAND };
  }
  if (lage === "mitte") return { x: spalte, z: objektZ(tiefe, objekt) };
  if (lage === "vorne") return { x: spalte, z: z0 + tiefe - WANDABSTAND };
  if (lage === "hinten") return { x: spalte, z: z0 + tiefe - 1 + WANDABSTAND };
  const seite = lage === "links" ? -1 : 1;
  return { x: spalte + seite * (0.5 - WANDABSTAND), z: z0 + tiefe - 0.5 };
}

/** Bild-Schlüssel: Person mit eigener Bild-id → `person-<id>` (V66), sonst die Objekt-id */
/** V136: Bäume & Büsche der Stadt nutzen die Bilder der Außenwelt */
const OBJEKT_BILD: Partial<Record<SichtObjekt, string>> = { baum: "gelaende-baum", busch: "gelaende-busch" };
function bildSchluessel(objekt: SichtObjekt, person?: string): string {
  return objekt === "person" && person ? `person-${person}` : (OBJEKT_BILD[objekt] ?? objekt);
}

/**
 * Bildinhalt (Alpha-Begrenzung) geladener Objekt-Bilder je Bild-Schlüssel in Bild-Pixeln; einmal beim Laden ermittelt.
 * Modulweit, damit `objektRechteck` dieselbe Größe liefert wie das Zeichnen.
 */
const BILD_INHALT = new Map<string, Inhalt>();

/** Schlüssel des Bildes, das tatsächlich gezeichnet wird: eigenes Personenbild, sonst Grundbild */
function wirksamerSchluessel(objekt: SichtObjekt, person?: string): string {
  const eigen = bildSchluessel(objekt, person);
  return BILD_INHALT.has(eigen) ? eigen : objekt;
}

/**
 * Bildinhalt in Bild-Pixeln + Standlinie `fuss` (y): unterste Zeile mit nennenswert deckender Breite.
 * Dünne, kaum sichtbare Reste darunter (z. B. schlecht freigestellte Spinnenbeine, Schatten) hängen
 * beim Zeichnen unter die Bodenlinie, statt das Bild schweben zu lassen.
 */
type Inhalt = Rechteck & { fuss: number };

/** Seitenverhältnis (Breite / Höhe bis zur Standlinie) eines stehenden Objekts: Bildinhalt, sonst gezeichnete Form */
function seitenverhaeltnis(objekt: SichtObjekt, person?: string): number {
  const inhalt = BILD_INHALT.get(wirksamerSchluessel(objekt, person));
  if (inhalt) return inhalt.w / (inhalt.fuss - inhalt.y);
  const form = OBJEKT_FORMEN[objekt];
  return form.flach ? 1 : form.breite / form.hoehe;
}

/** Ungeschnittenes Bildschirm-Rechteck eines Objekts, genau wie gezeichnet (Unterkante = Boden der Standtiefe) */
function objektBox(tiefe: number, spalte: number, objekt?: SichtObjekt, person?: string, lage?: ObjektLage): Rechteck {
  const k = SLOTS.kamera;
  const ort = standort(tiefe, spalte, objekt, lage);
  if (!ort) return { x: k.mitteX, y: k.mitteY, w: 0, h: 0 };
  const z = ort.z;
  const [x, unten] = projiziere(ort.x, -k.halbeHoehe, z);
  // ohne Objekt: allgemeines Antipp-Feld um die Zellmitte
  if (!objekt) {
    const feld = (0.7 * k.brennweite) / z;
    return { x: x - feld / 2, y: unten - feld, w: feld, h: feld };
  }
  const mass = SLOTS.objekte.formen[objekt];
  // hohe Objekte stehen in ihrer Zelle; ist die Gruppe dort, sind sie nicht im Bild (V57) – außer Wand-Objekte (V77)
  if (tiefe === 0 && !mass.tiefe0 && !lage) return { x, y: unten, w: 0, h: 0 };
  if (OBJEKT_FORMEN[objekt].flach) {
    const breite = mass.breite ?? mass.hoehe;
    const [x0, nah] = projiziere(spalte - breite / 2, -k.halbeHoehe, z - mass.hoehe / 2);
    const [x1] = projiziere(spalte + breite / 2, -k.halbeHoehe, z - mass.hoehe / 2);
    const [, fern] = projiziere(spalte, -k.halbeHoehe, z + mass.hoehe / 2);
    return { x: x0, y: fern, w: x1 - x0, h: nah - fern };
  }
  const h = (k.brennweite * mass.hoehe) / z;
  const w = h * seitenverhaeltnis(objekt, person);
  return { x: x - w / 2, y: unten - h, w, h };
}

/** Objekte mit Leuchtschein im Bild (FLUX-Feld `leuchten`): nur deren Rand wird weich ausgeblendet (B17) */
const LEUCHTEND: ReadonlySet<SichtObjekt> = new Set(["sockel"]);

/**
 * Bild-Sprites mit Leuchtschein (`LEUCHTEND`): Schein, der am Bildrand abgeschnitten ist, links/rechts/oben weich
 * ausblenden (destination-in, einmal im Cache); unten bleibt hart, dort stehen die Füße. B17: ⊥ für feste Dinge –
 * sonst schimmert hinter Truhe & Co. am Rand die Landschaft durch.
 */
function randWeich(ctx: CanvasRenderingContext2D, c: Leinwand): void {
  const rand = 0.08;
  ctx.globalCompositeOperation = "destination-in";
  const quer = ctx.createLinearGradient(0, 0, c.width, 0);
  quer.addColorStop(0, "rgba(0,0,0,0)");
  quer.addColorStop(rand, "#000");
  quer.addColorStop(1 - rand, "#000");
  quer.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = quer;
  ctx.fillRect(0, 0, c.width, c.height);
  const hoch = ctx.createLinearGradient(0, 0, 0, c.height);
  hoch.addColorStop(0, "rgba(0,0,0,0)");
  hoch.addColorStop(rand, "#000");
  hoch.addColorStop(1, "#000");
  ctx.fillStyle = hoch;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-over";
}

/** Zeichen-Rechteck: Stand-Rechteck (bis zur Bodenlinie) + was im Bild unter der Standlinie hängt */
function mitUnterhang(stand: Rechteck, inhalt: Inhalt | undefined): Rechteck {
  if (!inhalt) return stand;
  const unter = (stand.h * (inhalt.y + inhalt.h - inhalt.fuss)) / (inhalt.fuss - inhalt.y);
  return { x: stand.x, y: stand.y, w: stand.w, h: stand.h + unter };
}

/** Alpha-Begrenzung & Standlinie eines Bildes (auf kleiner Kopie, einmal beim Laden) */
function bildInhalt(img: HTMLImageElement): Inhalt {
  const s = Math.min(1, 128 / Math.max(img.width, img.height));
  const c = leinwand(img.width * s, img.height * s);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const daten = ctx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width;
  let y0 = c.height;
  let x1 = -1;
  let y1 = -1;
  const deckend: number[] = [];
  for (let y = 0; y < c.height; y++) {
    let zeile = 0;
    for (let x = 0; x < c.width; x++) {
      const a = daten[(y * c.width + x) * 4 + 3] ?? 0;
      if (a > 160) zeile++;
      if (a <= 40) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    deckend.push(zeile);
  }
  if (x1 < 0) return { x: 0, y: 0, w: img.width, h: img.height, fuss: img.height };
  // Standlinie: unterste Zeile, die ≥ 6 % so breit deckt wie die breiteste
  const breiteste = Math.max(...deckend);
  let fussZeile = y1;
  while (fussZeile > y0 && (deckend[fussZeile] ?? 0) < breiteste * 0.06) fussZeile--;
  const bx = Math.max(0, Math.floor(x0 / s));
  const by = Math.max(0, Math.floor(y0 / s));
  const bh = Math.min(img.height, Math.ceil((y1 + 1) / s)) - by;
  return { x: bx, y: by, w: Math.min(img.width, Math.ceil((x1 + 1) / s)) - bx, h: bh, fuss: Math.min(by + bh, Math.ceil((fussZeile + 1) / s)) };
}

/**
 * Bildschirm-Rechteck (Canvas-Koordinaten, aufs Bild geschnitten) eines Objekts in Zelle (tiefe 0–3, spalte −2..+2)
 * → Objekt antippen (V48). Mit `objekt` genau die gezeichnete Fläche, sonst ein allgemeines Feld um die Zellmitte.
 */
export function objektRechteck(tiefe: number, spalte: number, objekt?: SichtObjekt, person?: string, lage?: ObjektLage): Rechteck {
  const b = objektBox(tiefe, spalte, objekt, person, lage);
  const x0 = Math.max(0, b.x);
  const y0 = Math.max(0, b.y);
  const x1 = Math.min(BREITE, b.x + b.w);
  const y1 = Math.min(HOEHE, b.y + b.h);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

/** Bildinhalt (Alpha-Begrenzung) geladener Monster-Bilder, einmal beim Laden ermittelt */
const MONSTER_INHALT = new Map<MonsterBild, Inhalt>();
/** Lage der zuletzt gezeichneten Monster "<entfernung>|<spalte>" (Bildinhalt, Canvas-Koordinaten) */
const MONSTER_LAGE = new Map<string, Rechteck>();

function monsterSeitenverhaeltnis(bild: MonsterBild): number {
  const inhalt = MONSTER_INHALT.get(bild);
  const s = SILHOUETTEN[bild];
  return inhalt ? inhalt.w / (inhalt.fuss - inhalt.y) : s.breite / s.hoehe;
}

/** Bodenbreite (Welt-x) in der Zellmitte der Entfernung: Gangbreite, zu offenen Nachbarzellen etwas mehr (V59) */
function bodenBreite(entfernung: number, sicht: Sichtfeld | null): [number, number] {
  const m = SLOTS.monster;
  let links = -0.5 + m.rand;
  let rechts = 0.5 - m.rand;
  const reihe = sicht?.zellen[entfernung];
  const mitte = reihe?.[2];
  if (mitte?.links === "offen" && reihe?.[1]?.begehbar) links -= m.raumExtra;
  if (mitte?.rechts === "offen" && reihe?.[3]?.begehbar) rechts += m.raumExtra;
  return [links, rechts];
}

/**
 * Eine Reihe nebeneinander stehender Monster: Füße auf dem Boden der Zellmitte, alle innerhalb der Bodenbreite;
 * zu breit → alle gleich verkleinert, dann leicht überlappend. Ergebnis je Spalte: Bildinhalt-Rechteck.
 */
function reiheAnordnen(entfernung: number, reihe: { spalte: number; bild: MonsterBild }[], sicht: Sichtfeld | null): Map<number, Rechteck> {
  const m = SLOTS.monster;
  const k = SLOTS.kamera;
  const sortiert = [...reihe].sort((a, b) => a.spalte - b.spalte);
  const [links, rechts] = bodenBreite(entfernung, sicht);
  const platz = rechts - links;
  const breiten = sortiert.map((r) => m.groesse[r.bild] * monsterSeitenverhaeltnis(r.bild));
  const summe = breiten.reduce((a, b) => a + b, 0);
  const n = sortiert.length;
  const bedarf = n > 1 ? summe * (1 - m.ueberlappung) : summe;
  const skala = Math.min(1, platz / bedarf);
  const b = breiten.map((w) => w * skala);
  const gesamt = b.reduce((a, c) => a + c, 0);
  // passt mit Lücke → mittig zusammen; sonst gleichmäßig überlappen
  const abstand = gesamt + m.luecke * (n - 1) <= platz ? m.luecke : n > 1 ? (platz - gesamt) / (n - 1) : 0;
  const breiteGruppe = gesamt + abstand * (n - 1);
  let x = Math.min(Math.max(-breiteGruppe / 2, links), rechts - breiteGruppe);
  const z = k.z0 + entfernung - 0.5;
  const px = k.brennweite / z;
  const unten = k.mitteY + px * k.halbeHoehe;
  const lage = new Map<number, Rechteck>();
  sortiert.forEach((r, i) => {
    const w = b[i]! * px;
    const h = m.groesse[r.bild] * skala * px;
    lage.set(r.spalte, { x: k.mitteX + x * px, y: unten - h, w, h });
    x += b[i]! + abstand;
  });
  return lage;
}

/**
 * Bildschirm-Rechteck (Canvas-Koordinaten, Bildinhalt) eines Monsters → Ziel antippen, Effekte.
 * Liefert die Lage aus dem letzten `zeichne`; vorher eine Standard-Reihe (drei Monster im Gang).
 */
export function monsterRechteck(entfernung: 1 | 2 | 3, spalte: -1 | 0 | 1): Rechteck {
  const r =
    MONSTER_LAGE.get(`${entfernung}|${spalte}`) ??
    reiheAnordnen(entfernung, [-1, 0, 1].map((s) => ({ spalte: s, bild: "kobold" as const })), null).get(spalte)!;
  return { ...r };
}

// ── Platzhalter-Farben (wenn public/wand fehlt, V34) ─────────────────────

export type Rgb = [number, number, number];
const PLATZHALTER: Record<Kachelsatz, { wand: Rgb; fuge: Rgb; tuer: Rgb; boden: Rgb; decke: Rgb }> = {
  stein: { wand: [112, 100, 86], fuge: [52, 46, 40], tuer: [104, 64, 34], boden: [78, 72, 64], decke: [58, 54, 50] },
  stadt: { wand: [150, 134, 108], fuge: [70, 45, 26], tuer: [92, 56, 30], boden: [86, 84, 80], decke: [22, 24, 58] },
  kristall: { wand: [56, 62, 110], fuge: [110, 190, 240], tuer: [60, 52, 82], boden: [48, 50, 74], decke: [34, 36, 66] },
  burg: { wand: [128, 126, 120], fuge: [62, 60, 56], tuer: [96, 62, 34], boden: [96, 94, 88], decke: [22, 24, 58] },
  hafen: { wand: [196, 190, 176], fuge: [110, 104, 96], tuer: [52, 74, 104], boden: [112, 108, 100], decke: [22, 24, 58] },
  kanal: { wand: [84, 74, 62], fuge: [40, 36, 30], tuer: [70, 60, 46], boden: [46, 66, 62], decke: [36, 34, 30] },
  palast: { wand: [176, 150, 112], fuge: [96, 74, 50], tuer: [120, 60, 36], boden: [128, 52, 44], decke: [70, 46, 28] },
  kerker: { wand: [78, 78, 80], fuge: [36, 36, 38], tuer: [60, 52, 46], boden: [70, 66, 56], decke: [44, 44, 46] },
  moor: { wand: [118, 104, 82], fuge: [64, 54, 40], tuer: [96, 84, 66], boden: [104, 96, 82], decke: [22, 24, 58] },
  tempel: { wand: [120, 146, 132], fuge: [60, 80, 72], tuer: [100, 120, 110], boden: [60, 110, 130], decke: [70, 92, 96] },
  hexe: { wand: [104, 100, 96], fuge: [50, 46, 44], tuer: [92, 60, 36], boden: [84, 62, 44], decke: [60, 44, 32] },
  elfen: { wand: [196, 178, 140], fuge: [110, 94, 66], tuer: [150, 122, 80], boden: [150, 126, 88], decke: [22, 24, 58] },
  baum: { wand: [110, 76, 52], fuge: [56, 38, 26], tuer: [120, 84, 52], boden: [86, 62, 42], decke: [64, 46, 32] },
};
/** V113: Dachfarbe je Satz (Ziegel in der Stadt); fehlt → kein Dach */
const DACH: Partial<Record<Kachelsatz, Rgb>> = { stadt: [168, 74, 48], hafen: [178, 84, 54], moor: [168, 142, 84], elfen: [96, 132, 70] };
/** V137: Zinnen – Teile je Wandbreite (Zinne, Lücke, … Zinne) und Tiefe der Lücken (Anteil der Wandhöhe) */
const ZINNEN_TEILE = 7;
const ZINNEN_TIEFE = 0.2;
type Welt = [number, number, number];
/** Firsthöhe über der Mauerkrone und Tiefe der Dachfläche (Weltmaß) */
const DACH_HOEHE = 0.55;
const DACH_TIEFE = 0.5;
function rgb(c: Rgb): string {
  return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}

/** Sprite-Höhe im Cache je Entfernung (spart Speicher & Zeit beim Zeichnen) */
const SPRITE_HOEHE: Record<1 | 2 | 3, number> = { 1: 460, 2: 280, 3: 200 };

type Leinwand = HTMLCanvasElement;
type WandTeil = { art: "wand"; id: string; slot: Slot; textur: SichtWand; deko?: WandDeko };
type ObjektTeil = { art: "objekt"; objekt: SichtObjekt; tiefe: number; spalte: number; person?: string; lage?: ObjektLage };
/** Sprite-Höhe im Cache je Tiefe */
const OBJEKT_HOEHE = [700, 300, 200, 150];

function leinwand(w: number, h: number): Leinwand {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Hängt ein Bild länger, gilt es als fehlgeschlagen (später neuer Versuch) */
const BILD_ZEITLIMIT_MS = 15000;
/** Nach einem Fehlschlag frühestens so viel später erneut laden */
const BILD_WIEDERHOLEN_MS = 4000;

function ladeBild(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((fertig) => {
    const img = new Image();
    img.decoding = "async";
    const uhr = setTimeout(() => {
      img.onload = img.onerror = null;
      fertig(null);
    }, BILD_ZEITLIMIT_MS);
    img.onload = () => {
      clearTimeout(uhr);
      fertig(img);
    };
    img.onerror = () => {
      clearTimeout(uhr);
      fertig(null);
    };
    img.src = url;
  });
}

/** Geteilter Bildspeicher aller Renderer (Erkundung & Kampf): URL → Bild. Ein neuer Bildschirm lädt nichts neu (V76). */
const BILDER = new Map<string, HTMLImageElement>();
const BILDER_LADEND = new Map<string, Promise<HTMLImageElement | null>>();
/** URL → Zeitpunkt des letzten Fehlschlags (ms) */
const BILDER_FEHLER = new Map<string, number>();

/** Bild einmal laden (gleichzeitige Anfragen teilen sich den Vorgang); Fehlschlag → frühestens nach BILD_WIEDERHOLEN_MS erneut */
function ladeGeteilt(url: string): Promise<HTMLImageElement | null> {
  const da = BILDER.get(url);
  if (da) return Promise.resolve(da);
  const laeuft = BILDER_LADEND.get(url);
  if (laeuft) return laeuft;
  const fehler = BILDER_FEHLER.get(url);
  if (fehler !== undefined && Date.now() - fehler < BILD_WIEDERHOLEN_MS) return Promise.resolve(null);
  const p = ladeBild(url).then((img) => {
    BILDER_LADEND.delete(url);
    if (img) {
      BILDER.set(url, img);
      BILDER_FEHLER.delete(url);
    } else BILDER_FEHLER.set(url, Date.now());
    return img;
  });
  BILDER_LADEND.set(url, p);
  return p;
}

/** Geteilten Bildspeicher leeren (Tests: jeder Fall mit eigenem `Image`) */
export function leereBildspeicher(): void {
  BILDER.clear();
  BILDER_LADEND.clear();
  BILDER_FEHLER.clear();
}

function wandUrl(satz: Kachelsatz, datei: string): string {
  return `wand/${satz}/${datei}`;
}

/** Alle Wand-, Boden- und Deckenbilder eines Kachelsatzes in den geteilten Speicher laden */
export function ladeKachelsatz(satz: Kachelsatz): Promise<void> {
  return Promise.all(slotDateien(satz).map(({ datei }) => ladeGeteilt(wandUrl(satz, datei)))).then(() => undefined);
}

function objektUrl(schluessel: string): string {
  return `objekte/${schluessel}.webp`;
}

/** V81: Objekt- und Personenbilder (`objekte/<schlüssel>.webp`) und Monsterbilder vorab in den geteilten Speicher laden */
export function ladeFigurenbilder(objekte: string[], monster: readonly MonsterBild[]): Promise<void> {
  return Promise.all([...objekte.map((o) => ladeGeteilt(objektUrl(o))), ...monster.map((m) => ladeGeteilt(`monster/${m}.webp`))]).then(
    () => undefined,
  );
}

/** Zeichnet Gang & Monster in ein Canvas (BREITE×HOEHE). Lädt Slot-Bilder aus public/wand/<satz>/, sonst Platzhalter. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  /** URLs, auf deren Laden dieser Renderer wartet (danach neu zeichnen) */
  private readonly wartet = new Set<string>();
  /** Kachelsätze, deren Vorladen dieser Renderer schon angestoßen hat */
  private readonly saetze = new Set<Kachelsatz>();
  private neuGeplant = false;
  private readonly sprites = new Map<string, Leinwand>();
  private letzte: { sicht: Sichtfeld; monster: MonsterImBild[] } | null = null;
  /** V101: draußen – Figuren & Monster im hellen Dunst statt im Dunkel der Ferne */
  private draussen = false;
  /** V137: Zwischenbild für Mauern mit Zinnen; ob die Karte Zinnen hat */
  private zinnenLeinwand: Leinwand | null = null;
  private zinnen = false;
  /** V136: Zwischenbild der Stadtflächen (einmal angelegt, je Bild geleert) */
  private flaechenLeinwand: Leinwand | null = null;
  /** V101: Dunkelheit draußen in Stufen 0–4 (Dunstfarbe der gecachten Sprites) */
  private nachtStufe = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = BREITE;
    canvas.height = HOEHE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    this.ctx = ctx;
  }

  /** Bilder eines Kachelsatzes laden; erfüllt, wenn alle da (bzw. fehlgeschlagen) sind */
  lade(satz: Kachelsatz): Promise<void> {
    return ladeKachelsatz(satz);
  }

  /** Letztes Bild erneut zeichnen (z. B. nachdem der Browser den Canvas-Inhalt verworfen hat) */
  neuZeichnen(): void {
    if (this.letzte) this.zeichne(this.letzte.sicht, this.letzte.monster);
  }

  /** Neu zeichnen im nächsten Frame; mehrere Anlässe (z. B. viele fertig geladene Bilder) → ein Zeichnen */
  private planeNeuZeichnen(): void {
    if (this.neuGeplant) return;
    this.neuGeplant = true;
    const los = () => {
      this.neuGeplant = false;
      this.neuZeichnen();
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(los);
    else queueMicrotask(los);
  }

  /**
   * Bild aus dem geteilten Speicher. Fehlt es: laden, danach `geladen` + neu zeichnen (je Bild, nicht erst wenn alle da sind).
   * `wiederholen`: Fehlschlag → nach BILD_WIEDERHOLEN_MS neu zeichnen und dabei erneut laden (Wände fehlen nie absichtlich).
   */
  private bild(url: string, geladen?: (img: HTMLImageElement) => void, wiederholen = false): HTMLImageElement | null {
    const img = BILDER.get(url);
    if (img) return img;
    if (!this.wartet.has(url)) {
      this.wartet.add(url);
      void ladeGeteilt(url).then((img) => {
        this.wartet.delete(url);
        if (img) {
          geladen?.(img);
          this.planeNeuZeichnen();
        } else if (wiederholen && this.canvas.isConnected) {
          setTimeout(() => {
            if (this.canvas.isConnected) this.planeNeuZeichnen();
          }, BILD_WIEDERHOLEN_MS + 50);
        }
      });
    }
    return null;
  }

  private wandBild(satz: Kachelsatz, datei: string): HTMLImageElement | null {
    return this.bild(wandUrl(satz, datei), undefined, true);
  }

  zeichne(sicht: Sichtfeld, monster: MonsterImBild[] = []): void {
    this.letzte = { sicht, monster };
    this.draussen = !!sicht.draussen;
    this.zinnen = !!sicht.zinnen;
    this.nachtStufe = this.draussen ? Math.round((sicht.nacht ?? 0) * 4) : 0;
    if (!this.saetze.has(sicht.satz)) {
      this.saetze.add(sicht.satz);
      void ladeKachelsatz(sicht.satz);
    }
    const ctx = this.ctx;
    const teile = this.sichtbareTeile(sicht, monster.length);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    // V101: draußen Gelände-Figuren (Bäume, Berge …), je Tiefe vor den Wänden & Objekten dieser Tiefe
    const gelaende = sicht.draussen && !sicht.dunkel ? gelaendeSprites(sicht) : [];
    if (sicht.dunkel) {
      // Dunkelheit ohne Licht (V63): schwarz, nur ganz schwacher Boden-Schimmer direkt vor der Gruppe
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, BREITE, HOEHE);
      this.bodenSchimmer(sicht.satz);
    } else if (sicht.draussen) {
      // V101: Taghimmel mit Wolken (nachts Sterne), Boden je Zelle nach Gelände bis zum Horizont
      zeichneHimmel(ctx, sicht.nacht ?? 0, this.bild("img/himmel/tag.webp"), sicht.blick);
      this.himmelNacht(sicht.nacht ?? 0);
      zeichneSterne(ctx, sicht.nacht ?? 0);
      zeichneDraussenBoden(ctx, sicht, this.bodenTextur);
      for (const p of gelaende) if (p.tiefe > 3) this.gelaendeFigur(p);
    } else {
      ctx.fillStyle = rgb(SLOTS.atmosphaere[sicht.satz].nebel);
      ctx.fillRect(0, 0, BREITE, HOEHE);
      if (HIMMEL_SAETZE[sicht.satz]) {
        // B18: Stadt & Burg unter demselben gemalten Himmel wie draußen (Tageszeit, Sterne, dreht mit dem Blick)
        zeichneHimmel(ctx, sicht.nacht ?? 0, this.bild("img/himmel/tag.webp"), sicht.blick);
        this.himmelNacht(sicht.nacht ?? 0);
        zeichneSterne(ctx, sicht.nacht ?? 0);
      } else this.flaeche(sicht.satz, "decke");
      this.flaeche(sicht.satz, "boden");
      if (sicht.flaechen) this.stadtBoden(sicht.satz, sicht.flaechen);
    }

    MONSTER_LAGE.clear();
    for (const e of [1, 2, 3]) {
      const reihe = monster.filter((m) => m.entfernung === e);
      if (!reihe.length) continue;
      for (const [spalte, r] of reiheAnordnen(e, reihe, sicht)) MONSTER_LAGE.set(`${e}|${spalte}`, r);
    }

    // V123: im Kampf steht nichts vor den Monstern – Objekt oder Gelände-Figur bis zur Tiefe eines Monsters,
    // die sein Bild überdeckt (davor oder daneben in seiner Zelle), wird weggelassen
    const lagen = [...MONSTER_LAGE].map(([schluessel, r]) => ({ e: Number(schluessel.split("|")[0]), r }));
    const vorMonster = (tiefe: number, r: Rechteck): boolean =>
      lagen.some(({ e, r: m }) => tiefe <= e && r.x < m.x + m.w && r.x + r.w > m.x && r.y < m.y + m.h && r.y + r.h > m.y);
    for (let t = 3; t >= 0; t--) {
      for (const p of gelaende) if (p.tiefe === t) this.gelaendeFigur(p, lagen.length ? vorMonster : undefined);
      for (const teil of teile) {
        if (teil.art === "wand" && teil.slot.tiefe === t) this.wand(sicht.satz, teil);
        else if (teil.art === "objekt" && teil.tiefe === t) {
          if (lagen.length && vorMonster(t, objektRechteck(t, teil.spalte, teil.objekt, teil.person, teil.lage))) continue;
          this.objekt(sicht.satz, teil);
        }
      }
      if (t === 0) continue;
      const hier = monster.filter((m) => m.entfernung === t).sort((a, b) => Math.abs(b.spalte) - Math.abs(a.spalte));
      for (const m of hier) this.monster(m, sicht.satz, sicht.dunkel);
    }
    // V86: nachts ist auch alles andere dunkler (Himmel schon stärker)
    const nacht = sicht.nacht ?? 0;
    if (nacht > 0) {
      ctx.fillStyle = `rgba(6, 8, 22, ${0.45 * nacht})`;
      ctx.fillRect(0, 0, BREITE, HOEHE);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * V101: Baum, Busch, Fels oder Berg – Bild `objekte/gelaende-*.webp`, solange es fehlt die gezeichnete Form.
   * `weglassen`: V123 im Kampf – Figur überdeckt ein Monster → nicht zeichnen (Mauern & Dächer bleiben)
   */
  private gelaendeFigur(p: GelaendeSprite, weglassen?: (tiefe: number, r: Rechteck) => boolean): void {
    if (p.art === "mauer" || p.art === "dach") {
      zeichneMauer(this.ctx, p, this.dunst());
      return;
    }
    const schluessel = p.bild ?? SPRITE_BILD[p.art];
    const bild = schluessel ? this.ladeObjektBild(schluessel) : null;
    const inhalt = bild && schluessel ? BILD_INHALT.get(schluessel) : undefined;
    const seite = bild && inhalt ? inhalt.w / inhalt.h : FORM_SEITE[p.art];
    const r = spriteRechteck(p, seite);
    if (r.w < 1 || r.x > BREITE || r.x + r.w < 0 || weglassen?.(p.tiefe, r)) return;
    const sprite = this.gelaendeSprite(p, bild, schluessel);
    const ctx = this.ctx;
    if (p.spiegeln) {
      ctx.save();
      ctx.translate(r.x + r.w, r.y);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0, r.w, r.h);
      ctx.restore();
    } else ctx.drawImage(sprite, r.x, r.y, r.w, r.h);
  }

  /** Figur als Sprite je Art & Tiefe (Dunst der Tiefe eingerechnet), gecacht */
  private gelaendeSprite(p: GelaendeSprite, bild: HTMLImageElement | null, schluessel: string | undefined): Leinwand {
    const key = `gelaende|${p.art}|${schluessel ?? ""}|${p.tiefe}|${bild ? "bild" : "form"}|${this.nachtStufe}`;
    const vorhanden = this.sprites.get(key);
    if (vorhanden) return vorhanden;
    const h = OBJEKT_HOEHE[p.tiefe] ?? 150;
    const inhalt = bild && schluessel ? BILD_INHALT.get(schluessel) : undefined;
    const seite = bild && inhalt ? inhalt.w / inhalt.h : FORM_SEITE[p.art];
    const c = leinwand(Math.max(1, Math.round(h * seite)), h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    if (bild && inhalt) {
      ctx.drawImage(bild, inhalt.x, inhalt.y, inhalt.w, inhalt.h, 0, 0, c.width, c.height);
      // Bäume: Grasfleck am Fuß des Bildes ausblenden (der Boden kommt aus dem Gelände);
      // Berge: graue Geröllkante am Fuß weich in den Boden laufen lassen (⊥ harte waagrechte Linie)
      const fuss = p.art === "baum" || p.art === "tanne" || p.art === "birke" ? 0.07 : schluessel === "gelaende-berg" ? 0.16 : 0;
      if (fuss) {
        const g = ctx.createLinearGradient(0, c.height * (1 - fuss), 0, c.height);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,1)");
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = g;
        ctx.fillRect(0, c.height * (1 - fuss), c.width, c.height * fuss);
        ctx.globalCompositeOperation = "source-over";
      }
      // Schneeberg & Gipfel: Bergbild kühler bzw. dunkler
      if (p.art !== "berg" && schluessel === "gelaende-berg") {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = p.art === "gipfel" ? "rgba(30,26,40,0.35)" : "rgba(220,232,255,0.3)";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalCompositeOperation = "source-over";
      }
    } else zeichneForm(ctx, p.art, c.width, c.height);
    const anteil = dunstAnteil(SLOTS.kamera.z0 + p.tiefe - 0.5);
    if (anteil > 0) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = rgb(this.dunst());
      ctx.globalAlpha = anteil;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    this.sprites.set(key, c);
    return c;
  }

  /**
   * V105: Boden-Textur `img/boden/<art>.webp` als wiederholtes Muster, Tönung eingebrannt (je Renderer gecacht);
   * fehlt das Bild → null (Farbe)
   */
  private readonly bodenMuster = new Map<string, CanvasPattern>();
  private readonly bodenTextur = (art: BodenArt, toenung: string | undefined): CanvasPattern | null => {
    const key = `${art}|${toenung ?? ""}`;
    const vorhanden = this.bodenMuster.get(key);
    if (vorhanden) return vorhanden;
    const bild = this.bild(`img/boden/${art}.webp`);
    if (!bild) return null;
    let quelle: HTMLImageElement | Leinwand = bild;
    if (toenung) {
      const c = leinwand(bild.width, bild.height);
      const cx = c.getContext("2d");
      if (!cx) throw new Error("Canvas 2D nicht verfügbar");
      cx.drawImage(bild, 0, 0);
      cx.fillStyle = toenung;
      cx.fillRect(0, 0, c.width, c.height);
      quelle = c;
    }
    const muster = this.ctx.createPattern(quelle, "repeat");
    if (muster) this.bodenMuster.set(key, muster);
    return muster;
  };

  /** V101: Dunstfarbe der aktuellen Nacht-Stufe */
  private dunst(): Rgb {
    return dunstFarbe(this.nachtStufe / 4);
  }

  /** V86: Himmel (Decke draußen) je nach Tageszeit dunkler */
  private himmelNacht(nacht: number): void {
    const r = SLOTS.slots.decke?.rahmen;
    if (!r || nacht <= 0) return;
    this.ctx.fillStyle = `rgba(2, 3, 12, ${0.7 * nacht})`;
    this.ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  /**
   * Wände & Objekte nah→fern sammeln, Verdecktes weglassen (Bildschirm-x-Bereiche), Budget V8 einhalten,
   * Ergebnis fern→nah sortiert. Innerhalb einer Tiefe: Frontwände, dann je Spalte von außen nach innen
   * erst die Seitenwände der Zelle, dann ihr Objekt (steht vor der eigenen, hinter den inneren Seitenwänden).
   */
  private sichtbareTeile(sicht: Sichtfeld, monsterAnzahl: number): (WandTeil | ObjektTeil)[] {
    const teile: (WandTeil | ObjektTeil)[] = [];
    // im Dunkeln ohne Licht ist nichts zu sehen (V63)
    if (sicht.dunkel) return teile;
    let bedeckt: [number, number][] = [];
    const istBedeckt = (x0: number, x1: number) => bedeckt.some(([a, b]) => a <= x0 && b >= x1);
    for (let t = 0; t <= 3; t++) {
      const neu: [number, number][] = [];
      for (let s = -2; s <= 2; s++) {
        const zelle = sicht.zellen[t]?.[s + 2];
        if (!zelle?.begehbar && !zelle?.frei) continue;
        const kandidaten: ["front" | "links" | "rechts", SichtWand][] = [["front", zelle.vorne]];
        if (s <= 0) kandidaten.push(["links", zelle.links]);
        if (s >= 0) kandidaten.push(["rechts", zelle.rechts]);
        for (const [art, wand] of kandidaten) {
          if (wand === "offen") continue;
          const id = slotId(art, t, s);
          const slot = SLOTS.slots[id];
          if (!slot) continue;
          const x0 = slot.rahmen.x;
          const x1 = slot.rahmen.x + slot.rahmen.w;
          if (istBedeckt(x0, x1)) continue;
          const seite = art === "front" ? "vorne" : art;
          teile.push({ art: "wand", id, slot, textur: wand, deko: wand === "wand" ? zelle.deko?.[seite] : undefined });
          // Gitter & offene Tür verdecken nicht: man sieht hindurch (V115)
          if (wand !== "tor" && wand !== "tuer-offen") neu.push([x0, x1]);
        }
        if (zelle.objekt) {
          const r = objektRechteck(t, s, zelle.objekt, zelle.person, zelle.objektLage);
          if (r.w > 0 && r.h > 0 && !istBedeckt(r.x, r.x + r.w)) {
            teile.push({ art: "objekt", objekt: zelle.objekt, tiefe: t, spalte: s, person: zelle.person, lage: zelle.objektLage });
          }
        }
      }
      bedeckt = vereinige(bedeckt, neu);
    }
    // Budget: Decke + Boden + Monster + Wände + Objekt-Bilder ≤ MAX_DRAWIMAGE → fernste Teile zuerst weglassen
    let frei = MAX_DRAWIMAGE - 2 - monsterAnzahl;
    const behalten = teile.filter((teil) => {
      if (teil.art === "objekt" && !this.objektKostet(teil.objekt)) return true;
      return frei-- > 0;
    });
    const tiefe = (x: WandTeil | ObjektTeil) => (x.art === "wand" ? x.slot.tiefe : x.tiefe);
    const spalte = (x: WandTeil | ObjektTeil) => Math.abs(x.art === "wand" ? x.slot.spalte : x.spalte);
    const phase = (x: WandTeil | ObjektTeil) => (x.art === "wand" && x.slot.art === "front" ? 0 : 1);
    const rang = (x: WandTeil | ObjektTeil) => (x.art === "wand" ? 0 : 1);
    return behalten.sort(
      (a, b) => tiefe(b) - tiefe(a) || phase(a) - phase(b) || spalte(b) - spalte(a) || rang(a) - rang(b),
    );
  }

  /** braucht das Objekt ein drawImage? (stehend immer, flach nur mit eigenem Bild) */
  private objektKostet(objekt: SichtObjekt): boolean {
    return !OBJEKT_FORMEN[objekt].flach || BILDER.has(`objekte/${objekt}.webp`);
  }

  private objekt(satz: Kachelsatz, teil: ObjektTeil): void {
    const ctx = this.ctx;
    const z = standort(teil.tiefe, teil.spalte, teil.objekt, teil.lage)?.z ?? objektZ(teil.tiefe, teil.objekt);
    const mass = SLOTS.objekte.formen[teil.objekt];
    const form = OBJEKT_FORMEN[teil.objekt];
    const { bild, schluessel, laedt } = this.objektBild(teil.objekt, teil.person);
    // V81: solange das eigene Bild lädt, nichts zeichnen – kein kurz sichtbares fremdes Bild bzw. Ersatzform
    if (laedt) return;
    const px = SLOTS.kamera.brennweite / z;
    if (form.flach) {
      // flach auf dem Boden: Fläche um die Zellmitte, u quer, v von nah nach fern
      const breite = mass.breite ?? mass.hoehe;
      const boden = (u: number, v: number, y = 0): [number, number] =>
        projiziere(teil.spalte + (u - 0.5) * breite, y - SLOTS.kamera.halbeHoehe, z + (v - 0.5) * mass.hoehe);
      if (bild) {
        const b = objektBox(teil.tiefe, teil.spalte, teil.objekt);
        const inhalt = BILD_INHALT.get(schluessel) ?? { x: 0, y: 0, w: bild.width, h: bild.height };
        ctx.drawImage(bild, inhalt.x, inhalt.y, inhalt.w, inhalt.h, b.x, b.y, b.w, b.h);
        return;
      }
      form.zeichne(ctx, boden, (c) => rgb(inTiefe(c, z, satz)), px);
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    const b = mitUnterhang(objektBox(teil.tiefe, teil.spalte, teil.objekt, teil.person, teil.lage), bild ? BILD_INHALT.get(schluessel) : undefined);
    ctx.drawImage(this.objektSprite(teil.objekt, schluessel, satz, teil.tiefe, bild), b.x, b.y, b.w, b.h);
  }

  /**
   * Bild eines Objekts: Person mit eigener Bild-id → `objekte/person-<id>.webp`, Rückfall `objekte/person.webp`,
   * sonst `objekte/<id>.webp`; fehlt alles → null (gezeichnete Form). Lädt beim ersten Bedarf.
   * `laedt`: das nächste Bild der Kette lädt noch (V81) – erst nach einem Fehlschlag kommt der Rückfall dran.
   */
  private objektBild(objekt: SichtObjekt, person?: string): { bild: HTMLImageElement | null; schluessel: string; laedt: boolean } {
    for (const schluessel of new Set([bildSchluessel(objekt, person), objekt])) {
      const bild = this.ladeObjektBild(schluessel);
      if (bild) return { bild, schluessel, laedt: false };
      if (typeof Image !== "undefined" && !BILDER_FEHLER.has(objektUrl(schluessel))) return { bild: null, schluessel, laedt: true };
    }
    return { bild: null, schluessel: objekt, laedt: false };
  }

  private ladeObjektBild(schluessel: string): HTMLImageElement | null {
    const img = this.bild(objektUrl(schluessel), () => {
      for (const key of [...this.sprites.keys()]) if (key.startsWith(`objekt|${schluessel}|`) || key.startsWith("gelaende|")) this.sprites.delete(key);
    });
    // Bildinhalt einmal je Bild, auch wenn es vorgeladen (ohne diesen Renderer) in den Speicher kam
    if (img && !BILD_INHALT.has(schluessel)) BILD_INHALT.set(schluessel, bildInhalt(img));
    return img;
  }

  /** Stehendes Objekt als Sprite, nach Tiefe abgedunkelt bzw. im Dunst (gecacht je Bild-Schlüssel) */
  private objektSprite(objekt: SichtObjekt, schluessel: string, satz: Kachelsatz, tiefe: number, bild: HTMLImageElement | null): Leinwand {
    const key = `objekt|${schluessel}|${satz}|${tiefe}|${this.draussen ? `d${this.nachtStufe}` : ""}`;
    const vorhanden = this.sprites.get(key);
    if (vorhanden) return vorhanden;
    const h = OBJEKT_HOEHE[tiefe] ?? 150;
    const form = OBJEKT_FORMEN[objekt];
    const inhalt = BILD_INHALT.get(schluessel);
    const c = leinwand(h * (bild && inhalt ? inhalt.w / inhalt.h : seitenverhaeltnis(objekt)), h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    if (bild && inhalt) {
      ctx.drawImage(bild, inhalt.x, inhalt.y, inhalt.w, inhalt.h, 0, 0, c.width, c.height);
      if (LEUCHTEND.has(objekt)) randWeich(ctx, c);
    } else if (!form.flach) {
      ctx.scale(c.width / form.breite, c.height / form.hoehe);
      form.zeichne(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      schattieren(ctx, c.width, c.height);
    }
    this.nebeln(ctx, c, objektZ(tiefe, objekt), satz);
    this.sprites.set(key, c);
    return c;
  }

  /** Sprite wie die Wände nach Tiefe abdunkeln bzw. in den Dunst tauchen (source-atop) */
  private nebeln(ctx: CanvasRenderingContext2D, c: Leinwand, z: number, satz: Kachelsatz): void {
    if (this.draussen) {
      const anteil = dunstAnteil(z);
      if (anteil <= 0) return;
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = anteil;
      ctx.fillStyle = rgb(this.dunst());
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    // erst abdunkeln (Licht-Abfall), dann in den Nebel tauchen – auch heller Dunst (Hafen) wie bei den Wänden
    const { hell, nebelAnteil } = tiefenAnteile(z, satz);
    ctx.globalCompositeOperation = "source-atop";
    if (hell < 1) {
      ctx.globalAlpha = (1 - hell) * 0.85;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    if (nebelAnteil > 0) {
      ctx.globalAlpha = nebelAnteil;
      ctx.fillStyle = rgb(SLOTS.atmosphaere[satz].nebel);
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  /**
   * V136: Wasser & Wiese der Stadt über dem Pflasterboden (fern → nah), wie die Wände nach Tiefe abgedunkelt
   * und im Nebel; am Rand des Wassers eine Kaimauer aus Stein.
   */
  private stadtBoden(satz: Kachelsatz, flaechen: NonNullable<Sichtfeld["flaechen"]>): void {
    this.flaechenLeinwand ??= leinwand(BREITE, HOEHE);
    const c = this.flaechenLeinwand;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, BREITE, HOEHE);
    for (const f of [...flaechen].sort((a, b) => b.t - a.t)) {
      const wasser = f.flaeche === "wasser";
      const muster = f.flaeche === "bruecke" ? null : this.bodenTextur(wasser ? "wasser" : "gras", wasser ? WASSER_TOENUNG : WIESE_TOENUNG);
      zeichneStadtFlaeche(ctx, f, muster, wasser ? WASSER_FARBE : WIESE_FARBE);
    }
    // Abdunklung hängt nur von der Tiefe ab, also von der Bildzeile: ein Verlauf über alle Flächen (source-atop)
    const k = SLOTS.kamera;
    const schwarz = ctx.createLinearGradient(0, k.mitteY, 0, HOEHE);
    const nebel = ctx.createLinearGradient(0, k.mitteY, 0, HOEHE);
    const n = SLOTS.atmosphaere[satz].nebel;
    const stufen = 16;
    for (let i = 0; i <= stufen; i++) {
      const anteil = i / stufen;
      const y = k.mitteY + (HOEHE - k.mitteY) * anteil;
      const z = y > k.mitteY ? (k.brennweite * k.halbeHoehe) / (y - k.mitteY) : 1e6;
      const { hell, nebelAnteil } = tiefenAnteile(z, satz);
      schwarz.addColorStop(anteil, `rgba(0,0,0,${1 - hell})`);
      nebel.addColorStop(anteil, `rgba(${n[0]},${n[1]},${n[2]},${nebelAnteil})`);
    }
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = schwarz;
    ctx.fillRect(0, k.mitteY, BREITE, HOEHE - k.mitteY);
    ctx.fillStyle = nebel;
    ctx.fillRect(0, k.mitteY, BREITE, HOEHE - k.mitteY);
    ctx.globalCompositeOperation = "source-over";
    this.ctx.drawImage(c, 0, 0);
  }

  private flaeche(satz: Kachelsatz, art: "boden" | "decke"): void {
    const slot = SLOTS.slots[art];
    if (!slot) return;
    const r = slot.rahmen;
    const bild = this.wandBild(satz, `${dateiName(art, art)}.webp`);
    if (bild) {
      this.ctx.drawImage(bild, r.x, r.y, r.w, r.h);
      return;
    }
    const farbe = PLATZHALTER[satz][art];
    const horizont = art === "boden" ? r.y : r.y + r.h;
    const rand = art === "boden" ? r.y + r.h : r.y;
    const g = this.ctx.createLinearGradient(0, horizont, 0, rand);
    g.addColorStop(0, rgb(SLOTS.atmosphaere[satz].nebel));
    g.addColorStop(0.25, rgb(inTiefe(farbe, SLOTS.kamera.z0 + 3, satz)));
    g.addColorStop(1, rgb(inTiefe(farbe, SLOTS.kamera.z0 - 0.5, satz)));
    this.ctx.fillStyle = g;
    this.ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  /** Ganz schwacher Schimmer des Bodens direkt vor der Gruppe, nach oben ins Schwarze */
  private bodenSchimmer(satz: Kachelsatz): void {
    const ctx = this.ctx;
    const slot = SLOTS.slots.boden;
    const bild = this.wandBild(satz, `${dateiName("boden", "boden")}.webp`);
    if (!slot || !bild) return;
    const r = slot.rahmen;
    ctx.globalAlpha = 0.12;
    ctx.drawImage(bild, r.x, r.y, r.w, r.h);
    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, HOEHE * 0.72, 0, HOEHE);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, r.y, BREITE, r.h);
  }

  private wand(satz: Kachelsatz, teil: WandTeil): void {
    const r = teil.slot.rahmen;
    const bild = this.wandBild(satz, `${dateiName(teil.id, teil.textur)}.webp`);
    if (bild && this.zinnen && teil.textur === "wand") this.zinnenWand(bild, teil.slot);
    else if (bild) this.ctx.drawImage(bild, r.x, r.y, r.w, r.h);
    else this.platzhalterWand(satz, teil);
    if (teil.deko) this.deko(satz, teil.slot, teil.deko);
    const dach = DACH[satz];
    if (dach && !this.draussen && teil.textur !== "tor") this.dach(satz, teil.slot, dach);
  }

  /**
   * V137: Mauer mit Zinnen – Wandbild in ein Zwischenbild, oben Lücken ausschneiden (perspektivisch richtig:
   * gleich breite Zinnen in Weltmaß), dann aufs Bild; durch die Lücken sieht man, was dahinter schon gemalt ist.
   */
  private zinnenWand(bild: HTMLImageElement, slot: Slot): void {
    const r = slot.rahmen;
    this.zinnenLeinwand ??= leinwand(BREITE, HOEHE);
    const ctx = this.zinnenLeinwand.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(r.x, r.y, r.w, r.h);
    ctx.drawImage(bild, r.x, r.y, r.w, r.h);
    const [ol, or, ur, ul] = slot.ecken as [[number, number], [number, number], [number, number], [number, number]];
    const hl = ul[1] - ol[1];
    const hr = ur[1] - or[1];
    // Weltanteil w (0 links … 1 rechts) → Punkt auf Ober-/Unterkante; Gewicht ∝ 1/z ∝ Bildhöhe der Kante
    const auf = (a: [number, number], b: [number, number], w: number): [number, number] => {
      const ga = (1 - w) * hl;
      const gb = w * hr;
      return [(a[0] * ga + b[0] * gb) / (ga + gb), (a[1] * ga + b[1] * gb) / (ga + gb)];
    };
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    for (let i = 1; i < ZINNEN_TEILE; i += 2) {
      const w0 = i / ZINNEN_TEILE;
      const w1 = (i + 1) / ZINNEN_TEILE;
      const o0 = auf(ol, or, w0);
      const o1 = auf(ol, or, w1);
      const u0 = auf(ul, ur, w0);
      const u1 = auf(ul, ur, w1);
      const tief = (o: [number, number], u: [number, number]): [number, number] => [o[0] + (u[0] - o[0]) * ZINNEN_TIEFE, o[1] + (u[1] - o[1]) * ZINNEN_TIEFE];
      ctx.beginPath();
      ctx.moveTo(o0[0], o0[1] - 2);
      ctx.lineTo(o1[0], o1[1] - 2);
      ctx.lineTo(...tief(o1, u1));
      ctx.lineTo(...tief(o0, u0));
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    this.ctx.drawImage(this.zinnenLeinwand, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
  }

  /**
   * V113: Dach über einer Hauswand, die zur Gruppe zeigt – Ziegelfläche von der Mauerkrone schräg nach hinten hinauf,
   * Ziegelreihen, dunkle Traufe, heller First. Nur Pfade, kein Bild. V140: auch über Seitenwänden (steigt von der Gasse
   * weg nach außen); das Dach ist steiler als der Blick von der Gasse zur Traufe, sonst sähe man es nur von unten.
   */
  private dach(satz: Kachelsatz, slot: Slot, farbe: Rgb): void {
    const k = SLOTS.kamera;
    const hh = k.halbeHoehe;
    const first = hh + DACH_HOEHE;
    const D = DACH_TIEFE;
    const zellen = this.letzte?.sicht.zellen;
    const zelle = (t: number, s: number) => zellen?.[t]?.[s + 2];
    const mauer = (w: SichtWand | undefined) => w !== undefined && w !== "offen" && w !== "tor";
    const { tiefe: t, spalte: s } = slot;
    if (slot.art === "front") {
      const zf = k.z0 + t;
      const x0 = s - 0.5;
      // V140: Walm an der Hausecke – läuft das Haus an der Seite nach hinten weiter, endet der First dort eine Dachtiefe früher
      // (Ecke: daneben öffnet sich die Gasse nach hinten, dort ist die Seitenwand des Hauses zu sehen)
      const ecke = (r: -1 | 1) => {
        const neben = zelle(t, s + r);
        const dahinter = zelle(t + 1, s + r);
        return !!neben?.begehbar && neben.vorne === "offen" && !!dahinter?.begehbar && mauer(r < 0 ? dahinter.rechts : dahinter.links);
      };
      // Innenecke (Kehle): stößt die Seitenwand der eigenen Gasse an diese Wand, läuft der First eine Dachtiefe weiter
      // hinaus – dort trifft er den First des Seitendachs, ohne Lücke dazwischen
      const hier = zelle(t, s);
      const kehleL = hier?.begehbar && mauer(hier.links) ? D : 0;
      const kehleR = hier?.begehbar && mauer(hier.rechts) ? D : 0;
      const walmL = ecke(-1) ? D : 0;
      const walmR = ecke(1) ? D : 0;
      this.dachFlaeche(
        satz,
        farbe,
        [[x0, hh, zf], [x0 + 1, hh, zf]],
        [[x0 + walmL - kehleL, first, zf + D], [x0 + 1 - walmR + kehleR, first, zf + D]],
      );
      return;
    }
    // V140: auch Häuser an der Seite der Gasse haben ein Dach (Stephan: „die Hausdächer sind immer noch nix“) –
    // es steigt von der Traufe über der Wand nach außen zum First; steil genug, dass man es von der Gasse aus sieht
    const aussen = slot.art === "links" ? -1 : 1;
    const x = s + aussen * 0.5;
    const zA = Math.max(k.zNah, k.z0 + t - 1);
    const zB = k.z0 + t;
    const xk = x + aussen * D;
    // Walm vorn, wenn das Haus vorn eine Wand zur Gasse hat (Ecke mit dem vorderen Dach)
    const vorn = zelle(t - 1, s + aussen);
    const walm = t > 0 && vorn?.begehbar && mauer(vorn.vorne) ? D : 0;
    // Innenecke (Kehle) hinten: endet die Gasse an einer Wand, läuft der First bis über deren Dach weiter
    const kehle = mauer(zelle(t, s)?.vorne) ? D : 0;
    this.dachFlaeche(satz, farbe, [[x, hh, zA], [x, hh, zB]], [[xk, first, zA + walm], [xk, first, zB + kehle]]);
  }

  /** Dachfläche zwischen Traufe und First (Weltpunkte x, y, z): Ziegelfläche, Ziegelreihen, dunkle Traufe, heller First */
  private dachFlaeche(satz: Kachelsatz, farbe: Rgb, traufeW: [Welt, Welt], kammW: [Welt, Welt]): void {
    // von unten (Rückseite) nicht zeichnen: Normale nach oben, Blick vom Auge (Ursprung) auf die Fläche
    const [a, b] = traufeW;
    const c = kammW[0];
    const u: Welt = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Welt = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: Welt = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    if (-(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]) <= 0) return;
    const traufe = traufeW.map((w) => projiziere(...w)) as [[number, number], [number, number]];
    const kamm = kammW.map((w) => projiziere(...w)) as [[number, number], [number, number]];
    const zMitte = (traufeW[0][2] + traufeW[1][2] + kammW[0][2] + kammW[1][2]) / 4;
    const ctx = this.ctx;
    const ton = (f: number) => rgb(inTiefe([farbe[0] * f, farbe[1] * f, farbe[2] * f], zMitte, satz));
    const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    ctx.beginPath();
    ctx.moveTo(...traufe[0]);
    ctx.lineTo(...traufe[1]);
    ctx.lineTo(...kamm[1]);
    ctx.lineTo(...kamm[0]);
    ctx.closePath();
    ctx.fillStyle = ton(1);
    ctx.fill();
    // Ziegelreihen parallel zur Traufe
    ctx.strokeStyle = ton(0.62);
    ctx.lineWidth = Math.max(1, 3 / zMitte);
    ctx.beginPath();
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      ctx.moveTo(...mix(traufe[0], kamm[0], t));
      ctx.lineTo(...mix(traufe[1], kamm[1], t));
    }
    ctx.stroke();
    // Traufe dunkel, First hell
    ctx.lineWidth = Math.max(1.5, 7 / zMitte);
    ctx.strokeStyle = ton(0.4);
    ctx.beginPath();
    ctx.moveTo(...traufe[0]);
    ctx.lineTo(...traufe[1]);
    ctx.stroke();
    ctx.strokeStyle = ton(1.25);
    ctx.lineWidth = Math.max(1, 4 / zMitte);
    ctx.beginPath();
    ctx.moveTo(...kamm[0]);
    ctx.lineTo(...kamm[1]);
    ctx.stroke();
  }

  /** Hebel/Inschrift perspektivisch exakt auf die Wandfläche */
  private deko(satz: Kachelsatz, slot: Slot, deko: WandDeko): void {
    const k = SLOTS.kamera;
    const zf = k.z0 + slot.tiefe;
    const punkt = (u: number, v: number): [number, number] => {
      const y = k.halbeHoehe * (1 - 2 * v);
      if (slot.art === "front") return projiziere(slot.spalte - 0.5 + u, y, zf);
      if (slot.art === "links") return projiziere(slot.spalte - 0.5, y, zf - 1 + u);
      return projiziere(slot.spalte + 0.5, y, zf - u);
    };
    const z = slot.art === "front" ? zf : zf - 0.5;
    DEKO_FORMEN[deko](this.ctx, punkt, (c) => rgb(inTiefe(c, z, satz)), k.brennweite / z);
    this.ctx.lineCap = "butt";
  }

  private platzhalterWand(satz: Kachelsatz, teil: WandTeil): void {
    const ctx = this.ctx;
    const { art, tiefe, ecken } = teil.slot;
    const z = SLOTS.kamera.z0 + tiefe - (art === "front" ? 0 : 0.5);
    const f = PLATZHALTER[satz];
    const farbe = (c: Rgb) => rgb(inTiefe(c, z, satz));
    const punkt = (u: number, v: number): [number, number] => bilinear(ecken, u, v);
    const viereck = (u0: number, v0: number, u1: number, v1: number) => {
      ctx.beginPath();
      ctx.moveTo(...punkt(u0, v0));
      ctx.lineTo(...punkt(u1, v0));
      ctx.lineTo(...punkt(u1, v1));
      ctx.lineTo(...punkt(u0, v1));
      ctx.closePath();
    };
    ctx.lineWidth = Math.max(1, 4 / z);
    if (teil.textur === "tor") {
      ctx.strokeStyle = farbe([90, 90, 92]);
      ctx.lineWidth = Math.max(2, 10 / z);
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        ctx.moveTo(...punkt(i / 6, 0));
        ctx.lineTo(...punkt(i / 6, 1));
      }
      for (const v of [0.28, 0.62]) {
        ctx.moveTo(...punkt(0, v));
        ctx.lineTo(...punkt(1, v));
      }
      ctx.stroke();
      return;
    }
    viereck(0, 0, 1, 1);
    if (teil.textur === "tuer-offen") {
      // V115: offene Tür = Mauer mit Durchgang (Loch per evenodd)
      ctx.moveTo(...punkt(0.27, 0.18));
      ctx.lineTo(...punkt(0.27, 1));
      ctx.lineTo(...punkt(0.73, 1));
      ctx.lineTo(...punkt(0.73, 0.18));
      ctx.closePath();
    }
    ctx.fillStyle = farbe(f.wand);
    ctx.fill("evenodd");
    // Fugen: drei Steinreihen andeuten
    ctx.strokeStyle = farbe(f.fuge);
    ctx.beginPath();
    for (const v of [1 / 3, 2 / 3]) {
      ctx.moveTo(...punkt(0, v));
      ctx.lineTo(...punkt(1, v));
    }
    ctx.stroke();
    viereck(0, 0, 1, 1);
    ctx.stroke();
    if (teil.textur.startsWith("tuer") && teil.textur !== "tuer-offen") {
      viereck(0.27, 0.18, 0.73, 1);
      ctx.fillStyle = farbe(f.tuer);
      ctx.fill();
      ctx.strokeStyle = farbe([30, 22, 14]);
      ctx.stroke();
      ctx.beginPath();
      for (const v of [0.35, 0.82]) {
        ctx.moveTo(...punkt(0.27, v));
        ctx.lineTo(...punkt(0.73, v));
      }
      ctx.strokeStyle = farbe([70, 70, 74]);
      ctx.stroke();
    }
  }

  private monster(m: MonsterImBild, satz: Kachelsatz, imDunkeln: boolean): void {
    const deck = Math.min(1, Math.max(0, m.deckkraft ?? 1));
    if (deck <= 0) return;
    const r = monsterRechteck(m.entfernung, m.spalte);
    const sprite = this.sprite(m, satz);
    const voll = mitUnterhang(r, BILDER.has(`monster/${m.bild}.webp`) ? MONSTER_INHALT.get(m.bild) : undefined);
    // Tod „blut“: sackt zusammen (wird flacher, Standlinie bleibt am Boden) & verblasst
    const f = 0.45 + 0.55 * deck;
    const ctx = this.ctx;
    // im Dunkeln (V63) sichtbar, aber leicht abgedunkelt
    ctx.globalAlpha = deck * (imDunkeln ? 0.75 : 1);
    ctx.drawImage(sprite, voll.x, r.y + r.h * (1 - f), voll.w, voll.h * f);
    ctx.globalAlpha = 1;
  }

  /** Fertig getöntes, nach Entfernung abgedunkeltes Monster-Bild (gecacht) */
  private sprite(m: MonsterImBild, satz: Kachelsatz): Leinwand {
    const key = `${m.bild}|${m.toenung ?? ""}|${m.blinkt ? 1 : 0}|${m.entfernung}|${satz}|${this.draussen ? `d${this.nachtStufe}` : ""}`;
    const vorhanden = this.sprites.get(key);
    if (vorhanden) return vorhanden;
    const quelle = this.monsterQuelle(m.bild);
    const h = SPRITE_HOEHE[m.entfernung];
    // nur der Bildinhalt (ohne leeren Rand); die Standlinie setzt `monster()` auf den Boden
    const inhalt = BILDER.get(`monster/${m.bild}.webp`) === quelle ? MONSTER_INHALT.get(m.bild) : undefined;
    const c = leinwand(h * (inhalt ? inhalt.w / inhalt.h : monsterSeitenverhaeltnis(m.bild)), h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    if (inhalt) ctx.drawImage(quelle, inhalt.x, inhalt.y, inhalt.w, inhalt.h, 0, 0, c.width, c.height);
    else ctx.drawImage(quelle, 0, 0, c.width, c.height);
    ctx.globalCompositeOperation = "source-atop";
    if (m.toenung) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = m.toenung;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    // wie die Wände: in der Ferne dunkler bzw. im Dunst
    this.nebeln(ctx, c, SLOTS.kamera.z0 + m.entfernung - 0.5, satz);
    ctx.globalCompositeOperation = "source-atop";
    if (m.blinkt) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = "#ff2a1a";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    this.sprites.set(key, c);
    return c;
  }

  /** Grundbild: public/monster/<bild>.webp, solange es fehlt → prozedurale Silhouette */
  private monsterQuelle(bild: MonsterBild): HTMLImageElement | Leinwand {
    const geladen = this.bild(`monster/${bild}.webp`, () => {
      for (const key of [...this.sprites.keys()]) if (key.startsWith(`${bild}|`)) this.sprites.delete(key);
    });
    if (geladen) {
      if (!MONSTER_INHALT.has(bild)) MONSTER_INHALT.set(bild, bildInhalt(geladen));
      return geladen;
    }
    const key = `silhouette:${bild}`;
    let c = this.sprites.get(key);
    if (!c) {
      const s = SILHOUETTEN[bild];
      c = leinwand(s.breite, s.hoehe);
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
      s.zeichne(ctx);
      this.sprites.set(key, c);
    }
    return c;
  }
}

/** Punkt im Viereck (Ecken oben-links, oben-rechts, unten-rechts, unten-links) */
function bilinear(e: [number, number][], u: number, v: number): [number, number] {
  const [a, b, c, d] = e as [[number, number], [number, number], [number, number], [number, number]];
  const ox = a[0] + (b[0] - a[0]) * u;
  const oy = a[1] + (b[1] - a[1]) * u;
  const ux = d[0] + (c[0] - d[0]) * u;
  const uy = d[1] + (c[1] - d[1]) * u;
  return [ox + (ux - ox) * v, oy + (uy - oy) * v];
}

/** Bereiche zusammenfassen (überlappend/angrenzend → einer) */
function vereinige(alt: [number, number][], neu: [number, number][]): [number, number][] {
  const alle = [...alt, ...neu].sort((a, b) => a[0] - b[0]);
  const raus: [number, number][] = [];
  for (const [a, b] of alle) {
    const letzter = raus[raus.length - 1];
    if (letzter && a <= letzter[1] + 1) letzter[1] = Math.max(letzter[1], b);
    else raus.push([a, b]);
  }
  return raus;
}
