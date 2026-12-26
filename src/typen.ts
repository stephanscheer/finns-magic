/**
 * Gemeinsame Typen aller Module (Vertrag zwischen Engine, Daten, Ansicht und UI).
 * Änderungen hier betreffen alle Teile → nur bewusst und abgestimmt ändern.
 * Siehe docs/architektur.md für Zuständigkeiten und Modul-Schnittstellen.
 */

// ── Grundlagen ───────────────────────────────────────────────────────────

export type Richtung = "N" | "O" | "S" | "W";
/** x wächst nach Osten, y wächst nach Süden. (0,0) = Nordwest-Ecke. */
export type Pos = { karte: string; x: number; y: number; blick: Richtung };
export type Schwierigkeit = "leicht" | "normal" | "schwer";
/** V106: `burg` = Burg Sturmwacht (graue Quadermauern, Eichentüren, Hofpflaster, Himmel wie die Stadt) */
export type Kachelsatz = "stadt" | "stein" | "kristall" | "burg" | "hafen" | "kanal" | "palast" | "kerker" | "moor" | "tempel" | "hexe" | "elfen" | "baum";

export type Wert = "kraft" | "klugheit" | "weisheit" | "ausdauer" | "tempo" | "geschick" | "glueck";
export type Werte = Record<Wert, number>;
export type Klasse = "barbar" | "dieb" | "kleriker" | "zauberer";
export type HeldId = "torvik" | "lysa" | "hagen" | "mira";
export type Platz = "nah" | "fern" | "koerper" | "schild" | "helm" | "ring" | "amulett";
export type HeldZustand = "vergiftet" | "schlaeft" | "bewusstlos" | "tot";
export type Seltenheit = 1 | 2 | 3 | 4;

// ── Gegenstände ──────────────────────────────────────────────────────────

export type GegenstandArt = "waffe" | "ruestung" | "schmuck" | "trank" | "rolle" | "licht" | "schluessel" | "quest";
/** Fernwaffen-Geschoss für Animation & Ton. */
export type Geschoss = "pfeil" | "bolzen" | "stein" | "dolch" | "axt";

export type GegenstandDef = {
  id: string;
  name: string;
  /** id eines SVG-Symbols in src/ui/symbole.svg */
  icon: string;
  art: GegenstandArt;
  platz?: Platz;
  schaden?: [number, number];
  zweihand?: boolean;
  geschoss?: Geschoss;
  ruestung?: number;
  boni?: Partial<Werte>;
  klassen: Klasse[];
  braucht?: Partial<Record<Wert | "stufe", number>>;
  preis: number;
  seltenheit: Seltenheit;
  /** Trank: Wirkung; Rolle: gelehrter Zauber */
  trank?: { lp?: number; zp?: number; heilt?: HeldZustand[] };
  rolle?: { zauber: string };
  beschreibung?: string;
};
/** Material (Eisen, Stahl, Silber …) → Schaden/Rüstung + */
export type Material = { id: string; name: string; fuer: Platz[]; schaden?: number; ruestung?: number; preisFaktor: number; seltenheit: Seltenheit };
/** Zusatz („Flammen-“, „der Stärke“ …) → Bonus */
export type Zusatz = {
  id: string;
  name: string;
  /** "vor" → „Flammen-Schwert“, "nach" → „Ring der Stärke“ */
  stellung: "vor" | "nach";
  fuer: Platz[];
  boni?: Partial<Werte>;
  schaden?: number;
  ruestung?: number;
  preisFaktor: number;
  seltenheit: Seltenheit;
};
/** Instanz im Spielstand; `anzahl` nur bei stapelbaren Gegenständen (Tränke, Rollen, Fackeln; V61), fehlt = 1 */
export type Gegenstand = { def: string; material?: string; zusatz?: string; anzahl?: number };

export type Beute =
  | { gegenstand: string }
  | { tabelle: string; anzahl: number }
  | { gold: [number, number] }
  | { edelsteine: number };

/** Ergebnis eines Beute-Wurfs, wird im Fund-Fenster verteilt. */
export type Fund = { gold: number; edelsteine: number; gegenstaende: Gegenstand[] };

// ── Zauber ───────────────────────────────────────────────────────────────

