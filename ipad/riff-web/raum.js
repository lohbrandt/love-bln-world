// raum.js – Raum, Drehung und Kamera für die 3D-Fassung des Riffs.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// KOORDINATEN (Welt)
//   x nach rechts, y nach oben, z vom Betrachter weg: größeres z = weiter weg.
//   Weltursprung = Anemonenfuß (Mitte des Hügels, auf dem Boden).
//   Fische schwimmen also bei y > 0 über dem Ursprung, z < 0 liegt vor der Anemone.
//
// RASTER (Bild, in Zellen)
//   sx = Spalte (0 links), sy = Zeile (0 oben). Zellen sind 8.4×14 px, also etwa 1:1.67.
//   Der Blickpunkt der Kamera (kx, ky, kz) liegt bei sx = spalten/2 und sy = 0.6·zeilen.
//   Die Kamera folgt dem großen Fisch in x voll, in y zur Hälfte, in z gedämpft (τ 1.5 s, mit
//   Mindestabstand NAH_MIN: der Blickpunkt weicht zurück, damit der Fisch nie das Bild füllt), schwenkt dabei um die
//   Anemone (Orbit, yaw = 0.12·kx, höchstens ±0.5) und ist um 0.25 rad nach unten geneigt:
//   der Boden reicht perspektivisch nach hinten, die Anemone (y = 0) sitzt im unteren Drittel.
//
// MASSSTAB
//   Eine Welteinheit ist 0.42·zeilen Zellen hoch und 1.67× so viele Zellen breit
//   (bei Tiefe 0). Bei schmalen Rastern (Split View) wird der Maßstab so begrenzt,
//   dass etwa 3.4 Welteinheiten in die Breite passen (142×59 bleibt unverändert).
//   Perspektive: Faktor CAM_D / (CAM_D + z). Die Tiefe (Ausgabe `tiefe`) ist das z
//   im Kamerasystem relativ zum Blickpunkt, kleiner = näher.
//
// DREHUNG
//   Erst um z (pitch), dann um y (yaw), dann verschieben. yaw = +90° dreht +x nach -z.
(function (wurzel) {
  "use strict";

  const CAM_D = 7;
  const LICHT = (() => {
    const l = Math.hypot(-0.45, 0.75, -0.48);
    return new Float32Array([-0.45 / l, 0.75 / l, -0.48 / l]);
  })();
  const ZELLE_BREIT = 1.67;           // Zellenhöhe / Zellenbreite
  const MASS_JE_ZEILE = 0.42;
  const BREITE_EINHEITEN = 3.4;       // so viele Welteinheiten sollen mindestens in die Breite passen
  const BLICK_Y = 0.6;                // Zeile des Blickpunkts (Anteil der Rasterhöhe von oben)
  const START_KY = 0.75;              // Blickhöhe am Anfang: halbe übliche Fischhöhe
  const NEIGUNG = 0.25;               // Kamera schaut leicht nach unten
  const ORBIT = 0.12, ORBIT_MAX = 0.5;
  const VORHALT = 0.15;               // Blick eilt in Schwimmrichtung voraus (s)
  const HOEHE_FOLGT = 0.5;
  const FOLGE_ZEIT = 0.8;
  const TIEFE_ZEIT = 1.5;             // z folgt träger als x (s)
  const NAH_MIN = 1.2;                // so weit darf das Ziel höchstens vor den Blickpunkt rücken (Welteinheiten, in z)
  const NAH_ZEIT = 0.15;              // so schnell weicht der Blickpunkt zurück (s)

  // Dreht n Punkte (xyz hintereinander) erst um z (pitch), dann um y (yaw); danach optional verschieben.
  function drehenUndSchieben(p, n, aus, yaw, pitch, ox, oy, oz) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const x = p[k], y = p[k + 1], z = p[k + 2];
      const x1 = x * cp - y * sp, y1 = x * sp + y * cp;
      aus[k] = x1 * cy + z * sy + ox;
      aus[k + 1] = y1 + oy;
      aus[k + 2] = -x1 * sy + z * cy + oz;
    }
  }

  function stellung(p, n, aus, lage) {
    drehenUndSchieben(p, n, aus, lage.yaw || 0, lage.pitch || 0, lage.x || 0, lage.y || 0, lage.z || 0);
  }

  function drehe(p, n, aus, yaw, pitch) {
    drehenUndSchieben(p, n, aus, yaw, pitch, 0, 0, 0);
  }

  class Kamera {
    // opt.zellenJeEinheit: fester Maßstab (Panorama, siehe welt.js) statt des Maßstabs aus der Rastergröße.
    constructor(spalten, zeilen, opt = {}) {
      this.spalten = spalten;
      this.zeilen = zeilen;
      this.steht = false;     // stehende Kamera (Panorama): folge ändert nichts
      this.kx = 0;            // gedämpfter Blickpunkt (Welteinheiten): folgt dem Fisch in x voll, in y zur Hälfte, in z gedämpft
      this.ky = START_KY;
      this.kz = 0;
      this.yaw = 0;           // Orbit um die Anemone (rad), aus kx
      this.pitch = NEIGUNG;   // Neigung nach unten (rad); 0 = waagrecht
      this.zoom = 1;
      this.mitteX = spalten / 2;
      this.mitteY = BLICK_Y * zeilen;
      const sy = opt.zellenJeEinheit > 0 ? opt.zellenJeEinheit
        : Math.min(MASS_JE_ZEILE * zeilen, spalten / (ZELLE_BREIT * BREITE_EINHEITEN));
      this.skalaY = sy;
      this.skalaX = sy * ZELLE_BREIT;
    }

    // Stellt die Kamera fest auf den Blickpunkt (Panorama): kein Orbit, kein Zoom, folge ist danach wirkungslos.
    stehe(kx, ky, kz) {
      this.kx = kx; this.ky = ky; this.kz = kz; this.yaw = 0; this.zoom = 1; this.steht = true;
    }

    // Folgt dem Ziel [x,y,z] gedämpft (0.8 s): x mit Vorhalt 0.15·vx in Schwimmrichtung, y zur Hälfte,
    // z träge (1.5 s) mit Mindestabstand NAH_MIN (Blickpunkt weicht in 0.15 s zurück).
    // Der Orbit um die Anemone ergibt sich aus kx: yaw = clamp(0.12·kx, ±0.5).
    folge(ziel, dt, zoom = 1, vx = 0) {
      if (this.steht) return;
      const a = 1 - Math.exp(-Math.min(Math.max(dt, 0), 0.1) / FOLGE_ZEIT);
      const zx = Number.isFinite(ziel[0]) ? ziel[0] : 0, zy = Number.isFinite(ziel[1]) ? ziel[1] : 0;
      const zz = Number.isFinite(ziel[2]) ? ziel[2] : 0, v = Number.isFinite(vx) ? vx : 0;
      this.kx += (zx + VORHALT * v - this.kx) * a;
      this.ky += (HOEHE_FOLGT * zy - this.ky) * a;
      this.kz += (zz - this.kz) * (1 - Math.exp(-Math.min(Math.max(dt, 0), 0.1) / TIEFE_ZEIT));
      // Mindestabstand: Ziel nie näher als NAH_MIN vor dem Blickpunkt (sonst füllt der Fisch das Bild).
      const grenze = zz + NAH_MIN;
      if (this.kz > grenze) this.kz += (grenze - this.kz) * (1 - Math.exp(-Math.min(Math.max(dt, 0), 0.1) / NAH_ZEIT));
      this.yaw = Math.max(-ORBIT_MAX, Math.min(ORBIT_MAX, ORBIT * this.kx));
      this.zoom += ((Number.isFinite(zoom) ? zoom : 1) - this.zoom) * a;
    }

    // Schreibt Spalte, Zeile und Tiefe für n Punkte in die übergebenen Arrays.
    // Welt → erst Orbit um die y-Achse durch die Anemone (yaw), dann Neigung um die x-Achse (pitch),
    // dann relativ zum ebenso gedrehten Blickpunkt. Tiefe = Kamera-z relativ zum Blickpunkt (kleiner = näher),
    // so bleibt der verfolgte Fisch gleich groß, die Anemone wird beim Wegschwenken kleiner.
    projiziere(p, n, sx, sy, tiefe) {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const bx1 = this.kx * c + this.kz * s, bz1 = -this.kx * s + this.kz * c;
      const bx = bx1, by = this.ky * cp + bz1 * sp, bz = -this.ky * sp + bz1 * cp;
      const mx = this.mitteX, my = this.mitteY, fx = this.skalaX * this.zoom, fy = this.skalaY * this.zoom;
      for (let i = 0, k = 0; i < n; i++, k += 3) {
        const x = p[k], y = p[k + 1], z = p[k + 2];
        const z1 = -x * s + z * c;
        const xv = x * c + z * s - bx, yv = y * cp + z1 * sp - by, zv = -y * sp + z1 * cp - bz;
        let nenner = CAM_D + zv;
        if (nenner < 0.5) nenner = 0.5;                // hinter oder an der Kamera: nicht explodieren
        const f = CAM_D / nenner;
        sx[i] = mx + xv * fx * f;
        sy[i] = my - yv * fy * f;
        tiefe[i] = zv;
      }
    }
  }

  const API = { CAM_D, LICHT, stellung, drehe, Kamera };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
