import { RAETSEL } from "../../daten/raetsel";
import { buchstaben, hilfeNach, pruefeAntwort, raetselRng, raetselVariante, wortKacheln } from "../../engine/raetsel";
import { ton } from "../../ton/ton";
import type { RaetselVariante } from "../../typen";
import type { App } from "../app";
import "./raetsel.css";

/** Ziffernblock: [Ziffer/Taste, Zeile & Spalte quer (2×6), Zeile & Spalte hochkant (4×3)] */
const ZIFFERN: [string, number, number, number, number][] = [
  ["1", 1, 1, 1, 1], ["2", 1, 2, 1, 2], ["3", 1, 3, 1, 3], ["4", 1, 4, 2, 1], ["5", 1, 5, 2, 2],
  ["6", 2, 1, 2, 3], ["7", 2, 2, 3, 1], ["8", 2, 3, 3, 2], ["9", 2, 4, 3, 3], ["0", 2, 5, 4, 2],
  ["⌫", 1, 6, 4, 1], ["Prüfen", 2, 6, 4, 3],
];
const MAX_ZIFFERN = 6;

/** Ausgang: gelöst | später lösen | falsch beim Rätselstein mit Strafe (V91 HINFORT) */
export type RaetselErgebnis = "geloest" | "offen" | "falsch";
/** V91: so lange steht „HINFORT!“ da, bevor der Wirbel die Gruppe wegträgt */
const HINFORT_MS = 1600;

/**
 * Rätsel (Variante nach app.spiel.schwierigkeit): Auswahl | Ziffernblock | Buchstaben-Kacheln, Hilfen (V6),
 * Tipp aus dem Gasthaus (V142).
 * `hinfort` (V91): Warnung über der Frage; die erste falsche Antwort beendet das Rätsel mit „falsch“.
 */
