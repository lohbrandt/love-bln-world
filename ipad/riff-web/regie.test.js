// Tests für regie.js (liest den Ablauf eines Tracks: Groove, Aufbau, Rückkehr, Stille; Sammeln und Auseinanderstieben).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const K = require("./klang.js");
const { Regie, sammelpunkt, lenke } = require("./regie.js");
const { Bewegung } = require("./bewegung.js");
const { weltPanorama } = require("./welt.js");
const { festerZufall } = require("./testzufall.js");
const test = (name, fn) => test0(name, (...a) => { festerZufall(3); return fn(...a); });

const SR = 48000, FFT = 2048, DT = 1 / 60;

// Festival-Demo durch Dynamik und Regie
function demo(bis, jeBild) {
  const d = new K.Dynamik(), r = new Regie(), roh = new Uint8Array(FFT / 2), takt = { taktAn: false, schlaege: 0, bpm: 0, xMax: 9.3 };
  for (let i = 0; i < Math.round(bis * 60); i++) {
    const t = i * DT;
    const k = d.schritt(DT, K.baender(K.demoFestival(t, roh, SR, FFT), SR, FFT));
    takt.bpm = k.bpm; takt.taktAn = k.bpm > 0;
    jeBild(t, r.schritt(DT, k, takt), r);
  }
}
// Von Hand gebauter Klang: Kick (tiefSchlag 1 für ein Bild) im Abstand `abstand`, solange kick(t) wahr ist
function lauf(r, von, bis, opt, jeBild) {
  const k = { tiefSchlag: 0, stille: 0, bpm: 0 }, takt = { taktAn: false, schlaege: 0, bpm: 0, xMax: 9.3 };
  for (let i = Math.round(von * 60); i < Math.round(bis * 60); i++) {
    const t = i * DT, schlag = Math.floor(t / opt.abstand);
    const aufSchlag = t - schlag * opt.abstand < DT - 1e-9;
    k.tiefSchlag = aufSchlag && opt.kick(t, schlag) ? 1 : k.tiefSchlag * Math.exp(-4 * DT);
    k.stille = opt.stille ? opt.stille(t) : 0;
    takt.bpm = k.bpm = opt.bpm ? opt.bpm(t) : 0;
    takt.taktAn = !!opt.taktAn; takt.schlaege = opt.taktAn ? schlag + 1 : 0;
    const z = r.schritt(DT, k, takt);
    if (jeBild) jeBild(t, z);
  }
}

test("Festival-Demo: Groove, Aufbau nach zwei Takten ohne Kick, Rückkehr mit Blitz, schnell, Stille", () => {
  let aufbauAb = -1, rueck = [], wild48 = -1, schnell20 = null, schnell48 = null, abschnitt20 = "", stilleAb = -1, sp319 = -1, sp399 = -1, wildBeiRueck = -1, blitzBeiRueck = -1;
  demo(88, (t, z) => {
    if (Math.abs(t - 20) < DT / 2) { abschnitt20 = z.abschnitt; schnell20 = z.schnell; }
    if (aufbauAb < 0 && z.abschnitt === "aufbau") aufbauAb = t;
    if (z.rueckkehr && t < 60) { rueck.push(t); wildBeiRueck = z.wild; blitzBeiRueck = z.blitz; }
    if (Math.abs(t - 48.5) < DT / 2) wild48 = z.wild;
    if (Math.abs(t - 48) < DT / 2) schnell48 = z.schnell;
    if (stilleAb < 0 && z.abschnitt === "stille") stilleAb = t;
    if (Math.abs(t - 31.9) < DT / 2) sp319 = z.spannung;
    if (Math.abs(t - 39.9) < DT / 2) sp399 = z.spannung;
  });
  assert.equal(abschnitt20, "groove"); assert.equal(schnell20, false);
  assert.ok(aufbauAb >= 26 && aufbauAb <= 28.6, "Aufbau ab " + aufbauAb);
  assert.equal(rueck.length, 1, "Rückkehr: " + rueck);
  assert.ok(rueck[0] >= 40 && rueck[0] <= 40.3, "Rückkehr bei " + rueck[0]);
  assert.equal(wildBeiRueck, 1); assert.equal(blitzBeiRueck, 1);
  assert.equal(wild48, 0);
  assert.equal(schnell48, true);
  assert.ok(stilleAb >= 84 && stilleAb <= 85, "Stille ab " + stilleAb);
  assert.ok(sp319 >= 0.4 && sp319 <= 0.8, "Spannung bei 31.9: " + sp319);
  assert.equal(sp399, 1);
});

