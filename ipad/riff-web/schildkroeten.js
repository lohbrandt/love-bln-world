// schildkroeten.js – Meeresschildkröten im Panorama: ziehen langsam und hoch quer durch alle Monitore, verlassen
// das Bild und kommen 20…40 s später von der anderen Seite wieder. Flossenschlag im halben Takt.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Schildkroeten(seed, welt, anzahl, dichte = 1)   Gruppe: schritt(dt, k, ein), zeichne(raster, kamera, t),
//   neueDichte(d); Felder tiere: Schildkroete3D[], phase: ("weg" | "zieht")[].
//
// BAHN (ohne Yuka: eine weich gelenkte Masse je Tier folgt einem Bahnpunkt)
//   Der Bahnpunkt wandert mit 0.35/s (schnell 0.5, Stille 0.15) von −(X_MAX + 3) nach +(X_MAX + 3) oder zurück,
//   Höhe 1.3 + 0.15·sin (auf Fischhöhe) (in Stille ohne Welle), z auf einer eigenen Spur je Tier (2.2 auseinander: zwei Tiere
//   kommen sich nie näher als 2). Hinter X_MAX + 2.5 ist das Tier "weg"; nach 8…15 s kommt es von dort zurück (öfter da).
//   Tempo höchstens 0.45 (schnell 0.6); 1.0 ≤ y ≤ Y_MAX − 0.2.
// FLOSSEN: Phase + π je Schlag (ein Schlagzyklus je zwei Schläge); ohne Takt 1.5/s; Stille: sie ruhen.
// KNALL: Kopf ein (τ 0.08 s), taucht 0.7 ab (nie unter 1.0); nach 1.5 s Kopf wieder raus (τ 0.4 s).
// REGIE: Aufbau → ein sichtbares Tier kreist (Ellipse 1.2 × 0.35) um den Sammelpunkt seines Monitors, 0.8 höher;
//   Rückkehr → Sprint (1.2 vorwärts, 0.5 aufwärts) für 2 s, dann zieht es von dort weiter. Blitz → licht;
//   erreicht die Welle (welleX) das Tier, leuchtet es auf (τ 0.4 s).
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./schildkroete3d.js"), require("./regie.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);

  const AUSSEN = 3, WEG_AB = 2.5, PAUSE_MIN = 8, PAUSE_MAX = 15, ERSTE_PAUSE = 10;
  const BAHN_V = 0.35, BAHN_SCHNELL = 0.5, BAHN_STILLE = 0.15, V_MAX = 0.45, V_SCHNELL = 0.6, V_ANGST = 0.8, V_SAMMELN = 0.8, V_SPRINT = 1.4;
  const HOEHE = 1.3, WELLE_Y = 0.15, WELLE_W = 0.25, SPUREN = [-1.6, 0.6], BODEN = 1.0, DECKE = 0.2;
  const FOLGE_TAU = 1, LENK_TAU = 0.4;
  const KOPF_REIN = 0.08, KOPF_RAUS = 0.4, ANGST_S = 1.5, TAUCH = 0.7;
  const KREIS_X = 1.2, KREIS_Y = 0.35, KREIS_W = 0.4, PUNKT_HOEHER = 0.8;
  const SPRINT_S = 2, SPRINT_VX = 1.2, SPRINT_VY = 0.5;
  const klemme = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Welle (regie.welleX): die Front hat x in diesem Bild erreicht (sie läuft von links nach rechts)
  const erreicht = (x, w, v) => w === w && x <= w && (v !== v || x > v);

  class Schildkroeten {
    constructor(seed, welt, anzahl, dichte = 1) {
      const n = anzahl > 0 ? Math.round(anzahl) : 1, z = this.zufall = zufallsquelle((seed >>> 0) || 1);
      this.welt = welt; this.seed = seed;
      this.tiere = []; this.phase = [];
      this.richtung = new Int8Array(n); this.bahnX = new Float64Array(n); this.warten = new Float64Array(n);
      this.wellePhase = new Float64Array(n); this.spurZ = new Float64Array(n); this.basisY = new Float64Array(n);
      this.vx = new Float64Array(n); this.vy = new Float64Array(n); this.vz = new Float64Array(n);
      this.angst = new Float64Array(n); this.sprint = new Float64Array(n);
      this.kreist = new Uint8Array(n); this.kreisX = new Float64Array(n); this.kreisY = new Float64Array(n); this.kreisW = new Float64Array(n);
      this.imAufbau = false; this.punkt = { x: 0, y: 0, z: 0 };
      this.welleVorher = NaN; this.welleLicht = new Float64Array(n);
      const aussen = welt.X_MAX + AUSSEN;
      for (let i = 0; i < n; i++) {
        const t = new R3.Schildkroete3D(seed * 13 + i, dichte);
        this.spurZ[i] = SPUREN[i % SPUREN.length] + 0.3 * Math.floor(i / SPUREN.length);
        this.basisY[i] = HOEHE + 0.15 * (i % 2);
        this.wellePhase[i] = z() * 2 * Math.PI;
        this.richtung[i] = 1;
        if (i === 0) { this.phase.push("zieht"); this.bahnX[i] = -aussen; t.lage.x = -aussen; this.vx[i] = BAHN_V; }
        else { this.phase.push("weg"); this.bahnX[i] = aussen; t.lage.x = aussen; this.warten[i] = ERSTE_PAUSE * i; }
        t.lage.y = this.basisY[i]; t.lage.z = this.spurZ[i]; t.lage.yaw = 0;
        this.tiere.push(t);
      }
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? klemme(dt, 0, 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, reg = e.regie || null, n = this.tiere.length, W = this.welt, z = this.zufall;
      const aufbau = !!reg && reg.abschnitt === "aufbau", rueckkehr = !!reg && reg.rueckkehr;
      const stille = reg ? reg.abschnitt === "stille" : !!(k && k.stille > 4);
      const schnell = !!reg && reg.schnell, wild = reg ? +reg.wild || 0 : 0;
      const knall = !!e.knall && !aufbau && !rueckkehr && wild <= 0.5;
      const aussen = W.X_MAX + AUSSEN, yMax = W.Y_MAX - DECKE;
      const bahnV = stille ? BAHN_STILLE : schnell ? BAHN_SCHNELL : BAHN_V;
      const flosseV = stille || !e.musik && !e.taktAn ? 0 : e.taktAn && e.bpm > 0 ? Math.PI * e.bpm / 60 : 1.5;
      const aL = 1 - Math.exp(-dt / LENK_TAU), aW = Math.exp(-dt / 0.4);
      const welle = reg ? reg.welleX : NaN, welleVor = this.welleVorher;
      this.welleVorher = welle;

      if (aufbau && !this.imAufbau) {
        for (let i = 0; i < n; i++) {
          const L = this.tiere[i].lage;
          this.kreist[i] = this.phase[i] === "zieht" && Math.abs(L.x) <= W.X_MAX - 0.5 ? 1 : 0;
          if (!this.kreist[i]) continue;
          R3.sammelpunkt(L.x, e.monitore || OHNE, this.punkt);
          this.kreisX[i] = this.punkt.x;
          this.kreisY[i] = klemme(this.punkt.y + PUNKT_HOEHER, BODEN + KREIS_Y + 0.1, yMax - KREIS_Y - 0.1);
          this.kreisW[i] = Math.atan2((L.y - this.kreisY[i]) / KREIS_Y, (L.x - this.kreisX[i]) / KREIS_X);
        }
      }
      for (let i = 0; i < n; i++) {
        if (!this.kreist[i]) continue;
        if (rueckkehr) { this.sprint[i] = SPRINT_S; this.vx[i] = this.richtung[i] * SPRINT_VX; this.vy[i] = SPRINT_VY; }
        if (!aufbau) { this.kreist[i] = 0; this.bahnX[i] = this.tiere[i].lage.x; }
      }
      this.imAufbau = aufbau;

      for (let i = 0; i < n; i++) {
        const t = this.tiere[i], L = t.lage, F = t.form;
        if (erreicht(L.x, welle, welleVor)) this.welleLicht[i] = 1; else this.welleLicht[i] *= aW;
        F.licht = Math.max(reg ? klemme(+reg.blitz || 0, 0, 1) : 0, this.welleLicht[i]);
        if (this.phase[i] === "weg") {
          this.warten[i] -= dt;
          if (this.warten[i] <= 0) {
            this.warten[i] = 0; this.phase[i] = "zieht";
            this.richtung[i] = -this.richtung[i];
            this.bahnX[i] = L.x;   // kommt dort zurück, wo es hinausschwamm (außerhalb des Bildes, ohne Sprung)
            this.vx[i] = this.richtung[i] * bahnV; this.vy[i] = 0; this.vz[i] = 0;
            L.yaw = this.richtung[i] > 0 ? 0 : Math.PI;
          }
          continue;
        }
        // Knall: Kopf ein, abtauchen
        if (knall) { this.angst[i] = ANGST_S; this.vy[i] = Math.min(this.vy[i], -TAUCH); }
        const angst = this.angst[i] > 0;
        if (angst) this.angst[i] -= dt;
        F.kopf += ((angst ? 0 : 1) - F.kopf) * (1 - Math.exp(-dt / (angst ? KOPF_REIN : KOPF_RAUS)));

        // Ziel und Höchsttempo
        let tx, ty, tz = this.spurZ[i], vMax;
        if (this.sprint[i] > 0) {
          this.sprint[i] -= dt;
          tx = L.x + this.vx[i]; ty = L.y + this.vy[i]; vMax = V_SPRINT;
          if (this.sprint[i] <= 0) { this.sprint[i] = 0; this.bahnX[i] = L.x; }
        } else if (this.kreist[i]) {
          this.kreisW[i] += KREIS_W * dt;
          tx = this.kreisX[i] + KREIS_X * Math.cos(this.kreisW[i]);
          ty = this.kreisY[i] + KREIS_Y * Math.sin(this.kreisW[i]);
          vMax = V_SAMMELN;
        } else {
          this.bahnX[i] += this.richtung[i] * bahnV * dt;
          if (!stille) this.wellePhase[i] += WELLE_W * dt;
          tx = this.bahnX[i];
          ty = stille ? L.y : this.basisY[i] + WELLE_Y * Math.sin(this.wellePhase[i]);
          vMax = schnell ? V_SCHNELL : V_MAX;
        }
        if (angst) { ty -= TAUCH; vMax = Math.max(vMax, V_ANGST); }
        let wx = (tx - L.x) / FOLGE_TAU, wy = (ty - L.y) / FOLGE_TAU, wz = (tz - L.z) / FOLGE_TAU;
        const w = Math.hypot(wx, wy, wz);
        if (w > vMax) { wx *= vMax / w; wy *= vMax / w; wz *= vMax / w; }
        if (this.sprint[i] <= 0) { this.vx[i] += (wx - this.vx[i]) * aL; this.vy[i] += (wy - this.vy[i]) * aL; this.vz[i] += (wz - this.vz[i]) * aL; }
        L.x += this.vx[i] * dt; L.y += this.vy[i] * dt; L.z += this.vz[i] * dt;
        if (L.y < BODEN) { L.y = BODEN; if (this.vy[i] < 0) this.vy[i] = 0; }
        if (L.y > yMax) { L.y = yMax; if (this.vy[i] > 0) this.vy[i] = 0; }

        // Haltung und Flossen
        const vh = Math.abs(this.vx[i]);
        if (vh > 0.02) L.yaw = winkel(L.yaw + winkel((this.vx[i] > 0 ? 0 : Math.PI) - L.yaw) * (1 - Math.exp(-dt / 0.8)));
        L.pitch += (klemme(Math.atan2(this.vy[i], Math.max(vh, 0.1)), -0.5, 0.5) - L.pitch) * (1 - Math.exp(-dt / 0.5));
        F.flosse += flosseV * dt;
        if (F.flosse > 1e6) F.flosse -= 2 * Math.PI * Math.floor(F.flosse / (2 * Math.PI));

        // Hinaus: weg, Pause
        if (this.richtung[i] * L.x > W.X_MAX + WEG_AB && !this.kreist[i] && this.sprint[i] <= 0) {
          this.phase[i] = "weg";
          this.warten[i] = PAUSE_MIN + (PAUSE_MAX - PAUSE_MIN) * z();
          this.vx[i] = this.vy[i] = this.vz[i] = 0;
        }
      }
      return this;
    }

    zeichne(raster, kamera) {
      for (let i = 0; i < this.tiere.length; i++) if (this.phase[i] !== "weg") this.tiere[i].zeichne(raster, kamera);
    }

    neueDichte(d) {
      for (let i = 0; i < this.tiere.length; i++) {
        const alt = this.tiere[i], t = new R3.Schildkroete3D(this.seed * 13 + i, d, { groesse: alt.groesse });
        Object.assign(t.lage, alt.lage); Object.assign(t.form, alt.form);
        this.tiere[i] = t;
      }
    }
  }
  const OHNE = [];

  const API = { Schildkroeten };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