export function zeigeRaetsel(app: App, raetselId: string, fertig: (ergebnis: RaetselErgebnis) => void, hinfort = false): void {
  const spiel = app.spiel!;
  // Variante bei jedem Öffnen neu → Schwierigkeits-Wechsel wirkt ab dem nächsten Rätsel (V17)
  const v = raetselVariante(RAETSEL[raetselId]!, spiel.schwierigkeit);
  app.zeige("Rätsel", (el) => {
    el.classList.add("raetsel");
    const oben = document.createElement("div");
    oben.className = "rt-oben";
    const frage = document.createElement("div");
    frage.className = "rt-frage";
    for (const z of v.frage) {
      const p = document.createElement("p");
      p.append(app.lesetext(z));
      frage.append(p);
    }
    if (hinfort) {
      const warnung = document.createElement("p");
      warnung.className = "rt-warnung";
      warnung.append(app.lesetext("Vorsicht! Wer falsch antwortet, fliegt hinaus."));
      frage.append(warnung);
    }
    const hilfe = document.createElement("div");
    hilfe.className = "rt-hilfe";
    hilfe.hidden = true;
    const meldung = document.createElement("div");
    meldung.className = "rt-meldung";
    meldung.setAttribute("role", "status");
    oben.append(frage, hilfe, meldung);

    const unten = document.createElement("div");
    unten.className = "rt-unten";
    const eingabe = document.createElement("div");
    eingabe.className = `rt-eingabe rt-${v.typ}`;
    const abbrechen = knopf("Später lösen");
    abbrechen.classList.add("rt-abbrechen");
    abbrechen.addEventListener("click", () => fertig("offen"));
    unten.append(eingabe, abbrechen);
    el.append(oben, unten);

    // V142: im Gasthaus gekaufter Tipp steht gleich da; Fehlversuche zeigen dann die nächsten Hilfen
    const gekauft = spiel.raetselTipps?.includes(raetselId) ? 1 : 0;
    if (gekauft) {
      hilfe.hidden = false;
      hilfe.replaceChildren(app.lesetext(`Tipp aus dem Gasthaus: ${v.hilfen[0]!}`));
    }
    let fehlversuche = 0;
    let geloest = false;

    const geschafft = () => {
      geloest = true;
      ton.spiele("richtig");
      meldung.className = "rt-meldung gut";
      meldung.textContent = "Richtig! Gut gemacht.";
      const weiter = knopf("Weiter");
      weiter.classList.add("pfeil-vor");
      weiter.classList.add("haupt", "gross");
      weiter.addEventListener("click", () => fertig("geloest"));
      eingabe.className = "rt-eingabe rt-fertig";
      eingabe.replaceChildren(weiter);
      abbrechen.hidden = true;
      weiter.focus();
    };

    /** V91: falsch beim Rätselstein → „HINFORT!“, Eingabe gesperrt, dann weg. */
    const weg = () => {
      geloest = true;
      ton.spiele("falsch");
      meldung.className = "rt-meldung hinfort";
      meldung.textContent = "HINFORT!";
      eingabe.inert = true;
      abbrechen.hidden = true;
      el.classList.add("rt-hinfort");
      setTimeout(() => fertig("falsch"), HINFORT_MS);
    };

    /** Falsch → nächste Hilfe (V6), Eingabe zurücksetzen. */
    const daneben = () => {
      if (hinfort) return weg();
      fehlversuche++;
      ton.spiele("falsch");
      meldung.className = "rt-meldung schlecht";
      meldung.textContent = "Leider falsch. Versuch es noch mal!";
      const h = hilfeNach(v, fehlversuche + gekauft);
      if (h) {
        hilfe.hidden = false;
        hilfe.replaceChildren(app.lesetext(`Tipp: ${h}`));
        hilfe.classList.remove("neu");
        void hilfe.offsetWidth;
        hilfe.classList.add("neu");
      }
      el.classList.remove("wackeln");
      void el.offsetWidth;
      el.classList.add("wackeln");
      hilfe.scrollIntoView({ block: "nearest" });
    };

    const pruefe = (antwort: string): boolean => {
      if (geloest) return true;
      if (pruefeAntwort(v, antwort)) {
        geschafft();
        return true;
      }
      daneben();
      return false;
    };

    let taste: ((ev: KeyboardEvent) => void) | null = null;
    if (v.typ === "auswahl") baueAuswahl(eingabe, v, pruefe, (t) => app.namen(t));
    else if (v.typ === "zahl") taste = baueZahl(eingabe, pruefe);
    else taste = baueWort(eingabe, v, raetselId, spiel.rng, pruefe);

    const tastatur = (ev: KeyboardEvent) => {
      if (geloest) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        fertig("offen");
      } else taste?.(ev);
    };
    window.addEventListener("keydown", tastatur);
    return () => window.removeEventListener("keydown", tastatur);
  });
}

function baueAuswahl(eingabe: HTMLElement, v: RaetselVariante, pruefe: (a: string) => boolean, namen: (t: string) => string): void {
  for (const o of v.optionen ?? []) {
    // Anzeige mit Heldennamen (V56), geprüft wird der Rohwert gegen die Roh-Lösung
    const k = knopf(namen(o));
    k.classList.add("gross");
    k.addEventListener("click", () => {
      if (pruefe(o)) return;
      k.disabled = true;
      k.classList.add("rt-falsch");
    });
    eingabe.append(k);
  }
}

