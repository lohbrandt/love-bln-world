// Tests für verhalten.js (Zustände und Schwimmen nach Bass, Mitte, Höhen, Schlag, Knall, BPM, Stille).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Fisch3D } = require("./fisch3d.js");
const { Verhalten, ZUSTAENDE } = require("./verhalten.js");
const { festerZufall } = require("./testzufall.js");
festerZufall(5);   // Yuka würfelt mit Math.random

const DT = 1 / 60;
const ZWEI_PI_T = 2 * Math.PI;
const GROSS = 1.5, KLEIN = 0.9;
// Ruling Nachbesserung: Anemone ×0.65 (Hügel 0.715/0.234/0.52, Spitzen ≈ 0.72), Welt x ±6, z −1.5…2.5
const huegel = (x, z) => 0.234 * Math.sqrt(Math.max(0, 1 - (x / 0.715) ** 2 - (z / 0.52) ** 2));
const SPITZE = 0.72;
const halbeHoehe = (f) => 0.24 * f.groesse;
const mittenAbstand = (f) => Math.hypot(f[0].lage.x - f[1].lage.x, f[0].lage.y - f[1].lage.y, f[0].lage.z - f[1].lage.z);                     // Körper ≈ 0.48·groesse hoch

// Wie Dynamik.schritt: ein einziges, wiederverwendetes Objekt.
function klang(werte = {}) {
  return Object.assign({ pegel: 0, bass: 0, mitte: 0, hoehe: 0, schlag: 0, knall: false, bpm: 0, stille: 0 }, werte);
}

// Wie Dynamik: schlag springt auf jedem Schlag (alle 60/bpm s) auf 1 und klingt sonst mit exp(-dt·4) ab.
function schlaege(k, bpm) {
  const takt = 60 / bpm;
  let letzter = -1;
  return (i, t) => {
    const nr = Math.floor(t / takt + 1e-9);
    if (nr !== letzter) { letzter = nr; k.schlag = 1; }
    else k.schlag *= Math.exp(-DT * 4);
  };
}

function aufbau(seed = 5) {
  festerZufall(seed);   // je Test eigener, fester Zufall für Yuka (unabhängig von der Reihenfolge)
  const fische = [new Fisch3D(GROSS, 1, 0.05), new Fisch3D(KLEIN, 2, 0.05)];
  return { v: new Verhalten(seed), fische };
}

// Läuft `sek` Sekunden; `jeBild(i, t)` darf den Klang ändern, `danach(aus, t)` prüft jedes Bild.
function lauf(v, fische, k, sek, jeBild, danach) {
  let aus;
  const n = Math.round(sek / DT);
  for (let i = 0; i < n; i++) {
    if (jeBild) jeBild(i, i * DT);
    aus = v.schritt(DT, k, fische);
    if (danach) danach(aus, i * DT);
  }
  return aus;
}

test("ZUSTAENDE und Grundform", () => {
  assert.deepEqual(ZUSTAENDE, ["ruhen", "erkunden", "tanzen", "flucht", "kuscheln", "laichen"]);
  const { v, fische } = aufbau();
  assert.ok(ZUSTAENDE.includes(v.zustand));
  const a = v.schritt(DT, klang({ pegel: 0.3 }), fische);
  const b = v.schritt(DT, klang({ pegel: 0.3 }), fische);
  assert.equal(a, b, "Ergebnis ist ein wiederverwendetes Objekt");
  for (const s of ["stroemung", "zusammenziehen", "glut", "zoom", "licht"]) assert.ok(Number.isFinite(a[s]), s);
  // Fische, die noch im Ursprung lagen, stehen jetzt außerhalb des Hügels.
  for (const f of fische) assert.ok(f.lage.y - halbeHoehe(f) > huegel(f.lage.x, f.lage.z), "Fisch im Hügel");
});

test("Ausgaben folgen Bass, Schlag und Pegel", () => {
  const { v, fische } = aufbau();
  const a = v.schritt(DT, klang({ pegel: 0.5, bass: 0.5, schlag: 1 }), fische);
  assert.ok(Math.abs(a.stroemung - (0.2 + 0.8 * 0.5 + 0.6)) < 1e-9);
  assert.ok(Math.abs(a.glut - (0.3 + 0.7 * 0.5)) < 1e-9);
  assert.ok(Math.abs(a.zoom - 1.05) < 1e-9);
  assert.ok(Math.abs(a.licht - (0.55 + 0.45 * 0.5)) < 1e-9);
});

test("Stille > 4 s → ruhen: Fische nahe der Anemone (r ≤ 1.6) und nie still", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.02, bass: 0.03, mitte: 0.02, hoehe: 0.01 });   // Grundrauschen
  lauf(v, fische, klang({ pegel: 0.4, mitte: 0.5 }), 3);                     // erst erkunden
  assert.equal(v.zustand, "erkunden");
  lauf(v, fische, k, 3.9, () => { k.stille += DT; });
  assert.notEqual(v.zustand, "ruhen", "vor 4 s Stille noch nicht ruhen");
  lauf(v, fische, k, 0.3, () => { k.stille += DT; });
  assert.equal(v.zustand, "ruhen");
  lauf(v, fische, k, 12, () => { k.stille += DT; });
  const weg = [0, 0], alt = fische.map((f) => ({ x: f.lage.x, y: f.lage.y, z: f.lage.z }));
  let minWeg = [Infinity, Infinity], bild = 0;
  lauf(v, fische, k, 10, () => { k.stille += DT; }, () => {
    bild++;
    fische.forEach((f, i) => {
      const l = f.lage, p = alt[i];
      weg[i] += Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z); p.x = l.x; p.y = l.y; p.z = l.z;
      assert.ok(Math.hypot(l.x, l.z) <= 1.6, `Fisch ${i} zu weit weg: x=${l.x.toFixed(2)} z=${l.z.toFixed(2)}`);
      assert.ok(l.y - halbeHoehe(f) > 0.6, `Fisch ${i} steckt in den Armen (y=${l.y})`);
      if (bild % 60 === 0) { minWeg[i] = Math.min(minWeg[i], weg[i]); weg[i] = 0; }
    });
  });
  fische.forEach((f, i) => {
    assert.ok(minWeg[i] > 0.05, `Fisch ${i} steht still: ${minWeg[i]} je Sekunde`);
    assert.ok(Math.abs(f.schwimm.effort - 0.35) < 0.02, "effort " + f.schwimm.effort);
    // ohne Musik eigener Rhythmus: 0.7 × 0.92…1.08 (Plan Tanzen, Task 1)
    assert.ok(Math.abs(f.schwimm.hz - 0.7) < 0.7 * 0.08 + 0.02, "hz " + f.schwimm.hz);
  });
});

test("Musik mit 120 BPM → tanzen: nach 4 s Mittenabstand der Fische ≤ 1.2·1.5 in ≥ 90 % der Bilder", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.5, bass: 0.5, mitte: 0.5, hoehe: 0.3, bpm: 120 });
  const sch = schlaege(k, 120);
  lauf(v, fische, k, 1.5, sch);
  assert.notEqual(v.zustand, "tanzen", "tanzen erst nach Einsätzen und 2 s Anlauf");
  lauf(v, fische, k, 2.2, sch);
  assert.equal(v.zustand, "tanzen");
  lauf(v, fische, k, 4, sch);
  let nah = 0, bilder = 0;
  lauf(v, fische, k, 20, sch, () => { bilder++; if (mittenAbstand(fische) <= 1.8) nah++; });
  assert.ok(nah / bilder >= 0.9, `nur ${(100 * nah / bilder).toFixed(0)} % nah beieinander`);
});

test("Paartanz zieht durchs Riff: in 60 s Tanz wandert die Paarmitte ≥ 4 weit und erreicht |x| > 2", () => {
  const { v, fische } = aufbau(7);
  const k = klang({ pegel: 0.6, bass: 0.5, mitte: 0.6, hoehe: 0.3, bpm: 120 });
  const sch = schlaege(k, 120);
  lauf(v, fische, k, 5, sch);
  let weg = 0, xMax = 0, px = (fische[0].lage.x + fische[1].lage.x) / 2, pz = (fische[0].lage.z + fische[1].lage.z) / 2;
  lauf(v, fische, k, 60, sch, () => {
    const mx = (fische[0].lage.x + fische[1].lage.x) / 2, mz = (fische[0].lage.z + fische[1].lage.z) / 2;
    weg += Math.hypot(mx - px, mz - pz); px = mx; pz = mz; xMax = Math.max(xMax, Math.abs(mx));
  });
  assert.equal(v.zustand, "tanzen");
  assert.ok(weg >= 4 && xMax > 2, `Weg ${weg.toFixed(1)}, |x| bis ${xMax.toFixed(1)}`);
});

test("Kein Stillstand: 120 s Zufallsklang ohne Knall – kein Fisch länger als 1 s unter 0.1 Einheiten/s (außer schmiegt)", () => {
  const { v, fische } = aufbau(9);
  const k = klang(), zufall = lcg(31);
  const langsam = [0, 0];
  let schlimmst = 0;
  lauf(v, fische, k, 120, () => zufallsKlang(k, zufall), () => {
    for (let i = 0; i < 2; i++) {
      const t = Math.hypot(v.v[3 * i], v.v[3 * i + 1], v.v[3 * i + 2]);
      langsam[i] = t < 0.1 && !v.schmiegt[i] ? langsam[i] + DT : 0;
      schlimmst = Math.max(schlimmst, langsam[i]);
    }
  });
  assert.ok(schlimmst <= 1, `steht ${schlimmst.toFixed(2)} s`);
});

test("Weicher Wechsel erkunden → tanzen → ruhen: Beschleunigung ≤ 6 + 1e-6, yaw-Schritt ≤ 0.3 je Bild", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.4, bass: 0.3, mitte: 0.4, hoehe: 0.1 });
  lauf(v, fische, k, 5);
  const alt = fische.map((f) => ({ vx: 0, vy: 0, vz: 0, yaw: f.lage.yaw })), aMax = [0, 0];
  let erstes = true;
  const pruefe = () => {
    fische.forEach((f, i) => {
      const p = alt[i], vx = v.v[3 * i], vy = v.v[3 * i + 1], vz = v.v[3 * i + 2];
      if (!erstes) aMax[i] = Math.max(aMax[i], Math.hypot(vx - p.vx, vy - p.vy, vz - p.vz) / DT);
      const dy = Math.atan2(Math.sin(f.lage.yaw - p.yaw), Math.cos(f.lage.yaw - p.yaw));
      assert.ok(Math.abs(dy) <= 0.3, "yaw springt " + dy);
      Object.assign(p, { vx, vy, vz, yaw: f.lage.yaw });
    });
    erstes = false;
  };
  k.bpm = 120;
  const sch = schlaege(k, 120);
  lauf(v, fische, k, 12, sch, pruefe);
  assert.equal(v.zustand, "tanzen");
  k.bpm = 0; k.schlag = 0; k.pegel = 0.02; k.bass = 0.02; k.mitte = 0.02;
  lauf(v, fische, k, 10, () => { k.stille += DT; }, pruefe);
  assert.equal(v.zustand, "ruhen");
  for (const a of aMax) assert.ok(a <= 6 + 1e-6, "Beschleunigung " + a);
});

