import type { Held, Meldung, Pos, Spielstand, ZauberDef } from "../typen";
import { ortVon } from "./welt/aussen";
import { beginneSchonzeit } from "./welt/ereignisse";
import { markiereGesehen } from "./welt/sicht";
import { LICHT_SCHRITTE, ZAUBER, ZAUBER_WIRKUNG } from "../daten/zauber";
import { kannHandeln, maxLp } from "../regeln/formeln";
import { SCHUL_NAME, zauberSchule } from "../regeln/klassen";
import { KARTEN, START } from "../welt";
import { wurf, type MitRng } from "./rng";
import { aktuelleKarte, setzeFlag } from "./spiel";
import { tuerEreignis } from "./welt/ereignisse";
import { kanteAktuell, kantenFlag } from "./welt/karte";

/** V147: ohne eigene Wahl zaubert beim Fernangriff der erste gelernte dieser Zauber */
const AUTO_FERNZAUBER = ["eispfeil", "funke", "sonnenstrahl"];

/** V147: Angriffszauber (trifft Monster, im Kampf) – nur solche lassen sich für den Fernangriff wählen */
export function istAngriffsZauber(z: ZauberDef): boolean {
  return z.einsatz !== "erkundung" && (z.ziel === "monster" || z.ziel === "alleMonster");
}

/** V147: welchen Zauber der Held beim Fernangriff der Gruppe wirkt (null = keinen) */
export function fernZauberVon(h: Held): string | null {
  if (h.fernZauber !== undefined) return h.fernZauber && h.zauber.includes(h.fernZauber) ? h.fernZauber : null;
  return AUTO_FERNZAUBER.find((z) => h.zauber.includes(z)) ?? null;
}

export type ZauberPruefung = { ok: true } | { ok: false; grund: string };

/** V18: Schule, Stufe, ZP, Edelsteine, Einsatz (kampf/erkundung) prüfen. */
export function kannZaubern(s: Spielstand, held: number, zauber: string, kontext: "kampf" | "erkundung"): ZauberPruefung {
  const h = s.gruppe[held];
  const def = ZAUBER[zauber];
  if (!h || !def) return { ok: false, grund: "Diesen Zauber gibt es nicht." };
  const schule = zauberSchule(h.klasse);
  if (!schule) return { ok: false, grund: `${h.name} kann nicht zaubern.` };
  if (schule !== def.schule) return { ok: false, grund: `${h.name} kennt keine ${SCHUL_NAME[def.schule]} Magie.` };
  if (!h.zauber.includes(zauber)) return { ok: false, grund: `${h.name} kennt diesen Zauber nicht.` };
  if (h.stufe < def.stufe) return { ok: false, grund: `Stufe ${def.stufe} nötig.` };
  if (!kannHandeln(h)) return { ok: false, grund: `${h.name} kann gerade nicht zaubern.` };
  if (def.einsatz !== "beide" && def.einsatz !== kontext) {
    return { ok: false, grund: def.einsatz === "kampf" ? "Nur im Kampf." : "Nicht im Kampf." };
  }
  if (h.zp < def.zp) return { ok: false, grund: `Zu wenig Zauberpunkte. ${def.zp} nötig.` };
  if (def.effekt === "heimweg" && !heimwegZiel(s)) return { ok: false, grund: "Ihr wart noch an keinem anderen Ort." };
  const steine = def.edelsteine ?? 0;
  if (s.edelsteine < steine) return { ok: false, grund: steine === 1 ? "1 Edelstein nötig." : `${steine} Edelsteine nötig.` };
  return { ok: true };
}

/**
 * V88: Ziel von „Heimweg“: im Dungeon → Stadt; in der Stadt → gemerkter Ort (sonst null).
 * `frage` für die Nachfrage vor dem Zaubern, `ankunft` danach.
 */
