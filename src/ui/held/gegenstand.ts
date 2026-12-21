import type { Gegenstand, Held } from "../../typen";
import { anzahlVon, gegenstandWerte, passtZu, verbesserung, WERT_NAME, WERTE_REIHE, type GegenstandWerte } from "../../engine/gegenstaende";
import { symbol } from "../symbole";
import "./gegenstand.css";

/** Kleines DOM-Hilfsmittel für alle Bildschirme dieses Slices. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasse = "", text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function knopf(text: string, klasse: string, beiTipp: () => void): HTMLButtonElement {
  const k = el("button", `knopf ${klasse}`.trim(), text);
  k.type = "button";
  k.addEventListener("click", beiTipp);
  return k;
}

/** Bild-Status je Pfad: true = da, false = fehlt (nicht noch einmal laden). Spart wiederholte 404 beim Neuzeichnen. */
export const BILD_DA = new Map<string, boolean>();

/**
 * V67: Bild `src` über das SVG-Symbol legen; geladen → Klasse `mit-bild` (SVG ausgeblendet),
 * Ladefehler → still beim SVG bleiben. Merkt sich, welche Bilder fehlen.
 */
export function bildMitRueckfall(huelle: HTMLElement, src: string, klasse: string): void {
  if (BILD_DA.get(src) === false) return;
  const img = el("img", klasse);
  img.alt = "";
  img.decoding = "async";
  img.addEventListener("load", () => {
    BILD_DA.set(src, true);
    huelle.classList.add("mit-bild");
  });
  img.addEventListener("error", () => {
    BILD_DA.set(src, false);
    img.remove();
  });
  img.src = src;
  if (BILD_DA.get(src)) huelle.classList.add("mit-bild");
  huelle.append(img);
}

/** Icon-Kachel mit Rahmenfarbe nach Seltenheit; FLUX-Bild `img/gegenstand/<def>.webp`, sonst SVG (V67) */
export function iconEl(g: Gegenstand, gross = false): HTMLElement {
  const w = gegenstandWerte(g);
  const e = el("span", `gg-icon selten-${w.def.seltenheit}${gross ? " gross" : ""}`);
  e.innerHTML = symbol(w.def.icon);
  bildMitRueckfall(e, `img/gegenstand/${w.def.id}.webp`, "gg-bild");
  return e;
}

export function iconVon(id: "gold" | "edelstein"): HTMLElement {
  const e = el("span", "gg-icon");
  e.innerHTML = symbol(id);
  return e;
}

