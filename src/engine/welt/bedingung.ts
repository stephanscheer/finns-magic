import type { Bedingung, Ereignis, Karte, Spielstand } from "../../typen";
import { hatGegenstand } from "../gegenstaende";
import { ereignisseBei } from "./karte";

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

/** Rätsel an einer Tür/einem Tor (Flag = Kanten-Flag): läuft beim Betreten bzw. am Tor; sonst Rätselstein (✋/Antippen, V57). */
export function istTorRaetsel(e: Extract<Ereignis, { art: "raetsel" }>): boolean {
  return /^(tor|offen|geheim):/.test(e.flag);
}

/** V58: Flag „Truhe offen, Inhalt liegt noch drin“; `truhe.flag` selbst = Inhalt genommen (leer). */
export function truheOffenFlag(e: Extract<Ereignis, { art: "truhe" }>): string {
  return `${e.flag}-offen`;
}
