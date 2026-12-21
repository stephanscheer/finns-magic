import type { Ereignis, Karte, KarteDef, Richtung, Spielstand, WandArt } from "../../typen";

/** Kantenzeichen laut Legende (Kommentar an `KarteDef`). */
const KANTEN_ZEICHEN: Record<string, WandArt> = {
  " ": "offen",
  "#": "wand",
  "|": "wand",
  "-": "wand",
  D: "tuer",
  L: "verschlossen",
  S: "geheim",
  T: "tor",
};
const MARKE = /^[a-zA-Z0-9]$/;
const KOORDINATE = /^(\d+),(\d+)$/;

export const RICHTUNGEN: readonly Richtung[] = ["N", "O", "S", "W"];
export function gegenueber(r: Richtung): Richtung {
  return r === "N" ? "S" : r === "S" ? "N" : r === "O" ? "W" : "O";
}
export function linksVon(r: Richtung): Richtung {
  return r === "N" ? "W" : r === "W" ? "S" : r === "S" ? "O" : "N";
}
export function rechtsVon(r: Richtung): Richtung {
  return r === "N" ? "O" : r === "O" ? "S" : r === "S" ? "W" : "N";
}

export function imFeld(k: Karte, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < k.breite && y < k.hoehe;
}
export function istBegehbar(k: Karte, x: number, y: number): boolean {
  return imFeld(k, x, y) && k.begehbar[y * k.breite + x]!;
}
export function zellSchluessel(x: number, y: number): string {
  return `${x},${y}`;
}
export function ereignisseBei(k: Karte, x: number, y: number): Ereignis[] {
  return k.ereignisse[zellSchluessel(x, y)] ?? [];
}

/** Autorenformat → geparste Karte. Wirft bei Formfehlern (V2). */
export function parseKarte(def: KarteDef): Karte {
  const fehler = (text: string): never => {
    throw new Error(`Karte ${def.id}: ${text}`);
  };
  const r = def.raster;
  if (r.length < 3 || r.length % 2 === 0) fehler(`Zeilenzahl ${r.length} muss ungerade und ≥ 3 sein`);
  const w2 = r[0]!.length;
  if (w2 < 3 || w2 % 2 === 0) fehler(`Zeilenlänge ${w2} muss ungerade und ≥ 3 sein`);
  r.forEach((zeile, i) => {
    if (zeile.length !== w2) fehler(`Zeile ${i} hat Länge ${zeile.length} statt ${w2}`);
  });
  const breite = (w2 - 1) / 2;
  const hoehe = (r.length - 1) / 2;
  const begehbar: boolean[] = [];
  const dunkel: boolean[] = [];
  const marken: Karte["marken"] = {};

  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const z = r[2 * y + 1]![2 * x + 1]!;
      if (z === "#") {
        begehbar.push(false);
        dunkel.push(false);
        continue;
      }
      if (z !== "." && z !== "~" && !MARKE.test(z)) fehler(`unbekanntes Zellzeichen "${z}" bei ${x},${y}`);
      begehbar.push(true);
      dunkel.push(z === "~" || !!def.dunkel);
      if (MARKE.test(z)) {
        if (marken[z]) fehler(`Marke "${z}" doppelt`);
        marken[z] = { x, y };
      }
    }
  }

  const kanten: Record<string, WandArt> = {};
  const offenZu = (x: number, y: number) => x >= 0 && y >= 0 && x < breite && y < hoehe && begehbar[y * breite + x]!;
  // Waagrechte Kanten (Nordseite jeder Zellzeile inkl. Südrand), senkrechte Kanten (Westseite jeder Spalte inkl. Ostrand)
  for (let y = 0; y <= hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const z = r[2 * y]![2 * x + 1]!;
      const art = KANTEN_ZEICHEN[z] ?? fehler(`unbekanntes Kantenzeichen "${z}" bei Zeile ${2 * y}, Spalte ${2 * x + 1}`);
      // Rand: Wand oder Stadttor „T“ (V72, bleibt immer zu)
      if ((y === 0 || y === hoehe) && art === "offen") fehler(`Rand offen bei Zeile ${2 * y}, Spalte ${2 * x + 1}`);
      if ((y === 0 || y === hoehe) && art !== "wand" && art !== "tor") fehler(`Tür im Rand bei Zeile ${2 * y}, Spalte ${2 * x + 1}`);
      // Kante zu Fels ist für Bewegung & Sicht eine Wand
      const wirk = art === "offen" && (!offenZu(x, y - 1) || !offenZu(x, y)) ? "wand" : art;
      if (y > 0) kanten[`${x},${y - 1},S`] = wirk;
      if (y < hoehe) kanten[`${x},${y},N`] = wirk;
    }
  }
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x <= breite; x++) {
      const z = r[2 * y + 1]![2 * x]!;
      const art = KANTEN_ZEICHEN[z] ?? fehler(`unbekanntes Kantenzeichen "${z}" bei Zeile ${2 * y + 1}, Spalte ${2 * x}`);
      if ((x === 0 || x === breite) && art !== "wand" && art !== "tor") fehler(`Rand offen bei Zeile ${2 * y + 1}, Spalte ${2 * x}`);
      const wirk = art === "offen" && (!offenZu(x - 1, y) || !offenZu(x, y)) ? "wand" : art;
      if (x > 0) kanten[`${x - 1},${y},O`] = wirk;
      if (x < breite) kanten[`${x},${y},W`] = wirk;
    }
  }

  const ereignisse: Record<string, Ereignis[]> = {};
  for (const [schl, liste] of Object.entries(def.ereignisse)) {
    const k = KOORDINATE.exec(schl);
    let zelle: { x: number; y: number };
    if (k) {
      zelle = { x: Number(k[1]), y: Number(k[2]) };
      if (zelle.x >= breite || zelle.y >= hoehe) fehler(`Ereignis-Zelle ${schl} außerhalb`);
    } else {
      zelle = marken[schl] ?? fehler(`Ereignis-Marke "${schl}" fehlt im Raster`);
    }
    const z = zellSchluessel(zelle.x, zelle.y);
    ereignisse[z] = [...(ereignisse[z] ?? []), ...liste];
  }

  return { def, breite, hoehe, begehbar, dunkel, marken, ereignisse, kanten };
}

