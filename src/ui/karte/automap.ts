import type { Karte, Spielstand } from "../../typen";
import type { App } from "../app";
import { aktuelleKarte, karte } from "../../engine/spiel";
import { istDraussen, ortsName, ortVon, weltOrt } from "../../engine/welt/aussen";
import { karteSvg, symbolBild, weltkarteSvg } from "./karte-svg";
import "./automap.css";

/** V101: Legende draußen – Geländefarben statt Gebäude */
function gelaendeLegende(klasse: string, name: string): string {
  return `<span><svg class="map-legende-form" viewBox="0 0 10 10" aria-hidden="true"><rect class="${klasse}" width="10" height="10"/></svg> ${name}</span>`;
}

/** V124: kräftig = dort gewesen, blass = nur gesehen */
function besuchtLegende(klasse: string): string {
  const feld = (extra: string) => `<svg class="map-legende-form" viewBox="0 0 10 10" aria-hidden="true"><rect class="${klasse}${extra}" width="10" height="10"/></svg>`;
  return `<span>${feld("")} da wart ihr</span><span>${feld(" blass")} nur gesehen</span>`;
}

/**
 * Vollbild-Automap der aktuellen Karte (V10); V107 draußen die ganze erkundete Welt zum Scrollen
 * (Ziehen mit Finger/Maus oder Rollrad), beim Öffnen auf die Gruppe zentriert.
 */
export function zeigeAutomap(app: App, fertig: () => void): void {
  const s0 = app.spiel!;
  const k = aktuelleKarte(s0);
  const draussen = istDraussen(k);
  app.zeige(draussen ? "Weltkarte" : `Karte: ${ortsName(k, s0.pos.x, s0.pos.y)}`, (el) => {
    el.classList.add("automap");
    const flaeche = document.createElement("div");
    flaeche.className = "automap-flaeche";
    scrollbar(flaeche);
    const zeigeWelt = (s: Spielstand, wk: Karte) => {
      const welt = weltkarteSvg(s, wk);
      flaeche.classList.add("welt");
      flaeche.innerHTML = welt.svg;
      requestAnimationFrame(() => {
        flaeche.scrollLeft = welt.mitte.x - flaeche.clientWidth / 2;
        flaeche.scrollTop = welt.mitte.y - flaeche.clientHeight / 2;
      });
    };
    if (draussen) zeigeWelt(s0, k);
    else flaeche.innerHTML = karteSvg(s0, k);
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
    const legendeWelt =
      `<span><b class="pfeil">▲</b> Ihr</span>` +
      besuchtLegende("g-wiese") +
      gelaendeLegende("g-wiese", "Wiese") +
      gelaendeLegende("g-wald", "Wald") +
      gelaendeLegende("g-strasse", "Straße") +
      gelaendeLegende("g-wasser", "Wasser") +
      gelaendeLegende("g-berg", "Berg") +
      gelaendeLegende("g-mauer", "Mauer") +
      `<span>🏰 Stadt</span><span>▼ Höhle</span><span>◎ Quelle</span>${auftraege}`;
    const legendeOrt =
      `<span><b class="pfeil">▲</b> Ihr</span>${besuchtLegende("map-boden")}<span><b class="tuer">▬</b> Tür</span>` +
      `<span><b>▼▲</b> Treppe</span><span>${symbolBild("tempel")} Tempel</span><span>${symbolBild("gilde")} Magiergilde</span>` +
      `<span>${symbolBild("schmiede")} Schmiede</span><span>${symbolBild("gasthaus")} Gasthaus</span>` +
      `<span>🏆 Arena</span>${auftraege}`;
    const zeigeLegende = (welt: boolean) => {
      legende.innerHTML = welt ? legendeWelt : legendeOrt;
      legende.prepend(ort);
    };
    zeigeLegende(draussen);
    const zurueck = document.createElement("button");
    zurueck.type = "button";
    zurueck.className = "knopf haupt";
    zurueck.textContent = "Zurück";
    zurueck.addEventListener("click", fertig);
    leiste.append(legende);
    // V107: aus Stadt, Burg & Höhlen die Weltkarte ansehen – Pfeil dort, wo diese Karte in der Welt liegt
    const ortDraussen = draussen ? undefined : weltOrt(k.def.id);
    if (ortDraussen && s0.gesehen[ortDraussen.karte]?.includes("1")) {
      const wk = karte(ortDraussen.karte);
      const umschalten = document.createElement("button");
      umschalten.type = "button";
      umschalten.className = "knopf";
      umschalten.textContent = "Weltkarte";
      let welt = false;
      umschalten.addEventListener("click", () => {
        welt = !welt;
        umschalten.textContent = welt ? "Ortskarte" : "Weltkarte";
        zeigeLegende(welt);
        if (welt) zeigeWelt({ ...s0, pos: { ...ortDraussen, blick: s0.pos.blick } }, wk);
        else {
          flaeche.classList.remove("welt");
          flaeche.innerHTML = karteSvg(s0, k);
        }
      });
      leiste.append(umschalten);
    }
    leiste.append(zurueck);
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

/** V107: Karte mit Maus oder Finger ziehen (Touch scrollt nativ, Maus braucht Ziehen) */
function scrollbar(flaeche: HTMLElement): void {
  let start: { x: number; y: number; links: number; oben: number } | null = null;
  flaeche.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "mouse") return;
    start = { x: ev.clientX, y: ev.clientY, links: flaeche.scrollLeft, oben: flaeche.scrollTop };
    flaeche.setPointerCapture(ev.pointerId);
    flaeche.classList.add("zieht");
  });
  flaeche.addEventListener("pointermove", (ev) => {
    if (!start) return;
    flaeche.scrollLeft = start.links - (ev.clientX - start.x);
    flaeche.scrollTop = start.oben - (ev.clientY - start.y);
  });
  const ende = () => {
    start = null;
    flaeche.classList.remove("zieht");
  };
  flaeche.addEventListener("pointerup", ende);
  flaeche.addEventListener("pointercancel", ende);
}
