import type { Folie } from "../../typen";
import type { App } from "../app";
import { deutscheStimme, vorlesenAnbieten, Vorleser, zerlegeSaetze } from "../vorlesen";
import { bildMitPlatzhalter } from "./bild";
import "./geschichte.css";

/** Ein Satz der Geschichte mit Fundstelle (für Markierung & Mitblättern). */
type Satz = { folie: number; text: string };

/** Folien-Bildschirm mit Vorlesen (V35, V36). */
export function zeigeGeschichte(app: App, titel: string, folien: Folie[], fertig: () => void): void {
  if (folien.length === 0) {
    fertig();
    return;
  }
  app.zeige(titel, (el) => {
    el.classList.add("geschichte");
    // alle Sätze in Text-Reihenfolge: je Folie, je Absatz
    // Heldennamen-Platzhalter vor der Satz-Zerlegung ersetzen → Anzeige & Vorlesen gleich (V56)
    const absaetze = folien.map((f) => f.text.map((a) => app.namen(a)));
    const saetze: Satz[] = absaetze.flatMap((f, folie) => f.flatMap((a) => zerlegeSaetze(a).map((text) => ({ folie, text }))));
    // Index des ersten Satzes je Folie (Folie ohne Text → erster Satz der nächsten)
    const ersterSatz = folien.map((_, i) => saetze.filter((s) => s.folie < i).length);

    const buehne = document.createElement("div");
    buehne.className = "gs-buehne";
    const textHuelle = document.createElement("div");
    textHuelle.className = "gs-text-huelle";
    const text = document.createElement("div");
    text.className = "gs-text";
    const mehr = document.createElement("div");
    mehr.className = "gs-mehr";
    mehr.textContent = "▼";
    mehr.setAttribute("aria-hidden", "true");
    textHuelle.append(text, mehr);

    const unten = document.createElement("div");
    unten.className = "gs-unten";
    const zurueck = knopf("◀ Zurück");
    const zaehler = document.createElement("div");
    zaehler.className = "gs-zaehler";
    const vorlesen = knopf("🔊 Vorlesen");
    // `vorlesen-knopf`: verschwindet sofort, wenn Eltern Vorlesen abschalten (V45)
    vorlesen.classList.add("vorlesen-knopf");
    vorlesen.hidden = true;
    const weiter = knopf("Weiter ▶");
    weiter.classList.add("haupt");
    unten.append(zurueck, zaehler, vorlesen, weiter);
    el.append(buehne, unten);

    let aktuell = 0;
    let satzSpans: HTMLElement[] = [];
    let vorleser: Vorleser | null = null;

    const pruefeMehr = () => {
      mehr.hidden = text.scrollTop + text.clientHeight >= text.scrollHeight - 4;
    };
    text.addEventListener("scroll", pruefeMehr, { passive: true });

    const zeigeFolie = (i: number) => {
      aktuell = i;
      const f = folien[i]!;
      // ohne Bild → Text über die volle Breite; Platzhalter nur, wenn ein angegebenes Bild fehlt
      buehne.classList.toggle("ohne-bild", !f.bild);
      if (f.bild) buehne.replaceChildren(bildMitPlatzhalter(f.bild, "gs-bild"), textHuelle);
      else buehne.replaceChildren(textHuelle);
      text.replaceChildren();
      satzSpans = [];
      let s = ersterSatz[i]!;
      for (const absatz of absaetze[i]!) {
        const p = document.createElement("p");
        for (const satz of zerlegeSaetze(absatz)) {
          const span = document.createElement("span");
          span.className = "gs-satz";
          // Silbenfarben (V44); Markierung läuft über den Hintergrund und bleibt sichtbar
          span.append(app.lesetext(satz));
          span.dataset.satz = String(s++);
          satzSpans.push(span);
          p.append(span, " ");
        }
        text.append(p);
      }
      text.scrollTop = 0;
      zurueck.disabled = i === 0;
      weiter.textContent = i === folien.length - 1 ? "Fertig ▶" : "Weiter ▶";
      zaehler.textContent = `${i + 1} / ${folien.length}`;
      requestAnimationFrame(pruefeMehr);
    };

    const markiere = (satzIndex: number) => {
      for (const sp of satzSpans) {
        sp.classList.remove("teil");
        sp.classList.toggle("laeuft", sp.dataset.satz === String(satzIndex));
      }
      text.querySelector<HTMLElement>(".gs-satz.laeuft")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };

    const vorlesenAus = () => {
      for (const sp of satzSpans) sp.classList.remove("laeuft", "teil");
      vorlesen.textContent = "🔊 Vorlesen";
      vorlesen.classList.remove("laeuft");
    };

    // Folie von Hand wechseln → Vorlesen stoppt (V36)
    const blaettere = (ziel: number) => {
      vorleser?.stopp();
      if (ziel >= folien.length) {
        fertig();
        return;
      }
      zeigeFolie(Math.max(0, ziel));
    };
    zurueck.addEventListener("click", () => blaettere(aktuell - 1));
    weiter.addEventListener("click", () => blaettere(aktuell + 1));

    vorlesen.addEventListener("click", () => {
      if (!vorleser) return;
      if (vorleser.laeuft) {
        vorleser.stopp();
        return;
      }
      vorlesen.textContent = "■ Stopp";
      vorlesen.classList.add("laeuft");
      // nur die aktuelle Folie, danach Schluss: das Kind versucht die nächste Seite selbst (V36)
      const erster = ersterSatz[aktuell]!;
      const folienSaetze = saetze.slice(erster, ersterSatz[aktuell + 1] ?? saetze.length).map((s) => s.text);
      vorleser.lies(folienSaetze, 0, (k) => markiere(erster + k), vorlesenAus, {
        // ganz dezent markieren, bis `boundary`-Events den laufenden Satz zeigen
        beiTeil: (von, bis) => {
          for (const sp of satzSpans) {
            const i = Number(sp.dataset.satz) - erster;
            sp.classList.remove("laeuft");
            sp.classList.toggle("teil", i >= von && i < bis);
          }
        },
      });
    });

    // Knopf nur bei langem Text, Einstellung an & deutscher Stimme (V35)
    let weg = false;
    if (app.einstellungen.vorlesen) {
      void deutscheStimme().then((stimme) => {
        if (weg || !stimme) return;
        if (!vorlesenAnbieten(absaetze.flat(), app.einstellungen.vorlesen, true)) return;
        vorleser = new Vorleser(stimme);
        vorlesen.hidden = false;
      });
    }

    const taste = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowRight") blaettere(aktuell + 1);
      else if (ev.key === "ArrowLeft" && aktuell > 0) blaettere(aktuell - 1);
      else return;
      ev.preventDefault();
    };
    window.addEventListener("keydown", taste);
    window.addEventListener("resize", pruefeMehr);

    zeigeFolie(0);
    // Bildschirm verlassen → Vorlesen stoppt (V36)
    return () => {
      weg = true;
      vorleser?.stopp();
      window.removeEventListener("keydown", taste);
      window.removeEventListener("resize", pruefeMehr);
    };
  });
}

function knopf(text: string): HTMLButtonElement {
  const k = document.createElement("button");
  k.type = "button";
  k.className = "knopf";
  k.textContent = text;
  return k;
}
