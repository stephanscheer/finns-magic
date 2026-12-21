import type { Kachelsatz, MonsterBild, SichtObjekt, SichtWand, Sichtfeld, WandDeko } from "../typen";
import { DEKO_FORMEN, OBJEKT_FORMEN, schattieren } from "./objekte";
import slotsJson from "./slots.json";
import { SILHOUETTEN } from "./silhouetten";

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
    formen: Record<SichtObjekt, { hoehe: number; breite?: number; tiefe0: boolean }>;
  };
  monster: { versatz: number; breite: number; hoehe: number };
  texturen: Record<SlotArt, string[]>;
  /** null = Slot liegt ganz außerhalb des Bildes */
  slots: Record<string, Slot | null>;
  monsterRechtecke: Record<string, Record<string, Rechteck>>;
  dunkelBand: Rechteck;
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
/** Alle vorgerenderten Dateien eines Satzes laut slots.json */
export function slotDateien(): { slot: string; textur: string; datei: string }[] {
  const liste: { slot: string; textur: string; datei: string }[] = [];
  for (const [slot, def] of Object.entries(SLOTS.slots)) {
    if (!def) continue;
    for (const textur of SLOTS.texturen[def.art]) liste.push({ slot, textur, datei: `${dateiName(slot, textur)}.webp` });
  }
  return liste;
}

/**
 * Farbe in Tiefe z: Licht-Abfall, dann Übergang in die Nebelfarbe des Satzes
 * (gleiche Formel wie `licht_und_nebel` in scripts/waende.py).
 */
export function inTiefe(farbe: Rgb, z: number, satz: Kachelsatz): Rgb {
  const d = SLOTS.abdunklung;
  const at = SLOTS.atmosphaere[satz];
  const hell = Math.min(1, (d.a / (z + d.b)) ** d.exponent);
  const t = Math.min(1, Math.max(0, (z - at.nebelAb) / (at.nebelBis - at.nebelAb)));
  const f = t * t * (3 - 2 * t);
  return [0, 1, 2].map((i) => farbe[i]! * hell * (1 - f) + at.nebel[i]! * f) as Rgb;
}

/** Weltpunkt (x quer, y Höhe über Augenhöhe, z Tiefe) → Bildschirm */
function projiziere(x: number, y: number, z: number): [number, number] {
  const k = SLOTS.kamera;
  return [k.mitteX + (k.brennweite * x) / z, k.mitteY - (k.brennweite * y) / z];
}

/** Tiefe der Zellmitte; Tiefe 0 (eigene Zelle) knapp vor der Gruppe */
function objektZ(tiefe: number): number {
  return tiefe === 0 ? SLOTS.objekte.tiefe0Z : SLOTS.kamera.z0 + tiefe - 0.5;
}

/**
 * Bildinhalt (Alpha-Begrenzung) geladener Objekt-Bilder in Bild-Pixeln; einmal beim Laden ermittelt.
 * Modulweit, damit `objektRechteck` dieselbe Größe liefert wie das Zeichnen.
 */
const BILD_INHALT = new Map<SichtObjekt, Rechteck>();

/** Seitenverhältnis (Breite/Höhe) eines stehenden Objekts: Bildinhalt, sonst gezeichnete Form */
function seitenverhaeltnis(objekt: SichtObjekt): number {
  const inhalt = BILD_INHALT.get(objekt);
  if (inhalt) return inhalt.w / inhalt.h;
  const form = OBJEKT_FORMEN[objekt];
  return form.flach ? 1 : form.breite / form.hoehe;
}

