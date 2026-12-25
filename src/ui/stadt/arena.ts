import type { ArenaKampf } from "../../typen";
import { arenaZustand } from "../../engine/arena";
import { gegenstandName } from "../../engine/gegenstaende";
import { ton } from "../../ton/ton";
import { ARENA_KAEMPFE } from "../../welt/arena";
import type { App } from "../app";
import { el, knopf } from "../held/gegenstand";
import { HINAUS_TASTEN } from "./gebaeude";
import "./arena.css";

/** „30 Gold + Silberring“ */
function preisText(k: ArenaKampf): string {
  return k.preis
    .map((b) => ("gold" in b ? `${b.gold[0]} Gold` : "gegenstand" in b ? gegenstandName({ def: b.gegenstand }) : ""))
    .filter(Boolean)
    .join(" + ");
}

/**
 * V83: Arena-Auswahl als Dialog – Gruß der Kampfmeisterin, darunter die Leiter der Kämpfe
 * (gewonnen ✓ = Übung, offen = Preis, zu = 🔒). `fertig(nr)` mit gewähltem Kampf, `null` = „Jetzt nicht“ (auch Esc).
 */
export function zeigeArena(app: App, text: string[], fertig: (nr: number | null) => void): void {
  const s = app.spiel!;
  app.dialog((d, schliessen) => {
    d.classList.add("arena-dialog");
    const gruss = el("div", "arena-gruss");
    for (const absatz of text) {
      const p = el("p");
      p.append(app.lesetext(app.namen(absatz)));
      gruss.append(p);
    }
    let fertigGemeldet = false;
    const los = (nr: number | null) => {
      if (fertigGemeldet) return;
      fertigGemeldet = true;
      if (nr !== null) ton.spiele("klick");
      schliessen();
      fertig(nr);
    };
    const liste = el("div", "arena-liste");
    let erster: HTMLButtonElement | null = null;
    ARENA_KAEMPFE.forEach((k, nr) => {
      const zustand = arenaZustand(s, nr);
      const zeile = el("div", `arena-zeile ${zustand}`);
      const info = el("div", "arena-info");
      info.append(el("div", "arena-name", zustand === "gewonnen" ? `✓ ${k.name}` : k.name), el("div", "arena-gegner", k.gegner));
      const hinweis =
        zustand === "gewonnen" ? "Gewonnen! Noch mal üben?" : zustand === "zu" ? "🔒 Erst den Kampf davor gewinnen." : `Ab Stufe ${k.stufe} · Preis: ${preisText(k)}`;
      info.append(el("div", "arena-hinweis", hinweis));
      const b = knopf(zustand === "zu" ? "Gesperrt" : "Kämpfen", zustand === "offen" ? "haupt" : "", () => los(nr));
      b.disabled = zustand === "zu";
      if (zustand === "offen") erster ??= b;
      zeile.append(info, b);
      liste.append(zeile);
    });
    const reihe = el("div", "knopfreihe");
    const nein = knopf("Jetzt nicht", "", () => los(null));
    reihe.append(nein);
    d.append(gruss, liste, reihe);
    ((erster as HTMLButtonElement | null) ?? nein).focus({ preventScroll: true });
    const taste = (ev: KeyboardEvent) => {
      if (!HINAUS_TASTEN.has(ev.key)) return;
      ev.preventDefault();
      los(null);
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
}
