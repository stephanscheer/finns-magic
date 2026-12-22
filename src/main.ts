import { registerSW } from "virtual:pwa-register";
import { ladeKachelsatz } from "./ansicht/renderer";
import type { Ablage } from "./engine/speicher";
import { App } from "./ui/app";

/** Kinder-Profile (z. B. Amazon Kids ohne Cookies) sperren localStorage: dann ohne Speichern spielen statt leerer Seite (V13). */
function oeffneAblage(): Ablage | null {
  try {
    const s = window.localStorage;
    s.setItem("finns-magic.probe", "1");
    s.removeItem("finns-magic.probe");
    return s;
  } catch {
    return null;
  }
}

registerSW({ immediate: true });
const ablage = oeffneAblage();
const fluechtig = new Map<string, string>();
void new App(
  document.getElementById("app")!,
  ablage ?? {
    getItem: (k) => fluechtig.get(k) ?? null,
    setItem: (k, v) => void fluechtig.set(k, v),
    removeItem: (k) => void fluechtig.delete(k),
  },
  ablage !== null,
).start();

// V76: Wandbilder schon auf dem Startbildschirm laden (Stadt zuerst) → beim Losgehen ⊥ Platzhalter-Wände
void ladeKachelsatz("stadt")
  .then(() => ladeKachelsatz("stein"))
  .then(() => ladeKachelsatz("kristall"));
