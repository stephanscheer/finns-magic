import type { Folie, Geruecht, KarteDef, Pos } from "../typen";
import { E1 } from "./karten/e1";
import { E2 } from "./karten/e2";
import { E3 } from "./karten/e3";
import { STADT } from "./karten/stadt";
import { BURG } from "./karten/burg";
import { BURG_PALAS } from "./karten/burg-palas";
import { BURG_TURM } from "./karten/burg-turm";
import { VERLIES } from "./karten/verlies";
import { KOBOLDHOEHLE } from "./karten/koboldhoehle";
import { SPINNENHOEHLE } from "./karten/spinnenhoehle";
import { TROLLLOCH_KORN, TROLLLOCH_MUEHLE, TROLLLOCH_WEIDE } from "./karten/trolllocher";
import { WINDHAFEN } from "./karten/windhafen";
import { KANAL } from "./karten/kanal";
import { MOORBACH, TEMPEL_MOORBACH } from "./karten/moorbach";
import { HEXENTURM, HEXENTURM_2, HEXENTURM_3 } from "./karten/hexenturm";
import { SEETEMPEL } from "./karten/seetempel";
import { BLATTHEIM, TEMPEL_BLATTHEIM } from "./karten/blattheim";
import { ZWERGENTUNNEL } from "./karten/zwergentunnel";
import { URALTER_BAUM, URALTER_BAUM_2, URALTER_BAUM_3 } from "./karten/uralter-baum";
import { WELT } from "./aussen/welt";

/** Alle Karten (Stadt + E1–E3 + Außenwelt V101 + Burg & Höhlen V106 + Windhafen & Kanal T106/T107). */
export const KARTEN: Record<string, KarteDef> = {
  stadt: STADT,
  e1: E1,
  e2: E2,
  e3: E3,
  welt: WELT,
  burg: BURG,
  "burg-palas": BURG_PALAS,
  "burg-turm": BURG_TURM,
  verlies: VERLIES,
  koboldhoehle: KOBOLDHOEHLE,
  spinnenhoehle: SPINNENHOEHLE,
  "trollloch-korn": TROLLLOCH_KORN,
  "trollloch-weide": TROLLLOCH_WEIDE,
  "trollloch-muehle": TROLLLOCH_MUEHLE,
  windhafen: WINDHAFEN,
  kanal: KANAL,
  // Kapitel „Schatten von Nox“
  moorbach: MOORBACH,
  hexenturm: HEXENTURM,
  "hexenturm-2": HEXENTURM_2,
  "hexenturm-3": HEXENTURM_3,
  seetempel: SEETEMPEL,
  // Kapitel „Der Waldkristall“
  zwergentunnel: ZWERGENTUNNEL,
  blattheim: BLATTHEIM,
  "uralter-baum": URALTER_BAUM,
  "uralter-baum-2": URALTER_BAUM_2,
  "uralter-baum-3": URALTER_BAUM_3,
};
/** Start eines neuen Spiels: Marktplatz, Blick zur Rathaustür (Hella drinnen, V139) */
export const START: Pos = { karte: "stadt", x: 7, y: 7, blick: "S" };
/** Hier erwacht die Gruppe nach K.O. (V15): vor der Tempeltür */
export const TEMPEL: Pos = { karte: "stadt", x: 2, y: 2, blick: "N" };
/** T106: K.O. in Windhafen, im Kanal oder an der Westküste (mit Hellas Brief) → vor der Tempeltür von Windhafen */
export const TEMPEL_WINDHAFEN: Pos = { karte: "windhafen", x: 18, y: 1, blick: "N" };
/** Kapitel „Schatten von Nox“: K.O. in Moorbach, Hexenturm, Tempel & den Sektoren drumherum (mit Hildes Brief) */
export { TEMPEL_MOORBACH };
/** Kapitel „Der Waldkristall“: K.O. in Blattheim, im Uralten Baum & den Sektoren hinter dem Graukamm (mit Blattbrosche) */
export { TEMPEL_BLATTHEIM };

