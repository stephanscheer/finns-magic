import type { HausInnen } from "../../typen";
import type { App } from "../app";
import { el, knopf } from "../held/gegenstand";
import { HINAUS_TASTEN } from "./gebaeude";
import "./haus.css";

/** V139: Wer im Haus ist: Name & Bild-id der Person (fehlt → niemand da) */
export type HausBesuch = { name: string; innen: HausInnen; npc?: string; bild?: string };

/**
 * V139: Wohnhaus von innen (wie bei den Klassikern): gemaltes Innenbild, davor die Person. Sie spricht beim
 * Eintreten von selbst (`sprechen`, nur wenn `sofort`), „Ansprechen“ wiederholt das Gespräch, „Hinaus“ (oder Esc)
 * geht vor die Tür. Zurück aus einer Geschichte oder einem Fund wird das Haus ohne `sofort` neu gezeigt.
 */
export function zeigeHaus(app: App, haus: HausBesuch, sprechen: () => void, fertig: () => void, sofort = true): void {
  app.zeige(haus.name, (wurzel) => {
    const seite = el("div", "haus");
    const szene = el("div", "haus-szene");
    const raum = el("img", "haus-raum");
    raum.alt = "";
    raum.src = `img/haus-${haus.innen}.webp`;
    raum.addEventListener("error", () => raum.remove());
    szene.append(raum);
    if (haus.npc) {
      const person = el("img", "haus-person");
      person.alt = haus.npc;
      person.src = `objekte/person-${haus.bild ?? ""}.webp`;
      person.addEventListener("error", () => (person.src = "objekte/person.webp"), { once: true });
      szene.append(person, el("p", "haus-name", haus.npc));
    } else {
      szene.append(el("p", "haus-leer", "Niemand ist zu Hause."));
    }
    const leiste = el("div", "haus-leiste");
    if (haus.npc) leiste.append(knopf("Ansprechen", "", sprechen));
    leiste.append(knopf("Hinaus", "haupt", fertig));
    seite.append(szene, leiste);
    wurzel.append(seite);

    // die Person spricht sofort, sobald das Innenbild steht
    if (haus.npc && sofort) queueMicrotask(sprechen);
    // V75/V143: Esc | Pfeil nach unten = „Hinaus“ (ein offener Dialog darüber schließt zuerst sich selbst)
    const taste = (ev: KeyboardEvent) => {
      if (!HINAUS_TASTEN.has(ev.key) || app.dialogOffen) return;
      ev.preventDefault();
      fertig();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
}
