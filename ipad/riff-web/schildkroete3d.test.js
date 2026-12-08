// Tests für schildkroete3d.js (Meeresschildkröte als Punktwolke: Panzer mit Schildmuster, vier Flossen, Kopf am Hals).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const { Schildkroete3D } = require("./schildkroete3d.js");

const SP = 200, ZE = 90;
function buehne() {
  const raster = new R3.Raster(SP, ZE), kamera = new R3.Kamera(SP, ZE);
  for (let i = 0; i < 300; i++) kamera.folge([0, 1, 0], 0.1);
  return { raster, kamera };
}
function gemalt(t) {
  const { raster, kamera } = buehne();
  t.zeichne(raster, kamera);
  let n = 0, links = Infinity, rechts = -Infinity;
  const zeilen = [];
  for (let i = 0; i < raster.art.length; i++) {
    if (raster.art[i] !== R3.ART_TIER) continue;
    n++;
    const x = i % raster.spalten;
    links = Math.min(links, x); rechts = Math.max(rechts, x);
    zeilen.push(Math.floor(i / raster.spalten));
  }
  return { n, laenge: rechts - links + 1, zeilen };
}
function tier(o = {}) {
  const t = new Schildkroete3D(4, o.dichte || 1);
  t.lage.y = 1;
  return t;
}

test("zeichne malt die Schildkröte groß (≥ 150 Zellen ART_TIER bei groesse 2.2)", () => {
  const t = tier();
  assert.equal(t.groesse, 2.2);
  assert.ok(gemalt(t).n >= 150, "nur " + gemalt(t).n);
  assert.ok(t.radius() > 0.5);
});

test("Kopf eingezogen: gemalte Länge ≤ 90 %", () => {
  const a = tier(), b = tier();
  b.form.kopf = 0;
  assert.ok(gemalt(b).laenge <= 0.9 * gemalt(a).laenge, `Länge ${gemalt(a).laenge} → ${gemalt(b).laenge}`);
});

test("Flossenschlag: flosse 0 gegen π/2 verschiebt die Flossenspitzen um ≥ 2 Zeilen", () => {
  const a = tier(), b = tier();
  a.form.flosse = 0; b.form.flosse = Math.PI / 2;
  const spitze = (t) => { const s = t.flossenSpitze(0); return s; };
  const { kamera } = buehne(), sy = (p) => { const P = new Float32Array([p.x, p.y, p.z]), X = new Float32Array(1), Y = new Float32Array(1), Z = new Float32Array(1); kamera.projiziere(P, 1, X, Y, Z); return Y[0]; };
  assert.ok(Math.abs(sy(spitze(a)) - sy(spitze(b))) >= 2, `Zeilen ${sy(spitze(a)).toFixed(1)} → ${sy(spitze(b)).toFixed(1)}`);
  const za = gemalt(a).zeilen, zb = gemalt(b).zeilen;
  assert.notDeepEqual(za, zb);
});

test("dichte 0.5 → weniger Punkte; zeichne legt nichts an", () => {
  assert.ok(new Schildkroete3D(4, 0.5).punktzahl < new Schildkroete3D(4, 1).punktzahl);
  const t = tier(), { raster, kamera } = buehne();
  const puffer = { p: t.p, sx: t.sx, sy: t.sy, tz: t.tz };
  for (let i = 0; i < 100; i++) { t.form.flosse += 0.2; t.lage.yaw = 0.03 * i; t.zeichne(raster, kamera); }
  for (const [n, v] of Object.entries(puffer)) assert.equal(t[n], v, n);
});