export const INTRO: Folie[] = [
  {
    bild: "intro-1",
    text: [
      "Es war einmal das Land Dämmerau.",
      "Mitten darin liegt das kleine Sonnendorf. Dort gibt es einen Marktplatz, einen Brunnen und bunte Häuser.",
      "Auf dem höchsten Turm leuchtete der Sonnenkristall. Er schenkte der Stadt Licht und Wärme, Tag für Tag.",
      "Die Leute in Sonnendorf waren fröhlich. Die Kinder spielten bis zum Abend im Garten.",
    ],
  },
  {
    bild: "intro-2",
    text: [
      "Doch eines Nachts kam Morvan, der Schattenmagier.",
      "Er trug einen langen, dunklen Mantel. Seine Augen glühten wie Kohlen.",
      "Mit einem Zauber holte er den Kristall vom Turm. Dann verschwand er in einer Wolke aus Rauch.",
    ],
  },
  {
    text: [
      "Seitdem ist es in Sonnendorf immer dämmrig. Die Sonne kommt nicht mehr richtig hervor.",
      "Die Blumen lassen die Köpfe hängen. Die Kinder spielen nicht mehr draußen.",
      "Und nachts kriechen seltsame Wesen aus den alten Kellern.",
      "Ratten huschen durch die Gassen. Niemand traut sich mehr hinunter.",
    ],
  },
  {
    bild: "intro-3",
    text: [
      "Da kamen vier Helden in die Stadt.",
      "{torvik} ist ein starker Barbar mit einer großen Axt. {lysa} ist eine flinke Diebin. Sie öffnet jedes Schloss.",
      "{hagen} ist ein Kleriker. Er kann Wunden heilen. {mira} ist eine kluge Zauberin. Sie schleudert Funken und macht Licht.",
    ],
  },
  {
    bild: "intro-4",
    text: [
      "Die Leute erzählen: Morvan wohnt tief unter der Stadt.",
      "Der Weg führt durch die alten Keller und eine verlassene Zwergenmine. Ganz unten liegt die Kristallhalle.",
      "Dort versteckt er den Sonnenkristall. Fallen, Rätsel und Monster warten auf dem Weg.",
      "Wer klug ist und gut zusammenhält, kann es schaffen.",
    ],
  },
  {
    text: [
      "Die vier Helden schauen sich an. {torvik} grinst. „Wir holen den Kristall zurück!“",
      "{lysa} nickt. {hagen} und {mira} nicken auch. Gemeinsam sind sie stark.",
      "Geht zuerst ins Rathaus am Marktplatz. Die Bürgermeisterin wartet schon auf euch. Euer Abenteuer beginnt jetzt!",
    ],
  },
];

/** V89: Index der ersten Folie in Sonnendorf (Ende bei Hella statt am Sockel) */
export const ENDE_HEIMKEHR = 2;

export const ENDE: Folie[] = [
  {
    bild: "ende",
    text: [
      "Morvan ist besiegt! Mit einem lauten Knall verschwindet er in einer Wolke aus Rauch.",
      "Zurück bleibt nur sein dunkler Mantel.",
      "Ihr legt den Sonnenkristall auf den goldenen Sockel. Er beginnt hell zu leuchten.",
    ],
  },
  {
    text: [
      "Ihr tragt den Kristall durch die Halle, die Mine und die Keller hinauf.",
      "Überall wird es hell. Spinnen und Kobolde verkriechen sich in ihren Ecken.",
    ],
  },
  {
    text: [
      "In Sonnendorf setzt ihr den Kristall zurück auf den Turm.",
      "Sofort strahlt die Sonne über die Dächer. Die Blumen recken ihre Köpfe.",
      "Die Kinder rennen jubelnd auf den Marktplatz.",
    ],
  },
  {
    text: [
      "Bürgermeisterin Hella umarmt euch alle vier. „Ihr seid die Helden von Sonnendorf!“, ruft sie.",
      "Am Abend gibt es ein großes Fest mit Kuchen und Musik.",
      "Danke, ihr tapferen Helden!",
    ],
  },
];

