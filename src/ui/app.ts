import type { Einstellungen, HeldId, Spielstand } from "../typen";
import { ladeEinstellungen, speichereEinstellungen, speichereSpiel, type Ablage } from "../engine/speicher";
import { STANDARD_NAMEN } from "../regeln/helden";
import { ton } from "../ton/ton";
import { ladeSilben, silbenText, type Silbenzerleger } from "./silben";
import { zeigeElternMenue } from "./eltern/elternmenue";
import { zeigeStart } from "./start/start";
import "./app.css";

/** Render-Funktion eines Bildschirms; Rückgabe = Aufräumen beim Wechsel (Timer, Listener, Vorlesen stoppen …). */
export type Render = (el: HTMLElement) => (() => void) | void;

const HALTEN_MS = 3000;

/**
 * App-Hülle: Leiste (Start-Knopf, Titel, Zahnrad) + Inhaltsbereich.
 * Bildschirme rendern über `zeige()` in `inhalt`; Dialoge legen sich mit `dialog()` darüber.
 */
export class App {
  readonly leiste: HTMLElement;
  readonly inhalt: HTMLElement;
  private readonly titelEl: HTMLElement;
  private readonly startKnopf: HTMLButtonElement;
  spiel: Spielstand | null = null;
  einstellungen: Einstellungen;
  /** Silbenzerleger, solange Silbenfarben an sind (V44); null = aus oder noch nicht geladen */
  silben: Silbenzerleger | null = null;
  /** Namen beim neuen Spiel, bevor `spiel` existiert (Intro läuft vor `neuesSpiel`) */
  vorlaeufigeNamen: Partial<Record<HeldId, string>> = {};
  private aufraeumen: (() => void) | null = null;
  private dialoge: (() => void)[] = [];
  private imSpiel = false;