test("Leise Musik eng, laute weit: mittlerer Abstand zur Anemone bei Pegel 0.1 kleiner als bei 0.9", () => {
  const mittel = (pegel) => {
    const { v, fische } = aufbau(13);
    const k = klang({ pegel, bass: 0.3, mitte: pegel, hoehe: 0.1 });
    lauf(v, fische, k, 10);
    let summe = 0, n = 0;
    lauf(v, fische, k, 90, null, () => { summe += Math.hypot(fische[0].lage.x, fische[0].lage.z); n++; });
    return summe / n;
  };
  const leise = mittel(0.1), laut = mittel(0.9);
  assert.ok(leise < laut, `leise ${leise.toFixed(2)}, laut ${laut.toFixed(2)}`);
});

test("kameraZiel: ohne Tanz = Fisch 0, im Tanz zwischen Fisch 0 und Paarmitte (± 0.2)", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.4, bass: 0.3, mitte: 0.4 });
  lauf(v, fische, k, 3);
  const kz = v.ergebnis.kameraZiel;
  assert.ok(kz instanceof Float64Array && kz.length === 3);
  assert.ok(Math.hypot(kz[0] - fische[0].lage.x, kz[2] - fische[0].lage.z) < 1e-6);
  k.bpm = 120;
  const sch = schlaege(k, 120);
  lauf(v, fische, k, 10, sch);
  const m = v.bewegung.lage(v.mitteId), l = fische[0].lage;
  const hx = 0.5 * (m.x + l.x), hy = 0.5 * (m.y + l.y), hz = 0.5 * (m.z + l.z);
  assert.ok(Math.hypot(kz[0] - hx, kz[1] - hy, kz[2] - hz) <= 0.2, "kameraZiel nicht zwischen Fisch 0 und Paarmitte");
});

test("Leiser Pegel 0.15 mit Schlägen → tanzen", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.15, bass: 0.2, bpm: 120 });
  lauf(v, fische, k, 4, schlaege(k, 120));
  assert.equal(v.zustand, "tanzen");
});

test("BPM ohne Schläge → kein Tanz; Musik hört auf → Tanz endet", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.5, bpm: 120 });
  lauf(v, fische, k, 4);
  assert.notEqual(v.zustand, "tanzen");
  lauf(v, fische, k, 4, schlaege(k, 120));
  assert.equal(v.zustand, "tanzen");
  k.pegel = 0.2; k.schlag = 0;
  lauf(v, fische, k, 6);
  assert.notEqual(v.zustand, "tanzen");
});

test("mehr Mitten = schnelleres Erkunden", () => {
  const weg = (mitte) => {
    const { v, fische } = aufbau(11);
    const k = klang({ pegel: 0.3, bass: 0.2, mitte });
    lauf(v, fische, k, 0.1);
    let s = 0, x = fische[0].lage.x, y = fische[0].lage.y, z = fische[0].lage.z;
    lauf(v, fische, k, 10, null, () => {
      const l = fische[0].lage;
      s += Math.hypot(l.x - x, l.y - y, l.z - z); x = l.x; y = l.y; z = l.z;
    });
    assert.equal(v.zustand, "erkunden");
    return s;
  };
  const langsam = weg(0.1), schnell = weg(0.9);
  assert.ok(schnell > 1.8 * langsam, `Weg mitte 0.9: ${schnell}, mitte 0.1: ${langsam}`);
});

test("mehr Bass = schnellerer und kräftigerer Schwanzschlag", () => {
  const schwanz = (bass) => {
    const { v, fische } = aufbau();
    lauf(v, fische, klang({ pegel: 0.3, bass, mitte: 0.3 }), 2);
    return fische[0].schwimm;
  };
  const leise = schwanz(0.1), laut = schwanz(0.8);
  assert.ok(laut.hz > leise.hz + 1, `hz ${leise.hz} → ${laut.hz}`);
  assert.ok(laut.effort > leise.effort + 0.5, `effort ${leise.effort} → ${laut.effort}`);
  assert.ok(Math.abs(laut.hz - (0.8 + 2.2 * 0.8)) < 0.02);
  assert.ok(Math.abs(laut.effort - (0.5 + 1.2 * 0.8)) < 0.02);
});

test("Schwanzrhythmus folgt den BPM", () => {
  const hz = (bpm) => {
    const { v, fische } = aufbau();
    const k = klang({ pegel: 0.3, bass: 0.3, mitte: 0.3, bpm });
    let phase0;
    lauf(v, fische, k, 2);
    phase0 = fische[0].schwimm.phase;
    lauf(v, fische, k, 1);
    const f = fische[0].schwimm;
    assert.ok(Math.abs(f.phase - phase0 - 2 * Math.PI * f.hz) < 0.05, "phase wird mit hz integriert");
    return f.hz;
  };
  assert.ok(Math.abs(hz(90) - 1.5) < 0.01);
  assert.ok(Math.abs(hz(240) - 3) < 0.01);
  assert.ok(Math.abs(hz(20) - 0.6) < 0.01);
});

test("Höhen machen den Glanz stärker", () => {
  const glanz = (hoehe) => {
    const { v, fische } = aufbau();
    lauf(v, fische, klang({ pegel: 0.3, mitte: 0.3, hoehe }), 1);
    return fische.map((f) => f.glanz);
  };
  const matt = glanz(0.1), hell = glanz(0.9);
  for (let i = 0; i < 2; i++) {
    assert.ok(Math.abs(matt[i] - 0.325) < 0.02 && Math.abs(hell[i] - 0.925) < 0.02, `${matt[i]} / ${hell[i]}`);
  }
});

test("Fische bleiben in den Grenzen, auch nach 60 s Zufallsklang, und bewegen sich flüssig", () => {
  const { v, fische } = aufbau(3);
  const k = klang();
  v.schritt(DT, k, fische);                                  // stellt die Fische auf
  let s = 12345;
  const zufall = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const vorher = fische.map((f) => ({ x: f.lage.x, y: f.lage.y, z: f.lage.z, yaw: f.lage.yaw, vx: 0, vy: 0, vz: 0 }));
  const gesehen = new Set();
  let maxTempo = 0, maxRuck = 0, maxDreh = 0;
  lauf(v, fische, k, 60, (i, t) => {
    const abschnitt = Math.floor(t / 5) % 4;               // 5 s Blöcke: Musik, Takt, Stille, Lärm
    k.bass = abschnitt === 2 ? 0.02 : zufall();
    k.mitte = abschnitt === 2 ? 0.02 : zufall();
    k.hoehe = abschnitt === 2 ? 0.01 : zufall();
    k.pegel = 0.5 * k.bass + 0.3 * k.mitte + 0.2 * k.hoehe;
    k.schlag = zufall() < 0.008 ? 1 : k.schlag * 0.93;
    k.knall = abschnitt === 3 && zufall() < 0.01;
    k.bpm = abschnitt === 1 ? 105 + 45 * Math.sin(t * 0.7) : 0;   // 60…150 BPM
    if (abschnitt === 1) k.pegel = 0.6;
    k.stille = abschnitt === 2 ? k.stille + DT : 0;
  }, (aus) => {
    gesehen.add(v.zustand);
    for (const w of Object.values(aus)) assert.ok(ArrayBuffer.isView(w) ? Array.prototype.every.call(w, Number.isFinite) : Number.isFinite(w));
    fische.forEach((f, i) => {
      const l = f.lage, w = f.schwimm, p = vorher[i];
      for (const q of [l.x, l.y, l.z, l.yaw, l.pitch, w.effort, w.hz, w.phase, w.turn, w.brake, f.glanz]) assert.ok(Number.isFinite(q));
      assert.ok(l.x >= -6 && l.x <= 6, "x " + l.x);             // Ruling Nachbesserung: Welt x ±6, z −1.5…2.5
      assert.ok(l.z >= -2.8 && l.z <= 2.5, "z " + l.z);         // Ruling Fisch und Anemone: vorn bis −2.8
      assert.ok(l.y - halbeHoehe(f) >= huegel(l.x, l.z) - 1e-6 && l.y - halbeHoehe(f) >= 0, "y im Boden " + l.y);
      assert.ok(l.y <= 2.4, "y " + l.y);
      assert.ok(Math.abs(l.pitch) <= 0.35 + 1e-9);
      assert.ok(Math.abs(w.turn) <= 0.2 + 1e-9 && w.brake >= 0 && w.brake <= 0.7 && w.effort >= 0 && w.effort <= 2);
      assert.ok(f.glanz >= 0 && f.glanz <= 1);
      const vx = (l.x - p.x) / DT, vy = (l.y - p.y) / DT, vz = (l.z - p.z) / DT;
      maxTempo = Math.max(maxTempo, Math.hypot(vx, vy, vz));
      maxRuck = Math.max(maxRuck, Math.hypot(vx - p.vx, vy - p.vy, vz - p.vz) / DT);
      let dy = l.yaw - p.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      maxDreh = Math.max(maxDreh, Math.abs(dy) / DT);
      Object.assign(p, { x: l.x, y: l.y, z: l.z, yaw: l.yaw, vx, vy, vz });
    });
  });
  // Ruling Stimmungen: kuscheln braucht eine ruhige Stelle (eigener Test), Zufallsklang erreicht sie nicht
  for (const z of ["ruhen", "erkunden", "tanzen", "flucht"]) assert.ok(gesehen.has(z), "Zustand nie erreicht: " + z);
  assert.ok(maxTempo < 8, "Tempo " + maxTempo);
  assert.ok(maxRuck < 60, "Beschleunigung springt: " + maxRuck);       // gedämpft, kein Sprung
  assert.ok(maxDreh < 10, "Drehung springt: " + maxDreh + " rad/s");
});

test("großes dt und fehlende Werte bleiben endlich", () => {
  const { v, fische } = aufbau();
  const aus = v.schritt(5, { pegel: NaN, bass: undefined, knall: false }, fische);
  v.schritt(NaN, klang({ pegel: 0.5 }), fische);
  for (const w of Object.values(aus)) assert.ok(ArrayBuffer.isView(w) ? Array.prototype.every.call(w, Number.isFinite) : Number.isFinite(w));
  for (const f of fische) for (const q of Object.values(f.lage)) assert.ok(Number.isFinite(q));
});

test("Leistung: schritt unter 0.08 ms", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.5, bass: 0.5, mitte: 0.5, bpm: 120 });
  lauf(v, fische, k, 1);
  const t0 = process.hrtime.bigint();
  lauf(v, fische, k, 100);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6000;
  assert.ok(ms < 0.08, ms + " ms");
});

// --- Nachbesserung: Erkunden über die ganze Welt, Heimkehr, Abstand zur Anemone ---
function zufallsKlang(k, zufall) {
  k.bass = zufall(); k.mitte = zufall(); k.hoehe = zufall();
  k.pegel = 0.5 * k.bass + 0.3 * k.mitte + 0.2 * k.hoehe;
  k.schlag = zufall() < 0.008 ? 1 : k.schlag * 0.93;
  k.bpm = 0; k.knall = false; k.stille = 0;
}
const lcg = (s) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };

