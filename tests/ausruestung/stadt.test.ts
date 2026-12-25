import { describe, expect, it } from "vitest";
import { ZAUBER } from "../../src/daten/zauber";
import { GEGENSTAENDE } from "../../src/daten/gegenstaende";
import { gegenstandWerte, passtZu, RUCKSACK_PLAETZE, seltenheitVon, verkaufsPreis } from "../../src/engine/gegenstaende";
import {
  AUFTRAG_GEHOERT, betreteSchmiede, BILLIGE_FERNWAFFEN, gildeBeitreten, kaufeEdelstein, heilenPreis, kaufen, kaufeProviant, kaufeWare, kaufeZauber, schmiedeTraenke, spenden,
  tempelEntgiften, tempelHeilen, tempelWiederbeleben, trainiere, verkaufen, wuerfleSchmiede,
} from "../../src/engine/stadt";
import { epFuerStufe, maxLp, trainingsKosten } from "../../src/regeln/formeln";
import { HAGEN, MIRA, stand, TORVIK } from "./hilfe";

describe("Trainingshalle (V19)", () => {
  it("nur mit genug EP und Gold; Stufe erhöht LP", () => {
    const s = stand();
    const h = s.gruppe[TORVIK]!;
    const kosten = trainingsKosten(1);

    h.ep = epFuerStufe(1) - 1;
    expect(trainiere(s, TORVIK).ok).toBe(false);
    expect(h.stufe).toBe(1);

    h.ep = epFuerStufe(1);
    s.gold = kosten - 1;
    expect(trainiere(s, TORVIK)).toEqual({ ok: false, grund: "Zu wenig Gold." });
    expect(h.stufe).toBe(1);
    expect(s.gold).toBe(kosten - 1);

    s.gold = kosten;
    const lpVorher = h.lp;
    const maxVorher = maxLp(h);
    expect(trainiere(s, TORVIK).ok).toBe(true);
    expect(h.stufe).toBe(2);
    expect(s.gold).toBe(0);
    expect(maxLp(h)).toBeGreaterThan(maxVorher);
    expect(h.lp).toBe(lpVorher + maxLp(h) - maxVorher);
  });
});

describe("Schmiede (V20)", () => {
  it("Kauf entfernt genau das Stück, Verkauf bringt es zurück ins Sortiment (weniger Gold als der Kauf)", () => {
    const s = stand();
    betreteSchmiede(s);
    const vorher = structuredClone(s.schmieden!.stadt!.waren);
    const stueck = vorher[2]!;
    const preis = gegenstandWerte(stueck).preis;
    expect(kaufeWare(s, 2).ok).toBe(true);
    expect(s.gold).toBe(1000 - preis);
    expect(s.rucksack).toEqual([stueck]);
    expect(s.schmieden!.stadt!.waren).toEqual([...vorher.slice(0, 2), ...vorher.slice(3)]);
    expect(verkaufen(s, 0).ok).toBe(true);
    expect(s.gold).toBeLessThan(1000);
    expect(s.rucksack).toEqual([]);
    expect(s.schmieden!.stadt!.waren).toHaveLength(vorher.length);
    expect(s.schmieden!.stadt!.waren).toContainEqual(stueck);
  });

  it("Tränke sind unbegrenzt und landen nicht im Sortiment", () => {
    const s = stand();
    betreteSchmiede(s);
    const waren = structuredClone(s.schmieden!.stadt!.waren);
    const trank = schmiedeTraenke(s).find((g) => g.def === "heiltrank")!;
    expect(kaufen(s, trank).ok).toBe(true);
    expect(kaufen(s, trank).ok).toBe(true);
    // V61: beide auf einem Stapel, Verkauf nimmt einen herunter
    expect(s.rucksack).toEqual([{ def: "heiltrank", anzahl: 2 }]);
    const gold = s.gold;
    expect(verkaufen(s, 0).ok).toBe(true);
    expect(s.rucksack).toEqual([{ def: "heiltrank" }]);
    expect(s.gold).toBe(gold + verkaufsPreis({ def: "heiltrank" }));
    expect(s.schmieden!.stadt!.waren).toEqual(waren);
    expect(schmiedeTraenke(s)).toContainEqual({ def: "heiltrank" });
  });

  it("voller Rucksack oder zu wenig Gold → kein Kauf, Gold bleibt", () => {
    const s = stand();
    betreteSchmiede(s);
    const anzahl = s.schmieden!.stadt!.waren.length;
    for (let i = 0; i < RUCKSACK_PLAETZE; i++) s.rucksack.push({ def: "heiltrank" });
    expect(kaufeWare(s, 0).ok).toBe(false);
    expect(s.gold).toBe(1000);
    expect(s.rucksack).toHaveLength(RUCKSACK_PLAETZE);
    s.rucksack.pop();
    s.gold = 0;
    expect(kaufeWare(s, 0).ok).toBe(false);
    expect(s.gold).toBe(0);
    expect(s.schmieden!.stadt!.waren).toHaveLength(anzahl);
  });

  it("V60: Auftrags-Gegenstände sind unverkäuflich („Gehört nicht dir.“)", () => {
    const s = stand();
    betreteSchmiede(s);
    const auftraege = Object.values(GEGENSTAENDE).filter((d) => d.art === "quest");
    expect(auftraege.length).toBeGreaterThan(0);
    for (const d of auftraege) {
      s.rucksack = [{ def: d.id }];
      expect(verkaufen(s, 0), d.id).toEqual({ ok: false, grund: AUFTRAG_GEHOERT });
      expect(s.rucksack).toHaveLength(1);
      expect(s.gold).toBe(1000);
    }
  });

  it("Schlüssel sind unverkäuflich", () => {
    const s = stand();
    s.rucksack.push({ def: "schluessel-keller" });
    expect(verkaufen(s, 0).ok).toBe(false);
    expect(s.rucksack).toHaveLength(1);
  });
});

