import { Effekte } from "../effekte/effekte";
import { BREITE, HOEHE, Renderer } from "./renderer";
import "./sichtfenster.css";

export type Sichtfenster = {
  el: HTMLElement;
  renderer: Renderer;
  effekte: Effekte;
  /** Bildschirm-Koordinaten → Canvas-Koordinaten (BREITE×HOEHE) */
  zuCanvas(clientX: number, clientY: number): { x: number; y: number };
};

/** Zwei gestapelte Canvas (Gang + Effekte), per CSS auf verfügbaren Platz skaliert (16:10). */
export function erzeugeSichtfenster(): Sichtfenster {
  const el = document.createElement("div");
  el.className = "sichtfenster";
  const buehne = document.createElement("div");
  buehne.className = "sichtfenster-buehne";
  const gang = document.createElement("canvas");
  gang.className = "sichtfenster-gang";
  const overlay = document.createElement("canvas");
  overlay.className = "sichtfenster-effekte";
  overlay.setAttribute("aria-hidden", "true");
  buehne.append(gang, overlay);
  el.append(buehne);

  const renderer = new Renderer(gang);
  // Browser kann Canvas-Speicher verwerfen (GPU-Neustart, Speicherdruck) → neu zeichnen
  gang.addEventListener("contextrestored", () => renderer.neuZeichnen());
  const effekte = new Effekte(overlay);
  effekte.modus = document.documentElement.dataset.effekte === "reduziert" ? "reduziert" : "voll";
  // Antippen überspringt laufende Effekte (V37)
  el.addEventListener("pointerdown", () => {
    if (effekte.laeuft) effekte.ueberspringen();
  });

  return {
    el,
    renderer,
    effekte,
    zuCanvas(clientX, clientY) {
      // Canvas nutzt object-fit: contain → Bildfläche mittig im Element, Rand leer
      const r = gang.getBoundingClientRect();
      const skala = Math.min(r.width / BREITE, r.height / HOEHE) || 1;
      const x0 = r.left + (r.width - BREITE * skala) / 2;
      const y0 = r.top + (r.height - HOEHE * skala) / 2;
      return { x: (clientX - x0) / skala, y: (clientY - y0) / skala };
    },
  };
}
