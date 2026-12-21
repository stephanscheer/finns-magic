# Lizenzen der Bausteine

Stand 2026-12-21. Wichtig, falls das Spiel je verkauft oder anders kommerziell genutzt werden soll.

| Baustein | Lizenz | Kommerziell nutzbar? |
|---|---|---|
| Bilder (FLUX.1 schnell, lokal erzeugt) | Apache 2.0 (Modell); Ausgaben gehören dem Erzeuger | ja |
| Erzählerstimme (XTTS-v2, lokal erzeugt, `public/stimme/`) | Coqui Public Model License (CPML) | **nein** |
| Schrift Andika (`public/fonts/`) | SIL Open Font License (`public/fonts/OFL.txt`) | ja |
| Silbentrennung `hyphen` | ISC | ja |

## Erzählerstimme (XTTS-v2)

- Die CPML erlaubt nur **nicht-kommerzielle** Nutzung des Modells **und der damit erzeugten Audios**. Privat spielen und kostenlos über GitHub Pages teilen ist erlaubt.
- Nicht erlaubt: Spiel mit diesen Audios verkaufen, In-App-Käufe, Werbung, Einnahmen jeder Art.
- Eine kommerzielle Lizenz gibt es nicht mehr zu kaufen: Die Firma Coqui hat Anfang 2024 geschlossen.
- Soll das Spiel kommerziell werden: `public/stimme/` löschen und die Audios mit einer kommerziell nutzbaren Stimme neu erzeugen (z. B. Piper-Stimme mit passender Lizenz oder ein bezahlter Dienst wie ElevenLabs). Das Spiel fällt ohne Audios automatisch auf die Browser-Stimme zurück (SPEC V70).
