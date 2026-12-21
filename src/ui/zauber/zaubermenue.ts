import type { Meldung } from "../../typen";
import { ZAUBER } from "../../daten/zauber";
import { kannZaubern, wirkeZauberErkundung, zielGrund } from "../../engine/zauber";
import { zauberSchule } from "../../regeln/klassen";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { eintrag, zurueckReihe } from "../kampf/kampf";
import "./zaubermenue.css";

/** Zaubern in der Erkundung: Held → Zauber → ggf. Ziel-Held. Gründe bei Nicht-Können stehen rot dabei (V18). */
export function zeigeZauberErkundung(app: App, fertig: () => void): void {
  const s = app.spiel!;

  app.dialog((d, schliessen) => {
    d.classList.add("kampf-dialog", "zauber-dialog");
    const titel = (text: string) => {
      const h2 = document.createElement("h2");
      h2.textContent = text;
      return h2;
    };
    const liste = () => {
      const l = document.createElement("div");
      l.className = "kampf-liste";
      return l;
    };
    const ende = () => {
      schliessen();
      fertig();
    };

    // Schritt 1: Wer zaubert?
    const heldWahl = () => {
      const l = liste();
      s.gruppe.forEach((h, i) => {
        const grund = !zauberSchule(h.klasse)
          ? `${h.name} kann nicht zaubern.`
          : h.zauber.length === 0
            ? `${h.name} kennt noch keinen Zauber.`
            : null;
        l.append(eintrag(h.name, zauberSchule(h.klasse) ? `${h.zp} ZP` : "", grund, () => zauberWahl(i)));
      });
      d.replaceChildren(titel("Wer zaubert?"), l, zurueckReihe(ende));
    };

    // Schritt 2: Welcher Zauber?
    const zauberWahl = (i: number) => {
      const h = s.gruppe[i]!;
      const l = liste();
      for (const id of h.zauber) {
        const def = ZAUBER[id];
        if (!def) continue;
        const p = kannZaubern(s, i, id, "erkundung");
        const kosten = `${def.zp} ZP${def.edelsteine ? ` · ${def.edelsteine} 💎` : ""}`;
        l.append(
          eintrag(def.name, kosten, p.ok ? null : p.grund, () => (def.ziel === "held" ? zielWahl(i, id) : wirke(i, id)), def.text),
        );
      }
      const zurueck = zurueckReihe(heldWahl);
      d.replaceChildren(titel(`${h.name} – ${h.zp} ZP · ${s.edelsteine} 💎`), l, zurueck);
    };

    // Schritt 3: Für wen?
    const zielWahl = (i: number, id: string) => {
      const def = ZAUBER[id]!;
      const l = liste();
      s.gruppe.forEach((h, j) => {
        l.append(eintrag(h.name, `❤ ${Math.max(0, h.lp)}`, zielGrund(s, def, j), () => wirke(i, id, j)));
      });
      d.replaceChildren(titel(`${def.name}: Für wen?`), l, zurueckReihe(() => zauberWahl(i)));
    };

    // Wirkung zeigen
    const wirke = (i: number, id: string, ziel?: number) => {
      const ergebnis: Meldung[] = wirkeZauberErkundung(s, i, id, ziel);
      app.speichern();
      const t = ergebnis.find((m) => m.ton)?.ton;
      if (t) ton.spiele(t);
      const text = document.createElement("div");
      text.className = "zauber-ergebnis";
      for (const m of ergebnis) {
        const p = document.createElement("p");
        p.textContent = m.text;
        text.append(p);
      }
      const reihe = document.createElement("div");
      reihe.className = "knopfreihe";
      const ok = document.createElement("button");
      ok.type = "button";
      ok.className = "knopf haupt";
      ok.textContent = "Weiter";
      ok.addEventListener("click", ende);
      reihe.append(ok);
      d.replaceChildren(titel(ZAUBER[id]!.name), text, reihe);
      ok.focus();
    };

    heldWahl();
    // nur ein Zauberer mit Zaubern → direkt zu dessen Zauberliste
    const zauberer = s.gruppe.flatMap((h, i) => (zauberSchule(h.klasse) && h.zauber.length > 0 ? [i] : []));
    if (zauberer.length === 1) zauberWahl(zauberer[0]!);
  });
}