/**
 * Gasthaus-Gerüchte (Hinweise auf Dungeon-Geheimnisse), je 1–2 kurze Sätze.
 * V100: `bis` = Flag, ab dem das Gerücht nicht mehr kommt (Rätsel gelöst, Truhe geleert, Hebel gezogen …).
 */
/** T106: Gerüchte im Gasthaus von Windhafen (Kanal & Meer), eins je Spieltag; `bis` wie V100 */
export const HAFEN_GERUECHTE: Geruecht[] = [
  { text: "Im Kanal ist es dunkel. Nehmt Fackeln mit oder zaubert Licht!" },
  { text: "Riesenasseln haben einen harten Panzer. Zauber helfen gut gegen sie.", bis: "kanal-asseln" },
  { text: "Der Rattenkönig wohnt ganz im Osten des Kanals. Nehmt Heiltränke mit!", bis: "kanal-rattenkoenig" },
  { text: "Im Südwesten des Kanals steht ein Stein mit einem Rätsel.", bis: "kanal-scherz-nagel" },
  { text: "Kapitän Hinnerk erzählt: Weit draußen im Meer liegen Inseln voller Schätze." },
  { text: "Die Hexe Hilde wohnt im Moor südlich der Bienenwiese. Sie ist eine gute Hexe!", bis: "auftrag-schatten-erledigt" },
];

/** Kapitel „Schatten von Nox“: Gerüchte im Gasthaus von Moorbach, eins je Spieltag; `bis` wie V100 */
export const MOOR_GERUECHTE: Geruecht[] = [
  { text: "Im Nebelmoor tanzen Irrlichter. Sie schießen von weitem. Lauft schnell zu ihnen hin!" },
  { text: "Moorkröten sind giftig. Nehmt Gegengift mit!" },
  { text: "Die Mondlilie wächst nur im Nebelmoor, westlich vom Hexenturm.", bis: "welt-truhe-mondlilie" },
  { text: "Im Tempelsee wohnt die Krake Kalle. Früher war sie unsere Freundin.", bis: "seetempel-schattenwaechter" },
  { text: "Kater Mo sucht Helfer für Hildes Turm. Ganz oben sitzt ein Schattenbesen.", bis: "hexenturm-schattenbesen" },
  { text: "Auf den Krähenhügeln wohnt ein Waldwichtel. Er liebt Rätsel.", bis: "welt-raetsel-wim" },
  { text: "Im Westen des Nebelmoors steht ein Stein mit einem Rätsel.", bis: "welt-raetsel-schatten" },
];

/** Kapitel „Der Waldkristall“: Gerüchte im Gasthaus von Blattheim, eins je Spieltag; `bis` wie V100 */
export const WALD_GERUECHTE: Geruecht[] = [
  { text: "Elster Ella sammelt alles, was glänzt. Sie wohnt am Fluss im Flüsterwald.", bis: "welt-truhe-ellanest" },
  { text: "Hirsch Hubert kennt ein Rätsel. Er steht auf einer Lichtung im Flüsterwald.", bis: "welt-raetsel-hubert" },
  { text: "Im Uralten Baum wachsen Dornenranken. Sie sind giftig! Nehmt Gegengift mit.", bis: "baum-schattenranke" },
  { text: "Pilzlinge pusten Schlafstaub. Wer ihn einatmet, wird ganz müde." },
  { text: "Auf der Elfenwiese steht ein Stein mit einem Rätsel.", bis: "welt-raetsel-regen" },
  { text: "Hoch oben auf dem Graukamm steht eine alte Zwergenkiste. Nur Kletterer kommen hin.", bis: "welt-truhe-graukamm" },
  { text: "Die Elfenquelle auf der Wiese macht die Augen scharf wie die einer Elfe." },
  { text: "Borkenkäfer haben ein Nest im Flüsterwald. Dort liegen lauter Nussschalen.", bis: "welt-truhe-nuesse" },
];

