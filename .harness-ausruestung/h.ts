import { App } from "../src/ui/app";
import { startHelden } from "../src/regeln/helden";
import { zeigeHeldBogen } from "../src/ui/held/heldbogen";
const m = new Map<string, string>([["finns-magic.settings.v1", JSON.stringify({ schriftGroesse: "normal", vorlesen: false, effekte: "voll", ton: false, lautstaerke: 0, tastenhilfe: false, silbenFarben: false })]]);
const app = new App(document.getElementById("app")!, { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, true);
const s: any = { v: 1, platz: 1, schwierigkeit: "normal", gruppe: startHelden(), rucksack: [{ def: "zweihaender" }, { def: "eisenhelm" }, { def: "kupferring", zusatz: "glueck" }, { def: "heiltrank" }], pos: { karte: "stadt", x: 1, y: 1, blick: "N" }, gold: 500, edelsteine: 3, proviant: 10, flags: [], gesehen: {}, rng: 77, licht: 0, gildeMitglied: false, statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 } };
app.spiel = s;
app.zeige("Test", () => zeigeHeldBogen(app, 2, () => {}));
