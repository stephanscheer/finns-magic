import type { Beute, Einstellungen, KampfErgebnis, KampfStart, MonsterBild } from "../../typen";
import { erzeugeSichtfenster } from "../../ansicht/sichtfenster";
import { BREITE, HOEHE, monsterRechteck, type MonsterImBild, type Rechteck } from "../../ansicht/renderer";
import { werteVon } from "../../engine/kampf/zustand";
import { ZAUBER } from "../../daten/zauber";
import { anzahlVon, gegenstandName, wuerfleBeute } from "../../engine/gegenstaende";
import {
  aktiverHeld, benutzbarImKampf, benutzenGrund, handle, kannAktion, schnellkampf, starteKampf, waehleZiel, weiter, zauberGrund,
  type Drehung, type HeldAktion, type KampfEreignis,
} from "../../engine/kampf";
import { GEGENSTAENDE } from "../../daten/gegenstaende";
import { aktuelleKarte } from "../../engine/spiel";
import { kannZaubern, zielGrund } from "../../engine/zauber";
import { sichtfeld } from "../../engine/welt/sicht";
import { ton } from "../../ton/ton";
import type { App } from "../app";
import { zeigeFund } from "../fund/fund";
import { zeigeZauberbuch } from "../zauber/zauberbuch";
import { arenaEnde } from "../../engine/arena";
import { portraetLeiste } from "../portraets";
import "./kampf.css";

type Anzeige = { bild: MonsterBild; toenung?: string; entfernung: number; spalte: -1 | 0 | 1; blinkt: boolean; deckkraft: number };
type KnopfArt = HeldAktion["art"] | "schnell";

const TEXT_MS = 650;
const SCHRITT_MS = 160;
const ENDE_MS = 1400;
const ENDGEGNER_BLENDE_MS = 600;
type KampfTempo = Einstellungen["kampfTempo"];
/** V62: Faktor auf alle Kampf-Pausen & Effekte (auch Turmduell, V85) */
export const TEMPO: Record<KampfTempo, { faktor: number; zeichen: string; name: string }> = {
  normal: { faktor: 1, zeichen: "▶", name: "normal" },
  schnell: { faktor: 0.5, zeichen: "⏩", name: "schnell" },
  blitz: { faktor: 0.25, zeichen: "⚡", name: "blitz" },
};
const DREHUNG_TEXT: Record<Drehung, string> = {
  links: "Die Monster kommen von links!",
  rechts: "Die Monster kommen von rechts!",
  hinten: "Die Monster kommen von hinten!",
};

/**
 * Kampfbildschirm. Setzt app.spiel.kampf beim Start (V11), räumt ihn am Ende weg,
 * verteilt EP, würfelt Beute & zeigt Fund (zeigeFund), setzt kampf.flag bei Sieg. Niederlage → fertig("niederlage"), Tempel macht Erkundung.
 */