function plus(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** Kurze Werte-Zeile, z. B. „Schaden 3–9 · Kraft +2“ */
export function kurzWerte(g: Gegenstand): string {
  const w = gegenstandWerte(g);
  const teile: string[] = [];
  if (w.schaden) teile.push(`Schaden ${w.schaden[0]}–${w.schaden[1]}`);
  if (w.ruestung) teile.push(`Rüstung ${w.ruestung}`);
  for (const wert of WERTE_REIHE) {
    const n = w.boni[wert];
    if (n) teile.push(`${WERT_NAME[wert]} ${plus(n)}`);
  }
  if (w.def.zweihand) teile.push("beide Hände");
  if (!teile.length && w.def.beschreibung) teile.push(w.def.beschreibung);
  return teile.join(" · ");
}

/** Zeile im Listen-Stil: Icon, Name, Werte; optional roter Grund. */
export function gegenstandZeile(g: Gegenstand, h?: Held): HTMLElement {
  const zeile = el("div", "gg-zeile");
  const text = el("div", "gg-text");
  const name = el("div", "gg-name", gegenstandWerte(g).name);
  // V61: Stapel
  if (anzahlVon(g) > 1) name.append(el("span", "gg-anzahl", ` ×${anzahlVon(g)}`));
  // V60: Auftrags-Gegenstände tragen die 📜-Marke
  if (gegenstandWerte(g).def.art === "quest") name.append(el("span", "gg-auftrag", "📜 Auftrag"));
  text.append(name, el("div", "gg-werte", kurzWerte(g)));
  if (h) {
    const p = gegenstandWerte(g).def.platz ? passtZu(h, g) : { ok: true as const };
    if (!p.ok) text.append(el("div", "gg-grund", p.grund));
  }
  zeile.append(iconEl(g), text);
  return zeile;
}

/** Passt der Gegenstand zu diesem Helden? Ausrüstung: Klasse, Werte, Stufe; Rolle: Klasse (Schule). Sonst false. */
export function passtFuer(h: Held, g: Gegenstand): boolean {
  const def = gegenstandWerte(g).def;
  if (def.platz) return passtZu(h, g).ok;
  return def.art === "rolle" && def.klassen.includes(h.klasse);
}

/**
 * Kleine Porträt-Marken der Helden, denen der Gegenstand passt (Platzhalter: Anfangsbuchstabe).
 * Bei Ausrüstung je Held ein Badge mit der Verbesserung ggü. seinem jetzigen Stück (V51).
 */
export function heldMarken(gruppe: readonly Held[], g: Gegenstand): HTMLElement | null {
  const passend = gruppe.filter((h) => passtFuer(h, g));
  if (!passend.length) return null;
  const ausruestung = !!gegenstandWerte(g).def.platz;
  const box = el("span", "gg-marken");
  for (const h of passend) {
    const held = el("span", "gg-held");
    const m = el("span", "gg-marke", h.name[0]);
    const img = el("img");
    img.alt = "";
    img.src = `img/portraet-${h.id}.webp`;
    img.addEventListener("error", () => img.remove());
    m.append(img);
    held.append(m);
    held.title = h.name;
    if (ausruestung) held.append(badgeEl(verbesserung(h, g)));
    box.append(held);
  }
  return box;
}

export type VergleichZeile = { name: string; jetzt: string; neu: string; urteil: "besser" | "schlechter" | "gleich" };

function zahlen(w: GegenstandWerte | undefined): Map<string, { text: string; wert: number }> {
  const m = new Map<string, { text: string; wert: number }>();
  if (!w) return m;
  if (w.schaden) m.set("Schaden", { text: `${w.schaden[0]}–${w.schaden[1]}`, wert: (w.schaden[0] + w.schaden[1]) / 2 });
  if (w.ruestung) m.set("Rüstung", { text: String(w.ruestung), wert: w.ruestung });
  for (const wert of WERTE_REIHE) {
    const n = w.boni[wert];
    if (n) m.set(WERT_NAME[wert], { text: plus(n), wert: n });
  }
  return m;
}

/** Werte-Vergleich zum Gegenstand, der gerade auf demselben Platz liegt (grün besser / rot schlechter). */
export function vergleich(h: Held, g: Gegenstand): VergleichZeile[] {
  const platz = gegenstandWerte(g).def.platz;
  if (!platz) return [];
  const jetzt = h.ausruestung[platz];
  const a = zahlen(jetzt ? gegenstandWerte(jetzt) : undefined);
  const b = zahlen(gegenstandWerte(g));
  const namen = [...new Set([...b.keys(), ...a.keys()])];
  return namen.map((name) => {
    const x = a.get(name);
    const y = b.get(name);
    const d = (y?.wert ?? 0) - (x?.wert ?? 0);
    return { name, jetzt: x?.text ?? "–", neu: y?.text ?? "–", urteil: d > 0 ? "besser" : d < 0 ? "schlechter" : "gleich" };
  });
}

/** Badge „+n“ grün / „−n“ rot / „=“ grau (V51) */
export function badgeEl(n: number, gross = false): HTMLElement {
  const text = n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "=";
  return el("span", `gg-badge ${n > 0 ? "besser" : n < 0 ? "schlechter" : "gleich"}${gross ? " gross" : ""}`, text);
}

/** Werte-Vergleich als Tabelle „Wert: alt → neu“ (neu grün besser / rot schlechter). */
export function vergleichTabelle(h: Held, g: Gegenstand): HTMLElement | null {
  const zeilen = vergleich(h, g);
  if (!zeilen.length) return null;
  const t = el("table", "gg-vergleich");
  for (const z of zeilen) {
    const tr = el("tr");
    tr.append(el("td", "", z.name), el("td", "", z.jetzt), el("td", "gg-pfeil", "→"), el("td", z.urteil, z.neu));
    t.append(tr);
  }
  return t;
}
