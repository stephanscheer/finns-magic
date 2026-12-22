/**
 * `npx tsx scripts/vorlesetexte.ts` (V70): alle Texte, die der Vorleser als EINE Äußerung spricht, mit Standard-Heldennamen
 * → JSON-Liste `{ id, hash, text }` auf stdout (Statistik auf stderr). `scripts/stimmen.py` erzeugt daraus die Audios.
 *
 * Erfasst wird, was V35 vorlesbar macht:
 * - Intro: jede Folie (immer vorlesbar),
 * - `geschichte`-Ereignisse aller Karten & Ende: jede Folie, wenn die ganze Geschichte ≥ 40 Wörter hat,
 * - Textfenster ≥ 40 Wörter: `text`, `inschrift`, `gespraech` („<npc> sagt:“ + Text).
 *   Brunnen-Fenster hängen einen Werte-Satz an und sind kurz → eigene Zählung unten (Hinweis bei Treffer).
 * `hash` = `vorleseId(text)` = Datei-Name in `public/stimme/`.
 */
import { pathToFileURL } from "node:url";
import type { Ereignis, Folie } from "../src/typen";
import { ENDE, INTRO, KARTEN } from "../src/welt";
import { istLangerText, zaehleWoerter, zerlegeSaetze } from "../src/ui/vorlesen";
import { normalisiereVorlesetext, vorleseId } from "../src/ui/stimme";

/** wie `STANDARD_NAMEN` in src/ui/app.ts (V56) */
const NAMEN: Record<string, string> = { torvik: "Torvik", lysa: "Lysa", hagen: "Hagen", mira: "Mira" };

/** `saetze` = Satz-Zerlegung wie im Spiel; `stimmen.py` spricht satzweise (XTTS halluziniert bei langen Stücken). */
export type Vorlesetext = { id: string; hash: string; text: string; saetze: string[] };

function namen(text: string): string {
  return text.replace(/\{(torvik|lysa|hagen|mira)\}/g, (_, id: string) => NAMEN[id]!);
}

export function vorlesetexte(): { texte: Vorlesetext[]; brunnenLang: string[] } {
  const texte: Vorlesetext[] = [];
  const schon = new Set<string>();
  const neu = (id: string, absaetze: readonly string[]) => {
    // genau der Text einer Äußerung: Sätze aller Absätze, mit Leerzeichen verbunden (wie `Vorleser`/`bildeTeile`)
    const saetze = absaetze.flatMap((a) => zerlegeSaetze(namen(a))).map(normalisiereVorlesetext).filter(Boolean);
    const text = normalisiereVorlesetext(saetze.join(" "));
    if (!text) return;
    const hash = vorleseId(text);
    if (schon.has(hash)) return; // gleicher Text an zwei Stellen → ein Audio
    schon.add(hash);
    texte.push({ id, hash, text, saetze });
  };
  const folien = (praefix: string, f: readonly Folie[], immer: boolean) => {
    if (!immer && !istLangerText(f.flatMap((x) => x.text.map(namen)))) return;
    f.forEach((x, i) => neu(`${praefix}-${i + 1}`, x.text));
  };
  const fenster = (id: string, absaetze: readonly string[]) => {
    if (istLangerText(absaetze.map(namen))) neu(id, absaetze);
  };

  folien("intro", INTRO, true);
  const brunnenLang: string[] = [];
  for (const [kid, karte] of Object.entries(KARTEN)) {
    const zaehler: Record<string, number> = {};
    const nr = (art: string) => (zaehler[art] = (zaehler[art] ?? 0) + 1);
    for (const ereignisse of Object.values(karte.ereignisse)) {
      for (const e of ereignisse as Ereignis[]) {
        if (e.art === "geschichte") folien(`${kid}-geschichte-${nr(e.art)}`, e.folien, false);
        else if (e.art === "text" || e.art === "inschrift") fenster(`${kid}-${e.art}-${nr(e.art)}`, e.text);
        else if (e.art === "gespraech") fenster(`${kid}-gespraech-${nr(e.art)}`, [`${e.npc} sagt:`, ...e.text]);
        else if (e.art === "brunnen" && zaehleWoerter(e.text.map(namen)) + 5 >= 40) brunnenLang.push(`${kid}-brunnen-${nr(e.art)}`);
      }
    }
  }
  folien("ende", ENDE, false);
  return { texte, brunnenLang };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { texte, brunnenLang } = vorlesetexte();
  const woerter = texte.reduce((n, t) => n + zaehleWoerter([t.text]), 0);
  const zeichen = texte.reduce((n, t) => n + t.text.length, 0);
  process.stdout.write(`${JSON.stringify(texte, null, 1)}\n`);
  process.stderr.write(`${texte.length} Vorlesetexte, ${woerter} Wörter, ${zeichen} Zeichen\n`);
  if (brunnenLang.length) process.stderr.write(`Achtung: lange Brunnen-Texte ohne Audio: ${brunnenLang.join(", ")}\n`);
}
