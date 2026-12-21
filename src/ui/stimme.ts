/**
 * Erzählerstimme (V70): vorab erzeugte Audios (XTTS-v2) statt Browser-Stimme.
 * Datei-Name = Hash des gesprochenen Textes (`public/stimme/<hash>.opus`), `public/stimme/index.json` = Liste der
 * vorhandenen Hashes. Der Vorleser findet die Datei allein über den aktuellen Text (nach `app.namen`):
 * eigene Heldennamen → anderer Hash → kein Audio → Browser-Stimme.
 * `scripts/vorlesetexte.ts` (Export) und `scripts/stimmen.py` (Erzeugung) nutzen dieselbe Normalisierung & denselben Hash.
 */

/**
 * Normalform eines vorgelesenen Textes (eine Folie | ein Textfenster): Absätze/Sätze mit beliebigem Leerraum
 * verbunden → genau ein Leerzeichen dazwischen; weiche Trennstriche (Silben) fallen weg.
 */
export function normalisiereVorlesetext(text: string): string {
  return text.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
}

/** FNV-1a 32 Bit über die UTF-8-Bytes → 8 Hex-Zeichen. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Id (= Datei-Name ohne Endung) eines vorgelesenen Textes; Leerraum egal (`"\n"` oder `" "` zwischen Absätzen). */
export function vorleseId(text: string): string {
  return fnv1a(normalisiereVorlesetext(text));
}

/** Pfad relativ zur Seite (Vite `base: "./"`). */
const ORDNER = "stimme/";

let index: Promise<ReadonlySet<string>> | null = null;

/**
 * `stimme/index.json` einmal laden & merken; fehlt sie (noch keine Audios) → leere Menge.
 * Netzfehler → leere Menge, aber nicht gemerkt (nächstes Vorlesen versucht es erneut).
 */
function ladeIndex(): Promise<ReadonlySet<string>> {
  index ??= fetch(`${ORDNER}index.json`)
    .then((r) => (r.ok ? (r.json() as Promise<unknown>) : []))
    .then((liste) => new Set(Array.isArray(liste) ? liste.filter((x): x is string => typeof x === "string") : []))
    .catch(() => {
      index = null;
      return new Set<string>();
    });
  return index;
}

/**
 * URL des Erzähler-Audios für `text` (eine Folie | ein Textfenster, Heldennamen schon eingesetzt) oder null
 * → dann Browser-Stimme (V70).
 */
export async function stimmeFuer(text: string): Promise<string | null> {
  const id = vorleseId(text);
  return (await ladeIndex()).has(id) ? `${ORDNER}${id}.opus` : null;
}

/** Nur für Tests: gemerkten Index vergessen. */
export function vergissStimmenIndex(): void {
  index = null;
}
