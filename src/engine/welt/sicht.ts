import type { Karte, SichtWand, SichtZelle, Sichtfeld, Spielstand, WandArt } from "../../typen";
import { istBegehbar, kanteAktuell, linksVon, rechtsVon, schritt } from "./karte";

/** Wie die Ansicht eine Kante zeichnet: verschlossene Tür sieht aus wie Tür, ungefundene Geheimtür wie Wand. */
const SICHT: Record<WandArt, SichtWand> = {
  offen: "offen",
  wand: "wand",
  tuer: "tuer",
  verschlossen: "tuer",
  geheim: "wand",
  tor: "tor",
};

export const MAX_TIEFE = 3;
/** Dunkelzone ohne Licht → nur Tiefe 0–1 sichtbar */
export const DUNKEL_TIEFE = 1;

/** Welt-Zelle zu (tiefe, versatz) relativ zur Gruppe; versatz > 0 = rechts. */
function zelleRelativ(s: Spielstand, tiefe: number, versatz: number): { x: number; y: number } {
  const { x, y, blick } = s.pos;
  let p = { x, y };
  for (let i = 0; i < tiefe; i++) p = schritt(p.x, p.y, blick);
  const seite = versatz > 0 ? rechtsVon(blick) : linksVon(blick);
  for (let i = 0; i < Math.abs(versatz); i++) p = schritt(p.x, p.y, seite);
  return p;
}

/** Dunkel & kein Licht-Zauber aktiv (Zelle der Gruppe zählt). */
export function istDunkel(s: Spielstand, k: Karte): boolean {
  return s.licht <= 0 && !!k.dunkel[s.pos.y * k.breite + s.pos.x];
}

/** Sichtfeld für die Ansicht: Tiefe 0–3 × Spalte −2..+2 relativ zu Position & Blick. */
export function sichtfeld(s: Spielstand, k: Karte): Sichtfeld {
  const blick = s.pos.blick;
  const zellen: SichtZelle[][] = [];
  for (let t = 0; t <= MAX_TIEFE; t++) {
    const reihe: SichtZelle[] = [];
    for (let v = -2; v <= 2; v++) {
      const { x, y } = zelleRelativ(s, t, v);
      if (!istBegehbar(k, x, y)) {
        reihe.push({ begehbar: false, vorne: "wand", links: "wand", rechts: "wand" });
        continue;
      }
      reihe.push({
        begehbar: true,
        vorne: SICHT[kanteAktuell(s, k, x, y, blick)],
        links: SICHT[kanteAktuell(s, k, x, y, linksVon(blick))],
        rechts: SICHT[kanteAktuell(s, k, x, y, rechtsVon(blick))],
      });
    }
    zellen.push(reihe);
  }
  return { satz: k.def.satz, zellen, dunkel: istDunkel(s, k) };
}

function markiere(s: Spielstand, k: Karte, x: number, y: number): void {
  const alt = s.gesehen[k.def.id] ?? "0".repeat(k.breite * k.hoehe);
  const i = y * k.breite + x;
  if (alt[i] === "1") return;
  s.gesehen[k.def.id] = alt.slice(0, i) + "1" + alt.slice(i + 1);
}

export function istGesehen(s: Spielstand, k: Karte, x: number, y: number): boolean {
  return s.gesehen[k.def.id]?.[y * k.breite + x] === "1";
}

/**
 * Automap: alle Zellen im Sichtfeld mit freier Sichtlinie als gesehen markieren (V10).
 * Sichtlinie = von der Gruppe aus nur vorwärts oder seitlich nach außen durch offene Kanten
 * (Wände, geschlossene Türen, Tore und Geheimtüren verdecken), Tiefe 0–3, dunkel nur Tiefe 0–1.
 * Sichtkegel: Spalte |v| ≤ Tiefe + 1 (neben der Gruppe nur die direkten Nachbarn), höchstens ±2.
 */
export function markiereGesehen(s: Spielstand, k: Karte): void {
  const blick = s.pos.blick;
  const links = linksVon(blick);
  const rechts = rechtsVon(blick);
  const maxTiefe = istDunkel(s, k) ? DUNKEL_TIEFE : MAX_TIEFE;
  const offen: { x: number; y: number; t: number; v: number }[] = [{ x: s.pos.x, y: s.pos.y, t: 0, v: 0 }];
  const besucht = new Set<string>();
  while (offen.length) {
    const c = offen.pop()!;
    const schl = `${c.t},${c.v}`;
    if (besucht.has(schl)) continue;
    besucht.add(schl);
    markiere(s, k, c.x, c.y);
    const weiter = (r: typeof blick, t: number, v: number) => {
      const n = schritt(c.x, c.y, r);
      if (kanteAktuell(s, k, c.x, c.y, r) === "offen" && istBegehbar(k, n.x, n.y)) offen.push({ ...n, t, v });
    };
    if (c.t < maxTiefe) weiter(blick, c.t + 1, c.v);
    const breite = Math.min(2, c.t + 1);
    if (c.v <= 0 && c.v > -breite) weiter(links, c.t, c.v - 1);
    if (c.v >= 0 && c.v < breite) weiter(rechts, c.t, c.v + 1);
  }
}
