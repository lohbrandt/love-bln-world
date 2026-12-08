// quallen-netz.js – Neon-Quallen: Glocke und Tentakelbänder als Dreiecke (reine Geometrie für den WebGL-Zeichner).
// Jede Ecke hat 3 Floats: x, y, rand. Keine Allokationen beim Schreiben der Netze.
(function (wurzel) {
  "use strict";

  const { TENTAKEL, GLIEDER, SCHMALER, SCHWIMMER, SCHWANZ_PUNKTE } = typeof module !== "undefined" && module.exports ? require("./quallen.js") : wurzel.Riff3D;

  const GLOCKE_SEGMENTE = 32;
  // Je Segment ein Kuppeldreieck (Fächer aus der Randmitte) und ein Fransenzahn: 32 · 3 · 2
  const GLOCKE_ECKEN = GLOCKE_SEGMENTE * 3 * 2;
  const GLOCKE_HOEHE = 0.36;                 // · groesse
  const HOEHER = 0.1;                       // Kontraktion: Breite ×(1 − SCHMALER·k), Höhe ×(1 + 0.1k)
  const FRANSEN_AMPLITUDE = 0.06;            // · groesse
  const BAND_ECKEN_JE_GLIED = 6;
  const FLOATS_JE_ECKE = 3;
  const KOPF_DREIECKE = 12;
  const SCHWIMMER_ECKEN = KOPF_DREIECKE * 3 + (SCHWANZ_PUNKTE - 1) * BAND_ECKEN_JE_GLIED;   // Kopf + Schwanzband
  // Ohrenqualle: vier hufeisenförmige Ringe (Gonaden) auf der Kuppel, vier gekräuselte Mundarme (Tentakel ARM_VON … ARM_BIS)
  const RINGE = 4, RING_SEGMENTE = 12, RINGE_ECKEN = RINGE * RING_SEGMENTE * 6;
  const RING_X = [-0.52, -0.18, 0.18, 0.52], RING_Y = [0.36, 0.5, 0.5, 0.36];   // Mitte · Halbbreite / · Kuppelhöhe
  const RING_A = [0.12, 0.17, 0.17, 0.12], RING_B = 0.2, RING_DICKE = 0.35;     // Radien · Halbbreite / · Kuppelhöhe
  const RING_LUECKE = 0.75;                  // rad, Öffnung des Hufeisens nach unten
  const ARM_VON = 2, ARM_BIS = 5, ARME = ARM_BIS - ARM_VON + 1, ARM_UNTER = 2;
  const ARM_ECKEN = GLIEDER * ARM_UNTER * BAND_ECKEN_JE_GLIED;
  const QUALLE_ECKEN = GLOCKE_ECKEN + RINGE_ECKEN + ARME * ARM_ECKEN + (TENTAKEL - ARME) * GLIEDER * BAND_ECKEN_JE_GLIED;
  const KRAEUSEL_BREITE = 0.45, KRAEUSEL_SEITE = 0.6;   // Rüschen: Breitenwelle und seitliches Schlängeln (· Halbbreite)

  function istArm(j) { return j >= ARM_VON && j <= ARM_BIS; }

  const quer = new Float64Array(2);          // einmalig angelegter Zwischenspeicher für die Bandrichtung

  function ecke(aus, o, x, y, rand) { aus[o] = x; aus[o + 1] = y; aus[o + 2] = rand; return o + FLOATS_JE_ECKE; }

  // Halbellipse mit Rand unten bei (q.x, q.y), Kuppel nach oben. Gibt die Anzahl geschriebener Ecken zurück.
  function glockenNetz(q, aus, start) {
    // flacher Schirm: in Ruhe gut doppelt so breit wie hoch
    const breite = q.groesse * (1 - SCHMALER * q.kontraktion);
    const hoehe = GLOCKE_HOEHE * q.groesse * (1 + HOEHER * q.kontraktion);
    const a = breite / 2, amp = FRANSEN_AMPLITUDE * q.groesse;
    let o = start;
    let x0 = q.x + a, y0 = q.y;
    for (let k = 0; k < GLOCKE_SEGMENTE; k++) {
      const w1 = Math.PI * (k + 1) / GLOCKE_SEGMENTE;
      const x1 = q.x + a * Math.cos(w1), y1 = q.y + hoehe * Math.sin(w1);
      // Kuppel: Fächer, innen 0, Rand 1
      o = ecke(aus, o, q.x, q.y, 0);
      o = ecke(aus, o, x0, y0, 1);
      o = ecke(aus, o, x1, y1, 1);
      // Fransenzahn unter dem Rand
      // feine Randtentakel: schmale Härchen, abwechselnd lang und kurz, Spitze verblasst (rand 0.5)
      const tiefe = amp * ((k & 1) === 0 ? 1 : 0.55);
      const xm = (x0 + x1) / 2, h = (x1 - x0) * 0.22;
      o = ecke(aus, o, xm - h, q.y, 1);
      o = ecke(aus, o, xm + h, q.y, 1);
      o = ecke(aus, o, xm + h * 0.3 * ((k & 2) - 1), q.y - tiefe, 0.5);
      x0 = x1; y0 = y1;
    }
    return GLOCKE_ECKEN;
  }

  // Vier Hufeisen-Ringe auf der Kuppel (wachsen und schrumpfen mit der Glocke). rand −1 innen, 1 außen.
  function ringeNetz(q, aus, start) {
    const a = q.groesse * (1 - SCHMALER * q.kontraktion) / 2;
    const hoehe = GLOCKE_HOEHE * q.groesse * (1 + HOEHER * q.kontraktion);
    let o = start;
    for (let i = 0; i < RINGE; i++) {
      const cx = q.x + a * RING_X[i], cy = q.y + hoehe * RING_Y[i], ra = a * RING_A[i], rb = hoehe * RING_B;
      const w0 = -Math.PI / 2 + RING_LUECKE / 2, spanne = 2 * Math.PI - RING_LUECKE;
      let c0 = Math.cos(w0), s0 = Math.sin(w0);
      for (let k = 0; k < RING_SEGMENTE; k++) {
        const w1 = w0 + spanne * (k + 1) / RING_SEGMENTE, c1 = Math.cos(w1), s1 = Math.sin(w1);
        const ia = 1 - RING_DICKE, ix0 = cx + ra * ia * c0, iy0 = cy + rb * ia * s0, ix1 = cx + ra * ia * c1, iy1 = cy + rb * ia * s1;
        const ax0 = cx + ra * c0, ay0 = cy + rb * s0, ax1 = cx + ra * c1, ay1 = cy + rb * s1;
        o = ecke(aus, o, ix0, iy0, -1); o = ecke(aus, o, ax0, ay0, 1); o = ecke(aus, o, ix1, iy1, -1);
        o = ecke(aus, o, ax0, ay0, 1); o = ecke(aus, o, ax1, ay1, 1); o = ecke(aus, o, ix1, iy1, -1);
        c0 = c1; s0 = s1;
      }
    }
    return RINGE_ECKEN;
  }

  // Ellipse mit Halbachsen a (längs zur Richtung winkel) und b um (x, y) als Fächer aus 12 Dreiecken.
  // Mitte rand 0, Umfang rand 1. Gibt die Anzahl geschriebener Ecken zurück.
  function kopfNetz(x, y, winkel, a, b, aus, start) {
    const c = Math.cos(winkel), s = Math.sin(winkel);
    let o = start;
    let ex0 = a, ey0 = 0;
    for (let k = 0; k < KOPF_DREIECKE; k++) {
      const w = 2 * Math.PI * (k + 1) / KOPF_DREIECKE;
      const ex1 = a * Math.cos(w), ey1 = b * Math.sin(w);
      o = ecke(aus, o, x, y, 0);
      o = ecke(aus, o, x + ex0 * c - ey0 * s, y + ex0 * s + ey0 * c, 1);
      o = ecke(aus, o, x + ex1 * c - ey1 * s, y + ex1 * s + ey1 * c, 1);
      ex0 = ex1; ey0 = ey1;
    }
    return KOPF_DREIECKE * 3;
  }

  // Querrichtung (Einheitsvektor, links der Laufrichtung) am Punkt p nach quer[0], quer[1]
  function querAn(punkte, von, anzahl, p) {
    const vor = p < anzahl - 1 ? p + 1 : p, zurueck = p > 0 ? p - 1 : p;
    const dx = punkte[2 * (von + vor)] - punkte[2 * (von + zurueck)];
    const dy = punkte[2 * (von + vor) + 1] - punkte[2 * (von + zurueck) + 1];
    const l = Math.sqrt(dx * dx + dy * dy);
    if (l > 1e-9) { quer[0] = -dy / l; quer[1] = dx / l; }
    else { quer[0] = 1; quer[1] = 0; }       // entartet: Band hängt nach unten, Querrichtung waagerecht
  }

  // Linie aus anzahl Punkten (x, y ab Punkt von) als Band; 2 Dreiecke je Glied. Gibt die Anzahl Ecken zurück.
  function bandNetz(punkte, von, anzahl, breiteAnfang, breiteEnde, aus, start) {
    if (anzahl < 2) return 0;
    let o = start;
    const glieder = anzahl - 1;
    for (let s = 0; s < glieder; s++) {
      const b0 = (breiteAnfang + (breiteEnde - breiteAnfang) * s / glieder) / 2;
      const b1 = (breiteAnfang + (breiteEnde - breiteAnfang) * (s + 1) / glieder) / 2;
      const ax = punkte[2 * (von + s)], ay = punkte[2 * (von + s) + 1];
      const bx = punkte[2 * (von + s + 1)], by = punkte[2 * (von + s + 1) + 1];
      querAn(punkte, von, anzahl, s);
      const lx0 = ax + quer[0] * b0, ly0 = ay + quer[1] * b0, rx0 = ax - quer[0] * b0, ry0 = ay - quer[1] * b0;
      querAn(punkte, von, anzahl, s + 1);
      const lx1 = bx + quer[0] * b1, ly1 = by + quer[1] * b1, rx1 = bx - quer[0] * b1, ry1 = by - quer[1] * b1;
      o = ecke(aus, o, lx0, ly0, -1);
      o = ecke(aus, o, rx0, ry0, 1);
      o = ecke(aus, o, lx1, ly1, -1);
      o = ecke(aus, o, rx0, ry0, 1);
      o = ecke(aus, o, rx1, ry1, 1);
      o = ecke(aus, o, lx1, ly1, -1);
    }
    return glieder * BAND_ECKEN_JE_GLIED;
  }

  // Kante eines Mundarms am Unterpunkt u (Glied s, Anteil f) nach kante: links x, y, rechts x, y
  const kante = new Float64Array(4);
  function armKante(punkte, von, anzahl, u, f, s, hb, seite) {
    const ax = punkte[2 * (von + s)], ay = punkte[2 * (von + s) + 1];
    const s1 = s < anzahl - 1 ? s + 1 : s;
    const mx = ax + (punkte[2 * (von + s1)] - ax) * f, my = ay + (punkte[2 * (von + s1) + 1] - ay) * f;
    querAn(punkte, von, anzahl, s); const qx0 = quer[0], qy0 = quer[1];
    querAn(punkte, von, anzahl, s1);
    let qx = qx0 + (quer[0] - qx0) * f, qy = qy0 + (quer[1] - qy0) * f;
    const l = Math.sqrt(qx * qx + qy * qy) || 1; qx /= l; qy /= l;
    const cx = mx + qx * seite, cy = my + qy * seite;
    kante[0] = cx + qx * hb; kante[1] = cy + qy * hb; kante[2] = cx - qx * hb; kante[3] = cy - qy * hb;
  }

  // Mundarm: breites Band mit Rüschen (Breite und Mitte schwingen längs des Arms, phase wandert mit der Zeit).
  // Jedes Glied ist in ARM_UNTER Stücke geteilt. Gibt die Anzahl Ecken zurück; rand −1 links, 1 rechts.
  function armNetz(punkte, von, anzahl, breiteAnfang, breiteEnde, phase, aus, start) {
    const glieder = anzahl - 1, n = glieder * ARM_UNTER;
    let o = start, lx = 0, ly = 0, rx = 0, ry = 0;
    for (let u = 0; u <= n; u++) {
      const t = u / n, s = Math.min(glieder - 1, Math.floor(u / ARM_UNTER)), f = u / ARM_UNTER - s;
      const b = (breiteAnfang + (breiteEnde - breiteAnfang) * t) / 2;
      const hb = b * (1 + KRAEUSEL_BREITE * Math.sin(1.7 * u - 2.3 * phase));
      const seite = b * KRAEUSEL_SEITE * t * Math.sin(0.8 * u + 1.5 * phase);
      armKante(punkte, von, anzahl, u, f, s, hb, seite);
      if (u > 0) {
        o = ecke(aus, o, lx, ly, -1); o = ecke(aus, o, rx, ry, 1); o = ecke(aus, o, kante[0], kante[1], -1);
        o = ecke(aus, o, rx, ry, 1); o = ecke(aus, o, kante[2], kante[3], 1); o = ecke(aus, o, kante[0], kante[1], -1);
      }
      lx = kante[0]; ly = kante[1]; rx = kante[2]; ry = kante[3];
    }
    return n * BAND_ECKEN_JE_GLIED;
  }

  // Floats, die ein Puffer für alle Glocken und Tentakelbänder von anzahlQuallen und alle Schwimmer braucht
  function netzGroesse(anzahlQuallen, anzahlSchwimmer = SCHWIMMER) {
    return (anzahlQuallen * QUALLE_ECKEN + anzahlSchwimmer * SCHWIMMER_ECKEN) * FLOATS_JE_ECKE;
  }

  const API = { GLOCKE_SEGMENTE, GLOCKE_ECKEN, SCHWIMMER_ECKEN, RINGE_ECKEN, ARM_ECKEN, QUALLE_ECKEN, istArm,
    glockenNetz, ringeNetz, bandNetz, armNetz, kopfNetz, netzGroesse };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
