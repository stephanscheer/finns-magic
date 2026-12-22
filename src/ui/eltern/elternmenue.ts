import { exportiereSpiel, importiereSpiel, loescheSpiel, PLAETZE, platzInfo, type Platz } from "../../engine/speicher";
import { aktuelleKarte } from "../../engine/spiel";
import { markiereGesehen } from "../../engine/welt/sicht";
import { maxLp, maxZp } from "../../regeln/formeln";
import { ton } from "../../ton/ton";
import type { Einstellungen, Schwierigkeit, Spielstand } from "../../typen";
import { TEMPEL } from "../../welt/index";
import type { App } from "../app";
import { zeigeErkundung } from "../erkundung/erkundung";
import { SCHWIERIGKEIT_TEXT, spielzeitText } from "../start/texte";
import { deutscheStimme, vorlesenUmschalten } from "../vorlesen";
import "./elternmenue.css";

/** Eltern-Menü (Zahnrad 3 s): Schwierigkeit, Statistik, Notfall-Heimkehr, Löschen, Schrift, Vorlesen, Effekte, Ton. */
export function zeigeElternMenue(app: App): void {
  if (app.inhalt.querySelector(".eltern-menue")) return;
  app.dialog((el, schliessen) => {
    el.classList.add("eltern-menue");
    const kopf = document.createElement("div");
    kopf.className = "em-kopf";
    const h = document.createElement("h2");
    h.textContent = "Für Eltern";
    kopf.append(h, knopf("✕ Schließen", "", schliessen));
    el.append(kopf);

    const s = app.spiel;
    if (s) el.append(spielTeil(app, s, schliessen));
    el.append(plaetzeTeil(app, schliessen), einstellungenTeil(app));

    const fuss = document.createElement("div");
    fuss.className = "knopfreihe";
    fuss.append(knopf("Fertig", "haupt", schliessen));
    el.append(fuss);

    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      schliessen();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });
}

function spielTeil(app: App, s: Spielstand, schliessen: () => void): HTMLElement {
  const teil = abschnitt(`Laufendes Spiel (Platz ${s.platz})`);

  // V17: wirkt ab der nächsten Begegnung bzw. dem nächsten Rätsel
  teil.append(
    wahl(
      "Schwierigkeit",
      (["leicht", "normal", "schwer"] as Schwierigkeit[]).map((w) => [w, SCHWIERIGKEIT_TEXT[w].name]),
      s.schwierigkeit,
      (w) => {
        s.schwierigkeit = w;
        app.speichern();
      },
    ),
    notiz("Gilt ab dem nächsten Kampf oder Rätsel."),
  );

  const st = s.statistik;
  const tabelle = document.createElement("dl");
  tabelle.className = "em-statistik";
  const zeilen: [string, string][] = [
    ["Spielzeit", spielzeitText(st.spielzeitSek)],
    ["Schritte", String(st.schritte)],
    ["Kämpfe", String(st.kaempfe)],
    ["Siege", String(st.siege)],
    ["Funde", String(st.funde)],
    ["Stufen", s.gruppe.map((h) => `${h.name} ${h.stufe}`).join(" · ")],
  ];
  for (const [k, v] of zeilen) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    tabelle.append(dt, dd);
  }
  teil.append(tabelle);

  teil.append(
    knopf("Notfall: Heilen & Stadt", "em-notfall", () =>
      frage(app, "Gruppe ganz heilen und in die Stadt bringen?", "Heilen & Stadt", "haupt", () => {
        notfallHeimkehr(s);
        app.speichern();
        schliessen();
        zeigeErkundung(app);
        app.hinweis("Die Gruppe ist geheilt und in der Stadt.");
      }),
    ),
    notiz("Hilft, wenn die Gruppe feststeckt. Alle sind gesund und stehen am Tempel."),
  );
  return teil;
}

/** Notfall: LP/ZP voll, Zustände weg, laufender Kampf beendet, Gruppe am Tempel der Stadt. */
function notfallHeimkehr(s: Spielstand): void {
  for (const h of s.gruppe) {
    h.zustaende = [];
    h.lp = maxLp(h);
    h.zp = maxZp(h);
  }
  delete s.kampf;
  s.pos = { ...TEMPEL };
  markiereGesehen(s, aktuelleKarte(s));
}

