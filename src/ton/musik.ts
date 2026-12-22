/**
 * V98: Leise Hintergrundmusik, im Browser erzeugt (Web Audio, ⊥ Dateien, V39) – nie zweimal gleich.
 * Stadt: freundlich in C-Dur (Laute, Flöte, weiche Flächen, leise Trommel); nachts ruhiger ohne Trommel.
 * Dungeon: dunkler Klangteppich in d-Moll (Brummen, einzelne Glockentöne, Tropfen, fernes Grollen);
 * Kristallhalle tiefer. Kampf: Trommeln und Bass in a-Moll, gedämpft.
 * V101 Außenwelt (Wiese): luftig in G-Dur, Harfe & Flöte, Vogelzwitschern, keine Trommel; nachts wie die Stadt nachts.
 * Planung im Voraus (Look-ahead) über `AudioContext.currentTime`; Wechsel der Stimmung blendet über.
 */
export type Stimmung = "stadt" | "nacht" | "wiese" | "dungeon" | "tief" | "kampf";

type Thema = {
  bpm: number;
  /** Gesamtpegel der Stimmung (abgeglichen: Musik ≈ 10 dB unter den Geräuschen) */
  pegel: number;
  /** Dauerklänge beim Start (Brummen); gibt eine Stopp-Funktion zurück */
  start?: (w: Werkzeug, zeit: number) => () => void;
  /** Noten eines Schlags (Viertel) `i` ab Zeit `t`; `sek` = Sekunden je Schlag */
  schlag: (w: Werkzeug, i: number, t: number, sek: number) => void;
};

/** Laufende Stimmung: eigener Lautstärke-Regler zum Überblenden */
type Lauf = { stimmung: Stimmung; thema: Thema; gain: GainNode; schlag: number; naechster: number; stopp: () => void };

/** MIDI-Note → Hz */
const hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);
const zufall = <T>(liste: readonly T[]): T => liste[Math.floor(Math.random() * liste.length)]!;

/** Klang-Bausteine auf einem Ziel-Knoten (dem Regler der Stimmung) */
class Werkzeug {
  constructor(
    readonly c: AudioContext,
    readonly ziel: AudioNode,
    private readonly rauschen: AudioBuffer,
  ) {}

