import type { Geraeusch } from "../typen";
import { Musik, type Stimmung } from "./musik";

/**
 * Synthetisierte Geräusche (Web Audio, ⊥ Dateien, V39).
 * Jedes Geräusch = Liste von Stimmen: Oszillator (`o`) oder gefiltertes Rauschen (`r`),
 * jeweils mit Frequenz-Gleiten, Start, Dauer, Lautstärke und kurzer Anstiegszeit.
 * Klang: knackig, eher dumpf als schrill (Tiefpass am Ausgang), ⊥ Schreie.
 */
type Basis = {
  /** Frequenz Hz (Oszillator) bzw. Filter-Frequenz (Rauschen) */
  f: number;
  /** Ziel-Frequenz am Ende (exponentielles Gleiten) */
  f2?: number;
  /** Start in s */
  t?: number;
  /** Dauer in s */
  d: number;
  /** Lautstärke 0–1 */
  l: number;
  /** Anstieg in s */
  a?: number;
};
export type Stimme = (Basis & { o: OscillatorType }) | (Basis & { r: BiquadFilterType; q?: number });

const o = (typ: OscillatorType, f: number, d: number, l: number, extra: Partial<Basis> = {}): Stimme => ({ o: typ, f, d, l, ...extra });
const r = (typ: BiquadFilterType, f: number, d: number, l: number, extra: Partial<Basis> & { q?: number } = {}): Stimme => ({ r: typ, f, d, l, ...extra });
/** Töne nacheinander (Arpeggio) */
const folge = (typ: OscillatorType, freq: number[], abstand: number, d: number, l: number, start = 0): Stimme[] =>
  freq.map((f, i) => o(typ, f, d, l, { t: start + i * abstand }));

/**
 * V98 (Stephan: „Kampfsound zu simpel“): Treffer = dumpfer Schlag + kurzes metallisches Klirren
 * (unharmonische Teiltöne) + Knack; leicht gehallt, je Abspielen etwas andere Tonhöhe.
 */
const TREFFER: Stimme[] = [
  o("sine", 170, 0.2, 0.55, { f2: 48 }),
  r("lowpass", 1500, 0.08, 0.4),
  r("bandpass", 3400, 0.05, 0.14, { q: 3 }),
  o("triangle", 1240, 0.12, 0.05, { f2: 1190 }),
  o("sine", 1730, 0.22, 0.05),
  o("sine", 2660, 0.14, 0.03),
];

