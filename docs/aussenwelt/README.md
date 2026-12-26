# Außenwelt „Leuchtland“ (Planung)

Große Übersicht für die Welt außerhalb von Sonnendorf. Noch nicht im Spiel – Grundlage zum späteren Aufteilen in einzelne Karten.

![Außenwelt](welt.png)

- **Größe:** 10 × 10 Sektoren (Spalten **A–J** von West nach Ost, Reihen **1–10** von Nord nach Süd), je 16 × 16 Felder → 160 × 160 Felder.
- **Sonnendorf** ist Sektor **E5** – genau die bestehende Stadtkarte. Das Stadttor Ost (Stadtfeld 15,4) führt auf Weltfeld (80,68) in Sektor F5.
- Erzeugt mit `python3 scripts/aussenwelt.py` (fester Seed → immer dieselbe Welt). Grobkarte, Städte, Flüsse, Inseln, Straßen und Orte stehen als Tabellen oben im Skript; ändern und neu erzeugen.

## Dateien

| Datei | Inhalt |
|---|---|
| `welt.png` | Übersichtskarte mit Gitter, Städten, Dungeons, Schreinen, Wegsteinen |
| `welt.txt` | 160 Zeilen × 160 Zeichen Gelände (Legende unten) |
| `sektoren.json` | je Sektor: `id`, `name`, Gegend, Stufe, Orte (Feld im Sektor), nötige Fähigkeiten, Geländezählung, **16 Zeilen Karte** |
| `fortschritt.json` | geprüfter Spielverlauf: welcher Anteil der Welt mit welcher Fähigkeit erreichbar ist |

## Geschichte

Morvan ist besiegt – aber er war nur ein Diener. Sein Meister, der **Schattenfürst Nox**, hat die vier **Elementkristalle** von Leuchtland gestohlen und versteckt. Ohne sie wird das Land langsam grau. Finn und seine Freunde ziehen los, holen die Kristalle zurück und stellen Nox in seiner **Schattenfeste auf dem Feuerberg**. Nox wird nicht zerstört, sondern verbannt (kein Gruseln, kein Game Over).

| Kristall | Versteck | Wächter |
|---|---|---|
| Waldkristall | Uralter Baum (H5) | verzauberte Wurzelwesen |
| Sandkristall | Sonnenpyramide (I8) | Sandgolem |
| Wasserkristall | Versunkener Tempel (D8) | Riesenkrake (freundlich, wenn befreit) |
| Eiskristall | Drachenhorst (E1) | Drache **Frostbart** – grummelig, lässt mit sich reden |

## Gegenden

| Gegend | Sektoren | Stufe | Stimmung |
|---|---|---|---|
| Sonnenwiesen | C5 D4 D5 D6 E4 F4 F5 F6 | 1–4 | Wiesen, Felder, Alte Brücke, Silberfluss |
| Westküste | B4 B5 B7 C6 | 2–5 | Klippen, Strand, Möwen |
| Hügelland | C3 D3 E3 C4 | 3–6 | Kobolde, Bergpass nach Eisenfels |
| Dämmerhain | D9 E6 E7 E8 | 4–7 | dichter Wald, Hexenturm |
| Silbertal | E9 F7 F8 F9 | 4–7 | Spiegelsee mit Feeninsel, Flussdelta |
| Nebelmoor | B8 C7 C9 D7 D8 | 5–8 | Sumpf, Irrlichter, Pfahldorf Moorbach |
| Eiswald | B2 B3 | 5–7 | verschneite Tannen |
| Graukamm | G3–G8 | 7–9 | Gebirgskette, trennt West und Ost |
| Flüsterwald | H3 H5 I4 I5 | 7–10 | Elfenwald, Uralter Baum |
| Elfenküste | I3 I6 J3 J4 | 8–10 | Ostküste, Leuchtturm |
| Steppe | H6 | 8–10 | Karawanenstraße |
| Glutsand | H7 H9 I7 I8 | 9–12 | Wüste, Oase, Sonnenpyramide |
| Gletscherfeld | F2 G1 G2 | 10–12 | Frostsee (gefroren), Eishöhle |
| Frostgipfel | C1 C2 D1 E1 E2 F1 | 11–13 | Schneeberge, Drachenhorst |
| Meere | A, Teile von B/H/I/J, Reihe 10 | 6–12 | Seeschlangen, Piraten-Papageien, Riesenkrabben |
| Feuerberg | G10 | 14–16 | Vulkaninsel, Schattenfeste |

