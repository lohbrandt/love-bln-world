// Tests für krebse.js (Krebse am Boden des Panoramas: seitwärts, Scheren im Takt, verstecken sich beim Knall,
// sammeln sich im Aufbau und springen bei der Rückkehr davon). Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Krebse } = require("./krebse.js");
const { weltPanorama, besetzung, bodenAus } = require("./welt.js");
const { sammelpunkt } = require("./regie.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

const DT = 1 / 60, WELT = weltPanorama(777, 103), B = besetzung(WELT, 7), BODEN = bodenAus(B.felsen);
const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
const K = { pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 };

function buehne() {
  const kr = new Krebse(5, WELT, B.krebse, BODEN, B.felsen);
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, musik: true, knall: false, regie: reg, monitore: MON };
  let t = 0;
  const lauf = (sek, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT; reg.zeit = t;
      if (ein.taktAn) { const b = t * ein.bpm / 60; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b); }
      if (jeBild && jeBild(i, n, "vor") === false) return;
      kr.schritt(DT, K, ein);
      ein.knall = false; reg.rueckkehr = false;
      if (jeBild) jeBild(i, n, "nach");
    }
  };
  return { kr, reg, ein, lauf, zeit: () => t };
}
const merke = (kr) => kr.tiere.map((k) => ({ x: k.lage.x, y: k.lage.y, z: k.lage.z }));
const ueberBoden = (k) => k.lage.y - BODEN(k.lage.x, k.lage.z) - 0.5 * k.hoehe();
const felsAbstand = (k) => Math.min(...B.felsen.map((f) => Math.hypot(k.lage.x - f.x, k.lage.z - f.z)));

test("Grundform: ein Krebs je Ort, am Ort, als Krebs3D", () => {
  const { kr } = buehne();
  assert.equal(kr.tiere.length, B.krebse.length);
  assert.ok(kr.tiere.length >= 3);
  kr.tiere.forEach((k, i) => { assert.ok(Math.abs(k.lage.x - B.krebse[i].x) < 1e-9); assert.ok(typeof k.zeichne === "function"); });
});

test("am Boden und seitwärts: im Groove über 60 s Σ|vz| ≤ 0.5·Σ|vx|, Tempo ≤ 0.3; schnell ≤ 0.5", () => {
  for (const schnell of [false, true]) {
    const { kr, reg, lauf } = buehne();
    reg.schnell = schnell;
    let vor = merke(kr), sx = 0, sz = 0, vmax = 0;
    lauf(60, (i, n, wann) => {
      if (wann !== "nach") return;
      kr.tiere.forEach((k, j) => {
        assert.ok(Math.abs(ueberBoden(k)) <= 0.05, "nicht am Boden: " + ueberBoden(k).toFixed(3));
        const dx = k.lage.x - vor[j].x, dz = k.lage.z - vor[j].z;
        sx += Math.abs(dx); sz += Math.abs(dz); vmax = Math.max(vmax, Math.hypot(dx, dz) / DT);
      });
      vor = merke(kr);
    });
    assert.ok(sx > 2, "läuft kaum: " + sx.toFixed(2));
    assert.ok(sz <= 0.5 * sx, `Σ|vz| ${sz.toFixed(2)}, Σ|vx| ${sx.toFixed(2)}`);
    assert.ok(vmax <= (schnell ? 0.5 : 0.3) + 1e-9, "Tempo " + vmax.toFixed(3));
  }
});

test("Scheren im Takt: 0.1 s nach jedem Schlag ≥ 0.8, auf der Eins 1.0, vor dem nächsten ≤ 0.3", () => {
  const { kr, ein, lauf } = buehne();
  lauf(4);
  let geprueft = 0, letzte = ein.schlaege, seit = 0, eins = false;
  lauf(8, (i, n, wann) => {
    if (wann !== "nach") return;
    seit += DT;
    if (ein.schlaege !== letzte) { letzte = ein.schlaege; seit = 0; eins = (ein.schlaege - 1) % 4 === 0; }
    else if (Math.abs(seit - 0.1) < DT / 2) {
      for (const k of kr.tiere) for (const s of k.form.schere) assert.ok(eins ? s >= 0.999 : s >= 0.8, `Schere ${s.toFixed(2)} (Eins ${eins})`);
      geprueft++;
    } else if (Math.abs(seit - (0.5 - DT)) < DT / 2) {
      for (const k of kr.tiere) for (const s of k.form.schere) assert.ok(s <= 0.3, "vor dem Schlag noch " + s.toFixed(2));
    }
  });
  assert.ok(geprueft >= 14);
});

test("Knall: geduckt ≥ 0.9 nach 0.3 s; nach 3 s ist jeder näher an seinem nächsten Felsen", () => {
  const { kr, ein, lauf } = buehne();
  lauf(10);
  const vorher = kr.tiere.map(felsAbstand);
  ein.knall = true;
  lauf(0.3);
  for (const k of kr.tiere) assert.ok(k.form.geduckt >= 0.9, "geduckt " + k.form.geduckt.toFixed(2));
  lauf(2.7, (i, n, wann) => { if (wann === "nach") for (const k of kr.tiere) assert.ok(Math.abs(ueberBoden(k)) <= 0.05); });
  kr.tiere.forEach((k, i) => assert.ok(felsAbstand(k) < vorher[i] - 0.05, `Felsabstand ${vorher[i].toFixed(2)} → ${felsAbstand(k).toFixed(2)}`));
});