export type ZauberEffekt =
  | "funken" | "licht" | "schlaf" | "schild" | "oeffnen" | "eis" | "blitz" | "feuerball" | "heimweg"
  | "heilung" | "segen" | "entgiften" | "aufwecken" | "sonnenstrahl" | "erwecken";
export type ZauberDef = {
  id: string;
  name: string;
  schule: "arkan" | "heilig";
  stufe: number;
  zp: number;
  edelsteine?: number;
  einsatz: "kampf" | "erkundung" | "beide";
  ziel: "monster" | "alleMonster" | "held" | "gruppe" | "keins";
  preis: number;
  text: string;
  effekt: ZauberEffekt;
};

// ── Monster ──────────────────────────────────────────────────────────────

export type TodArt = "blut" | "knochen" | "stein" | "schleim" | "rauch" | "kristall";
/** Grundbilder (FLUX). Varianten = gleiche Grundbilder mit `toenung`. */
export type MonsterBild = "ratte" | "schleim" | "kobold" | "spinne" | "golem" | "skelett" | "morvan" | "wolf" | "keiler" | "hornisse" | "krebs" | "troll" | "assel" | "rattenkoenig"
  | "irrlicht" | "moorkroete" | "schattenwolf" | "besen" | "muschelgolem" | "schattenaal" | "schattenwaechter"
  | "steinbeisser" | "glimmerkaefer" | "schattenkraehe" | "wurzelwicht" | "borkenkaefer" | "dornenranke" | "pilzling" | "schattenranke";
export type MonsterDef = {
  id: string;
  name: string;
  bild: MonsterBild;
  /** CSS-Farbe; Laufzeit-Tönung (source-atop) für Varianten */
  toenung?: string;
  /** V126: Stufe, für die diese Werte gelten; in höheren Gebieten wächst das Monster mit (`monsterWerte`) */
  stufe: number;
  lp: number;
  ruestung: number;
  angriff: { schaden: [number, number]; fern?: boolean; zustand?: "gift" | "schlaf"; treffer: number };
  tempo: number;
  ep: number;
  /** id einer Beutetabelle (src/daten/beute.ts) */
  beute: string;
  tod: TodArt;
  untot?: boolean;
  endgegner?: boolean;
};

// ── Helden & Spielstand ──────────────────────────────────────────────────

export type Held = {
  id: HeldId;
  name: string;
  klasse: Klasse;
  stufe: number;
  ep: number;
  /** Grundwerte ohne Ausrüstung/Boni */
  werte: Werte;
  lp: number;
  zp: number;
  zustaende: HeldZustand[];
  ausruestung: Partial<Record<Platz, Gegenstand>>;
  zauber: string[];
  /** V147: Zauber beim Fernangriff der Gruppe (im Zauberbuch gewählt); "" = keiner; fehlt → erster gelernter Angriffszauber */
  fernZauber?: string;
  /** zeitweise Boni (Brunnen, Segen); `schritte` zählt in Erkundung herunter */
  boni: { wert: Wert | "ruestung" | "treffer"; bonus: number; schritte: number }[];
};

