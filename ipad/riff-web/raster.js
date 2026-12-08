// raster.js – Zeichenraster mit Tiefenpuffer, Glyphen und Palette für die 3D-Fassung.
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests.
// Koordinaten und Maßstab: siehe raum.js. Hier gilt sx = Spalte, sy = Zeile (0 oben),
// kleinere Tiefe z = näher. Der Raster braucht raum.js nicht.
(function (wurzel) {
  "use strict";

  // Dicht → dünn, wie in der Vorlage.
  const RAMPE = "@#8&%0OBQoaeuc+=*~-:;,.";
  const STRICHE = "-|/\\_()";

  // Index 0 = Leerzeichen, dann die Rampe (Index 1…), dann Striche, dann der Rest von ASCII 33–126.
  const GLYPHEN = (() => {
    let s = " ";
    const dazu = (c) => { if (!s.includes(c)) s += c; };
    for (const c of RAMPE) dazu(c);
    for (const c of STRICHE) dazu(c);
    for (let c = 33; c <= 126; c++) dazu(String.fromCharCode(c));
    return s;
  })();

  // ASCII-Code → Glyphenindex (0 = Leerzeichen für alles Unbekannte)
  const GLYPHEN_INDEX = new Uint8Array(128);
  for (let i = 0; i < GLYPHEN.length; i++) GLYPHEN_INDEX[GLYPHEN.charCodeAt(i)] = i;

  const IDX_STRICH_WAAG = GLYPHEN.indexOf("-");
  const IDX_STRICH_SENK = GLYPHEN.indexOf("|");
  const IDX_STRICH_AUF = GLYPHEN.indexOf("/");
  const IDX_STRICH_AB = GLYPHEN.indexOf("\\");
  const IDX_UNTEN = GLYPHEN.indexOf("_");
  const IDX_LINKS = GLYPHEN.indexOf("(");
  const IDX_RECHTS = GLYPHEN.indexOf(")");

  const STUFEN = 8;
  // Farbbänder: [Name, dunkel, hell]. Saum und Auge haben kein eigenes Verlaufsziel in der Vorgabe,
  // sie laufen über einen kleinen Bereich um ihre Grundfarbe.
  const BAENDER = [
    ["orange", "#5a1e00", "#ff9a2e"],
    ["weiss", "#6b6b70", "#ffffff"],
    ["saum", "#0a0a10", "#1a1a22"],
    ["flosse", "#7a2e00", "#ffb060"],
    ["auge", "#000000", "#202028"],
    ["anemone", "#3a0a14", "#ff5a6e"],
    ["spitze", "#ff8a9a", "#fff0c0"],
    ["wasser", "#05121e", "#2a5a7a"],
    ["sand", "#1a1612", "#6a5a44"],
    ["plankton", "#2a4a5a", "#cfefff"],
    ["koralle", "#3a0c2a", "#ff7ac0"],
    ["anemone_rosa", "#3a0a26", "#ff8ad8"],
    ["anemone_orange", "#3a1a05", "#ffb35a"],
    ["anemone_violett", "#1e0a3a", "#c28aff"],
    ["anemone_gruen", "#06301a", "#7dffb0"],
    // Ohrenqualle: tiefes Blau → kräftiges Blau (Mitte) → fast Weiß. Nur 6 Stufen, damit die Palette bei
    // 128 Farben bleibt (Farbindex und BAND_START sind 7 Bit, der Glyphenatlas wächst je Farbe).
    ["qualle", "#06124a", "#e8f6ff", "#3a8cff", 6],
  ];
  const TEXT_FARBE = "#8a8a8a";

  function hex(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; }

  const PALETTE = [[0, 0, 0]];                       // Index 0: unbenutzt (schwarz)
  const FARBEN = {};
  const BAND_START = new Uint8Array(128);            // Farbindex → Anfang seines Bandes
  const misch = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  for (const [name, dunkel, hell, mitte, stufen = STUFEN] of BAENDER) {
    const a = hex(dunkel), b = hex(hell), m = mitte ? hex(mitte) : null, start = PALETTE.length;
    for (let i = 0; i < stufen; i++) {
      const t = i / (stufen - 1);
      PALETTE.push(!m ? misch(a, b, t) : t < 0.5 ? misch(a, m, 2 * t) : misch(m, b, 2 * t - 1));
      BAND_START[start + i] = start;
    }
    FARBEN[name] = [start, stufen];
  }
  FARBEN.text = [PALETTE.length, 1];
  BAND_START[PALETTE.length] = PALETTE.length;
  PALETTE.push(hex(TEXT_FARBE));

  function farbe(name, hell) {
    const band = FARBEN[name];
    if (!band) return 0;
    const h = hell > 0 ? (hell < 1 ? hell : 1) : 0;    // begrenzt, NaN → 0
    return band[0] + Math.round(h * (band[1] - 1));
  }

  // Dieselbe Farbe um `stufen` Helligkeitsstufen dunkler, nie unter den Anfang des Bandes.
  function dunkler(f, stufen = 3) {
    const start = BAND_START[f] || 0;
    const g = f - stufen;
    return g < start ? (start || f) : g;
  }

  function rampenzeichen(hell) {
    const h = hell > 0 ? (hell < 1 ? hell : 1) : 0;
    return 1 + Math.round((1 - h) * (RAMPE.length - 1));
  }

  // dx nach rechts, dy nach oben (wie richtungszeichen in riff.js).
  function strichzeichen(dx, dy) {
    const ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
    if (ax > 2.2 * ay) return IDX_STRICH_WAAG;
    if (ay > 2.2 * ax) return IDX_STRICH_SENK;
    return dx * dy > 0 ? IDX_STRICH_AUF : IDX_STRICH_AB;
  }

  const LEER = 0, FISCH = 1, FLOSSE = 2, ANEMONE = 3, HINTEN = 4, SCHMUCK = 5, QUALLE = 6, TIER = 7;   // TIER: Seepferdchen

  class Raster {
    constructor(spalten, zeilen) {
      this.spalten = spalten;
      this.zeilen = zeilen;
      const n = spalten * zeilen;
      this.zeichen = new Uint8Array(n);
      this.farbe = new Uint8Array(n);
      this.tiefe = new Float32Array(n);
      this.art = new Uint8Array(n);
      this.leeren();
    }

    leeren() {
      this.zeichen.fill(0);
      this.farbe.fill(0);
      this.art.fill(0);
      this.tiefe.fill(Infinity);
    }

    // Setzt nur, wenn die Zelle im Raster liegt und z näher ist als der Puffer. Keine Objekt-Anlage.
    setze(sx, sy, z, glyph, farbe, art) {
      if (!(sx >= 0 && sx < this.spalten && sy >= 0 && sy < this.zeilen)) return false;   // fängt NaN mit ab
      const i = (sy | 0) * this.spalten + (sx | 0);
      if (!(z < this.tiefe[i])) return false;
      this.tiefe[i] = z;
      this.zeichen[i] = glyph;
      this.farbe[i] = farbe;
      this.art[i] = art;
      return true;
    }

    // Randzellen der Art `art` bekommen ein Strichzeichen zur offenen Seite: - oben, _ unten, ( links, ) rechts,
    // an Ecken / und \. Seiten zur Flosse (Art 2) zählen nicht. 12 % der Randzellen bleiben ohne Strich.
    umriss(art, farbeDunkler, zufall) {
      const b = this.spalten, h = this.zeilen, A = this.art;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < b; x++) {
          const i = y * b + x;
          if (A[i] !== art) continue;
          let oben = false, unten = false, links = false, rechts = false, flosse = false;
          if (y > 0) { const a = A[i - b]; if (a === FLOSSE) flosse = true; else if (a !== art) oben = true; }
          if (y < h - 1) { const a = A[i + b]; if (a === FLOSSE) flosse = true; else if (a !== art) unten = true; }
          if (x > 0) { const a = A[i - 1]; if (a === FLOSSE) flosse = true; else if (a !== art) links = true; }
          if (x < b - 1) { const a = A[i + 1]; if (a === FLOSSE) flosse = true; else if (a !== art) rechts = true; }
          if (flosse || !(oben || unten || links || rechts)) continue;   // Flossenränder bleiben offen
          if (zufall() < 0.12) continue;
          let g;
          if (oben && links) g = IDX_STRICH_AUF;
          else if (oben && rechts) g = IDX_STRICH_AB;
          else if (unten && links) g = IDX_STRICH_AB;
          else if (unten && rechts) g = IDX_STRICH_AUF;
          else if (oben) g = IDX_STRICH_WAAG;
          else if (unten) g = IDX_UNTEN;
          else if (links) g = IDX_LINKS;
          else g = IDX_RECHTS;
          this.zeichen[i] = g;
          this.farbe[i] = farbeDunkler(this.farbe[i]);
        }
      }
    }

    // Schreibt eine Zeichenkette ab (x, y), ohne Tiefenprüfung (Infozeile liegt zuletzt). Zeichen außerhalb
    // von GLYPHEN (z. B. ♪) werden Leerzeichen. Außerhalb des Rasters wird beschnitten.
    text(x, y, zeichenkette, farbe) {
      if (!(y >= 0 && y < this.zeilen)) return;
      const n = zeichenkette.length, b = this.spalten;
      for (let k = 0; k < n; k++) {
        const sx = x + k;
        if (sx < 0 || sx >= b) continue;
        const c = zeichenkette.charCodeAt(k);
        const i = y * b + sx;
        this.zeichen[i] = c < 128 ? GLYPHEN_INDEX[c] : 0;
        this.farbe[i] = farbe;
        this.art[i] = LEER;
      }
    }
  }

  const API = {
    GLYPHEN, RAMPE, PALETTE, FARBEN, farbe, dunkler, rampenzeichen, strichzeichen, Raster,
    ART_LEER: LEER, ART_FISCH: FISCH, ART_FLOSSE: FLOSSE, ART_ANEMONE: ANEMONE, ART_HINTEN: HINTEN, ART_SCHMUCK: SCHMUCK, ART_QUALLE: QUALLE, ART_TIER: TIER,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
