// Tests für klang.js (Spektrum zu Bändern und Dynamik). Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const K = require("./klang.js");

const SR = 48000, FFT = 2048, BINS = FFT / 2, DT = 1 / 60;
const spektrum = (fn) => Uint8Array.from({ length: BINS }, (_, i) => fn(i * SR / FFT));

test("Bänder trennen Bass, Mitte, Höhen", () => {
  const b = K.baender(spektrum((hz) => (hz >= 40 && hz < 250 ? 255 : 0)), SR, FFT);
  assert.ok(b.bass > 0.95 && b.mitte < 0.01 && b.hoehe < 0.01);
  const m = K.baender(spektrum((hz) => (hz >= 250 && hz < 2000 ? 255 : 0)), SR, FFT);
  assert.ok(m.mitte > 0.95 && m.bass < 0.01 && m.hoehe < 0.01);
  const h = K.baender(spektrum((hz) => (hz >= 2000 && hz < 8000 ? 255 : 0)), SR, FFT);
  assert.ok(h.hoehe > 0.95 && h.bass < 0.01 && h.mitte < 0.01);
});

test("Grundrauschen wird nicht hochverstärkt", () => {
  const d = new K.Dynamik(); let z;
  for (let i = 0; i < 600; i++) z = d.schritt(DT, { bass: 0.04, mitte: 0.04, hoehe: 0.04 });
  assert.ok(z.bass < 0.1 && z.mitte < 0.1 && z.hoehe < 0.1);
  assert.ok(z.stille > 5);
});

test("leise Musik wird auf Arbeitsbereich gehoben", () => {
  const d = new K.Dynamik(); let z;
  for (let i = 0; i < 600; i++) z = d.schritt(DT, { bass: 0.3, mitte: 0.3, hoehe: 0.3 });
  assert.ok(z.bass > 0.8, "bass " + z.bass);
});

test("Demo bei 120 BPM ergibt bpm 120 ± 4 und Schläge", () => {
  const d = new K.Dynamik(), puffer = new Uint8Array(BINS);
  let z, schlaege = 0, vorher = 0;
  for (let i = 0; i < 480; i++) {
    K.demoSpektrum(i * DT, puffer, SR, FFT);
    z = d.schritt(DT, K.baender(puffer, SR, FFT));
    if (z.schlag === 1) schlaege++;
    vorher = z.schlag;
  }
  assert.ok(z.bpm >= 116 && z.bpm <= 124, "bpm " + z.bpm);
  assert.ok(schlaege >= 14, "Schläge " + schlaege);
});

test("Demo hat alle 16 s eine Pause von 4 s", () => {
  const puffer = new Uint8Array(BINS);
  K.demoSpektrum(14, puffer, SR, FFT);
  const b = K.baender(puffer, SR, FFT);
  assert.ok(b.bass < 10 / 255 && b.mitte < 10 / 255 && b.hoehe < 10 / 255);
  K.demoSpektrum(2.01, puffer, SR, FFT);
  assert.ok(K.baender(puffer, SR, FFT).mitte > 0.3);
});

test("gleichbleibend laut: kein Dauerknall", () => {
  const d = new K.Dynamik(); let knalle = 0;
  for (let i = 0; i < 60; i++) d.schritt(DT, { bass: 0, mitte: 0, hoehe: 0 });
  for (let i = 0; i < 600; i++) if (d.schritt(DT, { bass: 0.9, mitte: 0.9, hoehe: 0.9 }).knall) knalle++;
  assert.equal(knalle, 1);
});

test("Knall höchstens alle 1.5 s", () => {
  const d = new K.Dynamik(); let knalle = 0;
  for (let i = 0; i < 360; i++) {
    const an = (i * DT) % 0.5 < 0.25;
    if (d.schritt(DT, { bass: an ? 1 : 0, mitte: 0, hoehe: 0 }).knall) knalle++;
  }
  assert.ok(knalle >= 1 && knalle <= 5, "Knalle " + knalle);
});

