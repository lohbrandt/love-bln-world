// Tests für schildkroeten.js (Schildkröten ziehen langsam und hoch durchs Panorama, kommen und gehen,
// schlagen die Flossen im halben Takt und folgen der Regie). Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Schildkroeten } = require("./schildkroeten.js");
const { weltPanorama } = require("./welt.js");
const { sammelpunkt } = require("./regie.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));

const DT = 1 / 60, WELT = weltPanorama(777, 103), X = WELT.X_MAX;
const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
const K = { pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 };

function buehne() {
  const sk = new Schildkroeten(9, WELT, 2);
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, musik: true, knall: false, regie: reg, monitore: MON };
  let t = 0;
  const lauf = (sek, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT; reg.zeit = t;
      if (ein.taktAn) { const b = t * ein.bpm / 60; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b); }
      if (jeBild && jeBild(i, n, "vor") === false) return;
      sk.schritt(DT, K, ein);
      ein.knall = false; reg.rueckkehr = false;
      if (jeBild) jeBild(i, n, "nach");
    }
  };
  return { sk, reg, ein, lauf, zeit: () => t };
}
const merke = (sk) => sk.tiere.map((k) => ({ x: k.lage.x, y: k.lage.y, z: k.lage.z }));
const sichtbar = (sk, i) => sk.phase[i] === "zieht" && Math.abs(sk.tiere[i].lage.x) <= X - 0.5;
// bis ein Tier sichtbar ist (höchstens 120 s)
function bisSichtbar(sk, lauf, rand = 2.5) {
  let j = -1;
  lauf(120, () => { for (let i = 0; i < sk.tiere.length; i++) if (sk.phase[i] === "zieht" && Math.abs(sk.tiere[i].lage.x) < X - rand) { j = i; return false; } });
  assert.ok(j >= 0, "kein Tier kam ins Bild");
  return j;
}

test("zieht durch, kommt und geht: beide Seiten, weg und 8…15 s später wieder da", () => {
  const { sk, lauf, zeit } = buehne();
  assert.equal(sk.tiere.length, 2);
  const links = [false, false], rechts = [false, false], pausen = [[], []], wegSeit = [-1, -1], vorher = sk.phase.slice();
  lauf(400, (i, n, wann) => {
    if (wann !== "nach") return;
    sk.tiere.forEach((k, j) => {
      if (k.lage.x < -0.5 * X) links[j] = true;
      if (k.lage.x > 0.5 * X) rechts[j] = true;
      if (sk.phase[j] === "weg") assert.ok(Math.abs(k.lage.x) > X + 2, "weg, aber bei x " + k.lage.x.toFixed(2));
      if (vorher[j] !== "weg" && sk.phase[j] === "weg") wegSeit[j] = zeit();
      if (vorher[j] === "weg" && sk.phase[j] === "zieht" && wegSeit[j] > 0) pausen[j].push(zeit() - wegSeit[j]);
      vorher[j] = sk.phase[j];
    });
  });
  assert.deepEqual(links, [true, true]); assert.deepEqual(rechts, [true, true]);
  pausen.forEach((p, j) => { assert.ok(p.length >= 1, "Tier " + j + " nie zurück"); for (const s of p) assert.ok(s >= 8 - 0.1 && s <= 15 + 0.1, "Pause " + s.toFixed(1)); });
});

test("oben und langsam: im Groove 1.0 ≤ y ≤ Y_MAX − 0.2, Tempo ≤ 0.45; schnell ≤ 0.6; zwei sichtbare nie näher als 2.0", () => {
  for (const schnell of [false, true]) {
    const { sk, reg, lauf } = buehne();
    reg.schnell = schnell;
    let vor = merke(sk), vmax = 0;
    lauf(200, (i, n, wann) => {
      if (wann !== "nach") return;
      sk.tiere.forEach((k, j) => {
        if (sk.phase[j] !== "zieht") return;
        assert.ok(k.lage.y >= 1.0 && k.lage.y <= WELT.Y_MAX - 0.2, "y " + k.lage.y.toFixed(2));
        vmax = Math.max(vmax, Math.hypot(k.lage.x - vor[j].x, k.lage.y - vor[j].y, k.lage.z - vor[j].z) / DT);
      });
      if (sichtbar(sk, 0) && sichtbar(sk, 1)) {
        const a = sk.tiere[0].lage, b = sk.tiere[1].lage;
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) >= 2.0);
      }
      vor = merke(sk);
    });
    assert.ok(vmax <= (schnell ? 0.6 : 0.45) + 1e-9, "Tempo " + vmax.toFixed(3));
  }
});

