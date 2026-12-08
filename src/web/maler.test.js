// Tests für maler.js: nur die reine Logik (Atlasmaße, Qualitätsregelung); gemalt wird im Browser.
const test = require("node:test");
const assert = require("node:assert");

test("maler.js lässt sich ohne DOM laden", () => {
  const M = require("./maler.js");
  assert.strictEqual(typeof M.atlasMasse, "function");
  assert.strictEqual(typeof M.Maler, "function");
});

test("atlasMasse: ganzzahlige Zellen in Gerätepixeln", () => {
  const { atlasMasse } = require("./maler.js");
  const m = atlasMasse(40, 90, 8.4, 14, 2);
  const zb = Math.ceil(8.4 * 2), zh = Math.ceil(14 * 2);
  assert.ok(m.breite >= 40 * zb);
  assert.ok(m.hoehe >= 90 * zh);
  assert.strictEqual(m.sx(3), 3 * zb);
  assert.strictEqual(m.sy(5), 5 * zh);
  assert.strictEqual(m.zelleB, zb);
  assert.strictEqual(m.zelleH, zh);
});

test("atlasMasse: dpr 1 und krumme Zellen bleiben ganzzahlig", () => {
  const { atlasMasse } = require("./maler.js");
  const m = atlasMasse(95, 82, 7.2, 13.3, 1.5);
  assert.ok(Number.isInteger(m.breite) && Number.isInteger(m.hoehe) && Number.isInteger(m.sx(94)));
});

test("Qualitätsregler: sinkt nach 2 s über 20 ms, steigt nach 5 s unter 12 ms, mit Grenzen", () => {
  const { Qualitaet } = require("./maler.js");
  const q = new Qualitaet();
  let d = 1;
  for (let i = 0; i < 400; i++) d = q.schritt(0.05, 25);
  assert.ok(Math.abs(d - 0.5) < 1e-9, "unterer Anschlag 0.5, war " + d);
  for (let i = 0; i < 1000; i++) d = q.schritt(0.05, 5);
  assert.ok(Math.abs(d - 1) < 1e-9, "oberer Anschlag 1, war " + d);
  const q2 = new Qualitaet();
  assert.strictEqual(q2.schritt(1, 25), 1, "nach 1 s noch nichts");
  assert.ok(Math.abs(q2.schritt(1.1, 25) - 0.9) < 1e-9);
  const q3 = new Qualitaet();
  for (let i = 0; i < 100; i++) q3.schritt(0.05, 16);
  assert.strictEqual(q3.dichte, 1, "zwischen 12 und 20 ms bleibt es");
});

// Attrappe für Canvas/Document: zählt Zustandswechsel und drawImage-Aufrufe.
function attrappe() {
  const log = { alpha: 0, bilder: 0 };
  const ctx = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : k === "drawImage" ? () => { log.bilder++; } : () => {}),
    set: (o, k, v) => { if (k === "globalAlpha") log.alpha++; o[k] = v; return true; },
  });
  const canvas = () => ({ width: 0, height: 0, getContext: () => ctx });
  global.document = { createElement: canvas };
  return { log, canvas: canvas() };
}

function gemischtesRaster(R3) {
  const r = new R3.Raster(40, 10);
  for (let i = 0; i < r.zeichen.length; i++) { r.zeichen[i] = 5; r.farbe[i] = 3; r.art[i] = i % 2 ? R3.ART_HINTEN : R3.ART_FISCH; }
  return r;
}

test("male: wenige Alpha-Wechsel, auch wenn Hinten und Vorn sich abwechseln", () => {
  const { log, canvas } = attrappe();
  const { Maler } = require("./maler.js"), R3 = require("./raster.js");
  const m = new Maler(canvas); m.groesse(40, 10, 8.4, 14, 2);
  log.alpha = 0;
  m.male(gemischtesRaster(R3), 0.5, 0.6);
  assert.ok(log.alpha <= 6, "globalAlpha " + log.alpha + "-mal gesetzt");
  delete global.document;
});

test("male: ohne Leuchten nur ein drawImage je belegter Zelle", () => {
  const { log, canvas } = attrappe();
  const { Maler } = require("./maler.js"), R3 = require("./raster.js");
  const m = new Maler(canvas); m.groesse(40, 10, 8.4, 14, 2);
  m.leuchten = false; log.bilder = 0;
  m.male(gemischtesRaster(R3), 0.5, 0.6);
  assert.strictEqual(log.bilder, 400);
  delete global.document;
});

test("rasterMasse: Leinwand passt ins Fenster, auch bei krummer Zellbreite", () => {
  const { rasterMasse, atlasMasse } = require("./maler.js");
  for (const [w, h, zb, dpr] of [[1194, 834, 7.224, 2], [1194, 834, 7.224, 1], [390, 834, 8.4, 2], [320, 700, 7.8, 3]]) {
    const r = rasterMasse(w, h, zb, 14, dpr), m = atlasMasse(95, 82, zb, 14, dpr);
    assert.ok(r.spalten * m.zelleB <= w * dpr, `${w}@${dpr}: ${r.spalten}×${m.zelleB} > ${w * dpr}`);
    assert.ok(r.zeilen * m.zelleH <= h * dpr);
    assert.ok(r.spalten * m.zelleB > w * dpr - m.zelleB, "keine ganze Spalte verschenkt");
  }
  assert.deepStrictEqual(rasterMasse(100, 50, 8.4, 14, 2), { spalten: 20, zeilen: 8 });   // Mindestgröße
});
