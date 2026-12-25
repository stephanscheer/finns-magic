import type { Gebaeude, Gegenstand, Geraeusch } from "../../typen";
import { gegenstandWerte, RUCKSACK_PLAETZE, verkaufsPreis } from "../../engine/gegenstaende";
import { zauberSchule } from "../../regeln/klassen";
import {
  AUFTRAG_GEHOERT, betreteSchmiede, EDELSTEIN_PREIS, geruechtHeute, kaufeEdelstein, GASTHAUS_FACKEL, entgiftenPreis, gildeBeitreten, GILDE_BEITRAG, gildeZauber, heilenPreis, hoereGeruecht, istTot, kannZauberKaufen,
  kaufen, kaufeProviant, kaufeRaetselTipp, kaufeWare, RAETSEL_TIPP_PREIS, kaufeZauber, PROVIANT_PAKET, PROVIANT_PREIS, schmiedeTraenke, schmiedeWaren, SPENDE, spenden, tempelEntgiften,
  tempelHeilen, tempelWiederbeleben, trainiere, trainingsStand, verkaufen, wiederbelebenPreis, type Ergebnis,
} from "../../engine/stadt";
import { maxLp } from "../../regeln/formeln";
import { RAETSEL } from "../../daten/raetsel";
import { raetselVariante } from "../../engine/raetsel";
import { zerlegeSaetze } from "../vorlesen";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { el, gegenstandZeile, heldMarken, iconVon, knopf } from "../held/gegenstand";
import { ZUSTAND_NAME, zeigeHeldBogen } from "../held/heldbogen";
import { KARTEN_GOLD, kartenFrei } from "../../engine/kartenspiel";
import { GEGNERIN, zeigeKartenspiel } from "./kartenspiel";
import "./gebaeude.css";

const TITEL: Record<Gebaeude, string> = {
  schmiede: "Schmiede", gilde: "Magiergilde", tempel: "Tempel", training: "Trainingshalle", gasthaus: "Gasthaus",
};
const BILD: Record<Gebaeude, string> = {
  schmiede: "img/gebaeude-laden.webp", gilde: "img/gebaeude-laden.webp", training: "img/gebaeude-laden.webp",
  tempel: "img/gebaeude-tempel.webp", gasthaus: "img/gebaeude-gasthaus.webp",
};
const GRUSS: Record<Gebaeude, string> = {
  schmiede: "Waffen und Rüstungen! Was darf es sein?",
  gilde: "Willkommen in der Magiergilde.",
  tempel: "Hier heilen wir Wunden und Gift.",
  training: "Mit Erfahrung und Gold werdet ihr stärker.",
  gasthaus: "Setzt euch! Hier gibt es Essen, Neuigkeiten und Tipps für Rätsel.",
};

/** V75/V143: Esc, Pfeil nach unten oder S = „Hinaus“ */
export const HINAUS_TASTEN = new Set(["Escape", "ArrowDown", "s", "S"]);

/** V109: Schmiede-Reiter nach Warenart (Kaufen & Verkaufen) */
type WarenArt = "waffen" | "ruestung" | "sonstiges";
const WAREN_ARTEN: Record<WarenArt, string> = { waffen: "Waffen", ruestung: "Rüstungen", sonstiges: "Sonstiges" };
function warenArt(g: Gegenstand): WarenArt {
  const platz = gegenstandWerte(g).def.platz;
  if (platz === "nah" || platz === "fern") return "waffen";
  if (platz === "koerper" || platz === "schild" || platz === "helm") return "ruestung";
  return "sonstiges";
}

/** Drei Kartenbilder als Fächer in der Turmduell-Ankündigung (V95) */
const DUELL_VORSCHAU = ["drache", "burgmauer", "eule"] as const;

