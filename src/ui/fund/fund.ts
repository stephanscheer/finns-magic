import type { Fund, Gegenstand } from "../../typen";
import { grundtyp, INVENTAR_MAX, istWichtig, nimmAuf, passtZu } from "../../engine/gegenstaende";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { zeigeHeldBogen } from "../held/heldbogen";
import { el, gegenstandZeile, iconVon, knopf } from "../held/gegenstand";
import "./fund.css";

type Posten = { g: Gegenstand; bei: string | null; liegt: boolean };

/** Fund-Fenster: Gold/Edelsteine gutschreiben, Gegenstände an Helden verteilen | liegen lassen. Speichert. */
export function zeigeFund(app: App, fund: Fund, fertig: () => void): void {
  const s = app.spiel!;
  if (!fund.gold && !fund.edelsteine && !fund.gegenstaende.length) {
    fertig();
    return;
  }
  s.gold += fund.gold;
  s.edelsteine += fund.edelsteine;
  if (fund.gold || fund.edelsteine) ton.spiele("muenzen");
  app.speichern();

  const posten: Posten[] = fund.gegenstaende.map((g) => ({ g, bei: null, liegt: false }));

  app.dialog((fenster, schliessen) => {
    fenster.classList.add("fund-dialog");

    function zeichne(): void {
      fenster.replaceChildren(el("h2", "fund-titel", "Gefunden!"));
      const schatz = el("div", "fund-schatz");
      if (fund.gold) {
        const z = el("div", "fund-muenzen");
        z.append(iconVon("gold"), el("b", "", `${fund.gold} Gold`));
        schatz.append(z);
      }
      if (fund.edelsteine) {
        const z = el("div", "fund-muenzen");
        z.append(iconVon("edelstein"), el("b", "", `${fund.edelsteine} Edelstein${fund.edelsteine > 1 ? "e" : ""}`));
        schatz.append(z);
      }
      if (schatz.childElementCount) fenster.append(schatz);

      const liste = el("div", "fund-liste");
      for (const p of posten) liste.append(postenEl(p));
      if (posten.length) fenster.append(liste);

      const offenWichtig = posten.some((p) => !p.bei && istWichtig(p.g));
      const offen = posten.some((p) => !p.bei && !p.liegt);
      const reihe = el("div", "knopfreihe");
      if (offenWichtig) reihe.append(el("p", "fund-hinweis", "Das Wichtige muss jemand nehmen."));
      const weiter = knopf(offen ? "Rest liegen lassen" : "Weiter", "haupt gross", () => {
        schliessen();
        fertig();
      });
      weiter.disabled = offenWichtig;
      reihe.append(weiter);
      fenster.append(reihe);
    }

    function postenEl(p: Posten): HTMLElement {
      const box = el("div", `fund-posten${p.bei ? " genommen" : ""}${p.liegt ? " liegt" : ""}`);
      const kopf = el("div", "fund-kopf");
      kopf.append(gegenstandZeile(p.g));
      box.append(kopf);
      if (p.bei) {
        box.append(el("div", "fund-status", `${p.bei} nimmt es.`));
        return box;
      }
      if (p.liegt) {
        box.append(el("div", "fund-status", "Bleibt liegen."), knopf("Doch nehmen", "fund-liegen", () => {
          p.liegt = false;
          zeichne();
        }));
        return box;
      }
      const helden = el("div", "fund-helden");
      s.gruppe.forEach((h, i) => {
        const def = grundtyp(p.g);
        const passt = def.platz ? passtZu(h, p.g).ok : def.art === "rolle" && def.klassen.includes(h.klasse);
        const voll = h.inventar.length >= INVENTAR_MAX;
        const k = knopf(voll ? `${h.name} (voll)` : h.name, passt ? "passt" : "", () => {
          if (nimmAuf(s, i, p.g)) {
            p.bei = h.name;
            s.statistik.funde += 1;
            ton.spiele("klick");
            app.speichern();
            zeichne();
          } else {
            // V20: nichts geht verloren – Rucksack öffnen, damit Platz frei wird
            app.hinweis(`Der Rucksack von ${h.name} ist voll.`);
            zeigeHeldBogen(app, i, zeichne);
          }
        });
        if (passt) k.setAttribute("aria-label", `${h.name} – passt`);
        helden.append(k);
      });
      if (!istWichtig(p.g)) {
        kopf.append(knopf("Liegen lassen", "fund-liegen", () => {
          p.liegt = true;
          zeichne();
        }));
      }
      box.append(helden);
      return box;
    }

    zeichne();
  });
}
