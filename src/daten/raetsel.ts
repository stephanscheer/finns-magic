import type { Raetsel } from "../typen";

/**
 * V96: Scherzfrage (Stephan: „ein paar schwere Rätsel, auch bei Leicht“) – dieselbe knifflige Frage in allen
 * Schwierigkeiten mit Buchstaben-Kacheln (leicht & normal 2 Ablenker, schwer 4).
 */
function scherzfrage(
  id: string,
  frage: string[],
  wort: string,
  hilfen: [string, string],
  ablenker: [string, string, string, string],
  /** erster Satz; fehlt → der lachende Rätselstein (Personen fragen selbst) */
  vor = "Ein Stein mit einem lachenden Gesicht ruft: „Rate mal!“",
): Raetsel {
  const gross = wort.toLocaleUpperCase("de");
  const kacheln = (ablenker: string[]) => ({
    frage: [vor, ...frage],
    typ: "wort" as const,
    loesung: gross,
    optionen: ablenker,
    hilfen: [...hilfen, `Die Lösung ist ${gross}.`],
  });
  return { id, varianten: { leicht: kacheln(ablenker.slice(0, 2)), normal: kacheln(ablenker.slice(0, 2)), schwer: kacheln(ablenker) } };
}

/**
 * Rätsel-Inhalte. Je Rätsel drei Varianten nach Schwierigkeit (V17):
 * leicht = frei eingeben (Stephan: „auch auf einfach als Freitext, mit paar Buchstaben mehr“): Wort per Kacheln mit
 * 2 Ablenkern, Zahl per Ziffernblock, einfache Fragen; normal & schwer = Typ frei (auswahl | zahl | wort),
 * abwechslungsreich: Reime, Gegenteile, Reihen & Muster, Wochentage, Logik, Anfangsbuchstaben, „Was bin ich?“.
 * Höchstens 3 normal-Varianten sind Rechenaufgaben. Schwerer (Nebenweg, Gold): `mine-stein` (Zahlenreihe)
 * und `kristall-funkeln` (Logik mit mehreren Bedingungen); Scherzfragen (V96) in allen Schwierigkeiten knifflig.
 * Hilfen ≥ 2, führen schrittweise hin, die letzte nennt die Lösung (V6).
 * Zahlen bis 100 (leicht bis 20), Wörter in Großbuchstaben, Auswahl enthält die Lösung genau einmal.
 */