/** Ungeschnittenes Bildschirm-Rechteck eines Objekts, genau wie gezeichnet (Unterkante = Boden der Zellmitte) */
function objektBox(tiefe: number, spalte: number, objekt?: SichtObjekt): Rechteck {
  const k = SLOTS.kamera;
  const z = objektZ(tiefe);
  const [x, unten] = projiziere(spalte, -k.halbeHoehe, z);
  // ohne Objekt: allgemeines Antipp-Feld um die Zellmitte
  if (!objekt) {
    const feld = (0.7 * k.brennweite) / z;
    return { x: x - feld / 2, y: unten - feld, w: feld, h: feld };
  }
  const mass = SLOTS.objekte.formen[objekt];
  // hohe Objekte & Personen stehen in ihrer Zelle; ist die Gruppe dort, sind sie nicht im Bild (V57)
  if (tiefe === 0 && !mass.tiefe0) return { x, y: unten, w: 0, h: 0 };
  if (OBJEKT_FORMEN[objekt].flach) {
    const breite = mass.breite ?? mass.hoehe;
    const [x0, nah] = projiziere(spalte - breite / 2, -k.halbeHoehe, z - mass.hoehe / 2);
    const [x1] = projiziere(spalte + breite / 2, -k.halbeHoehe, z - mass.hoehe / 2);
    const [, fern] = projiziere(spalte, -k.halbeHoehe, z + mass.hoehe / 2);
    return { x: x0, y: fern, w: x1 - x0, h: nah - fern };
  }
  const h = (k.brennweite * mass.hoehe) / z;
  const w = h * seitenverhaeltnis(objekt);
  return { x: x - w / 2, y: unten - h, w, h };
}

/**
 * Bild-Sprites: Leuchtschein, der am Bildrand abgeschnitten ist, links/rechts/oben weich ausblenden
 * (destination-in, einmal im Cache); unten bleibt hart, dort stehen die Füße.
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

/** Alpha-Begrenzung eines Bildes (auf kleiner Kopie, einmal beim Laden) → Bildinhalt ohne leeren Rand */
function bildInhalt(img: HTMLImageElement): Rechteck {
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
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if ((daten[(y * c.width + x) * 4 + 3] ?? 0) <= 40) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: img.width, h: img.height };
  const bx = Math.max(0, Math.floor(x0 / s));
  const by = Math.max(0, Math.floor(y0 / s));
  return { x: bx, y: by, w: Math.min(img.width, Math.ceil((x1 + 1) / s)) - bx, h: Math.min(img.height, Math.ceil((y1 + 1) / s)) - by };
}

/**
 * Bildschirm-Rechteck (Canvas-Koordinaten, aufs Bild geschnitten) eines Objekts in Zelle (tiefe 0–3, spalte −2..+2)
 * → Objekt antippen (V48). Mit `objekt` genau die gezeichnete Fläche, sonst ein allgemeines Feld um die Zellmitte.
 */
