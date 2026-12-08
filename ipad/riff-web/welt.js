// welt.js – Maße der Welt für die zwei Fassungen des Riffs.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
//
// WELT  { X_MAX, Z_MIN, Z_MAX, Y_MAX, panorama }  (Welteinheiten; x −X_MAX…X_MAX, y 0…Y_MAX)
//   weltEinzel()                 das Riff am iPad: x ±6, z −2.8…2.5, y ≤ 2.4. Die Kamera folgt dem großen Fisch.
//   weltPanorama(spalten, zeilen) das Riff über mehrere Monitore: die Kamera steht, die Welt füllt das Raster.
//                                Maßstab wie am iPad: eine Welteinheit ist 25 Zellen hoch und 41.75 Spalten breit
//                                (Zellen sind 1.67-mal so hoch wie breit). X_MAX = halbe Rasterbreite in Einheiten,
//                                Y_MAX = 0.45 + 0.6·zeilen/25 (der Blickpunkt liegt bei 0.6 der Höhe); nie kleiner
//                                als das Einzelbild.
//
// BESETZUNG  besetzung(welt, seed) → wer wo wohnt und wie die Landschaft steht
//   { felsen, korallen, schmuck, seesterne, seepferdHeime, schwaerme, quallen, krebse, schildkroeten }
//   Einzelbild: die festen Listen des iPad-Riffs, keine Schwärme, Quallen-Gruppe, Krebse, Schildkröten.
//   Panorama:   die Anzahl wächst mit der Breite (X = X_MAX): Korallen round(X), Felsen round(0.65·X),
//               Schmuck-Anemonen round(0.8·X), Seesterne round(0.85·X), Seepferdchen-Paare max(2, round(2·X/6)),
//               Quallen round(X/3), Krebse round(X/2.3), Schildkröten 2 (bei X > 8) oder 1, zwei Schwärme zu 3.
//               Jede Art steht in gleich breiten Feldern über die Breite, je Feld ein Ort (fester Zufall aus
//               dem Seed: gleiches Riff bei gleichem Seed). Um die Hauptanemone im Ursprung bleibt 1.2 frei.
//   bodenAus(felsen) → (x, z) => Höhe des Bodens: Sand 0 oder die Oberfläche eines Felsens (Halbellipsoid).
(function (wurzel) {
  "use strict";

  const ZELLEN_JE_EINHEIT = 25, SPALTEN_JE_EINHEIT = 41.75;
  const EINZEL = Object.freeze({ X_MAX: 6, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.4 });

  function weltEinzel() {
    return { X_MAX: EINZEL.X_MAX, Z_MIN: EINZEL.Z_MIN, Z_MAX: EINZEL.Z_MAX, Y_MAX: EINZEL.Y_MAX, panorama: false };
  }

  function weltPanorama(spalten, zeilen) {
    const x = spalten / SPALTEN_JE_EINHEIT / 2, y = 0.45 + 0.6 * zeilen / ZELLEN_JE_EINHEIT;
    return {
      X_MAX: x > EINZEL.X_MAX ? x : EINZEL.X_MAX, Z_MIN: EINZEL.Z_MIN, Z_MAX: EINZEL.Z_MAX,
      Y_MAX: y > EINZEL.Y_MAX ? y : EINZEL.Y_MAX, panorama: true,
    };
  }

  const zufallsquelle = typeof require === "function" ? require("./riff.js").zufallsquelle
    : (wurzel.Riff3D && wurzel.Riff3D.zufallsquelle) || wurzel.Riff.zufallsquelle;

  // --- Einzelbild: das Riff am iPad, feste Orte ---
  // Schmuck-Anemonen: abseits der Mitte, niedrig, je eigene Palette
  const SCHMUCK = [
    { x: -4.6, z: -0.1, skala: 0.45, palette: "anemone_rosa" },
    { x: -3.7, z: 2.1, skala: 0.32, palette: "anemone_violett" },
    { x: 3.9, z: 0.5, skala: 0.4, palette: "anemone_orange" },
    { x: 5.2, z: 2.0, skala: 0.35, palette: "anemone_gruen" },
    { x: 0.6, z: 2.4, skala: 0.3, palette: "anemone_rosa" },
  ];
  // Felsen: Mitte (x, z) auf dem Boden, Halbachsen a (x), b (Höhe), c (z)
  const FELSEN = [
    { x: -3.7, z: 2.0, a: 1.0, b: 0.5, c: 0.7 },
    { x: 2.7, z: 2.4, a: 1.2, b: 0.55, c: 0.8 },
    { x: 5.0, z: 0.6, a: 0.7, b: 0.4, c: 0.55 },
    { x: -5.6, z: -0.4, a: 0.6, b: 0.35, c: 0.5 },
  ];
  const SEEPFERD_HEIME = [{ x: -2.3, z: 1.4 }, { x: 3.5, z: 1.2 }];
  // Seesterne: drei auf dem Sand vorn, zwei auf Felsen (bereich: Krabbelradius)
  const SEESTERNE = [
    { x: -1.2, z: -1.4, palette: "anemone_orange", bereich: 0.5 },
    { x: 1.8, z: -1.0, palette: "anemone_violett", bereich: 0.5 },
    { x: -3.0, z: -0.9, palette: "koralle", bereich: 0.5 },
    { x: 2.7, z: 2.4, palette: "anemone_rosa", bereich: 0.35 },
    { x: -3.7, z: 2.0, palette: "anemone_gruen", bereich: 0.35 },
  ];
  // Korallen: Fuß (x, z), Höhe h, Farbband, seed
  const KORALLEN = [
    { x: -2.3, z: 1.4, h: 0.9, band: "koralle", seed: 3 },
    { x: -4.6, z: 0.7, h: 0.75, band: "plankton", seed: 8 },
    { x: 3.5, z: 1.2, h: 1.0, band: "koralle", seed: 5 },
    { x: 4.6, z: 2.3, h: 0.85, band: "koralle", seed: 12 },
    { x: 1.6, z: 2.5, h: 0.7, band: "plankton", seed: 21 },
    { x: -1.3, z: 2.7, h: 0.65, band: "koralle", seed: 30 },
  ];
  const STERN_PALETTEN = ["anemone_orange", "anemone_violett", "koralle", "anemone_rosa", "anemone_gruen"];
  const SCHMUCK_PALETTEN = ["anemone_rosa", "anemone_violett", "anemone_orange", "anemone_gruen"];
  const FREI = 1.2, FREI_X = 1.35;     // so viel bleibt um die Hauptanemone frei
  const rund = (v) => Math.round(v * 100) / 100;

  function bodenAus(felsen) {
    return function boden(x, z) {
      let y = 0;
      for (let i = 0; i < felsen.length; i++) {
        const f = felsen[i], u = (x - f.x) / f.a, w = (z - f.z) / f.c, q = 1 - u * u - w * w;
        if (q > 0) { const h = f.b * Math.sqrt(q); if (h > y) y = h; }
      }
      return y;
    };
  }

  // n Orte in n gleich breiten Feldern über −(X − 0.5)…(X − 0.5); z gleichverteilt in zMin…zMax.
  function verteile(n, X, r, zMin, zMax, fuelle) {
    const aus = [], breit = 2 * (X - 0.5) / n;
    for (let i = 0; i < n; i++) {
      let x = rund(-(X - 0.5) + (i + 0.2 + 0.6 * r()) * breit);
      const z = rund(r.zwischen(zMin, zMax));
      if (Math.hypot(x, z) < FREI) x = x < 0 ? -FREI_X : FREI_X;
      aus.push(fuelle(x, z, i));
    }
    return aus;
  }

  function besetzung(welt, seed) {
    if (!welt.panorama) {
      return { felsen: FELSEN, korallen: KORALLEN, schmuck: SCHMUCK, seesterne: SEESTERNE, seepferdHeime: SEEPFERD_HEIME,
        schwaerme: [], quallen: 0, krebse: [], schildkroeten: 0 };
    }
    const X = welt.X_MAX, s = ((seed >>> 0) || 1) * 7919;
    const rk = zufallsquelle(s + 1), rf = zufallsquelle(s + 2), ra = zufallsquelle(s + 3), rs = zufallsquelle(s + 4), rb = zufallsquelle(s + 5);
    const korallen = verteile(Math.round(X), X, rk, 0.6, 2.7, (x, z, i) => (
      { x, z, h: rund(rk.zwischen(0.65, 1.0)), band: i % 3 === 1 ? "plankton" : "koralle", seed: 3 + 7 * i }));
    const felsen = verteile(Math.round(0.65 * X), X, rf, 0.4, 2.4, (x, z) => (
      { x, z, a: rund(rf.zwischen(0.6, 1.2)), b: rund(rf.zwischen(0.35, 0.55)), c: rund(rf.zwischen(0.5, 0.8)) }));
    const schmuck = verteile(Math.round(0.8 * X), X, ra, -0.2, 2.4, (x, z, i) => (
      { x, z, skala: rund(ra.zwischen(0.3, 0.45)), palette: SCHMUCK_PALETTEN[i % SCHMUCK_PALETTEN.length] }));
    const seesterne = verteile(Math.round(0.85 * X), X, rs, -1.6, -0.8, (x, z, i) => (
      { x, z, palette: STERN_PALETTEN[i % STERN_PALETTEN.length], bereich: 0.5 }));
    const krebse = verteile(Math.round(X / 2.3), X, rb, -1.4, 0.2, (x, z) => ({ x, z }));
    // Seepferdchen wohnen an der Koralle, die der Mitte ihres Feldes am nächsten steht
    const paare = Math.max(2, Math.round(2 * X / 6)), seepferdHeime = [], vergeben = new Set();
    for (let i = 0; i < paare; i++) {
      const mitte = -X + (i + 0.5) * 2 * X / paare;
      let beste = -1, best = Infinity;
      korallen.forEach((c, k) => { const d = Math.abs(c.x - mitte); if (!vergeben.has(k) && d < best) { best = d; beste = k; } });
      if (beste >= 0) { vergeben.add(beste); seepferdHeime.push({ x: korallen[beste].x, z: korallen[beste].z }); }
    }
    const schwaerme = [
      { anzahl: 3, heimX: rund(-X / 2), palette: "plankton" },
      { anzahl: 3, heimX: rund(X / 2), palette: "anemone_violett" },
    ];
    return { felsen, korallen, schmuck, seesterne, seepferdHeime, schwaerme,
      quallen: Math.round(X / 3), krebse, schildkroeten: X > 8 ? 2 : 1 };
  }

  const API = { weltEinzel, weltPanorama, besetzung, bodenAus, ZELLEN_JE_EINHEIT, SPALTEN_JE_EINHEIT };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