export function zeigeKampf(app: App, kampf: KampfStart, fertig: (e: KampfErgebnis) => void): void {
  const s = app.spiel!;
  const k = starteKampf(s, kampf);
  app.speichern();
  ton.stimmung("kampf");

  app.zeige(kampf.endgegner ? "Endkampf" : kampf.arena !== undefined ? "Arena" : "Kampf", (el) => {
    el.classList.add("kampf");
    let aktiv = true;

    // ── Aufbau ──────────────────────────────────────────────────────
    const sf = erzeugeSichtfenster();
    sf.effekte.modus = app.einstellungen.effekte;
    sf.effekte.tempo = TEMPO[app.einstellungen.kampfTempo].faktor;
    const sichtBox = document.createElement("div");
    sichtBox.className = "kampf-sicht";
    const zielMarke = document.createElement("div");
    zielMarke.className = "kampf-ziel";
    zielMarke.setAttribute("aria-hidden", "true");
    // V62: Kampftempo umschalten (reihum normal → schnell → blitz), gespeichert in den Einstellungen
    const tempoKnopf = document.createElement("button");
    tempoKnopf.type = "button";
    tempoKnopf.className = "knopf kampf-tempo";
    const zeigeTempo = () => {
      const t = TEMPO[app.einstellungen.kampfTempo];
      tempoKnopf.textContent = t.zeichen;
      tempoKnopf.setAttribute("aria-label", `Kampftempo: ${t.name}`);
      tempoKnopf.title = `Kampftempo: ${t.name}`;
    };
    zeigeTempo();
    tempoKnopf.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    tempoKnopf.addEventListener("click", (ev) => {
      ev.stopPropagation();
      tempoKnopf.blur();
      const reihe: KampfTempo[] = ["normal", "schnell", "blitz"];
      const neu = reihe[(reihe.indexOf(app.einstellungen.kampfTempo) + 1) % reihe.length]!;
      app.einstellungen.kampfTempo = neu;
      app.einstellungenGeaendert();
      sf.effekte.tempo = TEMPO[neu].faktor;
      zeigeTempo();
      app.hinweis(`Kampftempo: ${TEMPO[neu].name}`);
    });
    sichtBox.append(sf.el, zielMarke, tempoKnopf);

    const leiste = document.createElement("div");
    leiste.className = "kampf-meldung";
    leiste.setAttribute("aria-live", "polite");
    const zielInfo = document.createElement("div");
    zielInfo.className = "kampf-zielinfo";
    const zeilen = document.createElement("div");
    zeilen.className = "kampf-zeilen";
    leiste.append(zielInfo, zeilen);

    const aktionen = document.createElement("div");
    aktionen.className = "kampf-aktionen";
    const knoepfe = {} as Record<KnopfArt, HTMLButtonElement>;
    const knopf = (art: KnopfArt, zeichen: string, wort: string, taste: string, tun: () => void) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `knopf kampf-knopf k-${art}`;
      b.innerHTML = `<span class="zeichen" aria-hidden="true">${zeichen}</span><span class="wort">${wort}</span><span class="taste" aria-hidden="true">${taste}</span>`;
      b.addEventListener("click", () => {
        b.blur();
        if (!b.disabled && !laeuft) tun();
      });
      knoepfe[art] = b;
      aktionen.append(b);
    };
    // V147: Fernangriff der ganzen Gruppe – Schützen schießen, Zauberer wirken ihren Zauber aus dem Zauberbuch
    knopf("schiessen", "🏹", "Fernangriff", "F", () => {
      // V33: Schüsse treffen nur die vorderste Reihe (auf Entfernung 2–3); Ziel weiter hinten → nach vorn wechseln
      const fern = waehleZiel(k, ziel, "fern");
      if (fern && fern.nr !== ziel) {
        const alt = ziel === undefined ? undefined : k.monster[ziel];
        if (alt && !alt.tot) app.hinweis("Die vorderen Monster sind im Weg.");
        ziel = fern.nr;
        zeigeZiel();
      }
      aktion({ art: "schiessen", ziel });
    });
    knopf("angreifen", "⚔️", "Angreifen", "A", () => aktion({ art: "angreifen", ziel }));
    knopf("zaubern", "✨", "Zaubern", "Z", () => zauberWahl());
    knopf("benutzen", "🧪", "Benutzen", "B", () => benutzenWahl());
    knopf("abwehren", "🛡️", "Abwehren", "V", () => aktion({ art: "abwehren" }));
    knopf("vorgehen", "↑", "Vor", "W", () => aktion({ art: "vorgehen" }));
    knopf("zurueckweichen", "↓", "Zurück", "S", () => aktion({ art: "zurueckweichen" }));
    knopf("fliehen", "🏃", "Fliehen", "X", () => aktion({ art: "fliehen" }));
    knopf("schnell", "⏩", "Schnell", "Q", () => spiele(schnellkampf(k, s, ziel)));
    knoepfe.schiessen.classList.add("haupt");

    const portraets = portraetLeiste(app, { beiAntippen: () => {} });
    portraets.el.classList.add("kampf-portraets");
    el.classList.toggle("tastenhilfe", app.einstellungen.tastenhilfe);
    el.append(sichtBox, leiste, aktionen, portraets.el);

    // ── Monster-Anzeige (folgt den Ereignissen, damit Effekte am richtigen Ort spielen) ──
    const anzeige = new Map<number, Anzeige>();
    for (const m of k.monster) {
      const def = werteVon(m);
      anzeige.set(m.nr, { bild: def.bild, toenung: def.toenung, entfernung: m.entfernung, spalte: m.spalte, blinkt: false, deckkraft: 1 });
    }
    // Gang ab aktueller Position; ändert sich, wenn die Gruppe im Kampf geht (V43)
    let sicht = sichtfeld(s, aktuelleKarte(s));
    const zeichne = () => {
      const bilder: MonsterImBild[] = [];
      for (const a of anzeige.values()) {
        if (a.entfernung > 3) continue;
        bilder.push({ bild: a.bild, toenung: a.toenung, entfernung: a.entfernung as 1 | 2 | 3, spalte: a.spalte, blinkt: a.blinkt, deckkraft: a.deckkraft });
      }
      sf.renderer.zeichne(sicht, bilder);
      zeigeZiel();
    };
    const rechteck = (nr: number): Rechteck | undefined => {
      const a = anzeige.get(nr);
      return a && a.entfernung <= 3 ? monsterRechteck(a.entfernung as 1 | 2 | 3, a.spalte) : undefined;
    };

    // ── Ziel ────────────────────────────────────────────────────────
    let ziel: number | undefined = waehleZiel(k, undefined)?.nr;
    const zeigeZiel = () => {
      const m = ziel === undefined ? undefined : k.monster[ziel];
      const r = ziel === undefined ? undefined : rechteck(ziel);
      if (!m || m.tot || !r || k.ergebnis) {
        zielMarke.hidden = true;
        zielInfo.textContent = "";
        return;
      }
      const c = sf.renderer.canvas.getBoundingClientRect();
      const b = sichtBox.getBoundingClientRect();
      const fx = c.width / BREITE, fy = c.height / HOEHE;
      zielMarke.hidden = false;
      zielMarke.style.left = `${c.left - b.left + (r.x + r.w / 2) * fx}px`;
      zielMarke.style.top = `${c.top - b.top + r.y * fy}px`;
      zielInfo.innerHTML = `<span>Ziel: <b>${werteVon(m).name}</b></span><span class="kampf-ziel-lp">❤ ${Math.max(0, m.lp)}/${m.maxLp}</span>`;
    };
    const pruefeZiel = () => {
      const m = ziel === undefined ? undefined : k.monster[ziel];
      if (!m || m.tot || m.entfernung > 3) ziel = waehleZiel(k, undefined)?.nr;
    };

    // ── Meldungen ───────────────────────────────────────────────────
    const verlauf: string[] = [];
    const meldung = (text: string) => {
      verlauf.push(text);
      zeilen.replaceChildren(
        ...verlauf.slice(-2).map((t, i, a) => {
          const p = document.createElement("p");
          p.textContent = t;
          if (i === a.length - 1) p.className = "neu";
          return p;
        }),
      );
    };

    // ── Abspielen (Antippen → Effekte überspringen) ─────────────────
    let laeuft = false;
    let eilig = false;
    let wecken: (() => void) | null = null;
    const warte = (ms: number) =>
      eilig || !aktiv
        ? Promise.resolve()
        : new Promise<void>((fertigWarten) => {
            const los = () => {
              window.clearTimeout(t);
              wecken = null;
              fertigWarten();
            };
            const t = window.setTimeout(los, ms * TEMPO[app.einstellungen.kampfTempo].faktor);
            wecken = los;
          });
    const effekt = (p: () => Promise<void>) => (eilig || !aktiv ? Promise.resolve() : p());
    const ueberspringen = () => {
      eilig = true;
      sf.effekte.ueberspringen();
      wecken?.();
    };

    const blinke = async (nr: number, p: () => Promise<void>) => {
      const a = anzeige.get(nr);
      if (a) a.blinkt = true;
      zeichne();
      await effekt(p);
      if (a) a.blinkt = false;
      zeichne();
    };

    const spieleEreignis = async (e: KampfEreignis) => {
      if ("text" in e) meldung(e.text);
      switch (e.art) {
        case "runde":
          return;
        case "nahkampf":
        case "schuss": {
          const r = rechteck(e.ziel);
          if (!r) return;
          if (e.art === "schuss") await effekt(() => sf.effekte.schuss(e.geschoss, r));
          else ton.spiele("hieb");
          const tod = werteVon(k.monster[e.ziel]!).tod;
          if (e.treffer) await blinke(e.ziel, () => sf.effekte.treffer(r, tod, e.schaden, e.krit));
          else await effekt(() => sf.effekte.daneben(r));
          return;
        }
        case "zauber":
          await effekt(() => sf.effekte.zauber(e.effekt, e.ziele.length === 1 ? rechteck(e.ziele[0]!) : undefined));
          portraets.aktualisiere();
          return;
        case "zauberTreffer": {
          const r = rechteck(e.ziel);
          if (r) await blinke(e.ziel, () => sf.effekte.treffer(r, werteVon(k.monster[e.ziel]!).tod, e.schaden, false));
          return;
        }
        case "monsterAngriff":
          if (e.treffer) await effekt(() => sf.effekte.heldGetroffen(e.schaden));
          else ton.spiele("daneben");
          portraets.aktualisiere();
          await warte(TEXT_MS / 2);
          return;
        case "bewegung": {
          const a = anzeige.get(e.monster);
          if (a) Object.assign(a, { entfernung: e.entfernung, spalte: e.spalte });
          zeichne();
          await warte(SCHRITT_MS);
          return;
        }
        case "monsterTod": {
          // Monster bleibt bis zum Ende des Effekts im Bild: sackt zusammen & verblasst
          const r = rechteck(e.monster);
          const a = anzeige.get(e.monster);
          const verblasse = (d: number) => {
            if (!a) return;
            a.deckkraft = d;
            zeichne();
          };
          if (r && e.endgegner) {
            await effekt(() => sf.effekte.endgegner(r));
            for (let d = 0.9; d > 0 && !eilig && aktiv; d -= 0.1) {
              verblasse(d);
              await warte(ENDGEGNER_BLENDE_MS / 10);
            }
          } else if (r) await effekt(() => sf.effekte.tod(r, e.tod, verblasse));
          anzeige.delete(e.monster);
          zeichne();
          return;
        }
        case "heldWirkung":
          if (e.lp) ton.spiele("heilen");
          portraets.aktualisiere();
          await warte(TEXT_MS);
          return;
        case "gruppeGeht":
          ton.spiele("schritt");
          sicht = sichtfeld(s, aktuelleKarte(s));
          zeichne();
          await warte(SCHRITT_MS);
          return;
        case "ende":
          return;
        default:
          portraets.aktualisiere();
          await warte(TEXT_MS);
      }
    };

    /**
     * V107: Gruppen-Schießen als Salve – alle Schüsse fliegen gleichzeitig (leicht versetzt), danach sacken
     * die getroffenen Monster gemeinsam zusammen. Spart bei 2–4 Schützen viel Wartezeit.
     */
    const SALVE_VERSATZ_MS = 120;
    const spieleSalve = async (salve: KampfEreignis[]) => {
      const schuesse = salve.filter((e) => e.art === "schuss");
      const rest = salve.filter((e) => e.art !== "schuss");
      await Promise.all(
        schuesse.map(async (e, n) => {
          await warte(n * SALVE_VERSATZ_MS);
          await spieleEreignis(e);
        }),
      );
      await Promise.all(rest.map((e) => spieleEreignis(e)));
    };

    const spiele = async (ev: KampfEreignis[]) => {
      if (laeuft) return;
      laeuft = true;
      eilig = false;
      portraets.setzeAktiv(null);
      sperreKnoepfe();
      for (let n = 0; n < ev.length; n++) {
        if (!aktiv) return;
        const e = ev[n]!;
        if (e.art === "schuss") {
          let ende = n + 1;
          while (ende < ev.length && ["schuss", "monsterTod", "monsterSchlaf"].includes(ev[ende]!.art)) ende++;
          const salve = ev.slice(n, ende);
          n = ende - 1;
          if (salve.filter((x) => x.art === "schuss").length > 1) {
            await spieleSalve(salve);
            continue;
          }
          for (const x of salve) await spieleEreignis(x);
          continue;
        }
        await spieleEreignis(e);
      }
      laeuft = false;
      if (!aktiv) return;
      if (k.ergebnis) await abschluss();
      else bereit();
    };

    // ── Held am Zug ─────────────────────────────────────────────────
    const sperreKnoepfe = () => {
      for (const b of Object.values(knoepfe)) b.disabled = true;
    };
    const bereit = () => {
      pruefeZiel();
      for (const m of k.monster) {
        const a = anzeige.get(m.nr);
        if (!a) continue;
        if (m.tot) anzeige.delete(m.nr);
        else Object.assign(a, { entfernung: m.entfernung, spalte: m.spalte });
      }
      zeichne();
      portraets.aktualisiere();
      const i = aktiverHeld(k, s);
      portraets.setzeAktiv(i);
      if (i === null) return;
      for (const [art, b] of Object.entries(knoepfe) as [KnopfArt, HTMLButtonElement][]) {
        const p = kannAktion(k, s, art);
        b.disabled = !p.ok;
        b.title = p.ok ? "" : p.grund;
      }
      meldung(`${s.gruppe[i]!.name} ist dran.`);
    };

    const aktion = (a: HeldAktion) => {
      const ev = handle(k, s, a);
      if (ev.length === 0) {
        ton.spiele("falsch");
        return;
      }
      void spiele(ev);
    };

    // ── Zaubern: Zauber → ggf. Ziel-Held ────────────────────────────
    const heldWahl = (titel: string, grund: (i: number) => string | null, dann: (i: number) => void) => {
      app.dialog((d, schliessen) => {
        d.classList.add("kampf-dialog");
        const h2 = document.createElement("h2");
        h2.textContent = titel;
        const liste = document.createElement("div");
        liste.className = "kampf-liste";
        s.gruppe.forEach((h, i) => {
          const g = grund(i);
          liste.append(
            eintrag(`${h.name}`, `❤ ${Math.max(0, h.lp)}`, g, () => {
              schliessen();
              dann(i);
            }),
          );
        });
        d.append(h2, liste, zurueckReihe(schliessen));
      });
    };

    // V87: Zauberbuch des aktiven Helden, Reiter „Kampf“
    const zauberWahl = () => {
      const i = aktiverHeld(k, s);
      if (i === null) return;
      zeigeZauberbuch(app, {
        held: i,
        modus: "kampf",
        // Ziel-Held wird erst danach gewählt → hier nur Zauber selbst prüfen
        grund: (_, id) => (ZAUBER[id]!.ziel === "held" ? pruefeOhneZiel(i, id) : zauberGrund(k, s, i, id)),
        zaubere: (_, id) => {
          const def = ZAUBER[id]!;
          if (def.ziel !== "held") return aktion({ art: "zaubern", zauber: id, ziel });
          heldWahl(`${def.name}: Wen?`, (j) => zielGrund(s, def, j), (j) => aktion({ art: "zaubern", zauber: id, ziel, zielHeld: j }));
        },
      });
    };
    const pruefeOhneZiel = (i: number, id: string): string | null => {
      const p = kannZaubern(s, i, id, "kampf");
      return p.ok ? null : p.grund;
    };

    // ── Benutzen: Gegenstand aus dem Rucksack → Trank (für wen?) oder Schriftrolle ──
    const benutzenWahl = () => {
      const i = aktiverHeld(k, s);
      if (i === null) return;
      const h = s.gruppe[i]!;
      app.dialog((d, schliessen) => {
        d.classList.add("kampf-dialog");
        const h2 = document.createElement("h2");
        h2.textContent = `${h.name} nimmt aus dem Rucksack …`;
        const liste = document.createElement("div");
        liste.className = "kampf-liste";
        // gleiche Gegenstände einmal zeigen, mit Anzahl
        const anzahl = new Map<string, number>();
        const erster: number[] = [];
        s.rucksack.forEach((g, nr) => {
          if (!benutzbarImKampf(g.def)) return;
          const schluessel = `${g.def}|${g.material ?? ""}|${g.zusatz ?? ""}`;
          if (!anzahl.has(schluessel)) erster.push(nr);
          anzahl.set(schluessel, (anzahl.get(schluessel) ?? 0) + anzahlVon(g));
        });
        for (const nr of erster) {
          const g = s.rucksack[nr]!;
          const art = benutzbarImKampf(g.def)!;
          const n = anzahl.get(`${g.def}|${g.material ?? ""}|${g.zusatz ?? ""}`)!;
          const rolle = art === "rolle" ? ZAUBER[GEGENSTAENDE[g.def]!.rolle!.zauber]! : null;
          const braucht = art === "trank" || rolle?.ziel === "held";
          const grund = braucht ? null : benutzenGrund(k, s, i, nr);
          const info = rolle ? "einmal wirken" : (GEGENSTAENDE[g.def]?.beschreibung ?? "");
          liste.append(
            eintrag(n > 1 ? `${gegenstandName(g)} ×${n}` : gegenstandName(g), info, grund, () => {
              schliessen();
              if (!braucht) return aktion({ art: "benutzen", rucksack: nr, ziel });
              heldWahl("Für wen?", (j) => benutzenGrund(k, s, i, nr, j), (j) => aktion({ art: "benutzen", rucksack: nr, ziel, zielHeld: j }));
            }),
          );
        }
        d.append(h2, liste, zurueckReihe(schliessen));
      });
    };

    // ── Ende: Beute → Fund → fertig ─────────────────────────────────
    const abschluss = async () => {
      sperreKnoepfe();
      portraets.setzeAktiv(null);
      portraets.aktualisiere();
      zielMarke.hidden = true;
      zielInfo.textContent = "";
      const ergebnis = k.ergebnis!;
      // V83: Arena – keine Beute; Bewusstlose stehen auf, 1. Sieg bringt den Preis
      if (kampf.arena !== undefined) {
        const preis = arenaEnde(s, kampf.arena, ergebnis);
        app.speichern();
        eilig = false;
        await warte(ergebnis === "sieg" ? TEXT_MS : ENDE_MS);
        if (!aktiv) return;
        if (!preis) return fertig(ergebnis);
        await effekt(() => sf.effekte.beute());
        if (aktiv) zeigeFund(app, preis, () => fertig(ergebnis), "Euer Preis!");
        return;
      }
      if (ergebnis !== "sieg") {
        app.speichern();
        eilig = false;
        await warte(ENDE_MS);
        if (aktiv) fertig(ergebnis);
        return;
      }
      const beute: Beute[] = k.monster.map((m) => ({ tabelle: werteVon(m).beute, anzahl: 1 }));
      const fund = wuerfleBeute(s, beute, kampf.ebene);
      app.speichern();
      eilig = false;
      await warte(TEXT_MS);
      if (fund.gold || fund.edelsteine || fund.gegenstaende.length) await effekt(() => sf.effekte.beute());
      if (aktiv) zeigeFund(app, fund, () => fertig("sieg"));
    };

    // ── Eingaben ────────────────────────────────────────────────────
    sichtBox.addEventListener("pointerdown", (ev) => {
      if (laeuft) {
        ueberspringen();
        return;
      }
      const p = sf.zuCanvas(ev.clientX, ev.clientY);
      const treffer = [...anzeige.entries()]
        .filter(([nr, a]) => a.entfernung <= 3 && !k.monster[nr]!.tot)
        .sort(([, a], [, b]) => a.entfernung - b.entfernung)
        .find(([nr]) => {
          const r = rechteck(nr)!;
          return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
        });
      if (!treffer) return;
      ziel = treffer[0];
      ton.spiele("klick");
      zeigeZiel();
    });
    const TASTEN: Record<string, KnopfArt> = {
      f: "schiessen", a: "angreifen", z: "zaubern", b: "benutzen", v: "abwehren", x: "fliehen", q: "schnell",
      w: "vorgehen", arrowup: "vorgehen", s: "zurueckweichen", arrowdown: "zurueckweichen",
    };
    const taste = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (laeuft && (ev.key === " " || ev.key === "Enter")) {
        ueberspringen();
        return;
      }
      if (document.querySelector(".dialog-huelle")) return;
      if (ev.key === "Tab") {
        // Ziel wechseln
        ev.preventDefault();
        const sichtbar = k.monster.filter((m) => !m.tot && m.entfernung <= 3);
        const pos = sichtbar.findIndex((m) => m.nr === ziel);
        ziel = sichtbar[(pos + 1) % Math.max(1, sichtbar.length)]?.nr;
        zeigeZiel();
        return;
      }
      const art = TASTEN[ev.key.toLowerCase()];
      if (art) knoepfe[art].click();
    };
    window.addEventListener("keydown", taste);
    const beobachter = new ResizeObserver(() => zeigeZiel());
    beobachter.observe(sichtBox);

    // ── Start ───────────────────────────────────────────────────────
    sperreKnoepfe();
    void sf.renderer.lade(sicht.satz).then(() => {
      if (aktiv) zeichne();
    });
    zeichne();
    const anzahl = k.monster.length;
    meldung(kampf.endgegner ? "Morvan stellt sich euch in den Weg!" : anzahl === 1 ? "Ein Monster greift an!" : `${anzahl} Monster greifen an!`);
    // V52: Blick war auf eine Wand → Gruppe hat sich zu den Monstern gedreht
    if (k.drehung) meldung(DREHUNG_TEXT[k.drehung]);
    void spiele(weiter(k, s));

    return () => {
      aktiv = false;
      wecken?.();
      window.removeEventListener("keydown", taste);
      beobachter.disconnect();
      sf.effekte.zerstoere();
    };
  });
}

