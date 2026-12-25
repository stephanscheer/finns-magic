import type { Karte, Marke, Spielstand } from "../../typen";
import type { App } from "../app";
import { aktuelleKarte, karte } from "../../engine/spiel";
import { istDraussen, ortsName, ortVon, weltOrt } from "../../engine/welt/aussen";
import { istGesehen, setzeMarke } from "../../engine/welt/sicht";
import { karteSvg, MARKEN, symbolBild, weltkarteSvg, Z } from "./karte-svg";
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
    /** welche Karte gerade zu sehen ist (V107: aus dem Ort heraus auch die Weltkarte) – für Markierungen (V146) */
    let gezeigt: { k: Karte; s: Spielstand } = { k, s: s0 };
    const zeichneNeu = () => {
      if (istDraussen(gezeigt.k)) {
        const links = flaeche.scrollLeft;
        const oben = flaeche.scrollTop;
        flaeche.innerHTML = weltkarteSvg(gezeigt.s, gezeigt.k).svg;
        flaeche.scrollLeft = links;
        flaeche.scrollTop = oben;
      } else flaeche.innerHTML = karteSvg(gezeigt.s, gezeigt.k);
    };
    if (draussen) zeigeWelt(s0, k);
    else flaeche.innerHTML = karteSvg(s0, k);

    // V146: Antippen einer gesehenen Zelle → eigene Markierung setzen oder wegnehmen
    flaeche.addEventListener("click", (ev) => {
      if (flaeche.dataset.gezogen) {
        delete flaeche.dataset.gezogen;
        return;
      }
      const svg = flaeche.querySelector("svg");
      const ctm = svg?.getScreenCTM();
      if (!svg || !ctm) return;
      const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      const x = Math.floor(p.x / Z);
      const y = Math.floor(p.y / Z);
      const gk = gezeigt.k;
      if (x < 0 || y < 0 || x >= gk.breite || y >= gk.hoehe || !istGesehen(s0, gk, x, y)) return;
      markeWaehlen(app, s0.markierungen?.[gk.def.id]?.[`${x},${y}`], (marke) => {
        setzeMarke(s0, gk.def.id, x, y, marke);
        app.speichern();
        zeichneNeu();
      });
    });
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
    const markenLegende = `<span class="automap-marken-hinweis">Tippe auf die Karte: ${Object.values(MARKEN).map((m) => m.zeichen).join(" ")} merken</span>`;
    const zeigeLegende = (welt: boolean) => {
      legende.innerHTML = (welt ? legendeWelt : legendeOrt) + markenLegende;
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
        if (welt) {
          gezeigt = { k: wk, s: { ...s0, pos: { ...ortDraussen, blick: s0.pos.blick } } };
          zeigeWelt(gezeigt.s, wk);
        } else {
          gezeigt = { k, s: s0 };
          flaeche.classList.remove("welt");
          flaeche.innerHTML = karteSvg(s0, k);
        }
      });
      leiste.append(umschalten);
    }
    leiste.append(zurueck);
    el.append(flaeche, leiste);
    const taste = (ev: KeyboardEvent) => {
      if (app.dialogOffen) return;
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
    // gezogen statt getippt → danach keine Markierung setzen (V146)
    if (Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) > 6) flaeche.dataset.gezogen = "1";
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

/** V146: kleines Fenster mit den Markierungen; vorhandene → zusätzlich „Wegnehmen“ */
function markeWaehlen(app: App, jetzt: Marke | undefined, fertig: (marke: Marke | null) => void): void {
  app.dialog((d, schliessen) => {
    d.classList.add("automap-marke-wahl");
    const titel = document.createElement("h2");
    titel.textContent = "Was willst du dir hier merken?";
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe";
    const knopf = (text: string, klasse: string, wert: Marke | null) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `knopf ${klasse}`;
      b.textContent = text;
      b.addEventListener("click", () => {
        schliessen();
        fertig(wert);
      });
      return b;
    };
    for (const [id, m] of Object.entries(MARKEN) as [Marke, (typeof MARKEN)[Marke]][]) {
      reihe.append(knopf(`${m.zeichen} ${m.name}`, id === jetzt ? "aktiv" : "", id));
    }
    if (jetzt) reihe.append(knopf("✖ Wegnehmen", "", null));
    const zurueck = document.createElement("button");
    zurueck.type = "button";
    zurueck.className = "knopf haupt";
    zurueck.textContent = "Zurück";
    zurueck.addEventListener("click", schliessen);
    const unten = document.createElement("div");
    unten.className = "knopfreihe";
    unten.append(zurueck);
    d.append(titel, reihe, unten);
    const taste = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      schliessen();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
}
