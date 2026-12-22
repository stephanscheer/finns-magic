import type { Meldung } from "../../typen";
import { ZAUBER } from "../../daten/zauber";
import { heimwegZiel, kannZaubern, wirkeZauberErkundung, zielGrund } from "../../engine/zauber";
import { zauberSchule } from "../../regeln/klassen";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { eintrag, zurueckReihe } from "../kampf/kampf";
import { zeigeZauberbuch } from "./zauberbuch";
import "./zaubermenue.css";

/**
 * Zaubern in der Erkundung (V87): Zauberbuch (Lesezeichen = Zauberer, Reiter „Erkunden“) → ggf. Ziel-Held → Wirkung.
 * Gründe bei Nicht-Können stehen im Buch (V18).
 */
export function zeigeZauberErkundung(app: App, fertig: () => void): void {
  const s = app.spiel!;
  const zauberer = s.gruppe.flatMap((h, i) => (zauberSchule(h.klasse) ? [i] : []));
  if (!zauberer.length) {
    hinweisDialog(app, "Zaubern", ["Niemand in der Gruppe kann zaubern."], fertig);
    return;
  }
  const erster = zauberer.find((i) => s.gruppe[i]!.zauber.length > 0) ?? zauberer[0]!;
  const buch = () =>
    zeigeZauberbuch(app, {
      held: erster,
      helden: zauberer,
      modus: "erkundung",
      grund: (i, id) => {
        const p = kannZaubern(s, i, id, "erkundung");
        return p.ok ? null : p.grund;
      },
      zaubere: (i, id) => {
        if (ZAUBER[id]!.ziel === "held") return zielWahl(i, id);
        if (ZAUBER[id]!.effekt === "heimweg") return heimwegFrage(i, id);
        wirke(i, id);
      },
      zu: fertig,
    });

  // V88: Heimweg – zeigen, wohin es geht, und nachfragen
  const heimwegFrage = (i: number, id: string) => {
    const ziel = heimwegZiel(s);
    if (!ziel) return wirke(i, id);
    app.dialog((d, schliessen) => {
      d.classList.add("kampf-dialog", "zauber-dialog");
      const h2 = document.createElement("h2");
      h2.textContent = "🌀 Heimweg";
      const p = document.createElement("p");
      p.className = "zauber-ergebnis";
      p.append(app.lesetext(ziel.frage));
      const reihe = document.createElement("div");
      reihe.className = "knopfreihe";
      const nein = document.createElement("button");
      nein.type = "button";
      nein.className = "knopf";
      nein.textContent = "Lieber nicht";
      nein.addEventListener("click", () => {
        schliessen();
        buch();
      });
      const ja = document.createElement("button");
      ja.type = "button";
      ja.className = "knopf haupt";
      ja.textContent = "Ja, los!";
      ja.addEventListener("click", () => {
        schliessen();
        wirke(i, id);
      });
      reihe.append(nein, ja);
      d.append(h2, p, reihe);
      ja.focus();
    });
  };

  // Für wen?
  const zielWahl = (i: number, id: string) => {
    const def = ZAUBER[id]!;
    app.dialog((d, schliessen) => {
      d.classList.add("kampf-dialog", "zauber-dialog");
      const h2 = document.createElement("h2");
      h2.textContent = `${def.name}: Für wen?`;
      const l = document.createElement("div");
      l.className = "kampf-liste";
      s.gruppe.forEach((h, j) => {
        l.append(eintrag(h.name, `❤ ${Math.max(0, h.lp)}`, zielGrund(s, def, j), () => {
          schliessen();
          wirke(i, id, j);
        }));
      });
      d.append(h2, l, zurueckReihe(() => {
        schliessen();
        buch();
      }));
    });
  };

  // Wirkung zeigen
  const wirke = (i: number, id: string, ziel?: number) => {
    const ergebnis: Meldung[] = wirkeZauberErkundung(s, i, id, ziel);
    app.speichern();
    const t = ergebnis.find((m) => m.ton)?.ton;
    if (t) ton.spiele(t);
    hinweisDialog(app, ZAUBER[id]!.name, ergebnis.map((m) => m.text), fertig);
  };

  buch();
}

function hinweisDialog(app: App, titel: string, texte: string[], fertig: () => void): void {
  app.dialog((d, schliessen) => {
    d.classList.add("kampf-dialog", "zauber-dialog");
    const h2 = document.createElement("h2");
    h2.textContent = titel;
    const text = document.createElement("div");
    text.className = "zauber-ergebnis";
    for (const t of texte) {
      const p = document.createElement("p");
      p.textContent = t;
      text.append(p);
    }
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe";
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "knopf haupt";
    ok.textContent = "Weiter";
    ok.addEventListener("click", () => {
      schliessen();
      fertig();
    });
    reihe.append(ok);
    d.append(h2, text, reihe);
    ok.focus();
  });
}