## Städte

| Sektor | Stadt | Besonderes |
|---|---|---|
| E5 | **Sonnendorf** | Startstadt; Keller → Zwergenmine → Kristallhalle |
| F3 | **Burg Sturmwacht** | Königin Aurelia, Burgverlies, Turnierplatz, Hauptquest-Geber |
| B6 | **Windhafen** | Hafen, **Werft: Boot**, Seefahrer-Gerüchte |
| D2 | **Eisenfels** | Zwergenstadt im Fels, **Bergführer: Bergsteigen**, **Fellmäntel** |
| C8 | **Moorbach** | Pfahldorf, Froschkönigin Quaxi bringt **Schwimmen** bei, Moorstiefel |
| H4 | **Blattheim** | Elfendorf in den Baumkronen, Elfenseide (für das Boot), Bogenschule |
| H8 | **Sandquell** | Oasenstadt, **Wasserschläuche**, Karawanen |
| J9 | **Muschelbucht** | Inselstadt (nur mit Boot), **Feuerfeste Umhänge** |

Jede Stadt bekommt später eine eigene 16 × 16-Karte wie Sonnendorf (Gasthaus, Tempel, Schmied, Gilde, Laden, Wegstein-Platz).

## Fähigkeiten & Spielverlauf

Gelände sperrt Gegenden, bis die Gruppe etwas gelernt oder gekauft hat. Das Skript prüft die Reihenfolge ab Sonnendorfs Tor (Flutfüllung über erlaubtes Gelände):

| Schritt | öffnet | Welt erreichbar | neu erreichbar |
|---|---|---|---|
| zu Fuß | Wiese, Wald, Hügel, Sumpf, Straßen, Brücken | 25 % | Burg, Windhafen, Eisenfels (Passstraße), Moorbach, Koboldhöhle, Hexenturm |
| Zwergentunnel | Ostausgang der Zwergenmine (nach dem bestehenden Dungeon) | 33 % | Blattheim, Sandquell, Uralter Baum |
| Wasserschlauch (Sandquell) | Wüste | 37 % | Sonnenpyramide, Oase, Karawane |
| Schwimmen (Moorbach) | Flüsse, Seen, Untiefen | 47 % | Versunkener Tempel, Möweninsel, Leuchtturm, Feenkreis |
| Bergsteigen (Eisenfels) | Berge | 52 % | Graukamm, Schrein der Kraft, Bärenhöhle |
| Fellmantel (Eisenfels) | Schnee, Schneeberge | 62 % | Frostsee, Eishöhle, Drachenhorst |
| Boot (Windhafen) | Meer | 89 % | Papageieninsel, Nordlichtinsel, Südinseln, Muschelbucht |
| Hitzeschutz (Muschelbucht) | Vulkan | 89 % | Schattenfeste (Tor öffnet erst mit allen vier Kristallen) |

Die restlichen 11 % sind Gipfel – nie betretbar.

- **Boot:** Die Werft in Windhafen baut es, sobald die Gruppe Elfenseide (Segel) aus Blattheim bringt.
- **Sumpf** ist betretbar, macht ohne Moorstiefel aber ab und zu „Igitt, Moorwasser!“ (kleiner Schaden).
- **Straßen sind sicher:** Die Karawanenstraße führt durch die Wüste nach Sandquell – auch ohne Wasserschlauch.

## Dungeons