export const GERAEUSCHE: Record<Geraeusch, Stimme[]> = {
  schritt: [r("lowpass", 350, 0.09, 0.35), o("sine", 90, 0.08, 0.25, { f2: 55 })],
  stoss: [o("sine", 110, 0.25, 0.5, { f2: 40 }), r("lowpass", 500, 0.15, 0.4)],
  drehen: [r("bandpass", 400, 0.22, 0.18, { f2: 1400, q: 1.2, a: 0.08 })],
  tuer: [
    r("bandpass", 700, 0.4, 0.22, { f2: 900, q: 8, a: 0.05 }),
    o("triangle", 70, 0.18, 0.4, { f2: 50, t: 0.38 }),
    r("lowpass", 300, 0.12, 0.3, { t: 0.38 }),
  ],
  truhe: [
    r("bandpass", 900, 0.25, 0.2, { q: 6, a: 0.04 }),
    o("triangle", 90, 0.15, 0.35, { f2: 55, t: 0.22 }),
    o("sine", 1568, 0.4, 0.08, { t: 0.32 }),
    o("sine", 2093, 0.45, 0.07, { t: 0.4 }),
  ],
  // Schwung: anschwellendes Sausen mit hellem Rand
  hieb: [
    r("bandpass", 700, 0.24, 0.32, { f2: 3000, q: 2.2, a: 0.09 }),
    r("highpass", 4200, 0.1, 0.07, { t: 0.1, a: 0.03 }),
  ],
  // Bogen: Sehne schnalzt, Pfeil saust, landet mit „Tock“
  schuss: [
    o("triangle", 200, 0.2, 0.28, { f2: 186 }),
    o("sine", 400, 0.12, 0.08, { f2: 372 }),
    r("bandpass", 2800, 0.26, 0.16, { f2: 1100, q: 1.8, t: 0.03, a: 0.04 }),
    o("sine", 150, 0.09, 0.28, { f2: 70, t: 0.28 }),
    r("lowpass", 1000, 0.05, 0.22, { t: 0.28 }),
  ],
  treffer: TREFFER,
  krit: [
    ...TREFFER,
    o("sine", 72, 0.5, 0.55, { f2: 30 }),
    o("sine", 1320, 0.6, 0.09, { t: 0.03 }),
    o("sine", 1985, 0.5, 0.06, { t: 0.03 }),
    o("sine", 2780, 0.4, 0.04, { t: 0.03 }),
    r("highpass", 6000, 0.25, 0.1, { t: 0.05, a: 0.02 }),
  ],
  // vorbei: Sausen kommt näher und entfernt sich
  daneben: [
    r("bandpass", 600, 0.28, 0.22, { f2: 2400, q: 3, a: 0.14 }),
    r("bandpass", 2400, 0.22, 0.12, { f2: 800, q: 3, t: 0.24 }),
  ],
  "tod-blut": [
    o("sine", 160, 0.3, 0.5, { f2: 45 }),
    r("lowpass", 600, 0.25, 0.3),
    o("sine", 90, 0.2, 0.35, { f2: 40, t: 0.25 }),
  ],
  "tod-knochen": [1800, 2400, 1500, 2900, 2100, 1700, 2600].flatMap((f, i) => [
    r("bandpass", f, 0.06, 0.3, { q: 10, t: i * 0.055 }),
    o("triangle", f / 3, 0.05, 0.08, { t: i * 0.055 }),
  ]),
  "tod-stein": [
    r("lowpass", 800, 0.9, 0.45, { f2: 200 }),
    o("sine", 70, 0.5, 0.55, { f2: 30 }),
    ...[0.1, 0.22, 0.35].map((t) => r("bandpass", 600, 0.08, 0.25, { q: 3, t })),
  ],
  "tod-schleim": [
    o("sine", 500, 0.22, 0.35, { f2: 70 }),
    r("lowpass", 1200, 0.2, 0.3),
    ...[0.15, 0.25, 0.33].map((t) => o("sine", 300, 0.06, 0.12, { f2: 700, t })),
  ],
  "tod-rauch": [
    r("bandpass", 300, 0.9, 0.3, { f2: 2000, q: 0.8, a: 0.2 }),
    ...[0.3, 0.38, 0.5, 0.62].map((t) => r("highpass", 5000, 0.03, 0.15, { t })),
    o("sine", 220, 0.8, 0.12, { f2: 110 }),
  ],
  "tod-kristall": [r("highpass", 3000, 0.35, 0.25), ...folge("sine", [2093, 2637, 3136, 3520, 2794], 0.04, 0.6, 0.07)],
  "zauber-funken": [
    ...[0, 0.04, 0.08, 0.12, 0.16].map((t) => r("highpass", 4000, 0.03, 0.18, { t })),
    o("sine", 880, 0.2, 0.08, { f2: 1760 }),
  ],
  "zauber-licht": folge("sine", [523, 659, 784, 1047], 0.06, 0.9, 0.07).map((s) => ({ ...s, a: 0.1 })),
  "zauber-schlaf": [o("sine", 660, 0.7, 0.1, { f2: 440 }), o("sine", 495, 0.7, 0.08, { f2: 330, t: 0.15 })],
  "zauber-schild": [
    o("triangle", 220, 0.8, 0.12, { a: 0.15 }),
    o("sine", 440, 0.6, 0.06, { f2: 880 }),
    r("bandpass", 2000, 0.6, 0.08, { q: 4, a: 0.2 }),
  ],
  "zauber-oeffnen": [r("highpass", 2000, 0.03, 0.3), ...folge("sine", [392, 523, 659, 784], 0.07, 0.25, 0.09, 0.05)],
  "zauber-eis": [
    r("highpass", 6000, 0.3, 0.15, { f2: 3000 }),
    ...folge("sine", [1760, 2349, 2960], 0.05, 0.5, 0.06),
    r("bandpass", 1500, 0.06, 0.3, { q: 2, t: 0.25 }),
  ],
  "zauber-blitz": [
    r("lowpass", 6000, 0.35, 0.5, { f2: 800, a: 0.002 }),
    o("sine", 55, 0.9, 0.45, { f2: 35 }),
    r("lowpass", 200, 1.0, 0.3, { t: 0.05 }),
  ],
  "zauber-feuerball": [
    r("bandpass", 400, 0.35, 0.25, { f2: 1600, q: 1, a: 0.25 }),
    o("sine", 90, 0.6, 0.65, { f2: 30, t: 0.35 }),
    r("lowpass", 1200, 0.7, 0.5, { f2: 150, t: 0.35 }),
  ],
  "zauber-heimweg": [
    o("sine", 220, 1.0, 0.1, { f2: 1760 }),
    o("sine", 330, 1.0, 0.06, { f2: 2640 }),
    r("bandpass", 500, 1.0, 0.08, { f2: 4000, a: 0.3 }),
  ],
  "zauber-heilung": [...folge("sine", [523, 659, 784, 1047, 1319], 0.08, 0.6, 0.07), o("triangle", 262, 0.9, 0.08, { a: 0.1 })],
  "zauber-segen": [...folge("sine", [587, 740, 880, 1175], 0, 1.2, 0.06), o("sine", 2350, 0.8, 0.02, { t: 0.05 })],
  "zauber-entgiften": [
    ...[0, 0.07, 0.14, 0.21, 0.28].map((t) => o("sine", 300, 0.08, 0.1, { f2: 900, t })),
    o("sine", 1047, 0.4, 0.08, { t: 0.36 }),
  ],
  "zauber-aufwecken": [
    o("sine", 1319, 0.35, 0.12),
    o("triangle", 1319, 0.3, 0.04),
    o("sine", 1760, 0.45, 0.12, { t: 0.15 }),
    o("triangle", 1760, 0.4, 0.04, { t: 0.15 }),
  ],
  "zauber-sonnenstrahl": [
    ...folge("sine", [392, 494, 587, 784], 0, 1.1, 0.07).map((s) => ({ ...s, a: 0.25 })),
    r("highpass", 5000, 1.0, 0.05, { a: 0.3 }),
  ],
  "zauber-erwecken": [
    o("sine", 262, 1.2, 0.08, { f2: 523, a: 0.1 }),
    o("sine", 330, 1.2, 0.08, { f2: 659, a: 0.1 }),
    o("sine", 392, 1.2, 0.08, { f2: 784, a: 0.1 }),
    o("sine", 1047, 0.6, 0.1, { t: 0.9 }),
  ],
  heilen: folge("sine", [659, 784, 1047], 0.07, 0.45, 0.08),
  muenzen: [2637, 3136, 2794, 3520].flatMap((f, i) => [
    o("sine", f, 0.18, 0.08, { t: i * 0.07 }),
    o("triangle", f * 1.5, 0.08, 0.025, { t: i * 0.07 }),
  ]),
  stufe: [
    ...folge("triangle", [523, 659, 784], 0.12, 0.2, 0.15),
    o("triangle", 1047, 0.7, 0.15, { t: 0.36 }),
    o("sine", 2093, 0.6, 0.04, { t: 0.36 }),
  ],
  richtig: [o("sine", 784, 0.15, 0.15), o("sine", 1175, 0.35, 0.15, { t: 0.12 })],
  falsch: [o("triangle", 330, 0.18, 0.15, { f2: 300 }), o("triangle", 247, 0.3, 0.15, { f2: 220, t: 0.16 })],
  endgegner: [
    o("sine", 80, 1.2, 0.7, { f2: 25 }),
    r("lowpass", 900, 1.4, 0.5, { f2: 100 }),
    ...folge("triangle", [392, 523, 659, 784], 0.14, 0.3, 0.12, 0.6),
    o("triangle", 1047, 1.2, 0.12, { t: 1.16 }),
    ...folge("sine", [523, 659, 784, 1047], 0, 1.4, 0.05, 1.4),
  ],
  klick: [r("highpass", 3000, 0.02, 0.15), o("sine", 1200, 0.03, 0.06)],
};

