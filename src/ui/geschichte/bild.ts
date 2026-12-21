import "./bild.css";

/** URL eines Bilds aus `public/img`: Bild-id („intro-1“) → `img/intro-1.webp`; Pfade/Dateinamen bleiben unverändert. */
export function bildUrl(bild: string): string {
  return /[/.]/.test(bild) ? bild : `img/${bild}.webp`;
}

/**
 * Bild im Rahmen; fehlt die Datei → dunkler Verlauf als Platzhalter (V34), nie ein kaputtes Bild-Symbol.
 * `klasse` legt Größe/Seitenverhältnis fest.
 */
export function bildMitPlatzhalter(bild: string | undefined, klasse: string, alt = ""): HTMLElement {
  const rahmen = document.createElement("div");
  rahmen.className = `bild-rahmen ${klasse}`;
  if (!bild) {
    rahmen.classList.add("leer");
    return rahmen;
  }
  const img = document.createElement("img");
  img.alt = alt;
  img.decoding = "async";
  img.draggable = false;
  img.addEventListener("error", () => {
    img.remove();
    rahmen.classList.add("leer");
  });
  img.src = bildUrl(bild);
  rahmen.append(img);
  return rahmen;
}