test("Festival-Demo: auch der zweite Aufbau endet mit keiner Rückkehr in die Stille hinein", () => {
  let aufbau2 = false, rueck = 0;
  demo(88, (t, z) => { if (t > 66 && z.abschnitt === "aufbau") aufbau2 = true; if (t > 60 && z.rueckkehr) rueck++; });
  assert.ok(aufbau2, "kein zweiter Aufbau");
  assert.equal(rueck, 0);
});

test("Aufbau ohne Ende: höchstens 32 s, danach Groove, nie eine Rückkehr", () => {
  const r = new Regie();
  let aufbau = 0, rueck = 0, letzter = "";
  lauf(r, 0, 10, { abstand: 0.5, kick: () => true, bpm: () => 120 });
  lauf(r, 10, 70, { abstand: 0.5, kick: () => false, bpm: () => 120 }, (t, z) => {
    if (z.abschnitt === "aufbau") aufbau += DT;
    if (z.rueckkehr) rueck++;
    letzter = z.abschnitt;
  });
  assert.ok(aufbau > 30 && aufbau <= 32 + 2 * DT, "Aufbau " + aufbau + " s");
  assert.equal(letzter, "groove"); assert.equal(rueck, 0);
});

test("ohne Takt: keine Welle, Groove, alle Zahlen endlich", () => {
  const r = new Regie();
  lauf(r, 0, 20, { abstand: 0.5, kick: () => true }, (t, z) => {
    assert.ok(Number.isNaN(z.welleX));
    assert.equal(z.abschnitt, "groove");
    for (const n of ["spannung", "wild", "blitz"]) assert.ok(Number.isFinite(z[n]), n);
  });
});

test("BPM zittert um 125: schnell wechselt höchstens einmal", () => {
  const r = new Regie();
  let wechsel = 0, vor = r.z.schnell;
  lauf(r, 0, 30, { abstand: 0.5, kick: () => true, bpm: (t) => (Math.floor(t) % 2 ? 126 : 124) }, (t, z) => { if (z.schnell !== vor) { wechsel++; vor = z.schnell; } });
  assert.ok(wechsel <= 1, wechsel + " Wechsel");
  lauf(r, 30, 32, { abstand: 0.5, kick: () => true, bpm: () => 128 });
  assert.equal(r.z.schnell, true);
  lauf(r, 32, 34, { abstand: 0.5, kick: () => true, bpm: () => 123 });
  assert.equal(r.z.schnell, true, "fällt erst bei 122");
  lauf(r, 34, 36, { abstand: 0.5, kick: () => true, bpm: () => 122 });
  assert.equal(r.z.schnell, false);
});

test("leiser Anfang ohne je einen Kick: nie Aufbau", () => {
  const r = new Regie();
  lauf(r, 0, 30, { abstand: 0.5, kick: () => false, bpm: () => 0 }, (t, z) => assert.equal(z.abschnitt, "groove"));
});

test("ein ausgelassener Takt (4 Schläge ohne Kick bei 120 BPM): kein Aufbau", () => {
  const r = new Regie();
  lauf(r, 0, 30, { abstand: 0.5, bpm: () => 120, kick: (t, s) => !(s >= 20 && s < 24) }, (t, z) => assert.equal(z.abschnitt, "groove", "bei " + t));
});

test("kurzer Aufbau unter 2 s zählt nicht als Rückkehr; Stille schlägt alles", () => {
  const r = new Regie();
  let rueck = 0;
  lauf(r, 0, 10, { abstand: 0.5, kick: () => true, bpm: () => 120 });
  lauf(r, 10, 15, { abstand: 0.5, kick: () => false, bpm: () => 120 });       // Aufbau ab 14 s
  assert.equal(r.z.abschnitt, "aufbau");
  lauf(r, 15, 16, { abstand: 0.5, kick: () => true, bpm: () => 120 }, (t, z) => { if (z.rueckkehr) rueck++; });
  assert.equal(rueck, 0); assert.equal(r.z.abschnitt, "groove");
  lauf(r, 16, 22, { abstand: 0.5, kick: () => false, bpm: () => 120, stille: (t) => t - 16 });
  assert.equal(r.z.abschnitt, "stille"); assert.equal(r.z.spannung, 0);
});

