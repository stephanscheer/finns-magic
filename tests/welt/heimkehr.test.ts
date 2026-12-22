import { describe, expect, it } from "vitest";
import { aktuelleKarte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { untersuche } from "../../src/engine/welt/ereignisse";
import { sichtfeld } from "../../src/engine/welt/sicht";
import { hoereGeruecht } from "../../src/engine/stadt";

describe("Heimkehr mit dem Sonnenkristall (V89)", () => {
  const vorHella = () => {
    const s = neuesSpiel(1, "normal", 3);
    setzeFlag(s, "auftrag");
    s.pos = { karte: "stadt", x: 7, y: 7, blick: "S" };
    return s;
  };

  it("vor dem Sieg: Hella schickt euch los, kein Ende", () => {
    const s = vorHella();
    expect(untersuche(s).folgen).toEqual([
      { art: "text", text: ["Bürgermeisterin Hella sagt:", "Der Keller ist im Südosten der Stadt.", "Bringt uns den Sonnenkristall zurück. Viel Glück!"] },
    ]);
  });

  it("Morvan besiegt: Hingehen löst nichts aus, ✋ bei Hella → Gruß, dann das Ende; kein Sockel im Bild", () => {
    const s = vorHella();
    setzeFlag(s, "morvan-besiegt");
    expect(bewege(s, "vor").folgen).toEqual([]);
    expect(s.pos).toMatchObject({ x: 7, y: 8 });
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]).toMatchObject({ objekt: "person" });
    const f = untersuche(s).folgen;
    expect(f[0]).toMatchObject({ art: "text", text: ["Bürgermeisterin Hella sagt:", "Ist das der Sonnenkristall? Ihr habt es geschafft!", "Kommt, wir bringen ihn auf den Turm."] });
    expect(f.slice(1)).toEqual([{ art: "ende", heimkehr: true }]);
  });

  it("nach dem Sieg reden Pia, Jost, Kai und das Gasthaus nicht mehr von Morvans Dunkelheit, sondern schicken zu Hella", () => {
    const s = vorHella();
    setzeFlag(s, "morvan-besiegt");
    const texte = (x: number, y: number) => {
      s.pos = { karte: "stadt", x, y, blick: "N" };
      return untersuche(s).folgen.flatMap((f) => (f.art === "text" ? f.text : []));
    };
    for (const [x, y] of [[9, 0], [11, 6], [15, 4]] as const) {
      const t = texte(x, y).join(" ");
      expect(t).toMatch(/Hella/);
      expect(t).not.toMatch(/nie richtig hell|Holt ihr die Sonne|fehlt/);
    }
    expect(hoereGeruecht(s)).toMatch(/Hella/);
  });
});
