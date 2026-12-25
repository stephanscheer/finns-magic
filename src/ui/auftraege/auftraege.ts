import type { Auftrag } from "../../typen";
import { AUFTRAEGE } from "../../welt/auftraege";
import type { App } from "../app";
import { geberOrt, personOrt } from "../../engine/welt/auftraege";
import { auftragsStatus, geberHinweis } from "./status";
import { FAEHIGKEITEN } from "../../engine/welt/aussen";
import "./auftraege.css";

/** Auftragsliste 📜 (V60): offene (Finde … | Bring es zu …) & erledigte Nebenaufträge. */
export function zeigeAuftraege(app: App): void {
  const s = app.spiel!;
  app.dialog((el, schliessen) => {
    el.classList.add("auftraege");
    const kopf = document.createElement("div");
    kopf.className = "af-kopf";
    const h = document.createElement("h2");
    h.textContent = "📜 Aufträge";
    const zu = document.createElement("button");
    zu.type = "button";
    zu.className = "knopf";
    zu.textContent = "✕ Schließen";
    zu.addEventListener("click", schliessen);
    kopf.append(h, zu);
    el.append(kopf);

    const offen: Auftrag[] = [];
    const erledigt: Auftrag[] = [];
    for (const a of AUFTRAEGE) {
      const st = auftragsStatus(s, a);
      if (st === "erledigt") erledigt.push(a);
      else if (st !== "neu") offen.push(a);
    }

    if (offen.length === 0 && erledigt.length === 0) {
      const leer = document.createElement("p");
      leer.className = "af-leer";
      leer.append(app.lesetext("Noch keine Aufträge. Sprich mit den Leuten in der Stadt."));
      el.append(leer);
    }
    if (offen.length > 0) {
      el.append(abschnitt("Offen"));
      for (const a of offen) {
        const gefunden = auftragsStatus(s, a) === "gefunden";
        const eintrag = document.createElement("article");
        eintrag.className = "af-auftrag";
        eintrag.append(zeile("af-titel", app.lesetext(a.titel)), zeile("af-geber", app.lesetext(`von ${a.geber}`)));
        const status = gefunden
          ? zeile("af-status af-gefunden", app.lesetext(a.gegenstand ? `Bring es zu ${a.geber}!` : `Geht zurück zu ${a.geber}!`))
          : zeile("af-status", app.lesetext(`${a.gegenstand ? "Finde" : "Aufgabe"}: ${a.ziel}`));
        eintrag.append(status);
        // V65: keine Belohnung bei offenen Aufträgen, stattdessen wo der Geber steht
        // V135: Botengang → wo der Empfänger steht
        const wo = a.empfaenger ? geberHinweis(a, personOrt(a.empfaenger), a.empfaenger) : geberHinweis(a, geberOrt(a));
        if (wo) eintrag.append(zeile("af-wo", app.lesetext(wo)));
        el.append(eintrag);
      }
    }
    if (erledigt.length > 0) {
      el.append(abschnitt("Erledigt"));
      for (const a of erledigt) {
        const eintrag = document.createElement("article");
        eintrag.className = "af-auftrag af-erledigt";
        const titel = zeile("af-titel", app.lesetext(a.titel));
        titel.prepend("✓ ");
        eintrag.append(
          titel,
          zeile("af-geber", app.lesetext(`von ${a.geber}`)),
          zeile("af-belohnung", app.lesetext(`Belohnung: ${a.belohnung}`)),
        );
        el.append(eintrag);
      }
    }

    // V148: Fähigkeiten der Gruppe – gelernt kräftig, noch nicht gelernt blass mit dem, der sie schenkt
    el.append(abschnitt("Fähigkeiten"));
    const faehig = document.createElement("div");
    faehig.className = "af-faehigkeiten";
    for (const f of FAEHIGKEITEN) {
      const kann = s.flags.includes(f.flag);
      const geber = AUFTRAEGE.find((a) => a.erledigt === f.auftrag)?.geber;
      const k = document.createElement("div");
      k.className = `af-faehigkeit${kann ? " kann" : ""}`;
      const name = document.createElement("b");
      name.textContent = `${f.zeichen} ${f.name}`;
      const wie = document.createElement("span");
      wie.append(app.lesetext(kann ? "Das könnt ihr!" : geber ? `Hilf ${geber}.` : "Noch nicht."));
      k.append(name, wie);
      faehig.append(k);
    }
    el.append(faehig);

    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      schliessen();
    };
    window.addEventListener("keydown", esc);
    zu.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", esc);
  });
}

function abschnitt(titel: string): HTMLElement {
  const h = document.createElement("h3");
  h.className = "af-abschnitt";
  h.textContent = titel;
  return h;
}

function zeile(klasse: string, inhalt: DocumentFragment): HTMLElement {
  const p = document.createElement("p");
  p.className = klasse;
  p.append(inhalt);
  return p;
}
