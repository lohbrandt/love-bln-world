// Tests für bewegung.js (Yuka-Fahrzeuge mit gewichteten Verhalten, Heimzug, Welt, Folgen).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { festerZufall } = require("./testzufall.js");
const { Bewegung, huegel, kuppel, RIFF } = require("./bewegung.js");

const DT = 1 / 60;

function laufe(b, sek, dt = DT, jeBild) {
  const n = Math.round(sek / dt);
  for (let i = 0; i < n; i++) { if (jeBild) jeBild(i, i * dt); b.schritt(dt); }
}

function wanderer(b, opt = {}) {
  const id = b.neuesTier(Object.assign({ x: 0, y: 1.5, z: 0.5, maxTempo: 0.8, maxKraft: 3 }, opt));
  b.gewicht(id, "wander", 1, 0.01);
  b.gewicht(id, "heim", 1, 0.01);
  b.gewicht(id, "welt", 1, 0.01);
  b.heim(id, 0, 1.5, 0.5, opt.radius || 3);
  b.welt(id, false);
  return id;
}

test("Wander allein: Tier steht nie, Weg > 0.1 in jedem 1-s-Fenster über 60 s", () => {
  const zurueck = festerZufall(3);
  const b = new Bewegung(), id = wanderer(b);
  let px = b.lage(id).x, py = b.lage(id).y, pz = b.lage(id).z, weg = 0, minimum = Infinity;
  laufe(b, 60, DT, (i) => {
    const l = b.lage(id);
    weg += Math.hypot(l.x - px, l.y - py, l.z - pz); px = l.x; py = l.y; pz = l.z;
    if (i % 60 === 59) { if (i > 60) minimum = Math.min(minimum, weg); weg = 0; }
  });
  zurueck();
  assert.ok(minimum > 0.1, "kleinster Weg je Sekunde " + minimum);
});

test("Heimzug: mit radius 1.5 bleibt das Tier 60 s lang in r ≤ 2.0 um die Mitte", () => {
  const zurueck = festerZufall(4);
  const b = new Bewegung(), id = wanderer(b, { radius: 1.5 });
  let rMax = 0;
  laufe(b, 60, DT, () => {
    const l = b.lage(id);
    rMax = Math.max(rMax, Math.hypot(l.x, l.y - 1.5, l.z - 0.5));
  });
  zurueck();
  assert.ok(rMax <= 2.0, "rMax " + rMax);
});

test("Gewichtswechsel weich: wander 1→0, folge 0→1 – Beschleunigung nie über maxKraft/masse + 1e-6", () => {
  const zurueck = festerZufall(5);
  const b = new Bewegung(), id = wanderer(b, { masse: 2, maxKraft: 3 });
  laufe(b, 5);
  b.gewicht(id, "wander", 0, 1.0);
  b.gewicht(id, "ablauf", 1, 1.0);
  b.folge(id, "ablauf", 2, 1.2, 1, 0, 0, 0);
  let vx = b.lage(id).vx, vy = b.lage(id).vy, vz = b.lage(id).vz, amax = 0;
  laufe(b, 6, DT, () => {
    const l = b.lage(id);
    amax = Math.max(amax, Math.hypot(l.vx - vx, l.vy - vy, l.vz - vz) / DT);
    vx = l.vx; vy = l.vy; vz = l.vz;
  });
  zurueck();
  assert.ok(amax <= 3 / 2 + 1e-6, "amax " + amax);
});

test("gewichtJetzt folgt mit tau: nach tau s ≈ 63 % (± 3 %)", () => {
  const b = new Bewegung(), id = b.neuesTier({ x: 0, y: 1.5, z: 0, maxTempo: 1, maxKraft: 2 });
  b.gewicht(id, "tanz", 1, 1.2);
  laufe(b, 1.2);
  assert.ok(Math.abs(b.gewichtJetzt(id, "tanz") - 0.632) < 0.03, "" + b.gewichtJetzt(id, "tanz"));
});

test("Welt: Kuppel an – über der Anemone nicht unter der Kuppel; Kuppel aus – hinab bis zum Hügel", () => {
  for (const an of [true, false]) {
    const b = new Bewegung(), halb = 0.2;
    const id = b.neuesTier({ x: 0.1, y: 1.6, z: 0, maxTempo: 1, maxKraft: 6, halb });
    b.gewicht(id, "welt", 1, 0.01); b.gewicht(id, "ablauf", 1, 0.01);
    b.welt(id, an);
    b.folge(id, "ablauf", 0.1, 0.3, 0, 0, 0, 0);
    let yMin = Infinity;
    laufe(b, 8, DT, () => { yMin = Math.min(yMin, b.lage(id).y); });
    if (an) assert.ok(yMin >= kuppel(0.1, 0, halb) - 0.1, "Kuppel an, yMin " + yMin);
    else assert.ok(yMin < 0.5 && yMin >= huegel(0.1, 0) + halb - 1e-9, "Kuppel aus, yMin " + yMin);
  }
});

