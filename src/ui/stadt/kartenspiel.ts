import { KARTE, type Rohstoff } from "../../daten/karten";
import {
  bezahlbar, duellEnde, kiAktion, ROHSTOFFE, starteDuell, TURM_ZIEL, zug, type DuellAktion, type DuellSeite,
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
/** Mauer in voller Höhe der Anzeige */
const MAUER_SKALA = 40;
const KI_MS = 1100;
/** Dachfarbe je Seite: Gruppe rot, Rosi lila */
const DACH = ["#b8332e", "#6a4c93"] as const;

export const REGELN = [
  "Ihr und Rosi baut jeder einen Turm.",
  `Wer zuerst einen Turm mit ${TURM_ZIEL} hat, gewinnt. Oder wer den anderen Turm umwirft.`,
  "Jede Karte kostet Steine, Edelsteine oder Tiere. Die Farbe zeigt, was sie kostet.",
  "Schaden trifft erst die Mauer, dann den Turm.",
  "Mit ✚ spielt ihr eine Karte. Mit ✕ werft ihr sie weg.",
];

/**
 * Turm (Steine, Fenster, spitzes Dach mit Fahne) & Mauer (Ziegel, Zinnen) als SVG; Höhen aus den Werten.
 * Mauer immer zur Mitte hin: Rosis Seite gespiegelt. `p` = eindeutiges Präfix für Muster-ids.
 */
function bauSvg(turm: number, mauer: number, wer: 0 | 1): string {
  const p = `duell${wer}`;
  const boden = 292;
  const tx = 22;
  const tw = 78;
  const th = 14 + Math.min(1, turm / TURM_ZIEL) * 186;
  const tt = boden - th;
  const dach = 58;
  const mx = 118;
  const mw = 70;
  const mh = mauer > 0 ? 8 + Math.min(1, mauer / MAUER_SKALA) * 150 : 0;
  const mt = boden - mh;
  const zinnen: string[] = [];
  if (mh > 0) for (let x = mx; x < mx + mw; x += 17) zinnen.push(`<rect x="${x}" y="${mt - 9}" width="10" height="10" fill="url(#${p}z)"/>`);
  const fenster = th > 70 ? `<path d="M${tx + tw / 2 - 8} ${tt + 44} v-12 a8 8 0 0 1 16 0 v12 z" fill="#1b1410" stroke="#3a2f26" stroke-width="2"/>` : "";
  return `<svg class="duell-bau-svg" viewBox="0 0 210 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<defs>
<pattern id="${p}s" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#4d463e"/><rect x="0.8" y="0.8" width="22.4" height="6.6" rx="1.2" fill="#958b7c"/><rect x="-11.2" y="8.8" width="22.4" height="6.6" rx="1.2" fill="#857b6d"/><rect x="12.8" y="8.8" width="22.4" height="6.6" rx="1.2" fill="#a0968a"/></pattern>
<pattern id="${p}z" width="18" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="10" fill="#4a2a1f"/><rect x="0.6" y="0.6" width="16.8" height="3.8" rx="0.8" fill="#a5553b"/><rect x="-8.4" y="5.6" width="16.8" height="3.8" rx="0.8" fill="#8f4630"/><rect x="9" y="5.6" width="16.8" height="3.8" rx="0.8" fill="#b2603f"/></pattern>
<linearGradient id="${p}r" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></linearGradient>
<linearGradient id="${p}d" x1="0" x2="1"><stop offset="0" stop-color="${DACH[wer]}"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></linearGradient>
</defs>
<g${wer === 1 ? ' transform="translate(210 0) scale(-1 1)"' : ""}>
<rect x="0" y="${boden}" width="210" height="8" fill="#3d5a2a"/>
<rect x="${tx}" y="${tt}" width="${tw}" height="${th}" fill="url(#${p}s)"/>
<rect x="${tx}" y="${tt}" width="${tw}" height="${th}" fill="url(#${p}r)"/>
${fenster}
<polygon points="${tx - 9},${tt + 2} ${tx + tw + 9},${tt + 2} ${tx + tw / 2},${tt - dach}" fill="${DACH[wer]}"/>
<polygon points="${tx - 9},${tt + 2} ${tx + tw + 9},${tt + 2} ${tx + tw / 2},${tt - dach}" fill="url(#${p}d)"/>
<line x1="${tx + tw / 2}" y1="${tt - dach}" x2="${tx + tw / 2}" y2="${tt - dach - 22}" stroke="#3a2f26" stroke-width="2.5"/>
<polygon points="${tx + tw / 2 + 1},${tt - dach - 22} ${tx + tw / 2 + 22},${tt - dach - 16} ${tx + tw / 2 + 1},${tt - dach - 10}" fill="${wer === 0 ? "#e8b94f" : "#c9b4ea"}"/>
${mh > 0 ? `<rect x="${mx}" y="${mt}" width="${mw}" height="${mh}" fill="url(#${p}z)"/>${zinnen.join("")}<rect x="${mx}" y="${mt - 9}" width="${mw}" height="${mh + 9}" fill="#000" opacity="0.12"/>` : ""}
</g>
</svg>`;
}

/**
 * V85: Turmduell gegen Wirtin Rosi. Start setzt die Sperre (Rast oder 50 Schritte); Sieg → Gold.
 * `fertig` kehrt ins Gasthaus zurück.
 */
export function zeigeKartenspiel(app: App, fertig: () => void): void {
  const s = app.spiel!;
  const d = starteDuell(s);
  app.speichern();
  let meldung = "Ihr fangt an. Spielt eine Karte mit ✚!";
  let warten: number | undefined;
  const tempo = () => TEMPO[app.einstellungen.kampfTempo].faktor;

  app.zeige("Turmduell", (wurzel) => {
    const seite = el("div", "duell");
    wurzel.append(seite);

    function anzeige(sd: DuellSeite, name: string, wer: 0 | 1): HTMLElement {
      const p = el("div", `duell-seite${d.dran === wer && d.sieger === null ? " dran" : ""}${wer === 1 ? " rosi" : ""}`);
      p.append(el("div", "duell-name", name));
      const bau = el("div", "duell-bau");
      bau.innerHTML = bauSvg(sd.turm, sd.mauer, wer);
      const beschriftung = el("div", "duell-bau-text");
      beschriftung.append(el("span", "duell-wert turm", `🏰 ${sd.turm} / ${TURM_ZIEL}`), el("span", "duell-wert mauer", `🧱 ${sd.mauer}`));
      beschriftung.firstElementChild!.setAttribute("title", "Turm");
      beschriftung.lastElementChild!.setAttribute("title", "Mauer");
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

    /** Karte mit Bild, Kosten, Name & kurzem Text; in der Hand (i ≠ null) mit ✚ spielen und ✕ wegwerfen. */
    function karteEl(id: string, i: number | null): HTMLElement {
      const k = KARTE[id]!;
      const teuer = i !== null && !bezahlbar(d.seiten[0], id);
      const karte = el("div", `duell-karte ${k.farbe}${teuer ? " zu-teuer" : ""}`);
      karte.setAttribute("aria-label", `${k.name}: ${k.text.join(", ")}. Kostet ${k.kosten} ${NAME[k.farbe]}.`);
      const bild = el("div", "duell-karte-bild");
      const img = el("img");
      img.alt = "";
      img.src = `img/karte/${k.id}.webp`;
      img.addEventListener("error", () => img.remove());
      bild.append(img, el("span", "duell-karte-kosten", `${ZEICHEN[k.farbe]} ${k.kosten}`));
      const text = el("span", "duell-karte-text");
      for (const zeile of k.text) text.append(el("span", "", zeile));
      karte.append(bild, el("span", "duell-karte-name", k.name), text);
      if (i === null) return karte;
      const amZug = d.dran === 0 && d.sieger === null;
      const knoepfe = el("div", "duell-karte-knoepfe");
      const spielen = el("button", "knopf duell-spielen", "✚");
      spielen.type = "button";
      spielen.title = teuer ? `Zu teuer: ${k.kosten} ${NAME[k.farbe]} nötig` : "Spielen";
      spielen.setAttribute("aria-label", `${k.name} spielen`);
      spielen.disabled = !amZug || teuer;
      spielen.addEventListener("click", () => spiele({ art: "spielen", index: i }));
      const weg = el("button", "knopf duell-weg", "✕");
      weg.type = "button";
      weg.title = "Wegwerfen";
      weg.setAttribute("aria-label", `${k.name} wegwerfen`);
      weg.disabled = !amZug;
      weg.addEventListener("click", () => spiele({ art: "abwerfen", index: i }));
      knoepfe.append(spielen, weg);
      karte.append(knoepfe);
      // Antippen einer zu teuren Karte erklärt, warum ✚ nicht geht
      if (teuer && amZug) {
        bild.addEventListener("click", () => {
          ton.spiele("falsch");
          app.hinweis(`Zu teuer! Ihr braucht ${k.kosten} ${NAME[k.farbe]}.`);
        });
      }
      return karte;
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
      fuss.append(knopf("Regeln", "", regeln), knopf("Aufgeben", "", aufgeben));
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
        ? ["Gewonnen!", `Rosi lacht und gibt euch ${gold} Gold.`, "„Kommt morgen wieder!“"]
        : [`${GEGNERIN} gewinnt diesmal.`, "„Kommt morgen wieder!“"];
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
