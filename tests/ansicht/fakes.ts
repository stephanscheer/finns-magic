/** Test-Attrappen für Canvas 2D, Bilder und requestAnimationFrame (Vitest läuft ohne DOM). */

export type Aufruf = { name: string; args: unknown[] };

export function fakeCanvas(): { canvas: HTMLCanvasElement; aufrufe: Aufruf[] } {
  const aufrufe: Aufruf[] = [];
  // Verlauf & Muster (CanvasGradient / CanvasPattern) in einem
  const gradient = { addColorStop() {}, setTransform() {} };
  const felder: Record<string | symbol, unknown> = {};
  const ctx = new Proxy(felder, {
    get(t, p) {
      if (p in t || typeof p !== "string") return t[p];
      return (...args: unknown[]) => {
        aufrufe.push({ name: p, args });
        if (p.startsWith("create")) return gradient;
        if (p === "measureText") return { width: 10 };
        // voll deckendes Bild (Alpha 255) für die Bildinhalt-Ermittlung
        if (p === "getImageData") return { data: new Uint8ClampedArray(Number(args[2]) * Number(args[3]) * 4).fill(255) };
        return undefined;
      };
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
  const canvas = { width: 0, height: 0, parentElement: null, getContext: () => ctx };
  return { canvas: canvas as unknown as HTMLCanvasElement, aufrufe };
}

/** Bild, das sofort „geladen“ ist */
export class FakeBild {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  decoding = "";
  width = 100;
  height = 100;
  private quelle = "";
  get src(): string {
    return this.quelle;
  }
  set src(v: string) {
    this.quelle = v;
    queueMicrotask(() => this.onload?.());
  }
}

export type FakeAnimation = { laufe(sekunden: number, jeBild?: () => void): number; zeit(): number };

/** Steuerbares requestAnimationFrame: `laufe` spielt Bilder mit 60 fps ab. */
export function fakeAnimation(): FakeAnimation {
  let warten: ((t: number) => void) | null = null;
  let jetzt = 1000;
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    warten = cb;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => {
    warten = null;
  };
  return {
    laufe(sekunden, jeBild) {
      let bilder = 0;
      const ende = jetzt + sekunden * 1000;
      while (warten && jetzt < ende) {
        const cb = warten;
        warten = null;
        jetzt += 1000 / 60;
        cb(jetzt);
        bilder++;
        jeBild?.();
      }
      return bilder;
    },
    zeit: () => jetzt,
  };
}