test("Grenzen: 60 s Wander mit radius 20 – x in ±6, z in −2.8…2.5, y ≤ 2.4", () => {
  const zurueck = festerZufall(6);
  const b = new Bewegung(), id = wanderer(b, { radius: 20, maxTempo: 2 });
  laufe(b, 60, DT, () => {
    const l = b.lage(id);
    assert.ok(Math.abs(l.x) <= RIFF.X_MAX && l.z >= RIFF.Z_MIN && l.z <= RIFF.Z_MAX && l.y <= RIFF.Y_MAX, JSON.stringify(l));
  });
  zurueck();
});

test("120 Hz und 60 Hz: Folge zu festem Ziel, Weg nach 10 s weicht < 10 % ab", () => {
  const wege = [];
  for (const dt of [1 / 60, 1 / 120]) {
    const b = new Bewegung(), id = b.neuesTier({ x: -3, y: 1.2, z: 0, maxTempo: 1, maxKraft: 2 });
    b.gewicht(id, "ablauf", 1, 0.5); b.gewicht(id, "welt", 1, 0.01); b.welt(id, true);
    let weg = 0, px = -3, pz = 0;
    laufe(b, 10, dt, (i, t) => {
      b.folge(id, "ablauf", 3 * Math.cos(0.5 * t), 1.5, 1.5 * Math.sin(0.5 * t), 0, 0, 0);
      const l = b.lage(id); weg += Math.hypot(l.x - px, l.z - pz); px = l.x; pz = l.z;
    });
    wege.push(weg);
  }
  assert.ok(Math.abs(wege[0] - wege[1]) / wege[0] < 0.1, wege.join(" / "));
});

test("dt 5 s und NaN-dt: lage bleibt endlich und in der Welt", () => {
  const zurueck = festerZufall(7);
  const b = new Bewegung(), id = wanderer(b);
  for (const dt of [5, NaN, -1, Infinity, DT]) b.schritt(dt);
  zurueck();
  const l = b.lage(id);
  for (const k of ["x", "y", "z", "vx", "vy", "vz"]) assert.ok(Number.isFinite(l[k]), k);
  assert.ok(Math.abs(l.x) <= RIFF.X_MAX);
});

test("Trennung: zwei Tiere mit demselben Ziel bleiben mindestens 0.3 auseinander", () => {
  const b = new Bewegung(), a = [];
  for (const x of [-1, 1]) {
    const id = b.neuesTier({ x, y: 1.5, z: 0, maxTempo: 1, maxKraft: 3 });
    b.gewicht(id, "trennung", 1, 0.01); b.gewicht(id, "ablauf", 1, 0.01);
    b.folge(id, "ablauf", 0, 1.5, 0, 0, 0, 0);
    a.push(id);
  }
  laufe(b, 10);
  const p = b.lage(a[0]), q = b.lage(a[1]);
  assert.ok(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) >= 0.3);
});

test("Leistung: schritt mit 5 Tieren unter 0.05 ms", () => {
  const zurueck = festerZufall(8);
  const b = new Bewegung();
  for (let i = 0; i < 5; i++) { const id = wanderer(b, { x: i - 2 }); b.gewicht(id, "trennung", 1, 0.01); }
  laufe(b, 2);
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < 6000; k++) b.schritt(DT);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6000;
  zurueck();
  assert.ok(ms < 0.05, ms + " ms");
});

test("lage gibt je Tier dasselbe Objekt zurück", () => {
  const b = new Bewegung(), id = b.neuesTier({ x: 1, y: 1, z: 0, maxTempo: 1, maxKraft: 1 });
  const l = b.lage(id);
  b.schritt(DT);
  assert.equal(b.lage(id), l);
  b.setzeLage(id, 2, 1.3, 0.5);
  assert.equal(l.x, 2); assert.equal(l.vx, 0);
});

test("stoss ändert die Geschwindigkeit, schiebe die Lage – beide sofort in lage sichtbar", () => {
  const b = new Bewegung(), id = b.neuesTier({ x: 0, y: 1.5, z: 1, maxTempo: 1, maxKraft: 1 });
  b.stoss(id, 0, -0.15, 0);
  assert.equal(b.lage(id).vy, -0.15);
  b.schiebe(id, 0.1, 0, 0);
  assert.ok(Math.abs(b.lage(id).x - 0.1) < 1e-12);
});

test("maxTempo fällt plötzlich: das Tier bremst mit höchstens maxKraft/masse", () => {
  const zurueck = festerZufall(10);
  const b = new Bewegung(), id = wanderer(b, { maxTempo: 2, maxKraft: 6 });
  laufe(b, 3);
  b.tempo(id, 0.3, 6);
  let vx = b.lage(id).vx, vy = b.lage(id).vy, vz = b.lage(id).vz, amax = 0;
  laufe(b, 2, DT, () => {
    const l = b.lage(id);
    amax = Math.max(amax, Math.hypot(l.vx - vx, l.vy - vy, l.vz - vz) / DT);
    vx = l.vx; vy = l.vy; vz = l.vz;
  });
  zurueck();
  assert.ok(amax <= 6 + 1e-6, "amax " + amax);
  assert.ok(Math.hypot(vx, vy, vz) <= 0.3 + 1e-6, "bremst nicht ab");
});

