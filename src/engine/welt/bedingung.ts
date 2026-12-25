import type { Bedingung, Ereignis, Karte, Richtung, Spielstand } from "../../typen";
import { hatGegenstand } from "../gegenstaende";
import { ereignisseBei, gegenueber, kante, RICHTUNGEN } from "./karte";

/** `wenn`-Bedingung eines Ereignisses (Flags, Gegenstände im Rucksack/angelegt). Fehlt sie → erfüllt. */
export function erfuellt(s: Spielstand, b: Bedingung | undefined): boolean {
  if (!b) return true;
  if ("flag" in b) return s.flags.includes(b.flag);
  if ("hat" in b) return hatGegenstand(s, b.hat);
  if ("nicht" in b) return !erfuellt(s, b.nicht);
  return b.alle.every((c) => erfuellt(s, c));
}

/**
 * V57: Person auf der Zelle – Zelle hat ein `gespraech` und gerade ist ein Gespräch oder eine Geschichte
 * (z. B. Auftrag vor dem ersten Gruß) möglich. Gibt den Namen (`npc`) zurück, sonst null.
 */
export function personBei(s: Spielstand, k: Karte, x: number, y: number): string | null {
  const liste = ereignisseBei(k, x, y);
  const npc = liste.find((e) => e.art === "gespraech");
  if (npc?.art !== "gespraech") return null;
  const aktiv = liste.some(
    (e) =>
      erfuellt(s, e.wenn) &&
      (e.art === "gespraech" || (e.art === "geschichte" && !(e.flag && s.flags.includes(e.flag)))),
  );
  return aktiv ? npc.npc : null;
}

/** V66: Bild-id der Person – aus dem gerade gültigen Gespräch mit Bild (z. B. Königin mit Krone erst nach dem Auftrag) */
export function personBild(s: Spielstand, k: Karte, x: number, y: number): string | undefined {
  const mitBild = ereignisseBei(k, x, y).filter((e) => e.art === "gespraech" && e.bild);
  const bild = mitBild.find((e) => erfuellt(s, e.wenn)) ?? mitBild[0];
  return bild?.art === "gespraech" ? bild.bild : undefined;
}

/**
 * V77: Wand, an der Person, Brunnen oder Sockel ihrer Zelle stehen: `wand` aus dem Gespräch, sonst in einer Sackgasse
 * die Rückwand (gegenüber dem einzigen Zugang), sonst die erste geschlossene Wand (N, O, S, W); keine Wand → null (Zellmitte).
 */
export function objektWand(k: Karte, x: number, y: number): Richtung | null {
  const liste = ereignisseBei(k, x, y);
  for (const e of liste) if (e.art === "gespraech" && e.wand) return e.wand;
  const zu = RICHTUNGEN.filter((r) => kante(k, x, y, r) === "wand");
  const offen = RICHTUNGEN.filter((r) => kante(k, x, y, r) !== "wand");
  if (offen.length === 1 && zu.includes(gegenueber(offen[0]!))) return gegenueber(offen[0]!);
  return zu[0] ?? null;
}

/** Rätsel an einer Tür/einem Tor (Flag = Kanten-Flag): läuft beim Betreten bzw. am Tor; sonst Rätselstein (✋/Antippen, V57). */
export function istTorRaetsel(e: Extract<Ereignis, { art: "raetsel" }>): boolean {
  return /^(tor|offen|geheim):/.test(e.flag);
}

/** V58: Flag „Truhe offen, Inhalt liegt noch drin“; `truhe.flag` selbst = Inhalt genommen (leer). */
export function truheOffenFlag(e: Extract<Ereignis, { art: "truhe" }>): string {
  return `${e.flag}-offen`;
}
