import { describe, expect, it } from "vitest";
import type { Folge, Richtung, Spielstand } from "../../src/typen";
import { karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { beantworte, nimmTreppe, raetselGeloest, untersuche, zufallsBegegnung } from "../../src/engine/welt/ereignisse";
import { FAEHIGKEITEN, SCHWIMMEN, SEKTOR_ZU, sperre, WALDLAEUFER, weltOrt } from "../../src/engine/welt/aussen";
import { kante } from "../../src/engine/welt/karte";
import { hatGegenstand, nimmAuf } from "../../src/engine/gegenstaende";
import { sichtfeld } from "../../src/engine/welt/sicht";
import { auftragsStatus } from "../../src/ui/auftraege/status";
import { AUFTRAEGE } from "../../src/welt/auftraege";
import { SEKTOREN } from "../../src/welt/aussen/sektoren";
import { KARTEN } from "../../src/welt";
import { GEGENSTAENDE } from "../../src/daten/gegenstaende";

/** V101–V104: Außenwelt mit echten Karten (Sonnendorf ↔ Sonnenwiesen) */

function spiel(kid: string, x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 99);
  s.pos = { karte: kid, x, y, blick };
  return s;
}
const wo = (s: Spielstand) => `${s.pos.karte} ${s.pos.x},${s.pos.y} ${s.pos.blick}`;
const texte = (r: ReturnType<typeof bewege>) => r.meldungen.map((m) => m.text).join(" ");
/** V120: Treppen-/Ortsfrage aus dem Schritt mit „ja“ beantworten */
function nimm(s: Spielstand, r: { folgen: Folge[] }) {
  const f = r.folgen.find((x) => x.art === "treppe");
  if (f?.art !== "treppe") throw new Error("keine Treppen-Frage");
  return nimmTreppe(s, f.zelle, f.index);
}

