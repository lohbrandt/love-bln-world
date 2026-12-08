// Tests für schwarm.js (kleiner Fischschwarm im Panorama: hält zusammen, zieht weit, folgt der Regie).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const { Schwarm } = require("./schwarm.js");
const { weltPanorama } = require("./welt.js");
const { festerZufall } = require("./testzufall.js");
const R3 = Object.assign({}, require("./raum.js"), require("./raster.js"));
const test = (name, fn) => test0(name, (...a) => { festerZufall(6); return fn(...a); });

const DT = 1 / 60, WELT = weltPanorama(777, 103);
const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
const K = { pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.3, schlag: 0, knall: false, bpm: 120, stille: 0 };

function buehne(opt = {}) {
  const s = new Schwarm(21, WELT, Object.assign({ anzahl: 3, palette: "plankton", heimX: -4.6 }, opt));
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = { taktAn: true, takt: 0, schlaege: 1, bpm: 120, musik: true, knall: false, regie: reg, monitore: MON };
  let t = 0;
  const lauf = (sek, jeBild) => {
    for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
      t += DT; reg.zeit = t;
      const b = t * 2; ein.schlaege = Math.floor(b) + 1; ein.takt = b - Math.floor(b);
      if (jeBild && jeBild(i, n, "vor") === false) return;
      s.schritt(DT, K, ein);
      ein.knall = false; reg.rueckkehr = false;
      if (jeBild) jeBild(i, n, "nach");
    }
  };
  return { s, reg, ein, lauf };
}
function abstaende(s) {
  let max = 0, min = Infinity, summe = 0, n = 0;
  for (let i = 0; i < s.fische.length; i++) for (let j = i + 1; j < s.fische.length; j++) {
    const a = s.fische[i].lage, b = s.fische[j].lage, d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    max = Math.max(max, d); min = Math.min(min, d); summe += d; n++;
  }
  return { max, min, mittel: summe / n };
}
const mitteX = (s) => s.fische.reduce((a, f) => a + f.lage.x, 0) / s.fische.length;
const tempo = (s, vorher) => s.fische.reduce((a, f, i) => a + Math.hypot(f.lage.x - vorher[i].x, f.lage.y - vorher[i].y, f.lage.z - vorher[i].z), 0) / s.fische.length / DT;
const merke = (s) => s.fische.map((f) => ({ x: f.lage.x, y: f.lage.y, z: f.lage.z }));

test("Grundform: drei kleine Fische in der gewählten Farbe, in der Welt", () => {
  const { s, lauf } = buehne();
  assert.equal(s.fische.length, 3);
  for (const f of s.fische) { assert.equal(f.groesse, 0.6); assert.equal(f.palette, "plankton"); }
  lauf(5, (i, n, wann) => { if (wann === "nach") for (const f of s.fische) assert.ok(Math.abs(f.lage.x) <= WELT.X_MAX && f.lage.y > 0.2 && f.lage.y <= WELT.Y_MAX && Number.isFinite(f.lage.yaw)); });
});

test("Zusammenhalt: über 60 s größter Paarabstand in ≥ 90 % der Bilder ≤ 2.5, nie unter 0.25", () => {
  const { s, lauf } = buehne();
  lauf(10);
  let gut = 0, alle = 0;
  lauf(60, (i, n, wann) => {
    if (wann !== "nach") return;
    const a = abstaende(s);
    alle++; if (a.max <= 2.5) gut++;
    assert.ok(a.min >= 0.25, "Abstand " + a.min.toFixed(2));
  });
  assert.ok(gut / alle >= 0.9, "zusammen nur in " + (100 * gut / alle).toFixed(0) + " %");
});

test("zieht weit: in 240 s besucht der Schwarm beide Hälften der Breite weit draußen", () => {
  const { s, lauf } = buehne();
  let links = false, rechts = false;
  lauf(240, (i, n, wann) => { if (wann === "nach") { const x = mitteX(s); if (x < -0.5 * WELT.X_MAX) links = true; if (x > 0.5 * WELT.X_MAX) rechts = true; } });
  assert.ok(links && rechts, "links " + links + ", rechts " + rechts);
});

