import type { Folge, KampfStart, Meldung, Richtung } from "../../typen";
import type { App } from "../app";
import { objektRechteck } from "../../ansicht/renderer";
import { erzeugeSichtfenster } from "../../ansicht/sichtfenster";
import { arenaKampf } from "../../engine/arena";
import { istNacht, tagVon, uhrzeit } from "../../engine/zeit";
import { aktuelleKarte, gruppeBesiegt, gruppeImTempel } from "../../engine/spiel";
import { ausGebaeude, bewege, schrittZurueck, type Bewegung, type LetzterSchritt, type Schrittergebnis } from "../../engine/welt/bewegung";
import {
  beantworte, beginneSchonzeit, nimmTreppe, hinweisVorne, personDa, raetselFalsch, raetselGeloest, raetselHinfort, raste, RAST_PROVIANT, tippeObjekt, untersuche,
} from "../../engine/welt/ereignisse";
import { personBei, personBild } from "../../engine/welt/bedingung";
import { pruefeFalle, schlossLage, versuche, type Verschluss } from "../../engine/welt/schloss";
import { istSchmuck, markiereGesehen, sichtbareZellen, sichtfeld } from "../../engine/welt/sicht";
import { istDraussen, ortsName } from "../../engine/welt/aussen";
import { ton } from "../../ton/ton";
import { zeigeEnde } from "../ende/ende";
import { zeigeFund } from "../fund/fund";
import { zeigeGeschichte } from "../geschichte/geschichte";
import { zeigeHeldBogen } from "../held/heldbogen";
import { zeigeKampf } from "../kampf/kampf";
import { zeigeAuftraege } from "../auftraege/auftraege";
import { auftragsStatus } from "../auftraege/status";
import { ARENA_KAEMPFE, ARENA_TEXTE } from "../../welt/arena";
import { AUFTRAEGE } from "../../welt/auftraege";
import { zeigeAutomap } from "../karte/automap";
import { karteSvg } from "../karte/karte-svg";
import { portraetLeiste } from "../portraets";
import { zeigeRaetsel } from "../raetsel/raetsel";
import { merkeRaetselOffen } from "../../engine/raetsel";
import { kannHandeln } from "../../regeln/formeln";
import { zeigeArena } from "../stadt/arena";
import { zeigeGebaeude } from "../stadt/gebaeude";
import { zeigeHaus } from "../stadt/haus";
import { vorlesenKnopf, zerlegeSaetze } from "../vorlesen";
import { zeigeZauberErkundung } from "../zauber/zaubermenue";
import "./erkundung.css";

/** Noch abzuarbeitende Folgen (überlebt Bildschirmwechsel zu Kampf, Laden, Rätsel …). */
let warteschlange: Folge[] = [];
/** Letzter Schritt (Ereignis-Zelle ← vorige Zelle): Laden verlassen, Rätsel ungelöst, Flucht → dorthin zurück. */
let letzterSchritt: LetzterSchritt | null = null;
/**
 * V139: Die Gruppe ist gerade in einem Wohnhaus – nach einer Geschichte, einem Fund o. Ä. kehrt die Ansicht ins Haus
 * zurück (statt auf die Straße) und das Gespräch geht dort weiter; `sofort` = Person spricht von selbst.
 */
let imHaus: ((sofort: boolean) => void) | null = null;

const RICHTUNG_NAME: Record<Richtung, string> = { N: "Norden", O: "Osten", S: "Süden", W: "Westen" };
const MELDUNG_MS = 6000;
/** Minikarte: 7×7 Zellen um die Gruppe */
const MINI_UMKREIS = 3;

function knopf(text: string, klasse = ""): HTMLButtonElement {
  const k = document.createElement("button");
  k.type = "button";
  k.className = `knopf ${klasse}`.trim();
  k.textContent = text;
  return k;
}

/** Gruppe einen Schritt zurück auf die vorige Zelle – nur wenn sie noch auf der Ereignis-Zelle steht (V43: im Kampf gegangen → bleiben). */
function zurueckSchritt(app: App): void {
  schrittZurueck(app.spiel!, letzterSchritt);
  letzterSchritt = null;
}