test("halber Takt: die Flossenphase wächst um π je Schlag (± 10 %)", () => {
  const { sk, lauf } = buehne();
  const j = bisSichtbar(sk, lauf);
  const f0 = sk.tiere[j].form.flosse;
  lauf(8);   // 16 Schläge bei 120 BPM
  const je = (sk.tiere[j].form.flosse - f0) / 16;
  assert.ok(Math.abs(je - Math.PI) <= 0.1 * Math.PI, "je Schlag " + je.toFixed(2));
});

test("Knall: Kopf ein (≤ 0.1 nach 0.3 s), taucht in 1 s ≥ 0.3 ab, nie unter 1.0, nach 4 s Kopf wieder draußen", () => {
  const { sk, ein, lauf } = buehne();
  const j = bisSichtbar(sk, lauf);
  const y0 = sk.tiere[j].lage.y;
  ein.knall = true;
  lauf(0.3);
  assert.ok(sk.tiere[j].form.kopf <= 0.1, "kopf " + sk.tiere[j].form.kopf.toFixed(2));
  let tief = y0;
  lauf(0.7, (i, n, wann) => { if (wann === "nach") { tief = Math.min(tief, sk.tiere[j].lage.y); assert.ok(sk.tiere[j].lage.y >= 1.0); } });
  assert.ok(y0 - tief >= 0.3 || tief <= 1.0 + 1e-6, `taucht nur ${(y0 - tief).toFixed(2)} ab`);
  lauf(3);
  assert.ok(sk.tiere[j].form.kopf >= 0.9);
});

test("Aufbau: ein sichtbares Tier kreist ≤ 1.8 um den Sammelpunkt seines Monitors (y + 0.8); Rückkehr: Tempo ≥ 1.0 in 1 s, steigt", () => {
  const { sk, reg, lauf } = buehne();
  const j = bisSichtbar(sk, lauf);
  const p = sammelpunkt(sk.tiere[j].lage.x, MON, { x: 0, y: 0, z: 0 });
  reg.abschnitt = "aufbau";
  lauf(8, (i, n, wann) => { if (wann === "vor") reg.spannung = Math.min(1, i / 480); });
  lauf(4, (i, n, wann) => {
    if (wann !== "nach") return;
    const L = sk.tiere[j].lage, d = Math.hypot(L.x - p.x, L.y - (p.y + 0.8));
    assert.ok(d <= 1.8, "Abstand " + d.toFixed(2));
  });
  reg.abschnitt = "groove"; reg.spannung = 0; reg.rueckkehr = true; reg.wild = 1;
  const y0 = sk.tiere[j].lage.y;
  let vor = merke(sk)[j], vmax = 0;
  lauf(1, (i, n, wann) => { if (wann === "nach") { const L = sk.tiere[j].lage; vmax = Math.max(vmax, Math.hypot(L.x - vor.x, L.y - vor.y, L.z - vor.z) / DT); vor = { x: L.x, y: L.y, z: L.z }; } });
  assert.ok(vmax >= 1.0, "Tempo " + vmax.toFixed(2));
  assert.ok(sk.tiere[j].lage.y > y0 || sk.tiere[j].lage.y >= WELT.Y_MAX - 0.2 - 1e-6, "steigt nicht");
});

test("Stille: gleitet weiter (Tempo 0.1…0.2), Flossen ruhen", () => {
  const { sk, reg, ein, lauf } = buehne();
  const j = bisSichtbar(sk, lauf, 5);
  reg.abschnitt = "stille"; ein.musik = false; ein.taktAn = false; ein.bpm = 0;
  lauf(5);
  const f0 = sk.tiere[j].form.flosse;
  let vor = merke(sk)[j];
  lauf(2, (i, n, wann) => {
    if (wann !== "nach") return;
    const L = sk.tiere[j].lage, v = Math.hypot(L.x - vor.x, L.y - vor.y, L.z - vor.z) / DT;
    assert.ok(v >= 0.1 && v <= 0.2, "Tempo " + v.toFixed(3));
    vor = { x: L.x, y: L.y, z: L.z };
  });
  assert.ok(Math.abs(sk.tiere[j].form.flosse - f0) < 0.05, "Flossen schlagen");
});

