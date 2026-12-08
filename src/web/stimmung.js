// stimmung.js – Erkennt aus dem Pegel-Verlauf und der Schlag-Dichte Höhepunkt und ruhige Stelle.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// PEGEL: k.laut (rohe Lautstärke aus klang.js, vor der Spitzen-Normierung); fehlt es, k.pegel.
// MESSGRÖSSEN
//   lang    gleitendes Mittel des Pegels (τ 20 s), die „übliche Lautstärke“ des Liedes; steht in der
//           Stille still und wird nach ANLAUF (12 s Musik seit der letzten Stille) auf kurz gesetzt
//   kurz    gleitendes Mittel des Pegels (τ 1.5 s)
//   dichte  Schlag-Einsätze in den letzten 4 s (Ringpuffer)
// KANDIDATEN
//   hoehepunkt  kurz > 1.3·lang, kurz > 0.35 und dichte ≥ 6
//   ruhig       kurz < 0.6·lang, (dichte ≥ 1 oder kurz > 0.06) und lang > 0.15   (Stille zählt nicht)
// In den ersten 12 s Musik nach einer Stille (und am Anfang) gibt es keine Kandidaten.
// Wechsel erst nach 3 s ununterbrochenem Kandidaten; zurück zu normal nach 2 s ohne Kandidat;
// ohne Musik (kurz < 0.06 und dichte 0) sofort normal, die Höhepunkt-Sperre fällt.
(function (wurzel) {
  "use strict";

  const STIMMUNGEN = ["normal", "hoehepunkt", "ruhig"];
  const TAU_LANG = 20, TAU_KURZ = 1.5, FENSTER = 4;
  const WECHSEL_ZEIT = 3, RUECK_ZEIT = 2;
  const ANLAUF = 12;   // so lange Musik seit der letzten Stille, bevor überhaupt ein Kandidat zählt
  const HOCH_MAX = 6;  // Höhepunkt dauert höchstens so lange, danach Sperre bis der Kandidat endet (langsames Crescendo)
  const PUFFER = 64; // reicht für > 16 Einsätze je Sekunde

  class Stimmung {
    constructor() {
      this.wert = "normal";
      this.lang = 0;
      this.kurz = 0;
      this.dichte = 0;
      this.bereit = false;
      this.kandidat = 0;       // 0 keiner, 1 hoehepunkt, 2 ruhig
      this.kandidatZeit = 0;   // Dauer des aktuellen Kandidaten
      this.keinerZeit = 0;     // Dauer ohne Kandidat
      this.hochZeit = 0;       // Dauer des laufenden Höhepunkts
      this.gesperrt = false;   // Höhepunkt nach HOCH_MAX gesperrt, bis der Kandidat endet
      this.musikZeit = 0;      // Dauer ununterbrochener Musik seit der letzten Stille
      this.zeit = 0;
      this.einsaetze = new Float64Array(PUFFER);
      this.anzahl = 0;
      this.kopf = 0;
    }

    schritt(dt, k, einsatz) {
      // Rohe Lautstärke (klang.js `laut`, vor der Spitzen-Normierung); ältere Quellen nur mit `pegel`.
      let pegel = k && (k.laut !== undefined ? k.laut : k.pegel);
      if (!(pegel >= 0) || pegel === Infinity) pegel = 0;
      if (!(dt > 0) || dt === Infinity) dt = 0;
      this.zeit += dt;
      if (!this.bereit) { this.lang = pegel; this.kurz = pegel; this.bereit = true; }
      this.kurz += (pegel - this.kurz) * (1 - Math.exp(-dt / TAU_KURZ));

      // Einsätze im Ringpuffer: alte Einträge vorn verwerfen, neuen hinten anhängen.
      if (einsatz) {
        if (this.anzahl === PUFFER) { this.kopf = (this.kopf + 1) % PUFFER; this.anzahl--; }
        this.einsaetze[(this.kopf + this.anzahl) % PUFFER] = this.zeit;
        this.anzahl++;
      }
      while (this.anzahl > 0 && this.zeit - this.einsaetze[this.kopf] > FENSTER) {
        this.kopf = (this.kopf + 1) % PUFFER;
        this.anzahl--;
      }
      this.dichte = this.anzahl;

      const kurz = this.kurz, dichte = this.dichte;
      if (kurz < 0.06 && dichte === 0) {
        // Stille: lang bleibt stehen, alles Laufende zurück, Anlauf beginnt von vorn.
        this.wert = "normal";
        this.kandidat = 0; this.kandidatZeit = 0; this.keinerZeit = 0; this.hochZeit = 0;
        this.gesperrt = false; this.musikZeit = 0;
        return this.wert;
      }
      // Anlauf: erst nach ANLAUF s Musik gilt kurz als eingeschwungen; dann setzt es lang.
      const vorher = this.musikZeit;
      this.musikZeit += dt;
      if (this.musikZeit >= ANLAUF && vorher < ANLAUF) this.lang = kurz;
      else if (vorher >= ANLAUF) this.lang += (pegel - this.lang) * (1 - Math.exp(-dt / TAU_LANG));
      const lang = this.lang;
      let kand = 0;
      if (this.musikZeit < ANLAUF) kand = 0;
      else if (kurz > 1.3 * lang && kurz > 0.35 && dichte >= 6) kand = 1;
      else if (kurz < 0.6 * lang && (dichte >= 1 || kurz > 0.06) && lang > 0.15) kand = 2;

      if (kand !== 1) this.gesperrt = false;
      else if (this.gesperrt) kand = 0;
      if (kand !== this.kandidat) { this.kandidat = kand; this.kandidatZeit = 0; }
      if (kand === 0) {
        this.keinerZeit += dt;
        if (this.keinerZeit >= RUECK_ZEIT) this.wert = "normal";
      } else {
        this.keinerZeit = 0;
        this.kandidatZeit += dt;
        if (this.kandidatZeit >= WECHSEL_ZEIT) this.wert = STIMMUNGEN[kand];
      }
      if (this.wert === "hoehepunkt") {
        this.hochZeit += dt;
        if (this.hochZeit >= HOCH_MAX) { this.wert = "normal"; this.gesperrt = true; this.kandidat = 0; this.kandidatZeit = 0; }
      } else this.hochZeit = 0;
      return this.wert;
    }
  }

  const API = { Stimmung, STIMMUNGEN };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