  /** Hüllkurve: Anstieg `a`, dann exponentiell auf 0 bis `t + d` */
  private huelle(t: number, d: number, l: number, a: number): GainNode {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(l, t + Math.min(a, d / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(this.ziel);
    return g;
  }

  osz(typ: OscillatorType, f: number, t: number, d: number, l: number, a = 0.005, f2?: number, filter?: number): void {
    const g = this.huelle(t, d, l, a);
    const o = this.c.createOscillator();
    o.type = typ;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    if (filter) {
      const lp = this.c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = filter;
      o.connect(lp);
      lp.connect(g);
    } else o.connect(g);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  geraeusch(typ: BiquadFilterType, f: number, t: number, d: number, l: number, a = 0.005, f2?: number, q = 0.7): void {
    const g = this.huelle(t, d, l, a);
    const filt = this.c.createBiquadFilter();
    filt.type = typ;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(f, t);
    if (f2) filt.frequency.exponentialRampToValueAtTime(f2, t + d);
    filt.connect(g);
    const r = this.c.createBufferSource();
    r.buffer = this.rauschen;
    r.loop = true;
    r.connect(filt);
    r.start(t, Math.random() * 0.5);
    r.stop(t + d + 0.05);
  }

  /** Gezupft (Laute/Harfe): Dreieck + leiser Oberton, gedämpft */
  zupf(m: number, t: number, l: number, d = 1.1): void {
    this.osz("triangle", hz(m), t, d, l, 0.004, undefined, 2600);
    this.osz("sine", hz(m) * 2, t, d * 0.5, l * 0.25);
  }

  /** Weiche Fläche: je Ton zwei leicht verstimmte Oszillatoren, langsamer Anstieg */
  flaeche(noten: number[], t: number, d: number, l: number): void {
    for (const m of noten) {
      this.osz("triangle", hz(m) * 1.003, t, d, l, Math.min(1.2, d / 3), undefined, 1100);
      this.osz("sine", hz(m) * 0.997, t, d, l, Math.min(1.2, d / 3));
    }
  }

  /** Flöte: Sinus mit leichtem Vibrato */
  floete(m: number, t: number, d: number, l: number): void {
    const g = this.huelle(t, d, l, 0.08);
    const o = this.c.createOscillator();
    o.type = "sine";
    o.frequency.value = hz(m);
    const vib = this.c.createOscillator();
    vib.frequency.value = 5.2;
    const tiefe = this.c.createGain();
    tiefe.gain.value = hz(m) * 0.006;
    vib.connect(tiefe);
    tiefe.connect(o.frequency);
    o.connect(g);
    o.start(t);
    vib.start(t);
    o.stop(t + d + 0.05);
    vib.stop(t + d + 0.05);
    this.geraeusch("bandpass", hz(m) * 2, t, 0.12, l * 0.15, 0.02, undefined, 2);
  }

  /** Glocke/Harfe im Gewölbe: unharmonische Teiltöne, langes Ausklingen */
  glocke(m: number, t: number, l: number, d = 3.2): void {
    this.osz("sine", hz(m), t, d, l, 0.003);
    this.osz("sine", hz(m) * 2.76, t, d * 0.5, l * 0.25, 0.003);
    this.osz("sine", hz(m) * 5.4, t, d * 0.25, l * 0.08, 0.003);
  }

  trommel(t: number, l: number, tief = 1): void {
    this.osz("sine", 115 * tief, t, 0.22, l, 0.003, 48 * tief);
    this.geraeusch("lowpass", 500, t, 0.06, l * 0.4);
  }
}

// ── Themen ────────────────────────────────────────────────────────────────

/** Stadt: C – G – a – F, je zwei Takte */
const STADT_AKKORDE = [
  { bass: 36, flaeche: [60, 64, 67], arp: [72, 76, 79, 84] },
  { bass: 43, flaeche: [59, 62, 67], arp: [71, 74, 79, 83] },
  { bass: 45, flaeche: [57, 60, 64], arp: [69, 72, 76, 81] },
  { bass: 41, flaeche: [57, 60, 65], arp: [69, 72, 77, 81] },
];
/** C-Dur-Pentatonik für die Flöte */
const STADT_MELODIE = [72, 74, 76, 79, 81, 84, 86];
const ARP_MUSTER = [0, 1, 2, 1, 3, 2, 1, 2];

function stadtThema(nacht: boolean): Thema {
  let melodie = false;
  let ton = 2;
  return {
    bpm: nacht ? 66 : 84,
    pegel: 3,
    schlag(w, i, t, sek) {
      const ak = STADT_AKKORDE[Math.floor(i / 8) % STADT_AKKORDE.length]!;
      const schlag = i % 4;
      if (i % 8 === 0) w.flaeche(ak.flaeche, t, sek * 8, nacht ? 0.018 : 0.022);
      if (schlag === 0 || schlag === 2) {
        w.zupf(ak.bass, t, 0.09, sek * 1.8);
        if (!nacht) w.trommel(t, schlag === 0 ? 0.07 : 0.045);
      }
      // Laute: zwei Achtel je Schlag
      for (let k = 0; k < 2; k++) {
        if (Math.random() < (nacht ? 0.5 : 0.8)) w.zupf(ak.arp[ARP_MUSTER[(i * 2 + k) % 8]!]!, t + (k * sek) / 2, 0.045, 0.9);
        if (!nacht) w.geraeusch("highpass", 7000, t + (k * sek) / 2, 0.04, k ? 0.008 : 0.012);
      }
      // Flöte: manche 4-Takt-Abschnitte, Töne als Zufallsweg durch die Pentatonik
      if (i % 16 === 0) melodie = Math.random() < (nacht ? 0.35 : 0.55);
      if (melodie && Math.random() < 0.45) {
        ton = Math.max(0, Math.min(STADT_MELODIE.length - 1, ton + zufall([-2, -1, -1, 1, 1, 2])));
        w.floete(STADT_MELODIE[ton]!, t, sek * zufall([1, 1.5, 2]), 0.035);
      }
    },
  };
}

/** Wiese: G – D – e – C, je zwei Takte; G-Dur-Pentatonik für die Flöte */
const WIESE_AKKORDE = [
  { bass: 43, flaeche: [59, 62, 67], arp: [67, 71, 74, 79] },
  { bass: 38, flaeche: [57, 62, 66], arp: [66, 69, 74, 78] },
  { bass: 40, flaeche: [59, 64, 67], arp: [67, 71, 76, 79] },
  { bass: 36, flaeche: [60, 64, 67], arp: [67, 72, 76, 79] },
];
const WIESE_MELODIE = [74, 76, 79, 81, 83, 86, 88];

/** V101 Außenwelt am Tag: weite Flächen, Harfe in ruhigen Vierteln, Flöte, ab und zu ein Vogel */
function wieseThema(): Thema {
  let melodie = false;
  let ton = 2;
  return {
    bpm: 72,
    pegel: 3,
    schlag(w, i, t, sek) {
      const ak = WIESE_AKKORDE[Math.floor(i / 8) % WIESE_AKKORDE.length]!;
      if (i % 8 === 0) w.flaeche(ak.flaeche, t, sek * 8, 0.024);
      if (i % 4 === 0) w.zupf(ak.bass, t, 0.08, sek * 3);
      if (Math.random() < 0.7) w.zupf(ak.arp[ARP_MUSTER[i % 8]! % ak.arp.length]!, t, 0.04, 1.4);
      if (i % 16 === 0) melodie = Math.random() < 0.6;
      if (melodie && Math.random() < 0.5) {
        ton = Math.max(0, Math.min(WIESE_MELODIE.length - 1, ton + zufall([-2, -1, -1, 1, 1, 2])));
        w.floete(WIESE_MELODIE[ton]!, t, sek * zufall([1, 1.5, 2]), 0.035);
      }
      // Vogel: zwei, drei schnelle hohe Zwitscher
      if (Math.random() < 0.08) {
        const f = 2600 + Math.random() * 1400;
        for (let k = 0; k < zufall([2, 3]); k++) w.osz("sine", f, t + k * 0.11, 0.07, 0.012, 0.004, f * 1.35);
      }
    },
  };
}

/** Dungeon: d-Moll-Brummen, Glockentöne, Tropfen, Grollen; `tiefer` = Kristallhalle */
function dungeonThema(tiefer: boolean): Thema {
  const v = tiefer ? -3 : 0;
  const glocken = [50, 53, 55, 57, 60, 62, 65].map((m) => m + v + (tiefer ? 12 : 0));
  return {
    bpm: tiefer ? 48 : 54,
    pegel: 1.6,
    start(w, zeit) {
      const c = w.c;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = tiefer ? 200 : 280;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoTiefe = c.createGain();
      lfoTiefe.gain.value = 120;
      lfo.connect(lfoTiefe);
      lfoTiefe.connect(lp.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, zeit);
      g.gain.linearRampToValueAtTime(0.05, zeit + 3);
      lp.connect(g);
      g.connect(w.ziel);
      const quellen = [38 + v, 45 + v, 50 + v].map((m, n) => {
        const o = c.createOscillator();
        o.type = n === 0 ? "sawtooth" : "triangle";
        o.frequency.value = hz(m) * (n === 2 ? 1.004 : 1);
        o.connect(lp);
        o.start(zeit);
        return o;
      });
      lfo.start(zeit);
      return () => {
        const jetzt = c.currentTime;
        for (const o of [...quellen, lfo]) o.stop(jetzt + 2);
      };
    },
    schlag(w, i, t, sek) {
      if (i % 4 === 0 && Math.random() < 0.55) w.glocke(zufall(glocken), t, tiefer ? 0.04 : 0.05);
      if (Math.random() < 0.07) w.osz("sine", 1500 + Math.random() * 600, t + Math.random() * sek, 0.07, 0.02, 0.002, 900);
      if (i % 32 === 0) w.osz("sine", 55, t, 2.5, 0.08, 0.3, 32);
      if (i % 16 === 8 && Math.random() < 0.5) w.geraeusch("bandpass", 300, t, sek * 4, 0.02, sek, 900, 1.5);
    },
  };
}

/** Kampf: a – F – G – E, Trommeln & Bass in Achteln, kurze Akkord-Stöße */
const KAMPF_AKKORDE = [
  { bass: 33, akkord: [57, 60, 64] },
  { bass: 29, akkord: [57, 60, 65] },
  { bass: 31, akkord: [55, 59, 62] },
  { bass: 28, akkord: [56, 59, 64] },
];
const KAMPF_TROMMEL = [1, 0, 0, 1, 1, 0, 1, 0];
const KAMPF_BASS = [0, 0, 12, 0, 7, 0, 12, 7];

function kampfThema(): Thema {
  return {
    bpm: 108,
    pegel: 3.5,
    schlag(w, i, t, sek) {
      const ak = KAMPF_AKKORDE[Math.floor(i / 8) % KAMPF_AKKORDE.length]!;
      for (let k = 0; k < 2; k++) {
        const achtel = (i * 2 + k) % 8;
        const tt = t + (k * sek) / 2;
        if (KAMPF_TROMMEL[achtel]) w.trommel(tt, achtel === 0 ? 0.1 : 0.06, achtel === 0 ? 0.8 : 1.1);
        w.osz("triangle", hz(ak.bass + 12 + KAMPF_BASS[achtel]!), tt, sek * 0.45, 0.05, 0.004, undefined, 700);
      }
      if (i % 8 === 0) for (const m of ak.akkord) w.osz("sawtooth", hz(m), t, sek * 3, 0.012, 0.05, undefined, 1200);
      if (i % 4 === 2) w.geraeusch("highpass", 6000, t, 0.12, 0.01);
    },
  };
}

function thema(s: Stimmung): Thema {
  if (s === "stadt" || s === "nacht") return stadtThema(s === "nacht");
  if (s === "wiese") return wieseThema();
  if (s === "kampf") return kampfThema();
  return dungeonThema(s === "tief");
}

const VORLAUF_S = 0.8;
const TAKT_MS = 200;
const UEBERBLENDEN_S = 1.5;

/** Hintergrundmusik auf einem AudioContext; `ziel` = Musik-Ausgang, `hall` = Hall-Eingang */
export class Musik {
  private lauf: Lauf | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly c: AudioContext,
    private readonly ziel: AudioNode,
    private readonly hall: AudioNode,
    private readonly rauschen: AudioBuffer,
  ) {}

  get stimmung(): Stimmung | null {
    return this.lauf?.stimmung ?? null;
  }

  /** Stimmung wechseln (gleiche → nichts); null = Stille. Alte Stimmung blendet aus. */
  spiele(s: Stimmung | null): void {
    if (this.lauf?.stimmung === s) return;
    const jetzt = this.c.currentTime;
    if (this.lauf) {
      const alt = this.lauf;
      alt.gain.gain.cancelScheduledValues(jetzt);
      alt.gain.gain.setValueAtTime(alt.gain.gain.value, jetzt);
      alt.gain.gain.linearRampToValueAtTime(0.0001, jetzt + UEBERBLENDEN_S);
      alt.stopp();
      setTimeout(() => alt.gain.disconnect(), (UEBERBLENDEN_S + 2.5) * 1000);
      this.lauf = null;
    }
    if (!s) {
      this.anhalten();
      return;
    }
    const th = thema(s);
    const gain = this.c.createGain();
    gain.gain.setValueAtTime(0.0001, jetzt);
    gain.gain.linearRampToValueAtTime(th.pegel, jetzt + UEBERBLENDEN_S);
    gain.connect(this.ziel);
    const send = this.c.createGain();
    send.gain.value = s === "stadt" || s === "nacht" || s === "wiese" ? 0.25 : 0.5;
    gain.connect(send);
    send.connect(this.hall);
    const w = new Werkzeug(this.c, gain, this.rauschen);
    const stopp = th.start?.(w, jetzt + 0.05) ?? (() => {});
    this.lauf = { stimmung: s, thema: th, gain, schlag: 0, naechster: jetzt + 0.1, stopp };
    this.planen();
    this.timer ??= setInterval(() => this.planen(), TAKT_MS);
  }

  private planen(): void {
    const l = this.lauf;
    if (!l) return;
    const sek = 60 / l.thema.bpm;
    const w = new Werkzeug(this.c, l.gain, this.rauschen);
    while (l.naechster < this.c.currentTime + VORLAUF_S) {
      l.thema.schlag(w, l.schlag, l.naechster, sek);
      l.schlag++;
      l.naechster += sek;
    }
  }

  private anhalten(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
