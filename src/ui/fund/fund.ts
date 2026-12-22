import type { Fund, Gegenstand } from "../../typen";
import { anzahlVon, entferneGegenstand, istWichtig, nimmAuf, RUCKSACK_PLAETZE, stapelbar, stapele } from "../../engine/gegenstaende";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { zeigeHeldBogen } from "../held/heldbogen";
import { el, gegenstandZeile, heldMarken, iconVon, knopf } from "../held/gegenstand";
import "./fund.css";

/** Ein gefundener Gegenstand; `g` ist genau das Objekt, das (ggf.) im Rucksack liegt. `liegt` = bewusst liegen gelassen. */
type Posten = { g: Gegenstand; drin: boolean; liegt: boolean };

/**
 * Fund-Fenster: Gold & Edelsteine gutschreiben, Gegenstände direkt in den gemeinsamen Rucksack.
 * Passt nicht alles hinein → wählen, was liegen bleibt; Schlüssel/Quest-Dinge nie liegen lassen (V20). Speichert.
 * `titel`: Überschrift (Arena-Preis: „Euer Preis!“).
 */
export function zeigeFund(app: App, fund: Fund, fertig: () => void, titel = "Gefunden!"): void {
  const s = app.spiel!;
  if (!fund.gold && !fund.edelsteine && !fund.gegenstaende.length) {
    fertig();
    return;
  }
  s.gold += fund.gold;
  s.edelsteine += fund.edelsteine;
  if (fund.gold || fund.edelsteine) ton.spiele("muenzen");

  // Wichtiges zuerst einpacken, dann in Fund-Reihenfolge, solange Platz ist
  // V61: gleiche Tränke/Rollen/Fackeln als Stapel („×n“)
  let posten: Posten[] = stapele(fund.gegenstaende.map((g) => ({ ...g }))).map((g) => ({ g, drin: false, liegt: false }));
  /** schon angelegt/weggeworfen, während der Held-Bogen offen war */
  let erledigt = 0;
  const einpacken = () => {
    for (const p of [...posten.filter((p) => istWichtig(p.g)), ...posten.filter((p) => !istWichtig(p.g))]) {
      if (!p.drin && !p.liegt && nimmAuf(s, p.g)) p.drin = true;
    }
  };
  einpacken();
  const allesPasst = posten.every((p) => p.drin);
  app.speichern();

  app.dialog((fenster, schliessen) => {
    fenster.classList.add("fund-dialog");

    function zeichne(): void {
      fenster.replaceChildren(el("h2", "fund-titel", titel));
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
      if (posten.length) schatz.append(el("div", "fund-platz", `Rucksack ${s.rucksack.length} / ${RUCKSACK_PLAETZE}`));
      if (schatz.childElementCount) fenster.append(schatz);
      if (!allesPasst) fenster.append(el("p", "fund-hinweis", "Der Rucksack ist zu voll. Was bleibt liegen?"));

      const liste = el("div", "fund-liste");
      for (const p of posten) liste.append(postenEl(p));
      if (posten.length) fenster.append(liste);

      const wichtigDraussen = posten.some((p) => !p.drin && istWichtig(p.g));
      const reihe = el("div", "knopfreihe");
      if (wichtigDraussen) reihe.append(el("p", "fund-hinweis", "Das Wichtige muss mit. Mach Platz!"));
      if (!allesPasst) {
        reihe.append(knopf("Rucksack öffnen", "", () => zeigeHeldBogen(app, 0, () => {
          // Fund-Stücke, die inzwischen angelegt oder weggeworfen wurden, sind erledigt
          const vorher = posten.length;
          // (Stapel landen auf vorhandenen Stapeln, ihr Objekt liegt nicht selbst im Rucksack)
          posten = posten.filter((p) => !p.drin || stapelbar(p.g) || s.rucksack.includes(p.g));
          erledigt += vorher - posten.length;
          einpacken();
          app.speichern();
          zeichne();
        })));
      }
      const weiter = knopf("Weiter", "haupt gross", () => {
        schliessen();
        fertig();
      });
      weiter.disabled = wichtigDraussen;
      reihe.append(weiter);
      fenster.append(reihe);
    }

    function postenEl(p: Posten): HTMLElement {
      const box = el("div", `fund-posten${p.drin ? " drin" : " liegt"}`);
      const kopf = el("div", "fund-kopf");
      kopf.append(gegenstandZeile(p.g));
      const marken = heldMarken(s.gruppe, p.g);
      if (marken) kopf.append(marken);
      box.append(kopf);
      if (allesPasst) return box;
      const fuss = el("div", "fund-fuss");
      fuss.append(el("span", "fund-status", p.drin ? "Im Rucksack." : "Bleibt liegen."));
      if (p.drin && !istWichtig(p.g)) {
        fuss.append(knopf("Liegen lassen", "fund-wahl", () => {
          if (stapelbar(p.g)) for (let i = 0; i < anzahlVon(p.g); i++) entferneGegenstand(s, p.g.def);
          else s.rucksack.splice(s.rucksack.indexOf(p.g), 1);
          p.drin = false;
          p.liegt = true;
          app.speichern();
          zeichne();
        }));
      } else if (!p.drin) {
        fuss.append(knopf("Mitnehmen", "fund-wahl", () => {
          if (!nimmAuf(s, p.g)) {
            app.hinweis("Kein Platz. Lass erst etwas liegen.");
            return;
          }
          p.drin = true;
          p.liegt = false;
          app.speichern();
          zeichne();
        }));
      }
      box.append(fuss);
      return box;
    }

    zeichne();
    return () => {
      s.statistik.funde += erledigt + posten.filter((p) => p.drin).reduce((a, p) => a + anzahlVon(p.g), 0);
      app.speichern();
    };
  });
}
