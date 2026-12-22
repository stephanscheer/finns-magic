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
/** Symbol vor einer Kartenzeile (Stephan: „Mauer kann ja auch das Symbol beinhalten“), wie auf dem Spielfeld */
const ZEILEN_SYMBOL: [RegExp, string][] = [
  [/Turm/, "🏰"],
  [/Mauer/, "🧱"],
  [/Schaden/, "💥"],
  [/Steinbruch/, "⛏️"],
  [/\bSteine/, ZEICHEN.steine],
  [/Stall|Tiere/, ZEICHEN.tiere],
  [/Magie|Edelsteine/, ZEICHEN.edelsteine],
];
function mitSymbol(zeile: string): string {
  const s = ZEILEN_SYMBOL.find(([re]) => re.test(zeile))?.[1];
  return s ? `${s} ${zeile}` : zeile;
}
/** Mauer in voller Höhe der Anzeige */
const MAUER_SKALA = 40;
const KI_MS = 1100;
/** Dachfarbe je Seite: Gruppe rot, Rosi lila */
const DACH = ["#b13a2c", "#6a4c93"] as const;

export const REGELN = [
  "Ihr und Rosi baut jeder einen Turm.",
  `Wer zuerst einen Turm mit ${TURM_ZIEL} hat, gewinnt. Oder wer den anderen Turm umwirft.`,
  "Jede Karte kostet Steine, Edelsteine oder Tiere. Die Farbe zeigt, was sie kostet.",
  "Schaden trifft erst die Mauer, dann den Turm.",
  "Mit ✚ spielt ihr eine Karte. Mit ✕ werft ihr sie weg.",
];

/** Fahnenfarbe je Seite */
const FAHNE = ["#e8b94f", "#c9b4ea"] as const;
const KONTUR = "#1b140f";

/**
 * Burgturm & Mauer als SVG (V85, Stephan: „Turm und Mauer schöner“); Höhen aus den Werten.
 * Turm: Sockel, Steinquader mit Rundung, erleuchtete Bogenfenster, Holztor, Wehrgang mit Konsolen,
 * Kegeldach mit Schindeln, wehende Fahne. Mauer: Ziegel, Steinabdeckung, Zinnen, Schießscharten.
 * Boden & Hügel reichen über die viewBox hinaus (Fläche füllt die Breite). Mauer immer zur Mitte hin:
 * Rosis Seite gespiegelt. `p` = eindeutiges Präfix für Muster-ids.
 */