/** Ziffernblock 0–9, ⌫, Prüfen. Gibt die Tastatur-Bedienung zurück. */
function baueZahl(eingabe: HTMLElement, pruefe: (a: string) => boolean): (ev: KeyboardEvent) => void {
  const anzeige = document.createElement("div");
  anzeige.className = "rt-anzeige";
  const block = document.createElement("div");
  block.className = "rt-block";
  let wert = "";
  const zeige = () => {
    anzeige.textContent = wert || "?";
    anzeige.classList.toggle("leer", wert === "");
    pruefKnopf.disabled = wert === "";
  };
  const druecke = (t: string) => {
    if (t === "⌫") wert = wert.slice(0, -1);
    else if (t === "Prüfen") {
      if (wert && !pruefe(wert)) wert = "";
    } else if (wert.length < MAX_ZIFFERN) wert += t;
    zeige();
  };
  let pruefKnopf!: HTMLButtonElement;
  for (const [t, qz, qs, hz, hs] of ZIFFERN) {
    const k = knopf(t);
    k.style.setProperty("--q-zeile", String(qz));
    k.style.setProperty("--q-spalte", String(qs));
    k.style.setProperty("--h-zeile", String(hz));
    k.style.setProperty("--h-spalte", String(hs));
    if (t === "Prüfen") {
      k.classList.add("haupt");
      pruefKnopf = k;
    }
    if (t === "⌫") k.setAttribute("aria-label", "Löschen");
    k.addEventListener("click", () => druecke(t));
    block.append(k);
  }
  eingabe.append(anzeige, block);
  zeige();
  return (ev) => {
    if (/^\d$/.test(ev.key)) druecke(ev.key);
    else if (ev.key === "Backspace") druecke("⌫");
    else if (ev.key === "Enter") druecke("Prüfen");
    else return;
    ev.preventDefault();
  };
}

/** Buchstaben-Kacheln: antippen → Wort bauen, ⌫; volles Wort wird geprüft. */
function baueWort(
  eingabe: HTMLElement,
  v: RaetselVariante,
  raetselId: string,
  spielRng: number,
  pruefe: (a: string) => boolean,
): (ev: KeyboardEvent) => void {
  const laenge = buchstaben(v.loesung).length;
  const anzeige = document.createElement("div");
  anzeige.className = "rt-wort";
  const kachelFeld = document.createElement("div");
  kachelFeld.className = "rt-kacheln";
  const loeschen = knopf("⌫");
  loeschen.setAttribute("aria-label", "Löschen");
  loeschen.classList.add("rt-loeschen");

  /** gewählte Kacheln in Reihenfolge */
  const gewaehlt: HTMLButtonElement[] = [];
  const zeige = () => {
    anzeige.replaceChildren();
    for (let i = 0; i < laenge; i++) {
      const feld = document.createElement("span");
      feld.className = "rt-feld";
      feld.textContent = gewaehlt[i]?.textContent ?? "";
      anzeige.append(feld);
    }
    loeschen.disabled = gewaehlt.length === 0;
  };
  const zuruecksetzen = () => {
    for (const k of gewaehlt) k.disabled = false;
    gewaehlt.length = 0;
  };
  const kacheln = wortKacheln(v, raetselRng(spielRng, raetselId)).map((b) => {
    const k = knopf(b);
    k.classList.add("rt-kachel");
    k.addEventListener("click", () => {
      if (gewaehlt.length >= laenge) return;
      k.disabled = true;
      gewaehlt.push(k);
      zeige();
      if (gewaehlt.length === laenge) {
        const wort = gewaehlt.map((g) => g.textContent).join("");
        if (!pruefe(wort)) {
          zuruecksetzen();
          zeige();
        }
      }
    });
    return k;
  });
  loeschen.addEventListener("click", () => {
    const k = gewaehlt.pop();
    if (k) k.disabled = false;
    zeige();
  });
  kachelFeld.append(...kacheln, loeschen);
  eingabe.append(anzeige, kachelFeld);
  zeige();
  return (ev) => {
    if (ev.key === "Backspace") loeschen.click();
    else {
      const b = ev.key.toLocaleUpperCase("de");
      const k = kacheln.find((x) => !x.disabled && x.textContent === b);
      if (!k) return;
      k.click();
    }
    ev.preventDefault();
  };
}

function knopf(text: string): HTMLButtonElement {
  const k = document.createElement("button");
  k.type = "button";
  k.className = "knopf";
  k.textContent = text;
  return k;
}