test("Empfindlichkeit hebt an", () => {
  const lauf = (e) => {
    const d = new K.Dynamik(); let z;
    for (let i = 0; i < 30; i++) z = d.schritt(DT, { bass: 0.1, mitte: 0.1, hoehe: 0.1 }, e);
    return z.bass;
  };
  assert.ok(lauf(2) > lauf(1));
});

// --- Nachbesserung: Knall nur bei echtem Ausreißer ---
const rechteck = (d, sek, hoch, jeBild) => {
  let knalle = 0, spaete = 0;
  for (let i = 0; i < Math.round(sek / DT); i++) {
    const t = i * DT;
    let bass = (t % 0.5) < 0.1 ? hoch : 0;
    if (jeBild) bass = jeBild(t, bass);
    const z = d.schritt(DT, { bass, mitte: 0.3, hoehe: 0.2 });
    if (z.knall) { knalle++; if (t >= 4) spaete++; }
  }
  return { knalle, spaete };
};

test("Knall: regelmäßiger kräftiger Kick löst nach den ersten 4 s keinen Knall aus", () => {
  const { spaete } = rechteck(new K.Dynamik(), 30, 0.9);
  assert.equal(spaete, 0, "Kick nach 4 s als Knall: " + spaete);
});

test("Knall: Anstieg ≤ 0.35 ist nie ein Knall, auch aus der Stille", () => {
  const { knalle } = rechteck(new K.Dynamik(), 10, 0.3);
  assert.equal(knalle, 0);
});

test("Knall: Klatscher über dem Dreifachen der letzten Schläge ist ein Knall", () => {
  // leiser Kick (Fluss ≈ 0.26), bei 10.3 s ein Klatscher (Fluss ≈ 1)
  const d = new K.Dynamik();
  let knallZeit = -1;
  for (let i = 0; i < 12 / DT; i++) {
    const t = i * DT;
    let bass = (t % 0.5) < 0.1 ? 0.3 : 0;
    if (t >= 10.3 && t < 10.36) bass = 1;
    if (d.schritt(DT, { bass, mitte: 0.3, hoehe: 0.2 }).knall) knallZeit = t;
  }
  assert.ok(knallZeit >= 10.3 && knallZeit < 10.4, "Knall bei " + knallZeit);
});

test("Demo: alle 20 s ein Klatscher (alle Bänder 255), 60 s ergeben 2 bis 4 Knalle", () => {
  const puffer = new Uint8Array(BINS);
  let klatscher = 0, vorher = false;
  const d = new K.Dynamik();
  let knalle = 0;
  for (let i = 0; i < 60 / DT; i++) {
    K.demoSpektrum(i * DT, puffer, SR, FFT);
    const b = K.baender(puffer, SR, FFT);
    const voll = b.bass > 0.99 && b.mitte > 0.99 && b.hoehe > 0.99;
    if (voll && !vorher) klatscher++;
    vorher = voll;
    if (d.schritt(DT, b).knall) knalle++;
  }
  assert.ok(klatscher >= 2 && klatscher <= 3, "Klatscher " + klatscher);
  assert.ok(knalle >= 2 && knalle <= 4, "Knalle " + knalle);
});

