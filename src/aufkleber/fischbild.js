// fischbild.js – rendert Clownfische und Anemone mit dem Code der Riff-App (src/web) in ein Zeichenraster
// und gibt es als JSON aus. Damit stammt die Optik der Aufkleber immer aus der aktuellen App.
// Aufruf: node src/aufkleber/fischbild.js [vorlage.json] > fischbild.json
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const web = path.join(__dirname, "..", "web");
const R3 = Object.assign({}, require(path.join(web, "raum.js")), require(path.join(web, "raster.js")),
  require(path.join(web, "fisch3d.js")), require(path.join(web, "anemone3d.js")));

const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");

// Eine Ebene = eigenes Raster, damit der Generator jede Ebene getrennt ausgeben kann.
function ebene(sp, ze, objekte) {
  const raster = new R3.Raster(sp, ze), kamera = new R3.Kamera(sp, ze);
  for (const o of objekte) o.zeichne(raster, kamera, 0);
  const zellen = [];
  for (let i = 0; i < raster.zeichen.length; i++) {
    const g = raster.zeichen[i];
    if (!g) continue;
    zellen.push([i % sp, (i / sp) | 0, R3.GLYPHEN[g], hex(R3.PALETTE[raster.farbe[i]])]);
  }
  return zellen;
}

function fisch(groesse, seed, lage) {
  const f = new R3.Fisch3D(groesse, seed, 1.6);
  Object.assign(f.lage, lage);
  return f;
}

function erzeuge(v) {
  const sp = v.spalten || 110, ze = v.zeilen || 52;
  const mitteY = (0.75 * ze - ze / 2) / (0.42 * ze);
  const haupt = v.hauptfisch || {};
  const ebenen = {
    hauptfisch: ebene(sp, ze, [fisch(haupt.groesse || 1.9, haupt.seed || 7,
      { x: haupt.x || 0, y: mitteY + (haupt.y || 0.1), z: 0, yaw: haupt.yaw ?? -0.35, pitch: haupt.pitch ?? 0.05 })]),
    nebenfische: ebene(sp, ze, (v.nebenfische || []).map((n, i) =>
      fisch(n.groesse || 0.6, n.seed || 11 + i, { x: n.x, y: mitteY + n.y, z: n.z ?? 0.5, yaw: n.yaw ?? 0, pitch: 0 }))),
    riff: ebene(sp, ze, (v.anemonen || []).map((a) => {
      const an = new R3.Anemone3D(a.seed || 3, a.arme || 40, 12, a.skala || 1, { x: a.x || 0, z: a.z || 0, palette: a.palette });
      return { zeichne: (r, k) => an.zeichne(r, k, 0) };
    })),
  };
  return { spalten: sp, zeilen: ze, ebenen };
}

if (require.main === module) {
  const v = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")).fischbild || {} : {};
  process.stdout.write(JSON.stringify(erzeuge(v)));
}
module.exports = { erzeuge };