/** Statische Kantenart laut Raster. Außerhalb der Karte → "wand". */
export function kante(k: Karte, x: number, y: number, seite: Richtung): WandArt {
  return k.kanten[`${x},${y},${seite}`] ?? "wand";
}

/**
 * Kante mit Spielzustand: Flags `offen:<karte>:<x>,<y>,<seite>` (aufgeschlossen/geknackt/Zauber „Öffnen“),
 * `geheim:<karte>:<x>,<y>,<seite>` (gefunden → wie Tür), Tor-Flags aus `hebel`. Flag-Namen erzeugt `kantenFlag()`.
 */
export function kanteAktuell(s: Spielstand, k: Karte, x: number, y: number, seite: Richtung): WandArt {
  const art = kante(k, x, y, seite);
  const flag = (a: "offen" | "geheim" | "tor") => s.flags.includes(kantenFlag(a, k.def.id, x, y, seite));
  if (art === "verschlossen") return flag("offen") ? "tuer" : "verschlossen";
  if (art === "geheim") return flag("geheim") ? "tuer" : "geheim";
  if (art === "tor") return flag("tor") && !istRandTor(k, x, y, seite) ? "offen" : "tor";
  return art;
}

/** V72: Tor im Kartenrand (Stadtausgang) – führt aus der Karte hinaus, bleibt immer zu. */
export function istRandTor(k: Karte, x: number, y: number, seite: Richtung): boolean {
  const n = schritt(x, y, seite);
  return kante(k, x, y, seite) === "tor" && !imFeld(k, n.x, n.y);
}

/**
 * Normierter Flag-Name je Kante (beide Seiten einer Kante → gleicher Name).
 * Format `<art>:<karte>:<x>,<y>,<N|W>`: Süd- und Ostkanten werden auf die Nachbarzelle umgerechnet.
 */
export function kantenFlag(art: "offen" | "geheim" | "tor", karte: string, x: number, y: number, seite: Richtung): string {
  if (seite === "S") return `${art}:${karte}:${x},${y + 1},N`;
  if (seite === "O") return `${art}:${karte}:${x + 1},${y},W`;
  return `${art}:${karte}:${x},${y},${seite}`;
}

export function schritt(x: number, y: number, r: Richtung): { x: number; y: number } {
  return r === "N" ? { x, y: y - 1 } : r === "S" ? { x, y: y + 1 } : r === "O" ? { x: x + 1, y } : { x: x - 1, y };
}