// iPad Pro läuft mit 120 Bildern/s: ein Klatscher verteilt sich dort auf doppelt so viele Bilder.
function klatscher(dt) {
  const d = new K.Dynamik(); let knalle = 0;
  for (let t = 0; t < 3; t += dt) d.schritt(dt, { bass: 0.04, mitte: 0.04, hoehe: 0.04 });
  for (let t = 0; t < 0.04; t += dt) {          // linear auf voll in 40 ms
    const w = 0.04 + 0.96 * (t + dt) / 0.04;
    if (d.schritt(dt, { bass: w, mitte: w, hoehe: w }).knall) knalle++;
  }
  for (let t = 0; t < 0.3; t += dt) if (d.schritt(dt, { bass: 1, mitte: 1, hoehe: 1 }).knall) knalle++;
  return knalle;
}
test("Klatscher (40 ms Anstieg) ist ein Knall bei 60 und bei 120 Bildern/s", () => {
  assert.equal(klatscher(1 / 60), 1);
  assert.equal(klatscher(1 / 120), 1);
});
test("Demo bei 120 Bildern/s: 2 bis 4 Knalle in 60 s wie bei 60", () => {
  const d = new K.Dynamik(), aus = new Uint8Array(BINS); let knalle = 0;
  for (let t = 0; t < 60; t += 1 / 120) {
    K.demoSpektrum(t, aus, SR, FFT);
    if (d.schritt(1 / 120, K.baender(aus, SR, FFT)).knall) knalle++;
  }
  assert.ok(knalle >= 2 && knalle <= 4, "Knalle: " + knalle);
});

test("baender: 60 Hz zählt zu tief und bass, 200 Hz nur zu bass", () => {
  const a = K.baender(spektrum((hz) => (hz >= 45 && hz < 75 ? 255 : 0)), SR, FFT);
  assert.ok(a.tief > 0.3 && a.bass > 0.05, `tief ${a.tief} bass ${a.bass}`);
  const b = K.baender(spektrum((hz) => (hz >= 180 && hz < 220 ? 255 : 0)), SR, FFT);
  assert.ok(b.bass > 0.05 && b.tief === 0, `tief ${b.tief}`);
});

// Stöße in einem Band alle 0.5 s (50 ms lang); gibt Einsätze und das Minimum von tiefSchlag zwischen den Stößen zurück.
function stoesse(von, bis, sekunden) {
  const d = new K.Dynamik(), puffer = new Uint8Array(BINS);
  let einsaetze = 0, vorher = 0, zwischenMin = 1;
  for (let i = 0; i < sekunden * 60; i++) {
    const t = i * DT, an = (t % 0.5) < 0.05;
    for (let k = 0; k < BINS; k++) { const hz = k * SR / FFT; puffer[k] = hz >= von && hz < bis ? (an ? 255 : 10) : 0; }
    const z = d.schritt(DT, K.baender(puffer, SR, FFT));
    if (z.tiefSchlag === 1 && vorher !== 1) einsaetze++;
    vorher = z.tiefSchlag;
    if (t > 2 && (t % 0.5) > 0.4) zwischenMin = Math.min(zwischenMin, z.tiefSchlag);
  }
  return { einsaetze, zwischenMin };
}

test("tiefSchlag: 60-Hz-Stöße alle 0.5 s → je Stoß ein Einsatz", () => {
  const r = stoesse(45, 75, 6);
  assert.ok(r.einsaetze >= 11 && r.einsaetze <= 13, "einsätze " + r.einsaetze);
  assert.ok(r.zwischenMin < 0.3, "min " + r.zwischenMin);
});

test("tiefSchlag bleibt 0 bei reinem 200-Hz-Stoß", () => {
  const r = stoesse(180, 220, 6);
  assert.equal(r.einsaetze, 0);
});

test("bestehende Felder unverändert", () => {
  const a = new K.Dynamik(), b = new K.Dynamik(), puffer = new Uint8Array(BINS);
  const felder = ["pegel", "bass", "mitte", "hoehe", "schlag", "knall", "bpm"];
  for (let i = 0; i < 300; i++) {
    K.demoSpektrum(i * DT, puffer, SR, FFT);
    const roh = K.baender(puffer, SR, FFT);
    const za = a.schritt(DT, { bass: roh.bass, mitte: roh.mitte, hoehe: roh.hoehe, tief: roh.tief });
    const zb = b.schritt(DT, { bass: roh.bass, mitte: roh.mitte, hoehe: roh.hoehe, tief: 0 });
    for (const f of felder) assert.equal(za[f], zb[f], `${f} bei Bild ${i}`);
  }
});

