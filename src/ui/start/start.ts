import { neuesSpiel } from "../../engine/spiel";
import { ladeSpiel, PLAETZE, platzInfo, type Platz } from "../../engine/speicher";
import type { Schwierigkeit } from "../../typen";
import { INTRO } from "../../welt/index";
import type { App } from "../app";
import { zeigeErkundung } from "../erkundung/erkundung";
import { bildMitPlatzhalter } from "../geschichte/bild";
import { zeigeGeschichte } from "../geschichte/geschichte";
import { HELDEN_VORSTELLUNG, SCHWIERIGKEIT_TEXT, spielzeitText } from "./texte";
import "./start.css";

/** Startbildschirm: 3 Plätze, Weiterspielen | Neues Spiel (Schwierigkeit → Helden-Vorstellung → Intro → Erkundung), Eltern-Link, Speicher-Hinweis. */
export function zeigeStart(app: App): void {
  app.spiel = null;
  app.zeige(
    "Finns Magic",
    (el) => {
      el.classList.add("start");
      const kopf = document.createElement("div");
      kopf.className = "st-kopf";
      const titel = document.createElement("h1");
      titel.className = "st-name";
      titel.textContent = "Finns Magic";
      kopf.append(bildMitPlatzhalter("titel", "st-titelbild"), titel);
      el.append(kopf);

      if (!app.ablageOk) {
        const h = document.createElement("p");
        h.className = "st-warnung";
        h.setAttribute("role", "alert");
        h.textContent = "Speichern ist auf diesem Gerät gesperrt. Du kannst spielen, aber nichts wird gespeichert.";
        el.append(h);
      }

      const plaetze = document.createElement("div");
      plaetze.className = "st-plaetze";
      for (const p of PLAETZE) plaetze.append(platzKarte(app, p));
      el.append(plaetze);

      const fuss = document.createElement("div");
      fuss.className = "st-fuss";
      const link = document.createElement("a");
      link.href = "eltern.html";
      link.className = "st-eltern";
      link.textContent = "Für Eltern: Anleitung";
      fuss.append(link);
      el.append(fuss);
    },
    { start: true },
  );
}

function platzKarte(app: App, platz: Platz): HTMLElement {
  const info = platzInfo(app.ablage, platz);
  const karte = document.createElement("section");
  karte.className = "st-platz";
  const kopf = document.createElement("h2");
  kopf.textContent = `Platz ${platz}`;
  karte.append(kopf);

  const gruppe = document.createElement("div");
  gruppe.className = "st-gruppe";
  if (info && !("fehler" in info)) {
    for (const h of HELDEN_VORSTELLUNG) gruppe.append(bildMitPlatzhalter(`portraet-${h.id}`, "st-mini", h.name));
  } else gruppe.classList.add("leer");
  karte.append(gruppe);

  const text = document.createElement("p");
  text.className = "st-info";
  const knoepfe = document.createElement("div");
  knoepfe.className = "st-knoepfe";

  if (info === null) {
    text.textContent = "Noch leer";
    knoepfe.append(knopf("Neues Spiel", "haupt", () => waehleSchwierigkeit(app, platz)));
  } else if ("fehler" in info) {
    // V12: unlesbar → Hinweis + Neu-Option, kein Absturz
    text.textContent = "Spielstand unlesbar";
    text.classList.add("fehler");
    knoepfe.append(knopf("Neu beginnen", "", () => fragUeberschreiben(app, platz)));
  } else {
    text.textContent = `${info.beendet ? "★ Geschafft · " : ""}Stufe ${info.stufe} · ${info.ort} · ${spielzeitText(info.spielzeitSek)}`;
    knoepfe.append(
      knopf("Weiterspielen", "haupt", () => weiterspielen(app, platz)),
      knopf("Neues Spiel", "", () => fragUeberschreiben(app, platz)),
    );
  }
  karte.append(text, knoepfe);
  return karte;
}

/** Vorhandenen Platz nur nach Rückfrage überschreiben. */
function fragUeberschreiben(app: App, platz: Platz): void {
  app.dialog((el, schliessen) => {
    el.classList.add("st-frage");
    const t = document.createElement("p");
    t.textContent = `Platz ${platz} neu beginnen? Der alte Spielstand geht verloren.`;
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe";
    reihe.append(
      knopf("Abbrechen", "", schliessen),
      knopf("Neu beginnen", "gefahr", () => {
        schliessen();
        waehleSchwierigkeit(app, platz);
      }),
    );
    el.append(t, reihe);
  });
}

function weiterspielen(app: App, platz: Platz): void {
  const l = ladeSpiel(app.ablage, platz);
  if (!l || "fehler" in l) {
    app.hinweis("Spielstand unlesbar.");
    zeigeStart(app);
    return;
  }
  app.spiel = l.stand;
  // V11: läuft `spiel.kampf`, startet zeigeErkundung den Kampf ab Kampfstart neu (inkl. Nach-Kampf-Logik)
  zeigeErkundung(app);
}

function waehleSchwierigkeit(app: App, platz: Platz): void {
  app.zeige("Neues Spiel", (el) => {
    el.classList.add("st-auswahl");
    const frage = document.createElement("h2");
    frage.textContent = "Wie schwer soll es sein?";
    const liste = document.createElement("div");
    liste.className = "st-stufen";
    for (const s of ["leicht", "normal", "schwer"] as const) {
      const k = document.createElement("button");
      k.type = "button";
      k.className = `knopf st-stufe st-${s}`;
      const name = document.createElement("strong");
      name.textContent = SCHWIERIGKEIT_TEXT[s].name;
      const satz = document.createElement("span");
      satz.textContent = SCHWIERIGKEIT_TEXT[s].satz;
      k.append(name, satz);
      k.addEventListener("click", () => zeigeHelden(app, platz, s));
      liste.append(k);
    }
    el.append(frage, liste);
  });
}

function zeigeHelden(app: App, platz: Platz, schwierigkeit: Schwierigkeit): void {
  app.zeige("Deine Helden", (el) => {
    el.classList.add("st-helden");
    const liste = document.createElement("div");
    liste.className = "st-heldenliste";
    for (const h of HELDEN_VORSTELLUNG) {
      const karte = document.createElement("article");
      karte.className = "st-held";
      const name = document.createElement("h3");
      name.textContent = h.name;
      const klasse = document.createElement("div");
      klasse.className = "st-klasse";
      klasse.textContent = h.klasse;
      const satz = document.createElement("p");
      satz.textContent = h.satz;
      karte.append(bildMitPlatzhalter(`portraet-${h.id}`, "st-portraet", h.name), name, klasse, satz);
      liste.append(karte);
    }
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe st-heldenknoepfe";
    reihe.append(
      knopf("◀ Zurück", "", () => waehleSchwierigkeit(app, platz)),
      knopf("Los geht's ▶", "haupt gross", () =>
        zeigeGeschichte(app, "Wie alles begann", INTRO, () => {
          const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
          app.spiel = neuesSpiel(platz, schwierigkeit, seed);
          app.speichern();
          zeigeErkundung(app);
        }),
      ),
    );
    el.append(liste, reihe);
  });
}

function knopf(text: string, klassen: string, klick: () => void): HTMLButtonElement {
  const k = document.createElement("button");
  k.type = "button";
  k.className = `knopf ${klassen}`.trim();
  k.textContent = text;
  k.addEventListener("click", klick);
  return k;
}