test("Knall: der Schwarm spritzt auseinander (mittlerer Abstand ≥ 1.5-fach in 1 s) und findet sich wieder", () => {
  const { s, ein, lauf } = buehne();
  lauf(20);
  const vorher = abstaende(s).mittel;
  let groesster = 0;
  ein.knall = true;
  lauf(1, (i, n, wann) => { if (wann === "nach") groesster = Math.max(groesster, abstaende(s).mittel); });
  assert.ok(groesster >= 1.5 * vorher, `vorher ${vorher.toFixed(2)}, danach höchstens ${groesster.toFixed(2)}`);
  lauf(20);
  assert.ok(abstaende(s).max <= 2.5, "nach 20 s noch zerstreut: " + abstaende(s).max.toFixed(2));
});

test("schneller Track: mittleres Tempo mindestens 1.3-mal so hoch", () => {
  const mittel = (schnell) => {
    festerZufall(6);
    const { s, reg, lauf } = buehne();
    reg.schnell = schnell;
    lauf(5);
    let summe = 0, n = 0, vor = merke(s);
    lauf(30, (i, m, wann) => { if (wann === "nach") { summe += tempo(s, vor); n++; vor = merke(s); } });
    return summe / n;
  };
  const langsam = mittel(false), schnell = mittel(true);
  assert.ok(schnell >= 1.3 * langsam, `schnell ${schnell.toFixed(2)}, langsam ${langsam.toFixed(2)}`);
});

test("Aufbau: alle sammeln sich am Punkt ihres Monitors; Rückkehr: nach 1 s sind alle davon", () => {
  const { s, reg, lauf } = buehne();
  lauf(10);
  reg.abschnitt = "aufbau";
  lauf(8, (i, n, wann) => { if (wann === "vor") reg.spannung = Math.min(1, i / n); });
  const p = { x: s.punkt.x, y: s.punkt.y, z: s.punkt.z };
  assert.ok(MON.some((m) => Math.abs(p.x - 0.5 * (m.x0 + m.x1)) < 1e-9), "Sammelpunkt nicht in der Mitte eines Monitors: " + p.x);
  const fern = (f) => Math.hypot(f.lage.x - p.x, f.lage.y - p.y, f.lage.z - p.z);
  for (const f of s.fische) assert.ok(fern(f) <= 1.3, "im Aufbau " + fern(f).toFixed(2) + " vom Punkt");
  reg.abschnitt = "groove"; reg.spannung = 0; reg.rueckkehr = true; reg.wild = 1;
  lauf(1, (i, n, wann) => { if (wann === "vor") reg.wild = 1 - i * DT / 8; });
  for (const f of s.fische) assert.ok(fern(f) >= 1.5, "1 s nach der Rückkehr nur " + fern(f).toFixed(2) + " entfernt");
  for (const f of s.fische) assert.ok(f.lage.y > 0.2, "im Boden");
});

test("Knall im Aufbau ist der Drop: der Schwarm bleibt beisammen", () => {
  const { s, reg, ein, lauf } = buehne();
  lauf(10);
  reg.abschnitt = "aufbau"; reg.spannung = 1;
  lauf(6);
  const vorher = abstaende(s).mittel;
  ein.knall = true;
  lauf(1);
  assert.ok(abstaende(s).mittel <= 1.3 * vorher + 0.2);
});

test("Stille: nach 10 s treiben sie nur noch (mittleres Tempo ≤ 0.15)", () => {
  const { s, reg, ein, lauf } = buehne();
  lauf(10);
  reg.abschnitt = "stille"; ein.musik = false; ein.taktAn = false; ein.bpm = 0;
  lauf(10);
  let summe = 0, n = 0, vor = merke(s);
  lauf(5, (i, m, wann) => { if (wann === "nach") { summe += tempo(s, vor); n++; vor = merke(s); } });
  assert.ok(summe / n <= 0.15, "Tempo " + (summe / n).toFixed(2));
});

test("ohne Regie (regie null) und ohne Monitore: läuft, bleibt endlich", () => {
  const { s, ein, lauf } = buehne();
  ein.regie = null; ein.monitore = undefined;
  lauf(20);
  for (const f of s.fische) assert.ok(Number.isFinite(f.lage.x + f.lage.y + f.lage.z + f.lage.yaw + f.lage.pitch));
});