test("Erkunden: in 60 s Zufallsklang weit hinaus (|x| > 3) und mindestens 2× zurück zur Anemone", () => {
  for (const seed of [3, 5, 9]) {
    const { v, fische } = aufbau(seed);
    const k = klang(), zufall = lcg(seed * 7 + 1);
    let weit = 0, heim = 0, draussen = false, kleinHeim = 0, grossHeim = 0;
    lauf(v, fische, k, 60, () => zufallsKlang(k, zufall), () => {
      const x = fische[0].lage.x;
      weit = Math.max(weit, Math.abs(x));
      if (Math.abs(x) > 2) draussen = true;
      if (draussen && Math.abs(x) < 0.8) { heim++; draussen = false; }
      if (Math.hypot(fische[1].lage.x, fische[1].lage.z) < 1.5) kleinHeim++;
      if (Math.hypot(fische[0].lage.x, fische[0].lage.z) < 1.5) grossHeim++;
    });
    assert.equal(v.zustand, "erkunden");
    assert.ok(weit > 3, `seed ${seed}: nur bis |x| = ${weit}`);
    assert.ok(heim >= 2, `seed ${seed}: nur ${heim}× zurück`);
    assert.ok(kleinHeim > grossHeim, `seed ${seed}: kleiner Fisch nicht öfter zu Hause (${kleinHeim} / ${grossHeim})`);
  }
});

test("Außer in flucht/ruhen bleibt der Bauch über den Spitzen, wenn ein Fisch über der Anemone ist", () => {
  const { v, fische } = aufbau(4);
  const k = klang(), zufall = lcg(77);
  let nah = 0;
  lauf(v, fische, k, 90, (i, t) => {
    zufallsKlang(k, zufall);
    if (Math.floor(t / 10) % 2 === 1) { k.bpm = 120; k.pegel = 0.6; }      // abwechselnd erkunden und tanzen
  }, () => {
    if (v.zustand === "flucht" || v.zustand === "ruhen") return;
    fische.forEach((f, i) => {
      const l = f.lage;
      if (v.schmiegt && v.schmiegt[i]) return;        // Ruling Fisch und Anemone: Einschmiegen bei der Heimkehr ist gewollt
      if (Math.hypot(l.x, l.z) < 0.9) {
        nah++;
        assert.ok(l.y - halbeHoehe(f) > SPITZE - 0.06, `Fisch ${i} (${v.zustand}) in der Anemone: y=${l.y.toFixed(2)} x=${l.x.toFixed(2)} z=${l.z.toFixed(2)}`);
      }
    });
  });
  assert.ok(nah > 60, "Fische kommen nie über die Anemone: " + nah);
});

// --- Clownfisch-Tanz: Taktraster, Temperament, Shimmy, Bauch und Schwanzphase ---
function tanzAufbau(bpm, seed = 5) {
  const { v, fische } = aufbau(seed);
  const k = klang({ pegel: 0.5, bass: 0.5, mitte: 0.5, hoehe: 0.3, bpm });
  const sch = schlaege(k, bpm);
  let t0 = 0;
  const weiter = (sek, danach) => {
    const start = t0;
    t0 += Math.round(sek / DT) * DT;
    return lauf(v, fische, k, sek, (i, t) => sch(i, start + t), danach);
  };
  return { v, fische, k, weiter };
}

test("Tanz: Shimmy auf jedem Schlag, Eins stärker", () => {
  const { v, fische, weiter } = tanzAufbau(120);
  weiter(6);
  assert.equal(v.zustand, "tanzen");
  const fenster = [new Map(), new Map()];               // Schlagnummer → Maximum von shimmy
  weiter(4, () => {
    fische.forEach((f, i) => {
      const m = fenster[i], s = v.schlaege;
      m.set(s, Math.max(m.get(s) || 0, f.schwimm.shimmy));
    });
  });
  for (let i = 0; i < 2; i++) {
    const schluessel = [...fenster[i].keys()].sort((a, b) => a - b).slice(1);   // erstes Fenster ist angeschnitten
    assert.ok(schluessel.length >= 7, "zu wenige Schläge: " + schluessel.length);
    const voll = schluessel.filter((s) => fenster[i].get(s) > 0.5).length;
    assert.ok(voll >= 0.7 * schluessel.length, `Fisch ${i}: Shimmy nur in ${voll}/${schluessel.length} Schlägen`);
  }
  const m = fenster[0], einsen = [], andere = [];
  for (const [s, w] of m) {
    if (w <= 0.5) continue;                               // ausgelassener Schlag (Temperament)
    (s % 4 === 1 ? einsen : andere).push(w);
  }
  const mittel = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(einsen.length >= 1 && andere.length >= 1);
  assert.ok(mittel(einsen) >= 1.2 * mittel(andere), `Eins ${mittel(einsen)} / sonst ${mittel(andere)}`);
});

test("Shimmy klingt vor dem nächsten Schlag ab", () => {
  for (const bpm of [60, 180]) {
    const { v, fische, weiter } = tanzAufbau(bpm);
    weiter(6);
    assert.equal(v.zustand, "tanzen", `${bpm} BPM tanzt nicht`);
    let geprueft = 0;
    // Ruling: Fenster 0.9…0.95, weil Zittern (−15 ms) den nächsten Shimmy bei 180 BPM ab takt ≈ 0.955 auslösen darf
    weiter(4, () => {
      if (!(v.takt > 0.9 && v.takt < 0.95)) return;
      geprueft++;
      fische.forEach((f, i) => assert.ok(f.schwimm.shimmy < 0.3, `${bpm} BPM Fisch ${i}: shimmy ${f.schwimm.shimmy} bei takt ${v.takt}`));
    });
    assert.ok(geprueft > 3, `${bpm} BPM: kaum geprüft (${geprueft})`);
  }
});

test("Schwanz-hz im Tanz bleibt in 0.6…3", () => {
  for (const bpm of [60, 120, 180]) {
    const { v, fische, weiter } = tanzAufbau(bpm);
    weiter(5);
    let getanzt = 0;
    weiter(4, () => {
      if (v.zustand !== "tanzen") return;
      getanzt++;
      for (const f of fische) assert.ok(f.schwimm.hz >= 0.6 - 1e-9 && f.schwimm.hz <= 3 + 1e-9, `${bpm} BPM: hz ${f.schwimm.hz}`);
    });
    assert.ok(getanzt > 100, `${bpm} BPM tanzt nicht`);
  }
});

test("Schwanzschlag sitzt auf dem Schlag", () => {
  const { v, fische, weiter } = tanzAufbau(120);
  weiter(4);
  assert.equal(v.zustand, "tanzen");
  weiter(6);
  let alle = 0, treffer = 0;
  weiter(5, () => {
    if (!v.einsatz) return;
    alle++;
    if (Math.sin(fische[0].schwimm.phase) > 0.7) treffer++;
  });
  assert.ok(alle >= 8, "zu wenige Einsätze " + alle);
  assert.ok(treffer >= 0.7 * alle, `Schwanz auf dem Schlag nur ${treffer}/${alle}`);
});

test("Erkunden: leichter Shimmy, Bauch klein", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.3, bpm: 120 });
  let maxShimmy = 0;
  lauf(v, fische, k, 1.5, schlaege(k, 120), () => { maxShimmy = Math.max(maxShimmy, fische[0].schwimm.shimmy); });
  assert.equal(v.zustand, "erkunden");
  assert.ok(maxShimmy >= 0.2 && maxShimmy <= 0.6, "shimmy " + maxShimmy);
  for (const f of fische) assert.ok(f.schwimm.bauch < 0.35, "bauch " + f.schwimm.bauch);
});

test("Ruhen und Flucht: kein Shimmy", () => {
  {
    const { v, fische } = aufbau();
    const k = klang({ pegel: 0.01 });
    lauf(v, fische, k, 5, () => { k.stille += DT; });
    assert.equal(v.zustand, "ruhen");
    for (const f of fische) {
      assert.equal(f.schwimm.shimmy, 0);
      assert.ok(f.schwimm.bauch < 0.1, "bauch " + f.schwimm.bauch);
    }
  }
  const { v, fische, k, weiter } = tanzAufbau(120);
  weiter(6);
  assert.equal(v.zustand, "tanzen");
  k.knall = true;
  weiter(DT);
  k.knall = false;
  assert.equal(v.zustand, "flucht");
  let t = 0, geprueft = 0;
  weiter(3.9, () => {
    t += DT;
    if (t < 0.3 || !(v.zustand === "flucht" || v.versteckt)) return;
    geprueft++;
    for (const f of fische) assert.ok(f.schwimm.shimmy < 0.05, `${v.zustand}: shimmy ${f.schwimm.shimmy}`);
  });
  assert.ok(geprueft > 150, "flucht/Versteck kaum geprüft: " + geprueft);
});

test("Zwei Fische nicht gleich", () => {
  // feiner Zeitschritt, damit Unterschiede unter einer Bildzeit sichtbar werden
  const dt = 0.001, bpm = 120;
  const { v, fische } = aufbau(7);
  const k = klang({ pegel: 0.5, bass: 0.5, mitte: 0.5, bpm });
  const takt = 60 / bpm;
  let letzter = -1;
  const vorher = [0, 0], spitzen = [new Map(), new Map()];
  for (let i = 0; i < 12000; i++) {
    const t = i * dt, nr = Math.floor(t / takt + 1e-9);
    if (nr !== letzter) { letzter = nr; k.schlag = 1; } else k.schlag *= Math.exp(-dt * 4);
    v.schritt(dt, k, fische);
    fische.forEach((f, j) => {
      const s = f.schwimm.shimmy;
      if (t > 6 && v.zustand === "tanzen" && s > vorher[j] + 0.2) spitzen[j].set(v.schlaege, t);
      vorher[j] = s;
    });
  }
  let schlaegeGesamt = 0, verschieden = 0;
  const alle = new Set([...spitzen[0].keys(), ...spitzen[1].keys()]);
  for (const s of alle) {
    schlaegeGesamt++;
    const a = spitzen[0].get(s), b = spitzen[1].get(s);
    if (a === undefined || b === undefined || Math.abs(a - b) > 0.002) verschieden++;
  }
  assert.ok(schlaegeGesamt >= 8, "zu wenige Schläge " + schlaegeGesamt);
  assert.ok(verschieden >= 0.5 * schlaegeGesamt, `nur ${verschieden}/${schlaegeGesamt} Schläge verschieden`);
});