/** Schmiede, Magiergilde, Tempel, Trainingshalle, Gasthaus. */
export function zeigeGebaeude(app: App, g: Gebaeude, fertig: () => void): void {
  const s = app.spiel!;
  let held = 0;
  let schmiedeReiter: "kaufen" | "verkaufen" = "kaufen";
  // Stephan: „in der Schmiede zwischen Waffen, Rüstungen und Sonstiges wechseln“
  let schmiedeArt: WarenArt = "waffen";
  // Schmiede: 1. Besuch würfelt das Sortiment, nach 3 Kämpfen gibt es Nachschub (V49)
  const nachschub = g === "schmiede" && betreteSchmiede(s);
  if (g === "schmiede") app.speichern();
  /** `gruss` = Begrüßung (Lesetext, Silbenfarben); Kauf-Meldungen bleiben ungefärbt (V44) */
  let meldung: { text: string; ok: boolean; gruss?: true } = { text: nachschub ? "Neue Ware ist da!" : GRUSS[g], ok: true, gruss: true };
  let geruecht: string | null = null;

  app.zeige(TITEL[g], (wurzel) => {
    const seite = el("div", `geb geb-${g}`);
    const bild = el("div", "geb-bild");
    const img = el("img");
    img.alt = "";
    img.src = BILD[g];
    img.addEventListener("error", () => img.remove());
    bild.append(img);
    const menue = el("div", "geb-menue");
    seite.append(bild, menue);
    wurzel.append(seite);

    /** Absatz mit Lesetext (Silbenfarben laut Einstellung, V44) */
    const lese = (klasse: string, text: string): HTMLElement => {
      const p = el("p", klasse);
      p.append(app.lesetext(text));
      return p;
    };

    /** Aktion ausführen, Meldung zeigen, bei Erfolg speichern (Autosave nach Kauf, V11). */
    const tu = (e: Ergebnis, erfolgTon: Geraeusch = "muenzen") => {
      if (e.ok) {
        ton.spiele(erfolgTon);
        meldung = { text: e.text, ok: true };
        app.speichern();
      } else {
        meldung = { text: e.grund, ok: false };
      }
      zeichne();
    };

    function zeichne(): void {
      const liste = el("div", "geb-liste");
      const kopf = el("div", "geb-kopf");
      const kasse = el("div", "geb-kasse");
      const gold = el("span", "geb-geld");
      gold.append(iconVon("gold"), el("b", "", String(s.gold)));
      const steine = el("span", "geb-geld");
      steine.append(iconVon("edelstein"), el("b", "", String(s.edelsteine)));
      kasse.append(gold, steine);
      if (g === "gasthaus") kasse.append(el("span", "geb-proviant", `Proviant: ${s.proviant}`));
      if (g === "schmiede") kasse.append(el("span", "geb-proviant", `Rucksack ${s.rucksack.length} / ${RUCKSACK_PLAETZE}`));
      kopf.append(kasse);
      if (g === "gilde") kopf.append(heldenWahl());
      if (g === "schmiede") kopf.append(reiter());

      ({ schmiede, gilde, tempel, training, gasthaus })[g](liste);

      const fuss = el("div", "geb-fuss");
      const m = meldung.gruss ? lese("geb-meldung", meldung.text) : el("p", `geb-meldung${meldung.ok ? "" : " fehler"}`, meldung.text);
      fuss.append(m, knopf("Hinaus", "haupt", fertig));
      const alteListe = menue.querySelector(".geb-liste");
      const scroll = alteListe?.scrollTop ?? 0;
      menue.replaceChildren(kopf, liste, fuss);
      liste.scrollTop = scroll;
    }

    function heldenWahl(): HTMLElement {
      const r = el("div", "geb-helden");
      s.gruppe.forEach((h, i) => {
        r.append(knopf(h.name, i === held ? "aktiv" : "", () => {
          held = i;
          ton.spiele("klick");
          zeichne();
        }));
      });
      return r;
    }

    function reiter(): HTMLElement {
      const r = el("div", "geb-reiter");
      r.append(
        knopf("Kaufen", schmiedeReiter === "kaufen" ? "aktiv" : "", () => {
          schmiedeReiter = "kaufen";
          zeichne();
        }),
        knopf("Verkaufen", schmiedeReiter === "verkaufen" ? "aktiv" : "", () => {
          schmiedeReiter = "verkaufen";
          zeichne();
        }),
        knopf("Rucksack", "", () => zeigeHeldBogen(app, 0, zeichne)),
      );
      const arten = el("div", "geb-reiter geb-arten");
      for (const [art, name] of Object.entries(WAREN_ARTEN) as [WarenArt, string][]) {
        arten.append(
          knopf(name, schmiedeArt === art ? "aktiv" : "", () => {
            schmiedeArt = art;
            zeichne();
          }),
        );
      }
      const beide = el("div", "geb-reiter-stapel");
      beide.append(r, arten);
      return beide;
    }

    function zeile(inhalt: HTMLElement, rechts: (HTMLElement | string)[]): HTMLElement {
      const z = el("div", "geb-zeile");
      const r = el("div", "geb-rechts");
      for (const x of rechts) r.append(typeof x === "string" ? el("span", "geb-preis", x) : x);
      z.append(inhalt, r);
      return z;
    }

    /** Gegenstand-Zeile mit Porträt-Marken der Helden, denen er passt */
    function ware(ding: Gegenstand): HTMLElement {
      const z = gegenstandZeile(ding);
      const marken = heldMarken(s.gruppe, ding);
      if (marken) z.querySelector(".gg-text")!.append(marken);
      return z;
    }

    function schmiede(liste: HTMLElement): void {
      const passt = (g: Gegenstand) => warenArt(g) === schmiedeArt;
      if (schmiedeReiter === "kaufen") {
        const waren = schmiedeWaren(s);
        if (!waren.length) liste.append(el("p", "geb-leer", "Ausverkauft! Bald kommt neue Ware."));
        else if (!waren.some(passt) && schmiedeArt !== "sonstiges") liste.append(el("p", "geb-leer", "Davon ist gerade nichts da."));
        waren.forEach((angebot, i) => {
          if (!passt(angebot)) return;
          const preis = gegenstandWerte(angebot).preis;
          const k = knopf("Kaufen", "", () => tu(kaufeWare(s, i)));
          k.disabled = s.gold < preis;
          liste.append(zeile(ware(angebot), [`${preis} Gold`, k]));
        });
        // Tränke sind immer vorrätig
        for (const trank of schmiedeTraenke(s)) {
          if (!passt(trank)) continue;
          const preis = gegenstandWerte(trank).preis;
          const k = knopf("Kaufen", "", () => tu(kaufen(s, trank)));
          k.disabled = s.gold < preis;
          liste.append(zeile(ware(trank), [`${preis} Gold`, k]));
        }
        return;
      }
      if (!s.rucksack.some(passt)) liste.append(el("p", "geb-leer", "Davon ist nichts im Rucksack."));
      s.rucksack.forEach((ding, i) => {
        if (!passt(ding)) return;
        const preis = verkaufsPreis(ding);
        const k = knopf("Verkaufen", "", () => tu(verkaufen(s, i)));
        k.disabled = preis <= 0;
        const hinweis = preis > 0 ? `${preis} Gold` : gegenstandWerte(ding).def.art === "quest" ? AUFTRAG_GEHOERT : "behalten";
        liste.append(zeile(ware(ding), [hinweis, k]));
      });
    }

    function gilde(liste: HTMLElement): void {
      if (!s.gildeMitglied) {
        liste.append(lese("", `Nur Mitglieder dürfen Zauber lernen. Das kostet einmal ${GILDE_BEITRAG} Gold.`));
        const k = knopf("Mitglied werden", "haupt", () => tu(gildeBeitreten(s)));
        k.disabled = s.gold < GILDE_BEITRAG;
        liste.append(k);
        return;
      }
      // V92: Edelsteine für starke Zauber
      const stein = el("div", "gg-text");
      stein.append(el("div", "gg-name", "Edelstein"), el("div", "gg-werte", "Für starke Zauber wie Feuerball."));
      const steinKnopf = knopf("Kaufen", "", () => tu(kaufeEdelstein(s), "muenzen"));
      steinKnopf.disabled = s.gold < EDELSTEIN_PREIS;
      const steinZeile = zeile(stein, [`${EDELSTEIN_PREIS} Gold`, steinKnopf]);
      steinZeile.prepend(iconVon("edelstein"));
      liste.append(steinZeile);
      const h = s.gruppe[held]!;
      if (!zauberSchule(h.klasse)) {
        liste.append(el("p", "geb-leer", `${h.name} kann nicht zaubern.`));
        return;
      }
      for (const z of gildeZauber(h)) {
        const text = el("div", "gg-text");
        text.append(el("div", "gg-name", z.name), el("div", "gg-werte", `Stufe ${z.stufe} · ${z.zp} ZP${z.edelsteine ? ` + ${z.edelsteine} Edelstein` : ""}`), el("div", "gg-werte", z.text));
        const p = kannZauberKaufen(s, held, z.id);
        const rechts: (HTMLElement | string)[] = [];
        if (h.zauber.includes(z.id)) rechts.push(el("span", "geb-gelernt", "gelernt ✓"));
        else {
          rechts.push(`${z.preis} Gold`);
          const k = knopf("Lernen", "", () => tu(kaufeZauber(s, held, z.id), "richtig"));
          k.disabled = !p.ok;
          rechts.push(k);
          if (!p.ok && h.stufe < z.stufe) text.append(el("div", "gg-grund", p.grund));
        }
        liste.append(zeile(text, rechts));
      }
    }

    function tempel(liste: HTMLElement): void {
      s.gruppe.forEach((h, i) => {
        const text = el("div", "gg-text");
        const zust = h.zustaende.length ? h.zustaende.map((z) => ZUSTAND_NAME[z]).join(", ") : "gesund";
        text.append(el("div", "gg-name", h.name), el("div", "gg-werte", `Lebenspunkte ${h.lp} / ${maxLp(h)} · ${zust}`));
        const rechts: HTMLElement[] = [];
        if (istTot(h)) {
          const preis = wiederbelebenPreis(s, h);
          const k = knopf(preis ? `Beleben: ${preis} Gold` : "Beleben: gratis", "haupt", () => tu(tempelWiederbeleben(s, i), "heilen"));
          k.disabled = s.gold < preis;
          rechts.push(k);
        } else {
          const heilen = heilenPreis(h);
          if (heilen) {
            const k = knopf(`Heilen: ${heilen} Gold`, "", () => tu(tempelHeilen(s, i), "heilen"));
            k.disabled = s.gold < heilen;
            rechts.push(k);
          }
          const gift = entgiftenPreis(h);
          if (gift) {
            const k = knopf(`Entgiften: ${gift} Gold`, "", () => tu(tempelEntgiften(s, i), "heilen"));
            k.disabled = s.gold < gift;
            rechts.push(k);
          }
        }
        liste.append(zeile(text, rechts));
      });
      const spende = el("div", "geb-spende");
      spende.append(lese("", "Eine Spende bringt euch Segen."));
      const k = knopf(`Spenden: ${SPENDE} Gold`, "haupt", () => tu(spenden(s), "zauber-segen"));
      k.disabled = s.gold < SPENDE;
      spende.append(k);
      liste.append(spende);
    }

    function training(liste: HTMLElement): void {
      s.gruppe.forEach((h, i) => {
        const t = trainingsStand(h);
        const text = el("div", "gg-text");
        text.append(el("div", "gg-name", `${h.name} · Stufe ${h.stufe}`), el("div", "gg-werte", `Erfahrung ${h.ep} / ${t.schwelle} · Kosten ${t.kosten} Gold`));
        if (t.epFehlen > 0) text.append(el("div", "gg-werte", `Noch ${t.epFehlen} Erfahrung nötig.`));
        const k = knopf("Trainieren", "haupt", () => tu(trainiere(s, i), "stufe"));
        k.disabled = t.epFehlen > 0 || s.gold < t.kosten || istTot(h);
        liste.append(zeile(text, [k]));
      });
    }

    function gasthaus(liste: HTMLElement): void {
      // V85/V86/V95: Turmduell mit Wirtin Rosi – groß oben angekündigt, einmal je Spieltag
      const frei = kartenFrei(s);
      const duell = el("div", `geb-duell${frei ? "" : " gespielt"}`);
      const faecher = el("div", "geb-duell-karten");
      for (const id of DUELL_VORSCHAU) {
        const img = el("img");
        img.alt = "";
        img.src = `img/karte/${id}.webp`;
        img.addEventListener("error", () => img.remove());
        faecher.append(img);
      }
      const dt = el("div", "geb-duell-text");
      dt.append(el("div", "geb-duell-titel", `🏰 Turmduell mit ${GEGNERIN}`));
      if (frei) {
        dt.append(
          lese("geb-duell-satz", "Baut euren Turm höher als Rosi!"),
          lese("geb-duell-satz", `Wer gewinnt, bekommt ${KARTEN_GOLD} Gold.`),
          knopf("Spielen", "haupt gross pfeil-vor", () => zeigeKartenspiel(app, () => zeigeGebaeude(app, g, fertig))),
        );
      } else {
        dt.append(lese("geb-duell-satz", "Ihr habt gerade gespielt. Kommt morgen wieder!"));
      }
      duell.append(faecher, dt);
      liste.append(duell);

      const proviant = el("div", "geb-zeile");
      const text = el("div", "gg-text");
      text.append(el("div", "gg-name", `${PROVIANT_PAKET} Proviant`), el("div", "gg-werte", "Für eine Rast braucht ihr Proviant."));
      const k = knopf("Proviant kaufen", "", () => tu(kaufeProviant(s)));
      k.disabled = s.gold < PROVIANT_PREIS;
      const rechts = el("div", "geb-rechts");
      rechts.append(el("span", "geb-preis", `${PROVIANT_PREIS} Gold`), k);
      proviant.append(text, rechts);
      liste.append(proviant);

      // V63: Fackeln (stapeln im Rucksack)
      const fackelPreis = gegenstandWerte(GASTHAUS_FACKEL).preis;
      const fk = knopf("Kaufen", "", () => tu(kaufen(s, GASTHAUS_FACKEL)));
      fk.disabled = s.gold < fackelPreis;
      liste.append(zeile(ware(GASTHAUS_FACKEL), [`${fackelPreis} Gold`, fk]));

      // V99: ein Gerücht je Spieltag; heute schon gehört → es steht da, neues gibt es morgen
      const gerueche = el("div", "geb-geruecht");
      const heute = geruecht ?? geruechtHeute(s);
      if (heute) {
        const p = el("p", "geb-geruecht-text");
        p.append("„", app.lesetext(heute), "“");
        gerueche.append(p, lese("geb-geruecht-morgen", "Morgen gibt es ein neues Gerücht."));
      } else {
        gerueche.append(knopf("Gerücht hören", "haupt", () => {
          geruecht = hoereGeruecht(s);
          app.speichern();
          zeichne();
        }));
      }
      liste.append(gerueche);

      // V142: Tipps zu Rätseln, die noch offen sind – im Rätsel steht der Tipp dann gleich da
      for (const id of s.raetselOffen ?? []) {
        const r = RAETSEL[id];
        if (!r) continue;
        const v = raetselVariante(r, s.schwierigkeit);
        const text = el("div", "gg-text geb-tipp");
        text.append(lese("gg-name", raetselFrage(v.frage)));
        if (s.raetselTipps?.includes(id)) {
          text.append(lese("gg-werte", `Tipp: ${v.hilfen[0]!}`));
          liste.append(zeile(text, []));
        } else {
          text.append(lese("gg-werte", `${GEGNERIN} kennt einen Tipp dafür.`));
          const k = knopf("Tipp kaufen", "", () => tu(kaufeRaetselTipp(s, id)));
          k.disabled = s.gold < RAETSEL_TIPP_PREIS;
          liste.append(zeile(text, [`${RAETSEL_TIPP_PREIS} Gold`, k]));
        }
      }
    }

    zeichne();
    // V75: Esc = „Hinaus“ (offener Dialog darüber, z. B. Eltern-Menü, schließt zuerst sich selbst)
    // Stephan: „mit dem Pfeil nach unten die Schmiede verlassen“ – wie ein Schritt zurück auf die Straße
    const taste = (ev: KeyboardEvent) => {
      if (!HINAUS_TASTEN.has(ev.key) || app.dialogOffen) return;
      ev.preventDefault();
      fertig();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
}

/** V142: die eigentliche Frage eines Rätsels (letzter Fragesatz; nur „Was bin ich?“ → mit dem Satz davor). */
function raetselFrage(frage: string[]): string {
  const saetze = frage.flatMap(zerlegeSaetze).map((t) => t.replace(/^[„“"]+|[„“"]+$/g, ""));
  const i = saetze.findLastIndex((t) => t.includes("?"));
  if (i < 0) return saetze.at(-1) ?? "";
  return i > 0 && saetze[i]!.split(" ").length <= 3 ? `${saetze[i - 1]!} ${saetze[i]!}` : saetze[i]!;
}
