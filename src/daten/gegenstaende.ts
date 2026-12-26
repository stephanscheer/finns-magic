import type { GegenstandDef, Klasse, Material, Platz, Seltenheit, Zusatz } from "../typen";

// Klassen-Rollen laut SPEC §C:
// Barbar: alle Nahwaffen, Bogen/Armbrust/Wurfwaffen, jede Rüstung & Schild.
// Dieb: leichte Waffen, alle Fernwaffen, leichte Rüstung, kein Schild.
// Kleriker: stumpfe Waffen, Schleuder, Schild, Rüstung bis Plattenpanzer.
// Zauberer: Dolch/Stab, Schleuder/Wurfdolch, nur Robe.
const ALLE: Klasse[] = ["barbar", "dieb", "kleriker", "zauberer"];
const B: Klasse = "barbar";
const D: Klasse = "dieb";
const K: Klasse = "kleriker";
const Z: Klasse = "zauberer";

const GRUNDTYPEN: GegenstandDef[] = [
  // ── Nahwaffen ─────────────────────────────────────────────────────────
  { id: "dolch", name: "Dolch", icon: "dolch", art: "waffe", platz: "nah", schaden: [1, 4], klassen: [B, D, Z], preis: 10, seltenheit: 1 },
  { id: "kurzschwert", name: "Kurzschwert", icon: "schwert", art: "waffe", platz: "nah", schaden: [2, 6], klassen: [B, D], preis: 30, seltenheit: 1 },
  { id: "keule", name: "Keule", icon: "keule", art: "waffe", platz: "nah", schaden: [1, 6], klassen: [B, D, K], preis: 8, seltenheit: 1 },
  { id: "streitaxt", name: "Streitaxt", icon: "axt", art: "waffe", platz: "nah", schaden: [2, 8], klassen: [B], braucht: { kraft: 12 }, preis: 45, seltenheit: 1 },
  { id: "stab", name: "Stab", icon: "stab", art: "waffe", platz: "nah", schaden: [1, 6], zweihand: true, klassen: [B, K, Z], preis: 8, seltenheit: 1 },
  { id: "saebel", name: "Säbel", icon: "schwert", art: "waffe", platz: "nah", schaden: [2, 8], klassen: [B, D], braucht: { geschick: 13 }, preis: 60, seltenheit: 2 },
  { id: "langschwert", name: "Langschwert", icon: "schwert", art: "waffe", platz: "nah", schaden: [3, 9], klassen: [B], braucht: { kraft: 14 }, preis: 90, seltenheit: 2 },
  { id: "streitkolben", name: "Streitkolben", icon: "keule", art: "waffe", platz: "nah", schaden: [2, 8], klassen: [B, K], braucht: { kraft: 12 }, preis: 55, seltenheit: 2 },
  { id: "zauberstab", name: "Zauberstab", icon: "stab", art: "waffe", platz: "nah", schaden: [2, 7], zweihand: true, boni: { klugheit: 2 }, klassen: [Z], braucht: { klugheit: 15 }, preis: 120, seltenheit: 2 },
  { id: "kriegshammer", name: "Kriegshammer", icon: "hammer", art: "waffe", platz: "nah", schaden: [3, 10], klassen: [B, K], braucht: { kraft: 14 }, preis: 140, seltenheit: 3 },
  { id: "zweihaender", name: "Zweihänder", icon: "schwert", art: "waffe", platz: "nah", schaden: [5, 14], zweihand: true, klassen: [B], braucht: { kraft: 16 }, preis: 220, seltenheit: 3 },
  { id: "kampfdolch", name: "Kampfdolch", icon: "dolch", art: "waffe", platz: "nah", schaden: [3, 7], boni: { tempo: 1 }, klassen: [B, D, Z], braucht: { geschick: 13 }, preis: 130, seltenheit: 3 },
  // V69: bessere Waffen für E3 & Endgegner
  { id: "runenaxt", name: "Runenaxt", icon: "axt", art: "waffe", platz: "nah", schaden: [4, 12], boni: { kraft: 1 }, klassen: [B], braucht: { kraft: 15 }, preis: 280, seltenheit: 3 },
  { id: "flammenschwert", name: "Flammenschwert", icon: "schwert", art: "waffe", platz: "nah", schaden: [5, 11], boni: { glueck: 1 }, klassen: [B, D], braucht: { geschick: 13 }, preis: 320, seltenheit: 3 },
  { id: "schattendolch", name: "Schattendolch", icon: "dolch", art: "waffe", platz: "nah", schaden: [3, 9], boni: { tempo: 2 }, klassen: [B, D, Z], braucht: { geschick: 14 }, preis: 280, seltenheit: 3 },
  { id: "lichtkolben", name: "Lichtkolben", icon: "keule", art: "waffe", platz: "nah", schaden: [4, 10], boni: { weisheit: 1 }, klassen: [B, K], braucht: { kraft: 13 }, preis: 290, seltenheit: 3 },
  { id: "kristallstab", name: "Kristallstab", icon: "stab", art: "waffe", platz: "nah", schaden: [3, 9], zweihand: true, boni: { klugheit: 2, weisheit: 2 }, klassen: [K, Z], braucht: { stufe: 3 }, preis: 320, seltenheit: 3 },
  { id: "drachenklinge", name: "Drachenklinge", icon: "schwert", art: "waffe", platz: "nah", schaden: [7, 16], zweihand: true, boni: { kraft: 2 }, klassen: [B], braucht: { kraft: 17, stufe: 5 }, preis: 650, seltenheit: 4 },

  // ── Fernwaffen (⊥ Munition) ───────────────────────────────────────────
  { id: "schleuder", name: "Schleuder", icon: "schleuder", art: "waffe", platz: "fern", geschoss: "stein", schaden: [1, 4], klassen: [D, K, Z], preis: 6, seltenheit: 1 },
  { id: "kurzbogen", name: "Kurzbogen", icon: "bogen", art: "waffe", platz: "fern", geschoss: "pfeil", schaden: [1, 6], klassen: [B, D], preis: 35, seltenheit: 1 },
  { id: "wurfdolch", name: "Wurfdolch", icon: "wurfdolch", art: "waffe", platz: "fern", geschoss: "dolch", schaden: [1, 5], klassen: [B, D, Z], preis: 18, seltenheit: 1 },
  { id: "wurfaxt", name: "Wurfaxt", icon: "wurfaxt", art: "waffe", platz: "fern", geschoss: "axt", schaden: [2, 6], klassen: [B, D], preis: 25, seltenheit: 1 },
  { id: "jagdschleuder", name: "Jagdschleuder", icon: "schleuder", art: "waffe", platz: "fern", geschoss: "stein", schaden: [2, 6], klassen: [D, K, Z], preis: 50, seltenheit: 2 },
  { id: "langbogen", name: "Langbogen", icon: "bogen", art: "waffe", platz: "fern", geschoss: "pfeil", schaden: [2, 9], klassen: [B, D], braucht: { geschick: 14 }, preis: 100, seltenheit: 2 },
  { id: "armbrust", name: "Armbrust", icon: "armbrust", art: "waffe", platz: "fern", geschoss: "bolzen", schaden: [4, 10], klassen: [B, D], braucht: { kraft: 12 }, preis: 160, seltenheit: 3 },
  { id: "elfenbogen", name: "Elfenbogen", icon: "bogen", art: "waffe", platz: "fern", geschoss: "pfeil", schaden: [3, 11], boni: { geschick: 1 }, klassen: [B, D], braucht: { geschick: 15 }, preis: 300, seltenheit: 3 },
  { id: "sturmschleuder", name: "Sturmschleuder", icon: "schleuder", art: "waffe", platz: "fern", geschoss: "stein", schaden: [3, 8], boni: { geschick: 1 }, klassen: [D, K, Z], preis: 220, seltenheit: 3 },
  { id: "zwergenarmbrust", name: "Zwergenarmbrust", icon: "armbrust", art: "waffe", platz: "fern", geschoss: "bolzen", schaden: [5, 13], klassen: [B, D], braucht: { kraft: 13, stufe: 4 }, preis: 420, seltenheit: 4 },

  // ── Körper ────────────────────────────────────────────────────────────
  { id: "robe", name: "Robe", icon: "robe", art: "ruestung", platz: "koerper", ruestung: 1, klassen: ALLE, preis: 10, seltenheit: 1 },
  { id: "lederruestung", name: "Lederrüstung", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 3, klassen: [B, D, K], preis: 35, seltenheit: 1 },
  { id: "magierrobe", name: "Magierrobe", icon: "robe", art: "ruestung", platz: "koerper", ruestung: 2, boni: { klugheit: 1 }, klassen: [K, Z], preis: 90, seltenheit: 2 },
  { id: "schuppenpanzer", name: "Schuppenpanzer", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 5, klassen: [B, D, K], braucht: { kraft: 11 }, preis: 100, seltenheit: 2 },
  { id: "kettenhemd", name: "Kettenhemd", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 6, klassen: [B, K], braucht: { kraft: 12 }, preis: 130, seltenheit: 2 },
  { id: "plattenpanzer", name: "Plattenpanzer", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 9, klassen: [B, K], braucht: { kraft: 15 }, preis: 350, seltenheit: 3 },
  { id: "sternenrobe", name: "Sternenrobe", icon: "robe", art: "ruestung", platz: "koerper", ruestung: 4, boni: { klugheit: 2 }, klassen: [K, Z], braucht: { stufe: 4 }, preis: 260, seltenheit: 3 },
  { id: "mithrilhemd", name: "Mithrilhemd", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 7, boni: { tempo: 1 }, klassen: [B, D, K], preis: 380, seltenheit: 3 },
  { id: "drachenschuppen", name: "Drachenschuppen", icon: "ruestung", art: "ruestung", platz: "koerper", ruestung: 11, boni: { ausdauer: 2 }, klassen: [B, K], braucht: { kraft: 15, stufe: 5 }, preis: 700, seltenheit: 4 },
  { id: "runenrobe", name: "Runenrobe", icon: "robe", art: "ruestung", platz: "koerper", ruestung: 6, boni: { klugheit: 2, weisheit: 2 }, klassen: [K, Z], braucht: { stufe: 5 }, preis: 520, seltenheit: 4 },

  // ── Schilde ───────────────────────────────────────────────────────────
  { id: "holzschild", name: "Holzschild", icon: "schild", art: "ruestung", platz: "schild", ruestung: 1, klassen: [B, K], preis: 15, seltenheit: 1 },
  { id: "eisenschild", name: "Eisenschild", icon: "schild", art: "ruestung", platz: "schild", ruestung: 2, klassen: [B, K], braucht: { kraft: 12 }, preis: 70, seltenheit: 2 },
  { id: "turmschild", name: "Turmschild", icon: "schild", art: "ruestung", platz: "schild", ruestung: 4, klassen: [B, K], braucht: { kraft: 15 }, preis: 180, seltenheit: 3 },
  { id: "spiegelschild", name: "Spiegelschild", icon: "schild", art: "ruestung", platz: "schild", ruestung: 4, boni: { weisheit: 1 }, klassen: [B, K], braucht: { kraft: 13 }, preis: 260, seltenheit: 3 },

  // ── Helme ─────────────────────────────────────────────────────────────
  { id: "lederkappe", name: "Lederkappe", icon: "helm", art: "ruestung", platz: "helm", ruestung: 1, klassen: ALLE, preis: 12, seltenheit: 1 },
  { id: "eisenhelm", name: "Eisenhelm", icon: "helm", art: "ruestung", platz: "helm", ruestung: 2, klassen: [B, D, K], preis: 55, seltenheit: 2 },
  { id: "zauberhut", name: "Zauberhut", icon: "hut", art: "ruestung", platz: "helm", ruestung: 1, boni: { klugheit: 1, weisheit: 1 }, klassen: [K, Z], preis: 70, seltenheit: 2 },
  { id: "hoernerhelm", name: "Hörnerhelm", icon: "helm", art: "ruestung", platz: "helm", ruestung: 3, boni: { kraft: 1 }, klassen: [B], braucht: { kraft: 14 }, preis: 140, seltenheit: 3 },
  { id: "zwergenhelm", name: "Zwergenhelm", icon: "helm", art: "ruestung", platz: "helm", ruestung: 3, boni: { ausdauer: 1 }, klassen: [B, D, K], preis: 130, seltenheit: 2 },

  // ── Schmuck ───────────────────────────────────────────────────────────
  { id: "kupferring", name: "Kupferring", icon: "ring", art: "schmuck", platz: "ring", boni: { glueck: 1 }, klassen: ALLE, preis: 25, seltenheit: 1 },
  { id: "silberring", name: "Silberring", icon: "ring", art: "schmuck", platz: "ring", boni: { geschick: 1 }, ruestung: 1, klassen: ALLE, preis: 80, seltenheit: 2 },
  { id: "goldring", name: "Goldring", icon: "ring", art: "schmuck", platz: "ring", boni: { glueck: 2 }, ruestung: 2, klassen: ALLE, preis: 180, seltenheit: 3 },
  { id: "holzamulett", name: "Holzamulett", icon: "amulett", art: "schmuck", platz: "amulett", boni: { weisheit: 1 }, klassen: ALLE, preis: 25, seltenheit: 1 },
  { id: "silberamulett", name: "Silberamulett", icon: "amulett", art: "schmuck", platz: "amulett", boni: { ausdauer: 1 }, ruestung: 1, klassen: ALLE, preis: 85, seltenheit: 2 },
  { id: "sonnenamulett", name: "Sonnenamulett", icon: "amulett", art: "schmuck", platz: "amulett", boni: { ausdauer: 2, glueck: 1 }, ruestung: 2, klassen: ALLE, preis: 200, seltenheit: 3 },
  { id: "runenring", name: "Runenring", icon: "ring", art: "schmuck", platz: "ring", boni: { kraft: 1, geschick: 1 }, ruestung: 1, klassen: ALLE, preis: 230, seltenheit: 3 },
  { id: "kristallamulett", name: "Kristallamulett", icon: "amulett", art: "schmuck", platz: "amulett", boni: { klugheit: 2, weisheit: 2 }, klassen: ALLE, preis: 250, seltenheit: 3 },

  // ── Licht (V63) ───────────────────────────────────────────────────────
  { id: "fackel", name: "Fackel", icon: "fackel", art: "licht", klassen: ALLE, preis: 10, seltenheit: 1, beschreibung: "Brennt 60 Schritte lang." },

  // ── Tränke ────────────────────────────────────────────────────────────
  { id: "heiltrank", name: "Heiltrank", icon: "trank", art: "trank", trank: { lp: 25 }, klassen: ALLE, preis: 20, seltenheit: 1, beschreibung: "Heilt 25 Lebenspunkte." },
  { id: "zaubertrank", name: "Zaubertrank", icon: "trank-blau", art: "trank", trank: { zp: 15 }, klassen: ALLE, preis: 30, seltenheit: 1, beschreibung: "Gibt 15 Zauberpunkte." },
  { id: "gegengift", name: "Gegengift", icon: "trank-gruen", art: "trank", trank: { heilt: ["vergiftet"] }, klassen: ALLE, preis: 15, seltenheit: 1, beschreibung: "Heilt Gift." },
  { id: "grosser-heiltrank", name: "Großer Heiltrank", icon: "trank", art: "trank", trank: { lp: 60, heilt: ["vergiftet"] }, klassen: ALLE, preis: 60, seltenheit: 2, beschreibung: "Heilt 60 Lebenspunkte und Gift." },

  // ── Schlüssel & Quest ─────────────────────────────────────────────────
  { id: "schluessel-keller", name: "Kellerschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Öffnet eine Tür in den Alten Kellern." },
  { id: "schluessel-mine", name: "Minenschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Öffnet eine Tür in der Zwergenmine." },
  { id: "schluessel-kristall", name: "Kristallschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Öffnet eine Tür in der Kristallhalle." },
  { id: "schluessel-tempel", name: "Tempelschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein alter Schlüssel voller Muscheln. Er öffnet eine Tür im Tempel." },
  // V110: Pässe für Städte draußen (Tor in die Stadt nur mit Pass; bleibt im Rucksack)
  { id: "burgpass", name: "Burgpass", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Mit diesem Pass dürft ihr in die Burg Sturmwacht." },
  { id: "hafenbrief", name: "Hellas Brief", icon: "rolle", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein Brief von Hella für Windhafen. Er ist auch euer Pass." },
  // Kapitel „Schatten von Nox“: Hildes Brief = Pass für Moorbach (V110), Blubbertrank öffnet den versunkenen Tempel
  { id: "hexenbrief", name: "Hildes Brief", icon: "rolle", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein Brief der Hexe Hilde. Er ist euer Pass für Moorbach." },
  { id: "blubbertrank", name: "Blubbertrank", icon: "trank", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 3, beschreibung: "Wer ihn trinkt, kann unter Wasser atmen. Hilde hat ihn gebraut." },
  { id: "schattenstein", name: "Schattenstein", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein schwarzer Stein. Darin wirbeln Schatten." },
  { id: "mondlilie", name: "Mondlilie", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Eine weiße Blume. Sie leuchtet wie der Mond." },
  { id: "wasserkristall", name: "Wasserkristall", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 4, beschreibung: "Einer der vier Kristalle von Leuchtland. Er leuchtet tiefblau." },
  { id: "glitzermuschel", name: "Glitzermuschel", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Eine Muschel, die in allen Farben schimmert. Sie gehört Olli." },
  // Kapitel „Der Waldkristall“: Zwergenschlüssel öffnet den Zwergentunnel, Blattbrosche = Pass für Blattheim (V110),
  // Silberflöte + Baumlied öffnen den Uralten Baum, Wurzelschlüssel eine Tür darin
  { id: "zwergenschluessel", name: "Zwergenschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein schwerer Schlüssel von Zwerg Brom. Er öffnet das Tor zum Zwergentunnel." },
  { id: "blattbrosche", name: "Blattbrosche", icon: "ring", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Eine silberne Brosche wie ein Blatt. Sie ist euer Pass für Blattheim." },
  { id: "silberfloete", name: "Silberflöte", icon: "stab", art: "quest", klassen: ALLE, preis: 0, seltenheit: 3, beschreibung: "Eine Flöte aus Silber. Mit dem Baumlied öffnet sie den Uralten Baum." },
  { id: "wurzelschluessel", name: "Wurzelschlüssel", icon: "schluessel", art: "schluessel", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein Schlüssel aus einer krummen Wurzel. Er öffnet eine Tür im Uralten Baum." },
  { id: "brotdose", name: "Bollis Brotdose", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Eine Dose aus Kupfer mit Brot und Käse. Sie gehört Zwerg Bolli." },
  { id: "waldkristall", name: "Waldkristall", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 4, beschreibung: "Einer der vier Kristalle von Leuchtland. Er leuchtet grün wie junge Blätter." },
  { id: "nussbeutel", name: "Nussbeutel", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Ein Beutel voller Nüsse. Er gehört dem Eichhörnchen Flitz." },
  { id: "gluehglas", name: "Glühwürmchenglas", icon: "trank", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Ein Glas voller Glühwürmchen. Sie gehören dem Elfenjungen Lio." },
  { id: "sonnenkristall", name: "Sonnenkristall", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 4, beschreibung: "Das Licht von Sonnendorf. Bring ihn heim!" },

  // ── Auftrags-Gegenstände (V60, Nebenaufträge aus src/welt/auftraege.ts) ──
  { id: "ring-paul", name: "Pauls Ring", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Ein schmaler Ring. Bäcker Paul vermisst ihn." },
  { id: "leuchtmoos", name: "Leuchtmoos", icon: "kraut", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Grünes Moos, das im Dunkeln leuchtet. Für Kräuterfrau Ilse." },
  { id: "amulett-greta", name: "Gretas Amulett", icon: "amulett", art: "quest", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein altes Amulett mit einem Bild. Es gehört Witwe Greta." },
  { id: "hammer-bodo", name: "Bodos Hammer", icon: "hammer", art: "quest", klassen: ALLE, preis: 0, seltenheit: 2, beschreibung: "Ein schwerer Schmiedehammer. Bodo will ihn zurück." },
  { id: "sternenlinse", name: "Sternenlinse", icon: "kristall", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Eine große Glaslinse für ein Fernrohr. Stella sucht sie." },
  { id: "angelhaken", name: "Goldener Angelhaken", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Ein glänzender Haken. Fischer Fritz vermisst ihn." },
  // V106: Burg Sturmwacht & Höhlen
  { id: "krone", name: "Goldene Krone", icon: "ring", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Die Krone von Königin Aurelia. Kobolde haben sie gestohlen." },
  { id: "schluesselbund", name: "Schlüsselbund", icon: "schluessel", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Viele alte Schlüssel an einem Ring. Er gehört Kerkermeister Grimm." },
  { id: "mehlsack", name: "Mehlsack", icon: "beutel", art: "quest", klassen: ALLE, preis: 0, seltenheit: 1, beschreibung: "Frisches Mehl von Müllerin Mia. Koch Kuno in der Burg wartet darauf." },
  { id: "kristallsplitter", name: "Kristallsplitter", icon: "splitter", art: "quest", klassen: ALLE, preis: 0, seltenheit: 3, beschreibung: "Ein Splitter, der blau leuchtet. Für die Magiergilde." },
];

/** Schriftrollen: lehren einen Zauber (Schule & Mindeststufe prüft die Engine anhand von ZAUBER). */
const ROLLEN: { zauber: string; name: string; schule: "arkan" | "heilig"; seltenheit: Seltenheit }[] = [
  { zauber: "funke", name: "Funke", schule: "arkan", seltenheit: 1 },
  { zauber: "licht", name: "Licht", schule: "arkan", seltenheit: 1 },
  { zauber: "schlaf", name: "Schlaf", schule: "arkan", seltenheit: 1 },
  { zauber: "schutzschild", name: "Schutzschild", schule: "arkan", seltenheit: 2 },
  { zauber: "eispfeil", name: "Eispfeil", schule: "arkan", seltenheit: 2 },
  { zauber: "oeffnen", name: "Öffnen", schule: "arkan", seltenheit: 2 },
  { zauber: "blitz", name: "Blitz", schule: "arkan", seltenheit: 3 },
  { zauber: "heimweg", name: "Heimweg", schule: "arkan", seltenheit: 3 },
  { zauber: "feuerball", name: "Feuerball", schule: "arkan", seltenheit: 3 },
  { zauber: "heilen", name: "Heilen", schule: "heilig", seltenheit: 1 },
  { zauber: "segen", name: "Segen", schule: "heilig", seltenheit: 1 },
  { zauber: "entgiften", name: "Entgiften", schule: "heilig", seltenheit: 1 },
  { zauber: "aufwecken", name: "Aufwecken", schule: "heilig", seltenheit: 2 },
  { zauber: "sonnenstrahl", name: "Sonnenstrahl", schule: "heilig", seltenheit: 2 },
  { zauber: "gruppenheilung", name: "Gruppenheilung", schule: "heilig", seltenheit: 3 },
  { zauber: "erwecken", name: "Erwecken", schule: "heilig", seltenheit: 3 },
];
const ROLLEN_PREIS: Record<Seltenheit, number> = { 1: 40, 2: 90, 3: 180, 4: 300 };

function rollenDefs(): GegenstandDef[] {
  return ROLLEN.map((r) => ({
    id: `rolle-${r.zauber}`,
    name: `Rolle: ${r.name}`,
    icon: "rolle",
    art: "rolle",
    rolle: { zauber: r.zauber },
    klassen: [r.schule === "arkan" ? Z : K],
    preis: ROLLEN_PREIS[r.seltenheit],
    seltenheit: r.seltenheit,
    beschreibung: `Lehrt den Zauber ${r.name}.`,
  }));
}

/** Grundtypen (ids der Startausrüstung, Schlüssel, Tränke, Rollen laut docs/architektur.md). */
export const GEGENSTAENDE: Record<string, GegenstandDef> = Object.fromEntries(
  [...GRUNDTYPEN, ...rollenDefs()].map((d) => [d.id, d]),
);

const METALL: Platz[] = ["nah", "fern", "koerper", "schild", "helm"];
export const MATERIALIEN: Record<string, Material> = {
  bronze: { id: "bronze", name: "Bronze", fuer: METALL, preisFaktor: 0.8, seltenheit: 1 },
  eisen: { id: "eisen", name: "Eisen", fuer: METALL, schaden: 1, ruestung: 1, preisFaktor: 1.3, seltenheit: 1 },
  stahl: { id: "stahl", name: "Stahl", fuer: METALL, schaden: 2, ruestung: 2, preisFaktor: 1.8, seltenheit: 2 },
  silber: { id: "silber", name: "Silber", fuer: METALL, schaden: 3, ruestung: 3, preisFaktor: 2.6, seltenheit: 3 },
  mithril: { id: "mithril", name: "Mithril", fuer: METALL, schaden: 3, ruestung: 4, preisFaktor: 3.2, seltenheit: 4 },
  sternenstahl: { id: "sternenstahl", name: "Sternenstahl", fuer: METALL, schaden: 4, ruestung: 4, preisFaktor: 4, seltenheit: 4 },
  // nur Rüstung: Schuppen eines Drachen
  drache: { id: "drache", name: "Drachen", fuer: ["koerper", "schild", "helm"], ruestung: 5, preisFaktor: 5, seltenheit: 4 },
};
/** Grundtypen aus Holz, Leder oder Stoff (oder schon mit Metall im Namen) → bekommen kein Material. */
export const OHNE_MATERIAL: Readonly<Record<string, true>> = {
  keule: true, stab: true, zauberstab: true, schleuder: true, jagdschleuder: true, kurzbogen: true, langbogen: true,
  robe: true, magierrobe: true, sternenrobe: true, lederruestung: true, lederkappe: true, zauberhut: true, holzschild: true,
  eisenhelm: true, eisenschild: true,
  // Material steckt schon im Namen bzw. ist magisch gewachsen
  mithrilhemd: true, drachenschuppen: true, drachenklinge: true, kristallstab: true, runenrobe: true, elfenbogen: true, sturmschleuder: true,
  zwergenhelm: true, spiegelschild: true,
};

const WAFFE: Platz[] = ["nah", "fern"];
const SCHMUCK: Platz[] = ["ring", "amulett"];
export const ZUSAETZE: Record<string, Zusatz> = {
  frost: { id: "frost", name: "Frost", stellung: "vor", fuer: WAFFE, schaden: 1, preisFaktor: 1.5, seltenheit: 1 },
  flammen: { id: "flammen", name: "Flammen", stellung: "vor", fuer: WAFFE, schaden: 2, preisFaktor: 2, seltenheit: 2 },
  blitz: { id: "blitz", name: "Blitz", stellung: "vor", fuer: WAFFE, schaden: 3, preisFaktor: 2.5, seltenheit: 3 },
  sonnen: { id: "sonnen", name: "Sonnen", stellung: "vor", fuer: WAFFE, schaden: 5, preisFaktor: 3.5, seltenheit: 4 },
  // id bleibt „drachen“ (alte Spielstände); Anzeige „Festungs-“, damit es sich nicht mit dem Material „Drachen“ doppelt
  drachen: { id: "drachen", name: "Festungs", stellung: "vor", fuer: ["koerper", "schild"], ruestung: 3, preisFaktor: 2.5, seltenheit: 3 },
  schutz: { id: "schutz", name: "des Schutzes", stellung: "nach", fuer: ["koerper", "schild", "helm", ...SCHMUCK], ruestung: 1, preisFaktor: 1.5, seltenheit: 1 },
  glueck: { id: "glueck", name: "des Glücks", stellung: "nach", fuer: ["fern", "helm", ...SCHMUCK], boni: { glueck: 2 }, preisFaktor: 1.4, seltenheit: 1 },
  staerke: { id: "staerke", name: "der Stärke", stellung: "nach", fuer: ["nah", "helm", ...SCHMUCK], boni: { kraft: 2 }, preisFaktor: 2, seltenheit: 2 },
  klugheit: { id: "klugheit", name: "der Klugheit", stellung: "nach", fuer: ["koerper", "helm", ...SCHMUCK], boni: { klugheit: 2 }, preisFaktor: 2, seltenheit: 2 },
  weisheit: { id: "weisheit", name: "der Weisheit", stellung: "nach", fuer: ["koerper", "helm", ...SCHMUCK], boni: { weisheit: 2 }, preisFaktor: 2, seltenheit: 2 },
  flinkheit: { id: "flinkheit", name: "der Flinkheit", stellung: "nach", fuer: ["koerper", "fern", ...SCHMUCK], boni: { tempo: 2 }, preisFaktor: 2, seltenheit: 2 },
  falken: { id: "falken", name: "des Falken", stellung: "nach", fuer: ["fern", "helm", "ring"], boni: { geschick: 2 }, preisFaktor: 2, seltenheit: 2 },
  ausdauer: { id: "ausdauer", name: "der Ausdauer", stellung: "nach", fuer: ["koerper", "schild", "amulett"], boni: { ausdauer: 2 }, preisFaktor: 2, seltenheit: 2 },
  helden: { id: "helden", name: "der Helden", stellung: "nach", fuer: ["nah", "koerper", ...SCHMUCK], boni: { kraft: 2, ausdauer: 2 }, preisFaktor: 3, seltenheit: 3 },
  zauberei: { id: "zauberei", name: "der Zauberei", stellung: "nach", fuer: ["nah", ...SCHMUCK], boni: { klugheit: 3, weisheit: 3 }, preisFaktor: 3, seltenheit: 3 },
  macht: { id: "macht", name: "der Macht", stellung: "nach", fuer: ["nah"], boni: { kraft: 3 }, schaden: 2, preisFaktor: 4, seltenheit: 4 },
  // V69: neue Zusätze
  wachsamkeit: { id: "wachsamkeit", name: "der Wachsamkeit", stellung: "nach", fuer: ["helm", ...SCHMUCK], boni: { geschick: 1, tempo: 1 }, preisFaktor: 1.8, seltenheit: 2 },
  leben: { id: "leben", name: "des Lebens", stellung: "nach", fuer: ["koerper", ...SCHMUCK], boni: { ausdauer: 3 }, preisFaktor: 2.5, seltenheit: 3 },
  sternen: { id: "sternen", name: "Sternen", stellung: "vor", fuer: WAFFE, schaden: 4, boni: { glueck: 1 }, preisFaktor: 3.5, seltenheit: 4 },
  riesen: { id: "riesen", name: "der Riesen", stellung: "nach", fuer: ["nah", "helm", "ring"], boni: { kraft: 4 }, preisFaktor: 3.5, seltenheit: 4 },
};
