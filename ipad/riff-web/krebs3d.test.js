// Tests für krebs3d.js (Krebs als Punktwolke: flacher Panzer, zwei Scheren, acht Beine, Augenstiele).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const { Krebs3D } = require("./krebs3d.js");

function buehne() {
  const raster = new R3.Raster(142, 59), kamera = new R3.Kamera(142, 59);
  for (let i = 0; i < 300; i++) kamera.folge([0, 0.3, 0], 0.1);
  return { raster, kamera };
}
function gemalt(k) {
  const { raster, kamera } = buehne();
  k.zeichne(raster, kamera);
  let n = 0, oben = Infinity, unten = -Infinity;
  for (let i = 0; i < raster.art.length; i++) {
    if (raster.art[i] !== R3.ART_TIER) continue;
    n++;
    const y = Math.floor(i / raster.spalten);
    oben = Math.min(oben, y); unten = Math.max(unten, y);
  }
  return { n, oben, unten, hoehe: unten - oben + 1 };
}
function krebs(o = {}) {
  const k = new Krebs3D(3, o.dichte || 1);
  k.lage.y = 0.5 * k.hoehe();
  return k;
}

test("zeichne malt den Krebs (≥ 30 Zellen ART_TIER), radius und hoehe sind positiv", () => {
  const k = krebs();
  assert.ok(gemalt(k).n >= 30, "nur " + gemalt(k).n);
  assert.ok(k.radius() > 0.1 && k.hoehe() > 0.05);
  assert.equal(k.groesse, 0.35);
});

test("Scheren gehoben: die oberste gemalte Zeile liegt ≥ 2 Zeilen höher", () => {
  const a = krebs(), b = krebs();
  a.form.schere[0] = a.form.schere[1] = 0;
  b.form.schere[0] = b.form.schere[1] = 1;
  assert.ok(gemalt(a).oben - gemalt(b).oben >= 2, `oben ${gemalt(a).oben} → ${gemalt(b).oben}`);
});

test("geduckt: gemalte Höhe höchstens 70 % (Scheren unten)", () => {
  const a = krebs(), b = krebs();
  b.form.geduckt = 1;
  b.lage.y = 0.5 * b.hoehe();
  assert.ok(gemalt(b).hoehe <= 0.7 * gemalt(a).hoehe, `Höhe ${gemalt(a).hoehe} → ${gemalt(b).hoehe}`);
});

test("dichte 0.5 → weniger Punkte; zeichne legt nichts an", () => {
  assert.ok(new Krebs3D(3, 0.5).punktzahl < new Krebs3D(3, 1).punktzahl);
  const k = krebs(), { raster, kamera } = buehne();
  const puffer = { p: k.p, sx: k.sx, sy: k.sy, tz: k.tz };
  for (let i = 0; i < 100; i++) { k.form.beine += 0.1; k.form.schere[0] = (i % 10) / 10; k.zeichne(raster, kamera); }
  for (const [n, v] of Object.entries(puffer)) assert.equal(k[n], v, n);
});

test("palette: der Panzer malt im gewählten Band", () => {
  const k = new Krebs3D(3, 1, { palette: "anemone_violett" });
  k.lage.y = 0.5 * k.hoehe();
  const { raster, kamera } = buehne(), [b0, bn] = R3.FARBEN.anemone_violett;
  k.zeichne(raster, kamera);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_TIER && raster.farbe[i] >= b0 && raster.farbe[i] < b0 + bn) n++;
  assert.ok(n >= 20, "nur " + n);
});
