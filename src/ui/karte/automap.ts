import type { App } from "../app";
import { aktuelleKarte } from "../../engine/spiel";
import { karteSvg } from "./karte-svg";
import "./automap.css";

/** Vollbild-Automap der aktuellen Karte (V10). */
export function zeigeAutomap(app: App, fertig: () => void): void {
  const name = aktuelleKarte(app.spiel!).def.name;
  app.zeige(`Karte: ${name}`, (el) => {
    el.classList.add("automap");
    const flaeche = document.createElement("div");
    flaeche.className = "automap-flaeche";
    flaeche.innerHTML = karteSvg(app.spiel!, aktuelleKarte(app.spiel!));
    const leiste = document.createElement("div");
    leiste.className = "automap-leiste";
    const legende = document.createElement("div");
    legende.className = "automap-legende";
    legende.innerHTML =
      `<span><b class="pfeil">▲</b> Ihr</span><span><b class="tuer">▬</b> Tür</span>` +
      `<span><b>▼▲</b> Treppe</span><span><b>✚</b> Tempel</span>`;
    const zurueck = document.createElement("button");
    zurueck.type = "button";
    zurueck.className = "knopf haupt";
    zurueck.textContent = "Zurück";
    zurueck.addEventListener("click", fertig);
    leiste.append(legende, zurueck);
    el.append(flaeche, leiste);
    const taste = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" || ev.key === "m" || ev.key === "M") {
        ev.preventDefault();
        fertig();
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
}