export function objektRechteck(tiefe: number, spalte: number, objekt?: SichtObjekt): Rechteck {
  const b = objektBox(tiefe, spalte, objekt);
  const x0 = Math.max(0, b.x);
  const y0 = Math.max(0, b.y);
  const x1 = Math.min(BREITE, b.x + b.w);
  const y1 = Math.min(HOEHE, b.y + b.h);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

/** Bildschirm-Rechteck (Canvas-Koordinaten) eines Monsters → Ziel antippen, Effekte. */
export function monsterRechteck(entfernung: 1 | 2 | 3, spalte: -1 | 0 | 1): Rechteck {
  const r = SLOTS.monsterRechtecke[String(entfernung)]?.[String(spalte)];
  if (!r) throw new Error(`kein Monster-Slot ${entfernung}/${spalte}`);
  return { ...r };
}

// ── Platzhalter-Farben (wenn public/wand fehlt, V34) ─────────────────────

export type Rgb = [number, number, number];
const PLATZHALTER: Record<Kachelsatz, { wand: Rgb; fuge: Rgb; tuer: Rgb; boden: Rgb; decke: Rgb }> = {
  stein: { wand: [112, 100, 86], fuge: [52, 46, 40], tuer: [104, 64, 34], boden: [78, 72, 64], decke: [58, 54, 50] },
  stadt: { wand: [150, 134, 108], fuge: [70, 45, 26], tuer: [92, 56, 30], boden: [86, 84, 80], decke: [22, 24, 58] },
  kristall: { wand: [56, 62, 110], fuge: [110, 190, 240], tuer: [60, 52, 82], boden: [48, 50, 74], decke: [34, 36, 66] },
};
function rgb(c: Rgb): string {
  return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}

/** Größe des Monsters relativ zur Rechteck-Höhe; Breite aus dem Seitenverhältnis des Bildes */
const GROESSE: Record<MonsterBild, number> = {
  ratte: 0.5, schleim: 0.55, kobold: 0.78, spinne: 0.6, golem: 1.05, skelett: 0.95, morvan: 1.0,
};
/** Sprite-Höhe im Cache je Entfernung (spart Speicher & Zeit beim Zeichnen) */
const SPRITE_HOEHE: Record<1 | 2 | 3, number> = { 1: 460, 2: 280, 3: 200 };

type Leinwand = HTMLCanvasElement;
type WandTeil = { art: "wand"; id: string; slot: Slot; textur: SichtWand; deko?: WandDeko };
type ObjektTeil = { art: "objekt"; objekt: SichtObjekt; tiefe: number; spalte: number };
/** Sprite-Höhe im Cache je Tiefe */
const OBJEKT_HOEHE = [420, 300, 200, 150];

function leinwand(w: number, h: number): Leinwand {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function ladeBild(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((fertig) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => fertig(img);
    img.onerror = () => fertig(null);
    img.src = url;
  });
}

/** Zeichnet Gang & Monster in ein Canvas (BREITE×HOEHE). Lädt Slot-Bilder aus public/wand/<satz>/, sonst Platzhalter. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  /** "<satz>/<datei>" → Bild | null (fehlt) */
  private readonly wandBilder = new Map<string, HTMLImageElement | null>();
  private readonly ladend = new Map<Kachelsatz, Promise<void>>();
  private readonly monsterBilder = new Map<MonsterBild, HTMLImageElement | null | "laedt">();
  private readonly objektBilder = new Map<SichtObjekt, HTMLImageElement | null | "laedt">();
  private readonly sprites = new Map<string, Leinwand>();
  private letzte: { sicht: Sichtfeld; monster: MonsterImBild[] } | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = BREITE;
    canvas.height = HOEHE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    this.ctx = ctx;
  }

  /** Bilder eines Kachelsatzes vorladen */
  lade(satz: Kachelsatz): Promise<void> {
    let p = this.ladend.get(satz);
    if (!p) {
      p = Promise.all(
        slotDateien().map(async ({ datei }) => {
          this.wandBilder.set(`${satz}/${datei}`, await ladeBild(`wand/${satz}/${datei}`));
        }),
      ).then(() => {
        if (this.letzte?.sicht.satz === satz) this.neuZeichnen();
      });
      this.ladend.set(satz, p);
    }
    return p;
  }

  /** Letztes Bild erneut zeichnen (z. B. nachdem der Browser den Canvas-Inhalt verworfen hat) */
  neuZeichnen(): void {
    if (this.letzte) this.zeichne(this.letzte.sicht, this.letzte.monster);
  }

  zeichne(sicht: Sichtfeld, monster: MonsterImBild[] = []): void {
    this.letzte = { sicht, monster };
    if (!this.ladend.has(sicht.satz)) void this.lade(sicht.satz);
    const ctx = this.ctx;
    const teile = this.sichtbareTeile(sicht, monster.length);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgb(SLOTS.atmosphaere[sicht.satz].nebel);
    ctx.fillRect(0, 0, BREITE, HOEHE);
    this.flaeche(sicht.satz, "decke");
    this.flaeche(sicht.satz, "boden");
    if (sicht.dunkel) this.dunkelBand();

    for (let t = 3; t >= 0; t--) {
      for (const teil of teile) {
        if (teil.art === "wand" && teil.slot.tiefe === t) this.wand(sicht.satz, teil);
        else if (teil.art === "objekt" && teil.tiefe === t) this.objekt(sicht.satz, teil);
      }
      if (t === 0) continue;
      const hier = monster.filter((m) => m.entfernung === t).sort((a, b) => Math.abs(b.spalte) - Math.abs(a.spalte));
      for (const m of hier) this.monster(m, sicht.satz, sicht.dunkel && t > 1);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Wände & Objekte nah→fern sammeln, Verdecktes weglassen (Bildschirm-x-Bereiche), Budget V8 einhalten,
   * Ergebnis fern→nah sortiert. Innerhalb einer Tiefe: Frontwände, dann je Spalte von außen nach innen
   * erst die Seitenwände der Zelle, dann ihr Objekt (steht vor der eigenen, hinter den inneren Seitenwänden).
   */
  private sichtbareTeile(sicht: Sichtfeld, monsterAnzahl: number): (WandTeil | ObjektTeil)[] {
    const teile: (WandTeil | ObjektTeil)[] = [];
    let bedeckt: [number, number][] = [];
    const istBedeckt = (x0: number, x1: number) => bedeckt.some(([a, b]) => a <= x0 && b >= x1);
    const maxTiefe = sicht.dunkel ? 1 : 3;
    for (let t = 0; t <= maxTiefe; t++) {
      const neu: [number, number][] = [];
      for (let s = -2; s <= 2; s++) {
        const zelle = sicht.zellen[t]?.[s + 2];
        if (!zelle?.begehbar) continue;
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
          if (wand !== "tor") neu.push([x0, x1]);
        }
        if (zelle.objekt) {
          const r = objektRechteck(t, s, zelle.objekt);
          if (r.w > 0 && r.h > 0 && !istBedeckt(r.x, r.x + r.w)) {
            teile.push({ art: "objekt", objekt: zelle.objekt, tiefe: t, spalte: s });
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
    const bild = this.objektBilder.get(objekt);
    return !OBJEKT_FORMEN[objekt].flach || (bild !== undefined && bild !== null && bild !== "laedt");
  }

  private objekt(satz: Kachelsatz, teil: ObjektTeil): void {
    const ctx = this.ctx;
    const z = objektZ(teil.tiefe);
    const mass = SLOTS.objekte.formen[teil.objekt];
    const form = OBJEKT_FORMEN[teil.objekt];
    const bild = this.objektBild(teil.objekt);
    const px = SLOTS.kamera.brennweite / z;
    if (form.flach) {
      // flach auf dem Boden: Fläche um die Zellmitte, u quer, v von nah nach fern
      const breite = mass.breite ?? mass.hoehe;
      const boden = (u: number, v: number, y = 0): [number, number] =>
        projiziere(teil.spalte + (u - 0.5) * breite, y - SLOTS.kamera.halbeHoehe, z + (v - 0.5) * mass.hoehe);
      if (bild) {
        const b = objektBox(teil.tiefe, teil.spalte, teil.objekt);
        const inhalt = BILD_INHALT.get(teil.objekt) ?? { x: 0, y: 0, w: bild.width, h: bild.height };
        ctx.drawImage(bild, inhalt.x, inhalt.y, inhalt.w, inhalt.h, b.x, b.y, b.w, b.h);
        return;
      }
      form.zeichne(ctx, boden, (c) => rgb(inTiefe(c, z, satz)), px);
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    const b = objektBox(teil.tiefe, teil.spalte, teil.objekt);
    ctx.drawImage(this.objektSprite(teil.objekt, satz, teil.tiefe, bild), b.x, b.y, b.w, b.h);
  }

  /** Bild aus public/objekte/<id>.webp (falls vorhanden), lädt beim ersten Bedarf */
  private objektBild(objekt: SichtObjekt): HTMLImageElement | null {
    const geladen = this.objektBilder.get(objekt);
    if (geladen === undefined) {
      this.objektBilder.set(objekt, "laedt");
      void ladeBild(`objekte/${objekt}.webp`).then((img) => {
        this.objektBilder.set(objekt, img);
        if (!img) return;
        BILD_INHALT.set(objekt, bildInhalt(img));
        for (const key of [...this.sprites.keys()]) if (key.startsWith(`objekt|${objekt}|`)) this.sprites.delete(key);
        this.neuZeichnen();
      });
    }
    return geladen && geladen !== "laedt" ? geladen : null;
  }

  /** Stehendes Objekt als Sprite, nach Tiefe abgedunkelt bzw. im Dunst (gecacht) */
  private objektSprite(objekt: SichtObjekt, satz: Kachelsatz, tiefe: number, bild: HTMLImageElement | null): Leinwand {
    const key = `objekt|${objekt}|${satz}|${tiefe}`;
    const vorhanden = this.sprites.get(key);
    if (vorhanden) return vorhanden;
    const h = OBJEKT_HOEHE[tiefe] ?? 150;
    const c = leinwand(h * seitenverhaeltnis(objekt), h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    const form = OBJEKT_FORMEN[objekt];
    const inhalt = BILD_INHALT.get(objekt);
    if (bild && inhalt) {
      ctx.drawImage(bild, inhalt.x, inhalt.y, inhalt.w, inhalt.h, 0, 0, c.width, c.height);
      randWeich(ctx, c);
    } else if (!form.flach) {
      ctx.scale(c.width / form.breite, c.height / form.hoehe);
      form.zeichne(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      schattieren(ctx, c.width, c.height);
    }
    this.nebeln(ctx, c, objektZ(tiefe), satz);
    this.sprites.set(key, c);
    return c;
  }

  /** Sprite wie die Wände nach Tiefe abdunkeln bzw. in den Dunst tauchen (source-atop) */
  private nebeln(ctx: CanvasRenderingContext2D, c: Leinwand, z: number, satz: Kachelsatz): void {
    const nebel = SLOTS.atmosphaere[satz].nebel;
    const weiss = inTiefe([255, 255, 255], z, satz);
    const anteil = 1 - (weiss[0] - nebel[0]) / (255 - nebel[0]);
    if (anteil <= 0) return;
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = anteil * 0.85;
    ctx.fillStyle = rgb(nebel);
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  private flaeche(satz: Kachelsatz, art: "boden" | "decke"): void {
    const slot = SLOTS.slots[art];
    if (!slot) return;
    const r = slot.rahmen;
    const bild = this.wandBilder.get(`${satz}/${dateiName(art, art)}.webp`);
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
    g.addColorStop(1, rgb(satz === "stadt" && art === "decke" ? farbe : inTiefe(farbe, SLOTS.kamera.z0 - 0.5, satz)));
    this.ctx.fillStyle = g;
    this.ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  /** Dunkelzone: alles hinter Tiefe 1 schwarz, weich auslaufend */
  private dunkelBand(): void {
    const b = SLOTS.dunkelBand;
    const g = this.ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.12, "#000");
    g.addColorStop(0.88, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    this.ctx.fillStyle = g;
    this.ctx.fillRect(b.x, b.y, b.w, b.h);
  }

  private wand(satz: Kachelsatz, teil: WandTeil): void {
    const r = teil.slot.rahmen;
    const bild = this.wandBilder.get(`${satz}/${dateiName(teil.id, teil.textur)}.webp`);
    if (bild) this.ctx.drawImage(bild, r.x, r.y, r.w, r.h);
    else this.platzhalterWand(satz, teil);
    if (teil.deko) this.deko(satz, teil.slot, teil.deko);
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
    ctx.fillStyle = farbe(f.wand);
    ctx.fill();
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
    if (teil.textur === "tuer") {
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
    const h = r.h * GROESSE[m.bild];
    const w = Math.min((h * sprite.width) / sprite.height, r.w * 2.4);
    // Tod „blut“: sackt zusammen (wird flacher) & verblasst
    const hSackt = h * (0.45 + 0.55 * deck);
    const ctx = this.ctx;
    ctx.globalAlpha = deck * (imDunkeln ? 0.45 : 1);
    ctx.drawImage(sprite, r.x + r.w / 2 - w / 2, r.y + r.h - hSackt, w, hSackt);
    ctx.globalAlpha = 1;
  }

  /** Fertig getöntes, nach Entfernung abgedunkeltes Monster-Bild (gecacht) */
  private sprite(m: MonsterImBild, satz: Kachelsatz): Leinwand {
    const key = `${m.bild}|${m.toenung ?? ""}|${m.blinkt ? 1 : 0}|${m.entfernung}|${satz}`;
    const vorhanden = this.sprites.get(key);
    if (vorhanden) return vorhanden;
    const quelle = this.monsterQuelle(m.bild);
    const h = SPRITE_HOEHE[m.entfernung];
    const w = (h * quelle.width) / quelle.height;
    const c = leinwand(w, h);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    ctx.drawImage(quelle, 0, 0, c.width, c.height);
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
    const geladen = this.monsterBilder.get(bild);
    if (geladen && geladen !== "laedt") return geladen;
    if (geladen === undefined) {
      this.monsterBilder.set(bild, "laedt");
      void ladeBild(`monster/${bild}.webp`).then((img) => {
        this.monsterBilder.set(bild, img);
        if (!img) return;
        for (const key of [...this.sprites.keys()]) if (key.startsWith(`${bild}|`)) this.sprites.delete(key);
        this.neuZeichnen();
      });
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