test("ergebnis.takt zählt 1…4", () => {
  {
    const { v, fische } = aufbau();
    const aus = lauf(v, fische, klang({ pegel: 0.4, mitte: 0.4 }), 2);
    assert.equal(aus.takt, 0);
  }
  const { v, weiter } = tanzAufbau(120);
  weiter(5);
  assert.equal(v.zustand, "tanzen");
  const folge = [];
  weiter(5, (aus) => {
    if (folge[folge.length - 1] !== aus.takt) folge.push(aus.takt);
  });
  assert.ok(folge.length >= 8, "Folge " + folge.join(","));
  for (let i = 0; i < folge.length; i++) {
    assert.ok(folge[i] >= 1 && folge[i] <= 4, "takt " + folge[i]);
    if (i > 0) assert.equal(folge[i], (folge[i - 1] % 4) + 1, "Folge " + folge.join(","));
  }
  assert.ok(folge.includes(1) && folge.includes(4));
});

// --- Clownfisch-Tanz: Blasen bei Hi-Hat-Einsätzen ---
test("Höhen-Sprung → 1…3 Blasen je Fisch", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.4, mitte: 0.4, hoehe: 0.1 });
  lauf(v, fische, k, 2);
  const gesehen = [0, 0];
  k.hoehe = 0.5;
  lauf(v, fische, k, 0.4, null, (aus, t) => {
    if (t > 0.3 + 1e-9) return;
    for (let i = 0; i < 2; i++) {
      if (aus.blasen[i] > 0) { assert.ok(aus.blasen[i] >= 1 && aus.blasen[i] <= 3); gesehen[i]++; }
    }
  });
  assert.deepEqual(gesehen, [1, 1]);
});

test("Dauerhaft helle Höhen → kein Dauerblubbern", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.4, mitte: 0.4, hoehe: 0.9 });
  let summe = 0;
  lauf(v, fische, k, 10, null, (aus) => { for (let i = 0; i < 8; i++) summe += aus.blasen[i]; });
  assert.ok(summe <= 6, "Blasen " + summe);
});

test("Hi-Hat-Teppich → höchstens alle 2.2 s", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.4, mitte: 0.4, hoehe: 0.1 });
  const ausstoesse = [0, 0];
  lauf(v, fische, k, 6, (i) => { k.hoehe = Math.floor(i * DT / 0.25) % 2 ? 0.1 : 0.6; }, (aus) => {
    for (let i = 0; i < 2; i++) if (aus.blasen[i] > 0) ausstoesse[i]++;
  });
  assert.ok(ausstoesse[0] >= 3 && ausstoesse[1] >= 3, "zu wenige " + ausstoesse);
  assert.ok(ausstoesse[0] <= 4 && ausstoesse[1] <= 4, "zu viele " + ausstoesse);
});

test("Keine Blasen in ruhen/flucht", () => {
  const summe = (aus) => { let s = 0; for (let i = 0; i < 8; i++) s += aus.blasen[i]; return s; };
  {
    const { v, fische } = aufbau();
    const k = klang({ hoehe: 0.1, stille: 5 });
    let s = 0;
    lauf(v, fische, k, 1, null, () => {});
    assert.equal(v.zustand, "ruhen");
    k.hoehe = 0.6;
    lauf(v, fische, k, 1, null, (aus) => { s += summe(aus); });
    assert.equal(s, 0);
  }
  {
    const { v, fische } = aufbau();
    const k = klang({ pegel: 0.4, mitte: 0.4, hoehe: 0.1 });
    lauf(v, fische, k, 1);
    k.knall = true; k.hoehe = 0.6;
    let s = 0;
    lauf(v, fische, k, 0.1, null, (aus) => { s += summe(aus); });
    k.knall = false;
    lauf(v, fische, k, 1, null, (aus) => { assert.equal(v.zustand, "flucht"); s += summe(aus); });
    assert.equal(s, 0);
  }
});

// --- Review: Schwänze versetzt, Blasenpause, Hysterese ---
const wd = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
test("Musik: beide Clownfische schlagen im Gleichtakt", () => {
  const { v, fische, weiter } = tanzAufbau(120);
  weiter(8);
  assert.equal(v.zustand, "tanzen");
  let summe = 0, n = 0;
  weiter(2, () => { summe += wd(fische[0].schwimm.phase - fische[1].schwimm.phase); n++; });
  assert.ok(summe / n < 0.1, "Phasenabstand " + summe / n);
});

test("ohne Musik: jeder Fisch im eigenen Rhythmus (nach 20 s mittlerer Phasenabstand > 0.3)", () => {
  const { v, fische, k, weiter } = tanzAufbau(120);
  weiter(8);
  Object.assign(k, { pegel: 0, bass: 0, mitte: 0, hoehe: 0, bpm: 0, schlag: 0 });
  lauf(v, fische, k, 20, (i) => { k.schlag = 0; k.stille = i * DT; });
  let summe = 0, n = 0;
  lauf(v, fische, k, 5, () => { k.schlag = 0; k.stille += DT; }, () => { summe += wd(fische[0].schwimm.phase - fische[1].schwimm.phase); n++; });
  assert.ok(summe / n > 0.3, "Phasenabstand " + (summe / n).toFixed(2));
});

test("Musik setzt ein und reißt ab: die Schwanzphase springt nie (je Bild ≤ 2π·hz·dt + 0.3)", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0, bpm: 0 });
  const vor = fische.map((f) => f.schwimm.phase);
  const pruefe = () => fische.forEach((f, i) => {
    const sprung = f.schwimm.phase - vor[i] - 2 * Math.PI * f.schwimm.hz * DT;
    assert.ok(wd(sprung) <= 0.3 + 1e-9, "Sprung " + sprung.toFixed(2));
    vor[i] = f.schwimm.phase;
  });
  lauf(v, fische, k, 10, () => { k.stille += DT; }, pruefe);
  Object.assign(k, { pegel: 0.5, bass: 0.5, mitte: 0.5, hoehe: 0.3, bpm: 120, stille: 0 });
  const sch = schlaege(k, 120);
  lauf(v, fische, k, 10, (i, t) => sch(i, t), pruefe);
  Object.assign(k, { pegel: 0, bass: 0, mitte: 0, hoehe: 0, bpm: 0, schlag: 0 });
  lauf(v, fische, k, 10, () => { k.schlag = 0; k.stille += DT; }, pruefe);
});

test("Tempo 85 → 95 BPM: beide Fische bleiben im Gleichtakt (mittlerer Abstand < 0.1)", () => {
  const { v, fische, k, weiter } = tanzAufbau(85);
  weiter(10);
  k.bpm = 95;
  const sch = schlaege(k, 95);
  lauf(v, fische, k, 6, (i, t) => sch(i, t));
  let summe = 0, n = 0;
  lauf(v, fische, k, 2, (i, t) => sch(i, 6 + t), () => { summe += wd(fische[0].schwimm.phase - fische[1].schwimm.phase); n++; });
  assert.ok(summe / n < 0.1, "Phasenabstand " + (summe / n).toFixed(2));
});

test("Achtel-Hi-Hats → höchstens alle 2.2 s Blasen, Fische versetzt", () => {
  const { v, fische, k, weiter } = tanzAufbau(120);
  weiter(6);
  assert.equal(v.zustand, "tanzen");
  const anzahl = [0, 0];
  let gleichzeitig = 0, bild = 0;
  k.hoehe = 0.1;
  weiter(15, (aus) => {
    const t = bild++ * DT;
    k.hoehe = (t % 0.25) < 0.06 ? 0.6 : 0.1;
    if (aus.blasen[0] > 0 && aus.blasen[1] > 0) gleichzeitig++;
    for (let i = 0; i < 2; i++) if (aus.blasen[i] > 0) anzahl[i]++;
  });
  assert.equal(v.zustand, "tanzen");
  assert.ok(anzahl[0] <= 7 && anzahl[1] <= 7, "zu viele " + anzahl);
  assert.ok(anzahl[0] >= 3 && anzahl[1] >= 3, "zu wenige " + anzahl);
  assert.equal(gleichzeitig, 0, "Fische blubbern im selben Bild");
});

test("BPM-Zittern 99↔101: Schwanzrate bleibt 0.6…3", () => {
  const { v, fische, k, weiter } = tanzAufbau(100);
  weiter(6);
  assert.equal(v.zustand, "tanzen");
  const sw = fische[0].schwimm;
  const rate = (sek) => {
    const start = sw.phase;
    weiter(sek);
    return (sw.phase - start) / ZWEI_PI_T / sek;
  };
  for (let i = 0; i < 20; i++) {
    k.bpm = i % 2 ? 101 : 99;
    const r = rate(0.5);
    assert.ok(r >= 0.6 && r <= 3.1, `Rate ${r} bei ${k.bpm} BPM`);
  }
  k.bpm = 95;
  weiter(3);
  assert.ok(rate(1) <= 3.1, "95 BPM zu schnell");
});

// --- Clownfisch-Stimmungen: Begegnungen, Pochen, Seufzer ---
const naseVon = (f) => [f.lage.x + 0.5 * f.groesse * Math.cos(f.lage.yaw), f.lage.y, f.lage.z - 0.5 * f.groesse * Math.sin(f.lage.yaw)];
const nasenAbstandV = (f) => { const a = naseVon(f[0]), c = naseVon(f[1]); return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); };

// 30 s Musik (pegel 0.4, Schläge mit 120 BPM), danach geht es mit `weiter` weiter.
function musikAufbau(seed = 5) {
  const { v, fische } = aufbau(seed);
  const k = klang({ pegel: 0.4, bass: 0.4, mitte: 0.4, hoehe: 0.2, bpm: 120 });
  let t0 = 0, sch = schlaege(k, 120);
  const weiter = (sek, danach) => {
    const start = t0;
    t0 += Math.round(sek / DT) * DT;
    return lauf(v, fische, k, sek, (i, t) => sch(i, start + t), danach);
  };
  const takt = (bpm) => { sch = schlaege(k, bpm); };
  weiter(30);
  return { v, fische, k, weiter, takt };
}

// Ruhige Stelle: pegel 0.15, Einsätze alle 1 s, bis kuscheln (höchstens 15 s).
function bisKuscheln(m) {
  m.k.pegel = 0.15; m.k.bass = 0.15; m.k.mitte = 0.15; m.k.bpm = 0; m.takt(60);
  let gefunden = false;
  for (let s = 0; s < 15 * 60 && !gefunden; s++) { m.weiter(DT); gefunden = m.v.zustand === "kuscheln"; }
  return gefunden;
}

test("Höhepunkt im Tanz → Figuren weiter: mittlerer Mittenabstand ≥ 1.2× gegenüber normal", () => {
  const m = musikAufbau();
  assert.equal(m.v.zustand, "tanzen");
  assert.ok(m.v.stimmung && m.v.begegnung, "stimmung/begegnung fehlen");
  let summe = 0, n = 0;
  m.weiter(10, () => { summe += mittenAbstand(m.fische); n++; });
  const normal = summe / n;
  m.k.pegel = 0.7; m.k.bass = 0.7; m.k.bpm = 240; m.takt(240);
  let hoch = false; summe = 0; n = 0;
  m.weiter(12, () => {
    if (m.v.stimmung.wert === "hoehepunkt") { hoch = true; summe += mittenAbstand(m.fische); n++; }
    assert.notEqual(m.v.begegnung.modus, "antanzen");
  });
  assert.ok(hoch, "kein Höhepunkt erkannt");
  assert.ok(summe / n >= 1.2 * normal, `Höhepunkt ${(summe / n).toFixed(2)}, normal ${normal.toFixed(2)}`);
});