test("Pegelregler: hebt bei leiser Musik an, bleibt in Stille stehen, senkt bei lauter Musik", () => {
  const { Pegelregler } = require("./klang.js");
  const r = new Pegelregler(1), dt = 1 / 60;
  for (let i = 0; i < 600; i++) r.schritt(dt, { bass: 0.04, mitte: 0.03 }, { schlag: i % 30 === 0 ? 1 : 0.5 });
  assert.ok(r.auto > 5, "leise Musik: auto " + r.auto);
  for (let i = 0; i < 150; i++) r.schritt(dt, { bass: 0.005, mitte: 0.005 }, { schlag: 0 });   // 2 s Nachlauf
  const vorher = r.auto;
  for (let i = 0; i < 600; i++) r.schritt(dt, { bass: 0.005, mitte: 0.005 }, { schlag: 0 });
  assert.ok(Math.abs(r.auto - vorher) < 1e-9, "Stille: auto bleibt " + r.auto);
  for (let i = 0; i < 120; i++) r.schritt(dt, { bass: 0.9, mitte: 0.5 }, { schlag: i % 30 === 0 ? 1 : 0.5 });
  assert.ok(r.auto < 1.2, "laute Musik: auto " + r.auto);
});

// --- Festival-Demo: Groove 120, Aufbau, Groove 140, Aufbau, Stille (88 s) ---
function festival(bis, jeBild) {
  const d = new K.Dynamik(), roh = new Uint8Array(BINS);
  let vor = 0;
  for (let i = 0; i < Math.round(bis * 60); i++) {
    const t = i * DT;
    const k = d.schritt(DT, K.baender(K.demoFestival(t, roh, SR, FFT), SR, FFT));
    jeBild(t, k, k.tiefSchlag > 0.99 && vor <= 0.99);
    vor = k.tiefSchlag;
  }
}

test("demoFestival: 120 BPM im ersten Groove, 140 im zweiten, Aufbau ohne tiefe Einsätze, nie ein Knall, am Ende Stille", () => {
  let bpm20 = 0, bpm58 = 0, stille86 = 0, knalle = 0, tiefImAufbau = 0, tiefImGroove = 0;
  festival(88, (t, k, tief) => {
    if (Math.abs(t - 20) < DT / 2) bpm20 = k.bpm;
    if (Math.abs(t - 58) < DT / 2) bpm58 = k.bpm;
    if (Math.abs(t - 86) < DT / 2) stille86 = k.stille;
    if (k.knall) knalle++;
    if (tief && ((t >= 26 && t < 40) || (t >= 66 && t < 80))) tiefImAufbau++;
    if (tief && t >= 8 && t < 24) tiefImGroove++;
  });
  assert.ok(Math.abs(bpm20 - 120) <= 3, "bpm bei 20 s: " + bpm20);
  assert.ok(Math.abs(bpm58 - 140) <= 3, "bpm bei 58 s: " + bpm58);
  assert.equal(tiefImAufbau, 0);
  assert.ok(tiefImGroove >= 28, "tiefe Einsätze im Groove (8…24 s): " + tiefImGroove);
  assert.equal(knalle, 0);
  assert.ok(stille86 > 4, "stille bei 86 s: " + stille86);
});

test("demoFestival: im Aufbau klingt es (keine Stille), der Zyklus wiederholt sich nach 88 s", () => {
  festival(40, (t, k) => { if (t > 25) assert.ok(k.stille < 0.5, "Stille im Aufbau bei " + t); });
  const a = new Uint8Array(BINS), b = new Uint8Array(BINS);
  K.demoFestival(10.2, a, SR, FFT); K.demoFestival(98.2, b, SR, FFT);
  assert.deepEqual(Array.from(a), Array.from(b));
});
