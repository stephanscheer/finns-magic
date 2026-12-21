/**
 * Vorlesen langer Texte (V35, V36) über Web Speech `speechSynthesis`.
 * Satz-Zerlegung & Wörter-Regel sind pur (testbar); `Vorleser` spricht je Satz eine eigene Äußerung,
 * damit die Satz-Markierung ohne `boundary`-Events stimmt und Chrome nicht nach ~15 s verstummt.
 */

/** Grenze „lang“: zusammenhängender Text ab so vielen Wörtern ist vorlesbar (V35). */
export const LANG_AB_WOERTERN = 40;

/** Abkürzungen (klein, ohne Punkt), nach denen kein Satz endet. Einzelbuchstaben („z. B.“) & Zahlen („3. Ebene“) zählen automatisch. */
const ABKUERZUNGEN: Record<string, true> = {
  bzw: true, ca: true, dr: true, etc: true, evtl: true, ggf: true, hr: true, fr: true, inkl: true, nr: true,
  st: true, usw: true, vgl: true, bspw: true, sog: true, "u.a": true, "z.b": true, "d.h": true,
};
const SATZENDE = ".!?…";
/** schließende Anführungszeichen/Klammern direkt nach dem Satzzeichen gehören noch zum Satz */
const SCHLIESSEND = "“”\"«»’')";
/** mögliche Satzanfänge außer Großbuchstaben */
const OEFFNEND = "„\"»«‚'(“";

