import type { Gegenstand, Held, HeldZustand, Platz, Seltenheit, Wert } from "../../typen";
import {
  benutzeGegenstand, gegenstandWerte, istWichtig, kannAnlegen, lege, legeAb, PLAETZE, PLATZ_NAME, plaetzeVon, RUCKSACK_PLAETZE, verbesserung,
  wegwerfen, WERT_NAME, WERTE_REIHE,
} from "../../engine/gegenstaende";
import { klassenName, zauberSchule } from "../../regeln/klassen";
import { HELDEN_VORLAGEN } from "../../regeln/helden";
import { bereinigeNamenEingabe, NAME_MAX_ZEICHEN, pruefeHeldName } from "../start/namen";
import { effektiveWerte, epFuerStufe, maxLp, maxZp, ruestungsklasse } from "../../regeln/formeln";
import { KERN_NAME, KERN_TEXT, WERT_TEXT, type Kernwert } from "../../regeln/werte-text";
import { ton } from "../../ton/ton";
import { symbol } from "../symbole";
import type { App } from "../app";
import { figurEl, platziere, PLATZ_SYMBOL } from "./figur";
import { zeigeZauberbuch } from "../zauber/zauberbuch";
import { AUFTRAEGE } from "../../welt/auftraege";
import { badgeEl, el, gegenstandZeile, heldMarken, iconEl, knopf, kurzWerte, passtFuer, vergleichTabelle } from "./gegenstand";
import "./heldbogen.css";

export const ZUSTAND_NAME: Record<HeldZustand, string> = { vergiftet: "vergiftet", schlaeft: "schläft", bewusstlos: "bewusstlos", tot: "tot" };
const SELTENHEIT_NAME: Record<Seltenheit, string> = { 1: "gewöhnlich", 2: "gut", 3: "selten", 4: "sagenhaft" };
const WISCH_MIN = 70;

/**
 * Held-Bogen: Werte & Zauberbuch, Ausrüstung als Figur mit 7 Plätzen an den Körperstellen (V53),
 * gemeinsamer Rucksack (Filter „passt“). Rucksack-Stück antippen → Auswahl mit Vergleich & Badge (V51),
 * passender Platz an der Figur leuchtet; leuchtenden Platz antippen = Anlegen. Belegten Platz antippen → Details/Ablegen.
 */