test("zeichne malt die Tiere; neueDichte behält die Lage; ohne Regie läuft es; schritt legt nichts an", () => {
  const { sk, ein, lauf } = buehne();
  const j = bisSichtbar(sk, lauf);
  const raster = new R3.Raster(777, 103), kamera = new R3.Kamera(777, 103, { zellenJeEinheit: 25 });
  kamera.stehe(0, 0.75, 0);
  sk.zeichne(raster, kamera, 1);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_TIER) n++;
  assert.ok(n > 100, "nur " + n);
  const x = sk.tiere.map((k) => k.lage.x), p0 = sk.tiere[j].punktzahl;
  sk.neueDichte(0.5);
  assert.deepEqual(sk.tiere.map((k) => k.lage.x), x);
  assert.ok(sk.tiere[j].punktzahl < p0);
  ein.regie = null; ein.monitore = undefined;
  lauf(10);
  for (const k of sk.tiere) assert.ok(Number.isFinite(k.lage.x + k.lage.y + k.lage.z + k.lage.yaw + k.lage.pitch));
  if (global.gc) global.gc();
  const vor = process.memoryUsage().heapUsed;
  for (let i = 0; i < 6000; i++) sk.schritt(DT, K, ein);
  assert.ok(process.memoryUsage().heapUsed - vor < 2e6);
});

test("Welle: eine sichtbare Schildkröte leuchtet auf, wenn die Front sie erreicht", () => {
  const { sk, reg, ein, lauf } = buehne();
  const j = bisSichtbar(sk, lauf);
  ein.taktAn = false; ein.bpm = 0;
  let max = 0;
  lauf(4, (i, n, wann) => {
    if (wann === "vor") reg.welleX = -X + 2 * X * i / n;
    else max = Math.max(max, sk.tiere[j].form.licht);
  });
  assert.ok(max >= 0.8, "licht " + max.toFixed(2));
});

// --- öfter und näher (Plan Tanzen, Task 4) ---
test("öfter da: in 400 s sind in ≥ 30 % der Bilder beide Schildkröten zugleich sichtbar (vorher 11 %)", () => {
  const { sk, lauf } = buehne();
  let da = 0, alle = 0;
  lauf(400, (i, n, wann) => { if (wann !== "nach") return; alle++; if (sichtbar(sk, 0) && sichtbar(sk, 1)) da++; });
  assert.ok(da >= 0.3 * alle, "beide sichtbar " + (100 * da / alle).toFixed(0) + " %");
});

test("auf Fischhöhe: im Groove mittlere Höhe der sichtbaren Tiere 1.15…1.45; kein gezeichneter Punkt unter y 0.7", () => {
  const { sk, lauf } = buehne();
  const raster = new R3.Raster(777, 103), kamera = new R3.Kamera(777, 103, { zellenJeEinheit: 25 });
  let summe = 0, n = 0, tief = Infinity;
  lauf(300, (i, m, wann) => {
    if (wann !== "nach") return;
    for (let j = 0; j < 2; j++) if (sichtbar(sk, j)) { summe += sk.tiere[j].lage.y; n++; }
    if (i % 60 === 0) {
      sk.zeichne(raster, kamera);
      for (let j = 0; j < 2; j++) {
        if (!sichtbar(sk, j)) continue;
        const k = sk.tiere[j];
        for (let q = 0; q < k.punktzahl; q++) tief = Math.min(tief, k.p[3 * q + 1]);
      }
    }
  });
  assert.ok(n > 0, "nie sichtbar");
  const mittel = summe / n;
  assert.ok(mittel >= 1.15 && mittel <= 1.45, "mittlere Höhe " + mittel.toFixed(2));
  assert.ok(tief >= 0.7, "tiefster Punkt " + tief.toFixed(2));
});

