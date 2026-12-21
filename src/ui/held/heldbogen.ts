import type { Gegenstand, Held, HeldZustand, Platz, Seltenheit } from "../../typen";
import { ZAUBER } from "../../daten/zauber";
import {
  benutzeGegenstand, gegenstandWerte, gib, INVENTAR_MAX, istWichtig, kannAnlegen, lege, legeAb,
  PLAETZE, PLATZ_NAME, wegwerfen, WERT_NAME, WERTE_REIHE,
} from "../../engine/gegenstaende";
import { klassenName, zauberSchule } from "../../regeln/klassen";
import { effektiveWerte, epFuerStufe, maxLp, maxZp, ruestungsklasse } from "../../regeln/formeln";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { el, gegenstandZeile, iconEl, knopf, kurzWerte, vergleichTabelle } from "./gegenstand";
import "./heldbogen.css";

export const ZUSTAND_NAME: Record<HeldZustand, string> = { vergiftet: "vergiftet", schlaeft: "schläft", bewusstlos: "bewusstlos", tot: "tot" };
const SELTENHEIT_NAME: Record<Seltenheit, string> = { 1: "gewöhnlich", 2: "gut", 3: "selten", 4: "sagenhaft" };
const EINSATZ_NAME = { kampf: "im Kampf", erkundung: "beim Erkunden", beide: "immer" } as const;
const WISCH_MIN = 70;

type Quelle = { art: "inventar"; index: number } | { art: "platz"; platz: Platz };

