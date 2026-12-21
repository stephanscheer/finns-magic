/**
 * Vorlesen langer Texte (V35, V36) über Web Speech `speechSynthesis`.
 * Satz-Zerlegung, Wörter-Regel & Aufteilung in Äußerungen sind pur (testbar); `Vorleser` spricht EINE Äußerung
 * je Folie/Textfenster (je Satz klickte die Sprachausgabe hörbar, B4) und markiert Sätze über `boundary`-Events.
 */

import type { App } from "./app";
import { stimmeFuer } from "./stimme";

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

/** Beste deutsche Stimme aus einer Liste: Gerät (`localService`, offline) vor Netz, dann de-DE vor anderen de-*. */
export function waehleDeutscheStimme(stimmen: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const de = stimmen.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("de"));
  const punkte = (v: SpeechSynthesisVoice) =>
    (v.localService ? 2 : 0) + (v.lang.toLowerCase().replace("_", "-") === "de-de" ? 1 : 0);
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

/** Ein Stück, das als EINE Äußerung gesprochen wird: Sätze `von` … `bis - 1`, `anfaenge` = Zeichen-Offsets im `text`. */
export type Teil = { von: number; bis: number; text: string; anfaenge: number[] };

/** Höchstlänge eines Teils bei Netz-Stimmen (Chrome bricht lange Netz-Äußerungen nach ~15 s ab). */
export const NETZ_TEIL_ZEICHEN = 200;

function teilAus(saetze: readonly string[], von: number, bis: number): Teil {
  const anfaenge: number[] = [];
  let text = "";
  for (let i = von; i < bis; i++) {
    if (text) text += " ";
    anfaenge.push(text.length);
    text += saetze[i];
  }
  return { von, bis, text, anfaenge };
}

/**
 * Sätze ab `ab` (eine Folie | ein Textfenster) → genau EINE Äußerung (V36).
 * Netz-Stimme (`lokal = false`) & Text länger als NETZ_TEIL_ZEICHEN → höchstens 2 Teile, geteilt an der Satzgrenze,
 * die den längeren Teil am kürzesten macht.
 */
export function bildeTeile(saetze: readonly string[], ab: number, lokal: boolean): Teil[] {
  const von = ab;
  const bis = saetze.length;
  if (von >= bis) return [];
  const ganz = teilAus(saetze, von, bis);
  if (lokal || ganz.text.length <= NETZ_TEIL_ZEICHEN || bis - von < 2) return [ganz];
  let best = von + 1;
  let bestLaenge = Infinity;
  for (let t = von + 1; t < bis; t++) {
    const laengste = Math.max(ganz.anfaenge[t - von]! - 1, ganz.text.length - ganz.anfaenge[t - von]!);
    if (laengste < bestLaenge) {
      bestLaenge = laengste;
      best = t;
    }
  }
  return [teilAus(saetze, von, best), teilAus(saetze, best, bis)];
}

/** `boundary`-charIndex → Satz-Nummer innerhalb des Teils (letzter Satzanfang ≤ charIndex). */
export function satzBeiZeichen(anfaenge: readonly number[], charIndex: number): number {
  let k = 0;
  while (k + 1 < anfaenge.length && anfaenge[k + 1]! <= charIndex) k++;
  return k;
}

/** Optionen für `Vorleser.lies`. */
export type VorlesenOptionen = {
  /** Start einer Äußerung mit Sätzen `von` … `bis - 1` (ganzen Text dezent markieren, bis `boundary`-Events kommen) */
  beiTeil?: (von: number, bis: number) => void;
  /** URL der vorab erzeugten Erzählerstimme für genau diesen Text (V70); fehlt/Fehler → Browser-Stimme */
  audio?: string | null;
};

/** Was der Vorleser von `HTMLAudioElement` braucht (Tests: Fake). */
export type AudioSpieler = {
  volume: number;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  onended: ((this: never, ev: Event) => unknown) | null;
  onerror: ((this: never, ev: Event | string) => unknown) | null;
};
export type VorleserUmgebung = {
  neuesAudio?: (url: string) => AudioSpieler;
  /** 0–1, aus den Einstellungen */
  lautstaerke?: () => number;
};

/** Gerade lesende Vorleser → „Vorlesen aus“ stoppt alle sofort (V45). */
const aktive = new Set<Vorleser>();

/**
 * V45: Einstellung „Vorlesen“ geändert. Aus → laufendes Vorlesen überall sofort stoppen und
 * jeden Knopf mit Klasse `vorlesen-knopf` ausblenden (`:root[data-vorlesen="aus"]`, siehe geschichte.css).
 */
export function vorlesenUmschalten(an: boolean): void {
  document.documentElement.dataset.vorlesen = an ? "an" : "aus";
  if (!an) for (const v of [...aktive]) v.stopp();
}

