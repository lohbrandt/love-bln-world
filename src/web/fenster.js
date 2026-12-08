// fenster.js – mehrere Browserfenster zeigen zusammen ein Bild: wer zeigt welchen Ausschnitt?
// Läuft im Browser (window.Riff3D) und unter Node (require) für die Tests. Reine Rechnung, kein DOM.
//
// FENSTER  { id, x, y, breite, hoehe, skala = 1, versatz = 0 }   Lage auf dem Schreibtisch in Punkten
//          (screenX, screenY, innerWidth, innerHeight); skala und versatz sind der Feinabgleich je Fenster.
//
// anordnung(fenster, zelleB = 8.4, zelleH = 14) → { spalten, zeilen, teile: [{ id, spalte0, spalten, zeile0, zeilen, skala }] }
//   Die Fenster stehen nach x (bei gleichem x nach id) nebeneinander und schließen in Spalten lückenlos an:
//   die Ränder der Monitore und Lücken auf dem Schreibtisch zählen nicht. Ein Fenster ist
//   floor(breite / (zelleB·skala)) Spalten breit und floor(hoehe / (zelleH·skala)) Zeilen hoch.
//   zeile0 folgt der Höhe auf dem Schreibtisch (y gegen das oberste Fenster) plus versatz, nie unter 0.
// schneide(bild, teil, ziel) → ziel   kopiert zeichen, farbe, art des Ausschnitts in das Raster ziel;
//   was außerhalb des Bildes oder des Teils liegt, bleibt leer (0).
// monitore(anordnung, kx = 0) → [{ x0, x1 }]   das Stück Welt (x) je Fenster bei stehender Kamera mit Blick auf kx.
// feinabgleich(alt, taste) → { skala, versatz }   Pfeil rechts/links: Zeichen 2 % größer/kleiner (0.7…1.5),
//   Pfeil hoch/runter: Ausschnitt eine Zeile höher/tiefer (±40). Andere Tasten: alt unverändert.
(function (wurzel) {
  "use strict";

  const SPALTEN_JE_EINHEIT = (typeof require === "function" ? require("./welt.js") : wurzel.Riff3D).SPALTEN_JE_EINHEIT;
  const SKALA_MIN = 0.7, SKALA_MAX = 1.5, SKALA_SCHRITT = 0.02, VERSATZ_MAX = 40;

  function anordnung(fenster, zelleB = 8.4, zelleH = 14) {
    const sortiert = fenster.slice().sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    let oben = Infinity;
    for (const f of sortiert) if (f.y < oben) oben = f.y;
    const teile = [];
    let spalte = 0, zeilen = 0;
    for (const f of sortiert) {
      const skala = f.skala > 0 ? f.skala : 1;
      const t = {
        id: f.id, spalte0: spalte, spalten: Math.max(1, Math.floor(f.breite / (zelleB * skala))),
        zeile0: Math.max(0, Math.round((f.y - oben) / (zelleH * skala)) + (f.versatz | 0)),
        zeilen: Math.max(1, Math.floor(f.hoehe / (zelleH * skala))), skala,
      };
      spalte += t.spalten;
      if (t.zeile0 + t.zeilen > zeilen) zeilen = t.zeile0 + t.zeilen;
      teile.push(t);
    }
    return { spalten: spalte, zeilen, teile };
  }

  function schneide(bild, teil, ziel) {
    const b = ziel.spalten, h = ziel.zeilen;
    for (let y = 0; y < h; y++) {
      const qy = teil.zeile0 + y, zeileDa = y < teil.zeilen && qy >= 0 && qy < bild.zeilen;
      for (let x = 0; x < b; x++) {
        const qx = teil.spalte0 + x, i = y * b + x;
        if (zeileDa && x < teil.spalten && qx >= 0 && qx < bild.spalten) {
          const q = qy * bild.spalten + qx;
          ziel.zeichen[i] = bild.zeichen[q]; ziel.farbe[i] = bild.farbe[q]; ziel.art[i] = bild.art[q];
        } else { ziel.zeichen[i] = 0; ziel.farbe[i] = 0; ziel.art[i] = 0; }
      }
    }
    return ziel;
  }

  function monitore(a, kx = 0) {
    const mitte = a.spalten / 2;
    return a.teile.map((t) => ({
      x0: kx + (t.spalte0 - mitte) / SPALTEN_JE_EINHEIT, x1: kx + (t.spalte0 + t.spalten - mitte) / SPALTEN_JE_EINHEIT,
    }));
  }

  function feinabgleich(alt, taste) {
    let skala = alt.skala, versatz = alt.versatz;
    if (taste === "ArrowRight") skala += SKALA_SCHRITT;
    else if (taste === "ArrowLeft") skala -= SKALA_SCHRITT;
    else if (taste === "ArrowUp") versatz -= 1;
    else if (taste === "ArrowDown") versatz += 1;
    else return alt;
    return {
      skala: Math.min(SKALA_MAX, Math.max(SKALA_MIN, Math.round(skala * 100) / 100)),
      versatz: Math.min(VERSATZ_MAX, Math.max(-VERSATZ_MAX, versatz)),
    };
  }

  const API = { anordnung, schneide, monitore, feinabgleich };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
