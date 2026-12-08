// krebse.js – Krebse am Boden des Panoramas. Sie laufen seitwärts (x) um ihren Heimort, heben die Scheren auf
// jedem Schlag, ducken sich beim Knall und laufen zum nächsten Felsen, sammeln sich im Aufbau beim Punkt ihres
// Monitors und springen bei der Rückkehr des Basses hoch und davon. Die Höhe folgt dem Boden.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Krebse(seed, welt, orte, boden, felsen, dichte = 1)   Gruppe: schritt(dt, k, ein), zeichne(raster, kamera, t),
//   neueDichte(d); Feld tiere: Krebs3D[]. orte [{x, z}], boden(x, z) → y, felsen [{x, z, a, b, c}].
//
// LAUFEN (ohne Yuka: am Boden in x und z reicht ein Ziel je Krebs; die Höhe setzt boden + Sprung)
//   Ziel im Heimbereich (x ± 1.5, z ± 0.3), dort 0.5…2 s Pause, dann ein neues. Tempo 0.2 (schnell 0.35), in z
//   höchstens ein Viertel davon: so laufen sie seitwärts.
// SCHEREN: auf jedem Schlag 0.85 (Eins 1.0), 0.12 s gehalten, dann Abklingen τ = 0.25·60/bpm.
// KNALL: geduckt → 1 in 0.15 s, Lauf (0.45/s) zum nächsten Felsen; nach 3 s wieder auf, 1 s zum Aufrichten.
// REGIE: Aufbau → zum Sammelpunkt des Monitors (Tempo 0.6, versetzt um ±0.5 in x, Reihen in z); Rückkehr →
//   Sprung (vy 2.2, Schwere 7) und Lauf vom Punkt weg (0.6/s, 2.5 s); Welle → beide Scheren 1.0, solange sie
//   näher als 0.6 ist; Stille → stehen, Scheren sinken.
// ABSTAND: nie näher als 0.32 zueinander (in x/z auseinandergeschoben).
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./krebs3d.js"), require("./regie.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);

  const HEIM_X = 1.5, HEIM_Z = 0.3, PAUSE_MIN = 0.5, PAUSE_MAX = 2;
  const TEMPO = 0.2, TEMPO_SCHNELL = 0.35, Z_ANTEIL = 0.25, TEMPO_FLUCHT = 0.45, TEMPO_SAMMELN = 0.6, TEMPO_WEG = 0.6;
  const SCHERE = 0.85, SCHERE_EINS = 1, SCHERE_HALTEN = 0.12, SCHERE_TAU = 0.25, SCHERE_OHNE = 0.15;
  const DUCK_EIN = 0.15, VERSTECK_S = 3, AUFRICHTEN = 1, FELS_NAH = 0.15;
  const SPRUNG_VY = 2.2, SCHWERE = 7, WEG_S = 2.5, WELLE_NAH = 0.6;
  const ABSTAND = 0.32, RAND = 0.3, BRAKE_TAU = 0.3;
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

  class Krebse {
    constructor(seed, welt, orte, boden, felsen, dichte = 1) {
      this.welt = welt; this.boden = boden; this.felsen = felsen || [];
      this.dichte = dichte;
      const z = this.zufall = zufallsquelle((seed >>> 0) || 1), n = orte.length;
      this.seed = seed;
      this.tiere = [];
      this.heim = orte.map((o) => ({ x: o.x, z: o.z }));
      this.ziel = new Float64Array(2 * n); this.pause = new Float64Array(n);
      this.halten = new Float64Array(n); this.spitze = new Float64Array(n);
      this.versteck = new Float64Array(n); this.sprungY = new Float64Array(n); this.sprungV = new Float64Array(n);
      this.weg = new Float64Array(n); this.wegRichtung = new Int8Array(n);
      this.punktX = new Float64Array(n); this.punktZ = new Float64Array(n);
      this.vx = new Float64Array(n); this.vz = new Float64Array(n);
      this.imAufbau = false; this.schlaegeVorher = 0; this.punkt = { x: 0, y: 0, z: 0 };
      for (let i = 0; i < n; i++) {
        const k = new R3.Krebs3D(seed * 11 + i, dichte);
        k.lage.x = orte[i].x; k.lage.z = orte[i].z; k.lage.yaw = 0.3 * (z() - 0.5);
        k.lage.y = boden(k.lage.x, k.lage.z) + 0.5 * k.hoehe();
        this.ziel[2 * i] = k.lage.x; this.ziel[2 * i + 1] = k.lage.z; this.pause[i] = z() * PAUSE_MAX;
        this.tiere.push(k);
      }
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, reg = e.regie || null, n = this.tiere.length, z = this.zufall, W = this.welt;
      const aufbau = !!reg && reg.abschnitt === "aufbau", rueckkehr = !!reg && reg.rueckkehr;
      const stille = reg ? reg.abschnitt === "stille" : !!(k && k.stille > 4);
      const wild = reg ? +reg.wild || 0 : 0, schnell = !!reg && reg.schnell;
      const knall = !!e.knall && !aufbau && !rueckkehr && wild <= 0.5;
      const xMax = W.X_MAX - RAND, zMin = W.Z_MIN + RAND, zMax = W.Z_MAX - RAND;

      // neuer Schlag?
      let schlag = 0;
      if (e.taktAn && !stille) {
        const s = Math.round(+e.schlaege || 0);
        if (s !== this.schlaegeVorher) schlag = (((s - 1) % 4) + 4) % 4 === 0 ? SCHERE_EINS : SCHERE;
        this.schlaegeVorher = s;
      }
      const tau = e.bpm > 0 ? SCHERE_TAU * 60 / e.bpm : SCHERE_OHNE, abkl = Math.exp(-dt / tau);

      // Aufbau beginnt: Sammelpunkte, versetzt nach Platz im Monitor
      if (aufbau && !this.imAufbau) {
        for (let i = 0; i < n; i++) {
          const L = this.tiere[i].lage;
          this.punktX[i] = R3.sammelpunkt(L.x, e.monitore || OHNE, this.punkt).x;
        }
        for (let i = 0; i < n; i++) {
          let rang = 0;
          for (let j = 0; j < i; j++) if (this.punktX[j] === this.punktX[i]) rang++;
          this.punktZ[i] = rang;   // Platz am Punkt: 0, 1, 2 …
        }
      }
      if (rueckkehr && this.imAufbau) {
        for (let i = 0; i < n; i++) {
          this.sprungV[i] = SPRUNG_VY; this.weg[i] = WEG_S;
          const d = this.tiere[i].lage.x - this.punktX[i];
          this.wegRichtung[i] = Math.abs(d) > 1e-3 ? (d > 0 ? 1 : -1) : (i % 2 ? 1 : -1);
        }
      }
      this.imAufbau = aufbau;

      for (let i = 0; i < n; i++) {
        const kr = this.tiere[i], L = kr.lage, F = kr.form;
        // Scheren
        if (this.halten[i] > 0) this.halten[i] -= dt;
        else { F.schere[0] *= abkl; F.schere[1] *= abkl; }
        if (schlag > 0 && !this.versteck[i]) { F.schere[0] = F.schere[1] = schlag; this.halten[i] = SCHERE_HALTEN; }
        if (reg && Number.isFinite(reg.welleX) && Math.abs(L.x - reg.welleX) < WELLE_NAH) { F.schere[0] = F.schere[1] = 1; this.halten[i] = SCHERE_HALTEN; }
        F.licht = reg ? klemme(+reg.blitz || 0, 0, 1) : 0;

        // Knall: ducken und zum nächsten Felsen
        if (knall) {
          this.versteck[i] = VERSTECK_S;
          let best = Infinity, fx = L.x, fz = L.z;
          for (let f = 0; f < this.felsen.length; f++) {
            const fe = this.felsen[f], d = Math.hypot(L.x - fe.x, L.z - fe.z);
            if (d < best) { best = d; fx = fe.x; fz = fe.z; }
          }
          this.ziel[2 * i] = fx; this.ziel[2 * i + 1] = fz;
          F.schere[0] = F.schere[1] = 0; this.halten[i] = 0;
        }
        let duckZiel = 0;
        if (this.versteck[i] > 0) { this.versteck[i] -= dt; duckZiel = 1; if (this.versteck[i] <= 0) { this.versteck[i] = 0; this.pause[i] = 0; this.ziel[2 * i] = L.x; this.ziel[2 * i + 1] = L.z; } }
        F.geduckt += (duckZiel - F.geduckt) * (1 - Math.exp(-dt / (duckZiel ? DUCK_EIN / 3 : AUFRICHTEN / 3)));
        if (duckZiel) { F.schere[0] *= 0.5; F.schere[1] *= 0.5; }

        // Ziel und Tempo
        let tx, tz, tempo, zAnteil = Z_ANTEIL;
        if (this.weg[i] > 0) {
          this.weg[i] -= dt;
          tx = L.x + this.wegRichtung[i]; tz = L.z; tempo = TEMPO_WEG;
          if (this.weg[i] <= 0) { this.weg[i] = 0; this.ziel[2 * i] = L.x; this.ziel[2 * i + 1] = L.z; this.pause[i] = PAUSE_MAX; }
        } else if (aufbau) {
          const rang = this.punktZ[i];
          tx = this.punktX[i] + (rang % 2 ? 0.5 : -0.5) * (rang > 1 ? 0.4 : 1);
          tz = this.heim[i].z - 0.4 * (rang >> 1) + 0.2 * (rang % 2);
          tempo = TEMPO_SAMMELN; zAnteil = 0.5;
        } else if (this.versteck[i] > 0) {
          tx = this.ziel[2 * i]; tz = this.ziel[2 * i + 1]; tempo = TEMPO_FLUCHT; zAnteil = 1;
          if (Math.hypot(L.x - tx, L.z - tz) < FELS_NAH) { tx = L.x; tz = L.z; }
        } else if (stille) {
          tx = L.x; tz = L.z; tempo = 0;
        } else {
          // Wandern im Heimbereich
          tx = this.ziel[2 * i]; tz = this.ziel[2 * i + 1];
          tempo = schnell ? TEMPO_SCHNELL : TEMPO;
          if (Math.abs(L.x - tx) < 0.03 && Math.abs(L.z - tz) < 0.03) {
            this.pause[i] -= dt;
            if (this.pause[i] <= 0) {
              const h = this.heim[i];
              this.ziel[2 * i] = klemme(h.x + HEIM_X * (2 * z() - 1), -xMax, xMax);
              this.ziel[2 * i + 1] = klemme(h.z + HEIM_Z * (2 * z() - 1), zMin, zMax);
              this.pause[i] = PAUSE_MIN + (PAUSE_MAX - PAUSE_MIN) * z();
            }
            tx = L.x; tz = L.z;
          }
        }
        // Geschwindigkeit: x bis tempo, z bis zAnteil·tempo, weich (Bremsen τ 0.3 s), nie schneller als erlaubt
        const a = 1 - Math.exp(-dt / BRAKE_TAU);
        const wx = klemme((tx - L.x) / 0.3, -1, 1) * tempo, wz = klemme((tz - L.z) / 0.3, -1, 1) * tempo * zAnteil;
        this.vx[i] += (wx - this.vx[i]) * a; this.vz[i] += (wz - this.vz[i]) * a;
        const v = Math.hypot(this.vx[i], this.vz[i]), vMax = Math.max(tempo, 1e-9);
        if (v > vMax) { this.vx[i] *= vMax / v; this.vz[i] *= vMax / v; }
        if (tempo === 0) { this.vx[i] *= Math.exp(-dt / 0.1); this.vz[i] *= Math.exp(-dt / 0.1); }
        L.x = klemme(L.x + this.vx[i] * dt, -xMax, xMax);
        L.z = klemme(L.z + this.vz[i] * dt, zMin, zMax);
        F.beine += Math.hypot(this.vx[i], this.vz[i]) * dt / (0.06 * kr.groesse) ;
      }

      // Abstand halten
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const p = this.tiere[i].lage, q = this.tiere[j].lage;
        let dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (d >= ABSTAND) continue;
        if (d < 1e-6) { dx = 1; dz = 0; d = 1; }
        const s = 0.5 * (ABSTAND - d) / d;
        p.x -= dx * s; p.z -= dz * s; q.x += dx * s; q.z += dz * s;
      }

      // Höhe: Boden + halbe Körperhöhe + Sprung
      for (let i = 0; i < n; i++) {
        const kr = this.tiere[i], L = kr.lage;
        if (this.sprungV[i] !== 0 || this.sprungY[i] > 0) {
          this.sprungV[i] -= SCHWERE * dt;
          this.sprungY[i] += this.sprungV[i] * dt;
          if (this.sprungY[i] <= 0) { this.sprungY[i] = 0; this.sprungV[i] = 0; }
        }
        L.y = this.boden(L.x, L.z) + 0.5 * kr.hoehe() + this.sprungY[i];
      }
      return this;
    }

    zeichne(raster, kamera) {
      for (let i = 0; i < this.tiere.length; i++) this.tiere[i].zeichne(raster, kamera);
    }

    neueDichte(d) {
      for (let i = 0; i < this.tiere.length; i++) {
        const alt = this.tiere[i], k = new R3.Krebs3D(this.seed * 11 + i, d, { groesse: alt.groesse, palette: alt.palette });
        Object.assign(k.lage, alt.lage);
        k.form.schere.set(alt.form.schere); k.form.beine = alt.form.beine; k.form.geduckt = alt.form.geduckt; k.form.licht = alt.form.licht;
        this.tiere[i] = k;
      }
    }
  }
  const OHNE = [];

  const API = { Krebse };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