/** Listeneintrag im Dialog: Name, kurze Info, ggf. Grund rot (V18: Gründe sichtbar). */
export function eintrag(name: string, info: string, grund: string | null, tun: () => void, erklaerung?: string): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "knopf kampf-eintrag";
  b.disabled = !!grund;
  const kopf = document.createElement("span");
  kopf.className = "kampf-eintrag-kopf";
  const n = document.createElement("b");
  n.textContent = name;
  const i = document.createElement("span");
  i.className = "kampf-eintrag-info";
  i.textContent = info;
  kopf.append(n, i);
  b.append(kopf);
  if (grund || erklaerung) {
    const g = document.createElement("span");
    g.className = grund ? "kampf-eintrag-grund" : "kampf-eintrag-text";
    g.textContent = grund ?? erklaerung!;
    b.append(g);
  }
  b.addEventListener("click", () => {
    if (!b.disabled) tun();
  });
  return b;
}

export function zurueckReihe(schliessen: () => void): HTMLElement {
  const reihe = document.createElement("div");
  reihe.className = "knopfreihe";
  const z = document.createElement("button");
  z.type = "button";
  z.className = "knopf";
  z.textContent = "Zurück";
  z.addEventListener("click", schliessen);
  reihe.append(z);
  return reihe;
}
