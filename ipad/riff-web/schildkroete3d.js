// schildkroete3d.js – Meeresschildkröte als Punktwolke mit Licht: gewölbter Panzer mit Schildmuster, flacher
// Bauchpanzer, vier Flossen (vorn groß), Kopf am Hals. Gezeichnet als Art ART_TIER.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Schildkroete3D(seed, dichte = 1, opt = { groesse: 2.2 })   groesse = Länge von Kopf bis Schwanz (ungefähr)
//   lage { x, y, z, yaw, pitch }   yaw 0: schwimmt nach +x; pitch > 0: Kopf hoch
//   form { flosse: Phase des Flossenschlags, kopf: 1 draußen … 0 eingezogen, licht: 0…1 }
//   radius(), flossenSpitze(i) → {x, y, z} (Welt; i 0/1 vorn, 2/3 hinten), zeichne(raster, kamera)
//   zeichne legt nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"))
    : wurzel.Riff3D;
  const { LICHT, farbe, rampenzeichen, ART_TIER } = R3;

  // Maße relativ zur Größe
  const PA = 0.32, PB = 0.13, PU = 0.04, PC = 0.25;      // Panzer: halbe Länge, Höhe oben, Höhe unten, halbe Breite
  const KOPF_R = 0.075, KOPF_RAUS = 0.15, KOPF_REIN = -0.06, HALS = 5;
  const FLOSSE_LANG = [0.5, 0.5, 0.2, 0.2], FLOSSE_BREIT = [0.1, 0.1, 0.07, 0.07];
  const FLOSSE_HUB = [0.18, 0.18, 0.05, 0.05], FLOSSE_PUNKTE = 7;
  const ZWEI_PI = 2 * Math.PI;

  class Schildkroete3D {
    constructor(seed, dichte = 1, opt = {}) {
      const o = opt || {}, d = dichte > 0 ? dichte : 1;
      this.groesse = o.groesse > 0 ? o.groesse : 2.2;
      this.seed = seed;
      this.lage = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
      this.form = { flosse: 0, kopf: 1, licht: 0 };
      this.ringe = Math.max(4, Math.round(9 * Math.sqrt(d)));
      this.sektoren = Math.max(12, Math.round(30 * Math.sqrt(d)));
      this.punktzahl = this.ringe * this.sektoren + Math.ceil(this.sektoren / 2) * 2 + 4 * FLOSSE_PUNKTE * 3 + HALS + 9;
      const n = this.punktzahl;
      this.p = new Float32Array(3 * n); this.sx = new Float32Array(n); this.sy = new Float32Array(n); this.tz = new Float32Array(n);
      this.hell = new Float32Array(n); this.haut = new Uint8Array(n);
      this.spitze = { x: 0, y: 0, z: 0 };
    }

    radius() { return (PA + KOPF_RAUS) * this.groesse; }

    // Flossenspitze lokal (x vorn, y oben, z seitlich)
    _spitze(i, aus) {
      const g = this.groesse, seite = i % 2 ? 1 : -1, vorn = i < 2, ph = this.form.flosse + (vorn ? 0 : Math.PI);
      const sx = (vorn ? 0.17 : -0.24) * g, sz = seite * (vorn ? 0.2 : 0.15) * g;
      aus.x = sx + (vorn ? -0.12 : -0.12) * g + 0.05 * g * Math.cos(ph);
      aus.y = FLOSSE_HUB[i] * g * Math.sin(ph);
      aus.z = sz + seite * FLOSSE_LANG[i] * g * 0.9;
      return aus;
    }

    flossenSpitze(i) {
      const s = this._spitze(i, { x: 0, y: 0, z: 0 }), w = { x: 0, y: 0, z: 0 };
      this._welt(s.x, s.y, s.z, w);
      return w;
    }

    _welt(x, y, z, aus) {
      const L = this.lage, cp = Math.cos(L.pitch), sp = Math.sin(L.pitch), c = Math.cos(L.yaw), s = Math.sin(L.yaw);
      const xp = x * cp - y * sp, yp = x * sp + y * cp;
      aus.x = L.x + xp * c + z * s; aus.y = L.y + yp; aus.z = L.z - xp * s + z * c;
      return aus;
    }

    zeichne(raster, kamera) {
      const L = this.lage, F = this.form, g = this.groesse, P = this.p;
      const cp = Math.cos(L.pitch), sp = Math.sin(L.pitch), c = Math.cos(L.yaw), s = Math.sin(L.yaw);
      const lx = LICHT[0], ly = LICHT[1], lz = LICHT[2];
      let i = 0;
      const setze = (x, y, z, hell, haut) => {
        const xp = x * cp - y * sp, yp = x * sp + y * cp, k = 3 * i;
        P[k] = L.x + xp * c + z * s; P[k + 1] = L.y + yp; P[k + 2] = L.z - xp * s + z * c;
        this.hell[i] = hell; this.haut[i] = haut; i++;
      };
      // Normale lokal → Licht
      const licht = (nx, ny, nz) => {
        const xp = nx * cp - ny * sp, yp = nx * sp + ny * cp, wx = xp * c + nz * s, wz = -xp * s + nz * c;
        const d = wx * lx + yp * ly + wz * lz;
        return d > 0 ? d : 0;
      };
      const a = PA * g, b = PB * g, bu = PU * g, cc = PC * g;
      // Rückenpanzer mit Schildmuster (Ringgrenzen und Speichen dunkler)
      for (let r = 0; r < this.ringe; r++) {
        const th = (r + 0.5) / this.ringe * 0.5 * Math.PI, cr = Math.cos(th), sr = Math.sin(th);
        const ringFuge = Math.abs(((r + 0.5) / this.ringe * 3) % 1 - 0.5) > 0.38;
        for (let q = 0; q < this.sektoren; q++) {
          const ph = q / this.sektoren * ZWEI_PI, x = a * cr * Math.cos(ph), z = cc * cr * Math.sin(ph), y = b * sr;
          let nx = x / (a * a), ny = y / (b * b), nz = z / (cc * cc);
          const nl = Math.hypot(nx, ny, nz);
          const speiche = Math.abs(Math.cos(3 * ph)) > 0.93;
          const muster = (ringFuge || speiche) ? 0.55 : 1;
          setze(x, y, z, (0.35 + 0.65 * licht(nx / nl, ny / nl, nz / nl)) * muster, 0);
        }
      }
      // Bauchpanzer: flacher Ring unten
      const halb = Math.ceil(this.sektoren / 2);
      for (let r = 0; r < 2; r++) for (let q = 0; q < halb; q++) {
        const ph = q / halb * ZWEI_PI, f = r ? 0.55 : 0.95;
        setze(a * f * Math.cos(ph), -bu * (r ? 1 : 0.6), cc * f * Math.sin(ph), 0.3, 0);
      }
      // Flossen: spitz zulaufende Blätter von der Schulter zur Spitze
      const sp0 = this.spitze;
      for (let f = 0; f < 4; f++) {
        const seite = f % 2 ? 1 : -1, vorn = f < 2;
        const ax = (vorn ? 0.17 : -0.24) * g, az = seite * (vorn ? 0.2 : 0.15) * g, ay = 0;
        this._spitze(f, sp0);
        for (let k = 0; k < FLOSSE_PUNKTE; k++) {
          const u = (k + 1) / FLOSSE_PUNKTE, breit = FLOSSE_BREIT[f] * g * (1 - 0.8 * u) * Math.sin(Math.PI * Math.min(1, u + 0.25));
          const x = ax + (sp0.x - ax) * u, y = ay + (sp0.y - ay) * u * u, z = az + (sp0.z - az) * u;
          for (let w = -1; w <= 1; w++) setze(x + w * breit, y, z, 0.45 + 0.4 * licht(0, 1, 0) + (w === 0 ? 0.1 : 0), 1);
        }
      }
      // Hals und Kopf: raus (kopf 1) oder unter den Panzer gezogen (kopf 0)
      const kx = a + (KOPF_REIN + (KOPF_RAUS - KOPF_REIN) * F.kopf) * g, ky = 0.02 * g;
      for (let k = 0; k < HALS; k++) { const u = (k + 0.5) / HALS; setze(0.8 * a + (kx - 0.8 * a) * u, ky, 0, 0.55, 1); }
      const kr = KOPF_R * g;
      setze(kx + kr, ky, 0, 0.9, 1);
      for (let k = 0; k < 8; k++) {
        const w = k / 8 * ZWEI_PI;
        setze(kx + kr * Math.cos(w) * 0.8, ky + kr * Math.sin(w) * 0.8, kr * 0.5 * Math.cos(w), 0.5 + 0.5 * licht(Math.cos(w), Math.sin(w), 0), 1);
      }
      const N = i;
      kamera.projiziere(P, N, this.sx, this.sy, this.tz);
      const l = F.licht > 0 ? (F.licht < 1 ? F.licht : 1) : 0;
      for (let k = 0; k < N; k++) {
        const hell = Math.min(1, this.hell[k] * (0.8 + 0.2 * l) + 0.25 * l);
        const f = this.haut[k] ? farbe("sand", 0.3 + 0.6 * hell) : farbe("anemone_gruen", 0.25 + 0.75 * hell);
        raster.setze(this.sx[k], this.sy[k], this.tz[k], rampenzeichen(0.3 + 0.65 * hell), f, ART_TIER);
      }
    }
  }

  const API = { Schildkroete3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
