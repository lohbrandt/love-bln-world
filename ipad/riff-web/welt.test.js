// Tests für welt.js (Weltmaße für Einzelbild und Panorama).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { weltEinzel, weltPanorama, ZELLEN_JE_EINHEIT, SPALTEN_JE_EINHEIT } = require("./welt.js");

test("weltEinzel: die heutige Welt", () => {
  assert.deepEqual(weltEinzel(), { X_MAX: 6, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.4, panorama: false });
});

test("Maßstab: 25 Zellen je Einheit hoch, 41.75 Spalten breit", () => {
  assert.equal(ZELLEN_JE_EINHEIT, 25);
  assert.equal(SPALTEN_JE_EINHEIT, 41.75);
});

test("weltPanorama: drei LG (777 × 103 Zellen) → X_MAX ≈ 9.31, Y_MAX ≈ 2.92", () => {
  const w = weltPanorama(777, 103);
  assert.ok(Math.abs(w.X_MAX - 777 / 41.75 / 2) < 1e-9, "X_MAX " + w.X_MAX);
  assert.ok(Math.abs(w.Y_MAX - (0.45 + 0.6 * 103 / 25)) < 1e-9, "Y_MAX " + w.Y_MAX);
  assert.equal(w.Z_MIN, -2.8); assert.equal(w.Z_MAX, 2.5); assert.equal(w.panorama, true);
});

test("weltPanorama: ein kleines Fenster ist nie kleiner als das Einzelbild", () => {
  const klein = weltPanorama(100, 40);
  assert.equal(klein.X_MAX, 6); assert.equal(klein.Y_MAX, 2.4); assert.equal(klein.panorama, true);
});

// --- Besetzung und Landschaft ---
const { besetzung, bodenAus } = require("./welt.js");

test("besetzung im Einzelbild: genau das heutige Riff, keine neuen Gruppen", () => {
  const e = besetzung(weltEinzel(), 7);
  assert.equal(e.korallen.length, 6);
  assert.deepEqual(e.korallen[0], { x: -2.3, z: 1.4, h: 0.9, band: "koralle", seed: 3 });
  assert.equal(e.felsen.length, 4); assert.equal(e.schmuck.length, 5); assert.equal(e.seesterne.length, 5);
  assert.deepEqual(e.felsen[1], { x: 2.7, z: 2.4, a: 1.2, b: 0.55, c: 0.8 });
  assert.deepEqual(e.schmuck[0], { x: -4.6, z: -0.1, skala: 0.45, palette: "anemone_rosa" });
  assert.deepEqual(e.seesterne[3], { x: 2.7, z: 2.4, palette: "anemone_rosa", bereich: 0.35 });
  assert.deepEqual(e.seepferdHeime, [{ x: -2.3, z: 1.4 }, { x: 3.5, z: 1.2 }]);
  assert.deepEqual([e.schwaerme.length, e.quallen, e.krebse.length, e.schildkroeten], [0, 0, 0, 0]);
});

test("besetzung im Panorama (X_MAX ≈ 9.31): Anzahl wächst mit der Breite", () => {
  const p = besetzung(weltPanorama(777, 103), 7);
  assert.deepEqual([p.korallen.length, p.felsen.length, p.schmuck.length], [9, 6, 7]);
  assert.equal(p.seepferdHeime.length, 3);
  assert.equal(p.seesterne.length, 8);
  assert.deepEqual(p.schwaerme.map((s) => s.anzahl), [3, 3]);
  assert.equal(p.quallen, 3);
  assert.equal(p.krebse.length, 4);
  assert.equal(p.schildkroeten, 2);
  assert.equal(besetzung(weltPanorama(300, 60), 7).schildkroeten, 1, "schmale Welt: eine Schildkröte");
});

test("besetzung im Panorama: jedes Drittel der Breite ist bewohnt, die Mitte bleibt frei, alles in der Welt", () => {
  const w = weltPanorama(777, 103), p = besetzung(w, 7), X = w.X_MAX;
  const drittel = (x) => (x < -X / 3 ? 0 : x < X / 3 ? 1 : 2);
  for (const [name, liste] of [["korallen", p.korallen], ["seesterne", p.seesterne], ["krebse", p.krebse], ["seepferdHeime", p.seepferdHeime]]) {
    const n = [0, 0, 0];
    for (const e of liste) n[drittel(e.x)]++;
    assert.ok(n[0] > 0 && n[1] > 0 && n[2] > 0, name + " je Drittel: " + n);
  }
  for (const [name, liste] of [["korallen", p.korallen], ["felsen", p.felsen], ["schmuck", p.schmuck], ["seesterne", p.seesterne], ["krebse", p.krebse]]) {
    for (const e of liste) {
      assert.ok(Math.hypot(e.x, e.z) >= 1.2, name + " zu nah an der Hauptanemone: " + e.x + ", " + e.z);
      assert.ok(Math.abs(e.x) <= X - 0.5, name + " außerhalb: x " + e.x);
      assert.ok(e.z >= -1.6 && e.z <= 2.7, name + " z " + e.z);
    }
  }
  for (const h of p.seepferdHeime) assert.ok(p.korallen.some((c) => c.x === h.x && c.z === h.z), "Heim ohne Koralle");
  for (const s of p.schwaerme) assert.ok(Math.abs(s.heimX) < X && typeof s.palette === "string");
});

test("besetzung: gleiche Eingabe, gleiches Riff; anderer Seed, anderes Riff", () => {
  const w = weltPanorama(777, 103);
  assert.deepEqual(besetzung(w, 7), besetzung(w, 7));
  assert.notDeepEqual(besetzung(w, 7).korallen, besetzung(w, 8).korallen);
});

test("bodenAus: Sand 0, auf einem Felsen dessen Höhe", () => {
  const boden = bodenAus([{ x: 2, z: 1, a: 1, b: 0.5, c: 0.8 }]);
  assert.equal(boden(-3, 0), 0);
  assert.ok(Math.abs(boden(2, 1) - 0.5) < 1e-9);
  assert.ok(boden(2.5, 1) > 0 && boden(2.5, 1) < 0.5);
});
