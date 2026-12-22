import type { Spielstand } from "../../typen";
import { ENDE, ENDE_HEIMKEHR } from "../../welt/index";
import { gewinne, weiterspielen } from "../../engine/welt/ereignisse";
import { zeigeErkundung } from "../erkundung/erkundung";
import type { App } from "../app";
import { bildMitPlatzhalter } from "../geschichte/bild";
import { zeigeGeschichte } from "../geschichte/geschichte";
import { HELDEN_VORSTELLUNG, SCHWIERIGKEIT_TEXT, spielzeitText } from "../start/texte";
import "./ende.css";

/** Ende: Abschluss-Geschichte (zeigeGeschichte) → Urkunde. V89: `heimkehr` (bei Hella) → Geschichte ab der Heimkehr. */
export function zeigeEnde(app: App, heimkehr = false): void {
  const s = app.spiel!;
  gewinne(s);
  app.speichern();
  // Heimkehr: Geschichte ab Sonnendorf, das Ende-Bild der ersten Folie bleibt
  const folien = heimkehr ? [{ ...ENDE[ENDE_HEIMKEHR]!, bild: ENDE[0]!.bild }, ...ENDE.slice(ENDE_HEIMKEHR + 1)] : ENDE;
  zeigeGeschichte(app, "Das Ende", folien, () => zeigeUrkunde(app, s));
}

function zeigeUrkunde(app: App, s: Spielstand): void {
  app.zeige("Urkunde", (el) => {
    el.classList.add("ende");
    const urkunde = document.createElement("div");
    urkunde.className = "urkunde";

    const links = document.createElement("div");
    links.className = "uk-links";
    const titel = document.createElement("h2");
    titel.className = "uk-titel";
    titel.textContent = "Urkunde";
    const satz = document.createElement("p");
    satz.className = "uk-satz";
    satz.textContent = "Diese Helden haben den Sonnenkristall zurückgebracht. Sonnendorf ist gerettet!";
    const gruppe = document.createElement("div");
    gruppe.className = "uk-gruppe";
    for (const h of s.gruppe) {
      const held = document.createElement("div");
      held.className = "uk-held";
      const name = document.createElement("strong");
      name.textContent = h.name;
      const stufe = document.createElement("span");
      const klasse = HELDEN_VORSTELLUNG.find((v) => v.id === h.id)?.klasse;
      stufe.textContent = `${klasse ? `${klasse}, ` : ""}Stufe ${h.stufe}`;
      held.append(bildMitPlatzhalter(`portraet-${h.id}`, "uk-portraet", h.name), name, stufe);
      gruppe.append(held);
    }
    links.append(titel, satz, gruppe);

    const rechts = document.createElement("div");
    rechts.className = "uk-rechts";
    const werte = document.createElement("dl");
    werte.className = "uk-werte";
    const zeilen: [string, string][] = [
      ["Schwierigkeit", SCHWIERIGKEIT_TEXT[s.schwierigkeit].name],
      ["Spielzeit", spielzeitText(s.statistik.spielzeitSek)],
      ["Siege", String(s.statistik.siege)],
      ["Funde", String(s.statistik.funde)],
      ["Datum", new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })],
    ];
    for (const [k, v] of zeilen) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      werte.append(dt, dd);
    }
    const knoepfe = document.createElement("div");
    knoepfe.className = "uk-knoepfe";
    const drucken = document.createElement("button");
    drucken.type = "button";
    drucken.className = "knopf";
    drucken.textContent = "Drucken";
    drucken.addEventListener("click", () => window.print());
    const start = document.createElement("button");
    start.type = "button";
    start.className = "knopf haupt";
    start.textContent = "Zum Start";
    start.addEventListener("click", () => app.nachHause());
    // V93: nach dem Sieg weiter durch die Welt ziehen (Arena, Turmduell, Rätsel …)
    const weiter = document.createElement("button");
    weiter.type = "button";
    weiter.className = "knopf haupt";
    weiter.textContent = "Weiterspielen";
    weiter.addEventListener("click", () => {
      weiterspielen(s);
      app.speichern();
      zeigeErkundung(app);
    });
    start.classList.remove("haupt");
    knoepfe.append(drucken, start, weiter);
    rechts.append(werte, knoepfe);

    urkunde.append(links, rechts);
    el.append(urkunde);
  });
}
