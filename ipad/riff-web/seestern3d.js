// seestern3d.js – Seestern auf Sand oder Fels: krabbelt langsam umher, leuchtet auf jedem Schlag (Eins heller),
// rollt beim Knall die Arme ein. Gezeichnet als flache Punktwolke (Art ART_HINTEN), nach der Bodenneigung gekippt.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// KRABBELN (ohne Yuka, so langsam lohnt kein Fahrzeug)
//   Richtung dreht mit geglättetem Rauschen; Tempo 0.03…0.05/s (beim Einrollen weniger); ab 0.8·bereich dreht er
//   zur Mitte zurück, nie weiter als bereich. Die Arme wellen mit dem Weg (Ausschlag 0.15·Armlänge).
// LEUCHTEN
//   Mit Takt: auf jeden neuen Schlag (schlaege zählt hoch), nach eigenem Versatz 0…0.03 s, leuchten = 1 auf der
//   Eins, 0.6 sonst. Ohne Takt am rohen Einsatz (ein.schlag steigt über 0.99) 0.6. Abklingen τ = 0.35·60/bpm
//   (ohne BPM 0.2 s), so liegt es vor dem nächsten Schlag unter 0.15.
//   Farbe: Helligkeit 0.55 + 0.45·leuchten im Band `palette` (auch dunkel gut sichtbar); die Mitte bei leuchten > 0.7 im Band `spitze`.
// KNALL: einrollen → 1 in 0.1 s, danach in 1.5 s zurück (Arme heben sich zur Mitte).
// REGIE (ein.regie, nur Panorama): Blitz → leuchten; Welle erreicht ihn → leuchten 1; Aufbau → einrollen bis 0.7·spannung; Rückkehr → Arme strecken sich in 0.3 s.
//
// `schritt` und `zeichne` legen nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { farbe, rampenzeichen, ART_HINTEN } = R3;

  const ARME = 5, LAENGS = 8, QUER = 3, SCHEIBE = 9;
  const TEMPO_MIN = 0.03, TEMPO_MAX = 0.05, RUECK_AB = 0.8, RUECK_RATE = 2;
  const WELLE = 0.15, VERSATZ_MAX = 0.03, EINS = 1, SCHLAG = 0.6, TAU_ANTEIL = 0.35, TAU_OHNE = 0.2;
  const ROLL_EIN = 0.1, ROLL_TAU = 0.03, ROLL_ZURUECK = 1.5;
  const SPANNUNG_ROLL = 0.7, SPANNUNG_TAU = 0.5, STRECK_TAU = 0.08;   // Regie: Aufbau und Rückkehr
  const ZWEI_PI = 2 * Math.PI;
  const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  class Seestern3D {
    constructor(seed, opt = {}) {
      this.zufall = zufallsquelle((seed >>> 0) || 1);
      const z = this.zufall;
      this.groesse = opt.groesse > 0 ? opt.groesse : 0.42;
      this.palette = opt.palette || "anemone_orange";
      this.bereich = opt.bereich > 0 ? opt.bereich : 0.5;
      const d = opt.dichte > 0 ? Math.min(1, opt.dichte) : 1;
      this.mx = +opt.x || 0; this.mz = +opt.z || 0;
      this.lage = { x: this.mx, y: 0, z: this.mz, yaw: z() * ZWEI_PI };
      this.leuchten = 0; this.einrollen = 0; this.welleVorher = NaN;
      this.versatz = z() * VERSATZ_MAX;
      this.warten = 0; this.wartet = false; this.ziel = 0; this.letzterSchlag = -1; this.rohVorher = 0;
      this.knallZeit = Infinity;
      this.dreh = 0; this.tempoPhase = z() * ZWEI_PI; this.armPhase = z() * ZWEI_PI;
      this.gx = 0; this.gz = 0;
      this.laengs = Math.max(4, Math.round(LAENGS * Math.sqrt(d)));
      const N = this.punktzahl = SCHEIBE + ARME * this.laengs * QUER;
      this.p = new Float32Array(3 * N);
      this.sx = new Float32Array(N); this.sy = new Float32Array(N); this.tz = new Float32Array(N);
      this.hell = new Float32Array(N);
      this.mitte = new Uint8Array(N);
    }

    // Zustand eines alten Seesterns übernehmen (neue Dichte, gleiche Lage und gleiches Leuchten).
    uebernehme(alt) {
      Object.assign(this.lage, alt.lage);
      for (const k of ["zufall", "mx", "mz", "leuchten", "einrollen", "versatz", "warten", "wartet", "ziel", "letzterSchlag",
        "rohVorher", "knallZeit", "dreh", "tempoPhase", "armPhase", "gx", "gz"]) this[k] = alt[k];
      return this;
    }

    schritt(dt, ein, boden) {
      dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
      if (dt <= 0) return this;
      const e = ein || {}, L = this.lage, z = this.zufall;
      const bd = typeof boden === "function" ? boden : () => 0;

      // Leuchten: Abklingen, dann neuer Schlag (mit Versatz)
      const bpm = e.taktAn && e.bpm > 0 ? e.bpm : 0;
      this.leuchten *= Math.exp(-dt / (bpm > 0 ? TAU_ANTEIL * 60 / bpm : TAU_OHNE));
      if (bpm > 0) {
        if (e.schlaege !== this.letzterSchlag) {
          this.letzterSchlag = e.schlaege;
          this.ziel = (e.schlaege - 1) % 4 === 0 ? EINS : SCHLAG;
          this.warten = this.versatz - (e.takt || 0) * 60 / bpm; this.wartet = true;
        }
      } else {
        this.letzterSchlag = -1;
        const roh = +e.schlag || 0;
        if (roh > 0.99 && this.rohVorher <= 0.99) { this.ziel = SCHLAG; this.warten = this.versatz; this.wartet = true; }
        this.rohVorher = roh;
      }
      if (this.wartet) {
        if (this.warten <= 0) { this.leuchten = Math.max(this.leuchten, this.ziel); this.wartet = false; }
        else this.warten -= dt;
      }

      // Regie (nur Panorama): der Blitz lässt den Stern aufleuchten
      const reg = e.regie || null;
      if (reg && reg.blitz > this.leuchten) this.leuchten = reg.blitz;
      // Welle: erreicht die Front den Stern, blitzt er auf
      const welle = reg ? reg.welleX : NaN, welleVor = this.welleVorher;
      this.welleVorher = welle;
      if (welle === welle && this.lage.x <= welle && (welleVor !== welleVor || this.lage.x > welleVor)) this.leuchten = 1;

      // Knall: einrollen. Regie: im Aufbau halb einrollen (mit der Spannung), bei der Rückkehr sofort strecken.
      if (e.knall) this.knallZeit = 0;
      const spannung = reg ? SPANNUNG_ROLL * reg.spannung : 0;
      if (this.knallZeit < ROLL_EIN) {
        this.einrollen += (1 - this.einrollen) * (1 - Math.exp(-dt / ROLL_TAU));
        this.knallZeit += dt;
      } else if (spannung > this.einrollen) {
        this.einrollen += (spannung - this.einrollen) * (1 - Math.exp(-dt / SPANNUNG_TAU));
      } else {
        this.einrollen = Math.max(spannung, this.einrollen - dt / ROLL_ZURUECK);
      }
      if (reg && reg.wild > 0.9) this.einrollen *= Math.exp(-dt / STRECK_TAU);

      // Krabbeln
      this.dreh += ((z() - 0.5) * 1.5 - this.dreh) * (1 - Math.exp(-dt / 1.5));
      let yaw = L.yaw + this.dreh * dt;
      const ax = L.x - this.mx, az = L.z - this.mz, r = Math.hypot(ax, az);
      if (r > RUECK_AB * this.bereich) {
        const zur = Math.atan2(az, -ax);        // Richtung zur Mitte (yaw 0 → +x, +90° → −z)
        yaw += winkel(zur - yaw) * Math.min(1, RUECK_RATE * dt);
      }
      L.yaw = winkel(yaw);
      this.tempoPhase += dt * 0.7;
      const v = (TEMPO_MIN + (TEMPO_MAX - TEMPO_MIN) * (0.5 + 0.5 * Math.sin(this.tempoPhase))) * (1 - this.einrollen);
      let nx = L.x + Math.cos(L.yaw) * v * dt, nz = L.z - Math.sin(L.yaw) * v * dt;
      const nr = Math.hypot(nx - this.mx, nz - this.mz);
      if (nr > this.bereich) { const f = this.bereich / nr; nx = this.mx + (nx - this.mx) * f; nz = this.mz + (nz - this.mz) * f; }
      this.armPhase += Math.hypot(nx - L.x, nz - L.z) / this.groesse * 6;
      L.x = nx; L.z = nz;
      L.y = bd(L.x, L.z);
      const h = 0.05;
      this.gx = (bd(L.x + h, L.z) - bd(L.x - h, L.z)) / (2 * h);
      this.gz = (bd(L.x, L.z + h) - bd(L.x, L.z - h)) / (2 * h);
      return this;
    }

    zeichne(raster, kamera) {
      const L = this.lage, P = this.p, R = 0.5 * this.groesse, er = this.einrollen;
      const gx = this.gx, gz = this.gz, x0 = L.x, y0 = L.y, z0 = L.z;
      let i = 0;
      const setze = (dx, h, dz, hell, mitte) => {
        const k = 3 * i;
        P[k] = x0 + dx; P[k + 1] = y0 + gx * dx + gz * dz + h; P[k + 2] = z0 + dz;
        this.hell[i] = hell; this.mitte[i] = mitte; i++;
      };
      // Mittelscheibe
      setze(0, 0.02, 0, 1, 1);
      for (let a = 0; a < SCHEIBE - 1; a++) {
        const w = L.yaw + a / (SCHEIBE - 1) * ZWEI_PI, rr = 0.22 * R;
        setze(Math.cos(w) * rr, 0.015, -Math.sin(w) * rr, 0.9, 1);
      }
      // Arme
      const n = this.laengs;
      for (let j = 0; j < ARME; j++) {
        const a = L.yaw + j * ZWEI_PI / ARME, ca = Math.cos(a), sa = Math.sin(a);
        for (let k = 0; k < n; k++) {
          const u = (k + 1) / n, r = (0.2 + 0.8 * u) * R * (1 - 0.3 * er);
          const welle = WELLE * R * u * Math.sin(this.armPhase + 1.3 * j + 2 * u);
          const breit = (1 - u) * 0.18 * R + 0.012, hoch = 0.012 + er * u * u * R * 0.9;
          for (let c = -1; c <= 1; c++) {
            const q = welle + c * breit;
            // längs (cos a, −sin a), quer (sin a, cos a)
            setze(ca * r + sa * q, hoch + (c === 0 ? 0.006 : 0), -sa * r + ca * q, c === 0 ? 1 : 0.85, u < 0.3 ? 1 : 0);
          }
        }
      }
      const N = i;
      kamera.projiziere(P, N, this.sx, this.sy, this.tz);
      const l = this.leuchten > 0 ? Math.min(1, this.leuchten) : 0, spitze = l > 0.7;
      const glyph = rampenzeichen(0.5 + 0.4 * l);
      for (let k = 0; k < N; k++) {
        const hell = (0.55 + 0.45 * l) * this.hell[k];
        const fb = spitze && this.mitte[k] ? farbe("spitze", 0.5 + 0.5 * l) : farbe(this.palette, hell);
        raster.setze(this.sx[k], this.sy[k], this.tz[k], glyph, fb, ART_HINTEN);
      }
    }
  }

  const API = { Seestern3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