/**
 * V148: Wer Schwimmen, Klettern & Waldwege beibringt, verraten nur die Gasthäuser (Stephan: „das soll nicht bei der
 * Aufgabe stehen, das ist zu einfach“). `bis` = Fähigkeits-Flag; kommt in jedem Gasthaus mit in die Reihe.
 */
export const FAEHIGKEIT_GERUECHTE: Geruecht[] = [
  { text: "Fischer Fritz am Silberufer schwimmt wie ein Fisch. Vielleicht zeigt er es euch, wenn ihr ihm helft.", bis: "kann-schwimmen" },
  { text: "Hirtin Lene klettert jeden Tag auf die Berge. Sie kennt sichere Kletterwege.", bis: "kann-klettern" },
  { text: "Imker Emil findet jeden Weg durch den dichten Urwald. Seine Bienen zeigen ihn ihm.", bis: "kann-waldlaufen" },
];

/** Sonnendorf nach dem Sieg (V93): Fest – und wer Abenteuer sucht, findet sie im Westen */
export const SIEG_GERUECHTE: Geruecht[] = [
  { text: "Ganz Sonnendorf feiert euch! Die Sonne scheint wieder." },
  { text: "In Windhafen sucht Hafenmeisterin Wiebke tapfere Helden.", bis: "auftrag-kanal-erledigt" },
];

export const GERUECHTE: Geruecht[] = [
  // V99: Tipp für das Rätsel der sprechenden Tür – kommt als erstes Gerücht
  { text: "Die sprechende Tür im Keller fragt nach den Bremer Stadtmusikanten. Das sind ein Esel, ein Hund, eine Katze und ein Hahn.", bis: "tor:e1:8,11,N" },
  { text: "Im Vorratsraum im alten Keller liegt ein Schlüssel in einer Truhe.", bis: "e1-truhe-schluessel" },
  { text: "Klopft an die Wände! Neben dem Kellerschlüssel ist eine Wand gar keine Wand.", bis: "e1-truhe-geheim" },
  { text: "Pestratten sind giftig. Ein Gegengift oder {hagen}s Zauber hilft." },
  { text: "In der Mine öffnet ein Hebel im Osten ein großes Gitter.", bis: "e2-hebel" },
  { text: "Die Mine ist stockdunkel. Nehmt Fackeln mit oder zaubert Licht!" },
  { text: "Der Schlüssel der Mine liegt in einem Stollen ganz im Westen.", bis: "e2-truhe-schluessel" },
  { text: "Kobold-Schützen schießen von weitem. Schießt zurück, bevor sie näher kommen!" },
  { text: "Hinter einer Wand in der Mine soll eine Schatzkammer der Zwerge sein.", bis: "e2-truhe-geheim" },
  { text: "In der Kristallhalle ist ein Schlüssel hinter einem Gitter. Den Hebel findet ihr in der großen Halle.", bis: "e3-truhe-schluessel" },
  { text: "Neben dem Hebel in der Kristallhalle gibt es einen geheimen Raum.", bis: "e3-truhe-geheim" },
  { text: "Morvan zaubert aus der Ferne. Bringt viele Heiltränke mit!", bis: "morvan-besiegt" },
  { text: "In der Arena übt Kampfmeisterin Runa mit euch. Dort stirbt niemand." },
  // V106: Burg & Höhlen
  // V138: Königin oben im Palas
  { text: "Die Zugbrücke der Burg Sturmwacht ist offen. Die Königin wartet oben im Palas." },
  { text: "Auf dem Wehrgang der Burg summt ein großes Hornissennest.", bis: "burg-turm-hornissen" },
  { text: "In den Hügeln hinter den Kornfeldern wohnen Kobolde in einer Höhle.", bis: "koboldhoehle-haeuptling" },
  { text: "Im Dämmerhain südlich der Stadt gibt es eine Höhle voller Spinnen.", bis: "spinnenhoehle-riesenspinne" },
  { text: "In manchen Hügeln wohnen Trolle in kleinen Löchern. Sie sind stark, aber ihre Schätze sind groß." },
];
