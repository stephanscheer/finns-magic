import { describe, expect, it } from "vitest";
import { RAETSEL } from "../../src/daten/raetsel";
import type { Ereignis, Folie } from "../../src/typen";
import { ENDE, GERUECHTE, INTRO, KARTEN } from "../../src/welt";
import { ARENA_KAEMPFE, ARENA_TEXTE } from "../../src/welt/arena";

/** V22 Text-Lint: Satz ≤ 16 Wörter, Textfenster/Folie ≤ 60 Wörter, Knopf ≤ 4 Wörter. */

const SATZ_MAX = 16;
const FENSTER_MAX = 60;
const KNOPF_MAX = 4;

const woerter = (text: string): string[] => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const saetze = (text: string): string[] => text.split(/[.!?…]+/).filter((s) => woerter(s).length > 0);

type Fenster = { wo: string; text: string[] };

function folienFenster(wo: string, folien: Folie[]): Fenster[] {
  return folien.map((f, i) => ({ wo: `${wo} Folie ${i + 1}`, text: f.text }));
}

function ereignisFenster(wo: string, e: Ereignis): Fenster[] {
  switch (e.art) {
    case "text":
    case "inschrift":
    case "gespraech":
    case "brunnen":
      return [{ wo, text: e.text }];
    case "geschichte":
      return folienFenster(wo, e.folien);
    case "falle":
      return [{ wo, text: [e.text] }];
    case "treppe":
    case "teleport":
    case "hebel":
      return e.text ? [{ wo, text: [e.text] }] : [];
    default:
      return [];
  }
}

function alleFenster(): Fenster[] {
  const liste: Fenster[] = [];
  for (const karte of Object.values(KARTEN)) {
    for (const [zelle, ereignisse] of Object.entries(karte.ereignisse)) {
      ereignisse.forEach((e, i) => liste.push(...ereignisFenster(`${karte.id} ${zelle}#${i} ${e.art}`, e)));
    }
  }
  liste.push(...folienFenster("Intro", INTRO), ...folienFenster("Ende", ENDE));
  GERUECHTE.forEach((g, i) => liste.push({ wo: `Gerücht ${i + 1}`, text: [g.text] }));
  for (const [ergebnis, text] of Object.entries(ARENA_TEXTE)) liste.push({ wo: `Arena ${ergebnis}`, text });
  for (const k of ARENA_KAEMPFE) liste.push({ wo: `Arena ${k.id}`, text: [k.name, k.gegner] });
  for (const r of Object.values(RAETSEL)) {
    for (const [stufe, v] of Object.entries(r.varianten)) {
      liste.push({ wo: `Rätsel ${r.id} ${stufe} Frage`, text: v.frage });
      v.hilfen.forEach((h, i) => liste.push({ wo: `Rätsel ${r.id} ${stufe} Hilfe ${i + 1}`, text: [h] }));
    }
  }
  return liste;
}

function knoepfe(): { wo: string; text: string }[] {
  const liste: { wo: string; text: string }[] = [];
  for (const r of Object.values(RAETSEL)) {
    for (const [stufe, v] of Object.entries(r.varianten)) {
      for (const o of v.optionen ?? []) liste.push({ wo: `Rätsel ${r.id} ${stufe}`, text: o });
    }
  }
  return liste;
}

const wortZahl = (texte: string[]): number => texte.reduce((n, t) => n + woerter(t).length, 0);