export type Spielstand = {
  v: 1;
  platz: 1 | 2 | 3;
  schwierigkeit: Schwierigkeit;
  gruppe: Held[];
  /** gemeinsamer Rucksack der Gruppe (≤ RUCKSACK_PLAETZE, V20) */
  rucksack: Gegenstand[];
  pos: Pos;
  gold: number;
  edelsteine: number;
  proviant: number;
  flags: string[];
  /** je Karte: String Länge breite*hoehe, "1" = gesehen (Index y*breite+x) */
  gesehen: Record<string, string>;
  /** Seed-RNG-Zustand (mulberry32), nur über src/engine/rng.ts ändern */
  rng: number;
  /** verbleibende Schritte des Licht-Zaubers */
  licht: number;
  /** Schonzeit: Schritte ohne Zufallsbegegnung (V55) */
  ruhe?: number;
  /** je Karte: String Länge breite*hoehe, "1" = schon betreten (V55: halbe Zufallsrate) */
  besucht?: Record<string, string>;
  /** V86: Spielzeit in Minuten seit Tag 1, 0:00; fehlt → Tag 1, 8:00 */
  zeit?: number;
  /** V85: Spieltag des letzten Turmduells (einmal je Tag) */
  kartenTag?: number;
  /** V99: ein Gerücht je Spieltag – Tag und Nummer des zuletzt gehörten (nächster Tag → nächstes Gerücht) */
  geruechtTag?: number;
  geruechtNr?: number;
  /** V146: eigene Markierungen auf der Karte: je Karten-id „x,y“ → Zeichen */
  markierungen?: Record<string, Record<string, Marke>>;
  /** V142: Rätsel, die gesehen, aber noch nicht gelöst sind (Reihenfolge: zuerst gesehen zuerst) */
  raetselOffen?: string[];
  /** V142: Rätsel, für die die Gruppe im Gasthaus einen Tipp gekauft hat */
  raetselTipps?: string[];
  /** V88: Ort, an dem „Heimweg“ zuletzt aus einem Dungeon in die Stadt gebracht hat (Rückweg aus der Stadt) */
  rueckweg?: Pos;
  gildeMitglied: boolean;
  /** Zufälliges Sortiment der Schmiede je Ort (Karten-id, V49/V114); fehlt → beim 1. Besuch gewürfelt */
  schmieden?: Record<string, { waren: Gegenstand[]; kaempfeBeiNachschub: number }>;
  /** gesetzt solange ein Kampf läuft → Reload startet ihn neu (V11) */
  kampf?: KampfStart;
  statistik: { spielzeitSek: number; kaempfe: number; siege: number; schritte: number; funde: number };
  beendet?: boolean;
};

/** V146: Markierung, die das Kind selbst auf die Karte setzt (Stephan: „ungeöffnete Truhen merken“) */
export type Marke = "truhe" | "stern" | "frage" | "achtung";

export type MonsterGruppe = { monster: string; anzahl: number }[];
export type KampfStart = {
  gruppe: MonsterGruppe;
  /** Flag, das bei Sieg gesetzt wird (feste Begegnung) */
  flag?: string;
  /** 1–3 je nach Karte, für Beute-Seltenheit */
  ebene: number;
  /** V125/V126: Gebietsstufe – Monster darunter wachsen auf diese Stufe; fehlt → eigene Stufe */
  stufe?: number;
  endgegner?: boolean;
  /** RNG-Zustand bei Kampfbeginn → Reload startet identisch */
  rng: number;
  /** Helden bei Kampfbeginn → Reload mitten im Kampf stellt sie wieder her (V11) */
  helden?: Held[];
  /** Edelsteine bei Kampfbeginn (Zauberkosten im Kampf) */
  edelsteine?: number;
  /** Rucksack bei Kampfbeginn (Tränke/Rollen im Kampf) */
  rucksack?: Gegenstand[];
  /** Position bei Kampfbeginn (Gruppe kann im Kampf gehen) */
  pos?: Pos;
  /** V83: Arena-Kampf (Index in `ARENA_KAEMPFE`): niemand stirbt, keine Beute, Preis beim 1. Sieg */
  arena?: number;
};
export type KampfErgebnis = "sieg" | "flucht" | "niederlage";
/** V83: Übungskampf in der Arena; Leiter = Reihenfolge, Preis nur beim 1. Sieg */
export type ArenaKampf = {
  id: string;
  /** ≤ 3 Wörter */
  name: string;
  /** Gegner für Kinder, z. B. „3 Riesenratten“ */
  gegner: string;
  gruppe: MonsterGruppe;
  /** empfohlene Stufe (Balance V16 bei dieser Stufe) */
  stufe: number;
  /** Ebene für Beute-Werte des Preises */
  ebene: number;
  preis: Beute[];
};

/** Gasthaus-Gerücht; `bis` = Flag, ab dem es nicht mehr erzählt wird (V100) */
export type Geruecht = { text: string; bis?: string };

export type Einstellungen = {
  schriftGroesse: "normal" | "gross" | "riesig";
  vorlesen: boolean;
  /** Sprechsilben abwechselnd blau/rot (V44) */
  silbenFarben: boolean;
  effekte: "voll" | "reduziert";
  /** Tempo der Kampf-Animationen & Pausen (V62); fehlt in alten Einstellungen → "schnell" */
  kampfTempo: "normal" | "schnell" | "blitz";
  /** Gold je vorgelesener Folie/Textfenster (V71); Intro gratis */
  vorlesePreis: number;
  ton: boolean;
  lautstaerke: number;
  /** V98: leise Hintergrundmusik (Stadt/Dungeon/Kampf); fehlt in alten Einstellungen → an */
  musik: boolean;
  tastenhilfe: boolean;
};

