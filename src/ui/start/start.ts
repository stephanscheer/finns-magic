import { neuesSpiel } from "../../engine/spiel";
import { ladeSpiel, PLAETZE, platzInfo, type Platz } from "../../engine/speicher";
import { ausGebaeude } from "../../engine/welt/bewegung";
import { ton } from "../../ton/ton";
import type { HeldId, Schwierigkeit } from "../../typen";
import { INTRO } from "../../welt/index";
import type { App } from "../app";
import { zeigeErkundung } from "../erkundung/erkundung";
import { bildMitPlatzhalter } from "../geschichte/bild";
import { zeigeGeschichte } from "../geschichte/geschichte";
import { bereinigeNamenEingabe, NAME_MAX_ZEICHEN, pruefeHeldName } from "./namen";
import { HELDEN_VORSTELLUNG, SCHWIERIGKEIT_TEXT, spielzeitText } from "./texte";
import "./start.css";

/** Startbildschirm: 3 Plätze, Weiterspielen | Neues Spiel (Schwierigkeit → Helden-Vorstellung → Intro → Erkundung), Eltern-Link, Speicher-Hinweis. */
export function zeigeStart(app: App): void {
  app.spiel = null;
  // V98: freundliche Stadtmusik auf dem Startbildschirm
  ton.stimmung("stadt");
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
    for (const h of HELDEN_VORSTELLUNG) gruppe.append(bildMitPlatzhalter(`portraet-${h.id}`, "st-mini", h.klasse));
  } else gruppe.classList.add("leer");
  karte.append(gruppe);

  const text = document.createElement("p");
  text.className = "st-info";
  const knoepfe = document.createElement("div");
  knoepfe.className = "st-knoepfe";

  if (info === null) {
    text.textContent = "Noch leer";
    knoepfe.append(knopf("Neues Spiel", "haupt", () => neuesSpielBeginnen(app, platz)));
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
        neuesSpielBeginnen(app, platz);
      }),
    );
    el.append(t, reihe);
  });
}

/** Neues Spiel startet immer mit den Standardnamen (V56). */
function neuesSpielBeginnen(app: App, platz: Platz): void {
  app.vorlaeufigeNamen = {};
  waehleSchwierigkeit(app, platz);
}

function weiterspielen(app: App, platz: Platz): void {
  const l = ladeSpiel(app.ablage, platz);
  if (!l || "fehler" in l) {
    app.hinweis("Spielstand unlesbar.");
    zeigeStart(app);
    return;
  }
  app.spiel = l.stand;
  // V94: im Gebäude gespeichert (Laden, Gasthaus, Turmduell) → vor der Tür weiter, Blick auf die Straße
  if (!l.stand.kampf) ausGebaeude(l.stand);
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
    const hinweis = document.createElement("p");
    hinweis.className = "st-namenhinweis";
    hinweis.textContent = "Tippe auf einen Namen, um ihn zu ändern.";
    el.append(hinweis);
    for (const h of HELDEN_VORSTELLUNG) {
      const karte = document.createElement("article");
      karte.className = "st-held";
      const klasse = document.createElement("div");
      klasse.className = "st-klasse";
      klasse.textContent = h.klasse;
      const satz = document.createElement("p");
      const zeigeSatz = () => satz.replaceChildren(app.lesetext(h.satz));
      zeigeSatz();
      karte.append(
        bildMitPlatzhalter(`portraet-${h.id}`, "st-portraet", h.klasse),
        namensFeld(app, h.id, zeigeSatz),
        klasse,
        satz,
      );
      liste.append(karte);
    }
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe st-heldenknoepfe";
    reihe.append(
      knopf("Zurück", "pfeil-zurueck", () => waehleSchwierigkeit(app, platz)),
      knopf("Los geht's", "haupt gross pfeil-vor", () =>
        zeigeGeschichte(app, "Wie alles begann", INTRO, () => {
          const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
          const s = neuesSpiel(platz, schwierigkeit, seed);
          // eigene Namen aus der Vorstellung übernehmen (V56)
          for (const h of s.gruppe) h.name = app.vorlaeufigeNamen[h.id] ?? h.name;
          app.vorlaeufigeNamen = {};
          app.spiel = s;
          app.speichern();
          zeigeErkundung(app);
        }),
      ),
    );
    el.append(liste, reihe);
  });
}

/**
 * Name eines Helden: antippen → Textfeld (Bildschirmtastatur), freiwillig. Fertig/Enter/Wegtippen übernimmt,
 * Esc bricht ab; leer oder ungültig → Standardname (V56).
 */
function namensFeld(app: App, id: HeldId, geaendert: () => void): HTMLElement {
  const huelle = document.createElement("div");
  huelle.className = "st-name-huelle";
  const knopfEl = document.createElement("button");
  knopfEl.type = "button";
  knopfEl.className = "st-heldname";
  const zeigeName = () => {
    const name = document.createElement("span");
    name.textContent = app.heldName(id);
    knopfEl.setAttribute("aria-label", `${app.heldName(id)}: Namen ändern`);
    const stift = document.createElement("span");
    stift.className = "st-stift";
    stift.setAttribute("aria-hidden", "true");
    stift.textContent = "✎";
    knopfEl.replaceChildren(name, stift);
  };
  zeigeName();

  knopfEl.addEventListener("click", () => {
    const feld = document.createElement("input");
    feld.type = "text";
    feld.className = "st-namensfeld";
    feld.value = app.heldName(id);
    feld.maxLength = NAME_MAX_ZEICHEN;
    feld.autocomplete = "off";
    feld.spellcheck = false;
    feld.setAttribute("autocapitalize", "words");
    feld.setAttribute("enterkeyhint", "done");
    feld.setAttribute("aria-label", "Name des Helden");
    let fertig = false;
    const schliesse = (uebernehmen: boolean) => {
      if (fertig) return;
      fertig = true;
      if (uebernehmen) {
        const n = pruefeHeldName(feld.value);
        if (n) app.vorlaeufigeNamen[id] = n;
        else delete app.vorlaeufigeNamen[id];
        geaendert();
      }
      zeigeName();
      feld.replaceWith(knopfEl);
    };
    feld.addEventListener("input", () => {
      const sauber = bereinigeNamenEingabe(feld.value);
      if (sauber !== feld.value) feld.value = sauber;
    });
    feld.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") schliesse(true);
      else if (ev.key === "Escape") schliesse(false);
      else return;
      ev.preventDefault();
      ev.stopPropagation();
    });
    feld.addEventListener("blur", () => schliesse(true));
    knopfEl.replaceWith(feld);
    feld.focus();
    feld.select();
  });
  huelle.append(knopfEl);
  return huelle;
}

function knopf(text: string, klassen: string, klick: () => void): HTMLButtonElement {
  const k = document.createElement("button");
  k.type = "button";
  k.className = `knopf ${klassen}`.trim();
  k.textContent = text;
  k.addEventListener("click", klick);
  return k;
}