function plaetzeTeil(app: App, schliessen: () => void): HTMLElement {
  const teil = abschnitt("Spielstände");
  const liste = document.createElement("div");
  liste.className = "em-plaetze";
  const zeichne = () => {
    liste.replaceChildren();
    for (const p of PLAETZE) {
      const info = platzInfo(app.ablage, p);
      const zeile = document.createElement("div");
      zeile.className = "em-platz";
      const text = document.createElement("span");
      text.textContent =
        info === null
          ? `Platz ${p}: leer`
          : "fehler" in info
            ? `Platz ${p}: unlesbar`
            : `Platz ${p}: Stufe ${info.stufe}, ${info.ort}, ${spielzeitText(info.spielzeitSek)}`;
      zeile.append(text);
      const knoepfe = document.createElement("div");
      knoepfe.className = "em-platz-knoepfe";
      if (info !== null && !("fehler" in info)) knoepfe.append(knopf("Sichern", "", () => sichere(p)));
      knoepfe.append(
        knopf("Laden", "", () =>
          info === null
            ? waehleDatei(p)
            : frage(app, `Platz ${p} mit einer Datei überschreiben? Der Stand dort geht verloren.`, "Überschreiben", "gefahr", () => waehleDatei(p)),
        ),
      );
      if (info !== null) {
        knoepfe.append(
          knopf("Löschen", "gefahr", () =>
            frage(app, `Platz ${p} wirklich löschen? Das geht nicht rückgängig.`, "Löschen", "gefahr", () => loesche(p)),
          ),
        );
      }
      zeile.append(knoepfe);
      liste.append(zeile);
    }
  };
  // V79: Spielstand als Datei herunterladen (laufendes Spiel vorher speichern)
  const sichere = (p: Platz) => {
    if (app.spiel?.platz === p) app.speichern();
    const roh = exportiereSpiel(app.ablage, p);
    if (roh === null) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([roh], { type: "application/json" }));
    a.download = `finns-magic-platz${p}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    app.hinweis(`Platz ${p} gesichert.`);
  };
  // V79: Datei wählen → prüfen → in den Platz schreiben; läuft dort gerade das Spiel → zum Start (Weiterspielen lädt den neuen Stand)
  const waehleDatei = (p: Platz) => {
    const eingabe = document.createElement("input");
    eingabe.type = "file";
    eingabe.accept = ".json,application/json";
    eingabe.addEventListener("change", () => {
      const datei = eingabe.files?.[0];
      if (!datei) return;
      void datei.text().then((roh) => {
        const aktiv = app.spiel?.platz === p;
        if (!importiereSpiel(app.ablage, p, roh)) {
          app.hinweis("Diese Datei ist kein Spielstand.");
          return;
        }
        // Start neu zeichnen bzw. laufendes Spiel dieses Platzes verlassen (sonst überschreibt Autosave die Datei)
        if (aktiv || !app.spiel) {
          app.spiel = null;
          schliessen();
          app.nachHause();
        } else zeichne();
        app.hinweis(`Spielstand in Platz ${p} geladen.`);
      });
    });
    eingabe.click();
  };
  // V30: nur dieser Platz; läuft gerade genau dieses Spiel → zurück zum Start
  const loesche = (p: Platz) => {
    loescheSpiel(app.ablage, p);
    if (app.spiel?.platz === p) {
      app.spiel = null;
      schliessen();
      app.nachHause();
      app.hinweis(`Platz ${p} gelöscht.`);
      return;
    }
    zeichne();
    app.hinweis(`Platz ${p} gelöscht.`);
  };
  zeichne();
  teil.append(
    liste,
    notiz("Spielstände liegen nur auf diesem Gerät. „Sichern“ lädt eine Datei herunter; mit „Laden“ kommt sie auf ein anderes Gerät."),
  );
  return teil;
}

function einstellungenTeil(app: App): HTMLElement {
  const e = app.einstellungen;
  const teil = abschnitt("Anzeige & Ton");
  const setze = <K extends keyof Einstellungen>(k: K, v: Einstellungen[K]) => {
    e[k] = v;
    app.einstellungenGeaendert();
  };

  teil.append(
    wahl<Einstellungen["schriftGroesse"]>("Schriftgröße", [["normal", "Normal"], ["gross", "Groß"], ["riesig", "Riesig"]], e.schriftGroesse, (v) => setze("schriftGroesse", v)),
    wahl("Silben farbig (blau/rot)", [[true, "An"], [false, "Aus"]], e.silbenFarben, (v) => setze("silbenFarben", v)),
    wahl("Vorlesen", [[true, "An"], [false, "Aus"]], e.vorlesen, (v) => {
      setze("vorlesen", v);
      // V45: aus → laufendes Vorlesen sofort stoppen, Vorlesen-Knöpfe überall weg
      vorlesenUmschalten(v);
    }),
  );
  // V71: Preis je vorgelesener Folie bzw. Textfenster (Intro vor Spielstart immer gratis)
  teil.append(
    wahl<number>("Vorlesen kostet", [[0, "0 Gold"], [1, "1 Gold"], [2, "2 Gold"], [5, "5 Gold"]], e.vorlesePreis, (v) =>
      setze("vorlesePreis", v),
    ),
  );
  const stimmeHinweis = notiz("");
  stimmeHinweis.hidden = true;
  teil.append(stimmeHinweis);
  void deutscheStimme().then((stimme) => {
    if (stimme) return;
    stimmeHinweis.textContent =
      "Keine deutsche Stimme gefunden. Vorgelesen wird nur, wo eine Erzähler-Aufnahme da ist. " +
      "Android: Einstellungen → Sprachausgabe → Google-Sprachausgabe → Deutsch offline laden. " +
      "Danach das Spiel neu öffnen.";
    stimmeHinweis.classList.add("warnung");
    stimmeHinweis.hidden = false;
  });

  teil.append(
    wahl<Einstellungen["effekte"]>("Effekte", [["voll", "Voll"], ["reduziert", "Reduziert"]], e.effekte, (v) => setze("effekte", v)),
    // V62: Faktor 1 | 0,5 | 0,25 auf Kampf-Animationen & Pausen
    wahl<Einstellungen["kampfTempo"]>(
      "Kampf-Tempo",
      [["normal", "Normal"], ["schnell", "Schnell"], ["blitz", "Blitz"]],
      e.kampfTempo,
      (v) => setze("kampfTempo", v),
    ),
    wahl("Ton", [[true, "An"], [false, "Aus"]], e.ton, (v) => setze("ton", v)),
    // V98: leise Hintergrundmusik
    wahl("Musik", [[true, "An"], [false, "Aus"]], e.musik, (v) => setze("musik", v)),
  );

  const regler = document.createElement("label");
  regler.className = "em-zeile";
  const name = document.createElement("span");
  name.className = "em-name";
  name.textContent = "Lautstärke";
  const r = document.createElement("input");
  r.type = "range";
  r.min = "0";
  r.max = "100";
  r.step = "5";
  r.value = String(Math.round(e.lautstaerke * 100));
  r.className = "em-regler";
  r.addEventListener("input", () => setze("lautstaerke", Number(r.value) / 100));
  // Probe-Geräusch beim Loslassen
  r.addEventListener("change", () => ton.spiele("klick"));
  regler.append(name, r);
  teil.append(regler);

  teil.append(wahl("Tastenhilfe", [[true, "An"], [false, "Aus"]], e.tastenhilfe, (v) => setze("tastenhilfe", v)));
  return teil;
}

// ── Bausteine ────────────────────────────────────────────────────────────

function abschnitt(titel: string): HTMLElement {
  const teil = document.createElement("section");
  teil.className = "em-teil";
  const h = document.createElement("h3");
  h.textContent = titel;
  teil.append(h);
  return teil;
}

function notiz(text: string): HTMLElement {
  const p = document.createElement("p");
  p.className = "em-notiz";
  p.textContent = text;
  return p;
}

/** Umschalter: eine Zeile mit Namen und Knöpfen, gewählter Knopf hervorgehoben. */
function wahl<T>(name: string, optionen: [T, string][], aktuell: T, beiWahl: (v: T) => void): HTMLElement {
  const zeile = document.createElement("div");
  zeile.className = "em-zeile";
  const n = document.createElement("span");
  n.className = "em-name";
  n.textContent = name;
  const gruppe = document.createElement("div");
  gruppe.className = "em-wahl";
  gruppe.setAttribute("role", "group");
  gruppe.setAttribute("aria-label", name);
  const knoepfe = optionen.map(([wert, text]) => {
    const k = knopf(text, "", () => {
      for (const x of knoepfe) x.setAttribute("aria-pressed", String(x === k));
      beiWahl(wert);
    });
    k.setAttribute("aria-pressed", String(wert === aktuell));
    return k;
  });
  gruppe.append(...knoepfe);
  zeile.append(n, gruppe);
  return zeile;
}

/** Rückfrage als zweiter Dialog über dem Eltern-Menü. */
function frage(app: App, text: string, ja: string, jaKlasse: string, beiJa: () => void): void {
  app.dialog((el, schliessen) => {
    el.classList.add("em-frage");
    const p = document.createElement("p");
    p.textContent = text;
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe";
    reihe.append(
      knopf("Abbrechen", "", schliessen),
      knopf(ja, jaKlasse, () => {
        schliessen();
        beiJa();
      }),
    );
    el.append(p, reihe);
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