test("Trennung: ein Tier ohne Körper (ohneKoerper, z. B. die Paarmitte) stößt niemanden ab", () => {
  const weg = (ohneKoerper) => {
    const b = new Bewegung();
    const id = b.neuesTier({ x: 0, y: 1.5, z: 0, maxTempo: 1, maxKraft: 3 });
    b.gewicht(id, "trennung", 1, 0.01);
    b.neuesTier({ x: 0.5, y: 1.5, z: 0, maxTempo: 1, maxKraft: 3, ohneKoerper });
    laufe(b, 2);
    return Math.hypot(b.lage(id).x, b.lage(id).y - 1.5, b.lage(id).z);
  };
  assert.ok(weg(false) > 0.1, "Gegenprobe: ein Tier mit Körper stößt ab");
  assert.ok(weg(true) < 1e-9, "weicht einem unsichtbaren Punkt aus: " + weg(true));
});

test("eigene Welt: Wanderer mit radius 30 bleibt in ±9.3 und kommt über ±6 hinaus", () => {
  const zurueck = festerZufall(3);
  const b = new Bewegung({ X_MAX: 9.3, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.9, panorama: true }), id = wanderer(b, { radius: 30 });
  let xMax = 0, yMax = 0;
  laufe(b, 120, DT, () => { const l = b.lage(id); xMax = Math.max(xMax, Math.abs(l.x)); yMax = Math.max(yMax, l.y); });
  zurueck();
  assert.ok(xMax > 6 && xMax <= 9.3, "xMax " + xMax);
  assert.ok(yMax <= 2.9, "yMax " + yMax);
  assert.equal(b.weltMasse.X_MAX, 9.3);
});

test("ohne Angabe gilt die Welt des Einzelbilds (RIFF)", () => {
  assert.equal(new Bewegung().weltMasse.X_MAX, RIFF.X_MAX);
});

// --- Schwarm: Zusammenhalt und Ausrichtung ---
test("NAMEN: die ersten sechs wie bisher, dazu zusammenhalt und ausrichtung", () => {
  const { NAMEN } = require("./bewegung.js");
  assert.deepEqual(NAMEN.slice(0, 6), ["welt", "ablauf", "tanz", "trennung", "heim", "wander"]);
  assert.deepEqual(NAMEN.slice(6), ["zusammenhalt", "ausrichtung"]);
});

test("zusammenhalt und ausrichtung mit nachbar 3: drei Tiere, 2.5 auseinander, finden sich und halten Abstand", () => {
  festerZufall(11);
  const b = new Bewegung({ X_MAX: 9.3, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.9, panorama: true });
  const ids = [-2.5, 0, 2.5].map((x) => b.neuesTier({ x, y: 1.5, z: 0.2, maxTempo: 0.8, maxKraft: 2, halb: 0.15, nachbar: 3 }));
  for (const id of ids) { b.gewicht(id, "welt", 1, 0.01); // Trennung 0.3: mit dem großen Nachbarradius wirkt sie weit, bei Gewicht 1 hielte sie die Tiere 1.4 auseinander
    // Ausrichtung 0.6 dämpft: Zusammenhalt allein steuert auf die Mitte zu und schießt hinüber (Pendeln)
    b.gewicht(id, "zusammenhalt", 1, 0.01); b.gewicht(id, "trennung", 0.3, 0.01); b.gewicht(id, "ausrichtung", 0.6, 0.01); }
  for (let i = 0; i < 600; i++) b.schritt(1 / 60);
  let max = 0, min = Infinity;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const p = b.lage(ids[i]), q = b.lage(ids[j]), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    max = Math.max(max, d); min = Math.min(min, d);
  }
  assert.ok(max <= 1.5, "größter Abstand " + max.toFixed(2));
  assert.ok(min >= 0.3, "kleinster Abstand " + min.toFixed(2));
});

test("ohne nachbar-Angabe bleibt der Radius 1.2: zwei Tiere 2 auseinander ziehen sich nicht an", () => {
  festerZufall(11);
  const b = new Bewegung();
  const ids = [-1, 1].map((x) => b.neuesTier({ x, y: 1.5, z: 0, maxTempo: 0.8, maxKraft: 2 }));
  for (const id of ids) b.gewicht(id, "zusammenhalt", 1, 0.01);
  for (let i = 0; i < 300; i++) b.schritt(1 / 60);
  assert.ok(Math.abs(b.lage(ids[0]).x - b.lage(ids[1]).x) >= 1.99);
});