// ── Karten (Autorenformat) ───────────────────────────────────────────────

/**
 * Raster: (2h+1) Zeilen × (2b+1) Zeichen.
 * Zellen auf (ungerade Spalte, ungerade Zeile): "." Boden, "#" Fels (nicht begehbar),
 *   "~" Boden dunkel (Dunkelzone), Buchstabe a–z/A–Z/0–9 = Boden mit Marke (Schlüssel für `ereignisse`).
 *   V136 Stadtflächen: "=" Wasser, "*" Baum (beide nicht begehbar, man sieht darüber hinweg, Kanten dorthin offen),
 *   "," Wiese/Garten (begehbar, Grasboden), "%" Holzbrücke/Holzsteg (begehbar, Planken, Geländer zum Wasser).
 * Kanten (genau eine Koordinate gerade): " " offen, "#" "|" "-" Wand, "D" Tür, "L" verschlossene Tür
 *   (braucht `tuer`-Ereignis an einer Nachbarzelle mit passender `seite`), "S" Geheimtür (sieht aus wie Wand),
 *   "T" Tor/Gitter (zu, bis Flag aus einem `hebel` es öffnet).
 * Ecken (beide gerade): beliebig, z. B. "+" oder "#".
 */
export type KarteDef = {
  id: string;
  name: string;
  satz: Kachelsatz;
  /** 0 = Stadt, 1–3 = Dungeon-Ebene */
  ebene: number;
  raster: string[];
  /** Schlüssel: Marke ("a") oder Koordinate ("x,y") */
  ereignisse: Record<string, Ereignis[]>;
  /** Zufallsbegegnungen; Rate aus Schwierigkeit */
  begegnungen?: { monster: string; anzahl: [number, number] }[];
  /** V106: Referenz-Heldenstufe für die Balance (Höhlen der Außenwelt); fehlt → nach `ebene` */
  stufe?: number;
  /** V114: Güte der Schmiede-Waren in diesem Ort (1 = Sonnendorf, 2 = Burg …); fehlt → 1 */
  ladenStufe?: number;
  /**
   * V137: Stockwerk über dem Erdgeschoss (Burg-Obergeschoss 1, Turm 2); fehlt → 0.
   * Treppe hinauf/hinab nach `ebene − stockwerk` (Kerker liegt unten, Turm oben).
   */
  stockwerk?: number;
  /** V137: Wehrgang – alle Mauern mit Zinnen (Himmel scheint durch die Lücken) */
  zinnen?: true;
  dunkel?: boolean;
  /**
   * V101: Außenwelt – statt `raster` Gelände je Feld (Zeilen gleicher Länge, Zeichen laut `GELAENDE` in
   * src/engine/welt/aussen.ts); Wände nur an Mauern (Stadt, Haus). Ereignisse über "x,y".
   */
  gelaende?: string[];
  /** V101: Tore in andere Karten (Stadttor) bzw. verschlossene Tore (`ziel` fehlt → `text`) */
  tore?: KartenTor[];
};
/** V101: Kante (x, y, seite) ist ein Tor; mit `ziel` (und erfüllter `wenn`) geht die Gruppe hindurch in die andere Karte */
export type KartenTor = { x: number; y: number; seite: Richtung; ziel?: Pos; wenn?: Bedingung; text?: string };

export type Bedingung =
  | { flag: string }
  | { hat: string }
  | { nicht: Bedingung }
  | { alle: Bedingung[] };
export type Effekt =
  | { setze: string }
  | { loesche: string }
  | { gib: Beute[] }
  | { nimm: string }
  | { gold: number }
  | { ep: number }
  | { heileAlle: true };

