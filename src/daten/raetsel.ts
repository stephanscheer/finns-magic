import type { Raetsel } from "../typen";

/**
 * Rätsel-Inhalte. Je Rätsel drei Varianten nach Schwierigkeit (V17):
 * leicht = immer Auswahl (gut lösbar beim Lesenlernen); normal & schwer = Typ frei (auswahl | zahl | wort),
 * abwechslungsreich: Reime, Gegenteile, Reihen & Muster, Wochentage, Logik, Anfangsbuchstaben, „Was bin ich?“.
 * Höchstens 3 normal-Varianten sind Rechenaufgaben. Schwerer (Nebenweg, Gold): `mine-stein` (Zahlenreihe)
 * und `kristall-funkeln` (Logik mit mehreren Bedingungen).
 * Hilfen ≥ 2, führen schrittweise hin, die letzte nennt die Lösung (V6).
 * Zahlen bis 100 (leicht bis 20), Wörter in Großbuchstaben, Auswahl enthält die Lösung genau einmal.
 */
export const RAETSEL: Record<string, Raetsel> = {
  // E1, Pflichtweg: die sprechende Tür
  "keller-tuer": {
    id: "keller-tuer",
    varianten: {
      leicht: {
        frage: ["Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“", "Wie viele Beine hat eine Katze?"],
        typ: "auswahl",
        loesung: "4",
        optionen: ["2", "4", "6"],
        hilfen: ["Denk an eine Katze, die läuft.", "Die Lösung ist 4."],
      },
      normal: {
        frage: [
          "Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“",
          "Ergänze meinen Reim: „Die kleine Maus wohnt in einem …“",
        ],
        typ: "wort",
        loesung: "HAUS",
        optionen: ["M", "L"],
        hilfen: ["Das Wort reimt sich auf Maus.", "Darin wohnt man. Es hat ein Dach.", "Die Lösung ist HAUS."],
      },
      schwer: {
        frage: [
          "Die Tür spricht: „Ich lasse euch durch, wenn ihr klug seid.“",
          "Ich falle vom Himmel und mache alles nass. Was bin ich?",
        ],
        typ: "wort",
        loesung: "REGEN",
        optionen: ["T", "S"],
        hilfen: ["Dann braucht man einen Schirm.", "Das Wort fängt mit R an.", "Die Lösung ist REGEN."],
      },
    },
  },
  // E1, Nebenweg: das alte Weinfass
  "keller-fass": {
    id: "keller-fass",
    varianten: {
      leicht: {
        frage: ["Auf einem alten Fass steht eine Frage.", "Welches Tier fängt Mäuse?"],
        typ: "auswahl",
        loesung: "Katze",
        optionen: ["Fisch", "Katze", "Schnecke"],
        hilfen: ["Das Tier sagt Miau.", "Die Lösung ist Katze."],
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
        typ: "auswahl",
        loesung: "2",
        optionen: ["1", "2", "4"],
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
        typ: "auswahl",
        loesung: "Helm",
        optionen: ["Topf", "Helm", "Hut aus Papier"],
        hilfen: ["Er schützt den Kopf vor Steinen.", "Die Lösung ist Helm."],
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
        typ: "auswahl",
        loesung: "Gold",
        optionen: ["Eis", "Gold", "Wolken"],
        hilfen: ["Es glänzt gelb und ist wertvoll.", "Die Lösung ist Gold."],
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
        typ: "auswahl",
        loesung: "8",
        optionen: ["4", "6", "8"],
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
        typ: "auswahl",
        loesung: "Brot",
        optionen: ["Steine", "Brot", "Schuhe"],
        hilfen: ["Man isst es zum Frühstück.", "Die Lösung ist Brot."],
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
  // E3, Nebenweg: der funkelnde Kristall in der Grotte – schwerer: Logik mit mehreren Bedingungen
  "kristall-funkeln": {
    id: "kristall-funkeln",
    varianten: {
      leicht: {
        frage: ["Ein Kristall funkelt und fragt:", "Was ist kalt und glitzert?"],
        typ: "auswahl",
        loesung: "Eis",
        optionen: ["Feuer", "Eis", "Brot"],
        hilfen: ["Im Winter ist der See davon bedeckt.", "Die Lösung ist Eis."],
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
        typ: "auswahl",
        loesung: "Gelb",
        optionen: ["Blau", "Gelb", "Grün"],
        hilfen: ["Sie hat die Farbe einer Banane.", "Die Lösung ist Gelb."],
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
        frage: ["Ein großer Spiegel aus Kristall fragt:", "Was siehst du, wenn du in einen Spiegel schaust?"],
        typ: "auswahl",
        loesung: "Mich selbst",
        optionen: ["Einen Hund", "Mich selbst", "Den Mond"],
        hilfen: ["Winke mal. Wer winkt zurück?", "Die Lösung ist: Mich selbst."],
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
};