describe("Schmiede-Sortiment (V49)", () => {
  it("8–12 Stücke (+ billige Fernwaffen, V129), am Anfang nur Seltenheit 1, für jeden Helden mindestens ein passendes", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = stand(seed);
      betreteSchmiede(s);
      const waren = s.schmieden!.stadt!.waren;
      expect(waren.length).toBeGreaterThanOrEqual(8);
      expect(waren.length).toBeLessThanOrEqual(12 + BILLIGE_FERNWAFFEN.length);
      for (const def of BILLIGE_FERNWAFFEN) expect(waren.some((g) => g.def === def), `${seed} ${def}`).toBe(true);
      for (const g of waren) expect(seltenheitVon(g), JSON.stringify(g)).toBe(1);
      for (const h of s.gruppe) expect(waren.some((g) => passtZu(h, g).ok), `${seed} ${h.name}`).toBe(true);
    }
  });

  it("Seltenheit ≤ tiefste besuchte Ebene + 1, in Sonnendorf höchstens 2 (V114)", () => {
    const s = stand(5);
    s.gesehen = { e2: "1" };
    for (let i = 0; i < 20; i++) {
      wuerfleSchmiede(s);
      for (const g of s.schmieden!.stadt!.waren) expect(seltenheitVon(g)).toBeLessThanOrEqual(2);
    }
  });

  it("V114: Waffenkammer der Burg hat bessere Ware als Sonnendorf, jeder Ort sein eigenes Sortiment", () => {
    let stadt = 0;
    let burg = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = stand(seed);
      betreteSchmiede(s);
      const inStadt = structuredClone(s.schmieden!.stadt!.waren);
      s.pos = { karte: "burg", x: 16, y: 14, blick: "O" };
      betreteSchmiede(s);
      const inBurg = s.schmieden!.burg!.waren;
      for (const h of s.gruppe) expect(inBurg.some((g) => passtZu(h, g).ok), `${seed} ${h.name}`).toBe(true);
      // kaufen in der Burg ändert Sonnendorf nicht
      s.gold = 10_000;
      expect(kaufeWare(s, 0).ok).toBe(true);
      expect(s.schmieden!.stadt!.waren).toEqual(inStadt);
      stadt += inStadt.reduce((n, g) => n + seltenheitVon(g), 0) / inStadt.length;
      burg += inBurg.reduce((n, g) => n + seltenheitVon(g), 0) / inBurg.length;
    }
    expect(burg / 30).toBeGreaterThan(stadt / 30 + 0.7);
  });

  it("T106: Windhafen hat bessere Ware als die Burg", () => {
    let burg = 0;
    let hafen = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = stand(seed);
      s.pos = { karte: "burg", x: 16, y: 14, blick: "O" };
      betreteSchmiede(s);
      const inBurg = s.schmieden!.burg!.waren;
      s.pos = { karte: "windhafen", x: 19, y: 13, blick: "S" };
      betreteSchmiede(s);
      const imHafen = s.schmieden!.windhafen!.waren;
      for (const h of s.gruppe) expect(imHafen.some((g) => passtZu(h, g).ok), `${seed} ${h.name}`).toBe(true);
      burg += inBurg.reduce((n, g) => n + seltenheitVon(g), 0) / inBurg.length;
      hafen += imHafen.reduce((n, g) => n + seltenheitVon(g), 0) / imHafen.length;
    }
    expect(hafen / 30).toBeGreaterThan(burg / 30 + 0.4);
  });

  it("gleiches Sortiment bis 3 Kämpfe vorbei sind, dann Nachschub", () => {
    const s = stand(11);
    expect(betreteSchmiede(s)).toBe(false);
    const erst = structuredClone(s.schmieden!.stadt);
    s.statistik.kaempfe += 2;
    expect(betreteSchmiede(s)).toBe(false);
    expect(s.schmieden!.stadt).toEqual(erst);
    // Reload: Spielstand als JSON → gleiches Sortiment
    const geladen = JSON.parse(JSON.stringify(s)) as typeof s;
    expect(betreteSchmiede(geladen)).toBe(false);
    expect(geladen.schmieden!.stadt).toEqual(erst);
    s.statistik.kaempfe += 1;
    expect(betreteSchmiede(s)).toBe(true);
    expect(s.schmieden!.stadt!.kaempfeBeiNachschub).toBe(s.statistik.kaempfe);
    expect(s.schmieden!.stadt!.waren).not.toEqual(erst!.waren);
  });

  it("Determinismus: gleicher Seed → gleiches Sortiment", () => {
    const a = stand(42);
    const b = stand(42);
    betreteSchmiede(a);
    betreteSchmiede(b);
    expect(a.schmieden).toEqual(b.schmieden);
    expect(a.rng).toBe(b.rng);
  });
});