| Dungeon | Sektor | Stufe | Zugang |
|---|---|---|---|
| Keller → Zwergenmine → Kristallhalle | E5 | 1–6 | schon im Spiel |
| Koboldhöhle | C4 | 3–5 | zu Fuß |
| Burgverlies | F3 (in der Burg) | 4–6 | Quest der Königin |
| Hexenturm (Hexe Hilde, freundlich) | D7 | 5–8 | zu Fuß |
| Versunkener Tempel | D8 | 7–9 | Schwimmen |
| Leuchtturm | J6 | 6–8 | Schwimmen |
| Schmugglergrotte | A7 | 6–8 | Boot |
| Uralter Baum | H5 | 8–10 | Zwergentunnel |
| Sonnenpyramide | I8 | 9–11 | Wasserschlauch |
| Eishöhle (unter dem Frostsee) | F2 | 10–12 | Fellmantel |
| Nordlichtturm (Zauber „Wegstein“) | J2 | 10–12 | Boot |
| Drachenhorst | E1 | 11–13 | Bergsteigen + Fellmantel |
| Schattenfeste | G10 | 14–16 | Boot + Hitzeschutz + 4 Kristalle |

## Orte draußen

- **Wegsteine** (blaue Rauten): einmal berührt, kann man zwischen ihnen reisen. Je Stadt einer, dazu Frostgipfel.
- **Schreine** (gelb): einmal pro Held +1 auf einen Wert für immer – Kraft (Graukamm), Klugheit (Nordlichtinsel), Glück (Möweninsel), Ausdauer (Eiswald), Schnelligkeit (Glutsand), Treffen (Flüsterwald).
- **Brunnen & Quellen** (grün): Feenkreis (alle geheilt), Heiße Quelle (Kälteschutz für eine Weile), Oase (Wasser auffüllen).
- **Besondere Orte** (weiß): Alte Brücke, Riesenfußspur (Rätsel um einen sanften Riesen), Sternwarte, Bärenhöhle (Bärenmutter braucht Hilfe), Karawane (wandernde Händler), Wrack der Goldmöwe (Schatzkarte).
- Später dazu: Lagerfeuer zum Rasten, Schatzkisten, Rätselsteine wie in der Stadt.

## Sektoren

| | A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Eismeer | Eismeer | Frostgipfel | Frostgipfel | Drachenhorst | Frostgipfel | Gletscherfeld | Nordmeer | Nordmeer | Nordmeer |
| 2 | Eismeer | Eiswald | Frostgipfel | **Eisenfels** | Frostgipfel | Frostsee | Gletscherfeld | Nordmeer | Nordmeer | Nordlichtinsel |
| 3 | Möweninsel | Eiswald | Hügelland | Hügelland | Hügelland | **Burg Sturmwacht** | Graukamm | Flüsterwald | Elfenküste | Elfenküste |
| 4 | Westmeer | Westküste | Koboldhügel | Sternwarte | Schafweide | Alte Brücke | Graukamm Nord | **Blattheim** | Flüsterwald | Elfenküste |
| 5 | Westmeer | Westküste | Sonnenwiesen | Rübenhof | **Sonnendorf** | Silberufer | Graukamm Mitte | Uralter Baum | Flüsterwald | Ostmeer |
| 6 | Westmeer | **Windhafen** | Westküste | Sonnenwiesen | Dämmerhain | Sonnenwiesen | Graukamm Süd | Steppe | Elfenküste | Leuchtturminsel |
| 7 | Papageieninsel | Westküste | Nebelmoor | Hexenturm | Dämmerhain | Spiegelsee | Graukamm | Glutsand | Glutsand | Ostmeer |
| 8 | Westmeer | Nebelmoor | **Moorbach** | Versunkener Tempel | Dämmerhain | Silbertal | Graukamm-Ende | **Sandquell** | Sonnenpyramide | Ostmeer |
| 9 | Westmeer | Westmeer | Nebelmoor | Dämmerhain | Silbertal | Silberdelta | Südmeer | Glutsand | Ostmeer | **Muschelbucht** |
| 10 | Westmeer | Westmeer | Südmeer | Südmeer | Südinseln | Südmeer | Feuerberg | Südmeer | Ostmeer | Ostmeer |