/** Wort direkt vor Position `ende` (ohne Satzzeichen davor). */
function wortVor(text: string, ende: number): string {
  let a = ende;
  while (a > 0 && !/\s/.test(text[a - 1]!)) a--;
  return text.slice(a, ende).replace(/^[„"»«‚'(“]+/, "");
}

/** Ein Absatz → Sätze in Reihenfolge, ohne Lücke & ohne Doppel (V36). */
export function zerlegeSaetze(absatz: string): string[] {
  const text = absatz.replace(/\s+/g, " ").trim();
  const saetze: string[] = [];
  let anfang = 0;
  let i = 0;
  while (i < text.length) {
    if (!SATZENDE.includes(text[i]!)) {
      i++;
      continue;
    }
    let j = i;
    while (j < text.length && SATZENDE.includes(text[j]!)) j++;
    while (j < text.length && SCHLIESSEND.includes(text[j]!)) j++;
    if (j >= text.length) break;
    if (text[j] !== " ") {
      i = j;
      continue;
    }
    const naechstes = text[j + 1] ?? "";
    let ende = /[\p{Lu}\d]/u.test(naechstes) || (naechstes !== "" && OEFFNEND.includes(naechstes));
    // nur ein einzelner Punkt kann eine Abkürzung oder Ordnungszahl sein
    if (ende && text.slice(i, j).replace(/[“”"«»’')]/g, "") === ".") {
      const wort = wortVor(text, i).toLocaleLowerCase("de");
      if (/^\p{L}$/u.test(wort) || /^\d+$/.test(wort) || ABKUERZUNGEN[wort]) ende = false;
    }
    if (ende) {
      saetze.push(text.slice(anfang, j).trim());
      anfang = j + 1;
    }
    i = j;
  }
  const rest = text.slice(anfang).trim();
  if (rest) saetze.push(rest);
  return saetze;
}

/** Wörter über alle Absätze (Tokens mit mindestens einem Buchstaben oder einer Ziffer). */
export function zaehleWoerter(absaetze: readonly string[]): number {
  let n = 0;
  for (const a of absaetze) for (const t of a.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(t)) n++;
  return n;
}

/** V35: zusammenhängender Text (alle Folien | ein Textfenster) ist lang genug zum Vorlesen. */
export function istLangerText(absaetze: readonly string[]): boolean {
  return zaehleWoerter(absaetze) >= LANG_AB_WOERTERN;
}

/** V35: Vorlesen-Knopf ⇔ lang & Einstellung an & deutsche Stimme vorhanden. */
export function vorlesenAnbieten(absaetze: readonly string[], einstellungAn: boolean, stimmeDa: boolean): boolean {
  return einstellungAn && stimmeDa && istLangerText(absaetze);
}

// ── Web Speech ───────────────────────────────────────────────────────────

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
}

/** Beste deutsche Stimme aus einer Liste: de-DE vor anderen de-*, Gerät (offline) vor Netz. */
export function waehleDeutscheStimme(stimmen: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const de = stimmen.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("de"));
  const punkte = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase().replace("_", "-") === "de-de" ? 2 : 0) + (v.localService ? 1 : 0);
  return de.sort((a, b) => punkte(b) - punkte(a))[0] ?? null;
}

let stimmeVersprochen: Promise<SpeechSynthesisVoice | null> | null = null;

/**
 * Deutsche Stimme des Geräts oder null. Chrome füllt `getVoices()` oft erst nach `voiceschanged` → kurz warten.
 * Ergebnis „keine“ wird nicht gemerkt, damit eine später geladene Stimme noch erkannt wird.
 */
export function deutscheStimme(): Promise<SpeechSynthesisVoice | null> {
  const s = synth();
  if (!s) return Promise.resolve(null);
  const sofort = waehleDeutscheStimme(s.getVoices());
  if (sofort) return Promise.resolve(sofort);
  if (stimmeVersprochen) return stimmeVersprochen;
  // Promise-Konstruktor statt Promise.withResolvers: ältere iPads (Safari < 17.4) kennen das nicht
  let resolve!: (v: SpeechSynthesisVoice | null) => void;
  const promise = new Promise<SpeechSynthesisVoice | null>((r) => (resolve = r));
  stimmeVersprochen = promise;
  const ende = (v: SpeechSynthesisVoice | null) => {
    window.clearTimeout(timer);
    s.removeEventListener("voiceschanged", pruefe);
    stimmeVersprochen = null;
    resolve(v);
  };
  const pruefe = () => {
    const v = waehleDeutscheStimme(s.getVoices());
    if (v) ende(v);
  };
  const timer = window.setTimeout(() => ende(waehleDeutscheStimme(s.getVoices())), 2000);
  s.addEventListener("voiceschanged", pruefe);
  return promise;
}

/**
 * Liest Sätze nacheinander, je Satz eine `SpeechSynthesisUtterance` (de-DE).
 * `stopp()` bricht sofort ab (`speechSynthesis.cancel()`, V36); verspätete `end`-Ereignisse
 * der abgebrochenen Äußerung werden über die Durchlauf-Nummer verworfen.
 */
export class Vorleser {
  private durchlauf = 0;
  private aktuell: SpeechSynthesisUtterance | null = null;
  private laeuftFlag = false;
  private beendet: ((abgebrochen: boolean) => void) | null = null;
  private readonly beiVerstecken = () => {
    if (document.visibilityState === "hidden") this.stopp();
  };

  constructor(private readonly stimme: SpeechSynthesisVoice) {}

  get laeuft(): boolean {
    return this.laeuftFlag;
  }

  /** Liest `saetze[ab…]` bis zum Ende. `beiSatz(i)` vor jedem Satz, `fertig(abgebrochen)` am Schluss. */
  lies(saetze: readonly string[], ab: number, beiSatz: (i: number) => void, fertig: (abgebrochen: boolean) => void): void {
    const s = synth();
    if (!s) return;
    this.stopp();
    const nr = ++this.durchlauf;
    this.laeuftFlag = true;
    document.addEventListener("visibilitychange", this.beiVerstecken);
    this.beendet = fertig;
    const sprich = (i: number) => {
      if (nr !== this.durchlauf) return;
      if (i >= saetze.length) {
        this.ende(false);
        return;
      }
      beiSatz(i);
      const u = new SpeechSynthesisUtterance(saetze[i]);
      u.lang = "de-DE";
      u.voice = this.stimme;
      u.rate = 0.9;
      const weiter = () => {
        if (nr === this.durchlauf) sprich(i + 1);
      };
      u.onend = weiter;
      // Fehler eines Satzes (z. B. „interrupted“ beim Stopp) → nicht hängen bleiben, aber nach Stopp nichts mehr
      u.onerror = (ev) => {
        if (ev.error === "interrupted" || ev.error === "canceled") return;
        weiter();
      };
      // Referenz halten: Chrome verliert sonst Äußerungen samt `end`-Ereignis
      this.aktuell = u;
      if (s.paused) s.resume();
      s.speak(u);
    };
    // Chrome verschluckt `speak` direkt nach `cancel` gelegentlich → einen Takt warten
    window.setTimeout(() => sprich(ab), 50);
  }

  private ende(abgebrochen: boolean): void {
    if (!this.laeuftFlag) return;
    this.laeuftFlag = false;
    this.aktuell = null;
    document.removeEventListener("visibilitychange", this.beiVerstecken);
    const f = this.beendet;
    this.beendet = null;
    f?.(abgebrochen);
  }

  /** Sofort verstummen (V36). Ruft `fertig(true)`, falls gerade gelesen wurde. */
  stopp(): void {
    this.durchlauf++;
    const s = synth();
    if (this.laeuftFlag || this.aktuell) s?.cancel();
    this.ende(true);
  }
}
