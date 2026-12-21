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