/** Mindestabstand gleicher Geräusche (4 Helden schießen gleichzeitig → nicht 4× so laut) */
const SPERRE_S = 0.03;

declare global {
  /** ältere Safari-Versionen */
  var webkitAudioContext: typeof AudioContext | undefined;
}

let ctx: AudioContext | null = null;
let ausgang: GainNode | null = null;
let rauschen: AudioBuffer | null = null;
/** V98: Hall-Anteil der Geräusche (Gewölbe hallt mehr als die Gasse) */
let hallSend: GainNode | null = null;
let musikAusgang: GainNode | null = null;
let musik: Musik | null = null;
let an = true;
let lautstaerke = 0.8;
let musikAn = true;
let stimmung: Stimmung | null = null;
const zuletzt = new Map<Geraeusch, number>();
/** Musik leiser als Geräusche: „leises Geplänkel“ */
const MUSIK_ANTEIL = 0.55;

function stimmeSpielen(c: AudioContext, ziel: AudioNode, s: Stimme, jetzt: number, hoehe = 1): void {
  const start = jetzt + (s.t ?? 0);
  const ende = start + s.d;
  const huelle = c.createGain();
  huelle.gain.setValueAtTime(0.0001, start);
  huelle.gain.linearRampToValueAtTime(s.l, start + Math.min(s.a ?? 0.005, s.d / 2));
  huelle.gain.exponentialRampToValueAtTime(0.0001, ende);
  huelle.connect(ziel);
  let quelle: AudioScheduledSourceNode;
  if ("o" in s) {
    const osz = c.createOscillator();
    osz.type = s.o;
    osz.frequency.setValueAtTime(s.f * hoehe, start);
    if (s.f2) osz.frequency.exponentialRampToValueAtTime(s.f2 * hoehe, ende);
    osz.connect(huelle);
    quelle = osz;
  } else {
    const filter = c.createBiquadFilter();
    filter.type = s.r;
    filter.Q.value = s.q ?? 0.7;
    filter.frequency.setValueAtTime(s.f * hoehe, start);
    if (s.f2) filter.frequency.exponentialRampToValueAtTime(s.f2 * hoehe, ende);
    filter.connect(huelle);
    const rq = c.createBufferSource();
    rq.buffer = rauschen;
    rq.loop = true;
    rq.connect(filter);
    quelle = rq;
  }
  quelle.start(start);
  quelle.stop(ende + 0.02);
}

