import { registerSW } from "virtual:pwa-register";
import { ladeFigurenbilder, ladeKachelsatz } from "./ansicht/renderer";
import { SILHOUETTEN } from "./ansicht/silhouetten";
import type { MonsterBild } from "./typen";
import { KARTEN } from "./welt/index";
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

// V76/V81: Bilder schon auf dem Startbildschirm laden (Stadt zuerst) → beim Losgehen ⊥ Platzhalter-Wände, ⊥ wechselnde Figuren
const personen = Object.values(KARTEN).flatMap((k) =>
  Object.values(k.ereignisse).flatMap((liste) => liste.flatMap((e) => (e.art === "gespraech" && e.bild ? [`person-${e.bild}`] : []))),
);
const objekte = [...new Set([...personen, "person", "brunnen", "sockel", "truhe", "truhe-offen", "truhe-leer"])];
void ladeKachelsatz("stadt")
  .then(() => ladeFigurenbilder(objekte, Object.keys(SILHOUETTEN) as MonsterBild[]))
  .then(() => ladeKachelsatz("stein"))
  .then(() => ladeKachelsatz("kristall"))
  .then(() => ladeKachelsatz("burg"))
  .then(() => ladeKachelsatz("hafen"))
  .then(() => ladeKachelsatz("kanal"))
  .then(() => ladeKachelsatz("palast"))
  .then(() => ladeKachelsatz("kerker"))
  // V139: Innenbilder der Wohnhäuser (Browser-Cache), damit drinnen kein leerer Raum aufblitzt
  .then(() => {
    const innen = new Set(Object.values(KARTEN).flatMap((k) => Object.values(k.ereignisse).flatMap((l) => l.flatMap((e) => (e.art === "haus" ? [e.innen] : [])))));
    for (const i of innen) new Image().src = `img/haus-${i}.webp`;
  });
