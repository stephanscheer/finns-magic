import { KARTE, type Rohstoff } from "../../daten/karten";
import {
  bezahlbar, duellEnde, kiAktion, KARTEN_PAUSE, ROHSTOFFE, starteDuell, TURM_ZIEL, zug, type DuellAktion, type DuellSeite,
} from "../../engine/kartenspiel";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { el, knopf } from "../held/gegenstand";
import { TEMPO } from "../kampf/kampf";
import "./kartenspiel.css";

export const GEGNERIN = "Wirtin Rosi";
const ZEICHEN: Record<Rohstoff, string> = { steine: "🧱", edelsteine: "💎", tiere: "🐺" };
const NAME: Record<Rohstoff, string> = { steine: "Steine", edelsteine: "Edelsteine", tiere: "Tiere" };
const WERK: Record<Rohstoff, string> = { steine: "Steinbruch", edelsteine: "Magie", tiere: "Stall" };
/** Höhe der Mauer-Säule in der Anzeige */
const MAUER_SKALA = 40;
const KI_MS = 1100;

export const REGELN = [
  "Ihr und Rosi baut jeder einen Turm.",
  `Wer zuerst einen Turm mit ${TURM_ZIEL} hat, gewinnt. Oder wer den anderen Turm umwirft.`,
  "Jede Karte kostet Steine, Edelsteine oder Tiere. Die Farbe zeigt, was sie kostet.",
  "Schaden trifft erst die Mauer, dann den Turm.",
  "Passt keine Karte? Dann werft eine ab.",
];

/**
 * V85: Turmduell gegen Wirtin Rosi. Start setzt die Sperre (Rast oder 50 Schritte); Sieg → Gold.
 * `fertig` kehrt ins Gasthaus zurück.
 */
