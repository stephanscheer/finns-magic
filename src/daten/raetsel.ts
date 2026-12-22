import type { Raetsel } from "../typen";

/**
 * Rätsel-Inhalte. Je Rätsel drei Varianten (V17): leicht = Auswahl, normal = Zahl, schwer = Wort.
 * Hilfen ≥ 2, die letzte nennt die Lösung (V6). Rechnen bis 100 (leicht bis 20), Wörter in Großbuchstaben.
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
          "Im Keller sind 12 Ratten. 5 laufen weg. Wie viele sind noch da?",
        ],
        typ: "zahl",
        loesung: "7",
        hilfen: ["Rechne 12 minus 5.", "Zähle von 5 hoch bis 12.", "Die Lösung ist 7."],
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
        frage: ["Auf einem alten Fass steht eine Frage.", "In 3 Kisten sind je 5 Äpfel. Wie viele Äpfel sind das?"],
        typ: "zahl",
        loesung: "15",
        hilfen: ["Rechne 5 plus 5 plus 5.", "Die Lösung ist 15."],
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
          "Im Keller liegen 9 Flaschen. Ihr findet noch 8 dazu. Wie viele sind es?",
        ],
        typ: "zahl",
        loesung: "17",
        hilfen: ["Rechne 9 plus 8.", "Erst 9 plus 1 ist 10, dann noch 7 dazu.", "Die Lösung ist 17."],
      },
      schwer: {
        frage: [
          "Ein alter Stein spricht: „Löst mein Rätsel. Dann gibt es Gold!“",
          "Ich bin ein Tier mit langem Hals. Ich fresse Blätter von hohen Bäumen. Wer bin ich?",
        ],
        typ: "wort",
        loesung: "GIRAFFE",
        optionen: ["L", "O"],
        hilfen: ["Ich habe braune Flecken.", "Das Wort fängt mit G an.", "Die Lösung ist GIRAFFE."],
      },
    },
  },
  // E2, Nebenweg: der Rechenstein der Zwerge im Lager (Gold)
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
          "Ein Zwerg trägt 4 Säcke. In jedem Sack sind 10 Goldstücke. Wie viele sind es?",
        ],
        typ: "zahl",
        loesung: "40",
        hilfen: ["Rechne 10 plus 10 plus 10 plus 10.", "Die Lösung ist 40."],
      },
      schwer: {
        frage: [
          "Auf einem Zwergenstein steht: „Wer das weiß, bekommt Gold.“",
          "Ich bin das Werkzeug der Zwerge. Ich habe einen Stiel und eine Spitze aus Eisen.",
        ],
        typ: "wort",
        loesung: "SPITZHACKE",
        optionen: ["M", "U"],
        hilfen: ["Damit schlägt man Steine aus dem Berg.", "Das Wort fängt mit SP an.", "Die Lösung ist SPITZHACKE."],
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
          "Das Zwergentor brummt: „Rechnet für mich!“",
          "Ein Zwerg hat 20 Edelsteine. Er verschenkt 8. Wie viele hat er noch?",
        ],
        typ: "zahl",
        loesung: "12",
        hilfen: ["Rechne 20 minus 8.", "Erst 20 minus 10, dann 2 dazu.", "Die Lösung ist 12."],
      },
      schwer: {
        frage: [
          "Das Zwergentor brummt: „Sagt mir, wer ich bin!“",
          "Ich bin groß, hart und grau. Zwerge schlagen mit der Hacke auf mich. Was bin ich?",
        ],
        typ: "wort",
        loesung: "FELSEN",
        optionen: ["B", "U"],
        hilfen: ["Ich bin ein sehr großer Stein.", "Das Wort fängt mit F an.", "Die Lösung ist FELSEN."],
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
          "Eine Lore fährt 25 Meter. Dann fährt sie noch 25 Meter. Wie weit fährt sie?",
        ],
        typ: "zahl",
        loesung: "50",
        hilfen: ["Rechne 25 plus 25.", "Die Lösung ist 50."],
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
          "Sonnendorf hat 34 Häuser. Es werden 12 neue gebaut. Wie viele sind es dann?",
        ],
        typ: "zahl",
        loesung: "46",
        hilfen: ["Rechne 34 plus 12.", "Erst 34 plus 10, dann noch 2 dazu.", "Die Lösung ist 46."],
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
  // E3, Nebenweg: der funkelnde Kristall in der Grotte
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
        frage: ["Ein Kristall funkelt und fragt:", "Ein Golem hat 60 Steine. Er verliert 15. Wie viele hat er noch?"],
        typ: "zahl",
        loesung: "45",
        hilfen: ["Rechne 60 minus 15.", "Erst 60 minus 10, dann noch 5 weg.", "Die Lösung ist 45."],
      },
      schwer: {
        frage: [
          "Ein Kristall funkelt und fragt:",
          "Ich bin bunt und stehe am Himmel, wenn Sonne und Regen zusammen kommen.",
        ],
        typ: "wort",
        loesung: "REGENBOGEN",
        optionen: ["L", "U"],
        hilfen: ["Ich habe sieben Farben.", "Das Wort fängt mit REGEN an.", "Die Lösung ist REGENBOGEN."],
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
          "Morvan hat 45 Kristalle. Ihr nehmt ihm 20 weg. Wie viele hat er noch?",
        ],
        typ: "zahl",
        loesung: "25",
        hilfen: ["Rechne 45 minus 20.", "Erst 45 minus 10, dann noch einmal minus 10.", "Die Lösung ist 25."],
      },
      schwer: {
        frage: [
          "Das Tor zum Thron flüstert: „Nur Kluge dürfen hinein.“",
          "Ich glitzere und funkle. Morvan hat mich gestohlen. Ich bin der Sonnen…?",
        ],
        typ: "wort",
        loesung: "KRISTALL",
        optionen: ["E", "N"],
        hilfen: ["Ihr sucht mich schon die ganze Zeit.", "Das Wort fängt mit K an.", "Die Lösung ist KRISTALL."],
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
          "Links stehen 18 Kerzen. Rechts stehen auch 18 Kerzen. Wie viele sind es zusammen?",
        ],
        typ: "zahl",
        loesung: "36",
        hilfen: ["Rechne 18 plus 18.", "Erst 18 plus 20, dann 2 weg.", "Die Lösung ist 36."],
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
