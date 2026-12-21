import type { Held, Klasse } from "../typen";

export type Schule = "arkan" | "heilig";

/** Klassenregeln: Lebenspunkte, Zauberschule, Anzeige-Name. */
export type KlassenDef = {
  name: string;
  /** weibliche Form für die Anzeige (Lysa „Diebin“, Mira „Zauberin“) */
  nameW: string;
  /** Zauberschule; ohne → kann nicht zaubern */
  schule?: Schule;
  /** LP auf Stufe 1 ohne Ausdauer-Bonus */
  lpBasis: number;
  /** LP-Zuwachs je weiterer Stufe */
  lpJeStufe: number;
  /** ZP je Stufe (nur mit Zauberschule) */
  zpJeStufe: number;
};

export const KLASSEN: Record<Klasse, KlassenDef> = {
  barbar: { name: "Barbar", nameW: "Barbarin", lpBasis: 14, lpJeStufe: 9, zpJeStufe: 0 },
  dieb: { name: "Dieb", nameW: "Diebin", lpBasis: 10, lpJeStufe: 5, zpJeStufe: 0 },
  kleriker: { name: "Kleriker", nameW: "Klerikerin", schule: "heilig", lpBasis: 10, lpJeStufe: 6, zpJeStufe: 3 },
  zauberer: { name: "Zauberer", nameW: "Zauberin", schule: "arkan", lpBasis: 8, lpJeStufe: 4, zpJeStufe: 3 },
};

const WEIBLICH: Record<Held["id"], boolean> = { torvik: false, lysa: true, hagen: false, mira: true };

/** „Barbar“, „Diebin“, „Kleriker“, „Zauberin“ */
export function klassenName(h: Pick<Held, "id" | "klasse">): string {
  const k = KLASSEN[h.klasse];
  return WEIBLICH[h.id] ? k.nameW : k.name;
}

export function zauberSchule(k: Klasse): Schule | undefined {
  return KLASSEN[k].schule;
}

export const SCHUL_NAME: Record<Schule, string> = { arkan: "arkane", heilig: "heilige" };
