// krebs3d.js – Krebs als Punktwolke: flacher Panzer (Halbellipsoid mit Licht), zwei Scheren an Armen,
// acht Beine als kurze Striche, zwei Augenstiele. Gezeichnet als Art ART_TIER.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// new Krebs3D(seed, dichte = 1, opt = { groesse: 0.35, palette: "koralle" })
//   lage { x, y, z, yaw }   y = Mitte der Körperhöhe (Boden + hoehe()/2); yaw 0: der Krebs schaut zur Kamera (−z),
//                           seine Beine laufen quer dazu (x).
//   form { schere: [links, rechts] 0…1 gehoben, beine: Phase der Beine, geduckt: 0…1, licht: 0…1 }
//   radius(), hoehe(), zeichne(raster, kamera)   zeichne legt nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const { LICHT, farbe, rampenzeichen, ART_TIER } = R3;

  const PANZER_A = 0.5, PANZER_B = 0.3, PANZER_C = 0.38;   // Halbachsen (× groesse): quer, hoch, tief
  const BEIN_HOCH = 0.12;                                  // Panzer sitzt so hoch über dem Boden (× groesse)
  const BEINE = 4, BEIN_PUNKTE = 4, AUGE_PUNKTE = 3, SCHERE_PUNKTE = 9, ARM_PUNKTE = 4;
  const SCHERE_HOCH = 0.75;                                // so weit hebt sich die Schere (× groesse)
  const GEDUCKT = 0.55;                                    // geduckt 1: Höhe × (1 − GEDUCKT)
  const ZWEI_PI = 2 * Math.PI;

  class Krebs3D {
    constructor(seed, dichte = 1, opt = {}) {
      const o = opt || {}, d = dichte > 0 ? dichte : 1;
      this.groesse = o.groesse > 0 ? o.groesse : 0.35;
      this.palette = o.palette && R3.FARBEN[o.palette] ? o.palette : "koralle";
      this.seed = seed;
      this.lage = { x: 0, y: 0, z: 0, yaw: 0 };
      this.form = { schere: new Float64Array(2), beine: 0, geduckt: 0, licht: 0 };
      this.ringe = Math.max(3, Math.round(6 * Math.sqrt(d)));
      this.sektoren = Math.max(8, Math.round(18 * Math.sqrt(d)));
      this.punktzahl = this.ringe * this.sektoren + 1 + 2 * (BEINE * BEIN_PUNKTE + AUGE_PUNKTE + ARM_PUNKTE + SCHERE_PUNKTE);
      const n = this.punktzahl;
      this.p = new Float32Array(3 * n); this.sx = new Float32Array(n); this.sy = new Float32Array(n); this.tz = new Float32Array(n);
      this.hell = new Float32Array(n); this.teil = new Uint8Array(n);   // 0 Panzer, 1 Schere, 2 Bein/Auge
    }

    radius() { return PANZER_A * this.groesse; }
    hoehe() { return (BEIN_HOCH + PANZER_B) * this.groesse * (1 - GEDUCKT * this.form.geduckt); }

    zeichne(raster, kamera) {
      const L = this.lage, F = this.form, g = this.groesse, P = this.p;
      const c = Math.cos(L.yaw), s = Math.sin(L.yaw), h = 1 - GEDUCKT * F.geduckt;
      const boden = L.y - 0.5 * this.hoehe(), lx = LICHT[0], ly = LICHT[1], lz = LICHT[2];
      let i = 0;
      // lokaler Punkt (x quer, y über dem Boden, z vorn −) → Welt
      const setze = (x, y, z, hell, teil) => {
        const k = 3 * i;
        P[k] = L.x + x * c + z * s; P[k + 1] = boden + y * h; P[k + 2] = L.z - x * s + z * c;
        this.hell[i] = hell; this.teil[i] = teil; i++;
      };
      const a = PANZER_A * g, b = PANZER_B * g, cc = PANZER_C * g, unten = BEIN_HOCH * g;
      // Panzer: Ringe vom Rand zur Kuppe, Licht nach der Normalen des Ellipsoids
      for (let r = 0; r < this.ringe; r++) {
        const th = (r + 0.5) / this.ringe * 0.5 * Math.PI, cr = Math.cos(th), sr = Math.sin(th);
        for (let q = 0; q < this.sektoren; q++) {
          const ph = q / this.sektoren * ZWEI_PI, x = a * cr * Math.cos(ph), z = cc * cr * Math.sin(ph), y = b * sr;
          let nx = x / (a * a), ny = y / (b * b), nz = z / (cc * cc);
          const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
          const wx = nx * c + nz * s, wz = -nx * s + nz * c, dl = wx * lx + ny * ly + wz * lz;
          setze(x, unten + y, z, 0.4 + 0.6 * (dl > 0 ? dl : 0), 0);
        }
      }
      setze(0, unten + b, 0, 1, 0);
      for (let seite = -1; seite <= 1; seite += 2) {
        const si = seite < 0 ? 0 : 1;
        // Beine: vier je Seite, vom Panzerrand schräg nach außen zum Boden, schreiten mit der Phase
        for (let j = 0; j < BEINE; j++) {
          const ph = F.beine + j * 0.5 * Math.PI + (seite > 0 ? Math.PI : 0), hub = Math.max(0, Math.sin(ph));
          const z0 = cc * (-0.5 + j / (BEINE - 1)), x0 = seite * a * 0.85;
          const fx = seite * a * 1.55, fz = z0 * 1.3 + 0.08 * g * Math.cos(ph), knie = unten + 0.55 * b;
          for (let k = 0; k < BEIN_PUNKTE; k++) {
            const u = (k + 1) / BEIN_PUNKTE, x = x0 + (fx - x0) * u, z = z0 + (fz - z0) * u;
            const y = u < 0.5 ? unten + 0.3 * b + (knie - unten - 0.3 * b) * 2 * u : knie * (1 - (u - 0.5) * 2) + 0.06 * g * hub;
            setze(x, y, z, 0.55, 2);
          }
        }
        // Augenstiel
        for (let k = 0; k < AUGE_PUNKTE; k++) setze(seite * 0.13 * g, unten + b * 0.8 + (k + 1) * 0.07 * g, -cc * 0.75, k === AUGE_PUNKTE - 1 ? 0.15 : 0.7, 2);
        // Arm und Schere: gehoben bis SCHERE_HOCH über den Panzer, geduckt unten am Boden
        const sch = F.schere[si] * (1 - F.geduckt);
        const ax = seite * a * 0.6, ay = unten + 0.5 * b, az = -cc * 0.8;
        const kx = seite * a * 1.15, ky = unten + 0.4 * b + sch * SCHERE_HOCH * g, kz = -cc * 1.35;
        for (let k = 0; k < ARM_PUNKTE; k++) {
          const u = (k + 1) / (ARM_PUNKTE + 1);
          setze(ax + (kx - ax) * u, ay + (ky - ay) * u, az + (kz - az) * u, 0.7, 1);
        }
        const rs = 0.13 * g, offen = 0.4 + 0.6 * sch;
        for (let k = 0; k < SCHERE_PUNKTE; k++) {
          const w = k / SCHERE_PUNKTE * ZWEI_PI;
          const oben = Math.sin(w) > 0 ? 1 + offen * 0.6 : 1;
          setze(kx + rs * 0.8 * Math.cos(w), ky + rs * oben * Math.sin(w), kz, 0.75 + 0.25 * Math.max(0, Math.sin(w)), 1);
        }
      }
      const N = i;
      kamera.projiziere(P, N, this.sx, this.sy, this.tz);
      const licht = F.licht > 0 ? (F.licht < 1 ? F.licht : 1) : 0, band = this.palette;
      for (let k = 0; k < N; k++) {
        const t = this.teil[k], hell = Math.min(1, this.hell[k] * (0.75 + 0.25 * licht) + 0.3 * licht);
        const f = t === 2 ? farbe(band, 0.35 + 0.4 * hell) : t === 1 ? farbe(band, 0.5 + 0.5 * hell) : farbe(band, 0.3 + 0.7 * hell);
        raster.setze(this.sx[k], this.sy[k], this.tz[k], rampenzeichen(0.35 + 0.6 * hell), f, ART_TIER);
      }
    }
  }

  const API = { Krebs3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