describe("Text-Lint (V22)", () => {
  const fenster = alleFenster();

  it("findet Texte aus Karten, Intro, Ende, Gerüchten und Rätseln", () => {
    expect(fenster.length).toBeGreaterThan(100);
  });

  it("jeder Satz hat höchstens 16 Wörter", () => {
    const zuLang = fenster.flatMap((f) =>
      f.text.flatMap(saetze).filter((s) => woerter(s).length > SATZ_MAX).map((s) => `${f.wo}: ${s.trim()}`),
    );
    expect(zuLang).toEqual([]);
  });

  it("jedes Textfenster und jede Folie hat höchstens 60 Wörter", () => {
    const zuLang = fenster.filter((f) => wortZahl(f.text) > FENSTER_MAX).map((f) => `${f.wo}: ${wortZahl(f.text)}`);
    expect(zuLang).toEqual([]);
  });

  it("kein Textfenster ist leer", () => {
    expect(fenster.filter((f) => wortZahl(f.text) === 0).map((f) => f.wo)).toEqual([]);
  });

  it("Knopf-Texte haben höchstens 4 Wörter", () => {
    const zuLang = knoepfe().filter((k) => woerter(k.text).length > KNOPF_MAX);
    expect(zuLang).toEqual([]);
  });

  it("Intro ist lang und vorlesbar: 250–350 Wörter auf 5–7 Folien", () => {
    const n = wortZahl(INTRO.flatMap((f) => f.text));
    expect(n).toBeGreaterThanOrEqual(250);
    expect(n).toBeLessThanOrEqual(350);
    expect(INTRO.length).toBeGreaterThanOrEqual(5);
    expect(INTRO.length).toBeLessThanOrEqual(7);
  });

  it("jede Geschichte in den Karten und das Ende haben mindestens 40 Wörter", () => {
    const kurz: string[] = [];
    for (const karte of Object.values(KARTEN)) {
      for (const [zelle, ereignisse] of Object.entries(karte.ereignisse)) {
        for (const e of ereignisse) {
          if (e.art === "geschichte" && wortZahl(e.folien.flatMap((f) => f.text)) < 40) kurz.push(`${karte.id} ${zelle}`);
        }
      }
    }
    expect(kurz).toEqual([]);
    expect(wortZahl(ENDE.flatMap((f) => f.text))).toBeGreaterThanOrEqual(40);
  });

  it("Bilder in Intro und Ende sind Bild-ids ohne Pfad", () => {
    const bilder = [...INTRO, ...ENDE].flatMap((f) => (f.bild ? [f.bild] : []));
    expect(bilder).toEqual(["intro-1", "intro-2", "intro-3", "intro-4", "ende"]);
  });

  it("das Gasthaus kennt 8–18 Gerüchte", () => {
    expect(GERUECHTE.length).toBeGreaterThanOrEqual(8);
    expect(GERUECHTE.length).toBeLessThanOrEqual(18);
  });
});

describe("Rätsel (V6)", () => {
  const varianten = Object.values(RAETSEL).flatMap((r) =>
    Object.entries(r.varianten).map(([stufe, v]) => ({ wo: `${r.id} ${stufe}`, stufe, v })),
  );

  it("mindestens 5 Rätsel mit passender id", () => {
    expect(Object.keys(RAETSEL).length).toBeGreaterThanOrEqual(5);
    for (const [id, r] of Object.entries(RAETSEL)) expect(r.id).toBe(id);
  });

  it("jede Variante hat ≥ 2 Hilfen und die letzte nennt die Lösung", () => {
    for (const { wo, v } of varianten) {
      expect(v.hilfen.length, wo).toBeGreaterThanOrEqual(2);
      expect(v.hilfen.at(-1)?.toUpperCase(), wo).toContain(v.loesung.toUpperCase());
    }
  });

  it("Lösungen sind mit Knöpfen, Ziffernblock oder Buchstaben-Kacheln eingebbar", () => {
    for (const { wo, stufe, v } of varianten) {
      if (v.typ === "auswahl") {
        expect(v.optionen?.filter((o) => o === v.loesung), wo).toHaveLength(1);
      } else if (v.typ === "zahl") {
        expect(v.loesung, wo).toMatch(/^\d+$/);
        expect(Number(v.loesung), wo).toBeLessThanOrEqual(stufe === "leicht" ? 20 : 100);
      } else {
        expect(v.loesung, wo).toMatch(/^[A-ZÄÖÜ]+$/);
        for (const b of v.optionen ?? []) expect(b, wo).toMatch(/^[A-ZÄÖÜ]$/);
      }
    }
  });

  it("leicht wird frei eingegeben (Wort-Kacheln mit Ablenkern | Ziffern), normal höchstens 3 Zahl-Rätsel (V17)", () => {
    const rs = Object.values(RAETSEL);
    for (const r of rs) {
      const v = r.varianten.leicht;
      expect(v.typ, r.id).not.toBe("auswahl");
      if (v.typ === "wort") expect(v.optionen?.length, r.id).toBeGreaterThanOrEqual(2);
    }
    expect(rs.filter((r) => r.varianten.normal.typ === "zahl").length).toBeLessThanOrEqual(3);
  });

  it("jedes Rätsel in den Karten existiert", () => {
    for (const karte of Object.values(KARTEN)) {
      for (const ereignisse of Object.values(karte.ereignisse)) {
        for (const e of ereignisse) if (e.art === "raetsel") expect(RAETSEL[e.raetsel], e.raetsel).toBeDefined();
      }
    }
  });
});