test("Knall mitten im Paartanz: zustand flucht im selben Bild, Lage springt nie > 0.1 je Bild", () => {
  const m = musikAufbau();
  m.weiter(5);
  assert.equal(m.v.zustand, "tanzen");
  const alt = m.fische.map((f) => ({ x: f.lage.x, y: f.lage.y, z: f.lage.z }));
  m.k.knall = true; m.weiter(1 / 60); m.k.knall = false;
  assert.equal(m.v.zustand, "flucht");
  const pruefe = () => m.fische.forEach((f, i) => {
    const p = alt[i], d = Math.hypot(f.lage.x - p.x, f.lage.y - p.y, f.lage.z - p.z);
    assert.ok(d <= 0.1, `Fisch ${i} springt ${d.toFixed(3)}`);
    p.x = f.lage.x; p.y = f.lage.y; p.z = f.lage.z;
  });
  pruefe();
  m.weiter(4, pruefe);
});

test("Ruhige Stelle → kuscheln, Nasen kommen sich nahe, kein Durchdringen", () => {
  const m = musikAufbau();
  m.k.pegel = 0.15; m.k.bass = 0.15; m.k.mitte = 0.15; m.k.bpm = 0; m.takt(60);
  let kuscheln = false, minNase = Infinity, minMitte = Infinity, seit = 0;
  m.weiter(15, () => {
    seit = m.v.zustand === "kuscheln" ? seit + DT : 0;
    if (seit > 0) kuscheln = true;
    if (m.v.begegnung.modus === "kuscheln") minNase = Math.min(minNase, nasenAbstandV(m.fische));
    minMitte = Math.min(minMitte, mittenAbstand(m.fische));
    // der letzte Shimmy klingt ab, danach keiner mehr
    if (seit > 0.5) for (const f of m.fische) assert.ok(f.schwimm.shimmy < 0.01, "Shimmy beim Kuscheln " + f.schwimm.shimmy);
  });
  assert.ok(kuscheln, "nie kuscheln");
  assert.ok(minNase < 0.15, "Nasen nicht nahe: " + minNase);
  assert.ok(minMitte >= 0.2, "Körper durchdringen sich: " + minMitte);
});

test("Knall beim Kuscheln → flucht im selben Bild", () => {
  const m = musikAufbau();
  assert.ok(bisKuscheln(m), "nie kuscheln");
  m.k.knall = true;
  m.weiter(DT);
  m.k.knall = false;
  assert.equal(m.v.zustand, "flucht");
  assert.equal(m.v.begegnung.modus, "keine");
  assert.equal(m.v.begegnung.aktiv, false);
});

test("Stille beim Kuscheln → ruhen, kein yaw-Sprung > 0.3 je Bild", () => {
  const m = musikAufbau();
  assert.ok(bisKuscheln(m), "nie kuscheln");
  m.k.pegel = 0.01; m.k.bass = 0.01; m.k.mitte = 0.01; m.k.hoehe = 0.01; m.k.stille = 0;
  m.takt(1e-6);                                    // keine Schläge mehr
  m.k.schlag = 0;
  const yaw = m.fische.map((f) => f.lage.yaw), lage = m.fische.map((f) => [f.lage.x, f.lage.y, f.lage.z]);
  let maxYaw = 0, maxWeg = 0;
  lauf(m.v, m.fische, m.k, 6, () => { m.k.stille += DT; m.k.schlag = 0; }, () => {
    m.fische.forEach((f, i) => {
      const d = Math.abs(Math.atan2(Math.sin(f.lage.yaw - yaw[i]), Math.cos(f.lage.yaw - yaw[i])));
      maxYaw = Math.max(maxYaw, d); yaw[i] = f.lage.yaw;
      maxWeg = Math.max(maxWeg, Math.hypot(f.lage.x - lage[i][0], f.lage.y - lage[i][1], f.lage.z - lage[i][2]));
      lage[i] = [f.lage.x, f.lage.y, f.lage.z];
    });
  });
  assert.equal(m.v.zustand, "ruhen");
  assert.equal(m.v.begegnung.modus, "keine");
  assert.ok(maxYaw <= 0.3, "yaw springt " + maxYaw);
  assert.ok(maxWeg < 0.1, "Lage springt " + maxWeg);
});

test("Pochen: tiefSchlag → pochen ≥ 0.9, nach 0.4 s < 0.2", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.4, mitte: 0.4 });
  lauf(v, fische, k, 1);
  for (const f of fische) assert.ok(!(f.schwimm.pochen > 0.05), "pochen ohne Einsatz");
  k.tiefSchlag = 1;
  v.schritt(DT, k, fische);
  for (const f of fische) assert.ok(f.schwimm.pochen >= 0.9, "pochen " + f.schwimm.pochen);
  lauf(v, fische, k, 0.4, () => { k.tiefSchlag *= Math.exp(-DT * 4); });
  for (const f of fische) assert.ok(f.schwimm.pochen < 0.2, "pochen klingt nicht ab " + f.schwimm.pochen);
  // in flucht kein Pochen
  k.knall = true; k.tiefSchlag = 0; v.schritt(DT, k, fische); k.knall = false;
  k.tiefSchlag = 1; v.schritt(DT, k, fische);
  assert.equal(v.zustand, "flucht");
  for (const f of fische) assert.equal(f.schwimm.pochen, 0);
});

test("Seufzer: Hi-Hat → seufzer ≥ 0.9, grosseBlase 1, blasen 1; jeder 3. Seufzer 2…3 Blasen", () => {
  const { v, fische } = aufbau();
  const k = klang({ pegel: 0.4, mitte: 0.4, hoehe: 0.1 });
  lauf(v, fische, k, 2);
  const folge = [[], []];
  lauf(v, fische, k, 12, (i) => { k.hoehe = Math.floor(i * DT / 0.25) % 2 ? 0.1 : 0.6; }, (aus) => {
    for (let i = 0; i < 2; i++) {
      if (aus.blasen[i] === 0) { assert.equal(aus.grosseBlase[i], 0); continue; }
      assert.equal(aus.grosseBlase[i], 1, "erste Blase nicht groß");
      assert.ok(fische[i].schwimm.seufzer >= 0.9, "seufzer " + fische[i].schwimm.seufzer);
      folge[i].push(aus.blasen[i]);
    }
  });
  for (let i = 0; i < 2; i++) {
    assert.ok(folge[i].length >= 4, `Fisch ${i}: zu wenige Seufzer ${folge[i]}`);
    folge[i].forEach((b, n) => {
      if ((n + 1) % 3 === 0) assert.ok(b >= 2 && b <= 3, `Fisch ${i}: ${folge[i]}`);
      else assert.equal(b, 1, `Fisch ${i}: ${folge[i]}`);
    });
  }
  lauf(v, fische, k, 1.5, () => { k.hoehe = 0.1; });
  for (const f of fische) assert.ok(f.schwimm.seufzer < 0.1, "seufzer klingt nicht ab " + f.schwimm.seufzer);
});

test("Ruhige Stelle aus der Ferne (x −4.5/+4.5, z versetzt 1) → Kuss wird erreicht", () => {
  const m = musikAufbau();
  m.k.pegel = 0.15; m.k.bass = 0.15; m.k.mitte = 0.15; m.k.bpm = 0; m.takt(60);
  const beg = m.v.begegnung;
  let kuss = false, folge = [];
  // bis das Kuscheln beginnt, an den Rand gestellt; danach frei
  for (let s = 0; s < 40 * 60 && !kuss; s++) {
    if (beg.modus === "keine" && folge.length === 0) {
      const [a, b] = m.fische;
      a.lage.x = -4.5; a.lage.y = 1.5; a.lage.z = -0.2; a.lage.yaw = 0;
      b.lage.x = 4.5; b.lage.y = 1.5; b.lage.z = 0.8; b.lage.yaw = Math.PI;
      m.v.v.fill(0);
    }
    m.weiter(DT);
    if (beg.modus === "kuscheln" && folge[folge.length - 1] !== beg.phase) folge.push(beg.phase);
    if (beg.phase === "kuss") kuss = true;
  }
  assert.ok(folge.length > 0, "nie kuscheln");
  assert.ok(kuss, "kein Kuss: " + folge.join(" "));
});

// --- Fisch und Anemone: Frontal-Ziele, Einschmiegen, Trost ---
const SPITZE_Y = 0.78, HUEGEL_Y = 0.234;

// Leise Musik (ohne Schläge) bis Fisch 0 eingeschmiegt liegt (umarmen ≥ 0.9); höchstens `max` s.
function bisEingeschmiegt(v, fische, k, max = 90) {
  for (let s = 0; s < max * 60; s++) {
    v.schritt(DT, k, fische);
    if (v.ergebnis.umarmen[0] >= 0.9) return true;
  }
  return false;
}

test("Heimkehr: Fisch schmiegt sich 3…6 s ein, Anemone umarmt", () => {
  for (const seed of [5, 9]) {
    const { v, fische } = aufbau(seed);
    const k = klang({ pegel: 0.3, bass: 0.2, mitte: 0.4, hoehe: 0.1 });
    assert.ok(v.ergebnis.umarmen instanceof Float64Array && v.ergebnis.umarmen.length === 8, "ergebnis.umarmen fehlt");
    assert.ok(v.schmiegt instanceof Uint8Array && v.schmiegt.length === 8, "schmiegt fehlt");
    let unter = false, umarmt = false, darueber = false, start = -1, ende = -1, t = 0;
    lauf(v, fische, k, 90, null, (aus) => {
      t += DT;
      assert.equal(v.zustand, "erkunden");
      fische.forEach((f, i) => {
        const l = f.lage;
        assert.ok(l.y - halbeHoehe(f) >= huegel(l.x, l.z) - 1e-6, `Fisch ${i} im Hügel: y=${l.y}`);
      });
      if (ende >= 0) { if (fische[0].lage.y > SPITZE_Y) darueber = true; return; }
      const l = fische[0].lage;
      if (l.y < SPITZE_Y && v.schmiegt[0]) unter = true;
      if (aus.umarmen[0] >= 0.9) umarmt = true;
      if (start < 0 && aus.umarmen[0] >= 0.5) start = t;
      if (start >= 0 && aus.umarmen[0] < 0.5) ende = t;
    });
    assert.ok(unter, `seed ${seed}: Fisch 0 nie zwischen den Armen`);
    assert.ok(umarmt, `seed ${seed}: nie umarmt`);
    assert.ok(start >= 0 && ende >= 0, `seed ${seed}: Einschmiegen endet nicht (${start}…${ende})`);
    assert.ok(ende - start >= 2.9 && ende - start <= 6.2, `seed ${seed}: Dauer ${ende - start} s`);
    assert.ok(darueber, `seed ${seed}: steigt danach nicht über die Spitzen`);
  }
});

