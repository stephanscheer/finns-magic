import type { HeldZustand } from "../typen";
import { maxLp, maxZp } from "../regeln/formeln";
import { trainingsStand } from "../engine/stadt";
import type { App } from "./app";
import { zeigeErkundung } from "./erkundung/erkundung";
import { zeigeHeldBogen } from "./held/heldbogen";
import "./portraets.css";

export type PortraetLeiste = {
  el: HTMLElement;
  /** LP/ZP/Zustände neu zeichnen */
  aktualisiere(): void;
  /** Held hervorheben (Kampf: wer ist dran); null = keiner */
  setzeAktiv(index: number | null): void;
  /** Rechteck eines Porträts (für Effekte, z. B. Monster trifft Held) */
  rechteck(index: number): DOMRect;
};

const ZUSTAND: Record<HeldZustand, { symbol: string; name: string }> = {
  vergiftet: { symbol: "🤢", name: "vergiftet" },
  schlaeft: { symbol: "💤", name: "schläft" },
  bewusstlos: { symbol: "K.O.", name: "bewusstlos" },
  tot: { symbol: "💀", name: "tot" },
};

function balken(art: "lp" | "zp"): { el: HTMLElement; fuellung: HTMLElement; zahl: HTMLElement } {
  const el = document.createElement("div");
  el.className = `portraet-balken ${art}`;
  const fuellung = document.createElement("div");
  fuellung.className = "portraet-fuellung";
  const zahl = document.createElement("span");
  zahl.className = "portraet-zahl";
  el.append(fuellung, zahl);
  return { el, fuellung, zahl };
}

/** 4 Porträts mit LP/ZP-Balken & Zustand. Antippen → beiAntippen (Standard: Held-Bogen). */
export function portraetLeiste(app: App, opt: { beiAntippen?: (index: number) => void } = {}): PortraetLeiste {
  const s = app.spiel!;
  const beiAntippen = opt.beiAntippen ?? ((i: number) => zeigeHeldBogen(app, i, () => zeigeErkundung(app)));
  const el = document.createElement("div");
  el.className = "portraets";

  const karten = s.gruppe.map((h, i) => {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "portraet";
    knopf.addEventListener("click", () => beiAntippen(i));

    const bild = document.createElement("div");
    bild.className = "portraet-bild";
    const initiale = document.createElement("span");
    initiale.className = "portraet-initiale";
    initiale.textContent = h.name.charAt(0);
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.addEventListener("load", () => bild.classList.add("geladen"));
    img.src = `img/portraet-${h.id}.webp`;
    const zustaende = document.createElement("span");
    zustaende.className = "portraet-zustaende";
    const ko = document.createElement("span");
    ko.className = "portraet-ko";
    ko.setAttribute("aria-hidden", "true");
    // V144: genug Erfahrung → Stern (Stephan: „wenn ich trainieren kann, ein Stern am Char“)
    const stern = document.createElement("span");
    stern.className = "portraet-stern";
    stern.textContent = "★";
    stern.title = "Kann in der Trainingshalle stärker werden";
    stern.setAttribute("aria-hidden", "true");
    bild.append(initiale, img, zustaende, ko, stern);

    const name = document.createElement("span");
    name.className = "portraet-name";
    name.textContent = h.name;
    const lp = balken("lp");
    const zp = balken("zp");
    knopf.append(bild, name, lp.el, zp.el);
    el.append(knopf);
    return { knopf, zustaende, ko, stern, lp, zp };
  });

  const aktualisiere = () => {
    s.gruppe.forEach((h, i) => {
      const k = karten[i]!;
      const ml = maxLp(h);
      const mz = maxZp(h);
      // Kinder sehen keine negativen LP: bewusstlos/tot zeigt 0 und das K.O.-Symbol
      const lp = Math.max(0, h.lp);
      k.lp.fuellung.style.width = `${Math.min(1, lp / ml) * 100}%`;
      k.lp.zahl.textContent = `${lp}/${ml}`;
      k.zp.el.hidden = mz <= 0;
      k.zp.fuellung.style.width = `${mz > 0 ? Math.max(0, Math.min(1, h.zp / mz)) * 100 : 0}%`;
      k.zp.zahl.textContent = `${h.zp}/${mz}`;
      const tot = h.zustaende.includes("tot");
      const ausser = tot || h.zustaende.includes("bewusstlos");
      // tot → 💀 groß über dem Bild, bewusstlos → Badge „K.O.“; übrige Zustände (💤, Gift) klein in der Ecke
      k.ko.textContent = tot ? ZUSTAND.tot.symbol : ausser ? ZUSTAND.bewusstlos.symbol : "";
      k.ko.classList.toggle("badge", ausser && !tot);
      k.zustaende.textContent = h.zustaende
        .filter((z) => z !== "tot" && z !== "bewusstlos")
        .map((z) => ZUSTAND[z].symbol)
        .join("");
      const zustandText = h.zustaende.map((z) => ZUSTAND[z].name).join(", ");
      const training = !tot && trainingsStand(h).epFehlen === 0;
      k.stern.hidden = !training;
      k.knopf.classList.toggle("ausser", ausser);
      k.knopf.setAttribute(
        "aria-label",
        `${h.name}: ${lp} von ${ml} Lebenspunkten${mz > 0 ? `, ${h.zp} von ${mz} Zauberpunkten` : ""}${zustandText ? `, ${zustandText}` : ""}${training ? ", kann trainieren" : ""}`,
      );
    });
  };
  aktualisiere();

  return {
    el,
    aktualisiere,
    setzeAktiv(index) {
      karten.forEach((k, i) => k.knopf.classList.toggle("aktiv", i === index));
    },
    rechteck(index) {
      return karten[index]!.knopf.getBoundingClientRect();
    },
  };
}