function aufbauen(c: AudioContext): void {
  const kompressor = c.createDynamicsCompressor();
  kompressor.threshold.value = -14;
  kompressor.ratio.value = 6;
  kompressor.connect(c.destination);
  const tiefpass = c.createBiquadFilter();
  tiefpass.type = "lowpass";
  tiefpass.frequency.value = 7500;
  tiefpass.connect(kompressor);
  ausgang = c.createGain();
  ausgang.gain.value = lautstaerke * 0.9;
  ausgang.connect(tiefpass);
  const laenge = c.sampleRate;
  rauschen = c.createBuffer(1, laenge, c.sampleRate);
  const daten = rauschen.getChannelData(0);
  for (let i = 0; i < laenge; i++) daten[i] = Math.random() * 2 - 1;
  // V98: Hall aus abklingendem Rauschen (≈ 2,4 s, Stereo) – für Musik und, leiser, für Geräusche
  const hall = c.createConvolver();
  const hallLaenge = Math.floor(c.sampleRate * 2.4);
  const antwort = c.createBuffer(2, hallLaenge, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = antwort.getChannelData(k);
    for (let i = 0; i < hallLaenge; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / hallLaenge) ** 3;
  }
  hall.buffer = antwort;
  const hallPegel = c.createGain();
  hallPegel.gain.value = 0.6;
  hall.connect(hallPegel);
  hallPegel.connect(tiefpass);
  hallSend = c.createGain();
  hallSend.gain.value = hallFuer(stimmung);
  ausgang.connect(hallSend);
  hallSend.connect(hall);
  musikAusgang = c.createGain();
  musikAusgang.gain.value = musikAn ? lautstaerke * MUSIK_ANTEIL : 0;
  musikAusgang.connect(tiefpass);
  musik = new Musik(c, musikAusgang, hall, rauschen);
  if (musikAn) musik.spiele(stimmung);
}