export function zeigeHeldBogen(app: App, index: number, fertig: () => void): void {
  const s = app.spiel!;
  let aktiv = index;
  let nurPassend = false;
  /** gewähltes Stück im Rucksack (Objekt, damit die Auswahl Umsortieren übersteht) */
  let auswahl: Gegenstand | null = null;
  let bestaetigeWeg = false;
  let trinkWahl = false;
  /** Namensfeld offen (V56) */
  let nameAendern = false;
  let detailZu: (() => void) | null = null;
  /** V87: offenes Zauberbuch über dem Bogen */
  let buchZu: (() => void) | null = null;
  /** Wert, dessen Erklärung unter seiner Zeile steht (Antippen, ⊥ Hover nötig) */
  let erklaert: Kernwert | Wert | null = null;

  app.dialog((fenster, schliessen) => {
    fenster.classList.add("hb-dialog");
    const kopf = el("div", "hb-kopf");
    const inhalt = el("div", "hb-inhalt");
    fenster.append(kopf, inhalt);

    const zu = () => {
      schliessen();
      fertig();
    };
    const waehleAus = (g: Gegenstand | null) => {
      auswahl = g;
      bestaetigeWeg = false;
      trinkWahl = false;
    };
    const wechsle = (i: number) => {
      aktiv = (i + s.gruppe.length) % s.gruppe.length;
      bestaetigeWeg = false;
      trinkWahl = false;
      nameAendern = false;
      ton.spiele("klick");
      zeichne();
    };
    const geaendert = () => {
      app.speichern();
      zeichne();
    };
    /** Erklärung zu, ohne neu zu zeichnen (ein Antippen anderswo soll sein Ziel behalten) */
    const schliesseErklaerung = () => {
      erklaert = null;
      inhalt.querySelector(".hb-erklaerung")?.remove();
      inhalt.querySelector(".hb-wert[aria-expanded='true']")?.setAttribute("aria-expanded", "false");
    };
    // Antippen außerhalb der Wert-Knöpfe schließt die Erklärung (die Knöpfe schalten selbst um)
    fenster.addEventListener("pointerdown", (ev) => {
      if (erklaert && !(ev.target instanceof Element && ev.target.closest(".hb-wert"))) schliesseErklaerung();
    });

    function zeichne(): void {
      kopf.replaceChildren();
      const zurueck = knopf("", "hb-pfeil pfeil-zurueck", () => wechsle(aktiv - 1));
      zurueck.setAttribute("aria-label", "Voriger Held");
      const vor = knopf("", "hb-pfeil pfeil-vor", () => wechsle(aktiv + 1));
      vor.setAttribute("aria-label", "Nächster Held");
      const reiter = el("div", "hb-reiter");
      s.gruppe.forEach((held, i) => {
        const r = knopf(held.name, i === aktiv ? "aktiv" : "", () => wechsle(i));
        if (held.zustaende.includes("tot")) r.classList.add("tot");
        reiter.append(r);
      });
      kopf.append(zurueck, reiter, vor, knopf("Fertig", "haupt hb-fertig", zu));

      if (auswahl && !s.rucksack.includes(auswahl)) waehleAus(null);
      // Scroll-Stände beim Neuzeichnen behalten
      const scroll = [...inhalt.querySelectorAll<HTMLElement>(".hb-spalte")].map((e) => e.scrollTop);
      const innen = inhalt.scrollTop;
      const h = s.gruppe[aktiv]!;
      inhalt.replaceChildren(spalteWerte(h), spalteFigur(h), spalteRucksack(h));
      inhalt.querySelectorAll<HTMLElement>(".hb-spalte").forEach((e, i) => (e.scrollTop = scroll[i] ?? 0));
      inhalt.scrollTop = innen;
    }

    function spalteWerte(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-werte");
      sp.append(nameAendern ? namensFeld(h) : namensZeile(h));
      const kern = el("div", "hb-kern");
      const zeile = (id: Kernwert, wert: string) => {
        kern.append(...wertKnopf(id, KERN_NAME[id], KERN_TEXT[id], `hb-kernzeile ${id}`, el("b", "", wert)));
      };
      zeile("stufe", String(h.stufe));
      zeile("erfahrung", `${h.ep} / ${epFuerStufe(h.stufe)}`);
      zeile("lp", `${h.lp} / ${maxLp(h)}`);
      zeile("zp", `${h.zp} / ${maxZp(h)}`);
      zeile("ruestung", String(ruestungsklasse(h)));
      sp.append(kern);

      const zust = el("div", "hb-zustaende");
      if (!h.zustaende.length) zust.append(el("span", "hb-chip gesund", "gesund"));
      for (const z of h.zustaende) zust.append(el("span", `hb-chip ${z}`, ZUSTAND_NAME[z]));
      sp.append(zust);

      const eff = effektiveWerte(h);
      const tabelle = el("div", "hb-tabelle");
      for (const w of WERTE_REIHE) {
        const d = eff[w] - h.werte[w];
        const wert = el("b", d > 0 ? "besser" : d < 0 ? "schlechter" : "", String(eff[w]));
        const grund = el("span", "hb-grund", d ? `(${h.werte[w]} ${d > 0 ? "+" : "−"} ${Math.abs(d)})` : "");
        tabelle.append(...wertKnopf(w, WERT_NAME[w], WERT_TEXT[w], "hb-wertzeile", wert, grund));
      }
      sp.append(tabelle, el("p", "hb-tipp", "Tippe auf einen Wert. Dann siehst du, was er bringt."), zauberbuch(h));
      return sp;
    }

    /** Zeile als Knopf: `title` für die Maus, Antippen/Enter klappt die Erklärung darunter auf und zu. */
    function wertKnopf(id: Kernwert | Wert, name: string, text: string, klasse: string, ...werte: HTMLElement[]): HTMLElement[] {
      const b = el("button", `hb-wert ${klasse}`);
      b.type = "button";
      b.title = text;
      b.setAttribute("aria-expanded", String(erklaert === id));
      b.append(el("span", "hb-wertname", name), ...werte);
      b.addEventListener("click", () => {
        const offen = erklaert === id;
        schliesseErklaerung();
        if (offen) return;
        erklaert = id;
        b.setAttribute("aria-expanded", "true");
        b.after(el("p", "hb-erklaerung", text));
      });
      return erklaert === id ? [b, el("p", "hb-erklaerung", text)] : [b];
    }

    /** „<Name> – <Klasse>“ mit Stift-Knopf zum Umbenennen */
    function namensZeile(h: Held): HTMLElement {
      const z = el("div", "hb-name");
      const stift = knopf("✎", "hb-stift", () => {
        nameAendern = true;
        zeichne();
        inhalt.querySelector<HTMLInputElement>(".hb-namefeld input")?.focus();
      });
      stift.setAttribute("aria-label", "Namen ändern");
      z.append(el("h2", "", `${h.name} – ${klassenName(h)}`), stift);
      return z;
    }

    /** V56: Name laut `pruefeHeldName` (1–12 Zeichen); leer/ungültig → Standardname des Helden */
    function namensFeld(h: Held): HTMLElement {
      const box = el("div", "hb-namefeld");
      const feld = el("input");
      feld.type = "text";
      feld.value = h.name;
      feld.maxLength = NAME_MAX_ZEICHEN;
      feld.autocomplete = "off";
      feld.spellcheck = false;
      feld.setAttribute("aria-label", "Neuer Name");
      feld.addEventListener("input", () => {
        const sauber = bereinigeNamenEingabe(feld.value);
        if (sauber !== feld.value) feld.value = sauber;
      });
      const ok = () => {
        h.name = pruefeHeldName(feld.value) || HELDEN_VORLAGEN.find((v) => v.id === h.id)!.name;
        nameAendern = false;
        geaendert();
      };
      const abbrechen = () => {
        nameAendern = false;
        zeichne();
      };
      feld.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") ok();
        else if (ev.key === "Escape") abbrechen();
      });
      const reihe = el("div", "knopfreihe");
      reihe.append(knopf("OK", "haupt", ok), knopf("Abbrechen", "", abbrechen));
      box.append(feld, reihe);
      return box;
    }

    function zauberbuch(h: Held): HTMLElement {
      const box = el("div", "hb-zauber");
      box.append(el("h3", "", "Zauberbuch"));
      if (!zauberSchule(h.klasse)) {
        box.append(el("p", "hb-leer", `${h.name} kann nicht zaubern.`));
        return box;
      }
      // V87: eigenes Buch statt Liste
      const n = h.zauber.length;
      const b = el("button", "hb-buch");
      b.type = "button";
      b.append(el("span", "hb-buch-bild", "📖"), el("span", "hb-buch-text", n ? `Zauberbuch öffnen · ${n} Zauber` : "Zauberbuch öffnen · noch leer"));
      b.addEventListener("click", () => {
        buchZu = zeigeZauberbuch(app, { held: app.spiel!.gruppe.indexOf(h), modus: "ansehen", zu: () => (buchZu = null) });
      });
      box.append(b);
      return box;
    }

    /** Figur mit 7 Plätzen an den Körperstellen (V53) */
    function spalteFigur(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-ausr");
      const figur = figurEl(h.id, h.name, h.ausruestung.koerper?.def);

      const zielPlatz = auswahl ? gegenstandWerte(auswahl).def.platz : undefined;
      const anlegbar = auswahl && zielPlatz ? kannAnlegen(h, auswahl).ok : false;
      const moeglich = plaetzeVon(h.klasse);
      for (const p of PLAETZE) {
        const g = h.ausruestung[p];
        if (!g && !moeglich.includes(p)) continue;
        const b = el("button", `hb-slot${g ? "" : " leer"}`);
        b.type = "button";
        platziere(b, p);
        if (g) {
          b.append(iconEl(g));
          b.setAttribute("aria-label", `${PLATZ_NAME[p]}: ${gegenstandWerte(g).name}`);
        } else {
          b.innerHTML = symbol(PLATZ_SYMBOL[p]);
          b.setAttribute("aria-label", `${PLATZ_NAME[p]}: frei`);
        }
        b.title = PLATZ_NAME[p];
        if (p === zielPlatz) b.classList.add(anlegbar ? "leuchtet" : "gesperrt");
        b.addEventListener("click", () => {
          if (p === zielPlatz && anlegbar) legeAuswahlAn();
          else if (g) zeigePlatz(p);
        });
        figur.append(b);
      }
      sp.append(el("h3", "", `Ausrüstung von ${h.name}`), figur);
      return sp;
    }

    function legeAuswahlAn(): void {
      const r = lege(s, aktiv, s.rucksack.indexOf(auswahl!));
      if (!r.ok) {
        app.hinweis(r.grund);
        return;
      }
      ton.spiele("klick");
      waehleAus(null);
      geaendert();
    }

    function spalteRucksack(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-inv");
      const kopfZeile = el("div", "hb-invkopf");
      kopfZeile.append(el("h3", "", `Rucksack ${s.rucksack.length} / ${RUCKSACK_PLAETZE}`));
      const filter = knopf(`Passt zu ${h.name}`, `hb-filter${nurPassend ? " aktiv" : ""}`, () => {
        nurPassend = !nurPassend;
        zeichne();
      });
      filter.setAttribute("aria-pressed", String(nurPassend));
      kopfZeile.append(filter);
      sp.append(kopfZeile);
      // Filter „passt“: Ausrüstung & Rollen für diesen Helden, Tränke immer
      const zeigen = s.rucksack.filter((g) => !nurPassend || passtFuer(h, g) || gegenstandWerte(g).def.art === "trank");
      if (!s.rucksack.length) sp.append(el("p", "hb-leer", "Der Rucksack ist leer."));
      else if (!zeigen.length) sp.append(el("p", "hb-leer", `Nichts passt zu ${h.name}.`));
      for (const g of zeigen) {
        const b = el("button", `hb-ding${g === auswahl ? " gewaehlt" : ""}`);
        b.type = "button";
        b.append(gegenstandZeile(g, h));
        // V51: im Held-Bogen nur das Badge des gerade gezeigten Helden (Laden & Fund zeigen alle)
        const marken = heldMarken([h], g);
        if (marken) b.append(marken);
        b.addEventListener("click", () => {
          waehleAus(g === auswahl ? null : g);
          zeichne();
          inhalt.querySelector(".hb-auswahl")?.scrollIntoView({ block: "nearest" });
        });
        sp.append(b);
        if (g === auswahl) sp.append(auswahlPanel(h, g));
      }
      return sp;
    }

    /** Auswahl direkt unter dem Stück: Werte, Badge groß, Vergleich alt → neu, Aktionen (Figur bleibt sichtbar). */
    function auswahlPanel(h: Held, g: Gegenstand): HTMLElement {
      const w = gegenstandWerte(g);
      const index = s.rucksack.indexOf(g);
      const box = el("div", "hb-auswahl");
      const kopfZeile = el("div", "hb-detailkopf");
      const titel = el("div");
      titel.append(el("div", "hb-detailname", w.name), el("div", "gg-werte", SELTENHEIT_NAME[w.def.seltenheit]));
      kopfZeile.append(iconEl(g, true), titel);
      box.append(kopfZeile);
      const werte = kurzWerte(g);
      if (w.def.beschreibung && werte !== w.def.beschreibung) box.append(el("p", "hb-detailwerte", w.def.beschreibung));
      // V60: Auftrags-Gegenstand → wem er gehört
      const auftrag = w.def.art === "quest" ? AUFTRAEGE.find((a) => a.gegenstand === g.def) : undefined;
      if (auftrag) box.append(el("p", "hb-auftrag", `Bring es zu ${auftrag.geber}.`));

      const reihe = el("div", "knopfreihe");
      const wahl = el("div", "hb-wahl");
      const benutze = (ziel: number) => {
        const r = benutzeGegenstand(s, index, ziel);
        if (!r.ok) {
          app.hinweis(r.grund);
          return;
        }
        for (const m of r.meldungen) if (m.ton) ton.spiele(m.ton);
        app.hinweis(r.meldungen.map((m) => m.text).join(" "));
        waehleAus(null);
        geaendert();
      };

      if (w.def.platz) {
        const fuer = el("div", "hb-fuer");
        fuer.append(badgeEl(verbesserung(h, g), true), el("span", "hb-fuer-text", `für ${h.name} (${PLATZ_NAME[w.def.platz]})`));
        box.append(fuer);
        const p = kannAnlegen(h, g);
        if (!p.ok) box.append(el("p", "gg-grund", p.grund));
        const t = vergleichTabelle(h, g);
        if (t) box.append(t);
        const anlegen = knopf("Anlegen", "haupt", legeAuswahlAn);
        anlegen.disabled = !p.ok;
        reihe.append(anlegen);
      } else if (werte) box.append(el("p", "hb-detailwerte", werte));
      if (w.def.trank) {
        reihe.append(knopf("Trinken", "haupt", () => {
          trinkWahl = true;
          zeichne();
        }));
        if (trinkWahl) {
          const helden = el("div", "knopfreihe hb-heldenwahl");
          s.gruppe.forEach((held, i) => helden.append(knopf(held.name, "", () => benutze(i))));
          wahl.append(el("p", "", "Wer soll trinken?"), helden);
        }
      }
      if (w.def.rolle) reihe.append(knopf(`${h.name} liest`, "haupt", () => benutze(aktiv)));
      if (w.def.art === "licht") reihe.append(knopf("Anzünden", "haupt", () => benutze(aktiv)));
      if (!istWichtig(g)) {
        reihe.append(knopf("Wegwerfen", "gefahr", () => {
          bestaetigeWeg = true;
          zeichne();
        }));
        if (bestaetigeWeg) {
          wahl.append(el("p", "", "Wirklich wegwerfen?"), knopf("Ja, weg damit", "gefahr", () => {
            const r = wegwerfen(s, index);
            if (!r.ok) {
              app.hinweis(r.grund);
              return;
            }
            waehleAus(null);
            geaendert();
          }));
        }
      }
      reihe.append(knopf("Schließen", "", () => {
        waehleAus(null);
        zeichne();
      }));
      box.append(wahl, reihe);
      return box;
    }

    /** Belegter Platz: Details & Ablegen */
    function zeigePlatz(platz: Platz): void {
      const h = s.gruppe[aktiv]!;
      const g = h.ausruestung[platz]!;
      const w = gegenstandWerte(g);
      detailZu = app.dialog((f, zuDetail) => {
        f.classList.add("hb-detail");
        const kopfZeile = el("div", "hb-detailkopf");
        const titel = el("div");
        titel.append(el("div", "hb-detailname", w.name), el("div", "gg-werte", `${PLATZ_NAME[platz]} · ${SELTENHEIT_NAME[w.def.seltenheit]}`));
        kopfZeile.append(iconEl(g, true), titel);
        f.append(kopfZeile);
        const werte = kurzWerte(g);
        if (werte) f.append(el("p", "hb-detailwerte", werte));
        const reihe = el("div", "knopfreihe");
        reihe.append(
          knopf("Ablegen", "", () => {
            if (!legeAb(s, aktiv, platz)) {
              app.hinweis("Der Rucksack ist voll.");
              return;
            }
            zuDetail();
            geaendert();
          }),
          knopf("Zurück", "", () => zuDetail()),
        );
        f.append(reihe);
        return () => {
          detailZu = null;
        };
      });
    }

    // Wischen zwischen den Helden
    let startX = 0;
    let startY = 0;
    let wischt = false;
    inhalt.addEventListener("pointerdown", (ev) => {
      startX = ev.clientX;
      startY = ev.clientY;
      // Markieren im Namensfeld ist kein Wischen
      wischt = !(ev.target instanceof HTMLInputElement);
    });
    inhalt.addEventListener("pointercancel", () => (wischt = false));
    inhalt.addEventListener("pointerup", (ev) => {
      if (!wischt) return;
      wischt = false;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) >= WISCH_MIN && Math.abs(dx) > Math.abs(dy) * 1.5) wechsle(aktiv + (dx < 0 ? 1 : -1));
    });

    // Tastatur: ←/→ wechseln, 1–4 Held, Esc schließt (zuerst Details, dann Auswahl, dann Bogen). Das Fenster ist modal.
    const taste = (ev: KeyboardEvent) => {
      // Tippen im Namensfeld nicht abfangen (das Feld behandelt Enter/Esc selbst)
      if (ev.key === "Tab" || ev.target instanceof HTMLInputElement) return;
      ev.stopImmediatePropagation();
      // V87: offenes Zauberbuch liegt oben – Esc schließt zuerst das Buch, sonst keine Tasten
      if (buchZu) {
        if (ev.key === "Escape") {
          ev.preventDefault();
          buchZu();
        }
        return;
      }
      if (ev.key === "Escape") {
        ev.preventDefault();
        if (detailZu) detailZu();
        else if (erklaert) schliesseErklaerung();
        else if (auswahl) {
          waehleAus(null);
          zeichne();
        } else zu();
        return;
      }
      if (detailZu) return;
      if (ev.key === "ArrowLeft") wechsle(aktiv - 1);
      else if (ev.key === "ArrowRight") wechsle(aktiv + 1);
      else if (/^[1-4]$/.test(ev.key) && Number(ev.key) <= s.gruppe.length) wechsle(Number(ev.key) - 1);
    };
    window.addEventListener("keydown", taste, { capture: true });

    zeichne();
    return () => {
      window.removeEventListener("keydown", taste, { capture: true });
      detailZu?.();
    };
  });
}