/**
 * Liest EINE Folie bzw. EIN Textfenster vor und stoppt danach (V36: kein Auto-Blättern):
 * eine `SpeechSynthesisUtterance` für den ganzen Text (je Satz klickt die Sprachausgabe, B4).
 * Satz-Markierung über `boundary`-Events (`beiSatz`); ohne Events bleibt es bei der Teil-Markierung (`beiTeil`).
 * `stopp()` bricht sofort ab (`speechSynthesis.cancel()`); verspätete Ereignisse der abgebrochenen Äußerung
 * werden über die Durchlauf-Nummer verworfen.
 */
export class Vorleser {
  private durchlauf = 0;
  private aktuell: SpeechSynthesisUtterance | null = null;
  private audio: AudioSpieler | null = null;
  private laeuftFlag = false;
  private beendet: ((abgebrochen: boolean) => void) | null = null;
  private readonly beiVerstecken = () => {
    if (document.visibilityState === "hidden") this.stopp();
  };

  /** `stimme` = Browser-Stimme oder null (dann nur Erzähler-Audio möglich). */
  constructor(
    private readonly stimme: SpeechSynthesisVoice | null,
    private readonly umgebung: VorleserUmgebung = {},
  ) {}

  /** Kann überhaupt mit der Browser-Stimme lesen? */
  get hatStimme(): boolean {
    return this.stimme !== null;
  }

  get laeuft(): boolean {
    return this.laeuftFlag;
  }

  /**
   * Liest `saetze[ab…]` (eine Folie | ein Textfenster). `beiSatz(i)` sobald ein `boundary`-Event Satz i erreicht,
   * `fertig(abgebrochen)` am Schluss.
   */
  lies(
    saetze: readonly string[],
    ab: number,
    beiSatz: (i: number) => void,
    fertig: (abgebrochen: boolean) => void,
    opt: VorlesenOptionen = {},
  ): void {
    this.stopp();
    const nr = ++this.durchlauf;
    this.laeuftFlag = true;
    aktive.add(this);
    globalThis.document?.addEventListener("visibilitychange", this.beiVerstecken);
    this.beendet = fertig;
    if (opt.audio) this.spieleAudio(nr, opt.audio, () => this.sprichBrowser(nr, saetze, ab, beiSatz, opt), () => opt.beiTeil?.(ab, saetze.length));
    else this.sprichBrowser(nr, saetze, ab, beiSatz, opt);
  }

  /** Erzähler-Audio (V70): ganzer Text markiert; Fehler → `sonst` (Browser-Stimme). */
  private spieleAudio(nr: number, url: string, sonst: () => void, markiereGanz: () => void): void {
    const neu = this.umgebung.neuesAudio ?? ((u: string) => new Audio(u));
    const a = neu(url);
    a.volume = this.umgebung.lautstaerke?.() ?? 1;
    this.audio = a;
    const fehler = () => {
      if (nr !== this.durchlauf || this.audio !== a) return;
      this.audio = null;
      sonst();
    };
    a.onended = () => {
      if (nr === this.durchlauf) this.ende(false);
    };
    a.onerror = fehler;
    markiereGanz();
    a.play().catch(fehler);
  }