test("Welle: im Groove mit Takt alle 32 Schläge, läuft in 8 Schlägen von −xMax nach +xMax", () => {
  const r = new Regie();
  const starts = [], enden = [];
  let vor = NaN, monoton = true;
  lauf(r, 0, 40, { abstand: 0.5, kick: () => true, bpm: () => 120, taktAn: true }, (t, z) => {
    const x = z.welleX;
    if (!Number.isNaN(x)) {
      assert.ok(x >= -9.3 - 1e-9 && x <= 9.3 + 1e-9);
      if (Number.isNaN(vor)) { starts.push(t); assert.ok(x < -9.3 + 0.2, "beginnt bei " + x); }
      else if (x < vor) monoton = false;
    } else if (!Number.isNaN(vor)) { enden.push(t); assert.ok(vor > 9.3 - 0.2, "endet bei " + vor); }
    vor = x;
  });
  assert.ok(monoton);
  assert.equal(starts.length, 3, "Starts " + starts);
  assert.ok(Math.abs(starts[1] - starts[0] - 16) < 0.05 && Math.abs(starts[2] - starts[1] - 16) < 0.05);
  assert.ok(Math.abs(enden[0] - starts[0] - 4) <= 0.1, "Dauer " + (enden[0] - starts[0]));
});

test("sammelpunkt: Mitte des Monitors, in dem x liegt; außerhalb der nächste", () => {
  const m = [{ x0: -9.3, x1: -2 }, { x0: -2, x1: 3.5 }, { x0: 3.5, x1: 9.3 }];
  const aus = { x: 0, y: 0, z: 0 };
  assert.equal(sammelpunkt(-5, m, aus), aus);
  assert.ok(Math.abs(aus.x + 5.65) < 1e-9); assert.equal(aus.y, 1.5); assert.equal(aus.z, 0.5);
  assert.ok(Math.abs(sammelpunkt(20, m, aus).x - 6.4) < 1e-9);
  assert.ok(Math.abs(sammelpunkt(-40, m, aus).x + 5.65) < 1e-9);
  assert.ok(Math.abs(sammelpunkt(0, m, aus).x - 0.75) < 1e-9);
  assert.equal(sammelpunkt(3, [], aus).x, 0, "ohne Monitore: die Mitte der Welt");
});

test("lenke: im Aufbau zieht es das Tier zum Punkt, bei der Rückkehr stiebt es davon", () => {
  const bew = new Bewegung(weltPanorama(777, 103));
  const id = bew.neuesTier({ x: 3, y: 1.2, z: 0, maxTempo: 1.6, maxKraft: 4, wander: { radius: 0.5 } });
  bew.gewicht(id, "welt", 1, 0.1); bew.gewicht(id, "wander", 0.3, 0.1);
  const punkt = { x: 5.65, y: 1.5, z: 0.5 }, z = { abschnitt: "aufbau", spannung: 0, rueckkehr: false };
  const fern = () => { const l = bew.lage(id); return Math.hypot(l.x - punkt.x, l.y - punkt.y, l.z - punkt.z); };
  for (let i = 0; i < 8 * 60; i++) {
    z.spannung = Math.min(1, i / 480);
    assert.equal(lenke(bew, id, z, punkt), true);
    bew.schritt(DT);
  }
  assert.ok(fern() <= 0.8, "nach 8 s Aufbau " + fern().toFixed(2) + " vom Punkt");
  z.abschnitt = "groove"; z.rueckkehr = true; z.spannung = 0;
  assert.equal(lenke(bew, id, z, punkt), false);
  z.rueckkehr = false;
  for (let i = 0; i < 60; i++) { assert.equal(lenke(bew, id, z, punkt), false); bew.schritt(DT); }
  assert.ok(fern() >= 1.5, "1 s nach der Rückkehr " + fern().toFixed(2) + " vom Punkt");
});

test("schritt gibt immer dasselbe Objekt zurück (regie.z)", () => {
  const r = new Regie(), k = { tiefSchlag: 0, stille: 0, bpm: 0 }, takt = { taktAn: false, schlaege: 0, bpm: 0, xMax: 6 };
  assert.equal(r.schritt(DT, k, takt), r.z);
  assert.equal(r.schritt(NaN, {}, {}), r.z);
  assert.equal(r.z.abschnitt, "groove");
  for (const n of ["spannung", "wild", "blitz"]) assert.ok(Number.isFinite(r.z[n]), n);
});
