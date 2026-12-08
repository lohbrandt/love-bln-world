// qualle3d.js – Besuch einer hellen Ohrenqualle im Riff: kommt ab und zu bei Musik von oben links oder rechts,
// tanzt 15–25 s im Takt (Puls am Taktraster, die Eins stärker) und fliegt mit einer starken Kontraktion
// schräg nach oben zur näheren Seite aus dem Bild, nie nach unten. Ein Knall löst den Abgang sofort aus.
// Gezeichnet wird sie wie die Fische als Punktwolke mit Licht (Palette "qualle", Art ART_QUALLE).
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// opt: { ersterBesuch, pause: [min, max] }   pause = s Musik zwischen zwei Besuchen (Vorgabe 60…180)
// REGIE (ein.regie, Panorama): im Aufbau Puls auf Halbschlägen und dicht beim Blick, ein Knall lässt sie dann
//   nicht gehen; erreicht sie die Welle (welleX), pulsiert sie wie auf der Eins; bei der Rückkehr eine starke Kontraktion (breite 0.6), sie schießt hoch und bleibt.
//
// BLICK
//   Die Kamera folgt dem großen Fisch durch die ganze Welt. Darum lebt die Qualle relativ zum Blickpunkt
//   der Kamera (ein.kx, ein.ky; fehlen sie: x 0, y 1): sie folgt ihm geglättet (τ 1.5 s, ohne Sprung),
//   x und y unten sind Abstände zu diesem geglätteten Blick (z bleibt in der Welt). Schwingt die Kamera
//   weit (Tanzkreis der Fische), folgt sie im Tanz schneller (τ 0.3 s, nur der Teil über |x − kx| 1.35
//   bzw. y − ky 1.25), damit sie im Bild bleibt. Liegt sie mehr als 1.0 vor dem Blick in der Tiefe (ein.kz),
//   rückt sie mit (≤ 1.5/s).
//
// ABLAUF (phase)
//   weg     warten zählt nur bei musik && !knall (die Szene meldet in flucht/ruhen keine Musik);
//           bei 0 → kommen (Start Blick-x ±3.5…5, Blick-y + 2.2, z −0.5…1: oben links oder rechts im Bild).
//   kommen  gleitet in 2–3 s auf Blick-y + 0.6…1.0 (nie unter y 1.2) und Blick-x ±0.8…1.3 herab.
//   tanzen  15–25 s. Puls je Schlag (taktAn: wenn `schlaege` weiterzählt, Eins bei (schlaege − 1) % 4 = 0;
//           sonst am rohen Einsatz von k.schlag, eigene Zählung). breite zieht sich in 0.08 s auf 0.8
//           (Eins 0.72) zusammen, Schub nach oben und Lichtstoß; danach öffnet sie (τ 0.25 s) und sinkt
//           leicht zur Schwebehöhe zurück, nie unter y 1.2. Treibt langsam in x (höchstens 0.3/s, Abstand
//           zum Blick 0.5…1.4) und meidet die Fischkugeln.
//   gehen   eine starke Kontraktion (breite 0.6), vy ≥ 2 (steigt nur), vx zur näheren Bildseite (|vx| ≥ 1);
//           bei y > Blick-y + 2.6 oder |x − Blick-x| > 6.5 → weg, nächster Besuch in 60–180 s.
//           Auslöser: Tanzende, Knall oder Stille > 4 s (k.stille) im Kommen oder Tanzen.
//
// MUNDARME
//   4 Federketten zu je 8 Punkten (Länge 0.45), in Glocken-Koordinaten (relativ zu lage) gerechnet: die
//   Beschleunigung der Glocke wirkt als Scheinkraft, so bleiben die Spitzen beim Puls zurück und schwingen
//   nach. Unterschritte höchstens 1/120 s, damit 60 und 120 Hz gleich aussehen.
//
// LEISTUNG
//   Alle Puffer entstehen im Konstruktor; schritt und zeichne legen nichts an.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { LICHT, farbe, rampenzeichen, strichzeichen, GLYPHEN, ART_QUALLE } = R3;

  // Besuch
  const WARTEN_MIN = 60, WARTEN_MAX = 180;
  // Lagen relativ zum geglätteten Blickpunkt der Kamera (x, y); z in der Welt
  const BLICK_TAU = 1.5;             // s, so träge folgt die Qualle dem Blick
  const BLICK_X = 0, BLICK_Y = 1;    // Blick, wenn die Eingabe keinen nennt
  const SICHT_X = 1.35, SICHT_HOCH = 1.25, SICHT_TAU = 0.3;
  const SICHT_TIEFE = 1.0, SICHT_TIEFE_V = 1.5;   // höchstens so weit vor dem Blick (z), so schnell rückt sie nach   // im Tanz: weiter weg vom echten Blick → schneller folgen
  const SCHWEBE_TAU = 3;             // s, gehobene Schwebehöhe kehrt zur gewählten zurück
  const START_Y = 3.2;               // Weltlage vor dem ersten Besuch
  const START_HOCH = 2.2, START_X_MIN = 3.5, START_X_MAX = 5, START_Z_MIN = -0.5, START_Z_MAX = 1;
  const KOMMEN_MIN = 2, KOMMEN_MAX = 3;
  const SCHWEBE_MIN = 0.6, SCHWEBE_MAX = 1.0, ZIEL_X_MIN = 0.8, ZIEL_X_MAX = 1.3;
  const TANZ_MIN = 15, TANZ_MAX = 25;
  const STILLE_MAX = 4;              // s Stille, dann geht sie
  const BODEN = 1.2;                 // nie tiefer (über den Spitzen der Anemone)
  const RAUS_HOCH = 2.6, RAUS_X = 6.5;
  // Puls (wie quallen.js)
  const SCHLAG_SCHWELLE = 0.99;
  const PULS_ABSTAND = 0.25;         // s, mindestens zwischen zwei Pulsen
  const ZIEHEN = 0.08;               // s bis zur vollen Kontraktion
  const OEFFNEN = 0.25;              // τ der Erholung
  const KONTRAKTION = 0.2;           // breite 1 → 0.8 (Eins: ×EINS)
  const EINS = 1.4;
  const SCHUB = 0.5;                 // Welteinheiten/s je Puls
  const STOSS_TAU = 0.15;            // Lichtstoß klingt ab
  const FEDER = 4, DAEMPFUNG = 2.5;  // zieht y zur Schwebehöhe zurück (1/s², 1/s)
  const SINKEN = 0.08;               // Ruhelage liegt so weit unter der Schwebehöhe: zwischen den Pulsen sinkt sie
  const TREIBEN = 0.3;               // höchstens so schnell in x (Welteinheiten/s)
  const TREIB_INNEN = 0.5, TREIB_AUSSEN = 1.4, TREIB_AUFBAU = 0.8;
  const RUECK_VY = 3.2, RUECK_HOCH = 0.9;   // Regie: Rückkehr des Basses   // Abstand zum Blick in x: dazwischen treibt sie
  const AUSWEICHEN = 0.35;           // Abstand zur Fischkugel (zusätzlich zu ihrem Halbmesser)
  // Abgang
  const ABGANG_BREITE = 0.6, ABGANG_VY = 2.5, ABGANG_VX = 1.4, ABGANG_STOSS = 1.5, ABGANG_STEIGEN = 0.6;
  // Gestalt
  const R = 0.22;                    // Glockenhalbmesser
  const N_GLOCKE = 720, RINGE = 4, RING_PUNKTE = 28, RAND_PUNKTE = 110;
  const RING_THETA = 0.72, RING_R = 0.32;   // Ringmitte (Polwinkel) und Ringhalbmesser (rad auf der Glocke)
  const ARME = 4, GLIEDER = 8, ARM_LAENGE = 0.45, GLIED = ARM_LAENGE / (GLIEDER - 1), ARM_WURZEL = 0.07;
  const RUHE_LAENGE = 0.95, ARM_STEIFE = 10, ARM_DAEMPFUNG = 3, ARM_WELLE = 0.05, ARM_SCHRITT = 1 / 120;
  const SCHEIN_MAX = 40;             // Scheinkraft begrenzen (Welteinheiten/s²)
  const ZWISCHEN = 4;                // gezeichnete Zwischenpunkte je Armglied
  const N_PUNKTE = N_GLOCKE + RINGE * RING_PUNKTE + RAND_PUNKTE + ARME * GLIEDER;
  const T_GLOCKE = 0, T_RING = 1, T_RAND = 2, T_ARM = 3;
  const IDX_O = GLYPHEN.indexOf("o");

  const endlich = (v, d) => (Number.isFinite(v) ? v : d);
  const glatt = (s) => s * s * (3 - 2 * s);

  class Qualle3D {
    constructor(seed, opt = {}) {
      this.zufall = zufallsquelle((seed >>> 0) || 1);
      const ersterBesuch = opt && Number.isFinite(opt.ersterBesuch) ? Math.max(0, opt.ersterBesuch) : null;
      const p = opt && Array.isArray(opt.pause) && opt.pause[0] >= 0 && opt.pause[1] >= opt.pause[0] ? opt.pause : null;
      this.pauseMin = p ? p[0] : WARTEN_MIN; this.pauseMax = p ? p[1] : WARTEN_MAX;   // s zwischen zwei Besuchen
      this.phase = "weg";
      this.warten = ersterBesuch !== null ? ersterBesuch : this.zufall.zwischen(this.pauseMin, this.pauseMax);
      this.aufbauUhr = 0;            // Regie: Halbschläge im Aufbau
      this.welleVorher = NaN;        // Regie: Lage der Welle im letzten Bild
      this.lage = { x: 0, y: START_Y, z: 0 };
      this.vx = 0; this.vy = 0;
      this.breite = 1;               // Glockenbreite relativ, 1 = offen
      this.stoss = 0;                // Lichtstoß (Eins 1.4, Abgang 1.5)
      this.zeit = 0;                 // läuft immer (Mundarm-Welle)
      // Kommen
      this.blickX = BLICK_X; this.blickY = BLICK_Y;   // geglätteter Blickpunkt der Kamera
      this.startX = 0; this.startY = START_HOCH; this.zielX = 0; this.zielY = SCHWEBE_MIN;   // relativ zum Blick
      this.fortschritt = 0; this.kommDauer = KOMMEN_MIN;
      this.versatzX = 0; this.versatzY = 0;   // Ausweichen während des Kommens
      // Tanzen
      this.tanzRest = 0; this.schwebe = SCHWEBE_MIN; this.relX = 0; this.relY = SCHWEBE_MIN;
      this.treibPhase = 0; this.treibTempo = 0.5;
      // Puls
      this.ziehen = 0; this.zielBreite = 1;
      this.schlagVorher = 0; this.schlaegeVorher = 0; this.eigeneSchlaege = 0; this.seitPuls = PULS_ABSTAND;
      // Scheinkraft für die Arme
      this.vxAlt = 0; this.vyAlt = 0;

      // Mundarme in Glocken-Koordinaten: Lage und Geschwindigkeit je Punkt
      const nArm = ARME * GLIEDER;
      this.arm = new Float32Array(3 * nArm);
      this.armV = new Float32Array(3 * nArm);
      this.armRuhe = new Float32Array(3 * nArm);
      this.armWinkel = new Float32Array(ARME);
      for (let a = 0; a < ARME; a++) this.armWinkel[a] = Math.PI / 8 + a * Math.PI / 2 + this.zufall.zwischen(-0.15, 0.15);   // von vorn alle vier sichtbar
      this.armRuhelage(1);
      this.arm.set(this.armRuhe);

      // Gestalt (lokal, Einheitsmaß): Punkt, Normale, Typ
      this.basis = new Float32Array(3 * N_PUNKTE);
      this.basisN = new Float32Array(3 * N_PUNKTE);
      this.typ = new Uint8Array(N_PUNKTE);
      this.p = new Float32Array(3 * N_PUNKTE);
      this.sx = new Float32Array(N_PUNKTE);
      this.sy = new Float32Array(N_PUNKTE);
      this.tz = new Float32Array(N_PUNKTE);
      const B = this.basis, BN = this.basisN;
      let i = 0;
      const punkt = (x, y, z, nx, ny, nz, typ) => {
        const k = 3 * i;
        B[k] = x; B[k + 1] = y; B[k + 2] = z; BN[k] = nx; BN[k + 1] = ny; BN[k + 2] = nz;
        this.typ[i++] = typ;
      };
      // Ringe und Rand zuerst und etwas außerhalb der Glocke: sie gewinnen im Tiefenpuffer
      for (let r = 0; r < RINGE; r++) {
        const phi0 = Math.PI / 4 + r * Math.PI / 2;
        // Mitte des Rings auf der Kugel, dazu zwei Tangenten
        const mx = Math.sin(RING_THETA) * Math.cos(phi0), my = Math.cos(RING_THETA), mz = Math.sin(RING_THETA) * Math.sin(phi0);
        const ax = Math.cos(RING_THETA) * Math.cos(phi0), ay = -Math.sin(RING_THETA), az = Math.cos(RING_THETA) * Math.sin(phi0);
        const bx = -Math.sin(phi0), by = 0, bz = Math.cos(phi0);
        for (let j = 0; j < RING_PUNKTE; j++) {
          const w = 2 * Math.PI * j / RING_PUNKTE, c = Math.cos(w) * RING_R, s = Math.sin(w) * RING_R * 0.8;
          let x = mx + c * ax + s * bx, y = my + c * ay + s * by, z = mz + c * az + s * bz;
          const l = Math.hypot(x, y, z);
          x /= l; y /= l; z /= l;
          punkt(1.04 * x, 1.04 * y, 1.04 * z, x, y, z, T_RING);
        }
      }
      for (let j = 0; j < RAND_PUNKTE; j++) {
        const w = 2 * Math.PI * j / RAND_PUNKTE, c = Math.cos(w), s = Math.sin(w);
        punkt(1.05 * c, 0.02, 1.05 * s, c, 0, s, T_RAND);
      }
      // Glocke: Halbkugel (y ≥ 0), Fibonacci-Verteilung
      for (let j = 0; j < N_GLOCKE; j++) {
        const y = 1 - (j + 0.5) / N_GLOCKE, ru = Math.sqrt(1 - y * y), ph = j * 2.399963;
        const x = Math.cos(ph) * ru, z = Math.sin(ph) * ru;
        punkt(x, y, z, x, y, z, T_GLOCKE);
      }
      this.armStart = i;
      for (let j = 0; j < ARME * GLIEDER; j++) punkt(0, 0, 0, 0, -1, 0, T_ARM);
    }

    // Ruhelage der Mundarme (Glocken-Koordinaten): hängen von der Unterseite, seitlich gewellt
    armRuhelage(breite) {
      const RU = this.armRuhe, t = this.zeit;
      for (let a = 0; a < ARME; a++) {
        const w = this.armWinkel[a], c = Math.cos(w), s = Math.sin(w);
        for (let j = 0; j < GLIEDER; j++) {
          const k = 3 * (a * GLIEDER + j), u = j / (GLIEDER - 1);
          const welle = ARM_WELLE * u * Math.sin(2 * Math.PI * 0.55 * t - 2.6 * u * Math.PI + a * 1.7);
          const aus = ARM_WURZEL * breite * (1 - 0.3 * u) + 0.02 * u;
          RU[k] = c * aus + welle;                 // Welle quer zum Blick, damit sie im Bild sichtbar ist
          RU[k + 1] = -0.02 - j * GLIED * RUHE_LAENGE;
          RU[k + 2] = s * aus + 0.3 * welle;
        }
      }
    }

    // Mittlerer Abstand Wurzel → Spitze der Mundarme (für Tests und Feinschliff)
    armLaenge() {
      const A = this.arm;
      let summe = 0;
      for (let a = 0; a < ARME; a++) {
        const k0 = 3 * a * GLIEDER, k1 = 3 * (a * GLIEDER + GLIEDER - 1);
        summe += Math.hypot(A[k1] - A[k0], A[k1 + 1] - A[k0 + 1], A[k1 + 2] - A[k0 + 2]);
      }
      return summe / ARME;
    }

    puls(staerke) {
      this.ziehen = ZIEHEN;
      this.zielBreite = 1 - KONTRAKTION * staerke;
      this.vy += SCHUB * staerke;
      if (staerke > this.stoss) this.stoss = staerke;
      this.seitPuls = 0;
    }

    abgang() {
      this.phase = "gehen";
      this.ziehen = ZIEHEN;
      this.zielBreite = ABGANG_BREITE;
      this.vy = Math.max(ABGANG_VY, this.vy);
      this.vx = (this.lage.x < this.blickX ? -1 : 1) * ABGANG_VX;   // zur näheren Bildseite
      this.stoss = ABGANG_STOSS;
    }

    // Fischkugeln ausweichen: schiebt lage aus jeder Kugel (Halbmesser r + AUSWEICHEN) heraus, weich.
    ausweichen(dt, fische) {
      if (!fische) return;
      const L = this.lage, a = 1 - Math.exp(-dt / 0.12);
      for (let i = 0; i < fische.length; i++) {
        const f = fische[i];
        if (!f) continue;
        const fx = f.x, fy = f.y, fz = f.z, fr = endlich(f.r, 0);
        if (!(Number.isFinite(fx) && Number.isFinite(fy) && Number.isFinite(fz))) continue;
        let dx = L.x - fx, dy = L.y - fy, dz = L.z - fz;
        let d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const min = fr + AUSWEICHEN;
        if (d >= min) continue;
        if (d < 1e-6) { dx = L.x >= 0 ? 1 : -1; dy = 0; dz = 0; d = 1; }
        // Weiter innen als die halbe Spanne: sofort an die Grenze, sonst weich
        const tief = min - d, schub = d < min - 0.15 ? tief : tief * a;
        L.x += dx / d * schub; L.y += dy / d * schub; L.z += dz / d * schub;
      }
    }

    schritt(dt, k, ein) {
      dt = Number.isFinite(dt) ? (dt > 0 ? (dt < 0.1 ? dt : 0.1) : 0) : 0;
      if (dt === 0) return;
      this.zeit += dt;
      const reg = ein && ein.regie ? ein.regie : null, aufbau = !!reg && reg.abschnitt === "aufbau";
      const welle = reg ? reg.welleX : NaN, welleVor = this.welleVorher;
      this.welleVorher = welle;
      const musik = !!(ein && ein.musik) || aufbau;
      // Im Aufbau und kurz nach der Rückkehr ist ein Knall der Drop, kein Grund zu gehen
      const knall = !!(ein && ein.knall) && !(reg && (aufbau || reg.rueckkehr || reg.wild > 0.5));
      const stille = k ? endlich(k.stille, 0) : 0;
      const L = this.lage, z = this.zufall;
      const kx = ein ? endlich(ein.kx, BLICK_X) : BLICK_X, ky = ein ? endlich(ein.ky, BLICK_Y) : BLICK_Y;

      // Lichtstoß und Glockenbreite
      this.stoss *= Math.exp(-dt / STOSS_TAU);
      if (this.ziehen > 0) {
        const anteil = dt >= this.ziehen ? 1 : dt / this.ziehen;
        this.breite += (this.zielBreite - this.breite) * anteil;
        this.ziehen -= dt;
      } else this.breite += (1 - this.breite) * (1 - Math.exp(-dt / OEFFNEN));

      // Schlag erkennen (immer, damit die Zählung stimmt)
      const schlag = k ? endlich(k.schlag, 0) : 0;
      const einsatz = schlag > SCHLAG_SCHWELLE && this.schlagVorher <= SCHLAG_SCHWELLE;
      this.schlagVorher = schlag;
      const taktAn = !!(ein && ein.taktAn);
      const schlaege = ein ? endlich(ein.schlaege, this.schlaegeVorher) : this.schlaegeVorher;
      let pulsStaerke = 0;
      this.seitPuls += dt;
      if (taktAn) {
        if (schlaege !== this.schlaegeVorher) {
          const n = Math.round(schlaege);
          pulsStaerke = ((((n - 1) % 4) + 4) % 4) === 0 ? EINS : 1;
        }
      } else if (einsatz) {
        pulsStaerke = this.eigeneSchlaege % 4 === 0 ? EINS : 1;
        this.eigeneSchlaege++;
      }
      this.schlaegeVorher = schlaege;
      if (pulsStaerke > 0 && this.seitPuls < PULS_ABSTAND) pulsStaerke = 0;
      // Regie: im Aufbau (kein Kick) pulsiert sie auf Halbschlägen, doppelt so oft wie im Groove
      if (aufbau) {
        this.aufbauUhr += dt;
        const halb = 30 / (ein.bpm > 0 ? ein.bpm : 120);
        if (this.aufbauUhr >= halb) { this.aufbauUhr -= halb; if (this.aufbauUhr > halb) this.aufbauUhr = 0; pulsStaerke = 1; }
        else pulsStaerke = 0;
      } else this.aufbauUhr = 0;

      if (this.phase === "weg") {
        this.vx = 0; this.vy = 0;
        if (musik && !knall) this.warten -= dt;
        if (this.warten <= 0) {
          this.warten = 0;
          this.phase = "kommen";
          const seite = z() < 0.5 ? -1 : 1;
          this.blickX = kx; this.blickY = ky;
          this.startX = seite * z.zwischen(START_X_MIN, START_X_MAX);
          this.startY = START_HOCH;
          this.zielX = seite * z.zwischen(ZIEL_X_MIN, ZIEL_X_MAX);
          this.zielY = z.zwischen(SCHWEBE_MIN, SCHWEBE_MAX);
          this.kommDauer = z.zwischen(KOMMEN_MIN, KOMMEN_MAX);
          this.fortschritt = 0;
          this.versatzX = this.versatzY = 0;
          L.x = kx + this.startX; L.y = ky + this.startY; L.z = z.zwischen(START_Z_MIN, START_Z_MAX);
          this.breite = 1; this.ziehen = 0; this.stoss = 0;
          this.eigeneSchlaege = 0;
          this.armRuhelage(1);
          this.arm.set(this.armRuhe); this.armV.fill(0);
          this.vxAlt = 0; this.vyAlt = 0;
        }
        return;
      }

      if ((knall || stille > STILLE_MAX) && (this.phase === "kommen" || this.phase === "tanzen")) this.abgang();

      // Blick geglättet nachführen (im Abgang fliegt sie in der Welt davon)
      if (this.phase !== "gehen") {
        const a = 1 - Math.exp(-dt / BLICK_TAU);
        this.blickX += (kx - this.blickX) * a; this.blickY += (ky - this.blickY) * a;
      }
      const bx = this.blickX, by = this.blickY;

      if (this.phase === "kommen") {
        this.fortschritt += dt / this.kommDauer;
        const s = glatt(this.fortschritt < 1 ? this.fortschritt : 1);
        const x0 = L.x, y0 = L.y;
        const zielY = Math.max(BODEN - by, this.zielY);
        L.x = bx + this.startX + (this.zielX - this.startX) * s + this.versatzX;
        L.y = by + this.startY + (zielY - this.startY) * s + this.versatzY;
        const vorX = L.x, vorY = L.y;
        this.ausweichen(dt, ein && ein.fische);        // z bleibt verschoben, x/y merken sich den Versatz
        this.versatzX += L.x - vorX; this.versatzY += L.y - vorY;
        if (L.y < BODEN) L.y = BODEN;
        this.vx = (L.x - x0) / dt; this.vy = (L.y - y0) / dt;
        if (this.fortschritt >= 1) {
          this.phase = "tanzen";
          this.tanzRest = z.zwischen(TANZ_MIN, TANZ_MAX);
          this.relX = L.x - bx; this.relY = L.y - by;
          this.schwebe = Math.max(BODEN + 0.2 - by, this.relY);
          this.vy = 0;
          this.treibPhase = z.zwischen(0, 2 * Math.PI);
          this.treibTempo = z.zwischen(0.35, 0.6);
          this.seitPuls = PULS_ABSTAND;
        }
      } else if (this.phase === "tanzen") {
        if (reg && reg.rueckkehr) {
          // Rückkehr des Basses: eine starke Kontraktion, sie schießt nach oben und bleibt (Schwebe sinkt in 3 s zurück)
          this.breite = ABGANG_BREITE; this.ziehen = 0; this.zielBreite = ABGANG_BREITE;
          this.vy = Math.max(this.vy, RUECK_VY); this.schwebe += RUECK_HOCH; this.stoss = ABGANG_STOSS; this.seitPuls = 0;
        } else if (pulsStaerke > 0) this.puls(pulsStaerke);
        else if (welle === welle && L.x <= welle && (welleVor !== welleVor || L.x > welleVor)) this.puls(EINS);   // die Welle erreicht sie
        // Höhe (relativ zum Blick): Puls hebt, Feder zieht zur Ruhelage knapp unter der Schwebehöhe zurück
        const schwebe = Math.max(BODEN + 0.2 - by, this.schwebe);
        this.vy += (FEDER * (schwebe - SINKEN - this.relY) - DAEMPFUNG * this.vy) * dt;
        this.relY += this.vy * dt;
        L.y = by + this.relY;
        if (L.y < BODEN) { L.y = BODEN; this.relY = BODEN - by; if (this.vy < 0) this.vy = 0; }
        // Treiben in x: langsam hin und her, seitlich vom Blick (nicht vor dem Fisch, nicht aus dem Bild)
        this.treibPhase += this.treibTempo * dt;
        let vx = TREIBEN * Math.sin(this.treibPhase);
        const seite = this.relX < 0 ? -1 : 1, abstand = seite * this.relX, aussen = seite * vx > 0;
        const weit = aufbau ? TREIB_AUFBAU : TREIB_AUSSEN;   // im Aufbau dicht an den Blick (Sammelpunkt)
        if ((abstand > weit && aussen) || (abstand < TREIB_INNEN && !aussen)) vx = -vx;
        if (aufbau && abstand > weit) vx = -seite * TREIBEN;
        this.vx = vx;
        this.relX += vx * dt;
        L.x = bx + this.relX;
        const xv = L.x, yv = L.y;
        this.ausweichen(dt, ein && ein.fische);
        if (L.y < BODEN) L.y = BODEN;
        // Ausweichen hebt sie notfalls: die Schwebehöhe folgt
        if (L.y > yv) this.schwebe += L.y - yv;
        // Gewählte Schwebehöhe: Heben durchs Ausweichen klingt ab (sonst steigt sie aus dem Bild)
        this.schwebe += (this.zielY - this.schwebe) * (1 - Math.exp(-dt / SCHWEBE_TAU));
        // Sichtrand: liegt sie zu weit vom echten Blick, holt der geglättete Blick schneller auf
        const sa = 1 - Math.exp(-dt / SICHT_TAU), ax = L.x - kx, ay = L.y - ky;
        if (ax > SICHT_X) this.blickX -= (ax - SICHT_X) * sa;
        else if (ax < -SICHT_X) this.blickX -= (ax + SICHT_X) * sa;
        if (ay > SICHT_HOCH && !reg) this.blickY -= (ay - SICHT_HOCH) * sa;   // Panorama (Regie): die Kamera steht, oben ist Platz
        // Tiefe: schaut die Kamera tief ins Riff (ein.kz, Paartanz hinten), rückt sie nach, sonst steht sie
        // dicht vor der Kamera und die Perspektive schiebt sie seitlich aus dem Bild
        const kz = ein && Number.isFinite(ein.kz) ? ein.kz : NaN;
        if (kz - L.z > SICHT_TIEFE) L.z += Math.min((kz - SICHT_TIEFE - L.z) * sa, SICHT_TIEFE_V * dt);
        L.x += this.blickX - bx; L.y += this.blickY - by;
        if (L.y < BODEN) L.y = BODEN;
        this.relX = L.x - this.blickX; this.relY = L.y - this.blickY;
        if (Math.abs(L.x - xv) > 1e-9) {
          // Fischen weicht sie schneller aus als sie treibt; das zählt nicht zum Treiben
          this.vx = vx + (L.x - xv) / dt;
        }
        this.tanzRest -= dt;
        if (this.tanzRest <= 0) this.abgang();
      } else if (this.phase === "gehen") {
        this.vy += ABGANG_STEIGEN * dt;
        L.x += this.vx * dt;
        L.y += this.vy * dt;
        if (L.y - this.blickY > RAUS_HOCH || Math.abs(L.x - this.blickX) > RAUS_X) {
          this.phase = "weg";
          this.warten = z.zwischen(this.pauseMin, this.pauseMax);
        }
      }
      if (!Number.isFinite(L.x)) L.x = 0;
      if (!Number.isFinite(L.y)) L.y = START_Y;
      if (!Number.isFinite(this.relX)) this.relX = 0;
      if (!Number.isFinite(this.relY)) this.relY = SCHWEBE_MIN;
      if (!Number.isFinite(L.z)) L.z = 0;

      this.armeSchritt(dt);
    }

    // Federketten der Mundarme in Glocken-Koordinaten; Scheinkraft aus der Beschleunigung der Glocke
    armeSchritt(dt) {
      let ax = (this.vx - this.vxAlt) / dt, ay = (this.vy - this.vyAlt) / dt;
      this.vxAlt = this.vx; this.vyAlt = this.vy;
      if (!Number.isFinite(ax)) ax = 0;
      if (!Number.isFinite(ay)) ay = 0;
      const betrag = Math.hypot(ax, ay);
      if (betrag > SCHEIN_MAX) { ax *= SCHEIN_MAX / betrag; ay *= SCHEIN_MAX / betrag; }
      this.armRuhelage(this.breite);
      const A = this.arm, V = this.armV, RU = this.armRuhe;
      const n = Math.ceil(dt / ARM_SCHRITT), h = dt / n;
      for (let s = 0; s < n; s++) {
        for (let a = 0; a < ARME; a++) {
          const k0 = 3 * a * GLIEDER;
          A[k0] = RU[k0]; A[k0 + 1] = RU[k0 + 1]; A[k0 + 2] = RU[k0 + 2]; V[k0] = V[k0 + 1] = V[k0 + 2] = 0;
          for (let j = 1; j < GLIEDER; j++) {
            const k = k0 + 3 * j;
            for (let d = 0; d < 3; d++) {
              const schein = d === 0 ? -ax : d === 1 ? -ay : 0;
              V[k + d] += (ARM_STEIFE * (RU[k + d] - A[k + d]) - ARM_DAEMPFUNG * V[k + d] + schein) * h;
              A[k + d] += V[k + d] * h;
            }
            // Gliedlänge höchstens GLIED (Kette reißt nicht)
            const kv = k - 3;
            const dx = A[k] - A[kv], dy = A[k + 1] - A[kv + 1], dz = A[k + 2] - A[kv + 2];
            const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (l > GLIED) {
              const f = GLIED / l;
              A[k] = A[kv] + dx * f; A[k + 1] = A[kv + 1] + dy * f; A[k + 2] = A[kv + 2] + dz * f;
            }
          }
        }
      }
    }

    // Glocke, Ringe, Rand und Mundarme als Punktwolke mit Licht ins Raster
    zeichne(raster, kamera) {
      if (this.phase === "weg") return;
      const L = this.lage, B = this.basis, P = this.p, TYP = this.typ;
      const breite = Number.isFinite(this.breite) ? Math.max(0.3, Math.min(1.2, this.breite)) : 1;
      const rx = R * breite, ry = R * (1 + 0.6 * (1 - breite));
      const n0 = this.armStart, A = this.arm;
      for (let i = 0, k = 0; i < n0; i++, k += 3) {
        P[k] = L.x + rx * B[k]; P[k + 1] = L.y + ry * B[k + 1]; P[k + 2] = L.z + rx * B[k + 2];
      }
      for (let i = n0, k = 3 * n0, j = 0; i < N_PUNKTE; i++, k += 3, j += 3) {
        P[k] = L.x + A[j]; P[k + 1] = L.y + A[j + 1]; P[k + 2] = L.z + A[j + 2];
      }
      const SX = this.sx, SY = this.sy, TZ = this.tz;
      kamera.projiziere(P, N_PUNKTE, SX, SY, TZ);

      const stoss = Number.isFinite(this.stoss) ? Math.max(0, Math.min(1.5, this.stoss)) : 0;
      const licht = 0.3 * stoss;
      const lx = LICHT[0], ly = LICHT[1], lz = LICHT[2], BN = this.basisN;
      const ex = 1 / rx, ey = 1 / ry;
      for (let i = 0, k = 0; i < n0; i++, k += 3) {
        const typ = TYP[i];
        // Normale des Ellipsoids
        let nx = BN[k] * ex, ny = BN[k + 1] * ey, nz = BN[k + 2] * ex;
        const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= l; ny *= l; nz *= l;
        const dl = nx * lx + ny * ly + nz * lz;
        const kante = 1 - (nz < 0 ? -nz : nz);            // zur Silhouette hin heller (durchscheinend)
        let hell, glyph;
        if (typ === T_RING) {
          hell = 0.9 + licht;
          glyph = IDX_O;
        } else if (typ === T_RAND) {
          hell = 1;
          glyph = rampenzeichen(0.8);
        } else {
          hell = 0.42 + 0.22 * (dl > 0 ? dl : 0) + 0.4 * kante + licht;
          glyph = rampenzeichen(0.25 + 0.55 * kante + 0.3 * stoss);   // Mitte dünn, Rand dicht
        }
        raster.setze(SX[i], SY[i], TZ[i], glyph, farbe("qualle", hell), ART_QUALLE);
      }
      // Mundarme: hellblaue Striche entlang der Kette, mit Zwischenpunkten ohne Lücken
      const armHell = 0.62 + 0.25 * stoss;
      for (let a = 0; a < ARME; a++) {
        for (let j = 0; j < GLIEDER - 1; j++) {
          const i = n0 + a * GLIEDER + j, i2 = i + 1;
          const dx = SX[i2] - SX[i], dy = SY[i2] - SY[i], dz = TZ[i2] - TZ[i];
          const glyph = strichzeichen(dx, -dy);
          const hell = armHell + 0.15 * (1 - j / (GLIEDER - 1));
          const fb = farbe("qualle", hell);
          for (let s = 0; s < ZWISCHEN; s++) {
            const u = s / ZWISCHEN;
            raster.setze(SX[i] + dx * u, SY[i] + dy * u, TZ[i] + dz * u, glyph, fb, ART_QUALLE);
          }
          if (j === GLIEDER - 2) raster.setze(SX[i2], SY[i2], TZ[i2], glyph, fb, ART_QUALLE);
        }
      }
    }
  }

  const API = { Qualle3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
