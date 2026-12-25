import type { ZauberDef } from "../../typen";
import { ZAUBER } from "../../daten/zauber";
import { maxZp } from "../../regeln/formeln";
import { fernZauberVon, istAngriffsZauber } from "../../engine/zauber";
import { zauberSchule } from "../../regeln/klassen";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { el, knopf } from "../held/gegenstand";
import "./zauberbuch.css";

/** Wann ein Zauber geht */
export const EINSATZ_NAME = { kampf: "im Kampf", erkundung: "beim Erkunden", beide: "im Kampf und beim Erkunden" } as const;
const EINSATZ_ZEICHEN = { kampf: "⚔️", erkundung: "🧭", beide: "⚔️🧭" } as const;
type Filter = "alle" | "kampf" | "erkundung";
const FILTER: { id: Filter; zeichen: string; name: string }[] = [
  { id: "alle", zeichen: "📖", name: "Alle" },
  { id: "kampf", zeichen: "⚔️", name: "Kampf" },
  { id: "erkundung", zeichen: "🧭", name: "Erkunden" },
];

export type BuchOptionen = {
  /** Held, dessen Buch zuerst offen ist (Index in der Gruppe) */
  held: number;
  /** wählbare Zauberer als Lesezeichen; fehlt → nur `held` */
  helden?: number[];
  /** „ansehen“ = nur lesen; sonst Knopf „Zaubern“, wenn `grund` null liefert */
  modus: "ansehen" | "kampf" | "erkundung";
  grund?: (held: number, id: string) => string | null;
  /** Zauber gewählt; das Buch ist dann schon zu */
  zaubere?: (held: number, id: string) => void;
  /** Buch ohne Zauber geschlossen */
  zu?: () => void;
};

/**
 * V87: Zauberbuch als aufgeschlagenes Buch (Vorbild: klassische Strategiespiele) – links Bilder aller Zauber der Schule
 * (gelernte farbig, noch nicht gelernte blass mit Schloss), rechts der gewählte Zauber groß mit Text, Kosten & „Zaubern“.
 * Lesezeichen oben: Zauberer wechseln; Reiter rechts: Alle | Kampf | Erkunden. Esc schließt.
 * Gibt „Buch schließen“ zurück (für Bildschirme, die Tasten selbst abfangen, z. B. den Held-Bogen).
 */