/** Held-Bogen: Werte, Zustände, 7 Plätze, Inventar mit Vergleich & Voraussetzungen, Zauberbuch, Tränke/Rollen benutzen. */
export function zeigeHeldBogen(app: App, index: number, fertig: () => void): void {
  const s = app.spiel!;
  let aktiv = index;
  let detailZu: (() => void) | null = null;

  app.dialog((fenster, schliessen) => {
    fenster.classList.add("hb-dialog");
    const kopf = el("div", "hb-kopf");
    const inhalt = el("div", "hb-inhalt");
    fenster.append(kopf, inhalt);

    const zu = () => {
      schliessen();
      fertig();
    };
    const wechsle = (i: number) => {
      aktiv = (i + s.gruppe.length) % s.gruppe.length;
      ton.spiele("klick");
      zeichne();
    };
    const geaendert = () => {
      app.speichern();
      zeichne();
    };

    function zeichne(): void {
      const h = s.gruppe[aktiv]!;
      kopf.replaceChildren();
      const zurueck = knopf("◀", "hb-pfeil", () => wechsle(aktiv - 1));
      zurueck.setAttribute("aria-label", "Voriger Held");
      const vor = knopf("▶", "hb-pfeil", () => wechsle(aktiv + 1));
      vor.setAttribute("aria-label", "Nächster Held");
      const reiter = el("div", "hb-reiter");
      s.gruppe.forEach((held, i) => {
        const r = knopf(held.name, i === aktiv ? "aktiv" : "", () => wechsle(i));
        if (held.zustaende.includes("tot")) r.classList.add("tot");
        reiter.append(r);
      });
      kopf.append(zurueck, reiter, vor, knopf("Fertig", "haupt hb-fertig", zu));

      inhalt.replaceChildren(spalteWerte(h), spalteAusruestung(h), spalteRucksack(h));
      inhalt.scrollTop = 0;
    }

    function spalteWerte(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-werte");
      sp.append(el("h2", "", `${h.name} – ${klassenName(h)}`));
      const kern = el("div", "hb-kern");
      const zeile = (name: string, wert: string, klasse = "") => {
        const z = el("div", `hb-kernzeile ${klasse}`.trim());
        z.append(el("span", "", name), el("b", "", wert));
        kern.append(z);
      };
      zeile("Stufe", String(h.stufe));
      zeile("Erfahrung", `${h.ep} / ${epFuerStufe(h.stufe)}`);
      zeile("Lebenspunkte", `${h.lp} / ${maxLp(h)}`, "lp");
      zeile("Zauberpunkte", `${h.zp} / ${maxZp(h)}`, "zp");
      zeile("Rüstung", String(ruestungsklasse(h)));
      sp.append(kern);

      const zust = el("div", "hb-zustaende");
      if (!h.zustaende.length) zust.append(el("span", "hb-chip gesund", "gesund"));
      for (const z of h.zustaende) zust.append(el("span", `hb-chip ${z}`, ZUSTAND_NAME[z]));
      sp.append(zust);

      const eff = effektiveWerte(h);
      const tabelle = el("table", "hb-tabelle");
      for (const w of WERTE_REIHE) {
        const tr = el("tr");
        const d = eff[w] - h.werte[w];
        const wert = el("td", d > 0 ? "besser" : d < 0 ? "schlechter" : "", String(eff[w]));
        tr.append(el("td", "", WERT_NAME[w]), wert, el("td", "hb-grund", d ? `(${h.werte[w]} ${d > 0 ? "+" : "−"} ${Math.abs(d)})` : ""));
        tabelle.append(tr);
      }
      sp.append(tabelle, zauberbuch(h));
      return sp;
    }

    function zauberbuch(h: Held): HTMLElement {
      const box = el("div", "hb-zauber");
      box.append(el("h3", "", "Zauberbuch"));
      if (!zauberSchule(h.klasse)) {
        box.append(el("p", "hb-leer", `${h.name} kann nicht zaubern.`));
        return box;
      }
      if (!h.zauber.length) box.append(el("p", "hb-leer", "Noch keine Zauber."));
      for (const id of h.zauber) {
        const z = ZAUBER[id]!;
        const e = el("div", "hb-zauberzeile");
        const kosten = `${z.zp} ZP${z.edelsteine ? ` + ${z.edelsteine} Edelstein${z.edelsteine > 1 ? "e" : ""}` : ""}`;
        e.append(el("div", "gg-name", z.name), el("div", "gg-werte", `Stufe ${z.stufe} · ${kosten} · ${EINSATZ_NAME[z.einsatz]}`), el("div", "gg-werte", z.text));
        box.append(e);
      }
      return box;
    }

    function spalteAusruestung(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-ausr");
      sp.append(el("h3", "", "Ausrüstung"));
      for (const p of PLAETZE) {
        const g = h.ausruestung[p];
        const b = el("button", `hb-platz${g ? "" : " leer"}`);
        b.type = "button";
        if (g) {
          const z = gegenstandZeile(g);
          z.querySelector(".gg-text")!.prepend(el("div", "hb-platzname", PLATZ_NAME[p]));
          b.append(z);
          b.addEventListener("click", () => zeigeDetail({ art: "platz", platz: p }));
        } else {
          b.append(el("span", "gg-icon"), el("span", "hb-platzname", `${PLATZ_NAME[p]}: frei`));
          b.disabled = true;
        }
        sp.append(b);
      }
      return sp;
    }

    function spalteRucksack(h: Held): HTMLElement {
      const sp = el("section", "hb-spalte hb-inv");
      sp.append(el("h3", "", `Rucksack ${h.inventar.length} / ${INVENTAR_MAX}`));
      if (!h.inventar.length) sp.append(el("p", "hb-leer", "Leer."));
      h.inventar.forEach((g, i) => {
        const b = el("button", "hb-ding");
        b.type = "button";
        b.append(gegenstandZeile(g, h));
        b.addEventListener("click", () => zeigeDetail({ art: "inventar", index: i }));
        sp.append(b);
      });
      return sp;
    }

    function zeigeDetail(q: Quelle): void {
      const h = s.gruppe[aktiv]!;
      const g: Gegenstand = q.art === "inventar" ? h.inventar[q.index]! : h.ausruestung[q.platz]!;
      const w = gegenstandWerte(g);
      detailZu = app.dialog((f, zuDetail) => {
        f.classList.add("hb-detail");
        const fertigDetail = () => {
          zuDetail();
          geaendert();
        };
        const kopfZeile = el("div", "hb-detailkopf");
        const titel = el("div");
        titel.append(el("div", "hb-detailname", w.name), el("div", "gg-werte", SELTENHEIT_NAME[w.def.seltenheit]));
        kopfZeile.append(iconEl(g, true), titel);
        f.append(kopfZeile);
        const werte = kurzWerte(g);
        if (werte) f.append(el("p", "hb-detailwerte", werte));
        if (w.def.beschreibung && werte !== w.def.beschreibung) f.append(el("p", "hb-detailwerte", w.def.beschreibung));

        const reihe = el("div", "knopfreihe");
        if (q.art === "inventar" && w.def.platz) {
          const p = kannAnlegen(h, g);
          if (!p.ok) f.append(el("p", "gg-grund", p.grund));
          const t = vergleichTabelle(h, g);
          if (t) f.append(t);
          const anlegen = knopf("Anlegen", "haupt", () => {
            const r = lege(h, q.index);
            if (r.ok) {
              ton.spiele("klick");
              fertigDetail();
            } else app.hinweis(r.grund);
          });
          anlegen.disabled = !p.ok;
          reihe.append(anlegen);
        }
        if (q.art === "platz") {
          reihe.append(knopf("Ablegen", "", () => {
            if (legeAb(h, q.platz)) fertigDetail();
            else app.hinweis("Der Rucksack ist voll.");
          }));
        }
        const wahl = el("div", "hb-wahl");
        if (q.art === "inventar") {
          if (w.def.trank) {
            reihe.append(knopf("Trinken", "haupt", () => {
              wahl.replaceChildren(el("p", "", "Wer soll trinken?"), heldenWahl(aktiv, true, (ziel) => {
                const r = benutzeGegenstand(s, aktiv, q.index, ziel);
                if (!r.ok) {
                  app.hinweis(r.grund);
                  return;
                }
                for (const m of r.meldungen) if (m.ton) ton.spiele(m.ton);
                app.hinweis(r.meldungen.map((m) => m.text).join(" "));
                fertigDetail();
              }));
            }));
          }
          if (w.def.rolle) {
            reihe.append(knopf("Lesen", "haupt", () => {
              const r = benutzeGegenstand(s, aktiv, q.index);
              if (!r.ok) {
                app.hinweis(r.grund);
                return;
              }
              for (const m of r.meldungen) if (m.ton) ton.spiele(m.ton);
              app.hinweis(r.meldungen.map((m) => m.text).join(" "));
              fertigDetail();
            }));
          }
          reihe.append(knopf("Geben", "", () => {
            wahl.replaceChildren(el("p", "", "Wer bekommt es?"), heldenWahl(aktiv, false, (an) => {
              if (gib(s, aktiv, q.index, an)) fertigDetail();
              else app.hinweis(`Der Rucksack von ${s.gruppe[an]!.name} ist voll.`);
            }));
          }));
          if (!istWichtig(g)) {
            reihe.append(knopf("Wegwerfen", "gefahr", () => {
              const ja = knopf("Ja, weg damit", "gefahr", () => {
                const r = wegwerfen(h, q.index);
                if (r.ok) fertigDetail();
                else app.hinweis(r.grund);
              });
              wahl.replaceChildren(el("p", "", "Wirklich wegwerfen?"), ja);
            }));
          }
        }
        reihe.append(knopf("Zurück", "", () => {
          zuDetail();
        }));
        f.append(wahl, reihe);
        return () => {
          detailZu = null;
        };
      });
    }

    /** Knöpfe für die Helden; `mitSelbst` = auch der aktive Held (Trank) */
    function heldenWahl(von: number, mitSelbst: boolean, waehle: (i: number) => void): HTMLElement {
      const r = el("div", "knopfreihe hb-heldenwahl");
      s.gruppe.forEach((held, i) => {
        if (i === von && !mitSelbst) return;
        const voll = !mitSelbst && held.inventar.length >= INVENTAR_MAX;
        r.append(knopf(voll ? `${held.name} (voll)` : held.name, "", () => waehle(i)));
      });
      return r;
    }

    // Wischen zwischen den Helden
    let startX = 0;
    let startY = 0;
    let wischt = false;
    inhalt.addEventListener("pointerdown", (ev) => {
      startX = ev.clientX;
      startY = ev.clientY;
      wischt = true;
    });
    inhalt.addEventListener("pointercancel", () => (wischt = false));
    inhalt.addEventListener("pointerup", (ev) => {
      if (!wischt) return;
      wischt = false;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) >= WISCH_MIN && Math.abs(dx) > Math.abs(dy) * 1.5) wechsle(aktiv + (dx < 0 ? 1 : -1));
    });

    // Tastatur: ←/→ wechseln, 1–4 Held, Esc schließt (zuerst die Detail-Ansicht). Das Fenster ist modal.
    const taste = (ev: KeyboardEvent) => {
      if (ev.key === "Tab") return;
      ev.stopImmediatePropagation();
      if (ev.key === "Escape") {
        ev.preventDefault();
        if (detailZu) detailZu();
        else zu();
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
