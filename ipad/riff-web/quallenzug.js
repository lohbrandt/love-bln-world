// quallenzug.js – mehrere Quallen im Panorama. Jede Qualle bekommt ein eigenes Stück der Breite und darin
// einen eigenen, langsam wandernden Blickpunkt (ein.kx, ein.ky, ein.kz): so bleibt Qualle3D in seinem Ablauf
// (kommen, tanzen, gehen, Pause 20…40 s), und die Quallen verteilen sich über alle Monitore.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Quallenzug(seed, welt, anzahl, dichte = 1)   Gruppe: schritt(dt, k, ein), zeichne(raster, kamera, t), neueDichte(d)
//   quallen: Qualle3D[]
// Blickpunkt je Qualle: x pendelt mit 0.12/s durch ihr Stück (1.5 Abstand zu dessen Rändern), y 1.3 (bei
//   niedrigen Monitoren Y_MAX − 1.2), z 0.5.
// Aufbau (ein.regie): der Blickpunkt springt auf die Mitte des Monitors, in dem die Qualle gerade ist
//   (Qualle3D folgt ihm geglättet); danach pendelt er von dort weiter.
// Abstand: zwei tanzende Quallen werden in x auseinandergeschoben, bis sie mindestens 1.05 trennen.
// Nie lange leer: ist keine Qualle zu sehen, verkürzt sich die Pause der nächsten auf höchstens 3 s.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./qualle3d.js"), require("./regie.js"))
    : wurzel.Riff3D;

  const LEER_MAX = 3;   // s Musik ohne jede Qualle, dann kommt die nächste
  const PAUSE = [20, 40], PENDEL_V = 0.12, RAND = 1.5, BLICK_Y = 1.3, BLICK_Z = 0.5, ABSTAND = 1.05;
  // Ein Besuch dauert mit Pause rund 54 s (kommen 2…3, tanzen 15…25, gehen ~1, Pause 20…40): die ersten Besuche
  // liegen gleichmäßig über diesen Zyklus verteilt, damit fast immer eine Qualle zu sehen ist.
  const ZYKLUS = 54, ERSTER = 2;

  class Quallenzug {
    constructor(seed, welt, anzahl, dichte = 1) {
      const n = anzahl > 0 ? Math.round(anzahl) : 1, X = welt.X_MAX, breit = 2 * X / n;
      this.welt = welt;
      this.quallen = []; this.ein = []; this.von = new Float64Array(n); this.bis = new Float64Array(n);
      this.bx = new Float64Array(n); this.richtung = new Int8Array(n); this.imAufbau = new Uint8Array(n);
      this.punkt = { x: 0, y: 0, z: 0 };
      // Blickhöhe: die Quallen schweben 0.6…1.0 darüber und sollen unter dem oberen Bildrand bleiben
      this.blickY = Math.min(BLICK_Y, Math.max(0.6, welt.Y_MAX - 1.2));
      for (let i = 0; i < n; i++) {
        const x0 = -X + i * breit, x1 = x0 + breit, mitte = 0.5 * (x0 + x1), halb = Math.max(0, 0.5 * breit - RAND);
        this.von[i] = mitte - halb; this.bis[i] = mitte + halb;
        this.bx[i] = mitte; this.richtung[i] = i % 2 ? -1 : 1;
        this.quallen.push(new R3.Qualle3D(seed + 17 * i, { ersterBesuch: ERSTER + i * ZYKLUS / n, pause: PAUSE }));
        this.ein.push({ taktAn: false, takt: 0, schlaege: 0, bpm: 0, musik: false, knall: false, kx: mitte, ky: this.blickY, kz: BLICK_Z, fische: null, regie: null });
      }
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? (dt > 0 ? (dt < 0.1 ? dt : 0.1) : 0) : 0;
      if (dt === 0) return this;
      const e = ein || {}, reg = e.regie || null, aufbau = !!reg && reg.abschnitt === "aufbau", n = this.quallen.length;
      for (let i = 0; i < n; i++) {
        const q = this.quallen[i], qe = this.ein[i];
        if (aufbau && !this.imAufbau[i]) {
          this.bx[i] = R3.sammelpunkt(q.phase === "weg" ? this.bx[i] : q.lage.x, e.monitore || OHNE, this.punkt).x;
        }
        this.imAufbau[i] = aufbau ? 1 : 0;
        if (!aufbau) {
          let x = this.bx[i] + this.richtung[i] * PENDEL_V * dt;
          if (x > this.bis[i]) { x = Math.max(this.bis[i], x - 2 * PENDEL_V * dt); this.richtung[i] = -1; }
          else if (x < this.von[i]) { x = Math.min(this.von[i], x + 2 * PENDEL_V * dt); this.richtung[i] = 1; }
          this.bx[i] = x;
        }
        qe.taktAn = !!e.taktAn; qe.takt = e.takt || 0; qe.schlaege = e.schlaege || 0; qe.bpm = e.bpm || 0;
        qe.musik = !!e.musik; qe.knall = !!e.knall; qe.fische = e.fische || null; qe.regie = reg;
        qe.kx = this.bx[i]; qe.ky = this.blickY; qe.kz = BLICK_Z;
        q.schritt(dt, k, qe);
      }
      // Nie lange leer: ist keine Qualle mehr zu sehen, kommt die nächste nach höchstens LEER_MAX s Musik
      let leer = true, naechste = null;
      for (let i = 0; i < n; i++) {
        const q = this.quallen[i];
        if (q.phase !== "weg") { leer = false; break; }
        if (!naechste || q.warten < naechste.warten) naechste = q;
      }
      if (leer && naechste && naechste.warten > LEER_MAX) naechste.warten = LEER_MAX;
      // Abstand halten: tanzende Quallen in x auseinanderschieben
      for (let i = 0; i < n; i++) {
        const a = this.quallen[i];
        if (a.phase !== "tanzen") continue;
        for (let j = i + 1; j < n; j++) {
          const b = this.quallen[j];
          if (b.phase !== "tanzen") continue;
          const dx = b.lage.x - a.lage.x, dy = b.lage.y - a.lage.y, d = Math.hypot(dx, dy);
          if (d >= ABSTAND) continue;
          const noetig = Math.sqrt(Math.max(0, ABSTAND * ABSTAND - dy * dy)) - Math.abs(dx);
          const s = (dx >= 0 ? 1 : -1) * 0.5 * (noetig + 1e-3);
          a.lage.x -= s; a.relX -= s; b.lage.x += s; b.relX += s;
        }
      }
      return this;
    }

    zeichne(raster, kamera) {
      for (let i = 0; i < this.quallen.length; i++) this.quallen[i].zeichne(raster, kamera);
    }

    neueDichte() { /* Quallen haben eine feste Punktzahl */ }
  }
  const OHNE = [];

  const API = { Quallenzug };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