export function zeigeKartenspiel(app: App, fertig: () => void): void {
  const s = app.spiel!;
  const d = starteDuell(s);
  app.speichern();
  let abwerfen = false;
  let meldung = "Ihr fangt an. Spielt eine Karte!";
  let warten: number | undefined;
  const tempo = () => TEMPO[app.einstellungen.kampfTempo].faktor;

  app.zeige("Turmduell", (wurzel) => {
    const seite = el("div", "duell");
    wurzel.append(seite);

    function anzeige(sd: DuellSeite, name: string, wer: 0 | 1): HTMLElement {
      const p = el("div", `duell-seite${d.dran === wer && d.sieger === null ? " dran" : ""}${wer === 1 ? " rosi" : ""}`);
      p.append(el("div", "duell-name", name));
      const bau = el("div", "duell-bau");
      const turm = el("div", "duell-saeule turm");
      const tf = el("div", "duell-fuellung");
      tf.style.height = `${Math.min(100, (sd.turm / TURM_ZIEL) * 100)}%`;
      turm.append(tf, el("span", "duell-zahl", `${sd.turm}`));
      const mauer = el("div", "duell-saeule mauer");
      const mf = el("div", "duell-fuellung");
      mf.style.height = `${Math.min(100, (sd.mauer / MAUER_SKALA) * 100)}%`;
      mauer.append(mf, el("span", "duell-zahl", `${sd.mauer}`));
      const beschriftung = el("div", "duell-bau-text");
      beschriftung.append(el("span", "", `Turm ${sd.turm} / ${TURM_ZIEL}`), el("span", "", `Mauer ${sd.mauer}`));
      bau.append(turm, mauer);
      p.append(bau, beschriftung);
      const vorrat = el("div", "duell-vorrat");
      for (const r of ROHSTOFFE) {
        const z = el("div", `duell-rohstoff ${r}`);
        z.title = `${NAME[r]}: ${WERK[r]} ${sd.werk[r]} je Zug`;
        z.append(el("span", "duell-icon", ZEICHEN[r]), el("b", "", `${sd.vorrat[r]}`), el("span", "duell-werk", `+${sd.werk[r]}`));
        vorrat.append(z);
      }
      p.append(vorrat);
      return p;
    }

    function karteEl(id: string, i: number | null): HTMLButtonElement {
      const k = KARTE[id]!;
      const ich = d.seiten[0];
      const teuer = i !== null && !bezahlbar(ich, id);
      const b = el("button", `duell-karte ${k.farbe}${teuer ? " zu-teuer" : ""}${abwerfen && i !== null ? " abwerfen" : ""}`);
      b.type = "button";
      b.append(el("span", "duell-karte-name", k.name));
      const text = el("span", "duell-karte-text");
      for (const zeile of k.text) text.append(el("span", "", zeile));
      b.append(text, el("span", "duell-karte-kosten", `${ZEICHEN[k.farbe]} ${k.kosten}`));
      b.setAttribute("aria-label", `${k.name}: ${k.text.join(", ")}. Kostet ${k.kosten} ${NAME[k.farbe]}.`);
      if (i === null) {
        b.disabled = true;
        return b;
      }
      b.disabled = d.dran !== 0 || d.sieger !== null;
      b.addEventListener("click", () => {
        if (abwerfen) return spiele({ art: "abwerfen", index: i });
        if (teuer) {
          ton.spiele("falsch");
          app.hinweis(`Zu teuer! Ihr braucht ${k.kosten} ${NAME[k.farbe]}.`);
          return;
        }
        spiele({ art: "spielen", index: i });
      });
      return b;
    }

    function zeichne(): void {
      const feld = el("div", "duell-feld");
      const mitte = el("div", "duell-mitte");
      if (d.letzte) {
        const wer = d.letzte.seite === 0 ? "Ihr" : "Rosi";
        mitte.append(el("div", "duell-mitte-wer", d.letzte.abgeworfen ? `${wer}: abgeworfen` : `${wer} spielt`), karteEl(d.letzte.karte, null));
      }
      const m = el("p", "duell-meldung");
      m.append(app.lesetext(meldung));
      mitte.append(m);
      feld.append(anzeige(d.seiten[0], "Ihr", 0), mitte, anzeige(d.seiten[1], GEGNERIN, 1));

      const hand = el("div", "duell-hand");
      d.seiten[0].hand.forEach((id, i) => hand.append(karteEl(id, i)));

      const fuss = el("div", "duell-fuss");
      const ab = knopf(abwerfen ? "Doch nicht" : "Karte abwerfen", abwerfen ? "aktiv" : "", () => {
        abwerfen = !abwerfen;
        meldung = abwerfen ? "Tippe die Karte, die weg soll." : "Spielt eine Karte!";
        zeichne();
      });
      ab.disabled = d.dran !== 0 || d.sieger !== null;
      fuss.append(knopf("Regeln", "", regeln), ab, knopf("Aufgeben", "", aufgeben));
      seite.replaceChildren(feld, hand, fuss);
    }

    function beschreibe(a: DuellAktion, wer: 0 | 1, id: string): string {
      const k = KARTE[id]!;
      const name = wer === 0 ? "Ihr" : "Rosi";
      if (a.art === "abwerfen") return `${name} ${wer === 0 ? "werft" : "wirft"} ${k.name} ab.`;
      return `${name} spielt ${k.name}: ${k.text.join(", ")}.`;
    }

    function spiele(a: DuellAktion): void {
      const wer = d.dran;
      const id = d.seiten[wer].hand[a.index]!;
      const vorher = d.seiten[1 - wer]!.turm + d.seiten[1 - wer]!.mauer;
      zug(d, a);
      const nachher = d.seiten[1 - wer]!.turm + d.seiten[1 - wer]!.mauer;
      ton.spiele(a.art === "abwerfen" ? "klick" : nachher < vorher ? "treffer" : "richtig");
      abwerfen = false;
      meldung = beschreibe(a, wer, id);
      zeichne();
      if (d.sieger !== null) {
        warten = window.setTimeout(ende, KI_MS * tempo());
        return;
      }
      if (d.dran === 1) {
        meldung += " Rosi überlegt …";
        zeichne();
        warten = window.setTimeout(() => {
          spiele(kiAktion(d, s.schwierigkeit));
          if (d.dran === 0 && d.sieger === null) {
            meldung += " Ihr seid dran!";
            zeichne();
          }
        }, KI_MS * tempo());
      }
    }

    function ende(): void {
      const gold = duellEnde(s, d);
      app.speichern();
      ton.spiele(gold ? "muenzen" : "falsch");
      const text = gold
        ? ["Gewonnen!", `Rosi lacht und gibt euch ${gold} Gold.`, "„Nach einer Rast spielen wir wieder!“"]
        : [`${GEGNERIN} gewinnt diesmal.`, `Nach einer Rast oder ${KARTEN_PAUSE} Schritten könnt ihr wieder spielen.`];
      app.dialog((dlg, schliessen) => {
        dlg.classList.add("duell-ende");
        for (const t of text) {
          const p = el("p");
          p.append(app.lesetext(t));
          dlg.append(p);
        }
        const k = knopf("Weiter", "haupt", () => {
          schliessen();
          fertig();
        });
        const reihe = el("div", "knopfreihe");
        reihe.append(k);
        dlg.append(reihe);
        k.focus({ preventScroll: true });
      });
    }

    function regeln(): void {
      app.dialog((dlg, schliessen) => {
        dlg.append(el("h2", "", "So geht das Turmduell"));
        for (const t of REGELN) {
          const p = el("p");
          p.append(app.lesetext(t));
          dlg.append(p);
        }
        const reihe = el("div", "knopfreihe");
        const k = knopf("Verstanden", "haupt", schliessen);
        reihe.append(k);
        dlg.append(reihe);
        k.focus({ preventScroll: true });
      });
    }

    function aufgeben(): void {
      if (app.dialogOffen || d.sieger !== null) return;
      app.dialog((dlg, schliessen) => {
        const p = el("p");
        p.append(app.lesetext("Wirklich aufgeben? Dann gibt es kein Gold."));
        const reihe = el("div", "knopfreihe");
        const nein = knopf("Weiterspielen", "haupt", schliessen);
        reihe.append(
          knopf("Aufgeben", "", () => {
            schliessen();
            clearTimeout(warten);
            fertig();
          }),
          nein,
        );
        dlg.append(p, reihe);
        nein.focus({ preventScroll: true });
      });
    }

    zeichne();
    const taste = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || app.dialogOffen) return;
      ev.preventDefault();
      aufgeben();
    };
    window.addEventListener("keydown", taste);
    return () => {
      window.removeEventListener("keydown", taste);
      clearTimeout(warten);
    };
  });
}
