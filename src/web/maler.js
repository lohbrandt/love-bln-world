// maler.js – malt das Zeichenraster mit einem Glyphen-Atlas auf eine <canvas> und legt Leuchten darüber.
// Läuft im Browser (window.Riff3D); unter Node nur die reine Logik (atlasMasse, Qualitaet) für die Tests.
//
// Leistung (Safari am iPad): der Atlas (alle GLYPHEN × alle PALETTE-Farben) wird je Größe/dpr einmal mit
// fillText gebaut. Im Bildablauf gibt es je belegte Zelle genau ein drawImage, leere Zellen (Glyph 0)
// werden übersprungen, kein fillText, kein ctx.filter, kein OffscreenCanvas. Alle Zellen liegen
// ganzzahlig in Gerätepixeln. Leuchten: Bild auf 1/4, dann auf 1/8 verkleinern und mit "lighter" zurück.
(function (wurzel) {
  "use strict";

  const R3 = typeof require === "function" ? require("./raster.js") : wurzel.Riff3D;

  // Zellgröße in ganzen Gerätepixeln; Atlas: Glyph g in Spalte g, Farbe f in Zeile f.
  function atlasMasse(glyphen, farben, zelleB, zelleH, dpr) {
    const zb = Math.ceil(zelleB * dpr), zh = Math.ceil(zelleH * dpr);
    return { zelleB: zb, zelleH: zh, breite: glyphen * zb, hoehe: farben * zh, sx: (g) => g * zb, sy: (f) => f * zh };
  }

  // Automatische Qualität: 2 s im Mittel über 20 ms -> dichte -0.1 (bis 0.5); 5 s unter 12 ms -> +0.1 (bis 1).
  class Qualitaet {
    constructor() { this.dichte = 1; this.tS = 0; this.sS = 0; this.tG = 0; this.sG = 0; }
    schritt(dt, ms) {
      this.tS += dt; this.sS += ms * dt;
      this.tG += dt; this.sG += ms * dt;
      if (this.tS >= 2) {
        if (this.sS / this.tS > 20 && this.dichte > 0.5) { this.dichte = Math.max(0.5, Math.round((this.dichte - 0.1) * 10) / 10); this.tG = this.sG = 0; }
        this.tS = this.sS = 0;
      }
      if (this.tG >= 5) {
        if (this.sG / this.tG < 12 && this.dichte < 1) this.dichte = Math.min(1, Math.round((this.dichte + 0.1) * 10) / 10);
        this.tG = this.sG = 0;
      }
      return this.dichte;
    }
  }

  class Maler {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.atlas = null; this.atlasKey = "";
      this.k4 = document.createElement("canvas"); this.c4 = this.k4.getContext("2d");
      this.k8 = document.createElement("canvas"); this.c8 = this.k8.getContext("2d");
      this.spalten = 0; this.zeilen = 0; this.m = null;
      this.leuchten = true;   // Taste G / ?glanz=0
      this.farbCss = R3.PALETTE.map((c) => "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")");
    }

    // Stellt Leinwand, Leuchten und (nur bei neuer Größe) den Atlas ein. Rückgabe: Leinwandgröße in CSS-Pixeln.
    groesse(spalten, zeilen, zelleB, zelleH, dpr) {
      const m = atlasMasse(R3.GLYPHEN.length, R3.PALETTE.length, zelleB, zelleH, dpr);
      this.m = m; this.spalten = spalten; this.zeilen = zeilen;
      const w = spalten * m.zelleB, h = zeilen * m.zelleH;
      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
      const w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
      this.k4.width = w4; this.k4.height = h4; this.k8.width = w8; this.k8.height = h8;
      this.c4.imageSmoothingEnabled = true; this.c8.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingEnabled = true;
      const key = m.zelleB + "x" + m.zelleH;
      if (key !== this.atlasKey) { this.baueAtlas(m); this.atlasKey = key; }
      return { breite: w / dpr, hoehe: h / dpr };
    }

    baueAtlas(m) {
      const a = this.atlas || (this.atlas = document.createElement("canvas"));
      a.width = m.breite; a.height = m.hoehe;
      const c = a.getContext("2d");
      c.clearRect(0, 0, a.width, a.height);
      c.font = Math.max(6, Math.round(m.zelleH * 12 / 14)) + "px ui-monospace, Menlo, monospace";
      c.textBaseline = "middle";
      const dy = m.zelleH / 2;
      for (let f = 1; f < R3.PALETTE.length; f++) {
        c.fillStyle = this.farbCss[f];
        for (let g = 1; g < R3.GLYPHEN.length; g++) {
          const ch = R3.GLYPHEN[g];
          if (ch !== " ") c.fillText(ch, m.sx(g), m.sy(f) + dy);
        }
      }
    }

    // glanz: Stärke des Leuchtens (Szene.glut); licht: dimmt die Wasserzellen (Art HINTEN).
    male(raster, glanz, licht) {
      const ctx = this.ctx, m = this.m, zb = m.zelleB, zh = m.zelleH, atlas = this.atlas;
      const sp = this.spalten, ze = this.zeilen, zeichen = raster.zeichen, farbe = raster.farbe, art = raster.art;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, sp * zb, ze * zh);
      // Zwei Durchgänge statt Alpha-Wechsel je Zelle: Safari bündelt drawImage nur bei gleichem Zustand.
      const hinten = R3.ART_HINTEN;
      for (let durchgang = 0; durchgang < 2; durchgang++) {
        const nurHinten = durchgang === 0;
        ctx.globalAlpha = nurHinten ? licht : 1;
        for (let y = 0, i = 0; y < ze; y++) {
          const dy = y * zh;
          for (let x = 0; x < sp; x++, i++) {
            const g = zeichen[i];
            if (g === 0 || (art[i] === hinten) !== nurHinten) continue;
            ctx.drawImage(atlas, g * zb, farbe[i] * zh, zb, zh, x * zb, dy, zb, zh);
          }
        }
      }
      ctx.globalAlpha = 1;
      if (!this.leuchten) return;
      const k4 = this.k4, k8 = this.k8;
      this.c4.drawImage(this.canvas, 0, 0, k4.width, k4.height);
      this.c8.drawImage(k4, 0, 0, k8.width, k8.height);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.35 * glanz;
      ctx.drawImage(k4, 0, 0, sp * zb, ze * zh);
      ctx.globalAlpha = 0.25 * glanz;
      ctx.drawImage(k8, 0, 0, sp * zb, ze * zh);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
  }

  // Spalten und Zeilen so, dass die Leinwand (ganzzahlige Zellen in Gerätepixeln) ins Fenster passt.
  function rasterMasse(fensterB, fensterH, zelleB, zelleH, dpr) {
    const zb = Math.ceil(zelleB * dpr), zh = Math.ceil(zelleH * dpr);
    return {
      spalten: Math.max(20, Math.floor(fensterB * dpr / zb)),
      zeilen: Math.max(8, Math.floor(fensterH * dpr / zh)),
    };
  }

  const API = { atlasMasse, rasterMasse, Qualitaet, Maler };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