test("Trost: nach Knall beide eingeschmiegt, 3…6 s ruhen", () => {
  for (const seed of [5, 7, 11]) {
    const { v, fische } = aufbau(seed);
    const k = klang({ pegel: 0.3, bass: 0.3, mitte: 0.3 });
    lauf(v, fische, k, 2);
    k.knall = true; v.schritt(DT, k, fische); k.knall = false;
    let ruhen = 0, umarmt = [false, false], minMitte = Infinity, unter = [false, false];
    lauf(v, fische, k, 10, null, (aus) => {
      if (v.zustand === "flucht") return;
      if (v.zustand !== "ruhen") return;
      ruhen += DT;
      assert.ok(v.versteckt);
      fische.forEach((f, i) => {
        if (aus.umarmen[i] >= 0.9) umarmt[i] = true;
        if (f.lage.y < SPITZE_Y) unter[i] = true;
        assert.ok(f.lage.y - halbeHoehe(f) >= huegel(f.lage.x, f.lage.z) - 1e-6, `Fisch ${i} im Hügel`);
      });
      if (aus.umarmen[0] >= 0.9 && aus.umarmen[1] >= 0.9) minMitte = Math.min(minMitte, mittenAbstand(fische));
    });
    assert.equal(v.zustand, "erkunden");
    assert.ok(ruhen >= 3 - 0.05 && ruhen <= 6 + 0.05, `seed ${seed}: ruhen ${ruhen} s`);
    assert.deepEqual(umarmt, [true, true], `seed ${seed}: umarmt ${umarmt}`);
    assert.deepEqual(unter, [true, true], `seed ${seed}: unter den Spitzen ${unter}`);
    assert.ok(minMitte >= 0.2 && minMitte < Infinity, `seed ${seed}: Mittenabstand ${minMitte}`);
  }
});

test("Knall beim Einschmiegen → sofort flucht, dann Trost", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.3, bass: 0.2, mitte: 0.4, hoehe: 0.1 });
  assert.ok(bisEingeschmiegt(v, fische, k), "nie eingeschmiegt");
  assert.equal(v.schmiegt[0], 1);
  let vorher = v.ergebnis.umarmen[0];
  k.knall = true; v.schritt(DT, k, fische); k.knall = false;
  assert.equal(v.zustand, "flucht");
  assert.equal(v.schmiegt[0], 0, "flucht beendet das Einschmiegen");
  let fluchtMax = 0, trost = false;
  lauf(v, fische, k, 8, null, (aus) => {
    assert.ok(Math.abs(aus.umarmen[0] - vorher) <= 0.1, "umarmen springt");
    vorher = aus.umarmen[0];
    if (v.zustand === "flucht") fluchtMax = Math.max(fluchtMax, aus.umarmen[0]);
    if (v.zustand === "ruhen" && aus.umarmen[0] >= 0.9 && aus.umarmen[1] >= 0.9) trost = true;
  });
  assert.ok(trost, "kein Trost nach der Flucht");
  // Während der Flucht lassen die Arme los (weich, τ 0.4 s → nach 2.5 s fast 0)
  assert.ok(v.ergebnis.umarmen[0] < 0.1 || v.zustand === "ruhen" || trost);
});

test("Tanzbeginn beendet Einschmiegen, umarmen fällt weich", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.4, bass: 0.4, mitte: 0.4, hoehe: 0.1 });
  assert.ok(bisEingeschmiegt(v, fische, k), "nie eingeschmiegt");
  k.bpm = 120;
  const sch = schlaege(k, 120);
  let vorher = v.ergebnis.umarmen[0], getanzt = 0;
  lauf(v, fische, k, 7, sch, (aus) => {
    assert.ok(Math.abs(aus.umarmen[0] - vorher) <= 0.1, "umarmen springt " + vorher + " → " + aus.umarmen[0]);
    vorher = aus.umarmen[0];
    if (v.zustand === "tanzen") { getanzt += DT; assert.equal(v.schmiegt[0], 0); assert.equal(v.schmiegt[1], 0); }
  });
  assert.ok(getanzt > 2, "tanzt nicht");
  assert.ok(v.ergebnis.umarmen[0] < 0.05 && v.ergebnis.umarmen[1] < 0.05, "umarmen bleibt " + v.ergebnis.umarmen[0]);
});

test("Frontal: in 120 s Erkunden erreicht Fisch 0 mindestens 2× z < −1.9", () => {
  for (const seed of [3, 5, 9]) {
    const { v, fische } = aufbau(seed);
    const k = klang({ pegel: 0.3, bass: 0.3, mitte: 0.5, hoehe: 0.1 });
    let vorn = 0, drin = false, zMin = Infinity;
    lauf(v, fische, k, 120, null, () => {
      assert.equal(v.zustand, "erkunden");
      for (const f of fische) zMin = Math.min(zMin, f.lage.z);
      const z = fische[0].lage.z;
      if (!drin && z < -1.9) { vorn++; drin = true; }
      else if (drin && z > -1.2) drin = false;
    });
    assert.ok(vorn >= 2, `seed ${seed}: nur ${vorn}× vorn`);
    assert.ok(zMin >= -2.8, `seed ${seed}: z ${zMin}`);
  }
});

// --- Nachbesserung Gesamtprüfung: Heimkehr-Einschmiegen seltener ---
test("Einschmiegen selten: 5 min Erkunden, je Fisch ≤ 12 % eingeschmiegt und mindestens einmal", () => {
  for (const seed of [5, 9]) {
    for (const mitte of [0.2, 0.6]) {
      const { v, fische } = aufbau(seed);
      const k = klang({ pegel: 0.3, bass: 0.2, mitte, hoehe: 0.1 });
      const zeit = [0, 0], anzahl = [0, 0], vorher = [0, 0];
      let t = 0;
      lauf(v, fische, k, 300, null, () => {
        assert.equal(v.zustand, "erkunden");
        t += DT;
        for (let i = 0; i < 2; i++) {
          if (v.schmiegt[i]) zeit[i] += DT;
          if (v.schmiegt[i] && !vorher[i]) anzahl[i]++;
          vorher[i] = v.schmiegt[i];
        }
      });
      const anteil = zeit.map((z) => z / t);
      console.log(`Einschmiegen seed ${seed} mitte ${mitte}: Anteil ${anteil.map((a) => (100 * a).toFixed(1) + " %").join(" / ")}, Anzahl ${anzahl.join(" / ")}`);
      for (let i = 0; i < 2; i++) {
        assert.ok(anteil[i] <= 0.12, `seed ${seed} mitte ${mitte}: Fisch ${i} ${(100 * anteil[i]).toFixed(1)} % eingeschmiegt`);
        assert.ok(anzahl[i] >= 1, `seed ${seed} mitte ${mitte}: Fisch ${i} schmiegt sich nie ein`);
      }
    }
  }
});

// --- Nachbesserung nach der Durchsicht von riff_lebendig ---
test("Kuscheln aus dem Tanz: die Kamera bleibt bei Fisch 0 (nicht bei der frei wandernden Paarmitte)", () => {
  for (const seed of [5, 9, 11]) {
    const m = musikAufbau(seed);
    assert.ok(bisKuscheln(m), `seed ${seed}: nie kuscheln`);
    m.weiter(2);   // das Tanzgewicht klingt aus (τ 0.3 s)
    let bilder = 0, weit = 0;
    m.weiter(12, (aus) => {
      if (m.v.zustand !== "kuscheln") return;
      bilder++;
      const l = m.fische[0].lage, kz = aus.kameraZiel;
      weit = Math.max(weit, Math.hypot(kz[0] - l.x, kz[1] - l.y, kz[2] - l.z));
    });
    assert.ok(bilder > 60, `seed ${seed}: kaum kuscheln`);
    assert.ok(weit < 0.05, `seed ${seed}: Kamera ${weit.toFixed(2)} neben Fisch 0`);
  }
});

test("Ablauf endet: das Folge-Ziel bleibt beim letzten Ziel und springt nicht in den Ursprung", () => {
  for (const seed of [3, 5, 9]) {
    const { v, fische } = aufbau(seed);
    const k = klang({ pegel: 0.3, bass: 0.3, mitte: 0.5, hoehe: 0.1 });
    let klingtAus = 0;
    lauf(v, fische, k, 120, null, () => {
      for (let i = 0; i < 2; i++) {
        if (v.art[i] !== 0 || v.bewegung.gewichtJetzt(i, "ablauf") < 0.05) continue;
        klingtAus++;
        const s = v.bewegung.verh[i][1].soll;
        assert.ok(Math.hypot(s.x, s.y, s.z) > 0.3, `seed ${seed}, Fisch ${i}: Ziel im Ursprung`);
      }
    });
    assert.ok(klingtAus > 0, `seed ${seed}: kein ausklingender Ablauf`);
  }
});

test("Frontal beginnt nur im Erkunden: im Tanz bleibt die abgelaufene Uhr stehen, statt den Anlauf zu verschlucken", () => {
  const m = musikAufbau();
  assert.equal(m.v.zustand, "tanzen");
  m.v.frontalUhr = -1; m.v.daheim[0] = 0; m.v.heimUhr[0] = 5;
  m.weiter(1, () => assert.equal(m.v.frontal, false));
  assert.equal(m.v.frontalUhr, -1, "Uhr neu gestellt, ohne dass der Fisch nach vorn kam");
});

test("Ein Fisch allein: Musik dreht weder ihn noch die Kamera nach einem Paartanz, den niemand tanzt", () => {
  festerZufall(5);
  const fische = [new Fisch3D(GROSS, 1, 0.05)], v = new Verhalten(5);
  const k = klang({ pegel: 0.4, bass: 0.4, mitte: 0.4, hoehe: 0.2, bpm: 120 }), sch = schlaege(k, 120);
  let summe = 0, bilder = 0;
  lauf(v, fische, k, 40, sch, (aus, t) => {
    const l = fische[0].lage, kz = aus.kameraZiel;
    assert.ok(Math.hypot(kz[0] - l.x, kz[1] - l.y, kz[2] - l.z) < 1e-9, "Kamera nicht auf dem Fisch");
    const vx = v.v[0], vz = v.v[2];
    if (t < 10 || Math.hypot(vx, vz) < 0.2) return;
    const d = l.yaw - Math.atan2(-vz, vx);
    summe += Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); bilder++;
  });
  assert.equal(v.zustand, "tanzen");
  assert.ok(bilder > 300, "Fisch schwimmt kaum: " + bilder);
  assert.ok(summe / bilder < 0.35, "Fisch schaut nicht in Schwimmrichtung: " + (summe / bilder).toFixed(2));
});

