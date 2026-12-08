// regie.js – liest den Ablauf eines Techno-Tracks und gibt den Tieren Zeichen.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Regie(); regie.schritt(dt, k, takt) → regie.z (immer dasselbe Objekt)
//   k    Ausgabe von Dynamik.schritt (gebraucht: tiefSchlag, stille)
//   takt { taktAn, schlaege, bpm, xMax }   Takt aus dem Verhalten, xMax = halbe Breite der Welt
//   z    { abschnitt, rueckkehr, schnell, spannung, wild, blitz, welleX, zeit }
//
// abschnitt  "groove"  es läuft (auch am leisen Anfang, bevor je ein Kick kam)
//            "aufbau"  es klingt, vorher war Groove (≥ 4 tiefe Einsätze in den 8 s bis zum letzten Einsatz),
//                      und seit 2 Takten (8 Schläge; ohne BPM 4 s) kam kein tiefer Einsatz. Höchstens 32 s.
//            "stille"  seit über 4 s still
// rueckkehr  genau einen Schritt lang wahr: der erste tiefe Einsatz nach mindestens 2 s Aufbau (der Bass ist zurück)
// spannung   steigt in 8 s Aufbau linear auf 1 (sonst 0)
// wild       springt bei der Rückkehr auf 1 und fällt in 8 s linear auf 0
// blitz      springt bei der Rückkehr auf 1 und klingt mit τ 0.4 s ab
// schnell    wahr ab 128 BPM, falsch ab 122 BPM (dazwischen bleibt es, wie es war)
// welleX     im Groove mit Takt: alle 32 Schläge läuft auf der Eins eine Welle in 8 Schlägen von −xMax nach +xMax
//            (x der Wellenfront); sonst NaN
//
// sammelpunkt(x, monitore, aus) → aus   Treffpunkt im Aufbau: Mitte des Monitors, in dem x liegt (y 1.5, z 0.5);
//            außerhalb aller Monitore der nächste, ohne Monitore die Mitte der Welt.
// lenke(bew, id, regie, punkt, opt) → boolean   Im Aufbau zieht das Tier `id` auf einen Ring um `punkt`, der mit
//            der Spannung von opt.ring auf ein Drittel schrumpft (Verhalten "ablauf" des Bewegungskerns); bei der
//            Rückkehr ein Stoß vom Punkt weg (vor allem zur Seite, etwas nach oben, nie nach unten). Wahr, solange Aufbau ist: dann gehört "ablauf" der Regie.
//            opt = { gewicht = 2, stoss = 3, ring = 1.2 }
(function (wurzel) {
  "use strict";

  const TIEF_SCHWELLE = 0.99;                       // wie in verhalten.js: tiefSchlag steigt darüber = Einsatz
  const EINSAETZE = 16, GROOVE_FENSTER = 8, GROOVE_MIN = 4;
  const AUFBAU_SCHLAEGE = 8, AUFBAU_OHNE_BPM = 4, AUFBAU_MAX = 32, RUECKKEHR_MIN = 2;
  const SPANNUNG_ZEIT = 8, WILD_ZEIT = 8, TAU_BLITZ = 0.4;
  const SCHNELL_AB = 128, LANGSAM_AB = 122;
  const WELLE_ALLE = 32, WELLE_DAUER = 8;
  const STILLE_AB = 4, KLINGT_BIS = 0.5;

  class Regie {
    constructor() {
      this.z = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
      this.zeit = 0;
      this.einsatz = new Float64Array(EINSAETZE).fill(-1e9); this.kopf = 0;
      this.letzter = -1e9; this.tiefVorher = 0;
      this.aufbauSeit = 0; this.gesperrt = false;    // gesperrt: Aufbau lief ab, erst ein neuer Kick erlaubt den nächsten
      this.welleAb = -1e9; this.welleDauer = 0; this.schlaegeVorher = -1;
    }

    schritt(dt, k, takt) {
      const z = this.z;
      dt = dt > 0 && dt < 1 ? dt : 0;
      this.zeit += dt; z.zeit = this.zeit;
      const tief = +k.tiefSchlag || 0, stille = +k.stille || 0, bpm = takt.bpm > 0 ? takt.bpm : 0;
      const einsatz = tief > TIEF_SCHWELLE && this.tiefVorher <= TIEF_SCHWELLE;
      this.tiefVorher = tief;
      z.rueckkehr = false;

      if (stille > STILLE_AB) z.abschnitt = "stille";
      else if (z.abschnitt === "stille") z.abschnitt = "groove";

      if (z.abschnitt === "aufbau") {
        this.aufbauSeit += dt;
        if (einsatz) {
          z.abschnitt = "groove";
          if (this.aufbauSeit >= RUECKKEHR_MIN) { z.rueckkehr = true; z.wild = 1 + dt / WILD_ZEIT; z.blitz = Math.exp(dt / TAU_BLITZ); }
        } else if (this.aufbauSeit >= AUFBAU_MAX) { z.abschnitt = "groove"; this.gesperrt = true; }
      } else if (z.abschnitt === "groove" && !einsatz && !this.gesperrt && stille < KLINGT_BIS) {
        const warte = bpm > 0 ? Math.min(8, Math.max(2, AUFBAU_SCHLAEGE * 60 / bpm)) : AUFBAU_OHNE_BPM;
        if (this.zeit - this.letzter >= warte && this.warGroove()) { z.abschnitt = "aufbau"; this.aufbauSeit = 0; }
      }
      if (einsatz) {
        this.einsatz[this.kopf] = this.zeit; this.kopf = (this.kopf + 1) % EINSAETZE;
        this.letzter = this.zeit; this.gesperrt = false;
      }

      z.spannung = z.abschnitt === "aufbau" ? Math.min(1, this.aufbauSeit / SPANNUNG_ZEIT) : 0;
      z.wild = Math.max(0, z.wild - dt / WILD_ZEIT);
      z.blitz *= Math.exp(-dt / TAU_BLITZ);
      if (bpm >= SCHNELL_AB) z.schnell = true; else if (bpm > 0 && bpm <= LANGSAM_AB) z.schnell = false;

      // Welle über die ganze Breite
      const schlaege = takt.schlaege | 0;
      if (takt.taktAn && bpm > 0 && z.abschnitt === "groove" && schlaege !== this.schlaegeVorher && schlaege > 0 &&
        (schlaege - 1) % WELLE_ALLE === 0) { this.welleAb = this.zeit; this.welleDauer = WELLE_DAUER * 60 / bpm; }
      this.schlaegeVorher = schlaege;
      const p = this.welleDauer > 0 ? (this.zeit - this.welleAb) / this.welleDauer : 1;
      const xMax = takt.xMax > 0 ? takt.xMax : 0;
      z.welleX = takt.taktAn && z.abschnitt === "groove" && p >= 0 && p < 1 ? -xMax + 2 * xMax * p : NaN;
      return z;
    }

    // Lief vor dem Aussetzen ein Groove? Mindestens 4 tiefe Einsätze in den 8 s bis zum letzten Einsatz.
    warGroove() {
      if (this.letzter < 0) return false;            // noch nie ein Einsatz
      let n = 0;
      for (let i = 0; i < EINSAETZE; i++) if (this.einsatz[i] >= this.letzter - GROOVE_FENSTER) n++;
      return n >= GROOVE_MIN;
    }
  }

  function sammelpunkt(x, monitore, aus) {
    let mitte = 0, best = Infinity;
    for (let i = 0; i < monitore.length; i++) {
      const m = monitore[i], d = x < m.x0 ? m.x0 - x : x > m.x1 ? x - m.x1 : 0;
      if (d < best) { best = d; mitte = 0.5 * (m.x0 + m.x1); }
    }
    aus.x = mitte; aus.y = 1.5; aus.z = 0.5;
    return aus;
  }

  function lenke(bew, id, regie, punkt, opt) {
    const o = opt || {}, gewicht = o.gewicht > 0 ? o.gewicht : 2, stoss = o.stoss > 0 ? o.stoss : 3, ring = o.ring > 0 ? o.ring : 1.2;
    if (regie.rueckkehr) {
      const l = bew.lage(id);
      let dx = l.x - punkt.x, dy = l.y - punkt.y, dz = l.z - punkt.z, d = Math.hypot(dx, dy, dz);
      if (d < 1e-3) { dx = Math.cos(1.7 * id); dy = 0; dz = Math.sin(1.7 * id); d = 1; }
      // vor allem zur Seite (dort ist Platz), etwas nach oben, nie in den Boden
      dx += (dx > 0 || (dx === 0 && id % 2 === 0) ? 0.7 : -0.7) * d;
      dy = 0.3 * Math.abs(dy) + 0.1 * d;
      d = Math.hypot(dx, dy, dz);
      bew.stoss(id, stoss * dx / d, stoss * dy / d, stoss * dz / d);
      // das Ziel am Ring zöge zurück, solange sein Gewicht ausklingt: Ziel = wo das Tier ist, Gewicht schnell auf 0
      bew.folge(id, "ablauf", l.x, l.y, l.z, l.vx, l.vy, l.vz);
      bew.gewicht(id, "ablauf", 0, 0.05);
      return false;
    }
    if (regie.abschnitt !== "aufbau") return false;
    const sp = regie.spannung > 0 ? regie.spannung : 0, r = ring * (1 - 2 / 3 * sp), a = 1.7 * id + 0.8 * (regie.zeit || 0);
    bew.folge(id, "ablauf", punkt.x + r * Math.cos(a), punkt.y + 0.6 * r * Math.sin(a), punkt.z, 0, 0, 0);
    bew.gewicht(id, "ablauf", gewicht * (0.5 + 0.5 * sp), 0.5);
    return true;
  }

  const API = { Regie, sammelpunkt, lenke };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
