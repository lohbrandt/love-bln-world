// seepferd3d.js – Seepferdchen als beleuchtete Punktwolke: aufrecht, Kopf mit Schnauze, gebogener Rumpf mit
// Ringen, flatternde Rückenflosse, Ringelschwanz. Gezeichnet wie Fisch und Qualle (Art ART_TIER).
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// KOORDINATEN (lokal, vor `lage`; H = groesse = Höhe)
//   y nach oben, x nach vorn (Schnauze; yaw 0 → schaut nach +x), z zur Seite. lage.y ist die Körpermitte.
//   Kopf (0.02, 0.40)·H, Schnauze bis (0.26, 0.34)·H, Rumpf-Mittellinie x = 0.10·sin(πt) − 0.02,
//   y = 0.30 − 0.55·t (t 0…1), Dicke 0.06 + 0.05·sin(πt). Schwanz ab dem Rumpfende, Länge 0.42·H,
//   Richtung α(u) = −π/2 − 0.3 + schwanzRoll·3π·u^1.6: 0 hängt locker nach unten, 1 rollt sich nach vorn ein.
//
// FORM (form, von seepferde.js gesetzt)
//   flosse      Phase der Rückenflosse (rad), die Strahlen flattern seitlich ±0.03·H
//   schwanzRoll 0…1 eingerollt
//   balz        0…1 Farbwechsel: je Punkt eine feste Zufallszahl < balz → palette[1], sonst palette[0]
//               (Dithering statt neuer Farben; die Palette ist mit 128 Farben voll)
//   licht       0…1 zusätzliche Helligkeit (Puls im Takt)
//   zucken      0…1 Schläge seit dem letzten Schlag; zuckStaerke 0…1. Körperkoordinate b: Kopf 0, Rumpf 0.6·t,
//               Schwanz 0.6 + 0.4·u. Die Front liegt bei b = zucken/0.5 (in einem halben Schlag bis in die Spitze),
//               Verschiebung nach vorn (+x) zuckStaerke·0.06·H·exp(−((b − front)/0.15)²)
//   kopf        Winkel (rad) von Kopf, Schnauze und Augen um die Senkrechte durch den Hals (0.02, 0.33)·H;
//               positiv dreht die Schnauze nach +z
//
// LEISTUNG: alle Puffer im Konstruktor; zeichne rechnet Schwanz und Flosse neu und legt nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { stellung, drehe, LICHT, farbe, rampenzeichen, ART_TIER } = R3;

  const RUMPF = 0, KOPF = 1, SCHNAUZE = 2, AUGE = 3, SCHWANZ = 4, FLOSSE = 5;
  const RING = 10, RUMPF_N = 30, SCHWANZ_N = 26, SCHWANZ_RING = 8, KOPF_N = 70, SCHNAUZE_N = 9, SCHNAUZE_RING = 6;
  const STRAHLEN = 9, JE_STRAHL = 6, AUGE_N = 10;
  const SCHWANZ_L = 0.42, STREIFEN = 0.06;
  const ZWEI_PI = 2 * Math.PI;

  const rumpfX = (t) => 0.10 * Math.sin(Math.PI * t) - 0.02;
  const rumpfY = (t) => 0.30 - 0.55 * t;
  const rumpfR = (t) => 0.06 + 0.05 * Math.sin(Math.PI * t);

  class Seepferd3D {
    constructor(seed, dichte = 1, opt = {}) {
      const d = dichte > 0 ? Math.min(1, dichte) : 1, wd = Math.sqrt(d);
      const z = zufallsquelle((seed >>> 0) || 1);
      this.groesse = opt.groesse > 0 ? opt.groesse : 0.5;
      this.palette = opt.palette || ["anemone_orange", "koralle"];
      this.lage = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
      this.form = { flosse: 0, schwanzRoll: 1, balz: 0, licht: 0, zucken: 0, zuckStaerke: 0, kopf: 0 };
      const ring = Math.max(6, Math.round(RING * wd)), rumpfN = Math.max(12, Math.round(RUMPF_N * wd));
      const schwanzN = Math.max(12, Math.round(SCHWANZ_N * wd)), kopfN = Math.max(24, Math.round(KOPF_N * d));
      const N = rumpfN * ring + kopfN + SCHNAUZE_N * SCHNAUZE_RING + 2 * AUGE_N + schwanzN * SCHWANZ_RING + STRAHLEN * JE_STRAHL;
      this.punktzahl = N;
      this.schwanzN = schwanzN;
      this.typ = new Uint8Array(N);
      this.par = new Float32Array(N);      // t (Rumpf, Schnauze), u (Schwanz), Strahl-Anteil (Flosse)
      this.ring = new Float32Array(N);     // Winkel um die Mittellinie bzw. Strahl-Index
      this.dunkel = new Uint8Array(N);     // Ringstreifen
      this.wurf = new Float32Array(N);     // feste Zufallszahl je Punkt (Balz-Dithering)
      this.lok = new Float32Array(3 * N);  // lokale Lage (statische Teile einmal, Schwanz/Flosse je Bild)
      this.lokN = new Float32Array(3 * N);
      this.p = new Float32Array(3 * N);
      this.n = new Float32Array(3 * N);
      this.sx = new Float32Array(N); this.sy = new Float32Array(N); this.tz = new Float32Array(N);
      this.kurve = new Float64Array(3 * (schwanzN + 1));   // Schwanz-Mittellinie: x, y, Richtung α
      const H = this.groesse, L = this.lok, LN = this.lokN;
      let i = 0;
      const setze = (typ, x, y, zz, nx, ny, nz, par, rg, dunkel) => {
        const k = 3 * i;
        this.typ[i] = typ; L[k] = x * H; L[k + 1] = y * H; L[k + 2] = zz * H;
        LN[k] = nx; LN[k + 1] = ny; LN[k + 2] = nz;
        this.par[i] = par; this.ring[i] = rg; this.dunkel[i] = dunkel; this.wurf[i] = z();
        i++;
      };
      // Rumpf: Ringe um die Mittellinie (Normale in der xy-Ebene senkrecht zur Linie, dazu z)
      let bogen = 0;
      for (let a = 0; a < rumpfN; a++) {
        const t = (a + 0.5) / rumpfN, e = 1e-3;
        const tx = rumpfX(t + e) - rumpfX(t - e), ty = rumpfY(t + e) - rumpfY(t - e), tl = Math.hypot(tx, ty);
        const qx = ty / tl, qy = -tx / tl;          // nach vorn zeigende Normale
        if (a > 0) bogen += Math.hypot(rumpfX(t) - rumpfX(t - 1 / rumpfN), rumpfY(t) - rumpfY(t - 1 / rumpfN));
        const r = rumpfR(t), streif = Math.floor(bogen / STREIFEN) % 2;
        for (let b = 0; b < ring; b++) {
          const ph = (b + 0.5 * (a % 2)) / ring * ZWEI_PI, c = Math.cos(ph), s = Math.sin(ph);
          setze(RUMPF, rumpfX(t) + r * c * qx, rumpfY(t) + r * c * qy, r * s * 0.85, c * qx, c * qy, s, t, ph, streif);
        }
      }
      // Kopf: Kugel um (0.02, 0.40), Radius 0.08
      for (let a = 0; a < kopfN; a++) {
        const v = 1 - 2 * (a + 0.5) / kopfN, rr = Math.sqrt(1 - v * v), ph = a * 2.399963;
        const nx = rr * Math.cos(ph), nz = rr * Math.sin(ph);
        setze(KOPF, 0.02 + 0.08 * nx, 0.40 + 0.08 * v, 0.07 * nz, nx, v, nz, 0, 0, 0);
      }
      // Schnauze: Röhre von (0.08, 0.40) nach (0.26, 0.34)
      for (let a = 0; a < SCHNAUZE_N; a++) {
        const t = a / (SCHNAUZE_N - 1), x = 0.08 + 0.18 * t, y = 0.40 - 0.06 * t, r = 0.028 - 0.008 * t;
        for (let b = 0; b < SCHNAUZE_RING; b++) {
          const ph = b / SCHNAUZE_RING * ZWEI_PI, c = Math.cos(ph), s = Math.sin(ph);
          setze(SCHNAUZE, x, y + r * c, r * s, 0, c, s, t, ph, 0);
        }
      }
      // Augen: kleine Scheiben auf beiden Kopfseiten
      for (const seite of [-1, 1]) {
        for (let a = 0; a < AUGE_N; a++) {
          const w = a / AUGE_N * ZWEI_PI, r = a % 2 ? 0.012 : 0.022;
          setze(AUGE, 0.05 + r * Math.cos(w), 0.42 + r * Math.sin(w), seite * 0.072, 0.2, 0, seite, 0, 0, 0);
        }
      }
      // Schwanz und Flosse: Platz frei halten, Lage je Bild
      this.schwanzStart = i;
      for (let a = 0; a < schwanzN; a++) {
        for (let b = 0; b < SCHWANZ_RING; b++) {
          setze(SCHWANZ, 0, 0, 0, 0, 0, 1, (a + 1) / schwanzN, b / SCHWANZ_RING * ZWEI_PI, (a >> 1) % 2);
        }
      }
      this.schwanzSpitze = i - SCHWANZ_RING;       // ein Punkt des letzten Rings
      this.flosseStart = i;
      for (let a = 0; a < STRAHLEN; a++) {
        for (let b = 0; b < JE_STRAHL; b++) setze(FLOSSE, 0, 0, 0, 0, 0, 1, (b + 1) / JE_STRAHL, a, 0);
      }
      // Körperkoordinate b je Punkt (fürs Zucken) und Arbeitspuffer für die getanzte Lage
      this.koerper = new Float32Array(N);
      for (let k = 0; k < N; k++) {
        const t = this.typ[k];
        this.koerper[k] = t === RUMPF ? 0.6 * this.par[k] : t === SCHWANZ ? 0.6 + 0.4 * this.par[k]
          : t === FLOSSE ? 0.6 * (0.35 + 0.35 * this.ring[k] / (STRAHLEN - 1)) : 0;
      }
      this.lokW = new Float32Array(3 * N);
      this.lokNW = new Float32Array(3 * N);
    }

    // Zucken und Kopf auf die lokale Lage legen (lok → lokW, lokN → lokNW).
    tanzen() {
      const H = this.groesse, f = this.form, L = this.lok, LN = this.lokN, W = this.lokW, WN = this.lokNW, N = this.punktzahl;
      const st = Number.isFinite(f.zuckStaerke) ? Math.max(0, Math.min(1, f.zuckStaerke)) : 0;
      const front = (Number.isFinite(f.zucken) ? f.zucken : 0) / 0.5, amp = st * 0.06 * H;
      const k = Number.isFinite(f.kopf) ? f.kopf : 0, c = Math.cos(k), s = Math.sin(k), hx = 0.02 * H;
      for (let i = 0; i < N; i++) {
        const j = 3 * i, t = this.typ[i];
        let x = L[j], z = L[j + 2], nx = LN[j], nz = LN[j + 2];
        if (k !== 0 && (t === KOPF || t === SCHNAUZE || t === AUGE)) {
          const dx = x - hx;
          x = hx + dx * c - z * s; z = dx * s + z * c;
          const n0 = nx; nx = n0 * c - nz * s; nz = n0 * s + nz * c;
        }
        if (amp > 0) { const d = (this.koerper[i] - front) / 0.15; x += amp * Math.exp(-d * d); }
        W[j] = x; W[j + 1] = L[j + 1]; W[j + 2] = z;
        WN[j] = nx; WN[j + 1] = LN[j + 1]; WN[j + 2] = nz;
      }
    }

    radius() { return 0.6 * this.groesse; }

    // Schwanz und Rückenflosse in lokalen Koordinaten nach form neu legen.
    formen() {
      const H = this.groesse, f = this.form, L = this.lok, LN = this.lokN, K = this.kurve, n = this.schwanzN;
      const roll = Number.isFinite(f.schwanzRoll) ? Math.max(0, Math.min(1, f.schwanzRoll)) : 0;
      let x = rumpfX(1), y = rumpfY(1);
      const ds = SCHWANZ_L / n;
      K[0] = x; K[1] = y; K[2] = -Math.PI / 2 - 0.3;
      for (let a = 1; a <= n; a++) {
        const u = a / n, al = -Math.PI / 2 - 0.3 + roll * 3 * Math.PI * Math.pow(u, 1.6);
        x += Math.cos(al) * ds; y += Math.sin(al) * ds;
        K[3 * a] = x; K[3 * a + 1] = y; K[3 * a + 2] = al;
      }
      for (let i = this.schwanzStart; i < this.flosseStart; i++) {
        const a = Math.round(this.par[i] * n), k = 3 * i, ph = this.ring[i];
        const al = K[3 * a + 2], qx = -Math.sin(al), qy = Math.cos(al), c = Math.cos(ph), s = Math.sin(ph);
        const r = 0.035 * (1 - 0.75 * this.par[i]);
        L[k] = (K[3 * a] + r * c * qx) * H; L[k + 1] = (K[3 * a + 1] + r * c * qy) * H; L[k + 2] = r * s * H;
        LN[k] = c * qx; LN[k + 1] = c * qy; LN[k + 2] = s;
      }
      const fl = Number.isFinite(f.flosse) ? f.flosse : 0;
      for (let i = this.flosseStart; i < this.punktzahl; i++) {
        const a = this.ring[i], u = this.par[i], t = 0.35 + 0.35 * a / (STRAHLEN - 1), k = 3 * i;
        const bx = rumpfX(t) - rumpfR(t) * 0.9, by = rumpfY(t);
        L[k] = (bx - 0.085 * u) * H; L[k + 1] = (by + 0.02 * u) * H;
        L[k + 2] = 0.03 * u * Math.sin(fl + 0.8 * a) * H;
        LN[k] = 0; LN[k + 1] = 0; LN[k + 2] = 1;
      }
    }

    zeichne(raster, kamera) {
      this.formen();
      this.tanzen();
      const N = this.punktzahl, P = this.p, NW = this.n, f = this.form;
      stellung(this.lokW, N, P, this.lage);
      drehe(this.lokNW, N, NW, this.lage.yaw || 0, this.lage.pitch || 0);
      kamera.projiziere(P, N, this.sx, this.sy, this.tz);
      const balz = Number.isFinite(f.balz) ? f.balz : 0, licht = Number.isFinite(f.licht) ? Math.max(0, f.licht) : 0;
      const lx = LICHT[0], ly = LICHT[1], lz = LICHT[2], p0 = this.palette[0], p1 = this.palette[1];
      for (let i = 0; i < N; i++) {
        const k = 3 * i, typ = this.typ[i];
        let dl = NW[k] * lx + NW[k + 1] * ly + NW[k + 2] * lz;
        dl = dl > 0 ? dl : 0;
        let fb, glyph;
        if (typ === AUGE) {
          fb = farbe("auge", 0.5); glyph = rampenzeichen(1);
        } else {
          let hell = 0.3 + 0.6 * dl + 0.25 * licht;
          if (this.dunkel[i]) hell -= 0.2;
          if (typ === FLOSSE) hell += 0.15;
          fb = farbe(this.wurf[i] < balz ? p1 : p0, hell);
          glyph = typ === FLOSSE ? rampenzeichen(0.25) : rampenzeichen(0.35 + 0.55 * dl);
        }
        raster.setze(this.sx[i], this.sy[i], this.tz[i], glyph, fb, ART_TIER);
      }
    }
  }

  const API = { Seepferd3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