describe("Außenwelt (V101–V104)", () => {
  it("V101/V111: Sonnendorf ist ein Feld draußen – Stadttor hinaus aufs Feld, Schritt aufs Feld wieder hinein", () => {
    const s = spiel("stadt", 23, 5, "O");
    const raus = bewege(s, "vor");
    expect(wo(s)).toBe("welt 72,68 O");
    expect(raus.folgen.some((f) => f.art === "text" && f.text.join(" ").includes("Sonnenwiesen"))).toBe(true);
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 73,68 O");
    // Blick zurück: Sonnendorf steht als Bild auf dem Feld, kein Objekt
    bewege(s, "links");
    bewege(s, "links");
    const sicht = sichtfeld(s, karte("welt"));
    expect(sicht.fern?.find((z) => z.t === 1 && z.s === 0)?.ort).toBe("sonnendorf");
    expect(sicht.zellen[1]![2]?.objekt).toBeUndefined();
    // V120: erst die Frage, dann hinein
    const frage = bewege(s, "vor");
    expect(wo(s)).toBe("welt 72,68 W");
    expect(frage.folgen).toMatchObject([{ art: "treppe", frage: "Sonnendorf betreten?", knopf: "Hineingehen" }]);
    const rein = nimm(s, frage);
    expect(wo(s)).toBe("stadt 23,5 W");
    expect(texte(rein)).toContain("Sonnendorf");
    bewege(s, "rechts");
    bewege(s, "rechts");
    const nochmal = bewege(s, "vor");
    expect(wo(s)).toBe("welt 72,68 O");
    expect(nochmal.folgen).toEqual([]);
  });

  it("V101: Wasser, Berg, Mauer und geschlossene Sektoren sperren mit eigenem Satz; Schwimmen öffnet Wasser", () => {
    const s = spiel("welt", 84, 66, "O");
    const k = karte("welt");
    const r = bewege(s, "vor");
    expect(wo(s)).toBe("welt 84,66 O");
    expect(texte(r)).toMatch(/schwimmen/);
    expect(sperre(s, k, 91, 74)).toMatch(/Kletterwege/);
    expect(sperre(s, k, 52, 66)).toMatch(/Mauer/);
    expect(sperre(s, k, 64, 47)).toBe(SEKTOR_ZU);
    setzeFlag(s, SCHWIMMEN);
    expect(sperre(s, k, 85, 66)).toBeNull();
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 85,66 O");
  });

  it("V148: jede Fähigkeit schenkt genau ein Auftrag (Belohnung setzt das Flag)", () => {
    for (const f of FAEHIGKEITEN) {
      const geber = Object.values(KARTEN).flatMap((k) =>
        Object.values(k.ereignisse).flatMap((l) =>
          l.flatMap((e) => {
            const setzt = (flag: string) => e.art === "gespraech" && !!e.effekte?.some((x) => "setze" in x && x.setze === flag);
            return setzt(f.auftrag) && setzt(f.flag) ? [e] : [];
          }),
        ),
      );
      expect(geber.length, f.name).toBe(1);
    }
  });

  it("V148: Urwald nur für Waldläufer; Flussinsel, Adlerhorst und alte Eiche nur mit der passenden Fähigkeit", () => {
    const k = karte("welt");
    /** Flutfüllung ab dem Stadttor über alles, was die Gruppe betreten darf */
    const erreichbar = (flags: string[]) => {
      const s = spiel("welt", 80, 68, "O");
      s.flags.push("welt-knorz", ...flags);
      const da = new Set(["80,68"]);
      const offen = [[80, 68]];
      while (offen.length) {
        const [x, y] = offen.pop()!;
        for (const [dx, dy, r] of [[1, 0, "O"], [-1, 0, "W"], [0, 1, "S"], [0, -1, "N"]] as const) {
          const nx = x! + dx;
          const ny = y! + dy;
          if (da.has(`${nx},${ny}`) || kante(k, x!, y!, r) === "wand" || sperre(s, k, nx, ny)) continue;
          da.add(`${nx},${ny}`);
          offen.push([nx, ny]);
        }
      }
      return da;
    };
    const ohne = erreichbar([]);
    expect(sperre(spiel("welt", 64, 83, "O"), k, 67, 83)).toMatch(/Imker Emil/);
    for (const [feld, flag] of [["89,81", SCHWIMMEN], ["93,84", "kann-klettern"], ["67,83", WALDLAEUFER]] as const) {
      expect(ohne.has(feld), feld).toBe(false);
      expect(erreichbar([flag]).has(feld), feld).toBe(true);
    }
  });

  it("V102: Brückentroll – erst nach dem gelösten Rätsel geht es über die Brücke", () => {
    const s = spiel("welt", 83, 60, "O");
    expect(texte(bewege(s, "vor"))).toMatch(/Troll/);
    expect(wo(s)).toBe("welt 83,60 O");
    const r = untersuche(s);
    const raetsel = r.folgen.find((f) => f.art === "raetsel");
    expect(r.folgen[0]?.art).toBe("text");
    expect(raetsel).toMatchObject({ zelle: "84,60" });
    if (raetsel?.art !== "raetsel") throw new Error("kein Rätsel");
    raetselGeloest(s, raetsel.zelle, raetsel.index);
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 84,60 O");
  });

  it("V106/V110/V111: Burg Sturmwacht ist ein Feld – ohne Burgpass zu, mit Pass hinein und wieder hinaus", () => {
    const s = spiel("welt", 88, 49, "N");
    const zu = bewege(s, "vor");
    expect(wo(s)).toBe("welt 88,49 N");
    expect(texte(zu)).toContain("Burgpass");
    nimmAuf(s, { def: "burgpass" });
    nimm(s, bewege(s, "vor"));
    expect(wo(s)).toBe("burg 10,19 N");
    bewege(s, "rechts");
    bewege(s, "rechts");
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 88,48 S");
  });

  it("V115: Tür bleibt offen, wenn die Gruppe hindurchgegangen ist (von beiden Seiten); Ladentüren bleiben zu", () => {
    const s = spiel("e1", 10, 1, "O");
    const k = karte("e1");
    expect(sichtfeld(s, k).zellen[0]![2]!.vorne).toBe("tuer");
    bewege(s, "vor");
    expect(wo(s)).toBe("e1 11,1 O");
    bewege(s, "links");
    bewege(s, "links");
    expect(sichtfeld(s, k).zellen[0]![2]!.vorne).toBe("tuer-offen");
    bewege(s, "vor");
    bewege(s, "rechts");
    bewege(s, "rechts");
    expect(sichtfeld(s, k).zellen[0]![2]!.vorne).toBe("tuer-offen");
    // Tempel in Sonnendorf: hinein (Laden) und wieder heraus → Tür bleibt die Tempeltür
    const t = spiel("stadt", 2, 2, "N");
    bewege(t, "vor");
    t.pos = { karte: "stadt", x: 2, y: 2, blick: "N" };
    expect(sichtfeld(t, karte("stadt")).zellen[0]![2]!.vorne).toBe("tuer-tempel");
  });

  it("V110/V111: jede Stadt draußen ist ein Feld mit Bild; außer Sonnendorf braucht sie einen Pass, den es draußen oder als Belohnung gibt", () => {
    const welt = KARTEN["welt"]!;
    const alles = JSON.stringify(KARTEN);
    const orte = Object.entries(welt.ereignisse).flatMap(([zelle, liste]) =>
      liste.flatMap((e) => (e.art === "treppe" && KARTEN[e.ziel.karte]?.ebene === 0 ? [{ zelle, e, liste }] : [])),
    );
    expect(orte.length).toBeGreaterThanOrEqual(2);
    for (const { zelle, e, liste } of orte) {
      expect(e.ort, zelle).toBeDefined();
      // das Tor der Stadt führt zurück auf dieses Feld
      expect(KARTEN[e.ziel.karte]!.tore?.some((t) => t.ziel && `${t.ziel.x},${t.ziel.y}` === zelle && t.ziel.karte === "welt"), zelle).toBe(true);
      if (e.ziel.karte === "stadt") continue;
      const zu = liste.find((x) => x.art === "sperre");
      const pass = zu?.wenn && "nicht" in zu.wenn && "hat" in zu.wenn.nicht ? zu.wenn.nicht.hat : undefined;
      expect(pass, `${zelle} → ${e.ziel.karte}`).toBeDefined();
      expect(GEGENSTAENDE[pass ?? ""]?.art).toBe("schluessel");
      expect(zu?.art === "sperre" ? zu.text : "").toMatch(/pass/i);
      expect(alles, `${pass} wird nirgends gefunden oder verschenkt`).toContain(`{"gegenstand":"${pass}"}`);
    }
  });

  it("V106: Höhleneingang – draußen als Höhle sichtbar, Treppe hinein und hinaus; Verlies liegt in der Welt bei der Burg", () => {
    const s = spiel("welt", 42, 77, "S");
    const vor = sichtfeld(s, karte("welt")).zellen[2]![2];
    expect(vor?.objekt).toBe("hoehle");
    setzeFlag(s, "welt-kobold-wache");
    bewege(s, "vor");
    const eingang = bewege(s, "vor");
    expect(wo(s)).toBe("welt 42,79 S");
    expect(eingang.folgen).toMatchObject([{ art: "treppe", frage: "Koboldhöhle betreten?" }]);
    // V121: Höhlen sind immer dunkel
    expect(texte(nimm(s, eingang))).toContain("stockdunkel");
    expect(wo(s)).toBe("koboldhoehle 0,1 S");
    expect(sichtfeld(s, karte("koboldhoehle")).dunkel).toBe(true);
    s.licht = 30;
    expect(sichtfeld(s, karte("koboldhoehle")).dunkel).toBe(false);
    bewege(s, "rechts");
    bewege(s, "rechts");
    const ausgang = bewege(s, "vor");
    expect(ausgang.folgen).toMatchObject([{ art: "treppe", frage: "Hier geht es hinaus ins Freie. Hinausgehen?", knopf: "Hinaus" }]);
    nimm(s, ausgang);
    expect(wo(s)).toBe("welt 42,78 N");
    expect(weltOrt("verlies")).toEqual({ karte: "welt", x: 88, y: 48 });
  });

  it("V106: Botengang – Mia gibt den Mehlsack, Kuno in der Burg nimmt ihn, Mia belohnt", () => {
    const a = AUFTRAEGE.find((x) => x.id === "mehl-mia")!;
    const s = spiel("welt", 86, 88, "N");
    const geben = untersuche(s).folgen.find((f) => f.art === "frage");
    if (geben?.art !== "frage") throw new Error("Mia fragt nicht");
    for (const f of beantworte(s, geben.zelle, geben.index, true).folgen) if (f.art === "fund") f.fund.gegenstaende.forEach((g) => nimmAuf(s, g));
    expect(hatGegenstand(s, "mehlsack")).toBe(true);
    expect(auftragsStatus(s, a)).toBe("offen");
    s.pos = { karte: "burg", x: 14, y: 2, blick: "N" };
    bewege(s, "vor");
    untersuche(s);
    expect(hatGegenstand(s, "mehlsack")).toBe(false);
    expect(auftragsStatus(s, a)).toBe("gefunden");
    s.pos = { karte: "welt", x: 86, y: 88, blick: "N" };
    untersuche(s);
    expect(s.flags).toContain(a.erledigt);
  });

  it("V104: Zufallsbegegnungen kommen aus der Tabelle des Sektors, in der Stadt nie", () => {
    const tabelle = new Set(SEKTOREN.F5!.begegnungen.map((b) => b.monster));
    const s = spiel("welt", 84, 72, "S");
    const stadt = spiel("stadt", 7, 7, "N");
    const gesehen = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      s.rng = i * 7919;
      stadt.rng = i * 7919;
      const f = zufallsBegegnung(s, karte("welt"), false);
      if (f?.art === "kampf") for (const g of f.kampf.gruppe) gesehen.add(g.monster);
      expect(zufallsBegegnung(stadt, karte("stadt"), false)).toBeNull();
    }
    expect(gesehen.size).toBeGreaterThan(0);
    for (const m of gesehen) expect(tabelle.has(m), m).toBe(true);
  });

  it("V104: auf der Straße halb so viele Zufallsbegegnungen wie auf der Wiese", () => {
    const strasse = spiel("welt", 80, 64, "N");
    const wiese = spiel("welt", 82, 66, "N");
    let aufStrasse = 0;
    let aufWiese = 0;
    for (let i = 0; i < 4000; i++) {
      strasse.rng = wiese.rng = i * 104729;
      if (zufallsBegegnung(strasse, karte("welt"), false)) aufStrasse++;
      if (zufallsBegegnung(wiese, karte("welt"), false)) aufWiese++;
    }
    expect(aufStrasse).toBeLessThan(aufWiese * 0.7);
    expect(aufStrasse).toBeGreaterThan(aufWiese * 0.3);
  });

  it("V103: Kampf-Auftrag – das Beweis-Flag macht ihn abgabebereit, die Bäuerin nimmt nichts ab", () => {
    const a = AUFTRAEGE.find((x) => x.id === "keiler-hanne")!;
    const s = spiel("welt", 52, 68, "N");
    setzeFlag(s, a.angenommen);
    expect(auftragsStatus(s, a)).toBe("offen");
    setzeFlag(s, a.beweis!);
    expect(auftragsStatus(s, a)).toBe("gefunden");
    const r = untersuche(s);
    expect(s.flags).toContain(a.erledigt);
    expect(r.folgen.some((f) => f.art === "text" && f.text[0] === "Auftrag erledigt!")).toBe(true);
  });

  it("V101: Sicht draußen – Wand nur an Mauern (Haus am Rübenhof), Gelände je Zelle, Fernsicht bis zum Horizont", () => {
    const s = spiel("welt", 53, 66, "N");
    const f = sichtfeld(s, karte("welt"));
    expect(f.draussen).toBe(true);
    expect(f.zellen[0]![2]).toMatchObject({ gelaende: ".", links: "wand", vorne: "offen", rechts: "offen" });
    expect(f.zellen[0]![1]!.begehbar).toBe(false);
    // Fluss voraus rechts ist Boden (keine Wand), nur nicht begehbar ohne Schwimmen
    const s2 = spiel("welt", 84, 66, "O");
    const f2 = sichtfeld(s2, karte("welt"));
    expect(f2.zellen[0]![2]!.vorne).toBe("offen");
    expect(f2.zellen[1]![2]!.gelaende).toBe("-");
    expect(Math.max(...(f.fern ?? []).map((z) => z.t))).toBe(8);
  });
});