export const RAETSEL: Record<string, Raetsel> = {
  // V96: Scherzfragen-Steine (Nebenwege, Gold & Edelsteine)
  "scherz-kamm": scherzfrage(
    "scherz-kamm",
    ["Ich habe viele Zähne, aber ich beiße nie.", "Was bin ich?"],
    "Kamm",
    ["Du brauchst mich für deine Haare.", "Ich reime mich auf Lamm."],
    ["L", "T", "O", "U"],
  ),
  "scherz-nase": scherzfrage(
    "scherz-nase",
    ["Ich habe Flügel und kann nicht fliegen.", "Ich habe nur ein Bein und kann doch laufen.", "Was bin ich?"],
    "Nase",
    ["Ich bin mitten in deinem Gesicht.", "Wenn du Schnupfen hast, laufe ich."],
    ["R", "O", "L", "I"],
  ),
  "scherz-loch": scherzfrage(
    "scherz-loch",
    ["Je mehr man von mir wegnimmt, desto größer werde ich.", "Was bin ich?"],
    "Loch",
    ["Man gräbt mich mit einer Schaufel.", "Ein Maulwurf macht viele davon."],
    ["A", "U", "S", "E"],
  ),
  "scherz-flasche": scherzfrage(
    "scherz-flasche",
    ["Ich habe einen Hals, aber keinen Kopf.", "Ich habe einen Bauch, aber keine Beine.", "Was bin ich?"],
    "Flasche",
    ["In mir ist oft Saft oder Wasser.", "Man macht mich mit einem Korken zu."],
    ["R", "N", "O", "T"],
  ),
  "scherz-buch": scherzfrage(
    "scherz-buch",
    ["Ich habe einen Rücken, aber keinen Bauch.", "Ich habe viele Seiten, aber keine Arme.", "Was bin ich?"],
    "Buch",
    ["Du kannst mich lesen.", "In mir stehen Geschichten."],
    ["A", "L", "E", "R"],
  ),
  // V101: Außenwelt – Scherzfrage am Rübenhof
  "scherz-handtuch": scherzfrage(
    "scherz-handtuch",
    ["Ich werde immer nasser, je mehr ich trockne.", "Was bin ich?"],
    "Handtuch",
    ["Du brauchst mich nach dem Baden.", "Ich hänge im Badezimmer."],
    ["E", "O", "S", "R"],
  ),
  // V106/V138: Bibliothek im Palas der Burg Sturmwacht, Kornfelder (C5)
  "scherz-wuerfel": scherzfrage(
    "scherz-wuerfel",
    ["Ich habe viele Augen, aber ich sehe nichts.", "Was bin ich?"],
    "Würfel",
    ["Du brauchst mich für ein Brettspiel.", "Ich habe sechs Seiten."],
    ["A", "N", "S", "I"],
  ),
  "scherz-kerze": scherzfrage(
    "scherz-kerze",
    ["Je länger ich brenne, desto kürzer werde ich.", "Was bin ich?"],
    "Kerze",
    ["Ich bin aus Wachs.", "Ich stehe auf dem Geburtstagskuchen."],
    ["A", "N", "I", "L"],
  ),
  // T106/T107: Windhafen (Marktplatz) und Kanal
  "scherz-bruecke": scherzfrage(
    "scherz-bruecke",
    ["Ich gehe über das Wasser und werde nie nass.", "Was bin ich?"],
    "Brücke",
    ["Ich bin aus Holz oder aus Stein.", "Man läuft auf mir über den Fluss."],
    ["A", "N", "S", "T"],
  ),
  "scherz-nagel": scherzfrage(
    "scherz-nagel",
    ["Ich habe einen Kopf, aber kein Gesicht.", "Man haut mir auf den Kopf, und ich halte still.", "Was bin ich?"],
    "Nagel",
    ["Ich bin aus Eisen und spitz.", "Der Hammer haut mich ins Holz."],
    ["R", "O", "S", "T"],
  ),
  // V102: Brückentroll Knorz an der Alten Brücke – erst gelöst, dann darf die Gruppe hinüber
  "troll-bruecke": {
    id: "troll-bruecke",
    varianten: {
      leicht: {
        frage: ["Knorz brummt: „Ich habe ein Bett, aber ich schlafe nie.", "Ich laufe, aber ich habe keine Beine. Was bin ich?“"],
        typ: "wort",
        loesung: "FLUSS",
        optionen: ["B", "T"],
        hilfen: ["Fische schwimmen in mir.", "Über mich führt diese Brücke.", "Die Lösung ist FLUSS."],
      },
      normal: {
        frage: ["Knorz brummt: „Ich habe ein Bett, aber ich schlafe nie.", "Ich laufe, aber ich habe keine Beine. Was bin ich?“"],
        typ: "wort",
        loesung: "FLUSS",
        optionen: ["E", "A"],
        hilfen: ["Fische schwimmen in mir.", "Über mich führt diese Brücke.", "Die Lösung ist FLUSS."],
      },
      schwer: {
        frage: ["Knorz brummt: „Ich habe ein Bett und einen Mund, aber ich schlafe und esse nie.", "Ich laufe immer, aber ich habe keine Beine. Was bin ich?“"],
        typ: "wort",
        loesung: "FLUSS",
        optionen: ["E", "A", "T", "R"],
        hilfen: ["Fische schwimmen in mir.", "Über mich führt diese Brücke.", "Die Lösung ist FLUSS."],
      },
    },
  },
  // E1, Pflichtweg: die sprechende Tür
  "keller-tuer": {
    id: "keller-tuer",
    varianten: {
      // V99 (Stephan: „Katze zu leicht – Bremer Stadtmusikanten“): Tipp im Gasthaus (1. Gerücht)
      leicht: {
        frage: ["Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“", "Wie viele Beine haben die Bremer Stadtmusikanten zusammen?"],
        typ: "zahl",
        loesung: "14",
        hilfen: ["Es sind ein Esel, ein Hund, eine Katze und ein Hahn.", "Drei Tiere haben 4 Beine. Der Hahn hat 2.", "Die Lösung ist 14."],
      },
      normal: {
        frage: ["Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“", "Wie viele Beine haben die Bremer Stadtmusikanten zusammen?"],
        typ: "zahl",
        loesung: "14",
        hilfen: ["Es sind ein Esel, ein Hund, eine Katze und ein Hahn.", "Drei Tiere haben 4 Beine. Der Hahn hat 2.", "Die Lösung ist 14."],
      },
      schwer: {
        frage: [
          "Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“",
          "Die Bremer Stadtmusikanten stehen aufeinander. Wie viele Beine haben sie zusammen?",
        ],
        typ: "zahl",
        loesung: "14",
        hilfen: ["Im Gasthaus weiß man, welche Tiere es sind.", "Esel, Hund und Katze haben je 4 Beine. Der Hahn hat 2.", "Die Lösung ist 14."],
      },
    },
  },
  // E1, Nebenweg: das alte Weinfass
  "keller-fass": {
    id: "keller-fass",
    varianten: {
      leicht: {
        frage: ["Auf einem alten Fass steht eine Frage.", "Welches Tier fängt Mäuse?"],
        typ: "wort",
        loesung: "KATZE",
        optionen: ["F", "S"],
        hilfen: ["Das Tier sagt Miau.", "Die Lösung ist KATZE."],
      },
      normal: {
        frage: [
          "Auf einem alten Fass steht eine Frage.",
          "Neben dem Fass schlafen 2 Katzen und 1 Huhn. Wie viele Beine sind das zusammen?",
        ],
        typ: "zahl",
        loesung: "10",
        hilfen: ["Eine Katze hat 4 Beine. Ein Huhn hat 2 Beine.", "Rechne 4 plus 4 plus 2.", "Die Lösung ist 10."],
      },
      schwer: {
        frage: [
          "Auf einem alten Fass steht eine Frage.",
          "Ich habe einen Bart, aber kein Gesicht. Ich öffne Türen. Was bin ich?",
        ],
        typ: "wort",
        loesung: "SCHLÜSSEL",
        optionen: ["A", "R"],
        hilfen: [
          "Man steckt mich in ein Schloss.",
          "Das Wort fängt mit SCH an.",
          "Die Lösung ist SCHLÜSSEL.",
        ],
      },
    },
  },
  // E1, Nebenweg: der sprechende Stein im Weinkeller (Gold)
  "keller-stein": {
    id: "keller-stein",
    varianten: {
      leicht: {
        frage: ["Ein alter Stein spricht: „Löst mein Rätsel. Dann gibt es Gold!“", "Wie viele Räder hat ein Fahrrad?"],
        typ: "zahl",
        loesung: "2",
        hilfen: ["Eins vorne, eins hinten.", "Die Lösung ist 2."],
      },
      normal: {
        frage: [
          "Ein alter Stein spricht: „Löst mein Rätsel. Dann gibt es Gold!“",
          "Heute ist Montag. Welcher Tag ist übermorgen?",
        ],
        typ: "auswahl",
        loesung: "Mittwoch",
        optionen: ["Dienstag", "Mittwoch", "Donnerstag"],
        hilfen: ["Übermorgen ist der Tag nach morgen.", "Morgen ist Dienstag. Welcher Tag kommt danach?", "Die Lösung ist Mittwoch."],
      },
      schwer: {
        frage: [
          "Ein alter Stein spricht: „Löst mein Rätsel. Dann gibt es Gold!“",
          "Gestern war Sonntag. Welcher Tag ist morgen?",
        ],
        typ: "wort",
        loesung: "DIENSTAG",
        optionen: ["R", "U"],
        hilfen: [
          "Wenn gestern Sonntag war, dann ist heute Montag.",
          "Morgen ist der Tag nach Montag.",
          "Die Lösung ist DIENSTAG.",
        ],
      },
    },
  },
  // E2, Nebenweg: der Rechenstein der Zwerge im Lager (Gold) – schwerer: Zahlenreihe
  "mine-stein": {
    id: "mine-stein",
    varianten: {
      leicht: {
        frage: ["Auf einem Zwergenstein steht: „Wer das weiß, bekommt Gold.“", "Was setzt ein Zwerg in der Mine auf den Kopf?"],
        typ: "wort",
        loesung: "HELM",
        optionen: ["T", "U"],
        hilfen: ["Er schützt den Kopf vor Steinen.", "Die Lösung ist HELM."],
      },
      normal: {
        frage: [
          "Auf einem Zwergenstein steht: „Wer das weiß, bekommt Gold.“",
          "Ein Zwerg legt Goldhaufen: 1, 1, 2, 3, 5. Wie viele Goldstücke hat der nächste Haufen?",
        ],
        typ: "zahl",
        loesung: "8",
        hilfen: [
          "Schau dir immer zwei Zahlen nebeneinander an.",
          "Zähle die zwei Zahlen davor zusammen. 1 plus 2 ist 3. 2 plus 3 ist 5.",
          "Jetzt rechne 3 plus 5.",
          "Die Lösung ist 8.",
        ],
      },
      schwer: {
        frage: [
          "Auf einem Zwergenstein steht: „Wer das weiß, bekommt Gold.“",
          "Ein Zwerg legt Goldhaufen: 2, 3, 5, 8, 13. Wie viele Goldstücke hat der nächste Haufen?",
        ],
        typ: "zahl",
        loesung: "21",
        hilfen: [
          "Schau dir immer die zwei Zahlen davor an.",
          "2 plus 3 ist 5. 3 plus 5 ist 8. 5 plus 8 ist 13.",
          "Jetzt rechne 8 plus 13.",
          "Die Lösung ist 21.",
        ],
      },
    },
  },
  // E2, Pflichtweg: das Zwergentor
  "mine-tor": {
    id: "mine-tor",
    varianten: {
      leicht: {
        frage: ["Das Zwergentor brummt: „Sagt mir, was wir suchen!“", "Was graben Zwerge in der Mine?"],
        typ: "wort",
        loesung: "GOLD",
        optionen: ["E", "W"],
        hilfen: ["Es glänzt gelb und ist wertvoll.", "Die Lösung ist GOLD."],
      },
      normal: {
        frage: [
          "Das Zwergentor brummt: „Sagt mir, was wir suchen!“",
          "Nimm von jedem Wort den ersten Buchstaben: Gans, Oma, Lampe, Dach.",
        ],
        typ: "wort",
        loesung: "GOLD",
        optionen: ["E", "R"],
        hilfen: ["Gans gibt G. Oma gibt O.", "Dann kommt L von Lampe und D von Dach.", "Die Lösung ist GOLD."],
      },
      schwer: {
        frage: [
          "Das Zwergentor brummt: „Sagt mir, was wir suchen!“",
          "Nimm von jedem Wort den ersten Buchstaben.",
          "Esel, Dach, Ente, Lampe, Sonne, Tasse, Eis, Igel, Nase.",
        ],
        typ: "wort",
        loesung: "EDELSTEIN",
        optionen: ["R", "U"],
        hilfen: ["Esel gibt E. Dach gibt D. Ente gibt E.", "Das Wort fängt mit EDEL an.", "Die Lösung ist EDELSTEIN."],
      },
    },
  },
  // E2, Nebenweg: die Rätsel-Truhe der Zwerge
  "mine-truhe": {
    id: "mine-truhe",
    varianten: {
      leicht: {
        frage: ["Die Truhe hat ein Schloss mit einer Frage.", "Wie viele Beine hat eine Spinne?"],
        typ: "zahl",
        loesung: "8",
        hilfen: ["Es sind mehr als bei einem Käfer.", "Die Lösung ist 8."],
      },
      normal: {
        frage: [
          "Die Truhe hat ein Schloss mit einer Frage.",
          "Edelsteine liegen in einer Reihe: rot, rot, blau, rot, rot, blau, rot, rot.",
          "Welche Farbe kommt als Nächstes?",
        ],
        typ: "auswahl",
        loesung: "Blau",
        optionen: ["Rot", "Blau", "Grün"],
        hilfen: ["Sprich die Reihe laut. Hörst du das Muster?", "Nach zwei roten kommt immer ein blauer.", "Die Lösung ist Blau."],
      },
      schwer: {
        frage: [
          "Die Truhe hat ein Schloss mit einer Frage.",
          "Ich leuchte im Dunkeln. Man trägt mich an einem Griff. Was bin ich?",
        ],
        typ: "wort",
        loesung: "LATERNE",
        optionen: ["K", "O"],
        hilfen: ["In mir brennt eine Kerze.", "Das Wort fängt mit L an.", "Die Lösung ist LATERNE."],
      },
    },
  },
  // Stadt: der alte Wegstein (Gegenstand + Gold)
  "stadt-wegstein": {
    id: "stadt-wegstein",
    varianten: {
      leicht: {
        frage: ["Auf einem alten Wegstein steht eine Frage.", "Was backt der Bäcker?"],
        typ: "wort",
        loesung: "BROT",
        optionen: ["S", "C"],
        hilfen: ["Man isst es zum Frühstück.", "Die Lösung ist BROT."],
      },
      normal: {
        frage: [
          "Auf einem alten Wegstein steht eine Frage.",
          "Das Gegenteil von groß ist klein. Was ist das Gegenteil von hell?",
        ],
        typ: "wort",
        loesung: "DUNKEL",
        optionen: ["A", "S"],
        hilfen: ["In der Nacht ohne Licht ist es nicht hell.", "Das Wort fängt mit D an.", "Die Lösung ist DUNKEL."],
      },
      schwer: {
        frage: [
          "Auf einem alten Wegstein steht eine Frage.",
          "Ich stehe auf dem Marktplatz. Man holt Wasser aus mir. Was bin ich?",
        ],
        typ: "wort",
        loesung: "BRUNNEN",
        optionen: ["A", "M"],
        hilfen: ["Ich plätschere leise.", "Das Wort fängt mit B an.", "Die Lösung ist BRUNNEN."],
      },
    },
  },
  // Stadt: Rätselstein im Hühnerhof (Volksrätsel, Gold + Heiltrank)
  "stadt-ei": {
    id: "stadt-ei",
    varianten: {
      leicht: {
        frage: ["Auf einem Stein im Hühnerhof steht ein Rätsel.", "Ein weißes Häuschen ohne Tür und Fenster.", "Drinnen wohnt ein gelber Schatz. Was ist das?"],
        typ: "wort",
        loesung: "EI",
        optionen: ["S", "H"],
        hilfen: ["Ein Huhn legt es.", "Die Lösung ist EI."],
      },
      normal: {
        frage: ["Auf einem Stein im Hühnerhof steht ein Rätsel.", "Ein weißes Häuschen ohne Tür und Fenster.", "Drinnen wohnt ein gelber Schatz. Was ist das?"],
        typ: "wort",
        loesung: "EI",
        optionen: ["A", "U"],
        hilfen: ["Ein Huhn legt es.", "Zu Ostern malt man es bunt an.", "Die Lösung ist EI."],
      },
      schwer: {
        frage: [
          "Auf einem Stein im Hühnerhof steht ein Rätsel.",
          "Ein weißes Häuschen ohne Tür und Fenster. Drinnen wohnt ein gelber Schatz.",
          "Wer hinaus will, muss die Wand zerbrechen. Was ist das?",
        ],
        typ: "wort",
        loesung: "EI",
        optionen: ["A", "U", "N", "S"],
        hilfen: ["Aus ihm schlüpft ein Küken.", "Ein Huhn legt es.", "Die Lösung ist EI."],
      },
    },
  },
  // E3, Nebenweg: der funkelnde Kristall in der Grotte – schwerer: Logik mit mehreren Bedingungen
  "kristall-funkeln": {
    id: "kristall-funkeln",
    varianten: {
      leicht: {
        frage: ["Ein Kristall funkelt und fragt:", "Was ist kalt und glitzert?"],
        typ: "wort",
        loesung: "EIS",
        optionen: ["F", "B"],
        hilfen: ["Im Winter ist der See davon bedeckt.", "Die Lösung ist EIS."],
      },
      normal: {
        frage: [
          "Ein Kristall funkelt und fragt:",
          "Es gibt einen roten, einen blauen und einen grünen Kristall.",
          "Der rote ist größer als der blaue. Der grüne ist größer als der rote.",
          "Welcher Kristall ist am größten?",
        ],
        typ: "auswahl",
        loesung: "Grün",
        optionen: ["Rot", "Blau", "Grün"],
        hilfen: [
          "Male drei Kreise und schreibe die Farben dazu.",
          "Der rote ist größer als der blaue. Der grüne ist noch größer als der rote.",
          "Die Lösung ist Grün.",
        ],
      },
      schwer: {
        frage: [
          "Ein Kristall funkelt und fragt:",
          "Es gibt vier Kristalle: rot, blau, grün und gelb.",
          "Der rote ist größer als der blaue. Der grüne ist kleiner als der blaue.",
          "Der gelbe ist größer als der rote. Welcher Kristall ist am größten?",
        ],
        typ: "auswahl",
        loesung: "Gelb",
        optionen: ["Rot", "Blau", "Grün", "Gelb"],
        hilfen: [
          "Fang beim kleinsten an. Der grüne ist kleiner als der blaue.",
          "Nach dem grünen kommt der blaue. Dann kommt der rote.",
          "Der gelbe ist noch größer als der rote.",
          "Die Lösung ist Gelb.",
        ],
      },
    },
  },
  // E3, Pflichtweg: das Tor zum Thron
  "kristall-tor": {
    id: "kristall-tor",
    varianten: {
      leicht: {
        frage: ["Das Tor zum Thron flüstert: „Nur Kluge dürfen hinein.“", "Welche Farbe hat die Sonne?"],
        typ: "wort",
        loesung: "GELB",
        optionen: ["A", "R"],
        hilfen: ["Sie hat die Farbe einer Banane.", "Die Lösung ist GELB."],
      },
      normal: {
        frage: [
          "Das Tor zum Thron flüstert: „Nur Kluge dürfen hinein.“",
          "Ich gehe am Morgen auf und am Abend unter. Ohne mich ist es Nacht. Was bin ich?",
        ],
        typ: "wort",
        loesung: "SONNE",
        optionen: ["M", "D"],
        hilfen: ["Ich bin hell, warm und gelb.", "Das Wort fängt mit S an.", "Die Lösung ist SONNE."],
      },
      schwer: {
        frage: [
          "Das Tor zum Thron flüstert: „Nur Kluge dürfen hinein.“",
          "Ich habe vier Beine, aber ich laufe nie. Ein König sitzt auf mir. Was bin ich?",
        ],
        typ: "wort",
        loesung: "THRON",
        optionen: ["S", "U"],
        hilfen: ["Ich bin ein sehr schöner, großer Stuhl.", "Das Wort fängt mit TH an.", "Die Lösung ist THRON."],
      },
    },
  },
  // E3, Nebenweg: der Zauberspiegel
  "kristall-spiegel": {
    id: "kristall-spiegel",
    varianten: {
      leicht: {
        frage: ["Ein großer Spiegel aus Kristall fragt:", "Wen siehst du, wenn du in einen Spiegel schaust?"],
        typ: "wort",
        loesung: "MICH",
        optionen: ["U", "O"],
        hilfen: ["Winke mal. Wer winkt zurück?", "Die Lösung ist MICH."],
      },
      normal: {
        frage: [
          "Ein großer Spiegel aus Kristall fragt:",
          "Ein Wort bleibt gleich, wenn man es rückwärts liest. Welches Wort ist es?",
        ],
        typ: "auswahl",
        loesung: "OTTO",
        optionen: ["MAUS", "OTTO", "BAUM"],
        hilfen: ["Lies jedes Wort von hinten nach vorne.", "Bei einem Wort kommt dasselbe Wort heraus.", "Die Lösung ist OTTO."],
      },
      schwer: {
        frage: [
          "Ein großer Spiegel aus Kristall fragt:",
          "Ich drehe Wörter um. Ich zeige NEBEL. Wie heißt das Wort rückwärts gelesen?",
        ],
        typ: "wort",
        loesung: "LEBEN",
        optionen: ["A", "S"],
        hilfen: ["Lies NEBEL von hinten nach vorne.", "Das Wort fängt mit L an.", "Die Lösung ist LEBEN."],
      },
    },
  },
  // Kapitel „Die Schatten von Nox“: Moorbach (Froschteich) und Rätselsteine draußen
  "scherz-frosch": scherzfrage(
    "scherz-frosch",
    ["Erst bin ich klein und schwarz und habe einen Schwanz.", "Dann wachsen mir Beine.", "Zuletzt hüpfe ich und rufe Quak!", "Was bin ich?"],
    "Frosch",
    ["Am Anfang heiße ich Kaulquappe.", "Ich bin grün und sitze gern auf einem Seerosenblatt."],
    ["K", "U", "A", "E"],
  ),
  "stein-schatten": scherzfrage(
    "stein-schatten",
    ["Ich folge dir überall hin.", "Ich bin immer da, wenn die Sonne scheint.", "Aber anfassen kannst du mich nie.", "Was bin ich?"],
    "Schatten",
    ["Ich bin dunkel und liege auf dem Boden.", "Ich mache alles nach, was du machst."],
    ["L", "R", "U", "D"],
  ),
  "stein-pilz": scherzfrage(
    "stein-pilz",
    ["Ich habe einen Hut, aber keinen Kopf.", "Ich habe einen Fuß, aber keinen Schuh.", "Was bin ich?"],
    "Pilz",
    ["Ich wachse im Wald auf dem Boden.", "Manche von mir sind rot mit weißen Punkten."],
    ["E", "A", "T", "S"],
  ),
  // versunkener Tempel: Rätselstein in der Nordostecke
  "stein-schwamm": scherzfrage(
    "stein-schwamm",
    ["Ich bin voller Löcher.", "Trotzdem halte ich Wasser fest.", "Was bin ich?"],
    "Schwamm",
    ["Man wäscht sich damit in der Badewanne.", "Ich bin weich und wohne auch im Meer."],
    ["E", "R", "L", "T"],
  ),
  // Kapitel „Der Waldkristall“: Zwergentunnel, Flüsterwald, Blattheim, Uralter Baum
  "stein-echo": scherzfrage(
    "stein-echo",
    ["Ich antworte dir immer.", "Aber ich habe keinen Mund.", "Ich wohne in Bergen und Höhlen.", "Was bin ich?"],
    "Echo",
    ["Ruf laut „Hallo!“ in eine Höhle.", "Dann rufe ich zurück: „Hallo!“"],
    ["L", "A", "R", "S"],
  ),
  "stein-regen": scherzfrage(
    "stein-regen",
    ["Ich falle vom Himmel, aber ich tue mir nie weh.", "Nach mir wachsen die Blumen.", "Was bin ich?"],
    "Regen",
    ["Ich komme aus grauen Wolken.", "Dann braucht ihr einen Schirm."],
    ["S", "T", "I", "L"],
  ),
  "stein-baum": scherzfrage(
    "stein-baum",
    ["Ich habe viele Ringe, aber keine Finger.", "Ich habe eine Krone, aber ich bin kein König.", "Was bin ich?"],
    "Baum",
    ["Meine Ringe sind in meinem Stamm.", "Meine Krone ist aus Blättern."],
    ["R", "O", "S", "T"],
  ),
  "baum-blatt": scherzfrage(
    "baum-blatt",
    ["Im Frühling bin ich grün.", "Im Herbst werde ich bunt und falle herunter.", "Was bin ich?"],
    "Blatt",
    ["Ich wachse an einem Ast.", "Viele von mir machen die Krone eines Baumes."],
    ["U", "E", "R", "S"],
    "In die Rinde sind Buchstaben geschnitzt. Darunter steht: „Wer das Rätsel löst, darf weiter.“",
  ),
  "elster-mond": scherzfrage(
    "elster-mond",
    ["Ich bin rund und silbern.", "Ich leuchte in der Nacht, aber ich bin kein Stern.", "Manchmal ist nur die Hälfte von mir zu sehen.", "Was bin ich?"],
    "Mond",
    ["Ich stehe am Himmel, wenn die Sonne schläft.", "Der Wolf heult mich an."],
    ["S", "E", "L", "T"],
    "Ella hüpft auf und ab: „Ein Rätsel! Ein Rätsel!“",
  ),
  "hirsch-uhr": scherzfrage(
    "hirsch-uhr",
    ["Ich habe Zeiger, aber ich zeige nie mit dem Finger.", "Ich habe ein Gesicht, aber keine Nase.", "Ich sage dir, wann du schlafen musst.", "Was bin ich?"],
    "Uhr",
    ["Ich mache tick, tack, tick, tack.", "Ich hänge oft an der Wand."],
    ["N", "E", "A", "T"],
    "Hirsch Hubert senkt sein großes Geweih: „Hört gut zu.“",
  ),
};