/** Ganze Gruppe besiegt → Tempel (V15), Meldungen als Textfenster. */
function niederlage(app: App): void {
  const meldungen = gruppeImTempel(app.spiel!);
  warteschlange = [{ art: "text", text: meldungen.map((m) => m.text) }];
  letzterSchritt = null;
  app.speichern();
  zeigeErkundung(app);
}

function starteKampf(app: App, kampf: KampfStart): void {
  const s = app.spiel!;
  // Reload im Kampf → identischer Ablauf ab Kampfstart (V11)
  s.rng = kampf.rng;
  zeigeKampf(app, kampf, (ergebnis) => {
    // V55: nach jedem Kampf-Ende (Sieg, Flucht, Niederlage) Schonzeit
    beginneSchonzeit(s);
    // V83: Arena – kein Tempel, Gruppe bleibt im Hof; Runa sagt etwas dazu
    if (kampf.arena !== undefined) {
      const meister = ergebnis === "sieg" && kampf.arena === ARENA_KAEMPFE.length - 1;
      warteschlange = [{ art: "text", text: ARENA_TEXTE[meister ? "meister" : ergebnis] }];
      letzterSchritt = null;
      app.speichern();
      zeigeErkundung(app);
      return;
    }
    if (ergebnis === "niederlage") {
      niederlage(app);
      return;
    }
    if (ergebnis === "flucht") {
      warteschlange = [];
      zurueckSchritt(app);
    }
    app.speichern();
    zeigeErkundung(app);
  });
}

/**
 * Textfenster; ab 40 Wörtern mit Vorlesen (V35). Mit `frage` (V78, V120): Knopf-Texte [ja, nein] → zwei Knöpfe,
 * `dann(ja)`; Esc = nein, Enter/Leertaste = ja
 */
function textDialog(app: App, text: string[], dann: (ja: boolean) => void, frage?: readonly [string, string]): void {
  app.dialog((d, schliessen) => {
    d.classList.add("erk-dialog");
    const inhalt = document.createElement("div");
    inhalt.className = "erk-dialog-text";
    const satzEls: HTMLElement[] = [];
    // V56: Namens-Platzhalter vorab ersetzen → Anzeige, Vorlesen & Wörterzahl nutzen die echten Namen
    const absaetze = text.map((a) => app.namen(a));
    for (const absatz of absaetze) {
      const p = document.createElement("p");
      for (const satz of zerlegeSaetze(absatz)) {
        const span = document.createElement("span");
        span.className = "erk-satz";
        // Lesetext mit Silbenfarben, falls eingeschaltet (V44); textContent bleibt der Satz
        span.append(app.lesetext(satz));
        satzEls.push(span);
        p.append(span, " ");
      }
      inhalt.append(p);
    }
    const weiter = knopf(frage?.[0] ?? "Weiter", "haupt");
    const nein = frage ? knopf(frage[1]) : null;
    const reihe = document.createElement("div");
    reihe.className = "knopfreihe";
    d.append(inhalt, reihe);

    /** Laufender Satz (boundary-Events) – löscht die dezente Teil-Markierung */
    const markiere = (i: number | null) =>
      satzEls.forEach((el, j) => {
        el.classList.remove("teil");
        el.classList.toggle("laeuft", j === i);
      });
    /** Ohne boundary-Events: gelesener Teil (Sätze von … bis−1) dezent markiert (V36) */
    const markiereTeil = (von: number, bis: number) =>
      satzEls.forEach((el, j) => {
        el.classList.remove("laeuft");
        el.classList.toggle("teil", j >= von && j < bis);
      });
    // Gemeinsamer Vorlesen-Knopf: ≥ 40 Wörter (V35), Vorlesen an (V45), Preis (V71), Erzähler-Audio (V70)
    const vk = vorlesenKnopf(app, {
      ganzerText: absaetze,
      absaetze: () => absaetze,
      saetze: () => satzEls.map((el) => el.textContent ?? ""),
      beiSatz: (i) => markiere(i),
      beiTeil: markiereTeil,
      ende: () => markiere(null),
    });
    reihe.append(vk.knopf, ...(nein ? [nein] : []), weiter);
    vk.aktualisiere();

    let fertig = false;
    const los = (ja: boolean) => {
      if (fertig) return;
      fertig = true;
      schliessen();
      dann(ja);
    };
    weiter.addEventListener("click", () => los(true));
    nein?.addEventListener("click", () => los(false));
    const taste = (ev: KeyboardEvent) => {
      // Esc = „Jetzt nicht“ bei einer Frage; Enter/Leertaste lösen den fokussierten Knopf aus (Standard: Ja)
      if (ev.key === "Escape") {
        ev.preventDefault();
        los(!frage);
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        los(!(frage && document.activeElement === nein));
      }
    };
    window.addEventListener("keydown", taste);
    weiter.focus({ preventScroll: true });
    return () => {
      vk.stopp();
      window.removeEventListener("keydown", taste);
    };
  });
}