type EreignisArt =
  | { art: "text"; text: string[]; einmal?: boolean }
  | { art: "kampf"; gruppe: MonsterGruppe; flag: string; endgegner?: boolean }
  | { art: "truhe"; inhalt: Beute[]; schloss?: number; falle?: { schaden: number; entdecken: number }; flag: string }
  | {
      art: "treppe" | "teleport";
      ziel: Pos;
      text?: string;
      /** V111: Stadt/Burg draußen als ein Feld (wie eine Treppe), Bild `objekte/ort-<ort>.webp` */
      ort?: string;
      /** Eingang draußen mit eigenem Bild statt Höhle (Hexenturm, Tempelruine) */
      eingang?: Eingang;
    }
  | { art: "tuer"; seite: Richtung; schluessel?: string; schloss?: number }
  | { art: "geheim"; seite: Richtung; finden: number }
  | { art: "hebel"; seite: Richtung; flag: string; schaltet: { x: number; y: number; seite: Richtung }[]; text?: string }
  | { art: "raetsel"; raetsel: string; flag: string; belohnung?: Beute[] }
  | { art: "laden"; gebaeude: Gebaeude }
  | { art: "brunnen"; wert: Wert | "ruestung" | "treffer"; bonus: number; schritte: number; text: string[]; flag?: string }
  | { art: "falle"; schaden: number; entdecken: number; text: string; flag?: string }
  | { art: "inschrift"; seite: Richtung; text: string[] }
  | {
      art: "gespraech";
      npc: string;
      text: string[];
      effekte?: Effekt[];
      /** Personenbild `objekte/person-<bild>.webp` (V66); fehlt → `person` */
      bild?: string;
      /** V77: Wand, an der die Person steht; fehlt → Rückwand der Nische bzw. erste Wand der Zelle */
      wand?: Richtung;
      /** V78: Text endet mit einer Frage → „Ja, wir helfen!“ wendet `effekte` an, „Jetzt nicht“ nichts */
      frage?: true;
      /** V83: Kampfmeisterin der Arena → Ansprechen öffnet die Kampf-Auswahl (Text steht darüber) */
      arena?: true;
    }
  | { art: "geschichte"; folien: Folie[]; flag?: string }
  /** V102: Zelle versperrt (z. B. Troll auf der Brücke), solange `wenn` gilt; `text` beim Versuch hineinzugehen */
  | { art: "sperre"; text: string }
  /**
   * V139: Wohnhaus (Stephan: „Häuser mit Eingang, drinnen bekomme ich den Auftrag“): Zelle hinter einer Tür;
   * beim Betreten Innenbild `img/haus-<innen>.webp` mit der Person der Zelle, sie spricht sofort; hinaus wie aus einem Laden
   */
  | { art: "haus"; name: string; innen: HausInnen }
  /** V136: Schmuck auf der Zelle (Boot im Hafenbecken, Marktstand, Busch) – nur zu sehen; `wand` wie beim Brunnen */
  | { art: "deko"; objekt: DekoObjekt; wand?: Richtung }
  /** V89: `heimkehr` = Ende beim Ansprechen der Person (Stadt), ⊥ Sockel; Geschichte ab der Heimkehr */
  | { art: "ende"; heimkehr?: true };
export type Ereignis = EreignisArt & { wenn?: Bedingung };
export type Gebaeude = "schmiede" | "gilde" | "tempel" | "training" | "gasthaus";
/** Nebenauftrag (V60): Zustand nur über Flags & Rucksack, Daten in `src/welt/auftraege.ts`. */
export type Auftrag = {
  id: string;
  /** NPC-Name wie im `gespraech` */
  geber: string;
  /** ≤ 4 Wörter, Anzeige in der Auftragsliste */
  titel: string;
  /** 1–2 kurze Sätze: was & grob wo (Ebene) */
  ziel: string;
  /** Flag beim Annehmen (Gespräch-Effekt) */
  angenommen: string;
  /** Flag nach Abgabe (Gespräch-Effekt) */
  erledigt: string;
  /** Auftrags-Gegenstand (art "quest"); im Rucksack ⇒ „Bring es zurück“ */
  gegenstand?: string;
  /** V103: statt Gegenstand ein Flag (z. B. Sieg über eine Monstergruppe); gesetzt ⇒ „Zurück zum Auftraggeber“ */
  beweis?: string;
  /** V135: Botengang in eine ferne Stadt – Abgabe & Lohn bei dieser Person statt beim Geber (Geber dankt danach nur) */
  empfaenger?: string;
  /** Anzeige der Belohnung, z. B. „150 Gold, Zauberring“ */
  belohnung: string;
};
export type Folie = { bild?: string; text: string[] };

// ── Karten (geparst) & Sicht ─────────────────────────────────────────────

