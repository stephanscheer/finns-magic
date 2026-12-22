import type { App } from "../app";
import { aktuelleKarte } from "../../engine/spiel";
import { istDraussen, ortsName, ortVon } from "../../engine/welt/aussen";
import { karteSvg, symbolBild } from "./karte-svg";
import "./automap.css";

/** V101: Legende draußen – Geländefarben statt Gebäude */
function gelaendeLegende(klasse: string, name: string): string {
  return `<span><svg class="map-legende-form" viewBox="0 0 10 10" aria-hidden="true"><rect class="${klasse}" width="10" height="10"/></svg> ${name}</span>`;
}

/** Vollbild-Automap der aktuellen Karte (V10); V101 draußen der Sektor, in dem die Gruppe steht. */
export function zeigeAutomap(app: App, fertig: () => void): void {
  const s0 = app.spiel!;
  const k = aktuelleKarte(s0);
  app.zeige(`Karte: ${ortsName(k, s0.pos.x, s0.pos.y)}`, (el) => {
    el.classList.add("automap");
    const flaeche = document.createElement("div");
    flaeche.className = "automap-flaeche";
    flaeche.innerHTML = karteSvg(app.spiel!, aktuelleKarte(app.spiel!));
    const leiste = document.createElement("div");
    leiste.className = "automap-leiste";
    // V65: eigene Position als Feld wie bei „Schiffe versenken“
    const s = app.spiel!;
    const ort = document.createElement("div");
    ort.className = "automap-ort";
    const o = ortVon(s.pos.karte, s.pos.x, s.pos.y);
    ort.append(app.lesetext(istDraussen(k) ? `Ihr seid in ${o.name} auf Feld ${o.feld}.` : `Du bist auf ${o.feld}.`));
    const legende = document.createElement("div");
    legende.className = "automap-legende";
    const auftraege = `<span>📜 Auftrag</span><span><b class="legende-glanz">📜</b> abgeben</span><span><b class="legende-haken">✓</b> erledigt</span>`;
    legende.innerHTML = istDraussen(k)
      ? `<span><b class="pfeil">▲</b> Ihr</span>` +
        gelaendeLegende("g-wiese", "Wiese") +
        gelaendeLegende("g-wald", "Wald") +
        gelaendeLegende("g-strasse", "Straße") +
        gelaendeLegende("g-wasser", "Wasser") +
        gelaendeLegende("g-berg", "Berg") +
        gelaendeLegende("g-mauer", "Mauer") +
        `<span>▣ Truhe</span><span>◎ Quelle</span>${auftraege}`
      : `<span><b class="pfeil">▲</b> Ihr</span><span><b class="tuer">▬</b> Tür</span>` +
        `<span><b>▼▲</b> Treppe</span><span>${symbolBild("tempel")} Tempel</span><span>${symbolBild("gilde")} Magiergilde</span>` +
        `<span>${symbolBild("schmiede")} Schmiede</span><span>${symbolBild("gasthaus")} Gasthaus</span>` +
        `<span>🏆 Arena</span>${auftraege}`;
    legende.prepend(ort);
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