export function heimwegZiel(s: Spielstand): { pos: Pos; frage: string; ankunft: string } | null {
  if (s.pos.karte !== START.karte) {
    const stadt = KARTEN[START.karte]!.name;
    return { pos: { ...START }, frage: `Heimweg bringt euch nach ${stadt}. Wollt ihr dorthin?`, ankunft: `Ihr seid in ${stadt}!` };
  }
  const r = s.rueckweg;
  if (!r || !KARTEN[r.karte]) return null;
  const o = ortVon(r.karte, r.x, r.y);
  const ort = `${o.name}, Feld ${o.feld}`;
  return { pos: { ...r }, frage: `Heimweg bringt euch zurück: ${ort}. Wollt ihr dorthin?`, ankunft: `Ihr seid wieder da: ${ort}.` };
}

/** Zieht ZP & Edelsteine ab (nach erfolgreicher Prüfung). */
export function zahleZauber(s: Spielstand, held: number, def: ZauberDef): void {
  s.gruppe[held]!.zp -= def.zp;
  s.edelsteine -= def.edelsteine ?? 0;
}

/** Ist der Ziel-Held für einen Helden-Zauber sinnvoll? null = ok, sonst Grund. */
export function zielGrund(s: Spielstand, def: ZauberDef, zielHeld: number | undefined): string | null {
  if (def.ziel !== "held") return null;
  const z = zielHeld === undefined ? undefined : s.gruppe[zielHeld];
  if (!z) return "Wähle einen Helden.";
  const tot = z.zustaende.includes("tot");
  if (def.effekt === "erwecken") return tot ? null : `${z.name} lebt doch.`;
  if (tot) return `${z.name} ist tot. Nur Erwecken hilft.`;
  if (def.effekt === "entgiften" && !z.zustaende.includes("vergiftet")) return `${z.name} ist nicht vergiftet.`;
  return null;
}

/** Heilt bis maxLp; LP > 0 → nicht mehr bewusstlos. Tote heilt das nicht. Gibt geheilte LP zurück. */
export function heileHeld(h: Held, lp: number): number {
  if (h.zustaende.includes("tot")) return 0;
  const vorher = h.lp;
  h.lp = Math.min(maxLp(h), h.lp + lp);
  if (h.lp > 0) entferneZustand(h, "bewusstlos");
  return Math.max(0, h.lp - vorher);
}

export function entferneZustand(h: Held, z: Held["zustaende"][number]): void {
  h.zustaende = h.zustaende.filter((x) => x !== z);
}

function gibBonus(h: Held, b: Held["boni"][number]): void {
  const alt = h.boni.find((x) => x.wert === b.wert && x.bonus === b.bonus);
  if (alt) alt.schritte = Math.max(alt.schritte, b.schritte);
  else h.boni.push({ ...b });
}

/** Wirkung eines Helden-Zaubers auf einen Helden: Text + geheilte LP (für Anzeige). */
export type HeldWirkung = { text: string; held: number | null; lp?: number };

/**
 * Helden-Zauber wirken (Heilen, Segen, Schutzschild, Entgiften, Aufwecken, Gruppenheilung, Erwecken).
 * Kosten zieht der Aufrufer ab; `z` ist die Zufallsquelle (Kampf oder Spielstand).
 */
