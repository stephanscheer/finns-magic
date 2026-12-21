import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Geraeusch } from "../../src/typen";

/** Minimaler AudioContext: zählt Quellen, merkt suspend/resume */
class FakeAudio {
  static letzter: FakeAudio | null = null;
  state: "running" | "suspended" = "running";
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  quellen: string[] = [];
  constructor() {
    FakeAudio.letzter = this;
  }
  private knoten(art: string) {
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
    return {
      art, type: "", buffer: null, loop: false,
      gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(),
      connect() {},
      start: () => this.quellen.push(art),
      stop() {},
    };
  }
  createGain() { return this.knoten("gain"); }
  createOscillator() { return this.knoten("oszillator"); }
  createBiquadFilter() { return this.knoten("filter"); }
  createBufferSource() { return this.knoten("rauschen"); }
  createDynamicsCompressor() { return this.knoten("kompressor"); }
  createBuffer(_k: number, laenge: number) { const d = new Float32Array(laenge); return { getChannelData: () => d }; }
  suspend() { this.state = "suspended"; return Promise.resolve(); }
  resume() { this.state = "running"; return Promise.resolve(); }
}

let sichtbarkeit: () => void = () => {};
const dok = { visibilityState: "visible", addEventListener: (_n: string, f: () => void) => void (sichtbarkeit = f) };

/** ton.ts hält den AudioContext im Modul → je Fall frisch laden (statischer Import ginge nicht) */
async function frischerTon() {
  vi.resetModules();
  return (await import("../../src/ton/ton")).ton;
}

beforeEach(() => {
  FakeAudio.letzter = null;
  dok.visibilityState = "visible";
  vi.stubGlobal("document", dok);
});
afterEach(() => vi.unstubAllGlobals());

describe("Ton (V38, V39)", () => {
  it("jedes Geräusch ist synthetisiert und erzeugt nur Oszillatoren/Rauschen", async () => {
    vi.stubGlobal("AudioContext", FakeAudio);
    const { GERAEUSCHE } = await import("../../src/ton/ton");
    const ton = await frischerTon();
    ton.freigeben();
    const ctx = FakeAudio.letzter!;
    for (const g of Object.keys(GERAEUSCHE) as Geraeusch[]) {
      ctx.quellen = [];
      ctx.currentTime += 1;
      ton.spiele(g);
      expect(ctx.quellen.length, g).toBeGreaterThan(0);
      expect(ctx.quellen.every((q) => q === "oszillator" || q === "rauschen"), g).toBe(true);
    }
  });

  it("stumm vor der Freigabe, bei Ton aus und ohne Web Audio – ohne Fehler", async () => {
    vi.stubGlobal("AudioContext", undefined);
    let ton = await frischerTon();
    ton.freigeben();
    expect(() => ton.spiele("krit")).not.toThrow();

    vi.stubGlobal("AudioContext", FakeAudio);
    ton = await frischerTon();
    ton.spiele("treffer");
    expect(FakeAudio.letzter).toBeNull();
    ton.freigeben();
    const ctx = FakeAudio.letzter!;
    ton.setze({ an: false, lautstaerke: 0.8 });
    ton.spiele("treffer");
    expect(ctx.quellen).toEqual([]);
    expect(ctx.state).toBe("suspended");
  });

  it("App versteckt → AudioContext pausiert, wieder sichtbar → läuft", async () => {
    vi.stubGlobal("AudioContext", FakeAudio);
    const ton = await frischerTon();
    ton.freigeben();
    const ctx = FakeAudio.letzter!;
    dok.visibilityState = "hidden";
    sichtbarkeit();
    expect(ctx.state).toBe("suspended");
    ton.spiele("schritt");
    expect(ctx.quellen).toEqual([]);
    dok.visibilityState = "visible";
    sichtbarkeit();
    expect(ctx.state).toBe("running");
  });
});