/** Hauptbildschirm: Sichtfenster, Steuerkreuz, Tastatur, Porträts, Aktionen. Erwartet app.spiel ≠ null. */
export function zeigeErkundung(app: App): void {
  const s = app.spiel!;
  if (s.kampf) {
    starteKampf(app, s.kampf);
    return;
  }
  // V139: wer neu in die Erkundung kommt, ist nicht mehr im Haus (nach dem Laden eines Stands vor die Tür, V94)
  imHaus = null;
  ausGebaeude(s);
  app.zeige(ortsName(aktuelleKarte(s), s.pos.x, s.pos.y), (el) => {
    el.classList.add("erkundung");
    el.classList.toggle("tastenhilfe", app.einstellungen.tastenhilfe);

    // ── Aufbau ──────────────────────────────────────────────────────
    const sf = erzeugeSichtfenster();
    const sichtBox = document.createElement("div");
    sichtBox.className = "erk-sicht";
    const meldungEl = document.createElement("div");
    meldungEl.className = "erk-meldung";
    meldungEl.setAttribute("aria-live", "polite");
    sichtBox.append(sf.el, meldungEl);

    // Minikarte (V42): quer oben in der Steuerspalte, hoch/niedrig als Einblendung in der Sicht; antippen → Automap
    const miniKnopf = (klasse: string) => {
      const k = document.createElement("button");
      k.type = "button";
      k.className = `erk-mini ${klasse}`;
      k.setAttribute("aria-label", "Karte öffnen");
      k.addEventListener("click", () => {
        k.blur();
        karteZeigen();
      });
      return k;
    };
    const miniSteuer = miniKnopf("erk-mini-steuer");
    const miniSicht = miniKnopf("erk-mini-sicht");
    sf.el.append(miniSicht);

    const steuer = document.createElement("div");
    steuer.className = "erk-steuer";
    const kopf = document.createElement("div");
    kopf.className = "erk-kopf";
    const kompass = document.createElement("div");
    kompass.className = "erk-kompass";
    const status = document.createElement("div");
    status.className = "erk-status";
    kopf.append(kompass, status);

    const steuerKnopf = (zeichen: string, name: string, taste: string, klasse: string, tun: () => void) => {
      const k = document.createElement("button");
      k.type = "button";
      k.className = `knopf ${klasse}`;
      k.setAttribute("aria-label", name);
      k.innerHTML = `<span class="zeichen" aria-hidden="true">${zeichen}</span><span class="taste" aria-hidden="true">${taste}</span>`;
      k.addEventListener("click", () => {
        k.blur();
        tun();
      });
      return k;
    };
    const kreuz = document.createElement("div");
    kreuz.className = "erk-kreuz";
    kreuz.append(
      steuerKnopf("↶", "Nach links drehen", "←", "kreuz", () => gehe("links")),
      steuerKnopf("↑", "Vorwärts", "W", "kreuz", () => gehe("vor")),
      steuerKnopf("↷", "Nach rechts drehen", "→", "kreuz", () => gehe("rechts")),
      steuerKnopf("←", "Schritt nach links", "A", "kreuz", () => gehe("seitLinks")),
      steuerKnopf("↓", "Zurück", "S", "kreuz", () => gehe("zurueck")),
      steuerKnopf("→", "Schritt nach rechts", "D", "kreuz", () => gehe("seitRechts")),
    );

    const aktionKnopf = (zeichen: string, wort: string, taste: string, tun: () => void) => {
      const k = steuerKnopf(zeichen, wort, taste, "aktion", tun);
      const w = document.createElement("span");
      w.className = "wort";
      w.textContent = wort;
      k.insertBefore(w, k.lastChild);
      return k;
    };
    const aktionen = document.createElement("div");
    aktionen.className = "erk-aktionen";
    // V60: Auftragsliste; Punkt am Knopf, wenn ein Auftrags-Gegenstand abgegeben werden kann
    const auftraegeKnopf = aktionKnopf("📜", "Aufträge", "Q", () => auftraegeZeigen());
    auftraegeKnopf.classList.add("erk-auftraege");
    const auftragPunkt = document.createElement("span");
    auftragPunkt.className = "erk-punkt";
    auftragPunkt.hidden = true;
    auftraegeKnopf.append(auftragPunkt);
    // V47: steht eine Person auf/vor der Zelle, heißt ✋ „Ansprechen“
    const untersuchenKnopf = aktionKnopf("✋", "Untersuchen", "␣", () => untersuchen());
    const untersuchenWort = untersuchenKnopf.querySelector<HTMLElement>(".wort")!;
    aktionen.append(
      untersuchenKnopf,
      aktionKnopf("🗺️", "Karte", "M", () => karteZeigen()),
      aktionKnopf("✨", "Zaubern", "C", () => zaubern()),
      aktionKnopf("⛺", "Rast", "R", () => rastFragen()),
      auftraegeKnopf,
    );
    // Kompass & Vorräte oben, dann Minikarte, Steuerkreuz, Aktionen (Stephan)
    steuer.append(kopf, miniSteuer, kreuz, aktionen);

    const portraets = portraetLeiste(app);
    portraets.el.classList.add("erk-portraets");
    el.append(sichtBox, steuer, portraets.el);

    // ── Anzeige ─────────────────────────────────────────────────────
    let meldungTimer = 0;
    const zeigeMeldungen = (texte: string[]) => {
      window.clearTimeout(meldungTimer);
      meldungEl.replaceChildren(
        ...texte.slice(-3).map((t) => {
          const p = document.createElement("p");
          p.textContent = app.namen(t);
          return p;
        }),
      );
      meldungEl.classList.toggle("sichtbar", texte.length > 0);
      if (texte.length) meldungTimer = window.setTimeout(() => meldungEl.classList.remove("sichtbar"), MELDUNG_MS);
    };

    const aktualisiere = () => {
      const k = aktuelleKarte(s);
      markiereGesehen(s, k);
      // V98: Musik je Ort – Stadt (nachts ruhiger), V101 draußen Wiese, Keller & Mine, Kristallhalle tiefer
      const tag = istDraussen(k) ? "wiese" : "stadt";
      ton.stimmung(k.def.ebene === 0 ? (istNacht(s) ? "nacht" : tag) : k.def.ebene >= 3 ? "tief" : "dungeon");
      sf.renderer.zeichne(sichtfeld(s, k));
      // V139: im Wohnhaus bleibt der Hausname oben stehen
      if (el.isConnected) app.setzeTitel(ortsName(k, s.pos.x, s.pos.y));
      kompass.innerHTML = `<span class="erk-kompass-pfeil" aria-hidden="true">▲</span><b>${s.pos.blick}</b>`;
      kompass.setAttribute("aria-label", `Blick nach ${RICHTUNG_NAME[s.pos.blick]}`);
      // V86: Spieltag & Uhrzeit (Himmel & Szene dunkelt der Renderer je nach Uhrzeit)
      const nacht = istNacht(s);
      status.innerHTML =
        `<span class="erk-uhr" title="Tag & Uhrzeit">${nacht ? "🌙" : "☀️"} Tag ${tagVon(s)} · ${uhrzeit(s)}</span>` +
        `<span title="Gold">💰 ${s.gold}</span><span title="Edelsteine">💎 ${s.edelsteine}</span>` +
        `<span title="Proviant">🍞 ${s.proviant}</span>${s.licht > 0 ? `<span title="Licht">☀ ${s.licht}</span>` : ""}`;
      portraets.aktualisiere();
      const wort = personDa(s) ? "Ansprechen" : "Untersuchen";
      untersuchenWort.textContent = wort;
      untersuchenKnopf.setAttribute("aria-label", wort);
      const abgabe = AUFTRAEGE.some((a) => auftragsStatus(s, a) === "gefunden");
      auftragPunkt.hidden = !abgabe;
      auftraegeKnopf.setAttribute("aria-label", abgabe ? "Aufträge – etwas abzugeben" : "Aufträge");
      const mini = karteSvg(s, k, MINI_UMKREIS);
      miniSteuer.innerHTML = mini;
      miniSicht.innerHTML = mini;
    };

    /** Ein Dialog liegt über der Erkundung oder der Bildschirm ist weg → keine Eingaben. */
    const gesperrt = () => !el.isConnected || !!app.inhalt.querySelector(".dialog-huelle");

    /** Externen Bildschirm/Dialog aufrufen; danach Erkundung fortsetzen bzw. neu aufbauen. */
    const extern = (start: (fertig: () => void) => void) => {
      start(() => {
        if (el.isConnected) {
          aktualisiere();
          weiter();
        } else if (imHaus) {
          // V139: zurück ins Wohnhaus, dort geht das Gespräch weiter
          imHaus(false);
          weiter();
        } else {
          zeigeErkundung(app);
        }
      });
    };

    // ── Folgen abarbeiten ───────────────────────────────────────────
    const weiter = (): void => {
      const f = warteschlange.shift();
      if (!f) return;
      switch (f.art) {
        case "text":
          textDialog(app, f.text, weiter);
          return;
        case "frage":
          textDialog(app, f.text, (ja) => verarbeite(beantworte(s, f.zelle, f.index, ja)), ["Ja, wir helfen!", "Jetzt nicht"]);
          return;
        case "treppe":
          textDialog(app, [f.frage], (ja) => (ja ? verarbeite(nimmTreppe(s, f.zelle, f.index)) : weiter()), [f.knopf, "Bleiben"]);
          return;
        case "geschichte":
          extern((fertig) => zeigeGeschichte(app, ortsName(aktuelleKarte(s), s.pos.x, s.pos.y), f.folien, fertig));
          return;
        case "kampf":
          starteKampf(app, f.kampf);
          return;
        case "arena":
          zeigeArena(app, f.text, (nr) => {
            if (nr === null) return weiter();
            warteschlange = [];
            starteKampf(app, arenaKampf(s, nr));
          });
          return;
        case "fund":
          extern((fertig) => zeigeFund(app, f.fund, fertig));
          return;
        case "truhe":
          schlossDialog({ art: "truhe", zelle: f.zelle, index: f.index });
          return;
        case "tuerZu":
          schlossDialog({ art: "tuer", zelle: f.zelle, index: f.index });
          return;
        case "laden":
          extern((fertig) =>
            zeigeGebaeude(app, f.gebaeude, () => {
              // V94: vor die Tür, Blick auf die Straße
              ausGebaeude(s);
              letzterSchritt = null;
              app.speichern();
              fertig();
            }),
          );
          return;
        case "haus": {
          // V139: Wohnhaus – Innenbild mit der Person, sie spricht sofort; hinaus wie aus einem Laden
          const k = aktuelleKarte(s);
          const e = k.ereignisse[f.zelle]![f.index]!;
          if (e.art !== "haus") throw new Error(`kein Haus bei ${f.zelle}#${f.index}`);
          const [x, y] = f.zelle.split(",").map(Number) as [number, number];
          const sprechen = () => {
            if (!app.dialogOffen) verarbeite(untersuche(s));
          };
          const hinaus = () => {
            imHaus = null;
            warteschlange = [];
            ausGebaeude(s);
            letzterSchritt = null;
            app.speichern();
            zeigeErkundung(app);
          };
          // Person & Bild jedes Mal neu (nach dem Auftrag z. B. anderes Bild, nach dem Abschied niemand da)
          imHaus = (sofort) => {
            const npc = personBei(s, k, x, y) ?? undefined;
            zeigeHaus(app, { name: e.name, innen: e.innen, npc, bild: npc ? personBild(s, k, x, y) : undefined }, sprechen, hinaus, sofort);
          };
          imHaus(true);
          return;
        }
        case "raetsel": {
          const e = aktuelleKarte(s).ereignisse[f.zelle]![f.index]!;
          if (e.art !== "raetsel") throw new Error(`kein Rätsel bei ${f.zelle}#${f.index}`);
          const hinfort = raetselHinfort(aktuelleKarte(s), e);
          extern((fertig) =>
            zeigeRaetsel(
              app,
              e.raetsel,
              (ergebnis) => {
                // ungelöst: Gruppe bleibt stehen – Rätselstein per ✋/Antippen, Tor-Rätsel am Tor erneut (V57)
                if (ergebnis === "geloest") {
                  // V97: Erfahrung fürs Lösen, danach der Fund
                  const { fund, meldungen } = raetselGeloest(s, f.zelle, f.index);
                  if (fund) warteschlange.unshift({ art: "fund", fund });
                  warteschlange.unshift({ art: "text", text: ["Rätsel gelöst!", ...meldungen.map((m) => m.text)] });
                  if (meldungen.some((m) => m.ton === "stufe")) ton.spiele("stufe");
                } else {
                  // V142: offen → das Gasthaus kennt einen Tipp dazu
                  merkeRaetselOffen(s, e.raetsel);
                  if (ergebnis === "falsch") {
                    // V91: HINFORT an den Anfang der Ebene
                    warteschlange.unshift(...raetselFalsch(s, f.zelle, f.index));
                    ton.spiele("zauber-heimweg");
                  }
                }
                app.speichern();
                fertig();
              },
              hinfort,
            ),
          );
          return;
        }
        case "ende":
          warteschlange = [];
          zeigeEnde(app, f.heimkehr);
          return;
      }
    };

    /** Meldungen & Geräusche zeigen, Autosave (V11), Folgen einreihen. */
    const verarbeite = (r: Schrittergebnis, hinweis = false, vorher: string[] = []) => {
      const geraeusche = new Set(r.meldungen.flatMap((m: Meldung) => (m.ton ? [m.ton] : [])));
      for (const g of geraeusche) ton.spiele(g);
      const texte = [...vorher, ...r.meldungen.map((m) => m.text).filter((t) => t)];
      if (hinweis && !texte.length && !r.folgen.length) {
        const h = hinweisVorne(s);
        if (h) texte.push(h);
      }
      zeigeMeldungen(texte);
      if (gruppeBesiegt(s)) {
        niederlage(app);
        return;
      }
      warteschlange.push(...r.folgen);
      app.speichern();
      aktualisiere();
      weiter();
    };

    // ── Handlungen ──────────────────────────────────────────────────
    /** `vorher`: Meldungen der Handlung davor (z. B. Tür aufgeschlossen), bleiben sichtbar */
    const gehe = (b: Bewegung, vorher: string[] = []) => {
      if (gesperrt()) return;
      const vor = { ...s.pos };
      const r = bewege(s, b);
      if (s.pos.x !== vor.x || s.pos.y !== vor.y || s.pos.karte !== vor.karte) letzterSchritt = { nach: { ...s.pos }, von: vor };
      verarbeite(r, true, vorher);
    };
    const untersuchen = () => {
      if (!gesperrt()) verarbeite(untersuche(s));
    };
    /** V48: Objekt im Sichtfenster antippen – nahe Objekte zuerst (sie verdecken ferne). */
    sf.el.addEventListener("click", (ev) => {
      if (gesperrt() || (ev.target as Element).closest(".erk-mini")) return;
      const p = sf.zuCanvas(ev.clientX, ev.clientY);
      const k = aktuelleKarte(s);
      const sicht = sichtfeld(s, k);
      // nur Objekte mit freier Sichtlinie (hinter Wänden verdeckte zählen nicht), nahe zuerst
      const sichtbar = sichtbareZellen(s, k).sort((a, b) => a.t - b.t);
      for (const { t, v } of sichtbar) {
        const zelle = sicht.zellen[t]![v + 2]!;
        const objekt = zelle.objekt;
        if (!objekt || istSchmuck(objekt)) continue;
        // V66: eigenes Personenbild → Antipp-Feld passt zum gezeichneten Bild
        const r = objektRechteck(t, v, objekt, zelle.person, zelle.objektLage);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          verarbeite(tippeObjekt(s, t, v, objekt));
          return;
        }
      }
    });
    const auftraegeZeigen = () => {
      if (!gesperrt()) zeigeAuftraege(app);
    };
    const karteZeigen = () => {
      if (!gesperrt()) extern((fertig) => zeigeAutomap(app, fertig));
    };
    const zaubern = () => {
      if (!gesperrt()) extern((fertig) => zeigeZauberErkundung(app, fertig));
    };
    const heldBogen = (i: number) => {
      if (!gesperrt()) extern((fertig) => zeigeHeldBogen(app, i, fertig));
    };

    const rastFragen = () => {
      if (gesperrt()) return;
      app.dialog((d, schliessen) => {
        d.classList.add("erk-dialog");
        const p = document.createElement("p");
        p.textContent =
          s.proviant >= RAST_PROVIANT
            ? `Rasten kostet ${RAST_PROVIANT} Proviant. Ihr habt ${s.proviant}.`
            : "Ihr habt keinen Proviant. Im Gasthaus gibt es welchen.";
        const reihe = document.createElement("div");
        reihe.className = "knopfreihe";
        const nein = knopf(s.proviant >= RAST_PROVIANT ? "Lieber nicht" : "Schade");
        nein.addEventListener("click", schliessen);
        reihe.append(nein);
        if (s.proviant >= RAST_PROVIANT) {
          const ja = knopf("Rasten", "haupt");
          ja.addEventListener("click", () => {
            schliessen();
            verarbeite(raste(s));
          });
          reihe.append(ja);
        }
        d.append(p, reihe);
        const taste = (ev: KeyboardEvent) => {
          if (ev.key === "Escape") schliessen();
        };
        window.addEventListener("keydown", taste);
        return () => window.removeEventListener("keydown", taste);
      });
    };

    /** Truhe / verschlossene Tür: Schlüssel, Knacken, Zauber „Öffnen“, Aufbrechen, Falle entschärfen. */
    const schlossDialog = (v: Verschluss) => {
      const erste = v.art === "truhe" ? pruefeFalle(s, v) : [];
      app.dialog((d, schliessen) => {
        d.classList.add("erk-dialog", "erk-schloss");
        let meldungen: Meldung[] = erste;
        /** V145: wer es tut – Kind wählt per Porträt, sonst der Vorschlag */
        let wahl: number | undefined;
        const taste = (ev: KeyboardEvent) => {
          if (ev.key === "Escape") weg();
        };
        const weg = () => {
          schliessen();
          app.speichern();
          weiter();
        };
        const zeichne = () => {
          const lage = schlossLage(s, v, wahl);
          const titel = document.createElement("h2");
          titel.textContent = v.art === "truhe" ? "Eine Truhe" : "Verschlossene Tür";
          const text = document.createElement("div");
          text.className = "erk-dialog-text";
          for (const t of lage.text) {
            const p = document.createElement("p");
            p.textContent = app.namen(t);
            text.append(p);
          }
          for (const m of meldungen) {
            const p = document.createElement("p");
            p.className = "erk-ergebnis";
            p.textContent = app.namen(m.text);
            text.append(p);
          }
          // V145: Heldenwahl (Stephan: „ich will aussuchen, wer die Kiste öffnet“)
          const wer = document.createElement("div");
          wer.className = "erk-wer";
          if (lage.wer !== undefined) {
            const frage = document.createElement("p");
            frage.className = "erk-wer-frage";
            frage.textContent = v.art === "truhe" ? "Wer geht an die Truhe?" : "Wer geht an die Tür?";
            wer.append(frage);
            s.gruppe.forEach((h, i) => {
              const b = knopf("", i === lage.wer ? "erk-wer-held aktiv" : "erk-wer-held");
              const bild = document.createElement("img");
              bild.alt = "";
              bild.src = `img/portraet-${h.id}.webp`;
              const name = document.createElement("span");
              name.textContent = h.name;
              b.append(bild, name);
              b.disabled = !kannHandeln(h);
              b.setAttribute("aria-pressed", String(i === lage.wer));
              b.addEventListener("click", () => {
                wahl = i;
                meldungen = [];
                ton.spiele("klick");
                zeichne();
              });
              wer.append(b);
            });
          }
          const reihe = document.createElement("div");
          reihe.className = "knopfreihe";
          for (const opt of lage.optionen) {
            const k = knopf(opt.grund ? `${opt.text}: ${opt.grund}` : opt.text, opt.grund ? "" : opt.id === "oeffnen" || opt.id === "schluessel" || opt.id === "knacken" ? "haupt" : "");
            k.disabled = !!opt.grund;
            k.addEventListener("click", () => {
              const r = versuche(s, v, opt);
              for (const m of r.meldungen) if (m.ton) ton.spiele(m.ton);
              portraets.aktualisiere();
              app.speichern();
              if (gruppeBesiegt(s)) {
                schliessen();
                niederlage(app);
                return;
              }
              if (!r.offen) {
                meldungen = r.meldungen;
                zeichne();
                return;
              }
              schliessen();
              const texte = r.meldungen.map((m) => m.text);
              if (r.fund) {
                zeigeMeldungen(texte);
                warteschlange.unshift({ art: "fund", fund: r.fund });
                weiter();
              } else if (v.art === "tuer") {
                // Tür ist offen → gleich hindurchgehen
                gehe("vor", texte);
              } else {
                // V58: Truhe offen – Bild zeigt sie voll, Inhalt erst auf erneutes Antippen „Nehmen“
                zeigeMeldungen(texte);
                aktualisiere();
                weiter();
              }
            });
            reihe.append(k);
          }
          const zurueck = knopf("Weggehen");
          zurueck.addEventListener("click", weg);
          reihe.append(zurueck);
          d.replaceChildren(titel, text, ...(lage.wer !== undefined ? [wer] : []), reihe);
        };
        zeichne();
        window.addEventListener("keydown", taste);
        return () => window.removeEventListener("keydown", taste);
      });
    };

    // ── Tastatur (SPEC §I ui Tastatur) ──────────────────────────────
    const TASTEN: Record<string, () => void> = {
      ArrowUp: () => gehe("vor"),
      w: () => gehe("vor"),
      ArrowDown: () => gehe("zurueck"),
      s: () => gehe("zurueck"),
      ArrowLeft: () => gehe("links"),
      ArrowRight: () => gehe("rechts"),
      a: () => gehe("seitLinks"),
      d: () => gehe("seitRechts"),
      " ": untersuchen,
      m: karteZeigen,
      c: zaubern,
      r: rastFragen,
      q: () => auftraegeZeigen(),
      "1": () => heldBogen(0),
      "2": () => heldBogen(1),
      "3": () => heldBogen(2),
      "4": () => heldBogen(3),
    };
    const taste = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey || gesperrt()) return;
      const tun = TASTEN[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
      if (!tun) return;
      ev.preventDefault();
      tun();
    };
    window.addEventListener("keydown", taste);

    aktualisiere();
    // Offene Folgen (nach Kampf, Laden, Rätsel …) erst nach dem Aufbau fortsetzen
    queueMicrotask(() => {
      if (el.isConnected && !gesperrt()) weiter();
    });

    return () => {
      window.removeEventListener("keydown", taste);
      window.clearTimeout(meldungTimer);
      sf.effekte.zerstoere();
    };
  });
}