test("zeichne malt Fischzellen; neueDichte behält die Lage", () => {
  const { s, lauf } = buehne({ heimX: 0 });
  lauf(2);
  const raster = new R3.Raster(777, 103), kamera = new R3.Kamera(777, 103, { zellenJeEinheit: 25 });
  kamera.stehe(0, 0.75, 0);
  s.zeichne(raster, kamera, 1);
  let n = 0;
  for (let i = 0; i < raster.art.length; i++) if (raster.art[i] === R3.ART_FISCH) n++;
  assert.ok(n > 30, "nur " + n + " Fischzellen");
  const x = s.fische.map((f) => f.lage.x);
  s.neueDichte(0.5);
  assert.deepEqual(s.fische.map((f) => f.lage.x), x);
  assert.equal(s.fische[0].palette, "plankton");
});

test("schritt legt nichts an (Heap nach 6000 Schritten ohne Zuwachs)", () => {
  const { s, ein } = buehne();
  for (let i = 0; i < 600; i++) s.schritt(DT, K, ein);
  if (global.gc) global.gc();
  const vor = process.memoryUsage().heapUsed;
  for (let i = 0; i < 6000; i++) s.schritt(DT, K, ein);
  const zuwachs = process.memoryUsage().heapUsed - vor;
  assert.ok(zuwachs < 2e6, "Heap wuchs um " + zuwachs);
});

test("Welle: wenn die Front die Fische erreicht, hüpfen sie (Höhe +0.15 in 0.5 s)", () => {
  const { s, reg, ein, lauf } = buehne({ heimX: 0 });
  ein.taktAn = false; ein.bpm = 0;
  lauf(10);
  const y0 = s.fische.map((f) => f.lage.y), x0 = s.fische.map((f) => f.lage.x);
  let hoch = s.fische.map(() => -Infinity), seit = s.fische.map(() => -1);
  lauf(4, (i, n, wann) => {
    if (wann === "vor") { reg.welleX = -WELT.X_MAX + 2 * WELT.X_MAX * i / n; return; }
    s.fische.forEach((f, j) => {
      if (seit[j] < 0 && reg.welleX >= x0[j]) seit[j] = 0;
      if (seit[j] >= 0 && seit[j] <= 0.5) { hoch[j] = Math.max(hoch[j], f.lage.y - y0[j]); seit[j] += DT; }
    });
  });
  hoch.forEach((h) => assert.ok(h >= 0.15, "Hüpfer nur " + h.toFixed(2)));
});

// --- Gleichtakt (Plan Tanzen, Task 1) ---
const wd = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
test("Musik: die Schwarmfische schlagen auf dem Schlag und untereinander im Gleichtakt", () => {
  const { s, ein, lauf } = buehne();
  lauf(10);
  let auf = 0, alle = 0, summe = 0, n = 0;
  lauf(10, (i, m, wann) => {
    if (wann !== "nach") return;
    if (ein.takt < 0.1) { for (const f of s.fische) { alle++; if (Math.sin(f.schwimm.phase) >= 0.7) auf++; } }
    summe += wd(s.fische[0].schwimm.phase - s.fische[1].schwimm.phase) + wd(s.fische[1].schwimm.phase - s.fische[2].schwimm.phase); n += 2;
  });
  assert.ok(auf >= 0.7 * alle, `auf dem Schlag nur ${auf}/${alle}`);
  assert.ok(summe / n < 0.1, "Phasenabstand " + (summe / n).toFixed(2));
});

test("ohne Takt (taktAn false, bpm 0): die Phasen bleiben verschieden (mittleres |Δphase| > 0.3)", () => {
  const { s, ein, lauf } = buehne();
  ein.taktAn = false; ein.bpm = 0;
  lauf(10);
  let summe = 0, n = 0;
  lauf(10, (i, m, wann) => { if (wann === "nach") { summe += wd(s.fische[0].schwimm.phase - s.fische[1].schwimm.phase) + wd(s.fische[1].schwimm.phase - s.fische[2].schwimm.phase); n += 2; } });
  assert.ok(summe / n > 0.3, "Phasenabstand " + (summe / n).toFixed(2));
});

test("nach der Musik: die Schwarmfische laufen wieder auseinander (20 s Stille → mittleres |Δphase| > 0.3)", () => {
  const { s, ein, lauf } = buehne();
  lauf(10);
  ein.taktAn = false; ein.bpm = 0;
  lauf(20);
  let summe = 0, n = 0;
  lauf(5, (i, m, wann) => { if (wann === "nach") { summe += wd(s.fische[0].schwimm.phase - s.fische[1].schwimm.phase) + wd(s.fische[1].schwimm.phase - s.fische[2].schwimm.phase); n += 2; } });
  assert.ok(summe / n > 0.3, "Phasenabstand " + (summe / n).toFixed(2));
});