export function zeigeZauberbuch(app: App, o: BuchOptionen): () => void {
  const s = app.spiel!;
  let held = o.held;
  let filter: Filter = o.modus === "kampf" ? "kampf" : o.modus === "erkundung" ? "erkundung" : "alle";
  let gewaehlt: string | null = null;
  let offen = true;

  const schliesseDialog = app.dialog((d, schliessen) => {
    d.classList.add("zb-dialog");
    const zu = () => {
      if (!offen) return;
      offen = false;
      schliessen();
      o.zu?.();
    };

    const passt = (z: ZauberDef) => filter === "alle" || z.einsatz === filter || z.einsatz === "beide";
    const zauberDerSchule = (): ZauberDef[] => {
      const schule = zauberSchule(s.gruppe[held]!.klasse);
      return Object.values(ZAUBER)
        .filter((z) => z.schule === schule && passt(z))
        .sort((a, b) => a.stufe - b.stufe || a.zp - b.zp);
    };
    const grund = (id: string): string | null => {
      const h = s.gruppe[held]!;
      if (!h.zauber.includes(id)) return `Noch nicht gelernt. In der Magiergilde ab Stufe ${ZAUBER[id]!.stufe}.`;
      return o.modus === "ansehen" ? null : (o.grund?.(held, id) ?? null);
    };

    function startwahl(): void {
      const h = s.gruppe[held]!;
      const liste = zauberDerSchule();
      if (gewaehlt && liste.some((z) => z.id === gewaehlt)) return;
      gewaehlt =
        liste.find((z) => h.zauber.includes(z.id) && grund(z.id) === null)?.id ??
        liste.find((z) => h.zauber.includes(z.id))?.id ??
        liste[0]?.id ??
        null;
    }

    function zeichne(): void {
      startwahl();
      const h = s.gruppe[held]!;
      const buch = el("div", "zb-buch");

      // Lesezeichen: Zauberer wechseln
      const helden = o.helden ?? [held];
      if (helden.length > 1) {
        const bander = el("div", "zb-lesezeichen");
        for (const i of helden) {
          const b = knopf(s.gruppe[i]!.name, i === held ? "aktiv" : "", () => {
            held = i;
            gewaehlt = null;
            ton.spiele("klick");
            zeichne();
          });
          bander.append(b);
        }
        buch.append(bander);
      }

      // linke Seite: Kopf + Bilder der Zauber
      const links = el("div", "zb-seite zb-links");
      const kopf = el("div", "zb-kopf");
      const bild = el("img", "zb-portraet");
      bild.src = `img/portraet-${h.id}.webp`;
      bild.alt = "";
      const kt = el("div", "zb-kopf-text");
      kt.append(el("div", "zb-held", h.name), el("div", "zb-zp", `✨ ${h.zp} / ${maxZp(h)} Zauberpunkte`));
      if (s.edelsteine || Object.values(ZAUBER).some((z) => z.edelsteine)) kt.append(el("div", "zb-zp", `💎 ${s.edelsteine} Edelsteine`));
      kopf.append(bild, kt);
      const raster = el("div", "zb-raster");
      const liste = zauberDerSchule();
      if (!liste.length) raster.append(el("p", "zb-leer", "Hier steht noch nichts."));
      for (const z of liste) {
        const gelernt = h.zauber.includes(z.id);
        const g = grund(z.id);
        const kachel = el("button", `zb-zauber${gelernt ? "" : " fremd"}${gelernt && g ? " geht-nicht" : ""}${z.id === gewaehlt ? " gewaehlt" : ""}`);
        kachel.type = "button";
        kachel.setAttribute("aria-label", `${z.name}${gelernt ? "" : " (noch nicht gelernt)"}`);
        const rahmen = el("span", "zb-icon");
        const img = el("img");
        img.alt = "";
        img.src = `img/zauber/${z.id}.webp`;
        img.addEventListener("error", () => img.remove());
        rahmen.append(img);
        if (!gelernt) rahmen.append(el("span", "zb-schloss", "🔒"));
        else if (fernZauberVon(h) === z.id) rahmen.append(el("span", "zb-fern-marke", "🏹"));
        kachel.append(rahmen, el("span", "zb-name", z.name), el("span", "zb-kosten", gelernt ? `${z.zp} ZP${z.edelsteine ? ` · ${z.edelsteine}💎` : ""}` : `Stufe ${z.stufe}`));
        kachel.addEventListener("click", () => {
          gewaehlt = z.id;
          ton.spiele("klick");
          zeichne();
        });
        kachel.addEventListener("dblclick", () => {
          if (o.modus !== "ansehen" && !grund(z.id)) waehle(z.id);
        });
        raster.append(kachel);
      }
      links.append(kopf, raster);

      // rechte Seite: gewählter Zauber groß
      const rechts = el("div", "zb-seite zb-rechts");
      if (gewaehlt) {
        const z = ZAUBER[gewaehlt]!;
        const gelernt = h.zauber.includes(z.id);
        const g = grund(z.id);
        const gross = el("div", `zb-gross${gelernt ? "" : " fremd"}`);
        const img = el("img");
        img.alt = "";
        img.src = `img/zauber/${z.id}.webp`;
        img.addEventListener("error", () => img.remove());
        gross.append(img);
        const titel = el("h2", "zb-titel");
        titel.append(app.lesetext(z.name));
        const text = el("p", "zb-text");
        text.append(app.lesetext(z.text));
        const werte = el("ul", "zb-werte");
        werte.append(
          el("li", "", `${EINSATZ_ZEICHEN[z.einsatz]} ${EINSATZ_NAME[z.einsatz]}`),
          el("li", "", `✨ ${z.zp} Zauberpunkt${z.zp === 1 ? "" : "e"}${z.edelsteine ? ` · 💎 ${z.edelsteine} Edelstein${z.edelsteine > 1 ? "e" : ""}` : ""}`),
          el("li", "", `Stufe ${z.stufe}`),
        );
        rechts.append(gross, titel, text, werte);
        // V147: Zauber für den Fernangriff der Gruppe festlegen (noch einmal tippen = keinen Zauber)
        if (gelernt && istAngriffsZauber(z)) {
          const fern = fernZauberVon(h) === z.id;
          const fk = knopf(fern ? "🏹 Fernangriff ✓" : "🏹 Für Fernangriff", fern ? "zb-fern aktiv" : "zb-fern", () => {
            h.fernZauber = fern ? "" : z.id;
            app.speichern();
            ton.spiele("klick");
            zeichne();
          });
          fk.setAttribute("aria-pressed", String(fern));
          rechts.append(fk, el("p", "zb-fern-text", fern ? `Beim Fernangriff zaubert ${h.name} das.` : `Beim Fernangriff zaubert ${h.name} ${fernZauberVon(h) ? ZAUBER[fernZauberVon(h)!]!.name : "nichts"}.`));
        }
        if (g) rechts.append(el("p", "zb-grund", g));
        if (o.modus !== "ansehen" && gelernt) {
          const k = knopf("✨ Zaubern", "haupt zb-los", () => waehle(z.id));
          k.disabled = !!g;
          rechts.append(k);
        }
      } else {
        rechts.append(el("p", "zb-leer", `${h.name} kann nicht zaubern.`));
      }

      // Reiter am rechten Rand
      const reiter = el("div", "zb-reiter");
      for (const f of FILTER) {
        const r = el("button", `zb-reiter-knopf${f.id === filter ? " aktiv" : ""}`);
        r.type = "button";
        r.title = f.name;
        r.setAttribute("aria-label", f.name);
        r.append(el("span", "", f.zeichen), el("span", "zb-reiter-wort", f.name));
        r.addEventListener("click", () => {
          filter = f.id;
          ton.spiele("klick");
          zeichne();
        });
        reiter.append(r);
      }

      const schliessKnopf = el("button", "zb-zu", "✕");
      schliessKnopf.type = "button";
      schliessKnopf.title = "Buch schließen";
      schliessKnopf.setAttribute("aria-label", "Buch schließen");
      schliessKnopf.addEventListener("click", zu);

      buch.append(links, el("div", "zb-ruecken"), rechts, reiter, schliessKnopf);
      d.replaceChildren(buch);
    }

    function waehle(id: string): void {
      offen = false;
      schliessen();
      o.zaubere?.(held, id);
    }

    zeichne();
    ton.spiele("klick");
    const taste = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      zu();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
  return () => {
    if (!offen) return;
    offen = false;
    schliesseDialog();
    o.zu?.();
  };
}