/** Hall der Geräusche je Stimmung */
function hallFuer(s: Stimmung | null): number {
  return s === "dungeon" || s === "tief" ? 0.3 : s === "kampf" ? 0.2 : 0.1;
}

export const ton = {
  /** Nach Nutzer-Geste aufrufen (Autoplay-Regel); legt den AudioContext beim ersten Mal an. */
  freigeben(): void {
    if (ctx) {
      if (ctx.state === "suspended" && an && document.visibilityState === "visible") void ctx.resume();
      return;
    }
    // Ton aus → kein AudioContext; der nächste Tipp nach dem Einschalten legt ihn an.
    if (!an) return;
    const Klasse = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Klasse) return;
    try {
      ctx = new Klasse();
    } catch {
      // zu viele Kontexte / gesperrt → stumm (V39)
      return;
    }
    aufbauen(ctx);
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.visibilityState === "hidden") void ctx.suspend();
      else if (an) void ctx.resume();
    });
  },
  setze(e: { an: boolean; lautstaerke: number; musik?: boolean }): void {
    an = e.an;
    lautstaerke = Math.min(1, Math.max(0, e.lautstaerke));
    musikAn = e.musik ?? musikAn;
    if (!ctx || !ausgang) return;
    ausgang.gain.setValueAtTime(lautstaerke * 0.9, ctx.currentTime);
    musikAusgang?.gain.setValueAtTime(musikAn ? lautstaerke * MUSIK_ANTEIL : 0, ctx.currentTime);
    musik?.spiele(musikAn ? stimmung : null);
    if (!an) void ctx.suspend();
  },
  /** V98: Hintergrundmusik je Ort (Stadt/Nacht/Dungeon/Kristallhalle/Kampf); gleiche Stimmung → nichts */
  stimmung(s: Stimmung | null): void {
    stimmung = s;
    if (!ctx) return;
    hallSend?.gain.setValueAtTime(hallFuer(s), ctx.currentTime);
    if (musikAn && an) musik?.spiele(s);
  },
  spiele(g: Geraeusch): void {
    if (!ctx || !ausgang || !an || lautstaerke <= 0 || document.visibilityState === "hidden") return;
    if (ctx.state === "suspended") void ctx.resume();
    const jetzt = ctx.currentTime;
    if (jetzt - (zuletzt.get(g) ?? -1) < SPERRE_S) return;
    zuletzt.set(g, jetzt);
    // V98: jedes Mal etwas andere Tonhöhe (±6 %), damit Kämpfe nicht eintönig klingen
    const hoehe = 0.94 + Math.random() * 0.12;
    for (const s of GERAEUSCHE[g]) stimmeSpielen(ctx, ausgang, s, jetzt + 0.01, hoehe);
  },
};
