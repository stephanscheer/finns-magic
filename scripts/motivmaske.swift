// Motiv-Masken mit Apple Vision (wie „Motiv anheben“ in Fotos), offline, macOS 14+.
// Aufruf: swift scripts/motivmaske.swift <quelle.png>=<maske.png> ...
// Schreibt je Bild eine Graustufen-Maske in Quellgröße (weiß = Motiv). Findet Vision kein Motiv,
// fehlt die Maske (Meldung auf stderr) – `freistellen.py` nimmt dann den Helligkeitsschlüssel.
import CoreImage
import Foundation
import Vision

let kontext = CIContext()
guard let grau = CGColorSpace(name: CGColorSpace.linearGray) else { exit(1) }

for paar in CommandLine.arguments.dropFirst() {
  let teile = paar.split(separator: "=", maxSplits: 1).map(String.init)
  guard teile.count == 2, let bild = CIImage(contentsOf: URL(fileURLWithPath: teile[0])) else {
    FileHandle.standardError.write("motivmaske: \(paar) nicht lesbar\n".data(using: .utf8)!)
    exit(1)
  }
  let anfrage = VNGenerateForegroundInstanceMaskRequest()
  let handler = VNImageRequestHandler(ciImage: bild)
  try handler.perform([anfrage])
  guard let ergebnis = anfrage.results?.first, !ergebnis.allInstances.isEmpty else {
    FileHandle.standardError.write("motivmaske: kein Motiv in \(teile[0])\n".data(using: .utf8)!)
    continue
  }
  // alle erkannten Motive zusammen (Person + Laterne, Monster + Waffe)
  let puffer = try ergebnis.generateScaledMaskForImage(forInstances: ergebnis.allInstances, from: handler)
  try kontext.writePNGRepresentation(
    of: CIImage(cvPixelBuffer: puffer), to: URL(fileURLWithPath: teile[1]), format: .L8, colorSpace: grau)
}
