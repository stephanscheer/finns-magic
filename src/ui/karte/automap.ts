import type { App } from "../app";
import { aktuelleKarte } from "../../engine/spiel";
import { automapDaten, type MapSymbol } from "./automap-daten";
import "./automap.css";

const Z = 32;
const SYMBOL: Record<MapSymbol, { zeichen: string; name: string }> = {
  runter: { zeichen: "▼", name: "Treppe hinab" },
  rauf: { zeichen: "▲", name: "Treppe hinauf" },
  teleport: { zeichen: "✦", name: "Teleporter" },
  brunnen: { zeichen: "◎", name: "Brunnen" },
  truhe: { zeichen: "▣", name: "Truhe" },
  schmiede: { zeichen: "⚒", name: "Schmiede" },
  gilde: { zeichen: "★", name: "Magiergilde" },
  tempel: { zeichen: "✚", name: "Tempel" },
  training: { zeichen: "⚔", name: "Trainingshalle" },
  gasthaus: { zeichen: "♨", name: "Gasthaus" },
};
const DREHUNG = { N: 0, O: 90, S: 180, W: 270 } as const;

function svgKarte(app: App): string {
  const s = app.spiel!;
  const d = automapDaten(s, aktuelleKarte(s));
  const teile: string[] = [];
  for (const z of d.zellen) {
    teile.push(`<rect class="map-boden${z.dunkel ? " dunkel" : ""}" x="${z.x * Z}" y="${z.y * Z}" width="${Z}" height="${Z}"/>`);
  }
  for (const z of d.zellen) {
    if (!z.symbol) continue;
    const sym = SYMBOL[z.symbol];
    teile.push(
      `<text class="map-symbol ${z.symbol}" x="${z.x * Z + Z / 2}" y="${z.y * Z + Z / 2}"><title>${sym.name}</title>${sym.zeichen}</text>`,
    );
  }
  for (const k of d.kanten) {
    const linie = `x1="${k.x1 * Z}" y1="${k.y1 * Z}" x2="${k.x2 * Z}" y2="${k.y2 * Z}"`;
    if (k.art === "wand") teile.push(`<line class="map-wand" ${linie}/>`);
    else if (k.art === "tor") teile.push(`<line class="map-tor" ${linie}/>`);
    else {
      // Tür: Wandstück mit Türblatt in der Mitte
      const mx = ((k.x1 + k.x2) / 2) * Z;
      const my = ((k.y1 + k.y2) / 2) * Z;
      const waag = k.y1 === k.y2;
      const w = waag ? Z * 0.5 : Z * 0.22;
      const h = waag ? Z * 0.22 : Z * 0.5;
      teile.push(
        `<line class="map-wand" ${linie}/>`,
        `<rect class="map-tuer${k.art === "verschlossen" ? " zu" : ""}" x="${mx - w / 2}" y="${my - h / 2}" width="${w}" height="${h}"/>`,
      );
    }
  }
  const p = d.pfeil;
  teile.push(
    `<g transform="translate(${p.x * Z + Z / 2} ${p.y * Z + Z / 2}) rotate(${DREHUNG[p.blick]})"><polygon class="map-pfeil" points="0,-12 10,10 0,4 -10,10"/></g>`,
  );
  const rand = 6;
  return `<svg class="map-svg" viewBox="${-rand} ${-rand} ${d.breite * Z + 2 * rand} ${d.hoehe * Z + 2 * rand}" role="img" aria-label="Karte">${teile.join("")}</svg>`;
}

/** Vollbild-Automap der aktuellen Karte (V10). */
export function zeigeAutomap(app: App, fertig: () => void): void {
  const name = aktuelleKarte(app.spiel!).def.name;
  app.zeige(`Karte: ${name}`, (el) => {
    el.classList.add("automap");
    const flaeche = document.createElement("div");
    flaeche.className = "automap-flaeche";
    flaeche.innerHTML = svgKarte(app);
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
