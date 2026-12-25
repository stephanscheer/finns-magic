import type { Wert } from "../typen";

/** Werte oben im Held-Bogen (aus Stufe, Klasse & Ausrüstung) */
export type Kernwert = "stufe" | "erfahrung" | "lp" | "zp" | "ruestung";

export const KERN_REIHE: readonly Kernwert[] = ["stufe", "erfahrung", "lp", "zp", "ruestung"];
export const KERN_NAME: Record<Kernwert, string> = {
  stufe: "Stufe", erfahrung: "Erfahrung", lp: "Lebenspunkte", zp: "Zauberpunkte", ruestung: "Rüstung",
};

/**
 * Was ein Wert bringt – kurz, für Leseanfänger (V22: Satz ≤ 16 Wörter).
 * Jede Aussage folgt den Formeln in src/regeln/formeln.ts; Klassen heißen wie im Spiel (feste Gruppe, V31).
 * Dieselben Texte stehen wörtlich in eltern.html („Was bringen die Werte?“).
 */
export const KERN_TEXT: Record<Kernwert, string> = {
  stufe: "Jede Stufe gibt mehr Lebenspunkte und bessere Treffer. Manche Zauber und Sachen brauchen eine hohe Stufe.",
  erfahrung: "Gibt es für Siege, Rätsel und Aufträge. Ist die rechte Zahl erreicht, kann man in der Trainingshalle aufsteigen.",
  lp: "Bei 0 wird der Held bewusstlos. Tränke, Heilzauber, Rast und Tempel heilen.",
  zp: "Jeder Zauber kostet Zauberpunkte. Zaubertränke, Rast und Tempel füllen sie wieder auf.",
  ruestung: "Je höher, desto seltener treffen Monster. Kommt von der Ausrüstung und von Tempo.",
};

export const WERT_TEXT: Record<Wert, string> = {
  kraft: "Nahwaffen treffen öfter und machen mehr Schaden. Hilft beim Aufbrechen von Schlössern. Schwere Waffen und Rüstungen brauchen Kraft.",
  klugheit: "Nur für die Zauberin wichtig. Mehr Klugheit gibt ihr mehr Zauberpunkte.",
  weisheit: "Nur für den Kleriker wichtig. Mehr Weisheit gibt ihm mehr Zauberpunkte.",
  ausdauer: "Gibt mehr Lebenspunkte. Bewusstlose Helden sterben mit viel Ausdauer nicht so schnell.",
  tempo: "Monster treffen seltener. Fliehen klappt öfter. Auf „Schwer“ ist man im Kampf früher dran.",
  geschick: "Fernwaffen treffen öfter, Nahwaffen etwas öfter. Die Diebin knackt Schlösser und entschärft Fallen besser. Manche Waffen brauchen Geschick.",
  glueck: "Öfter ein Volltreffer mit doppeltem Schaden. Man findet leichter Fallen und Geheimtüren.",
};