export function wirkeAufHelden(z: MitRng, s: Spielstand, caster: number, def: ZauberDef, zielHeld?: number): HeldWirkung[] {
  const c = s.gruppe[caster]!;
  const w = ZAUBER_WIRKUNG[def.id] ?? {};
  const ziele = def.ziel === "held" ? [zielHeld!] : s.gruppe.map((_, i) => i);
  const aus: HeldWirkung[] = [];
  switch (def.effekt) {
    case "heilung": {
      const [min, max] = w.heilung!;
      for (const i of ziele) {
        const h = s.gruppe[i]!;
        if (h.zustaende.includes("tot")) continue;
        const lp = heileHeld(h, wurf(z, min, max) + c.stufe);
        aus.push({ text: `${h.name} bekommt ${lp} Lebenspunkte.`, held: i, lp });
      }
      break;
    }
    case "segen":
    case "schild": {
      for (const h of s.gruppe) if (!h.zustaende.includes("tot")) gibBonus(h, w.bonus!);
      aus.push({ text: def.effekt === "segen" ? "Die Gruppe ist gesegnet." : "Ein Schild schützt die Gruppe.", held: null });
      break;
    }
    case "entgiften": {
      const h = s.gruppe[zielHeld!]!;
      entferneZustand(h, "vergiftet");
      aus.push({ text: `Das Gift ist weg. ${h.name} geht es besser.`, held: zielHeld! });
      break;
    }
    case "aufwecken": {
      for (const i of ziele) {
        const h = s.gruppe[i]!;
        if (h.zustaende.includes("tot")) continue;
        const schlief = h.zustaende.includes("schlaeft");
        const bewusstlos = h.zustaende.includes("bewusstlos");
        if (!schlief && !bewusstlos) continue;
        entferneZustand(h, "schlaeft");
        if (bewusstlos) heileHeld(h, 1 - h.lp);
        aus.push({ text: `${h.name} ist wieder wach.`, held: i });
      }
      if (aus.length === 0) aus.push({ text: "Alle sind schon wach.", held: null });
      break;
    }
    case "erwecken": {
      const h = s.gruppe[zielHeld!]!;
      h.zustaende = [];
      h.lp = 1;
      aus.push({ text: `${h.name} lebt wieder!`, held: zielHeld! });
      break;
    }
    default:
      throw new Error(`kein Helden-Zauber: ${def.id}`);
  }
  return aus;
}

/** Erkundungs-Zauber wirken (licht, oeffnen → Tür vor der Gruppe, heimweg, heilung …). Zieht Kosten ab. */
export function wirkeZauberErkundung(s: Spielstand, held: number, zauber: string, zielHeld?: number): Meldung[] {
  const p = kannZaubern(s, held, zauber, "erkundung");
  if (!p.ok) return [{ text: p.grund, ton: "falsch" }];
  const def = ZAUBER[zauber]!;
  const ton = `zauber-${def.effekt}` as const;
  const grund = zielGrund(s, def, zielHeld);
  if (grund) return [{ text: grund, ton: "falsch" }];

  switch (def.effekt) {
    case "licht":
      zahleZauber(s, held, def);
      s.licht = Math.max(s.licht, LICHT_SCHRITTE);
      return [{ text: "Ein helles Licht leuchtet auf.", ton }];
    case "oeffnen": {
      const k = aktuelleKarte(s);
      const { x, y, blick } = s.pos;
      if (kanteAktuell(s, k, x, y, blick) !== "verschlossen") return [{ text: "Vor euch ist keine verschlossene Tür.", ton: "falsch" }];
      const tuer = tuerEreignis(s, k, x, y, blick)?.e;
      if (tuer?.art === "tuer" && tuer.schloss === undefined) return [{ text: "Diese Tür braucht einen Schlüssel.", ton: "falsch" }];
      zahleZauber(s, held, def);
      setzeFlag(s, kantenFlag("offen", k.def.id, x, y, blick));
      return [{ text: "Klick! Die Tür ist offen.", ton }];
    }
    case "heimweg": {
      // V88: aus dem Dungeon in die Stadt (Ort merken), aus der Stadt zurück dorthin
      const ziel = heimwegZiel(s)!;
      zahleZauber(s, held, def);
      if (s.pos.karte === START.karte) delete s.rueckweg;
      else s.rueckweg = { ...s.pos };
      s.pos = { ...ziel.pos };
      markiereGesehen(s, aktuelleKarte(s));
      beginneSchonzeit(s);
      return [{ text: `Ein Wirbel aus Licht. ${ziel.ankunft}`, ton }];
    }
    default: {
      zahleZauber(s, held, def);
      const m: Meldung[] = wirkeAufHelden(s, s, held, def, zielHeld).map((w) => ({ text: w.text }));
      m[0]!.ton = def.effekt === "heilung" ? "heilen" : ton;
      return m;
    }
  }
}
