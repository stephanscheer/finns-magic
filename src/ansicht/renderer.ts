import type { Kachelsatz, MonsterBild, SichtWand, Sichtfeld } from "../typen";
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
/** Obergrenze drawImage je Bild (V8) */
export const MAX_DRAWIMAGE = 40;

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
type WandTeil = { id: string; slot: Slot; textur: SichtWand };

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
    const teile = this.sichtbareWaende(sicht, monster.length);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgb(SLOTS.atmosphaere[sicht.satz].nebel);
    ctx.fillRect(0, 0, BREITE, HOEHE);
    this.flaeche(sicht.satz, "decke");
    this.flaeche(sicht.satz, "boden");
    if (sicht.dunkel) this.dunkelBand();

    for (let t = 3; t >= 0; t--) {
      for (const teil of teile) if (teil.slot.tiefe === t) this.wand(sicht.satz, teil);
      if (t === 0) continue;
      const hier = monster.filter((m) => m.entfernung === t).sort((a, b) => Math.abs(b.spalte) - Math.abs(a.spalte));
      for (const m of hier) this.monster(m, sicht.satz, sicht.dunkel && t > 1);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Wände nah→fern sammeln, Verdecktes weglassen (Bildschirm-x-Bereiche), Budget V8 einhalten,
   * Ergebnis fern→nah sortiert (innerhalb einer Tiefe: Front vor Seiten, außen vor innen).
   */
  private sichtbareWaende(sicht: Sichtfeld, monsterAnzahl: number): WandTeil[] {
    const teile: WandTeil[] = [];
    let bedeckt: [number, number][] = [];
    const maxTiefe = sicht.dunkel ? 1 : 3;
    for (let t = 0; t <= maxTiefe; t++) {
      const neu: [number, number][] = [];
      for (let s = -2; s <= 2; s++) {
        const zelle = sicht.zellen[t]?.[s + 2];
        if (!zelle?.begehbar) continue;
        const kandidaten: [SlotArt, SichtWand][] = [["front", zelle.vorne]];
        if (s <= 0) kandidaten.push(["links", zelle.links]);
        if (s >= 0) kandidaten.push(["rechts", zelle.rechts]);
        for (const [art, wand] of kandidaten) {
          if (wand === "offen") continue;
          const id = slotId(art, t, s);
          const slot = SLOTS.slots[id];
          if (!slot) continue;
          const x0 = slot.rahmen.x;
          const x1 = slot.rahmen.x + slot.rahmen.w;
          if (bedeckt.some(([a, b]) => a <= x0 && b >= x1)) continue;
          teile.push({ id, slot, textur: wand });
          if (wand !== "tor") neu.push([x0, x1]);
        }
      }
      bedeckt = vereinige(bedeckt, neu);
    }
    // Budget: Decke + Boden + Monster + Wände ≤ MAX_DRAWIMAGE → fernste Teile zuerst weglassen
    const frei = MAX_DRAWIMAGE - 2 - monsterAnzahl;
    if (teile.length > frei) teile.length = Math.max(0, frei);
    const rang = (a: SlotArt) => (a === "front" ? 0 : 1);
    return teile.sort(
      (a, b) =>
        b.slot.tiefe - a.slot.tiefe ||
        rang(a.slot.art) - rang(b.slot.art) ||
        Math.abs(b.slot.spalte) - Math.abs(a.slot.spalte),
    );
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
    // wie die Wände: in der Ferne dunkler bzw. im Dunst
    const z = SLOTS.kamera.z0 + m.entfernung - 0.5;
    const nebel = SLOTS.atmosphaere[satz].nebel;
    const weiss = inTiefe([255, 255, 255], z, satz);
    const anteil = 1 - (weiss[0] - nebel[0]) / (255 - nebel[0]);
    if (anteil > 0) {
      ctx.globalAlpha = anteil * 0.85;
      ctx.fillStyle = rgb(nebel);
      ctx.fillRect(0, 0, c.width, c.height);
    }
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
