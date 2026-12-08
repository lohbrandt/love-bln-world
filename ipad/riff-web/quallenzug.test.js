// Tests für quallenzug.js (mehrere Quallen im Panorama: verteilt über die Breite, folgen der Regie).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Quallenzug } = require("./quallenzug.js");
const { weltPanorama } = require("./welt.js");
const { sammelpunkt } = require("./regie.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

const DT = 1 / 60, WELT = weltPanorama(777, 103);
const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
const K = { pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 };

function buehne(anzahl = 3) {
  const z = new Quallenzug(31, WELT, anzahl);
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, musik: true, knall: false, regie: reg, monitore: MON, fische: [] };
  let t = 0;
  const lauf = (sek, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT; reg.zeit = t;
      const b = t * 2; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b);
      if (jeBild && jeBild(t, "vor", i, n) === false) return;
      z.schritt(DT, K, ein);
      ein.knall = false; reg.rueckkehr = false;
      if (jeBild) jeBild(t, "nach", i, n);
    }
  };
  return { z, reg, ein, lauf };
}
const sichtbar = (z) => z.quallen.filter((q) => q.phase !== "weg");

test("drei Quallen; ab 60 s ist in ≥ 80 % der Bilder eine zu sehen; besucht wird jedes Drittel der Breite", () => {
  const { z, lauf } = buehne();
  assert.equal(z.quallen.length, 3);
  let mit = 0, alle = 0;
  const drittel = [false, false, false];
  lauf(300, (t, wann) => {
    if (wann !== "nach") return;
    for (const q of sichtbar(z)) if (q.phase === "tanzen") drittel[q.lage.x < -WELT.X_MAX / 3 ? 0 : q.lage.x < WELT.X_MAX / 3 ? 1 : 2] = true;
    if (t >= 60) { alle++; if (sichtbar(z).length > 0) mit++; }
  });
  assert.ok(mit / alle >= 0.8, "zu sehen in " + (100 * mit / alle).toFixed(0) + " %");
  assert.deepEqual(drittel, [true, true, true]);
});

test("zwei tanzende Quallen sind nie näher als 1.0", () => {
  const { z, lauf } = buehne(4);
  lauf(300, (t, wann) => {
    if (wann !== "nach") return;
    const s = z.quallen.filter((q) => q.phase === "tanzen");
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
      const a = s[i].lage, b = s[j].lage, d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= 1.0, `Abstand ${d.toFixed(2)} bei ${t.toFixed(1)} s`);
    }
  });
});

test("Knall im Groove: alle sichtbaren gehen im selben Bild", () => {
  const { z, ein, lauf } = buehne();
  lauf(40);
  assert.ok(sichtbar(z).some((q) => q.phase === "tanzen"), "keine tanzt");
  ein.knall = true;
  lauf(DT);
  for (const q of sichtbar(z)) assert.equal(q.phase, "gehen");
});

test("Aufbau: tanzende Quallen rücken an den Sammelpunkt ihres Monitors und pulsieren doppelt so oft; ein Knall dabei ist der Drop", () => {
  const { z, reg, ein, lauf } = buehne();
  lauf(40);
  const da = z.quallen.filter((q) => q.phase === "tanzen");
  assert.ok(da.length >= 1, "keine tanzt");
  for (const q of da) q.tanzRest = 100;   // bleibt für den Test
  const punkt = da.map((q) => sammelpunkt(q.lage.x, MON, { x: 0, y: 0, z: 0 }));
  const zaehle = (sek) => { let n = 0; const vor = da.map((q) => q.stoss); lauf(sek, (t, wann) => { if (wann === "nach") da.forEach((q, i) => { if (q.stoss > vor[i] + 0.3) n++; vor[i] = q.stoss; }); }); return n; };
  const imGroove = zaehle(4);
  reg.abschnitt = "aufbau";
  lauf(6, (t, wann, i, n) => { if (wann === "vor") reg.spannung = Math.min(1, i / 480); });
  da.forEach((q, i) => {
    const d = Math.hypot(q.lage.x - punkt[i].x, q.lage.y - (punkt[i].y + 0.6));
    assert.ok(d <= 1.5, `Qualle ${i} ${d.toFixed(2)} vom Sammelpunkt`);
  });
  const imAufbau = zaehle(4);
  assert.ok(imAufbau >= 1.8 * imGroove, `Pulse im Aufbau ${imAufbau}, im Groove ${imGroove}`);
  ein.knall = true; lauf(DT);
  for (const q of da) assert.equal(q.phase, "tanzen", "Knall im Aufbau lässt sie gehen");
});

test("Rückkehr: starke Kontraktion im selben Bild, dann steigen sie ≥ 0.5 in 1 s und bleiben da", () => {
  const { z, reg, lauf } = buehne();
  lauf(40);
  const da = z.quallen.filter((q) => q.phase === "tanzen");
  assert.ok(da.length >= 1);
  for (const q of da) q.tanzRest = 100;
  reg.abschnitt = "aufbau"; reg.spannung = 1;
  lauf(4);
  const y0 = da.map((q) => q.lage.y);
  reg.abschnitt = "groove"; reg.spannung = 0; reg.rueckkehr = true; reg.wild = 1;
  lauf(DT);
  for (const q of da) assert.ok(q.breite <= 0.65, "breite " + q.breite);
  let hoch = da.map(() => 0);
  lauf(1, (t, wann) => { if (wann === "nach") da.forEach((q, i) => { hoch[i] = Math.max(hoch[i], q.lage.y - y0[i]); }); });
  da.forEach((q, i) => { assert.ok(hoch[i] >= 0.5, "steigt nur " + hoch[i].toFixed(2)); assert.equal(q.phase, "tanzen"); });
});

test("zeichne malt Quallenzellen; neueDichte behält die Lage; ohne Regie läuft es", () => {
  const { z, ein, lauf } = buehne();
  lauf(40);
  const raster = new R3.Raster(777, 103), kamera = new R3.Kamera(777, 103, { zellenJeEinheit: 25 });
  kamera.stehe(0, 0.75, 0);
  z.zeichne(raster, kamera, 1);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_QUALLE) n++;
  assert.ok(n > 20, "nur " + n);
  const x = z.quallen.map((q) => q.lage.x);
  z.neueDichte(0.5);
  assert.deepEqual(z.quallen.map((q) => q.lage.x), x);
  ein.regie = null; ein.monitore = undefined;
  lauf(10);
  for (const q of z.quallen) assert.ok(Number.isFinite(q.lage.x + q.lage.y));
});

test("Welle: jede tanzende Qualle pulsiert, wenn die Front sie erreicht (ohne Takt)", () => {
  const { z, reg, ein, lauf } = buehne();
  lauf(40);
  ein.taktAn = false; ein.bpm = 0;
  const da = z.quallen.filter((q) => q.phase === "tanzen");
  assert.ok(da.length >= 1);
  for (const q of da) q.tanzRest = 100;
  lauf(2);
  const gepulst = da.map(() => false);
  lauf(4, (t, wann, i, n) => {
    if (wann === "vor") { reg.welleX = -WELT.X_MAX + 2 * WELT.X_MAX * i / n; return; }
    da.forEach((q, j) => { if (q.stoss >= 1.3) gepulst[j] = true; });
  });
  assert.deepEqual(gepulst, da.map(() => true));
});
