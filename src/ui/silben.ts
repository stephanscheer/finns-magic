/**
 * Silbenfarben (V44): Wörter in Sprechsilben zerlegen und abwechselnd blau/rot färben (.s1/.s2).
 * Übernommen aus Finns Quest. Trennmuster (≈ 700 KB) werden erst geladen, wenn die Einstellung an ist.
 */
type Trenner = (wort: string) => string;
export type Silbenzerleger = (wort: string) => string[];

const VOKAL = "aeiouäöüyAEIOUÄÖÜY";
const DOPPELLAUT = /^(au|ei|eu|ie|äu|ai)/i;
/** Konsonanten, die wie ein Laut zählen (sch, ch, ck, ph, qu) oder ein einzelner Konsonant. */
const EIN_KONSONANT = /^(sch|ch|ck|ph|qu|[^aeiouäöüy])/i;
/** Wörter (Buchstabenfolgen) und alles dazwischen; ungerade Indizes nach split = Wörter. */
const WORT = /([A-Za-zÄÖÜäöüß]+)/;

/**
 * Zerlegt ein Wort in Sprechsilben. Basis ist die Silbentrennung (Liang-Muster);
 * die lässt einzelne Vokale am Wortanfang stehen („Aben|teu|er“), Sprechsilben trennen sie ab („A|ben|teu|er“).
 */
export function silben(wort: string, trenne: Trenner): string[] {
  const teile = trenne(wort).split("|");
  const erstes = teile[0]!;
  if (erstes.length >= 3 && VOKAL.includes(erstes[0]!) && !DOPPELLAUT.test(erstes)) {
    const rest = erstes.slice(1);
    const k = EIN_KONSONANT.exec(rest)?.[0];
    if (k && rest.length > k.length && VOKAL.includes(rest[k.length]!)) {
      return [erstes[0]!, rest, ...teile.slice(1)];
    }
  }
  return teile;
}

let geladen: Silbenzerleger | null = null;

/**
 * Lädt die deutschen Trennmuster. Dynamischer Import mit Absicht: ≈ 700 KB nur laden, wenn Silbenfarben an sind
 * (eigener Chunk, liegt trotzdem offline im Precache).
 */
export async function ladeSilben(): Promise<Silbenzerleger> {
  if (geladen) return geladen;
  const { hyphenateSync } = (await import("hyphen/de")).default;
  const trenne: Trenner = (w) => hyphenateSync(w, { hyphenChar: "|", minWordLength: 3 });
  geladen = (w) => silben(w, trenne);
  return geladen;
}

/**
 * Text als DOM-Fragment. Mit Zerleger: jedes Wort ein `.wort`-Span mit Silben-Spans `.s1`/`.s2`
 * (Zählung beginnt je Wort neu, wie in der Schule). Ohne Zerleger: reiner Textknoten.
 */
export function silbenText(text: string, zerleger: Silbenzerleger | null): DocumentFragment {
  const f = document.createDocumentFragment();
  if (!zerleger) {
    f.append(text);
    return f;
  }
  text.split(WORT).forEach((stueck, i) => {
    if (!stueck) return;
    if (i % 2 === 0) {
      f.append(stueck);
      return;
    }
    const wort = document.createElement("span");
    wort.className = "wort";
    zerleger(stueck).forEach((s, j) => {
      const silbe = document.createElement("span");
      silbe.className = j % 2 === 0 ? "s1" : "s2";
      silbe.textContent = s;
      wort.append(silbe);
    });
    f.append(wort);
  });
  return f;
}