test("Stille 6 s: Tempo ≤ 0.02, Scheren ≤ 0.1", () => {
  const { kr, reg, ein, lauf } = buehne();
  lauf(10);
  reg.abschnitt = "stille"; ein.musik = false; ein.taktAn = false; ein.bpm = 0;
  lauf(6);
  let vor = merke(kr);
  lauf(1, (i, n, wann) => {
    if (wann !== "nach") return;
    kr.tiere.forEach((k, j) => {
      assert.ok(Math.hypot(k.lage.x - vor[j].x, k.lage.z - vor[j].z) / DT <= 0.02);
      for (const s of k.form.schere) assert.ok(s <= 0.1);
    });
    vor = merke(kr);
  });
});

test("Aufbau 8 s: alle beim Sammelpunkt ihres Monitors; Rückkehr: Sprung ≥ 0.2 in 0.5 s, nach 3 s ≥ 1.0 weiter weg", () => {
  const { kr, reg, lauf } = buehne();
  lauf(10);
  const punkt = kr.tiere.map((k) => sammelpunkt(k.lage.x, MON, { x: 0, y: 0, z: 0 }).x);
  reg.abschnitt = "aufbau";
  lauf(8, (i, n, wann) => { if (wann === "vor") reg.spannung = Math.min(1, i / n); });
  kr.tiere.forEach((k, i) => assert.ok(Math.abs(k.lage.x - punkt[i]) <= 1.0, `${(k.lage.x - punkt[i]).toFixed(2)} vom Sammelpunkt`));
  const abstand0 = kr.tiere.map((k, i) => Math.abs(k.lage.x - punkt[i]));
  reg.abschnitt = "groove"; reg.spannung = 0; reg.rueckkehr = true; reg.wild = 1;
  const hoch = kr.tiere.map(() => 0);
  lauf(0.5, (i, n, wann) => { if (wann === "nach") kr.tiere.forEach((k, j) => { hoch[j] = Math.max(hoch[j], ueberBoden(k)); }); });
  hoch.forEach((h) => assert.ok(h >= 0.2, "Sprung nur " + h.toFixed(2)));
  lauf(2.5, (i, n, wann) => { if (wann === "vor") reg.wild = Math.max(0, 1 - (0.5 + i * DT) / 8); });
  kr.tiere.forEach((k, i) => assert.ok(Math.abs(k.lage.x - punkt[i]) >= abstand0[i] + 1.0, `nur ${(Math.abs(k.lage.x - punkt[i]) - abstand0[i]).toFixed(2)} weiter weg`));
  for (const k of kr.tiere) assert.ok(Math.abs(ueberBoden(k)) <= 0.05, "nach dem Sprung nicht gelandet");
});

test("Knall im Aufbau ist der Drop: sie ducken sich nicht", () => {
  const { kr, reg, ein, lauf } = buehne();
  lauf(5);
  reg.abschnitt = "aufbau"; reg.spannung = 1;
  lauf(3);
  ein.knall = true;
  lauf(0.3);
  for (const k of kr.tiere) assert.ok(k.form.geduckt < 0.5);
});

test("Welle: beim Durchgang beide Scheren 1.0", () => {
  const { kr, reg, ein, lauf } = buehne();
  ein.taktAn = false; ein.bpm = 0;
  lauf(5);
  const erreicht = kr.tiere.map(() => false);
  lauf(4, (i, n, wann) => {
    if (wann === "vor") reg.welleX = -WELT.X_MAX + 2 * WELT.X_MAX * i / n;
    else kr.tiere.forEach((k, j) => { if (Math.abs(k.lage.x - reg.welleX) < 0.2 && k.form.schere[0] >= 0.999 && k.form.schere[1] >= 0.999) erreicht[j] = true; });
  });
  assert.deepEqual(erreicht, kr.tiere.map(() => true));
});

test("nie näher als 0.3 untereinander (auch im Aufbau)", () => {
  const { kr, reg, lauf } = buehne();
  const pruefe = (i, n, wann) => {
    if (wann !== "nach") return;
    for (let a = 0; a < kr.tiere.length; a++) for (let b = a + 1; b < kr.tiere.length; b++) {
      const p = kr.tiere[a].lage, q = kr.tiere[b].lage;
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.3);
    }
  };
  lauf(30, pruefe);
  reg.abschnitt = "aufbau";
  lauf(15, pruefe);
});

test("zeichne malt Krebse; neueDichte behält die Lage; ohne Regie läuft es; schritt legt nichts an", () => {
  const { kr, ein, lauf } = buehne();
  lauf(2);
  const raster = new R3.Raster(777, 103), kamera = new R3.Kamera(777, 103, { zellenJeEinheit: 25 });
  kamera.stehe(0, 0.75, 0);
  kr.zeichne(raster, kamera, 1);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_TIER) n++;
  assert.ok(n > 40, "nur " + n);
  const x = kr.tiere.map((k) => k.lage.x), p0 = kr.tiere[0].punktzahl;
  kr.neueDichte(0.5);
  assert.deepEqual(kr.tiere.map((k) => k.lage.x), x);
  assert.ok(kr.tiere[0].punktzahl < p0);
  ein.regie = null; ein.monitore = undefined;
  lauf(10);
  for (const k of kr.tiere) assert.ok(Number.isFinite(k.lage.x + k.lage.y + k.lage.z));
  if (global.gc) global.gc();
  const vor = process.memoryUsage().heapUsed;
  for (let i = 0; i < 6000; i++) kr.schritt(DT, K, ein);
  assert.ok(process.memoryUsage().heapUsed - vor < 2e6);
});
