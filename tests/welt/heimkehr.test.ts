import { describe, expect, it } from "vitest";
import { aktuelleKarte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { ausGebaeude, bewege } from "../../src/engine/welt/bewegung";
import { beantworte, gewinne, untersuche, weiterspielen } from "../../src/engine/welt/ereignisse";
import { sichtfeld } from "../../src/engine/welt/sicht";
import { geruechtHeute, hoereGeruecht } from "../../src/engine/stadt";
import { GERUECHTE, KARTEN } from "../../src/welt";

describe("Heimkehr mit dem Sonnenkristall (V89)", () => {
  /** V139: Hella sitzt im Rathaus (7,9) hinter der Tür am Marktplatz – die Gruppe steht davor (7,8) bzw. drinnen */
  const vorHella = () => {
    const s = neuesSpiel(1, "normal", 3);
    setzeFlag(s, "auftrag");
    s.pos = { karte: "stadt", x: 7, y: 8, blick: "S" };
    return s;
  };
  const imRathaus = () => {
    const s = vorHella();
    s.pos = { karte: "stadt", x: 7, y: 9, blick: "N" };
    return s;
  };

  it("vor dem Sieg: Hella schickt euch los, kein Ende", () => {
    const s = imRathaus();
    expect(untersuche(s).folgen).toEqual([
      { art: "text", text: ["Bürgermeisterin Hella sagt:", "Der Keller ist im Südosten der Stadt.", "Bringt uns den Sonnenkristall zurück. Viel Glück!"] },
    ]);
  });

  it("Morvan besiegt: ins Rathaus → Innenbild (V139), ✋ bei Hella → Gruß, dann das Ende; kein Sockel im Bild", () => {
    const s = vorHella();
    setzeFlag(s, "morvan-besiegt");
    expect(bewege(s, "vor").folgen).toEqual([{ art: "haus", zelle: "7,9", index: 0 }]);
    expect(s.pos).toMatchObject({ x: 7, y: 9 });
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]).toMatchObject({ objekt: "person" });
    const f = untersuche(s).folgen;
    expect(f[0]).toMatchObject({ art: "text", text: ["Bürgermeisterin Hella sagt:", "Ist das der Sonnenkristall? Ihr habt es geschafft!", "Kommt, wir bringen ihn auf den Turm."] });
    expect(f.slice(1)).toEqual([{ art: "ende", heimkehr: true }]);
    // V139: „Hinaus“ → vor die Rathaustür, Blick auf den Marktplatz; die Tür bleibt zu
    expect(ausGebaeude(s)).toBe(true);
    expect(s.pos).toEqual({ karte: "stadt", x: 7, y: 8, blick: "N" });
    expect(sichtfeld({ ...s, pos: { ...s.pos, blick: "S" } }, aktuelleKarte(s)).zellen[0]![2]!.vorne).toBe("tuer");
  });

  it("nach dem Sieg reden Pia, Jost, Kai und das Gasthaus nicht mehr von Morvans Dunkelheit, sondern schicken zu Hella", () => {
    const s = vorHella();
    setzeFlag(s, "morvan-besiegt");
    const texte = (x: number, y: number) => {
      s.pos = { karte: "stadt", x, y, blick: "N" };
      return untersuche(s).folgen.flatMap((f) => (f.art === "text" ? f.text : []));
    };
    for (const [x, y] of [[9, 0], [11, 6], [23, 5]] as const) {
      const t = texte(x, y).join(" ");
      expect(t).toMatch(/Hella/);
      expect(t).not.toMatch(/nie richtig hell|Holt ihr die Sonne|fehlt/);
    }
    expect(hoereGeruecht(s)).toMatch(/Hella/);
  });

  it("Gerüchte (V99): eins je Spieltag, der Reihe nach, zuerst der Tipp zu den Bremer Stadtmusikanten", () => {
    const s = neuesSpiel(1, "normal", 3);
    const erstes = hoereGeruecht(s);
    expect(erstes).toMatch(/Bremer Stadtmusikanten.*Esel.*Hund.*Katze.*Hahn/);
    expect(hoereGeruecht(s)).toBe(erstes);
    expect(geruechtHeute(s)).toBe(erstes);
    s.zeit = (s.zeit ?? 8 * 60) + 24 * 60;
    expect(geruechtHeute(s)).toBeNull();
    const zweites = hoereGeruecht(s);
    expect(zweites).not.toBe(erstes);
  });

  it("Gerüchte (V100): gelöste Rätsel & gefundene Geheimnisse kommen nicht mehr; jedes `bis`-Flag gibt es in den Karten", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.flags.push("tor:e1:8,11,N", "e1-truhe-schluessel");
    const erstes = hoereGeruecht(s);
    expect(erstes).not.toMatch(/Bremer|Vorratsraum/);
    expect(erstes).toMatch(/Klopft an die Wände/);

    const flags = new Set<string>();
    for (const k of Object.values(KARTEN)) {
      for (const liste of Object.values(k.ereignisse)) for (const e of liste) if ("flag" in e && e.flag) flags.add(e.flag);
    }
    for (const g of GERUECHTE) if (g.bis) expect(flags.has(g.bis), g.bis).toBe(true);

    for (const g of GERUECHTE) if (g.bis) s.flags.push(g.bis);
    s.zeit = (s.zeit ?? 8 * 60) + 24 * 60;
    const texte = new Set(Array.from({ length: 10 }, () => {
      s.zeit! += 24 * 60;
      return hoereGeruecht(s);
    }));
    expect([...texte].every((t) => !GERUECHTE.some((g) => g.bis && g.text === t))).toBe(true);
  });

  it("Weiterspielen nach dem Ende (V93): Kristall ist daheim, Marktplatz, Hella dankt & gibt den Brief (T106), kein zweites Ende", () => {
    const s = vorHella();
    setzeFlag(s, "morvan-besiegt");
    s.rucksack.push({ def: "sonnenkristall" });
    s.pos = { karte: "e3", x: 1, y: 1, blick: "N" };
    gewinne(s);
    expect(s.beendet).toBe(true);
    expect(s.rucksack.some((g) => g.def === "sonnenkristall")).toBe(false);
    weiterspielen(s);
    expect(s.pos).toEqual({ karte: "stadt", x: 7, y: 7, blick: "S" });
    s.pos = { karte: "stadt", x: 7, y: 9, blick: "N" };
    const folgen = untersuche(s).folgen;
    expect(folgen).toHaveLength(1);
    const frage = folgen[0]!;
    if (frage.art !== "frage") throw new Error("Hella fragt nach dem Brief");
    expect(frage.text).toContain("Danke, ihr Helden! Sonnendorf strahlt wieder.");
    const antwort = beantworte(s, frage.zelle, frage.index, true);
    expect(antwort.folgen.some((f) => f.art === "fund" && f.fund.gegenstaende.some((g) => g.def === "hafenbrief"))).toBe(true);
    expect(s.flags).toContain("auftrag-brief-angenommen");
    expect(untersuche(s).folgen.every((f) => f.art === "text")).toBe(true);
    // V93/V148: nach dem Sieg je Tag ein Gerücht – Fest, Wiebke oder wer Fähigkeiten beibringt
    const woche = Array.from({ length: 7 }, () => {
      s.zeit = (s.zeit ?? 8 * 60) + 24 * 60;
      return hoereGeruecht(s);
    });
    expect(woche.some((t) => /feiert/.test(t))).toBe(true);
    expect(woche.some((t) => /Fischer Fritz/.test(t))).toBe(true);
    s.flags.push("kann-schwimmen");
    expect(Array.from({ length: 7 }, () => ((s.zeit! += 24 * 60), hoereGeruecht(s))).some((t) => /Fischer Fritz/.test(t))).toBe(false);
  });
});