describe("Magiergilde (V18)", () => {
  it("Mitgliedschaft nötig, nur eigene Schule ab Mindeststufe", () => {
    const s = stand();
    const hohe = Object.values(ZAUBER).find((z) => z.schule === "arkan" && z.stufe > 1)!;
    expect(kaufeZauber(s, MIRA, hohe.id).ok).toBe(false);
    expect(gildeBeitreten(s).ok).toBe(true);
    expect(s.gildeMitglied).toBe(true);
    expect(s.gold).toBe(950);
    expect(kaufeZauber(s, MIRA, hohe.id)).toEqual({ ok: false, grund: `Stufe ${hohe.stufe} nötig` });
    expect(kaufeZauber(s, TORVIK, "funke").ok).toBe(false);
    expect(kaufeZauber(s, HAGEN, hohe.id).ok).toBe(false);
    s.gruppe[MIRA]!.stufe = hohe.stufe;
    expect(kaufeZauber(s, MIRA, hohe.id).ok).toBe(true);
    expect(s.gruppe[MIRA]!.zauber).toContain(hohe.id);
    expect(s.gold).toBe(950 - hohe.preis);
  });

  it("Edelsteine (V92): nur Mitglieder, je 30 Gold, nicht ohne Gold", () => {
    const s = stand();
    s.edelsteine = 0;
    expect(kaufeEdelstein(s)).toEqual({ ok: false, grund: "Nur für Mitglieder." });
    gildeBeitreten(s);
    s.gold = 61;
    expect(kaufeEdelstein(s).ok).toBe(true);
    expect(kaufeEdelstein(s).ok).toBe(true);
    expect(kaufeEdelstein(s).ok).toBe(false);
    expect(s.edelsteine).toBe(2);
    expect(s.gold).toBe(1);
  });
});

describe("Tempel & Gasthaus", () => {
  it("V50: Heilen & Entgiften wirken nicht auf Tote, nur Wiederbeleben", () => {
    const s = stand();
    const h = s.gruppe[MIRA]!;
    h.zustaende = ["tot", "vergiftet"];
    h.lp = -10;
    expect(heilenPreis(h)).toBe(0);
    expect(tempelHeilen(s, MIRA).ok).toBe(false);
    expect(tempelEntgiften(s, MIRA).ok).toBe(false);
    expect(h.lp).toBe(-10);
    expect(s.gold).toBe(1000);
    expect(tempelWiederbeleben(s, MIRA).ok).toBe(true);
    expect(h.zustaende).toEqual([]);
  });

  it("Wiederbeleben gratis auf leicht, sonst Gold", () => {
    for (const [schw, gratis] of [["leicht", true], ["normal", false]] as const) {
      const s = stand(1, schw);
      const h = s.gruppe[HAGEN]!;
      h.zustaende = ["tot"];
      h.lp = -20;
      expect(tempelWiederbeleben(s, HAGEN).ok).toBe(true);
      expect(h.zustaende).toEqual([]);
      expect(h.lp).toBe(maxLp(h));
      expect(s.gold === 1000).toBe(gratis);
    }
  });

  it("Spende segnet alle Lebenden einmal (kein Stapeln)", () => {
    const s = stand();
    spenden(s);
    spenden(s);
    for (const h of s.gruppe) expect(h.boni.filter((b) => b.wert === "ruestung")).toHaveLength(1);
  });

  it("Proviant kostet Gold, Gold nie negativ", () => {
    const s = stand();
    s.gold = 10;
    expect(kaufeProviant(s).ok).toBe(true);
    expect(kaufeProviant(s).ok).toBe(false);
    expect(s.gold).toBe(0);
    expect(s.proviant).toBe(15);
  });
});