## Legende `welt.txt`

| Zeichen | Gelände | betreten mit |
|---|---|---|
| `~` | Meer | Boot |
| `,` | Untiefe | Schwimmen |
| `-` | Fluss / See | Schwimmen (Brücken frei) |
| `_` | Eis (gefrorener See) | – |
| `.` | Wiese | – |
| `;` | Felder | – |
| `"` | Wald | – |
| `&` | Urwald | – (langsam) |
| `n` | Hügel | – |
| `^` | Berg | Bergsteigen |
| `M` | Schneeberg | Bergsteigen + Fellmantel |
| `A` | Gipfel | nie |
| `*` | Schnee | Fellmantel |
| `%` | Sumpf | – (Moorwasser ohne Moorstiefel) |
| `:` | Wüste | Wasserschlauch |
| `s` | Strand | – |
| `v` | Vulkan | Hitzeschutz |
| `#` | Straße | – |
| `H` | Brücke | – |
| `S` | Stadt | eigene Karte, Eingang nur über die Tore |
| `h` | Haus (nur im Spiel-Gelände) | nie – Mauer mit Dach |

## Im Spiel (Sonnenwiesen & Burg Sturmwacht)

Spielbar sind die zehn Sektoren rund um Sonnendorf und die Burg Sturmwacht; alle anderen melden „Hier geht es noch nicht weiter. Bald könnt ihr dorthin!“.
Das Gelände des Spiels liegt in `src/welt/aussen/gelaende.ts` (aus `welt.txt`, danach von Hand ergänzt: Rübenhof, Sternwarte, Steg über den Bärenbach, Mühle).