export type WandArt = "offen" | "wand" | "tuer" | "verschlossen" | "geheim" | "tor";
export type Karte = {
  def: KarteDef;
  breite: number;
  hoehe: number;
  /** Index y*breite+x → false = Fels */
  begehbar: boolean[];
  dunkel: boolean[];
  /** V136: Stadtfläche je Zelle ("=" Wasser, "*" Baum, "," Wiese, "%" Holzbrücke, sonst "."); fehlt draußen */
  flaechen?: string;
  /** Marke → Zelle */
  marken: Record<string, { x: number; y: number }>;
  /** Ereignisse je Zelle "x,y" (Marken aufgelöst) */
  ereignisse: Record<string, Ereignis[]>;
  /** Kante: Schlüssel "x,y,N|O|S|W" (je Kante beide Schreibweisen) → Art laut Raster */
  kanten: Record<string, WandArt>;
};

/** Was die Ansicht zeichnet. Dynamische Zustände (Tür offen, Tor offen, Geheimtür gefunden) sind schon eingerechnet. */
/** V112: Tür eines Geschäfts (Tempel, Schmiede …) mit eigenem Bild */
export type LadenTuer = `tuer-${Gebaeude}`;
/** V115: `tuer-offen` = Tür, durch die die Gruppe schon gegangen ist (steht offen, man sieht hindurch) */
export type SichtWand = "offen" | "wand" | "tuer" | "tuer-offen" | "tor" | LadenTuer;
/** Gegenstände auf dem Boden einer Zelle, im Sichtfenster gezeichnet (V46). */
export type SichtObjekt =
  | "truhe"
  | "truhe-offen"
  | "truhe-leer"
  | "treppe-ab"
  | "treppe-auf"
  | "brunnen"
  | "person"
  | "sockel"
  | "teleport"
  /** V106: Höhleneingang in der Außenwelt (Treppe von draußen hinab) */
  | "hoehle"
  | Eingang
  /** V136: Stadtflächen & Schmuck */
  | "baum"
  | DekoObjekt;
/** Eingang draußen mit eigenem Bild (`objekte/<eingang>.webp`) statt Felshöhle */
export type Eingang = "hexenturm" | "tempelruine" | "uralter-baum" | "zwergentor";
/** V139: Innenbild eines Wohnhauses */
export type HausInnen = "stube" | "rathaus" | "backstube" | "werkstatt" | "magierstube" | "kraeuterstube" | "hafenamt" | "hexe" | "froschhalle" | "biberbau" | "elfenhalle" | "baumhaus";
/** V136: Schmuck-Objekte (`deko`-Ereignis) */
export type DekoObjekt = "boot" | "marktstand" | "busch" | "leuchtturm";
/** V136: Boden einer Stadtzelle, der nicht der Pflasterboden des Kachelsatzes ist */
export type StadtFlaeche = "wasser" | "wiese" | "bruecke";
/** V77: Person, Brunnen oder Sockel steht an der Wand vor / hinter / links / rechts in ihrer Zelle (relativ zum Blick); ohne Wand „mitte“ */
export type ObjektLage = "vorne" | "hinten" | "links" | "rechts" | "mitte";
/** Schmuck an einer Wand der Zelle (V46). */
export type WandDeko = "hebel" | "hebel-unten" | "inschrift";
export type SichtZelle = {
  begehbar: boolean;
  /** V136: Wasser/Baum – nicht begehbar, aber offen: Wände ringsum & Objekt werden gezeichnet */
  frei?: true;
  /** V136: Boden dieser Zelle ist Wasser bzw. Wiese */
  flaeche?: StadtFlaeche;
  vorne: SichtWand;
  links: SichtWand;
  rechts: SichtWand;
  objekt?: SichtObjekt;
  /** bei objekt "person": Bild-id (V66) */
  person?: string;
  /** Person, Brunnen, Sockel: Wand, an der das Objekt steht, relativ zum Blick (V77); „mitte“ = frei in der Zelle */
  objektLage?: ObjektLage;
  deko?: Partial<Record<"vorne" | "links" | "rechts", WandDeko>>;
  /** V101: Außenwelt – Geländezeichen der Zelle (`GELAENDE`) und fester Zufallswert 0–1 je Feld (Lage der Bäume …) */
  gelaende?: string;
  zufall?: number;
};
export type Sichtfeld = {
  satz: Kachelsatz;
  /** [tiefe 0..3][spalte 0..4] ↔ seitlicher Versatz −2..+2; tiefe 0 = Zelle der Gruppe */
  zellen: SichtZelle[][];
  /** dunkel & kein Licht → nur tiefe 0–1 sichtbar */
  dunkel: boolean;
  /** V86: Dunkelheit draußen 0 (Tag) – 1 (Nacht); Himmel stark, Szene leicht abgedunkelt */
  nacht?: number;
  /** V101: Außenwelt – Boden & Gelände je Zelle statt Gang */
  draussen?: boolean;
  /** V119: Blickrichtung (der Himmels-Rundblick draußen, in Stadt & Burg dreht sich mit) */
  blick?: Richtung;
  /** V101: draußen alle Geländezellen im Blickkegel bis Tiefe `FERN_TIEFE` (Boden, Bäume, Berge am Horizont) */
  fern?: FernZelle[];
  /**
   * V136: Stadt – Wasser-, Wiesen- & Brückenzellen bis `STADT_FERN` (Tiefe t, Spalte s); `ufer` Bitmaske 1 fern, 2 nah,
   * 4 links, 8 rechts: beim Wasser Seiten mit Land (Kaimauer), bei der Brücke Seiten mit Wasser (Geländer)
   */
  flaechen?: { t: number; s: number; flaeche: StadtFlaeche; ufer: number }[];
  /** V137: Mauern mit Zinnen (Wehrgang) */
  zinnen?: true;
};
/** V101: Geländezelle der Fernsicht: Tiefe t, Spalte s (relativ zum Blick), Geländezeichen & fester Zufall */
export type FernZelle = {
  t: number;
  s: number;
  gelaende: string;
  zufall: number;
  /** V106: Land direkt am Fluss (Schilf) */
  ufer?: true;
  /** V111: Stadt/Burg auf diesem Feld (Bild-id) */
  ort?: string;
};