test("Panorama-Welt: Fische und Heimziele nutzen die Breite und bleiben in ihr", () => {
  const { weltPanorama } = require("./welt.js");
  festerZufall(5);
  const welt = weltPanorama(777, 103);
  const fische = [new Fisch3D(GROSS, 1, 0.05), new Fisch3D(KLEIN, 2, 0.05)], v = new Verhalten(5, welt);
  const k = klang({ pegel: 0.6, bass: 0.3, mitte: 0.9, hoehe: 0.1 });
  let weit = 0, heimWeit = 0;
  lauf(v, fische, k, 120, null, () => {
    for (const f of fische) { assert.ok(Math.abs(f.lage.x) <= welt.X_MAX + 1e-9, "x " + f.lage.x); weit = Math.max(weit, Math.abs(f.lage.x)); }
    for (let i = 0; i < 2; i++) { const h = Math.abs(v.heimZ[3 * i]); assert.ok(h <= welt.X_MAX - 1 + 1e-9, "Heimziel " + h); heimWeit = Math.max(heimWeit, h); }
  });
  assert.equal(v.bewegung.weltMasse.X_MAX, welt.X_MAX);
  assert.ok(heimWeit > 5, "Heimziele nutzen die Breite nicht: " + heimWeit);
});

// --- Panorama: die Regie führt die Fische (Sammeln im Aufbau, Auseinanderstieben, Welle, Stille) ---
const KL = require("./klang.js");
const { Regie: RegieT, sammelpunkt: sammelT } = require("./regie.js");
const { weltPanorama: weltP } = require("./welt.js");
const MON = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];

// Festival-Demo durch Dynamik, Regie und Verhalten; start: [x0, x1] der beiden Fische
function festival(bis, jeBild, start = [-5, 6], klangFn = null) {
  festerZufall(5);
  const welt = weltP(777, 103), v = new Verhalten(5, welt), d = new KL.Dynamik(), r = new RegieT(), roh = new Uint8Array(1024);
  const fische = [new Fisch3D(GROSS, 1, 0.05), new Fisch3D(KLEIN, 2, 0.05)];
  v.schritt(0, klang(), fische);
  fische.forEach((f, i) => { f.lage.x = start[i]; f.lage.y = 1.4; f.lage.z = 0.5; });
  const ein = { regie: null, monitore: MON }, takt = { taktAn: false, schlaege: 0, bpm: 0, xMax: welt.X_MAX };
  for (let i = 0; i < Math.round(bis * 60); i++) {
    const t = i * DT;
    const k = klangFn ? klangFn(t, i) : d.schritt(DT, KL.baender(KL.demoFestival(t, roh, 48000, 2048), 48000, 2048));
    takt.taktAn = v.taktAn; takt.schlaege = v.schlaege; takt.bpm = v.bpm;
    ein.regie = r.schritt(DT, k, takt);
    const erg = v.schritt(DT, k, fische, ein);
    if (jeBild(t, v, fische, r.z, erg, k) === false) break;
  }
  return { v, fische };
}
const zumPunkt = (f, x0) => { const p = sammelT(x0, MON, { x: 0, y: 0, z: 0 }); return Math.hypot(f.lage.x - p.x, f.lage.y - p.y, f.lage.z - p.z); };

test("Panorama, Aufbau: jeder Fisch sammelt sich am Punkt seines Monitors; bei der Rückkehr stieben sie davon", () => {
  const bei399 = [9, 9], bei42 = [0, 0], tempoMax = [0, 0], wo = [0, 0];
  festival(42.05, (t, v, fische, z) => {
    for (let i = 0; i < 2; i++) {
      if (z.abschnitt === "aufbau" && z.spannung < 0.02) wo[i] = fische[i].lage.x;      // Monitor beim Beginn des Aufbaus
      if (Math.abs(t - 39.9) < DT / 2) bei399[i] = zumPunkt(fische[i], wo[i]);
      if (t >= 40 && t <= 41) tempoMax[i] = Math.max(tempoMax[i], Math.hypot(v.v[3 * i], v.v[3 * i + 1], v.v[3 * i + 2]));
      if (Math.abs(t - 42) < DT / 2) bei42[i] = zumPunkt(fische[i], wo[i]);
    }
  });
  for (let i = 0; i < 2; i++) {
    assert.ok(bei399[i] <= 1.3, `Fisch ${i} bei 39.9 s ${bei399[i].toFixed(2)} vom Sammelpunkt`);
    assert.ok(tempoMax[i] >= 2, `Fisch ${i} Tempo nur ${tempoMax[i].toFixed(2)}`);
    assert.ok(bei42[i] >= 2.0, `Fisch ${i} bei 42 s nur ${bei42[i].toFixed(2)} vom Sammelpunkt`);
  }
});

test("Panorama, Freude statt Schreck: von 24 bis 48 s nie flucht, kein Fisch unter den Anemonenspitzen", () => {
  festival(48, (t, v, fische) => {
    if (t < 24) return;
    assert.notEqual(v.zustand, "flucht");
    for (const f of fische) assert.ok(f.lage.y >= SPITZE, "y " + f.lage.y + " bei " + t);
  });
});

test("Panorama: ein Knall im Aufbau oder bei der Rückkehr ist der Drop, kein Schreck", () => {
  let knalle = 0;
  festival(44, (t, v) => { if (t >= 30) assert.notEqual(v.zustand, "flucht", "flucht bei " + t); },
    [-5, 6], (() => {
      const d = new KL.Dynamik(), roh = new Uint8Array(1024);
      return (t) => {
        const k = d.schritt(DT, KL.baender(KL.demoFestival(t, roh, 48000, 2048), 48000, 2048));
        if (Math.abs(t - 34) < DT / 2 || (t >= 40 && t < 40.1 && k.tiefSchlag > 0.99)) { k.knall = true; knalle++; }
        return k;
      };
    })());
  assert.ok(knalle >= 2, "Knalle im Test: " + knalle);
});

test("Panorama: ein Knall mitten im Groove erschreckt weiterhin", () => {
  let flucht = false;
  festival(22, (t, v) => { if (v.zustand === "flucht") flucht = true; }, [-5, 6], (() => {
    const d = new KL.Dynamik(), roh = new Uint8Array(1024);
    return (t) => { const k = d.schritt(DT, KL.baender(KL.demoFestival(t, roh, 48000, 2048), 48000, 2048)); if (Math.abs(t - 20) < DT / 2) k.knall = true; return k; };
  })());
  assert.ok(flucht);
});

test("Panorama: ruhige Stelle → kein Kuscheln (im Einzelbild kuscheln sie bei demselben Klang)", () => {
  // wie musikAufbau + bisKuscheln: 30 s Musik bei 120 BPM, dann pegel 0.15 mit Einsätzen alle 1 s
  const k = klang({ pegel: 0.4, bass: 0.4, mitte: 0.4, hoehe: 0.2, bpm: 120 }), schnell = schlaege(k, 120), ruhig = schlaege(k, 60);
  festival(60, (t, v) => assert.notEqual(v.zustand, "kuscheln", "kuscheln bei " + t), [-0.8, 0.8], (t, i) => {
    if (t < 30) schnell(i, t);
    else { k.pegel = k.bass = k.mitte = 0.15; k.bpm = 0; ruhig(i, t); }
    k.tiefSchlag = k.schlag;
    return k;
  });
});

test("Panorama: Einschmiegen nur in der Stille", () => {
  const k = klang({ pegel: 0.6, bass: 0.5, mitte: 0.5, hoehe: 0.3, bpm: 120 }), takt = schlaege(k, 120);
  let liegtInStille = false;
  festival(200, (t, v) => {
    if (t < 178.9) assert.ok(v.schmiegPhase[0] === 0 && v.schmiegPhase[1] === 0, "schmiegt im Groove bei " + t);   // Stille ab 175 s, die Regie meldet sie nach 4 s
    else if (v.schmiegPhase[0] === 2 || v.schmiegPhase[1] === 2) liegtInStille = true;
  }, [-1.5, 1.5], (t, i) => {
    if (t < 175) { takt(i, t); k.tiefSchlag = k.schlag; k.stille = 0; }
    else { k.pegel = k.bass = k.mitte = k.hoehe = 0; k.schlag = 0; k.tiefSchlag = 0; k.bpm = 0; k.stille = t - 175; }
    return k;
  });
  assert.ok(liegtInStille, "in 20 s Stille legt sich kein Fisch in die Anemone");
});

test("Panorama, Welle: der Fisch bekommt beim Durchgang einen Shimmy, der linke zuerst", () => {
  const k = klang({ pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.2, bpm: 120 }), takt = schlaege(k, 120);
  const treffer = [];
  let vorher = NaN;
  festival(40, (t, v, fische, z) => {
    for (let i = 0; i < 2; i++) {
      const x = fische[i].lage.x;
      if (t > 10 && treffer.length < 2 && !Number.isNaN(z.welleX) && !Number.isNaN(vorher) && vorher < x && z.welleX >= x) {
        treffer.push({ t, x });
        // 1.2 statt EINS (1.4): die Front kann den Fisch ein Bild früher erreicht haben, der Shimmy klingt schon ab
        assert.ok(fische[i].schwimm.shimmy >= 1.2, `Fisch ${i} shimmy ${fische[i].schwimm.shimmy}`);
      }
    }
    vorher = z.welleX;
  }, [-6, 6], (t, i) => { takt(i, t); k.tiefSchlag = k.schlag; return k; });
  assert.equal(treffer.length, 2, "Welle hat nicht beide erreicht");
  assert.ok(treffer[0].x <= treffer[1].x && treffer[0].t <= treffer[1].t, "der linke zuerst");
});

test("Panorama, schnell: ab 128 BPM schwimmen die Fische schneller (frei mindestens 1.15-mal, im Tanz weiter auseinander)", () => {
  // Ruling: im Paartanz gibt der Takt das Tempo vor; die 25 % gelten für das freie Schwimmen.
  const lauf = (bpm, tanz) => {
    const k = klang({ pegel: 0.5, bass: 0.4, mitte: 0.4, hoehe: 0.2, bpm }), takt = schlaege(k, bpm);
    let s = 0, weit = 0, n = 0, schnell = null;
    festival(40, (t, v, fische, z) => {
      schnell = z.schnell;
      if (t >= 10) { s += Math.hypot(v.v[0], v.v[1], v.v[2]) + Math.hypot(v.v[3], v.v[4], v.v[5]); weit += mittenAbstand(fische); n++; }
    }, [-1.5, 1.5], (t, i) => { if (tanz) { takt(i, t); k.tiefSchlag = k.schlag; } return k; });
    return { tempo: s / (2 * n), weit: weit / n, schnell };
  };
  const frei120 = lauf(120, false), frei140 = lauf(140, false), tanz120 = lauf(120, true), tanz140 = lauf(140, true);
  assert.equal(frei120.schnell, false); assert.equal(frei140.schnell, true);
  assert.ok(frei140.tempo >= 1.15 * frei120.tempo, `frei: 140 BPM ${frei140.tempo.toFixed(2)}, 120 BPM ${frei120.tempo.toFixed(2)}`);
  assert.ok(tanz140.tempo > tanz120.tempo, `Tanz: 140 BPM ${tanz140.tempo.toFixed(2)}, 120 BPM ${tanz120.tempo.toFixed(2)}`);
  assert.ok(tanz140.weit >= 1.1 * tanz120.weit, `Tanzweite: ${tanz140.weit.toFixed(2)} gegen ${tanz120.weit.toFixed(2)}`);
});