| Sektor | Name | Inhalt |
|---|---|---|
| E5 | Sonnenfelder | **Sonnendorf** als ein Feld (72,68), Felder, Teich, Wäldchen |
| F5 | Silberufer | Fischer Fritz (goldener Angelhaken bei den Riesenkrebsen), Kiste im Uferwald, Silberquelle am Ostufer |
| F4 | Alte Brücke | Brückentroll Knorz mit Rätsel, Hornissennest mit Stellas Sternenlinse, **Burg Sturmwacht** als ein Feld (88,48) mit Wächter Udo (Burgpass) |
| E4 | Schafweide | Hirtin Lene, Wolfsrudel in den Hügeln |
| D4 | Sternwarte | Sternenkundlerin Stella, Kiste im Wäldchen |
| D5 | Rübenhof | Bäuerin Hanne, zwei Keiler im Acker, Rätselstein |
| C5 | Kornfelder | Koboldhöhle (Aurelias Krone), Kobold-Wache, Riesenratten im Korn (für Udo), Trollloch, Kiste am Feldrand |
| D6 | Bienenwiese | Imker Emil, Hornissennest, Kiste im Sumpf |
| E6 | Dämmerhain | Spinnenhöhle (Riesenspinne für Ritter Bertram), Kiste im Wald |
| F6 | Mühlenufer | Müllerin Mia (Mehl für Koch Kuno), Trollloch |
| C6 | Westküste | Stufe 9: Straße nach Süden zur Bucht, zwei Kisten in den Hügeln |
| B6 | Windhafen | Stufe 9: Bucht von Windhafen, Fischerhütten, Kiste; Windhafen ist eine eigene Karte (Hafenbecken mit Stegen und Booten, Mole mit Leuchtturm, Fischmarkt; Hafenmeisterin Wiebke, Kapitän Hinnerk, Fischerjunge Jan, alle fünf Läden mit besserer Ware) mit dem Kanal darunter (Ungeziefer, Rattenkönig) |
| C7 | Nebelmoor | Stufe 10: Irrlichter und Moorkröten, Mondlilie für Hilde, Ollis Glitzermuschel, Rätselstein, Glücksquelle |
| D7 | Hexenturm | Hexe Hilde vor ihrem schiefen Turm (drei Stockwerke, Kater Mo, Schattenbesen), Brunos Damm über den Bach |
| E7 | Krähenhügel | Schattenwölfe von Nox, Wichtel Wim mit Rätsel im Wäldchen zwischen den Bergen |
| C8 | Moorbach | **Moorbach** als ein Feld (40,112), Dorf auf Stelzen: Froschkönigin Quaxi, Biber Bruno, Otter Olli, Reiher Rudi, alle fünf Läden; nur mit Hildes Brief |
| D8 | Tempelsee | Insel mit dem versunkenen Tempel (57,123) – nur schwimmend und mit Blubbertrank; Schattenwächter, Krake Kalle, Wasserkristall |
| G5 | Graukamm | Stufe 11: Zwergentor West (102,66) und Ost (110,65) – nur mit Broms Zwergenschlüssel; der Zwergentunnel führt unter dem Berg hindurch (Zwerg Bolli, Geröll). Kletterer kommen auch oben drüber; alte Zwergenkiste am Grat |
| H4 | Blattheim | Stufe 11: **Blattheim** als ein Feld (119,56), nur mit Blattbrosche; Elfe Fenja am Weg (118,62), Teich, Kiste im Urwald. Blattheim ist eine eigene Karte: Elfendorf zwischen Riesenbäumen, Elfenälteste Ylva in der Elfenhalle, Eichhörnchen Flitz, Elfenjunge Lio, alle fünf Läden |
| H5 | Uralter Baum | Stufe 12: der Uralte Baum (124,73) auf einer Lichtung mitten im Urwald – nur für Waldläufer und nur mit Silberflöte & Baumlied; drei Ebenen (Wurzeln, Stamm, Krone), Schattenranke, Oma Eiche, Waldkristall |
| I4 | Elfenwiese | Stufe 11: Krähenschwarm auf dem toten Baum (Fenjas Auftrag), Elfenquelle, Rätselstein |
| I5 | Flüsterwald | Stufe 12, ganz Urwald: Elster Ella am Fluss (Rätsel, Silberflöte im Nest), Hirsch Hubert (Rätsel), Borkenkäfer-Nest mit Flitz' Nüssen, Feenquelle |
| F3 | Hügelland | noch zu; dahinter liegt die Burg. Burg Sturmwacht hat vier Ebenen: Erdgeschoss (Burghof, Garten, Turnierplatz, Kapelle, Waffenkammer, Ritterschule, Koch Kuno, Ritter Bertram), Palas (Thronsaal mit Königin Aurelia, Bibliothek, Schatzkammer), Wehrgang mit Türmen (Sterndeuterin, Hornissennest) und Kerker (Kerkermeister Grimm, Zellen) |

Höhlen (eigene kleine Karten, Eingang draußen als Felshügel): Koboldhöhle, Spinnenhöhle, Burgverlies und drei Trolllöcher (C5, E4, F6).
Aufträge laufen über mehrere Gebiete, z. B. bringt ihr Mias Mehl von der Mühle in die Burgküche.

**Städte als ein Feld:** Jede Stadt und Burg ist draußen genau ein Feld mit einem Bild des Ortes (wie eine Treppe): drauftreten → im Ort; durchs Stadttor hinaus → wieder auf dem Feld. Auf der Karte 🏰.

**Pässe:** In jede Stadt draußen kommt man nur mit ihrem Pass (Gegenstand im Rucksack, Sperre auf dem Ortsfeld). Den Pass findet man irgendwo draußen oder bekommt ihn für einen Auftrag. Sonnendorf ist die Heimat und braucht keinen. Burg Sturmwacht: Burgpass von Wächter Udo neben der Burg, nachdem die Riesenratten im Kornfeld (C5) vertrieben sind. Windhafen: Hellas Brief – nach dem Sonnenkristall gibt ihn Bürgermeisterin Hella; Wiebke liest ihn, der Brief bleibt der Pass.