// ── Engine → UI: Folgen eines Schritts ───────────────────────────────────

export type Folge =
  | { art: "text"; text: string[] }
  | { art: "geschichte"; folien: Folie[] }
  | { art: "kampf"; kampf: KampfStart }
  | { art: "fund"; fund: Fund }
  | { art: "truhe"; zelle: string; index: number }
  | { art: "tuerZu"; zelle: string; index: number }
  | { art: "laden"; gebaeude: Gebaeude }
  /** V139: Wohnhaus betreten → Innenbild mit Person */
  | { art: "haus"; zelle: string; index: number }
  | { art: "raetsel"; zelle: string; index: number }
  /** V120: Treppe/Höhle/Stadt – erst fragen, „ja“ über `nimmTreppe` */
  | { art: "treppe"; frage: string; knopf: string; zelle: string; index: number }
  /** V78: Gespräch mit Frage (Auftrag annehmen?) → Antwort über `beantworte` */
  | { art: "frage"; text: string[]; zelle: string; index: number }
  /** V83: Arena-Auswahl mit dem Gruß der Kampfmeisterin */
  | { art: "arena"; text: string[] }
  | { art: "ende"; heimkehr?: true };

export type Geraeusch =
  | "schritt" | "stoss" | "drehen" | "tuer" | "truhe" | "hieb" | "schuss" | "treffer" | "krit" | "daneben"
  | `tod-${TodArt}` | `zauber-${ZauberEffekt}` | "heilen" | "muenzen" | "stufe" | "richtig" | "falsch" | "endgegner" | "klick";

export type Meldung = { text: string; ton?: Geraeusch };

// ── Rätsel ───────────────────────────────────────────────────────────────

export type RaetselVariante = {
  frage: string[];
  typ: "auswahl" | "zahl" | "wort";
  /** Zahl als Ziffern-String, Wort in Großbuchstaben */
  loesung: string;
  /** auswahl: Antwort-Knöpfe (enthält loesung); wort: optionale Zusatz-Buchstaben als Ablenkung */
  optionen?: string[];
  /** ≥ 2; letzte nennt die Lösung (V6) */
  hilfen: string[];
};
export type Raetsel = { id: string; varianten: Record<Schwierigkeit, RaetselVariante> };
