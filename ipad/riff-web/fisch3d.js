// fisch3d.js – Clownfisch als Punktwolke mit Normalen: Lambert-Licht, Glanzpunkt, weiße Streifen mit
// dunklem Saum, Flossen aus Strahlen (Strichzeichen nach Bildrichtung) und Augen.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// FISCH-KOORDINATEN (lokal, vor `lage`)
//   Längsparameter s: 0 = Nase, 1 = Schwanzwurzel, bis ~1.25 = Ende der Schwanzflosse.
//   x = groesse·(0.5 − s): Kopf bei +x. Mit yaw = 0 schaut der Fisch also nach rechts (+x).
//   y nach oben (Rücken), z zur Seite (die Seitenwelle wirkt in z). Der Fisch ist bei groesse 1
//   eine Welteinheit lang (ohne Schwanzflosse), bei 142×59 also etwa 41 Spalten.
//
// LEISTUNG
//   Alle Puffer entstehen im Konstruktor. `zeichne` legt nichts an: Seitenwelle als Tabelle über s,
//   dann biegen, drehen (stellung/drehe), projizieren (kamera.projiziere) und in einer Schleife
//   schattieren und setzen.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function"
    ? Object.assign({}, require("./raum.js"), require("./raster.js"), require("./riff.js"))
    : wurzel.Riff3D;
  const zufallsquelle = R3.zufallsquelle || (wurzel.Riff && wurzel.Riff.zufallsquelle);
  const { stellung, drehe, LICHT, farbe, rampenzeichen, strichzeichen, ART_FISCH, ART_FLOSSE } = R3;

  const SCHWIMM_RUHE = Object.freeze({ effort: 0.5, hz: 0.9, phase: 0, turn: 0, brake: 0, bauch: 0, shimmy: 0, pochen: 0, seufzer: 0 });

  // Höhenprofil (Halbhöhe über s), Halbbreite = h·(0.58 − 0.22·s)
  const PROFIL_S = [0, 0.03, 0.08, 0.16, 0.30, 0.45, 0.60, 0.75, 0.88, 0.96, 1];
  const PROFIL_H = [0, 0.075, 0.125, 0.175, 0.222, 0.238, 0.218, 0.165, 0.10, 0.078, 0.075];
  const X0 = 0.5;                 // lokales x = groesse·(X0 − s)
  const BAUCH_A = 0.05;           // Zusatzamplitude der Bauchwelle (bei s = 0.5)
  const S_MAX = 1.4;              // Wellentabelle reicht bis hinter die Schwanzflosse
  const FACHER = 280;             // Einträge der Wellentabelle
  const POCHEN_A = 0.18;          // Bauchwölbung beim Pochen (Anteil der Halbhöhe/-breite)
  const SEUFZER_A = 0.08;         // Aufblähen des Körpers beim Seufzer
  const SAUM = 0.016;
  const AUGE_S = 0.09, AUGE_R = 0.035;

  // Halbwinkel-Vektor für den Glanz: normiert(LICHT + Blick zur Kamera (0,0,−1))
  const GLANZ_V = (() => {
    const x = LICHT[0], y = LICHT[1], z = LICHT[2] - 1, l = Math.hypot(x, y, z);
    return new Float32Array([x / l, y / l, z / l]);
  })();

  // Punktarten und Farbbänder (intern)
  // Körperfarben der Börse (erbgut.farbe 0…1 in fünf Stufen): hell über Orange bis Rot und Rosa. Nur vorhandene
  // Farbbänder, weil die Palette bei 128 Farben voll ist (raster.js).
  const KOERPER_BAENDER = ["anemone_orange", "flosse", "orange", "anemone", "koralle"];
  const T_KOERPER = 0, T_FLOSSE = 1, T_BRUST = 2, T_AUGE = 3;
  const B_ORANGE = 0, B_WEISS = 1, B_SAUM = 2, B_FLOSSE = 3, B_RAND = 4, B_AUGE = 5;

  // Glatte Halbhöhe über s (kubische Hermite-Kurve durch das Profil)
  const STEIG = PROFIL_S.map((s, i) => {
    const a = Math.max(0, i - 1), b = Math.min(PROFIL_S.length - 1, i + 1);
    return (PROFIL_H[b] - PROFIL_H[a]) / (PROFIL_S[b] - PROFIL_S[a]);
  });
  function halbhoehe(s) {
    if (s <= 0) return 0;
    if (s >= 1) return PROFIL_H[PROFIL_H.length - 1];
    let i = 0;
    while (PROFIL_S[i + 1] < s) i++;
    const s0 = PROFIL_S[i], d = PROFIL_S[i + 1] - s0, t = (s - s0) / d, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * PROFIL_H[i] + (t3 - 2 * t2 + t) * d * STEIG[i]
      + (-2 * t3 + 3 * t2) * PROFIL_H[i + 1] + (t3 - t2) * d * STEIG[i + 1];
  }
  const halbbreite = (s) => halbhoehe(s) * (0.58 - 0.22 * s);
  const H_MIN = 0.012;            // Nasenspitze nicht ganz spitz (sonst unendliche Normale)

  const buckel = (s, mitte, breite) => Math.exp(-((s - mitte) / breite) * ((s - mitte) / breite));

  // Weiß (1), Saum (2) oder Orange (0) für den Körperpunkt bei s und Höhenanteil v (−1 Bauch … 1 Rücken)
  // zahl = wie viele Streifen (von vorn gezählt, 0…3), breite = Faktor auf die Breite jedes Streifens um seine Mitte
  function streifen(s, v, zahl = 3, breite = 1) {
    const w = Math.exp(-(v / 0.55) * (v / 0.55));
    const grenzen = [0.215, 0.335, 0.515 - 0.055 * w, 0.655 - 0.02 * w, 0.905, 0.985];
    for (let k = 0; k < 2 * zahl; k += 2) {
      let a = grenzen[k], b = grenzen[k + 1];
      if (breite !== 1) { const m = (a + b) / 2, h = (b - a) / 2 * breite; a = m - h; b = m + h; }
      if (s >= a && s <= b) return B_WEISS;
      if (s >= a - SAUM && s <= b + SAUM) return B_SAUM;
    }
    return B_ORANGE;
  }

  // Normierte Normale der elliptischen Körperfläche bei (s, θ), nach n[0..2]
  function koerperNormale(s, cos, sin, n) {
    const e = 0.002;
    const h = Math.max(H_MIN, halbhoehe(s)), w = Math.max(H_MIN * 0.58, halbbreite(s));
    const dh = (halbhoehe(Math.min(1, s + e)) - halbhoehe(Math.max(0, s - e))) / (Math.min(1, s + e) - Math.max(0, s - e));
    const dw = (halbbreite(Math.min(1, s + e)) - halbbreite(Math.max(0, s - e))) / (Math.min(1, s + e) - Math.max(0, s - e));
    const nx = cos * cos * dh / h + sin * sin * dw / w; const ny = cos / h, nz = sin / w;
    const l = Math.hypot(nx, ny, nz);
    n[0] = nx / l; n[1] = ny / l; n[2] = nz / l;
  }

  class Fisch3D {
    // opt.palette: Name eines Farbbands aus raster.js für den Körper (ohne Angabe Clownfisch-Orange)
    constructor(groesse, seed, dichte = 1, opt = {}) {
      this.palette = opt && opt.palette && R3.FARBEN[opt.palette] ? opt.palette : null;
      // Erbgut (Fisch-Börse): Dicke, Streifen, Flossenlänge, Körperfarbe. Ohne Erbgut der Fisch wie bisher.
      const erb = opt && opt.erbgut && typeof opt.erbgut === "object" ? opt.erbgut : null;
      const wert = (name, lo, hi) => (erb && Number.isFinite(erb[name]) ? Math.min(hi, Math.max(lo, erb[name])) : 1);
      const dk = wert("dicke", 0.5, 2), fl = wert("flosse", 0.5, 2), sBreite = wert("streifenBreite", 0.3, 2);
      const sZahl = erb && Number.isFinite(erb.streifen) ? Math.min(3, Math.max(0, Math.round(erb.streifen))) : 3;
      if (erb && !this.palette) {
        const fb = Number.isFinite(erb.farbe) ? Math.min(1, Math.max(0, erb.farbe)) : 0.5;
        this.palette = KOERPER_BAENDER[Math.min(KOERPER_BAENDER.length - 1, Math.floor(fb * KOERPER_BAENDER.length))];
      }
      this.skala = 1;                // Faktor beim Zeichnen: ein frisch Erwachsener wächst ohne neue Puffer
      const g = groesse > 0 ? groesse : 1, d = dichte > 0 ? dichte : 1, wd = Math.sqrt(d);
      const zufall = zufallsquelle(seed >>> 0);
      this.groesse = g;
      this.lage = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
      this.schwimm = Object.assign({}, SCHWIMM_RUHE);
      this.glanz = 0.25;

      // Mengen
      const ns = Math.max(6, Math.round(140 * d)), nu = Math.max(6, Math.round(56 * d));
      const strahlen = Math.max(4, Math.round(36 * wd)), proStrahl = Math.max(4, Math.round(16 * wd));
      const brustStrahlen = Math.max(3, Math.round(24 * wd)), brustPro = Math.max(3, Math.round(12 * wd));
      const augePunkte = Math.max(16, Math.round(110 * d));
      const nKoerper = ns * nu, nFlosse = 3 * strahlen * proStrahl, nBrust = 2 * brustStrahlen * brustPro;
      const N = nKoerper + nFlosse + nBrust + 2 * augePunkte;
      this.punktzahl = N;

      // Puffer: Grundlage (lokal, ungebogen) und Arbeitsstand
      this.basis = new Float32Array(3 * N);      // lokale Lage
      this.basisN = new Float32Array(3 * N);     // lokale Normale
      this.fach = new Uint16Array(N);            // Index in die Wellentabelle (über s)
      this.typ = new Uint8Array(N);
      this.band = new Uint8Array(N);
      this.nachbar = new Int32Array(N);          // Flossen: nächster Punkt auf demselben Strahl
      this.brust = new Float32Array(3 * N);      // Brustflossen: Strahl (rx, ry) in der Körperebene und Abstand
      this.p = new Float32Array(3 * N);          // Welt-Lage im Bild
      this.n = new Float32Array(3 * N);          // Welt-Normale im Bild
      this.sx = new Float32Array(N);
      this.sy = new Float32Array(N);
      this.tz = new Float32Array(N);
      this.welle = new Float32Array(FACHER);     // seitlicher Versatz je s
      this.pochgewicht = new Float32Array(FACHER); // Pochen-Gewicht je s
      this.kipp = new Float32Array(FACHER);      // ∂Versatz/∂s, kippt die Normalen
      this.nachbar.fill(-1);

      const B = this.basis, BN = this.basisN, nrm = [0, 0, 0];
      let i = 0;
      const fachVon = (s) => Math.max(0, Math.min(FACHER - 1, Math.round(s / S_MAX * (FACHER - 1))));
      const punkt = (s, y, z, nx, ny, nz, typ, band) => {
        const k = 3 * i;
        B[k] = g * (X0 - s); B[k + 1] = g * y; B[k + 2] = g * z;
        BN[k] = nx; BN[k + 1] = ny; BN[k + 2] = nz;
        this.fach[i] = fachVon(s); this.typ[i] = typ; this.band[i] = band;
        return i++;
      };

      // Körper: Ringe über s, Umfangswinkel θ (0 = Rücken) mit Zufallsversatz je Ring gegen Moiré
      for (let a = 0; a < ns; a++) {
        const s = a / (ns - 1), h = dk * Math.max(H_MIN, halbhoehe(s)), w = dk * Math.max(H_MIN * 0.58, halbbreite(s));
        const versatz = zufall();
        for (let b = 0; b < nu; b++) {
          const th = 2 * Math.PI * (b + versatz) / nu, c = Math.cos(th), sn = Math.sin(th);
          koerperNormale(s, c, sn, nrm);
          punkt(s, h * c, w * sn, nrm[0], nrm[1], nrm[2], T_KOERPER, streifen(s, c, sZahl, sBreite));
        }
      }

      // Starre Flossen in der Mittelebene: Strahl von (s0, y0) in Richtung (ds, dy), Länge l
      const strahl = (s0, y0, ds, dy, l) => {
        for (let j = 0; j < proStrahl; j++) {
          const t = j / (proStrahl - 1), r = fl * l * t;
          const id = punkt(s0 + ds * r, y0 + dy * r, 0, 0, 0, 1, T_FLOSSE, t > 0.86 ? B_RAND : B_FLOSSE);
          this.nachbar[id] = j < proStrahl - 1 ? id + 1 : id - 1;
        }
      };
      const streu = () => 0.93 + 0.14 * zufall();
      // Rückenflosse: vorn stachlig und niedrig, hinten weich und hoch; vorn steiler, hinten flacher
      for (let r = 0; r < strahlen; r++) {
        const u = r / (strahlen - 1), s0 = 0.22 + 0.64 * u;
        const beta = 1.25 - 0.65 * u;
        const l = (0.045 + 0.04 * buckel(s0, 0.33, 0.1) + 0.09 * buckel(s0, 0.66, 0.11)) * streu();
        strahl(s0, 0.9 * dk * halbhoehe(s0), Math.cos(beta), Math.sin(beta), l);
      }
      // Bauchflossen: Bauchflosse vorn (35 % der Strahlen), Afterflosse hinten
      for (let r = 0; r < strahlen; r++) {
        const u = r / (strahlen - 1);
        let s0, l, beta;
        if (u < 0.35) { const v = u / 0.35; s0 = 0.27 + 0.12 * v; l = 0.11 * buckel(v, 0.35, 0.45); beta = 1.0 - 0.3 * v; }
        else { const v = (u - 0.35) / 0.65; s0 = 0.58 + 0.27 * v; l = 0.03 + 0.09 * buckel(v, 0.45, 0.3); beta = 0.95 - 0.35 * v; }
        strahl(s0, -0.9 * dk * halbhoehe(s0), Math.cos(beta), -Math.sin(beta), l * streu());
      }
      // Schwanzflosse: gerundeter Fächer ab der Schwanzwurzel
      for (let r = 0; r < strahlen; r++) {
        const phi = -0.8 + 1.6 * r / (strahlen - 1);
        const l = 0.25 * (0.72 + 0.28 * Math.cos(1.7 * phi)) * streu();
        strahl(0.975, 0.07 * dk * phi / 0.8, Math.cos(phi), Math.sin(phi), l);
      }

      // Brustflossen: Fächer am unteren Flankendrittel, je Seite; öffnen sich pro Bild um den Winkel α
      this.brustStart = i;
      const sB = 0.25, cB = -0.3, snB = Math.sqrt(1 - cB * cB);
      for (const seite of [1, -1]) {
        const y0 = dk * halbhoehe(sB) * cB, z0 = seite * dk * halbbreite(sB) * snB * 1.02;
        for (let r = 0; r < brustStrahlen; r++) {
          const psi = -0.55 + 1.2 * r / (brustStrahlen - 1), l = fl * 0.13 * (0.8 + 0.2 * Math.cos(2 * psi)) * streu();
          for (let j = 0; j < brustPro; j++) {
            const t = j / (brustPro - 1), dist = l * t;
            const id = punkt(sB + Math.cos(psi) * dist * 0.8, y0, z0, 0, 0, seite, T_BRUST, t > 0.86 ? B_RAND : B_FLOSSE);
            this.brust[3 * id] = Math.cos(psi); this.brust[3 * id + 1] = Math.sin(psi); this.brust[3 * id + 2] = dist;
            this.basis[3 * id] = g * (X0 - sB);   // Strahl beginnt an der Wurzel; Versatz kommt pro Bild dazu
            this.nachbar[id] = j < brustPro - 1 ? id + 1 : id - 1;
          }
        }
      }
      this.brustEnde = i;

      // Augen: Kugel (Fibonacci-Verteilung), etwas aus der Kopffläche herausgehoben
      const cA = 0.32, snA = Math.sqrt(1 - cA * cA), hA = dk * halbhoehe(AUGE_S), wA = dk * halbbreite(AUGE_S);
      for (const seite of [1, -1]) {
        koerperNormale(AUGE_S, cA, seite * snA, nrm);
        const my = hA * cA + nrm[1] * AUGE_R * 0.35, mz = seite * wA * snA + nrm[2] * AUGE_R * 0.35;
        const ms = AUGE_S - nrm[0] * AUGE_R * 0.35;           // lokales x zeigt entgegen s
        for (let k = 0; k < augePunkte; k++) {
          const uy = 1 - 2 * (k + 0.5) / augePunkte, ru = Math.sqrt(1 - uy * uy), ph = k * 2.399963;
          const ux = Math.cos(ph) * ru, uz = Math.sin(ph) * ru;
          punkt(ms - ux * AUGE_R, my + uy * AUGE_R, mz + uz * AUGE_R, ux, uy, uz, T_AUGE, B_AUGE);
        }
      }
    }

    // Halbmesser der Hüllkugel um lage (Nase bei +0.5, Schwanzflosse bis −0.76, Welle eingerechnet)
    radius() { return 0.78 * this.groesse; }

    // Öffnungswinkel der Brustflossen (rad) zur Zeit t: rudern mit 1.6·hz, brake öffnet weiter
    brustwinkel(t) {
      const sw = this.schwimm;
      return (0.72 + 0.55 * sw.brake) * (0.8 + 0.2 * Math.sin(2 * Math.PI * sw.hz * 1.6 * t));
    }

    // Biegt, dreht, projiziert und setzt alle Punkte direkt ins Raster. Danach: raster.umriss(ART_FISCH, …).
    zeichne(raster, kamera, t) {
      const N = this.punktzahl, g = this.groesse, sw = this.schwimm, koerper = this.palette || "orange";
      const B = this.basis, BN = this.basisN, P = this.p, NW = this.n, F = this.fach, TYP = this.typ;
      const W = this.welle, K = this.kipp;
      const eff = Number.isFinite(sw.effort) ? sw.effort : 0, turn = Number.isFinite(sw.turn) ? sw.turn : 0;
      const phase = Number.isFinite(sw.phase) ? sw.phase % (2 * Math.PI) : 0;

      // 1. Seitenwelle als Tabelle über s; Bauch und Shimmy heben die Amplitude um den Bauch (s ≈ 0.5)
      const bauch = Number.isFinite(sw.bauch) ? sw.bauch : 0, shimmy = Number.isFinite(sw.shimmy) ? sw.shimmy : 0;
      const schw = 1 + 0.6 * shimmy, bamp = 0.5 * bauch + shimmy;
      for (let f = 0; f < FACHER; f++) {
        const s = f / (FACHER - 1) * S_MAX, arg = phase - 3.4 * s;
        const bs = s / 0.5, ex = Math.exp(2 * (1 - bs)), bf = bs * bs * ex, bd = 4 * bs * (1 - bs) * ex;  // Bauchform b(s)=u²e^(2(1−u)), b'(s)
        const a = 0.014 + 0.105 * s * s * schw + BAUCH_A * bamp * bf;
        const da = 0.21 * s * schw + BAUCH_A * bamp * bd;                                      // ∂a/∂s
        const sn = Math.sin(arg), cs = Math.cos(arg), q = s - 0.25, sg = q < 0 ? -1 : 1;
        W[f] = g * (eff * a * sn + turn * q * q * sg);
        K[f] = eff * (da * sn - 3.4 * a * cs) + turn * 2 * q * sg;
      }

      // 1b. Pochen: Gewicht w(s) = sin(π·(s − 0.2)/0.6) auf 0.2…0.8, sonst 0; Seufzer: Faktor für den ganzen Körper
      const pochen = Number.isFinite(sw.pochen) ? sw.pochen : 0, seufzer = Number.isFinite(sw.seufzer) ? sw.seufzer : 0;
      const blaehen = 1 + SEUFZER_A * seufzer, PW = this.pochgewicht;
      for (let f = 0; f < FACHER; f++) {
        const s = f / (FACHER - 1) * S_MAX;
        PW[f] = s > 0.2 && s < 0.8 ? POCHEN_A * pochen * Math.sin(Math.PI * (s - 0.2) / 0.6) : 0;
      }

      // 2. Biegen (lokal): z += Welle, Normale um ∂z/∂x = −K kippen
      const alpha = this.brustwinkel(Number.isFinite(t) ? t : 0), ca = Math.cos(alpha), sa = Math.sin(alpha);
      const BR = this.brust, sk = this.skala > 0 ? this.skala : 1;
      for (let i = 0, k = 0; i < N; i++, k += 3) {
        let x = B[k], y = B[k + 1], z = B[k + 2], nx = BN[k], ny = BN[k + 1], nz = BN[k + 2];
        if (TYP[i] === T_KOERPER) {
          const pw = PW[F[i]];
          y *= (y < 0 ? 1 + pw : 1) * blaehen; z *= (1 + pw) * blaehen;
        } else if (TYP[i] === T_BRUST) {
          const seite = nz, rx = BR[k], ry = BR[k + 1], dd = g * BR[k + 2];
          x -= dd * rx * ca; y += dd * ry; z += seite * dd * rx * sa;
          nx = -seite * sa; ny = 0; nz = -ca;
        }
        const f = F[i], kp = K[f];
        P[k] = sk * x; P[k + 1] = sk * y; P[k + 2] = sk * (z + W[f]);
        nx += kp * nz;
        const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        NW[k] = nx * l; NW[k + 1] = ny * l; NW[k + 2] = nz * l;
      }

      // 3. In die Welt stellen, 4. projizieren
      const lage = this.lage;
      stellung(P, N, P, lage);
      drehe(NW, N, NW, lage.yaw || 0, lage.pitch || 0);
      const SX = this.sx, SY = this.sy, TZ = this.tz;
      kamera.projiziere(P, N, SX, SY, TZ);

      // 5. Schattieren und setzen, eine Schleife
      const lx = LICHT[0], ly = LICHT[1], lz = LICHT[2], gx = GLANZ_V[0], gy = GLANZ_V[1], gz = GLANZ_V[2];
      const glanz = this.glanz > 0 ? (this.glanz < 1 ? this.glanz : 1) : 0;
      const BAND = this.band, NB = this.nachbar;
      for (let i = 0, k = 0; i < N; i++, k += 3) {
        const nx = NW[k], ny = NW[k + 1], nz = NW[k + 2];
        const dl = nx * lx + ny * ly + nz * lz;
        const typ = TYP[i], band = BAND[i];
        let glyph, fb, art = ART_FISCH;
        if (typ === T_KOERPER) {
          const hg = nx * gx + ny * gy + nz * gz;
          const h2 = hg > 0 ? hg * hg : 0, h4 = h2 * h2, h14 = h4 * h4 * h4 * h2;   // Glanz ^14
          const hell = 0.42 + 0.58 * (dl > 0 ? dl : 0) + h14 * glanz;
          glyph = rampenzeichen(hell);
          fb = band === B_WEISS ? farbe("weiss", hell) : band === B_SAUM ? farbe("saum", hell) : farbe(koerper, hell);
        } else if (typ === T_AUGE) {
          const hg = nx * gx + ny * gy + nz * gz;
          if (hg > 0.9) { glyph = rampenzeichen(0.85); fb = farbe("weiss", 1); }
          else { glyph = rampenzeichen(1); fb = farbe("auge", 0.3 + 0.7 * (dl > 0 ? dl : 0)); }
        } else {
          const j = NB[i];
          glyph = strichzeichen(SX[j] - SX[i], -(SY[j] - SY[i]));
          const hell = 0.4 + 0.55 * (dl < 0 ? -dl : dl);
          fb = band === B_RAND ? farbe("saum", hell) : farbe("flosse", hell);
          art = ART_FLOSSE;
        }
        raster.setze(SX[i], SY[i], TZ[i], glyph, fb, art);
      }
    }
  }

  const API = { SCHWIMM_RUHE, S_MAX, Fisch3D };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