function bauSvg(turm: number, mauer: number, wer: 0 | 1): string {
  const p = `duell${wer}`;
  const boden = 286;
  const tx = 24;
  const tw = 76;
  const mitteT = tx + tw / 2;
  const th = 18 + Math.min(1, turm / TURM_ZIEL) * 170;
  const tt = boden - th;
  const dach = 62;
  const kranz = tt - 10;
  const mx = 122;
  const mw = 66;
  const mh = mauer > 0 ? 10 + Math.min(1, mauer / MAUER_SKALA) * 140 : 0;
  const mt = boden - mh;

  // Wehrgang-Konsolen unter dem Kranz
  const konsolen: string[] = [];
  for (let x = tx - 4; x < tx + tw + 4; x += 10) konsolen.push(`<path d="M${x} ${tt} h6 l-1 6 h-4 z" fill="#5d554b" stroke="${KONTUR}" stroke-width="0.8"/>`);
  // erleuchtete Bogenfenster, alle 50 Einheiten, nicht über dem Tor
  const fenster: string[] = [];
  for (let y = tt + 26; y < boden - 52; y += 50) {
    fenster.push(
      `<circle cx="${mitteT}" cy="${y + 6}" r="13" fill="url(#${p}glut)"/>`,
      `<path d="M${mitteT - 7} ${y + 14} v-11 a7 7 0 0 1 14 0 v11 z" fill="#f4c65a" stroke="${KONTUR}" stroke-width="2"/>`,
      `<path d="M${mitteT} ${y - 4} v18 M${mitteT - 7} ${y + 5} h14" stroke="#7a5320" stroke-width="1.4"/>`,
    );
  }
  const tor =
    th > 44
      ? `<path d="M${mitteT - 10} ${boden} v-17 a10 10 0 0 1 20 0 v17 z" fill="#6b4423" stroke="${KONTUR}" stroke-width="2"/>` +
        `<path d="M${mitteT - 4} ${boden} v-25 M${mitteT + 4} ${boden} v-25" stroke="#4a2e17" stroke-width="1.4"/>` +
        `<circle cx="${mitteT + 5}" cy="${boden - 10}" r="1.5" fill="#d9b25e"/>`
      : "";
  // Mauer: Zinnen, Abdeckung, Schießscharten
  const zinnen: string[] = [];
  const scharten: string[] = [];
  if (mh > 0) {
    for (let x = mx; x + 11 <= mx + mw + 0.5; x += 18.3) {
      zinnen.push(
        `<rect x="${x}" y="${mt - 12}" width="11" height="12" fill="url(#${p}z)" stroke="${KONTUR}" stroke-width="1.2"/>`,
        `<rect x="${x - 1}" y="${mt - 14}" width="13" height="3.5" fill="#8d857a" stroke="${KONTUR}" stroke-width="1"/>`,
      );
    }
    if (mh > 46) for (const x of [mx + 18, mx + mw - 18]) scharten.push(`<rect x="${x - 2}" y="${mt + 14}" width="4" height="16" rx="2" fill="${KONTUR}"/>`);
  }
  const huegel = wer === 0 ? "#1f2a24" : "#231f2c";
  return `<svg class="duell-bau-svg" viewBox="0 0 210 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<defs>
<pattern id="${p}s" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#3e3831"/><rect x="0.8" y="0.8" width="22.4" height="6.6" rx="1.6" fill="#9a9081"/><rect x="-11.2" y="8.8" width="22.4" height="6.6" rx="1.6" fill="#8a8072"/><rect x="12.8" y="8.8" width="22.4" height="6.6" rx="1.6" fill="#a59b8e"/></pattern>
<pattern id="${p}z" width="18" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="10" fill="#4a2a1f"/><rect x="0.6" y="0.6" width="16.8" height="3.8" rx="0.8" fill="#a5553b"/><rect x="-8.4" y="5.6" width="16.8" height="3.8" rx="0.8" fill="#8f4630"/><rect x="9" y="5.6" width="16.8" height="3.8" rx="0.8" fill="#b2603f"/></pattern>
<pattern id="${p}sch" width="10" height="8" patternUnits="userSpaceOnUse"><rect width="10" height="8" fill="${DACH[wer]}"/><path d="M0 8 a5 5 0 0 1 10 0" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="1.2"/><path d="M-5 4 a5 5 0 0 1 10 0 M5 4 a5 5 0 0 1 10 0" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="1.2"/></pattern>
<linearGradient id="${p}r" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.38" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.62" stop-color="#fff" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></linearGradient>
<linearGradient id="${p}d" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.4" stop-color="#fff" stop-opacity="0.28"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></linearGradient>
<linearGradient id="${p}m" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.1"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient>
<radialGradient id="${p}glut"><stop offset="0" stop-color="#ffd36b" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
</defs>
<g${wer === 1 ? ' transform="translate(210 0) scale(-1 1)"' : ""}>
<path d="M-600 ${boden} L-600 236 Q-300 200 -60 236 Q40 214 120 238 Q190 222 260 234 Q520 206 810 236 L810 ${boden} Z" fill="${huegel}"/>
<rect x="-600" y="${boden}" width="1410" height="14" fill="#2f4a22"/>
<rect x="-600" y="${boden}" width="1410" height="3" fill="#4c7a35"/>
<rect x="${tx - 6}" y="${boden - 12}" width="${tw + 12}" height="12" fill="#5a5248" stroke="${KONTUR}" stroke-width="1.5"/>
<rect x="${tx}" y="${tt}" width="${tw}" height="${th - 12}" fill="url(#${p}s)"/>
<rect x="${tx}" y="${tt}" width="${tw}" height="${th - 12}" fill="url(#${p}r)" stroke="${KONTUR}" stroke-width="1.5"/>
${fenster.join("")}${tor}${konsolen.join("")}
<rect x="${tx - 7}" y="${kranz}" width="${tw + 14}" height="10" fill="#7d7468" stroke="${KONTUR}" stroke-width="1.5"/>
<polygon points="${tx - 12},${kranz} ${tx + tw + 12},${kranz} ${mitteT},${kranz - dach}" fill="url(#${p}sch)"/>
<polygon points="${tx - 12},${kranz} ${tx + tw + 12},${kranz} ${mitteT},${kranz - dach}" fill="url(#${p}d)" stroke="${KONTUR}" stroke-width="1.5" stroke-linejoin="round"/>
<line x1="${mitteT}" y1="${kranz - dach}" x2="${mitteT}" y2="${kranz - dach - 28}" stroke="#3a2f26" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="${mitteT}" cy="${kranz - dach - 29}" r="2.4" fill="#d9b25e"/>
<path d="M${mitteT + 1} ${kranz - dach - 26} c8 -5 14 4 24 -1 v13 c-10 5 -16 -4 -24 1 z" fill="${FAHNE[wer]}" stroke="${KONTUR}" stroke-width="1"/>
${
  mh > 0
    ? `<rect x="${mx}" y="${mt}" width="${mw}" height="${mh}" fill="url(#${p}z)"/>` +
      `<rect x="${mx}" y="${mt}" width="${mw}" height="${mh}" fill="url(#${p}m)" stroke="${KONTUR}" stroke-width="1.5"/>` +
      `<rect x="${mx - 2}" y="${mt - 3}" width="${mw + 4}" height="5" fill="#8d857a" stroke="${KONTUR}" stroke-width="1.2"/>` +
      zinnen.join("") +
      scharten.join("") +
      `<rect x="${mx - 3}" y="${boden - 7}" width="${mw + 6}" height="7" fill="#5a5248" stroke="${KONTUR}" stroke-width="1.2"/>`
    : ""
}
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
      for (const zeile of k.text) text.append(el("span", "", mitSymbol(zeile)));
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