Tiere: Wolf, Leitwolf, Keiler, Riesenhornisse, Riesenkrebs, Waldspinne (Stufe 1); in den Höhlen Kobolde, Spinnen, Riesenspinne, Koboldhäuptling und Trolle (Stufe 2). Balance V16 geprüft.
Die Automap draußen ist eine Weltkarte zum Scrollen; aus Orten und Höhlen gibt es den Knopf „Weltkarte“.

## Die Schatten von Nox (im Spiel)

Nach dem Kanal von Windhafen gibt Hafenmeisterin Wiebke den Schattenstein des Rattenkönigs. Hexe Hilde erkennt ihn: Morvan war nur ein Diener des Schattenfürsten **Nox**. Nox hat die vier Elementkristalle gestohlen, das Land wird grau. Hilde schickt die Gruppe nach der Mondlilie, braut den Blubbertrank und schickt sie in den versunkenen Tempel. Dort befreit sie Krake Kalle und holt den **Wasserkristall** zurück. Als Nächstes wartet der Waldkristall im Uralten Baum (H5).

Wer Schwimmen, Klettern und die Waldwege beibringt, steht nirgends dran – das erzählt man sich im Gasthaus.

## Der Waldkristall (im Spiel)

Nach dem Wasserkristall schickt Hilde die Gruppe zu Zwerg Brom nach Sonnendorf. Er gibt den Schlüssel zum alten Zwergentunnel unter dem Graukamm und die Brotdose für seinen Vetter Bolli, der dort gräbt. Bolli räumt das Geröll weg. Hinter dem Berg wartet Elfe Fenja: Wer den Krähenschwarm von Nox vertreibt, bekommt die Blattbrosche und darf nach **Blattheim**. Die Elfenälteste Ylva erzählt vom kranken Uralten Baum. Seine Tür öffnet sich nur für das Baumlied auf ihrer Silberflöte – die hat Elster Ella stibitzt. Mit Ellas Rätsel gelöst, der Flöte und dem Baumlied geht es durch die Wurzeln und den hohlen Stamm hinauf in die Krone. Dort fesselt die Schattenranke Oma Eiche, die Seele des Baumes. Danach leuchtet der **Waldkristall** wieder über dem Wald. Als Nächstes wartet der Sandkristall in der Sonnenpyramide (I8).

## Später umsetzen

- **Sektor = Karte:** Jeder Sektor wird eine 16 × 16-Karte wie heute. Statt Wänden sperrt das Gelände (Feld-Art statt Wand-Kante). Am Rand geht es nahtlos in den Nachbarsektor.
- **Ansicht:** draußen Himmel, Horizont und Gelände-Wände (Bäume, Felsen, Wasser) statt Mauern; Tag und Nacht gibt es schon.
- **Fähigkeiten** sind Flags der Gruppe (`schwimmen`, `bergsteigen`, `boot`, …). Gesperrtes Feld → kurzer Satz, z. B. „Hier ist tiefes Wasser. Ihr braucht ein Boot.“
- **Boot:** Fahrzeug-Zustand; an Untiefen und Küsten ein- und aussteigen.
- **Begegnungen** je Gegend und Stufe, wie die Dungeon-Begegnungen (V16 gilt weiter).
- **Speicherstand:** aktueller Sektor + Feld; erkundete Felder je Sektor.
- **Reihenfolge:** zuerst Sonnenwiesen (E4, F4, F5, D5) + Burg Sturmwacht, dann Schritt für Schritt nach außen.
- **Pässe für die anderen Städte** (Windhafen, Eisenfels, …): je ein Pass, versteckt draußen oder als Auftrags-Belohnung; der Test in `tests/welt/aussenwelt.test.ts` verlangt ihn für jedes Stadttor.