  constructor(
    readonly wurzel: HTMLElement,
    readonly ablage: Ablage,
    /** false → localStorage gesperrt, Spielstand nur im RAM (V13) */
    readonly ablageOk: boolean,
  ) {
    this.einstellungen = ladeEinstellungen(ablage);
    wurzel.classList.add("app");
    this.leiste = document.createElement("header");
    this.leiste.className = "leiste";
    this.startKnopf = document.createElement("button");
    this.startKnopf.className = "leiste-knopf leiste-start";
    this.startKnopf.type = "button";
    this.startKnopf.innerHTML = `<span aria-hidden="true">⌂</span><span class="leiste-wort">Start</span>`;
    this.startKnopf.addEventListener("click", () => this.nachHause());
    this.titelEl = document.createElement("div");
    this.titelEl.className = "leiste-titel";
    this.leiste.append(this.startKnopf, this.titelEl, this.zahnrad());
    this.inhalt = document.createElement("main");
    this.inhalt.className = "inhalt";
    wurzel.append(this.leiste, this.inhalt);

    // Ton erst nach Nutzer-Geste (V39)
    window.addEventListener("pointerdown", () => ton.freigeben(), { capture: true });
    // Android-Zurück → Startseite statt App schließen (V27)
    window.addEventListener("popstate", () => {
      if (this.imSpiel) {
        this.imSpiel = false;
        this.nachHause();
      }
    });
    // Spielzeit zählen, solange sichtbar und ein Spiel läuft
    window.setInterval(() => {
      if (this.spiel && document.visibilityState === "visible") this.spiel.statistik.spielzeitSek++;
    }, 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.speichern();
    });
    this.einstellungenAnwenden();
  }

  async start(): Promise<void> {
    await this.silbenLaden();
    zeigeStart(this);
  }

  /** Lesetext als DOM: Heldennamen eingesetzt (V56), mit Silbenfarben, wenn eingeschaltet (V44). */
  lesetext(text: string): DocumentFragment {
    return silbenText(this.namen(text), this.silben);
  }

  /** Platzhalter {torvik} {lysa} {hagen} {mira} → aktuelle Heldennamen (V56). Auch für Vorlesen benutzen. */
  namen(text: string): string {
    return text.replace(/\{(torvik|lysa|hagen|mira)\}/g, (_, id: HeldId) => this.heldName(id));
  }

  heldName(id: HeldId): string {
    return this.spiel?.gruppe.find((h) => h.id === id)?.name ?? this.vorlaeufigeNamen[id] ?? STANDARD_NAMEN[id];
  }

  private async silbenLaden(): Promise<void> {
    this.silben = this.einstellungen.silbenFarben ? await ladeSilben() : null;
  }

  /**
   * Zeigt einen Bildschirm. `start: true` nur für den Startbildschirm (blendet den Start-Knopf aus).
   * Alle anderen Bildschirme legen beim ersten Mal einen History-Eintrag an, damit Android-Zurück zur Startseite führt.
   */
  zeige(titel: string, render: Render, opt: { start?: boolean } = {}): void {
    this.schliesseDialoge();
    this.aufraeumen?.();
    this.aufraeumen = null;
    this.inhalt.replaceChildren();
    this.inhalt.scrollTop = 0;
    this.setzeTitel(titel);
    this.startKnopf.hidden = !!opt.start;
    if (!opt.start && !this.imSpiel) {
      history.pushState({ imSpiel: true }, "");
      this.imSpiel = true;
    }
    const el = document.createElement("div");
    el.className = "bildschirm";
    this.inhalt.append(el);
    this.aufraeumen = render(el) ?? null;
  }

  get dialogOffen(): boolean {
    return this.dialoge.length > 0;
  }

  setzeTitel(titel: string): void {
    this.titelEl.textContent = titel;
  }

  /** Modales Fenster über dem Inhalt (Leiste bleibt bedienbar). Gibt `schliessen` zurück. */
  dialog(render: (el: HTMLElement, schliessen: () => void) => (() => void) | void): () => void {
    const huelle = document.createElement("div");
    huelle.className = "dialog-huelle";
    const el = document.createElement("div");
    el.className = "dialog";
    huelle.append(el);
    this.inhalt.append(huelle);
    let aufr: (() => void) | void;
    let offen = true;
    const schliessen = () => {
      if (!offen) return;
      offen = false;
      aufr?.();
      huelle.remove();
      this.dialoge = this.dialoge.filter((d) => d !== schliessen);
    };
    this.dialoge.push(schliessen);
    aufr = render(el, schliessen);
    return schliessen;
  }

  private schliesseDialoge(): void {
    for (const d of [...this.dialoge]) d();
  }

  /** Autosave (V11). Ohne Spiel: nichts. */
  speichern(): void {
    if (this.spiel) speichereSpiel(this.ablage, this.spiel);
  }

  /** Nach Änderung von `einstellungen` aufrufen: speichert und wendet an (Silbenfarben wirken ab dem nächsten Bildschirm/Text). */
  einstellungenGeaendert(): void {
    speichereEinstellungen(this.ablage, this.einstellungen);
    this.einstellungenAnwenden();
    void this.silbenLaden();
  }

  nachHause(): void {
    this.speichern();
    if (this.imSpiel && history.state?.imSpiel) {
      this.imSpiel = false;
      history.back();
    }
    zeigeStart(this);
  }

  private einstellungenAnwenden(): void {
    const e = this.einstellungen;
    document.documentElement.dataset.schrift = e.schriftGroesse;
    document.documentElement.dataset.effekte = e.effekte;
    // V45: Vorlesen aus → alle `.vorlesen-knopf` ausgeblendet (CSS in geschichte.css)
    document.documentElement.dataset.vorlesen = e.vorlesen ? "an" : "aus";
    ton.setze({ an: e.ton, lautstaerke: e.lautstaerke, musik: e.musik });
  }

  /** Zahnrad: 3 s gedrückt halten → Eltern-Menü; kurzes Tippen → Hinweis. */
  private zahnrad(): HTMLButtonElement {
    const k = document.createElement("button");
    k.type = "button";
    k.className = "leiste-knopf leiste-zahnrad";
    k.setAttribute("aria-label", "Einstellungen für Eltern (3 Sekunden halten)");
    // eigenes SVG statt „⚙“: das Zeichen kommt aus einer Ersatzschrift und sitzt dort nicht mittig
    const zaehne = Array.from({ length: 8 }, (_, i) => `<rect x="10" y="1.5" width="4" height="5" rx="1" transform="rotate(${i * 45} 12 12)"/>`).join("");
    k.innerHTML =
      `<span class="zahnrad-fuellung"></span>` +
      `<svg class="zahnrad-bild" viewBox="0 0 24 24" aria-hidden="true">` +
      `<mask id="zahnrad-loch"><rect width="24" height="24" fill="#fff"/><circle cx="12" cy="12" r="3.2" fill="#000"/></mask>` +
      `<g fill="currentColor" mask="url(#zahnrad-loch)">${zaehne}<circle cx="12" cy="12" r="7.5"/></g></svg>`;
    let timer = 0;
    let ausgeloest = false;
    const abbrechen = () => {
      window.clearTimeout(timer);
      k.classList.remove("haelt");
    };
    k.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      ausgeloest = false;
      k.classList.add("haelt");
      timer = window.setTimeout(() => {
        ausgeloest = true;
        k.classList.remove("haelt");
        zeigeElternMenue(this);
      }, HALTEN_MS);
    });
    for (const t of ["pointerup", "pointerleave", "pointercancel"] as const) {
      k.addEventListener(t, () => {
        const warKurz = k.classList.contains("haelt") && !ausgeloest && t === "pointerup";
        abbrechen();
        if (warKurz) this.hinweis("Für Eltern: Zahnrad 3 Sekunden halten.");
      });
    }
    k.addEventListener("contextmenu", (ev) => ev.preventDefault());
    return k;
  }

  /** Kurzer Hinweis-Toast unter der Leiste. */
  hinweis(text: string, ms = 2500): void {
    const h = document.createElement("div");
    h.className = "toast";
    h.textContent = text;
    this.wurzel.append(h);
    window.setTimeout(() => h.remove(), ms);
  }
}