  private sprichBrowser(
    nr: number,
    saetze: readonly string[],
    ab: number,
    beiSatz: (i: number) => void,
    opt: VorlesenOptionen,
  ): void {
    const s = synth();
    const stimme = this.stimme;
    if (!s || !stimme) {
      this.ende(false);
      return;
    }
    const teile = bildeTeile(saetze, ab, stimme.localService);
    const sprich = (t: number) => {
      if (nr !== this.durchlauf) return;
      const teil = teile[t];
      if (!teil) {
        this.ende(false);
        return;
      }
      opt.beiTeil?.(teil.von, teil.bis);
      const u = new SpeechSynthesisUtterance(teil.text);
      u.lang = "de-DE";
      u.voice = stimme;
      u.rate = 0.9;
      let letzter = -1;
      u.onboundary = (ev) => {
        if (nr !== this.durchlauf) return;
        const k = satzBeiZeichen(teil.anfaenge, ev.charIndex);
        if (k === letzter) return;
        letzter = k;
        beiSatz(teil.von + k);
      };
      const weiter = () => {
        if (nr === this.durchlauf) sprich(t + 1);
      };
      u.onend = weiter;
      // Fehler (z. B. „interrupted“ beim Stopp) → nach Stopp nichts mehr; sonst nicht hängen bleiben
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
    window.setTimeout(() => sprich(0), 50);
  }

  private ende(abgebrochen: boolean): void {
    if (!this.laeuftFlag) return;
    this.laeuftFlag = false;
    this.aktuell = null;
    aktive.delete(this);
    globalThis.document?.removeEventListener("visibilitychange", this.beiVerstecken);
    const f = this.beendet;
    this.beendet = null;
    f?.(abgebrochen);
  }

  /** Sofort verstummen (V36). Ruft `fertig(true)`, falls gerade gelesen wurde. */
  stopp(): void {
    this.durchlauf++;
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    if (this.aktuell) synth()?.cancel();
    this.ende(true);
  }
}

// ── Vorlesen-Knopf (gemeinsam für Geschichte & Textfenster) ──────────────

/** V71: Beschriftung „🔊 2 Gold“, kostenlos nur „🔊“. */
export function vorlesePreisText(preis: number): string {
  return preis > 0 ? `🔊 ${preis} Gold` : "🔊";
}

/**
 * V71: Vorlesen bezahlen. Kein laufendes Spiel (Intro vor Spielstart) oder Preis 0 → kostenlos.
 * Zu wenig Gold → false, nichts abgebucht.
 */
export function bezahleVorlesen(spiel: { gold: number } | null, preis: number): boolean {
  if (!spiel || preis <= 0) return true;
  if (spiel.gold < preis) return false;
  spiel.gold -= preis;
  return true;
}

/** Was vorgelesen wird: eine Folie bzw. ein Textfenster, alles schon mit `app.namen()` ersetzt. */
export type Vorlesestelle = {
  /** Absätze des ganzen zusammenhängenden Texts (alle Folien | das Textfenster) → 40-Wörter-Regel (V35) */
  ganzerText: readonly string[];
  /** Absätze der aktuellen Folie bzw. des Textfensters (für die Erzählerstimme, V70) */
  absaetze(): readonly string[];
  /** deren Sätze in Anzeige-Reihenfolge; `beiSatz`/`beiTeil` zählen ab 0 in dieser Liste */
  saetze(): readonly string[];
  /** laufender Satz (boundary-Events) */
  beiSatz(i: number): void;
  /** ganzer Text dezent markiert (Erzähler-Audio | noch keine boundary-Events) */
  beiTeil(von: number, bis: number): void;
  /** Vorlesen vorbei (fertig | gestoppt) → Markierung weg */
  ende(): void;
};
export type VorlesenKnopf = {
  knopf: HTMLButtonElement;
  /** nach Folienwechsel: stoppt, prüft Erzähler-Audio & Stimme neu */
  aktualisiere(): void;
  /** Bildschirm verlassen / blättern: sofort still (V36) */
  stopp(): void;
};

/**
 * Vorlesen-Knopf samt Logik: sichtbar ⇔ Vorlesen an & Text lang (V35) & (Erzähler-Audio für diesen Text (V70)
 * | deutsche Browser-Stimme); Preis je Folie/Textfenster beim Start abgebucht (V71); `vorlesen-knopf` → V45.
 */
export function vorlesenKnopf(app: App, stelle: Vorlesestelle): VorlesenKnopf {
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.className = "knopf vorlesen-knopf";
  knopf.hidden = true;
  const lang = istLangerText(stelle.ganzerText);
  let vorleser: Vorleser | null = null;
  let audio: string | null = null;
  /** Prüf-Durchlauf: verspätete Antworten nach Folienwechsel verwerfen */
  let pruefung = 0;
  const preis = () => (app.spiel ? app.einstellungen.vorlesePreis : 0);

  const zeige = () => {
    if (vorleser?.laeuft) {
      knopf.disabled = false;
      knopf.textContent = "■ Stopp";
      knopf.setAttribute("aria-label", "Vorlesen stoppen");
      return;
    }
    const p = preis();
    const zuWenig = app.spiel !== null && p > 0 && app.spiel.gold < p;
    knopf.disabled = zuWenig;
    knopf.textContent = zuWenig ? "Zu wenig Gold." : vorlesePreisText(p);
    knopf.setAttribute("aria-label", zuWenig ? "Zu wenig Gold zum Vorlesen" : p > 0 ? `Vorlesen für ${p} Gold` : "Vorlesen");
  };

  const stopp = () => {
    pruefung++;
    vorleser?.stopp();
  };

  const aktualisiere = () => {
    stopp();
    const nr = pruefung;
    audio = null;
    if (!app.einstellungen.vorlesen || !lang) {
      knopf.hidden = true;
      return;
    }
    void Promise.all([deutscheStimme(), stimmeFuer(stelle.absaetze().join("\n"))]).then(([stimme, url]) => {
      if (nr !== pruefung) return;
      audio = url;
      vorleser = new Vorleser(stimme, { lautstaerke: () => app.einstellungen.lautstaerke });
      knopf.hidden = !app.einstellungen.vorlesen || (!stimme && !url);
      zeige();
    });
  };

  knopf.addEventListener("click", () => {
    if (!vorleser) return;
    if (vorleser.laeuft) {
      vorleser.stopp();
      return;
    }
    const p = preis();
    if (!bezahleVorlesen(app.spiel, p)) {
      zeige();
      return;
    }
    if (p > 0) app.speichern();
    vorleser.lies(
      stelle.saetze(),
      0,
      (i) => stelle.beiSatz(i),
      () => {
        stelle.ende();
        zeige();
      },
      { beiTeil: (von, bis) => stelle.beiTeil(von, bis), audio },
    );
    zeige();
  });

  return { knopf, aktualisiere, stopp };
}