test("Panorama ohne Regie (ein.regie null) und Einzelbild mit ein: läuft wie ohne", () => {
  festerZufall(5);
  const v = new Verhalten(5, weltP(777, 103)), fische = [new Fisch3D(GROSS, 1, 0.05), new Fisch3D(KLEIN, 2, 0.05)];
  const k = klang({ pegel: 0.5, mitte: 0.4 });
  for (let i = 0; i < 600; i++) v.schritt(DT, k, fische, { regie: null, monitore: MON });
  for (const f of fische) assert.ok(Number.isFinite(f.lage.x + f.lage.y + f.lage.z));
  const a = aufbau(5), b = aufbau(5), z = new RegieT().z;
  z.abschnitt = "aufbau"; z.spannung = 1;
  for (let i = 0; i < 300; i++) { festerZufall(9 + i); a.v.schritt(DT, k, a.fische); festerZufall(9 + i); b.v.schritt(DT, k, b.fische, { regie: z, monitore: MON }); }
  assert.deepEqual(b.fische.map((f) => f.lage.x), a.fische.map((f) => f.lage.x), "im Einzelbild wirkt die Regie nicht");
});

// ---------- Laichen und Fächeln ----------

const LPLATZ = { x: 0.4, y: 0, z: -0.95 };
const brutEin = (werte = {}) => ({ brut: Object.assign({ laichen: true, platz: LPLATZ, pflege: false }, werte) });

// Läuft bis zum Ende des Laichens (höchstens `sek`); liefert Zustandsfolge und Messwerte.
function laichLauf(v, fische, k, ein, sek, jeBild) {
  const folge = [];
  let gelegt = 0, tief = Infinity, aus, ende = -1;
  const n = Math.round(sek / DT);
  for (let i = 0; i < n; i++) {
    if (jeBild) jeBild(i, i * DT, aus);
    aus = v.schritt(DT, k, fische, ein);
    if (folge[folge.length - 1] !== v.zustand) folge.push(v.zustand);
    if (aus.laicht) ein.brut.laichen = false;          // wie die Brut: nur einmal
    gelegt = Math.max(gelegt, aus.gelegt);
    for (const f of fische) tief = Math.min(tief, f.lage.y - halbeHoehe(f) - huegel(f.lage.x, f.lage.z));
    if (folge.includes("laichen") && v.zustand !== "laichen") { ende = i * DT; break; }
  }
  return { folge, gelegt, tief, aus, ende };
}

test("Laichen: aus dem Erkunden, gelegt erreicht 1, danach wieder Grundzustand; Fische nie im Boden", () => {
  const { v, fische } = aufbau(11);
  const k = klang({ pegel: 0.3, mitte: 0.3 });
  lauf(v, fische, k, 3);
  const l = laichLauf(v, fische, k, brutEin(), 60);
  assert.ok(l.folge.includes("laichen"));
  assert.ok(l.ende > 0, "Laichen endet");
  assert.ok(Math.abs(l.gelegt - 1) < 1e-9, "gelegt " + l.gelegt);
  assert.equal(l.aus.laicht, 0);
  assert.ok(l.tief > -1e-9, "Fisch im Boden: " + l.tief);
});

test("Laichen: auch in Stille (ruhen) und im Panorama", () => {
  const { v, fische } = aufbau(12);
  const k = klang({ stille: 10 });
  lauf(v, fische, k, 3);
  assert.equal(v.zustand, "ruhen");
  const l = laichLauf(v, fische, k, brutEin(), 70);
  assert.ok(Math.abs(l.gelegt - 1) < 1e-9, "gelegt in Stille " + l.gelegt);

  festerZufall(13);
  const welt = require("./welt.js").weltPanorama(777, 103);
  const pf = [new Fisch3D(GROSS, 1, 0.05), new Fisch3D(KLEIN, 2, 0.05)], pv = new Verhalten(13, welt);
  const reg = { abschnitt: "groove", rueckkehr: false, schnell: false, spannung: 0, wild: 0, blitz: 0, welleX: NaN, zeit: 0 };
  const ein = Object.assign(brutEin(), { regie: reg, monitore: [] });
  const pk = klang({ pegel: 0.3, mitte: 0.3 });
  const pl = laichLauf(pv, pf, pk, ein, 70);
  assert.ok(Math.abs(pl.gelegt - 1) < 1e-9, "gelegt im Panorama " + pl.gelegt);
});

test("Laichen: weder Musik noch Knall mittendrin brechen ab", () => {
  const { v, fische } = aufbau(14);
  const k = klang({ pegel: 0.3, mitte: 0.3 });
  const schlag = schlaege(k, 120);
  let musik = false;
  const l = laichLauf(v, fische, k, brutEin(), 70, (i, t, aus) => {
    if (aus && aus.gelegt > 0.2 && !musik) { musik = true; k.bpm = 120; k.pegel = 0.7; }
    if (musik) schlag(i, t);
  });
  assert.ok(musik);
  assert.ok(Math.abs(l.gelegt - 1) < 1e-9, "gelegt mit Musik " + l.gelegt);
  assert.ok(!l.folge.slice(l.folge.indexOf("laichen"), -1).includes("tanzen"), l.folge.join());

  const b = aufbau(15), kb = klang({ pegel: 0.3, mitte: 0.3 });
  let knall = false;
  const lb = laichLauf(b.v, b.fische, kb, brutEin(), 70, (i, t, aus) => {
    kb.knall = false;
    if (aus && aus.gelegt > 0.3 && !knall) { knall = true; kb.knall = true; }
  });
  assert.ok(knall);
  assert.ok(!lb.folge.includes("flucht"), lb.folge.join());
  assert.ok(Math.abs(lb.gelegt - 1) < 1e-9, "gelegt mit Knall " + lb.gelegt);
});

test("Laichen: ohne Brut-Eingang und mit laichen = false bewegt sich alles wie bisher", () => {
  const lagen = (ein) => {
    const { v, fische } = aufbau(16);
    const k = klang({ pegel: 0.4, mitte: 0.4 });
    for (let i = 0; i < 900; i++) v.schritt(DT, k, fische, ein);
    return fische.map((f) => [f.lage.x, f.lage.y, f.lage.z, f.lage.yaw]);
  };
  assert.deepEqual(lagen(brutEin({ laichen: false })), lagen(undefined));
});

test("Fächeln: mit Gelege kommt abwechselnd ein Elternfisch an den Platz und fächelt", () => {
  const { v, fische } = aufbau(17);
  const k = klang({ pegel: 0.3, mitte: 0.3 });
  const ein = brutEin({ laichen: false, pflege: true });
  const wer = [];
  let nah = Infinity, hz = 0, vor = 0;
  for (let i = 0; i < Math.round(100 / DT); i++) {
    v.schritt(DT, k, fische, ein);
    if (v.faechelt !== vor && v.faechelt > 0) wer.push(v.faechelt - 1);
    vor = v.faechelt;
    if (v.faechelt > 0) {
      const f = fische[v.faechelt - 1], l = f.lage;
      nah = Math.min(nah, Math.hypot(l.x - LPLATZ.x, l.z - LPLATZ.z));
      hz = Math.max(hz, f.schwimm.hz);
      assert.ok(l.y - halbeHoehe(f) > -1e-9);
    }
  }
  assert.ok(wer.length >= 3, "Fächeln " + wer.length + " mal");
  assert.ok(wer[0] !== wer[1] && wer[1] !== wer[2], wer.join());
  assert.ok(nah < 0.3, "kam bis " + nah);
  assert.ok(hz > 2, "Schwanz " + hz);
  ein.brut.pflege = false;
  for (let i = 0; i < Math.round(25 / DT); i++) v.schritt(DT, k, fische, ein);
  assert.equal(v.faechelt, 0);
});

// ---------- Fisch-Börse: Tanzliebe, Rhythmus, Platzwechsel ----------

function shimmyMax(boerse, platz = 0) {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.3, bpm: 120 }), jeBild = schlaege(k, 120), ein = boerse ? { boerse } : null;
  let max = 0;
  for (let i = 0; i < Math.round(3 / DT); i++) {
    jeBild(i, i * DT);
    v.schritt(DT, k, fische, ein);
    max = Math.max(max, fische[platz].schwimm.shimmy);
  }
  return max;
}

test("Börse: Tanzliebe macht das Zucken größer, ohne Angabe bleibt es wie bisher", () => {
  const ohne = shimmyMax(null), halb = shimmyMax({ tanz: [0.5, 0.5], versatz: [0, 0] });
  const viel = shimmyMax({ tanz: [1, 0], versatz: [0, 0] }), wenig = shimmyMax({ tanz: [0, 1], versatz: [0, 0] });
  assert.ok(Math.abs(halb - ohne) < 1e-9, halb + " " + ohne);
  assert.ok(Math.abs(viel / ohne - 1.5) < 0.02 && Math.abs(wenig / ohne - 0.5) < 0.02, viel + " " + wenig + " " + ohne);
});

test("Börse: schwacher Rhythmus lässt den Schlag später kommen", () => {
  const erster = (versatz) => {
    const { v, fische } = aufbau(5);
    const k = klang({ pegel: 0.3, bpm: 120 }), jeBild = schlaege(k, 120);
    const zeiten = [];
    let vorher = 0;
    for (let i = 0; i < Math.round(6 / DT); i++) {
      jeBild(i, i * DT);
      v.schritt(DT, k, fische, { boerse: { tanz: [0.5, 0.5], versatz: [versatz, 0] } });
      const s = fische[0].schwimm.shimmy;
      if (s > vorher + 0.1) zeiten.push(i * DT);
      vorher = s;
    }
    return zeiten;
  };
  const genau = erster(0), spaet = erster(0.12);
  assert.ok(genau.length >= 8 && genau.length === spaet.length, genau.length + " " + spaet.length);
  let summe = 0;
  for (let i = 2; i < genau.length; i++) summe += spaet[i] - genau[i];
  const mittel = summe / (genau.length - 2);
  assert.ok(mittel > 0.04 && mittel < 0.08, "später um " + mittel);   // 0.12 Schläge bei 120 BPM = 0.06 s
});

test("Börse: ein neuer Körper auf Platz 0 bleibt, wo er ist (kein Sprung an die alte Stelle)", () => {
  const { v, fische } = aufbau(5);
  const k = klang({ pegel: 0.3 });
  lauf(v, fische, k, 3);
  const neu = new Fisch3D(1.2, 9, 0.05);
  Object.assign(neu.lage, { x: 3.5, y: 1.6, z: 0.8, yaw: 1, pitch: 0 });
  fische[0] = neu;
  let weit = 0, vorher = Object.assign({}, neu.lage);
  lauf(v, fische, k, 2, null, () => {
    weit = Math.max(weit, Math.hypot(neu.lage.x - vorher.x, neu.lage.y - vorher.y, neu.lage.z - vorher.z));
    vorher = Object.assign({}, neu.lage);
  });
  assert.ok(weit < 0.1, "größter Schritt je Bild " + weit);
});
