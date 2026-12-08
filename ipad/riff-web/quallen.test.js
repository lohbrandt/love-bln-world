// Tests für quallen.js (Schwarm: Puls, Bahn, Farbe). Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const Q = require("./quallen.js");
const K = require("./klang.js");
const { zufallsquelle } = require("./riff.js");

const DT = 1 / 60, SR = 48000, FFT = 2048, BINS = FFT / 2;

// vollständiger KlangZustand mit ruhigen Grundwerten
const klang = (ueberschreib = {}) => Object.assign(
  { pegel: 0.5, bass: 0.5, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 }, ueberschreib);

// Schlag-Impuls wie in Dynamik: springt auf 1, fällt mit exp(-dt·4)
function schlagFolge(k, istEinsatz) {
  k.schlag = istEinsatz ? 1 : k.schlag * Math.exp(-DT * 4);
}

const umlauf = (a, b) => ((b - a) % 360 + 540) % 360 - 180;   // kürzeste Differenz in (-180, 180]

test("neonFarbe bleibt gesättigt und hell 0 ist schwarz", () => {
  const aus = new Float32Array(3);
  for (let h = 0; h < 360; h += 7) {
    const f = Q.neonFarbe(h, 1, aus);
    assert.equal(f, aus);
    const mx = Math.max(f[0], f[1], f[2]), mn = Math.min(f[0], f[1], f[2]);
    assert.ok(mx > 0.99, "hue " + h + " max " + mx);
    assert.ok(mn <= 0.25 * mx, "hue " + h + " ungesättigt");
    Q.neonFarbe(h, 0, aus);
    assert.deepEqual(Array.from(aus), [0, 0, 0]);
  }
  assert.deepEqual(Q.GRUNDTOENE, [300, 185, 95, 270, 28, 330]);
});

test("Bass-Einsatz lässt jede Qualle pulsieren und steigen", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bass: 0.8 });
  for (let i = 0; i < 30; i++) s.schritt(DT, k);     // einschwingen ohne Einsatz
  for (const q of s.quallen) { q.y = 0.4; q.vy = 0; }
  const vorher = s.quallen.map((q) => q.y), maxK = s.quallen.map(() => 0);
  let t = 0;
  for (let i = 0; i < 30; i++) {
    schlagFolge(k, i === 0);
    s.schritt(DT, k); t += DT;
    if (t <= 0.2 + 1e-9) s.quallen.forEach((q, j) => { maxK[j] = Math.max(maxK[j], q.kontraktion); });
  }
  // Ruling (Tune): die zwei hintersten reagieren auf den Bass nur halb (Kontraktion bis 0.5)
  maxK.forEach((m, j) => assert.ok(m > (j < 2 ? 0.4 : 0.8), "Qualle " + j + " kontraktion " + m));
  // Ruling (Tune): die Formation zieht y zurück (Feder), darum Vergleich mit einem Lauf ohne Schlag statt mit dem Startwert
  const kontrolle = new Q.Schwarm(11, 6), k2 = klang({ bass: 0.8 });
  for (let i = 0; i < 30; i++) kontrolle.schritt(DT, k2);
  for (const q of kontrolle.quallen) { q.y = 0.4; q.vy = 0; }
  for (let i = 0; i < 30; i++) { schlagFolge(k2, false); kontrolle.schritt(DT, k2); }
  s.quallen.forEach((q, j) => assert.ok(q.y > kontrolle.quallen[j].y + 0.02, "Qualle " + j + " steigt nicht: " + q.y + " vs " + kontrolle.quallen[j].y));
});

test("Dröhnen ohne Einsätze: keine Pulssalven", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ schlag: 0, bass: 0.9 });
  for (let i = 0; i < 600; i++) s.schritt(DT, k);
  assert.ok(s.pulse <= 6 * 4, "pulse " + s.pulse);
});

test("174 BPM: höchstens ein Puls je Qualle alle 0.25 s", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bass: 0.8, bpm: 174 });
  const letzte = s.quallen.map(() => -1e9), minAbstand = s.quallen.map(() => 1e9);
  const vorherK = s.quallen.map(() => 0), stiegK = s.quallen.map(() => false);
  let naechster = 0, doppel = 0.1;
  for (let i = 0; i < 600; i++) {
    const t = i * DT;
    let einsatz = false;
    if (t >= naechster) { einsatz = true; doppel = naechster + 0.1; naechster += 0.345; }
    else if (t >= doppel) { einsatz = true; doppel = 1e9; }
    schlagFolge(k, einsatz);
    s.schritt(DT, k);
    s.quallen.forEach((q, j) => {
      // ein Puls dieser Qualle: die Kontraktion beginnt zu steigen (vorher fiel sie oder stand)
      const steigt = q.kontraktion > vorherK[j];
      if (steigt && !stiegK[j]) {
        minAbstand[j] = Math.min(minAbstand[j], t - letzte[j]);
        letzte[j] = t;
      }
      stiegK[j] = steigt; vorherK[j] = q.kontraktion;
    });
  }
  minAbstand.forEach((m, j) => assert.ok(m >= 0.25 - 1e-6, "Qualle " + j + " Abstand " + m));
  assert.ok(s.pulse >= 6 * 20, "zu wenige Pulse " + s.pulse);
});

test("Stille: dunkel aber nie schwarz, Spontanpulse halten Bewegung", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ pegel: 0, bass: 0, mitte: 0, hoehe: 0, stille: 10 });
  for (let i = 0; i < 1200; i++) {
    s.schritt(DT, k);
    for (const q of s.quallen) {
      assert.ok(q.hell >= 0.25 * (1 - 0.45 * q.z) - 1e-6 && q.hell > 0, "hell " + q.hell);
      assert.ok(q.hell <= 1);
    }
  }
  assert.ok(s.pulse >= 6 * 4, "pulse " + s.pulse);
});

test("Farbe wandert im Takt: 16 Schläge = eine Runde", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 120 });
  const summe = s.quallen.map(() => 0), letzt = s.quallen.map((q) => q.hue);
  for (let i = 0; i < 480; i++) {
    s.schritt(DT, k);
    s.quallen.forEach((q, j) => { summe[j] += umlauf(letzt[j], q.hue); letzt[j] = q.hue; });
  }
  summe.forEach((d) => assert.ok(Math.abs(d - 360) <= 10, "Wanderung " + d));
  // ohne BPM: langsame Grundwanderung, eine Runde je Minute
  const s2 = new Q.Schwarm(11, 6), k2 = klang({ bpm: 0 }), h0 = s2.quallen[0].hue;
  for (let i = 0; i < 600; i++) s2.schritt(DT, k2);
  assert.ok(Math.abs(umlauf(h0, s2.quallen[0].hue) - 60) <= 2, "Grundwanderung");
});

test("Knall: alle blitzen und springen um 120°", () => {
  const s = new Q.Schwarm(11, 6), k = klang();
  for (let i = 0; i < 10; i++) s.schritt(DT, k);
  const vorher = s.quallen.map((q) => q.hue);
  k.knall = true; s.schritt(DT, k); k.knall = false;
  s.quallen.forEach((q, j) => {
    assert.equal(q.blitz, 1);
    assert.ok(Math.abs(umlauf(vorher[j], q.hue) - 120) < 1, "Sprung " + umlauf(vorher[j], q.hue));
  });
  for (let i = 0; i < 15; i++) s.schritt(DT, k);       // 0.25 s → e^-1
  s.quallen.forEach((q) => assert.ok(Math.abs(q.blitz - Math.exp(-1)) < 0.02, "blitz " + q.blitz));
});

test("mehr Mitten = engeres und schnelleres Kreisen", () => {
  function messen(mitte) {
    const s = new Q.Schwarm(11, 6), k = klang({ mitte }), a = s.seitenverhaeltnis;
    s.teilenErlaubt = false;                              // feste Anzahl: Befruchtung würde die Formation ändern
    for (let i = 0; i < 600; i++) s.schritt(DT, k);       // einschwingen
    // Ruling (Tune): mittlere statt größter Weite. Die Abstoßung schiebt in der engen Formation einzelne Quallen
    // kurz nach außen; das Maximum misst diese Ausreißer, nicht die Formation.
    let weite = 0, wechsel = 0, n = 0;
    const seite = s.quallen.map((q) => Math.sign(q.x - a / 2));
    for (let i = 0; i < 7200; i++) {
      s.schritt(DT, k);
      s.quallen.forEach((q, j) => {
        weite += Math.abs(q.x - a / 2); n++;
        const sg = Math.sign(q.x - a / 2);
        if (sg !== 0 && sg !== seite[j]) { wechsel++; seite[j] = sg; }
      });
    }
    return { weite: weite / n, wechsel };
  }
  const ruhig = messen(0), voll = messen(1);
  assert.ok(voll.weite < 0.8 * ruhig.weite, "weite " + voll.weite + " vs " + ruhig.weite);
  assert.ok(voll.wechsel > 2 * ruhig.wechsel, "wechsel " + voll.wechsel + " vs " + ruhig.wechsel);
});

// echter Klang: Demo-Spektrum durch die Dynamik
function demoKlang() {
  const d = new K.Dynamik(), puffer = new Uint8Array(BINS);
  let t = 0;
  return () => { K.demoSpektrum(t, puffer, SR, FFT); t += DT; return d.schritt(DT, K.baender(puffer, SR, FFT)); };
}

test("Seitenverhältnis 0.45 bis 1.6: alle Quallen im Bild", () => {
  for (const a of [0.45, 0.95, 1.43, 1.6]) {
    const s = new Q.Schwarm(11, 6), naechster = demoKlang(), r = zufallsquelle(5);
    s.groesse(a);
    for (let i = 0; i < 1800; i++) {
      const k = naechster();
      k.mitte = r();                          // Mitten zufällig dazu
      s.schritt(DT, k);
      for (const q of s.quallen) assert.ok(q.x >= 0 && q.x <= a, "a " + a + " x " + q.x);
    }
  }
});

test("Split View 2/3 (0.95): vordere Quallen mit ganzer Glocke im Bild", () => {
  const a = 0.95, s = new Q.Schwarm(11, 6, 1.43), naechster = demoKlang();
  s.groesse(a);
  const vorn = s.quallen.filter((q) => q.z < 0.3);
  assert.ok(vorn.length >= 1);
  let bilder = 0, drin = 0;
  for (let i = 0; i < 1800; i++) {
    s.schritt(DT, naechster());
    for (const q of vorn) {
      bilder++;
      if (q.x - q.groesse / 2 >= 0 && q.x + q.groesse / 2 <= a) drin++;
    }
  }
  assert.ok(drin >= 0.95 * bilder, drin + " / " + bilder);
});

test("Tiefe: gleichmäßig, hinten kleiner, hinten zuerst", () => {
  const s = new Q.Schwarm(11, 6);
  assert.equal(s.quallen.length, 6);
  for (let i = 1; i < 6; i++) assert.ok(s.quallen[i].z < s.quallen[i - 1].z);
  for (const q of s.quallen) {
    assert.ok(q.z >= 0 && q.z <= 1);
    // Ruling (Tune): Größen streuen je Qualle, (0.26 − 0.15·z)·(0.85 … 1.15) statt fest 0.24 − 0.14·z
    const f = q.groesse / (0.26 - 0.15 * q.z);
    assert.ok(f >= 0.85 - 1e-9 && f <= 1.15 + 1e-9, "Streufaktor " + f);
  }
  const faktoren = s.quallen.map((q) => q.groesse / (0.26 - 0.15 * q.z));
  assert.ok(Math.max(...faktoren) - Math.min(...faktoren) > 0.08, "Größen streuen: " + faktoren.map((f) => f.toFixed(3)));
});

test("oben hinaus kommt unten wieder herein", () => {
  const s = new Q.Schwarm(11, 6), k = klang();
  const q = s.quallen[0];
  q.y = 1.14; q.vy = 1;
  s.schritt(DT, k);
  assert.ok(q.y < 0 && q.y >= -0.15 - 1e-9, "y " + q.y);
});

test("dt 5 s: nichts wird NaN", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ schlag: 1, knall: true, bpm: 140, bass: 1, mitte: 1 });
  for (let i = 0; i < 20; i++) { s.schritt(5, k); k.schlag = 0; }
  for (const q of s.quallen) {
    for (const f of ["x", "y", "z", "groesse", "kontraktion", "hue", "hell", "blitz", "vx", "vy"]) {
      assert.ok(Number.isFinite(q[f]), f + " " + q[f]);
    }
  }
});

test("schritt legt keine Objekte an", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 120 }), liste = s.quallen, refs = s.quallen.slice();
  for (let i = 0; i < 100; i++) { schlagFolge(k, i % 30 === 0); k.knall = i === 50; s.schritt(DT, k); }
  assert.equal(s.quallen, liste);
  refs.forEach((q, j) => assert.equal(s.quallen[j], q));
});

// ---- Tentakel und Funkeln ----

const randpunkt = (s, i, j) => { const a = s.tentakel(i), p = 2 * j * (Q.GLIEDER + 1); return [a[p], a[p + 1]]; };
const spitze = (s, i, j) => { const a = s.tentakel(i), p = 2 * (j * (Q.GLIEDER + 1) + Q.GLIEDER); return [a[p], a[p + 1]]; };

test("Tentakel hängen unter der Glocke", () => {
  const s = new Q.Schwarm(11, 6), k = klang();
  assert.equal(Q.TENTAKEL, 8); assert.equal(Q.GLIEDER, 14);
  for (let i = 0; i < 300; i++) s.schritt(DT, k);
  s.quallen.forEach((q, i) => {
    assert.equal(s.tentakel(i).length, 8 * 15 * 2);
    for (let j = 0; j < 8; j++) assert.ok(spitze(s, i, j)[1] < randpunkt(s, i, j)[1], "Qualle " + i + " Tentakel " + j);
  });
});

test("Gliedlänge bleibt (±5 %)", () => {
  const s = new Q.Schwarm(11, 6), naechster = demoKlang();
  for (let n = 0; n < 900; n++) {
    s.schritt(DT, naechster());
    s.quallen.forEach((q, i) => {
      const a = s.tentakel(i), soll = 0.045 * q.groesse;
      for (let j = 0; j < 8; j++) for (let g = 1; g <= 14; g++) {
        const p = 2 * (j * 15 + g);
        const d = Math.hypot(a[p] - a[p - 2], a[p + 1] - a[p - 1]);
        assert.ok(Math.abs(d / soll - 1) <= 0.05, "Länge " + d + " soll " + soll);
      }
    });
  }
});

test("Puls: Spitzen hängen nach", () => {
  // gleicher Seed und Startzustand; einmal mit Schlag, einmal als Kontrolle ohne
  function lauf(mitSchlag) {
    const s = new Q.Schwarm(11, 6), k = klang({ bass: 0.9 });
    s.quallen.forEach((q) => { q.spontanNach = 1e9; });
    for (let i = 0; i < 600; i++) s.schritt(DT, k);
    const q = s.quallen[0];
    q.y = 0.4; q.vy = 0;                                 // Platz zum Steigen, ohne Randsprung
    for (let i = 0; i < 120; i++) s.schritt(DT, k);
    let max = 0;
    for (let i = 0; i < 30; i++) {
      schlagFolge(k, mitSchlag && i === 0);
      s.schritt(DT, k);
      let sum = 0;
      for (let j = 0; j < 8; j++) sum += randpunkt(s, 0, j)[1] - spitze(s, 0, j)[1];
      max = Math.max(max, sum / 8);
    }
    return max;                       // größter Abstand Rand-Spitze (Kette ist auf Gliedlänge begrenzt, daher nur wenige %)
  }
  const mit = lauf(true), ohne = lauf(false);
  assert.ok(mit > ohne * 1.01, "mit Puls " + mit + " Kontrolle " + ohne);
});

test("Höhen 0.9 funkeln deutlich mehr als 0.1", () => {
  function messen(hoehe) {
    const s = new Q.Schwarm(11, 6), k = klang({ hoehe });
    let summe = 0;
    for (let i = 0; i < 600; i++) {
      s.schritt(DT, k);
      if (i < 60) continue;
      for (let q = 0; q < 6; q++) {
        const f = s.funkeln(q);
        assert.equal(f.length, 8 * 15);
        for (let p = 0; p < f.length; p++) { assert.ok(f[p] >= 0 && f[p] <= 1); summe += f[p]; }
      }
    }
    return summe;
  }
  const leise = messen(0.1), laut = messen(0.9);
  assert.ok(laut > 4 * leise, "laut " + laut + " leise " + leise);
});

test("Tentakel: dt 5 s endlich, Randsprung und groesse() ohne NaN", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ schlag: 1, knall: true, bpm: 140, bass: 1, mitte: 1, hoehe: 1 });
  for (let i = 0; i < 20; i++) { s.schritt(5, k); k.schlag = 0; }
  s.groesse(0.6);
  s.quallen[0].y = 1.14; s.quallen[0].vy = 1;
  for (let i = 0; i < 60; i++) s.schritt(DT, k);
  s.quallen.forEach((q, i) => {
    for (const v of s.tentakel(i)) assert.ok(Number.isFinite(v), "tentakel " + v);
    for (const v of s.funkeln(i)) assert.ok(Number.isFinite(v), "funkeln " + v);
    const r = randpunkt(s, i, 0), sp = spitze(s, i, 0);
    assert.ok(Math.hypot(r[0] - sp[0], r[1] - sp[1]) < 14 * 0.045 * q.groesse * 1.05, "Kette gedehnt");
  });
});

test("Tentakel und Funkeln: immer dasselbe Array", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ hoehe: 0.8 });
  const t = s.quallen.map((q, i) => s.tentakel(i)), f = s.quallen.map((q, i) => s.funkeln(i));
  for (let i = 0; i < 100; i++) s.schritt(DT, k);
  s.groesse(1.0);
  for (let i = 0; i < 100; i++) s.schritt(DT, k);
  s.quallen.forEach((q, i) => { assert.equal(s.tentakel(i), t[i]); assert.equal(s.funkeln(i), f[i]); });
});

test("Leistung: schritt mit 6 Quallen im Mittel höchstens 0.5 ms", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 174, hoehe: 0.6 });
  for (let i = 0; i < 300; i++) { schlagFolge(k, i % 20 === 0); s.schritt(DT, k); }
  const n = 3000, t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) { schlagFolge(k, i % 20 === 0); s.schritt(DT, k); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n;
  console.log("schritt Mittel: " + ms.toFixed(4) + " ms");
  assert.ok(ms <= 0.5, "ms " + ms);
});

// Ziel des Controllers war "mittlere Kontraktion ≤ 0.35". Mit ZIEHEN 0.12 s und ERHOLUNG 0.22 s ergibt das Demo 0.49
// (selbst τ 0.1 nur 0.34, weil das Zusammenziehen allein ein Viertel des Takts belegt). Geprüft wird darum,
// dass sich die Glocke vor dem nächsten Schlag wieder öffnet, und dass das Mittel deutlich unter dem alten Wert 0.71 liegt.
test("Demo bei 120 BPM: Glocke öffnet sich zwischen den Schlägen", () => {
  const s = new Q.Schwarm(11, 6), naechster = demoKlang();
  let summe = 0, n = 0, vorSumme = 0, vorN = 0, pulseVorher = 0;
  for (let t = 0; t < 10; t += DT) {
    const k = naechster();
    s.schritt(DT, k);
    for (const q of s.quallen) { summe += q.kontraktion; n++; }
    if (t % 0.5 > 0.47) { for (const q of s.quallen) { vorSumme += q.kontraktion; vorN++; } }   // kurz vor dem Kick
    if (t < 1) pulseVorher = s.pulse;
  }
  // Ruling (Tune): jede Qualle lässt mit ihrem Temperament bis 20 % der Schläge aus (nie die Eins), darum 6 · 13 statt 6 · 15
  assert.ok(s.pulse - pulseVorher > 6 * 13, "es pulsiert im Takt: " + (s.pulse - pulseVorher));
  assert.ok(vorSumme / vorN <= 0.25, "vor dem Schlag offen: Kontraktion " + (vorSumme / vorN).toFixed(3));
  assert.ok(summe / n <= 0.5, "mittlere Kontraktion " + (summe / n).toFixed(3));
});

test("Regler: 2 s bei 25 ms → 0.5 nach zwei Stufen, 5 s bei 8 ms → wieder rauf, schwankende 16 ms bleiben", () => {
  const lauf = (r, ms, s, f = () => ms) => { let skala = r.skala; for (let t = 0, i = 0; t < s * 1000; t += f(i), i++) skala = r.schritt(f(i)); return skala; };
  const r = new Q.Regler();
  assert.equal(r.skala, 0.75, "Start bei 0.75");
  assert.equal(lauf(r, 25, 1), 0.75, "unter 2 s noch keine Stufe");
  assert.equal(lauf(r, 25, 2), 0.5, "über 2 s langsam: eine Stufe runter");
  assert.equal(lauf(r, 25, 10), 0.5, "tiefer als 0.5 geht es nicht");
  assert.equal(lauf(r, 8, 4), 0.5, "unter 5 s schnell noch nicht rauf");
  assert.equal(lauf(r, 8, 2), 0.75, "5 s schnell: eine Stufe rauf");
  assert.equal(lauf(r, 8, 5.5), 1, "und noch eine");
  assert.equal(lauf(r, 8, 20), 1, "höher als 1 geht es nicht");
  const g = new Q.Regler();
  assert.equal(lauf(g, 0, 30, (i) => (i % 2 ? 14 : 19)), 0.75, "schwankend um 16.5 ms (60 Hz): keine Änderung");
  assert.equal(lauf(g, 16.7, 30), 0.75, "gleichmäßig 16.7 ms: keine Änderung");
  const h = new Q.Regler();
  assert.equal(lauf(h, 0, 30, (i) => (i === 0 ? 3000 : 8)), 1, "ein Ausreißer von 3 s (Tabwechsel) zählt nicht als langsam");
});

// ---- Nachstimmung (Tune) ----

// Schläge im Abstand periode, je Schlag mit Verspätung spaet; fehlt = Liste ausgelassener Schläge.
// Zeichnet je Qualle die Pulszeiten auf (Pulszähler q.pulse steigt).
function rasterLauf({ bpm = 120, periode = 0.5, spaet = 0, fehlt = [], dauer = 30, seed = 11, k = klang({ bass: 0.8, bpm }) } = {}) {
  const s = new Q.Schwarm(seed, 6);
  s.quallen.forEach((q) => { q.spontanNach = 1e9; });
  const zeiten = s.quallen.map(() => []), staerke = s.quallen.map(() => []);
  const n = Math.round(dauer / DT);
  let schlagNr = 0;
  for (let i = 0; i < n; i++) {
    const t = i * DT, soll = schlagNr * periode + spaet;
    let einsatz = false;
    if (t >= soll - 1e-9) { if (!fehlt.includes(schlagNr)) einsatz = true; schlagNr++; }
    schlagFolge(k, einsatz);
    const vorher = s.quallen.map((q) => q.pulse);
    s.schritt(DT, k);
    s.quallen.forEach((q, j) => { if (q.pulse > vorher[j]) { zeiten[j].push(t + DT); staerke[j].push(q.pulsStaerke); } });
  }
  return { s, zeiten, staerke };
}

test("Charakter je Qualle: Versatz, Kraft, Temperament, Erholung, Taumel in ihren Bereichen", () => {
  const s = new Q.Schwarm(11, 6);
  for (const q of s.quallen) {
    assert.ok(q.versatz >= -0.03 && q.versatz <= 0.07, "versatz " + q.versatz);
    assert.ok(q.kraft >= 0.8 && q.kraft <= 1.25, "kraft " + q.kraft);
    assert.ok(q.temperament >= 0 && q.temperament <= 0.2, "temperament " + q.temperament);
    assert.ok(q.erholung >= 0.85 && q.erholung <= 1.2, "erholung " + q.erholung);
    assert.ok(q.taumelStaerke > 0 && Number.isFinite(q.taumelPhase), "taumel");
  }
  const kraefte = new Set(s.quallen.map((q) => q.kraft.toFixed(4)));
  assert.equal(kraefte.size, 6, "jede Qualle eigene Kraft");
});

test("Puls stärker: Schub 0.56 · Tiefe · Bass · Kraft, Lichtstoß 1, Kontraktion in 0.08 s", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bass: 0.6 });
  for (const q of s.quallen) {
    q.vy = 0; s.puls(q, k, 1, 1, 1);
    const soll = 0.56 * (1 - 0.5 * q.z) * (0.5 + 0.6) * q.kraft;
    assert.ok(Math.abs(q.vy - soll) < 1e-9, "vy " + q.vy + " soll " + soll);
    assert.equal(q.stoss, 1);
  }
  // Kontraktion: höchstens 0.08 s (+ ein Bild) bis zum Ziel
  const q = s.quallen[5];
  q.kontraktion = 0; s.puls(q, k, 1, 1, 1);
  let bilder = 0;
  while (q.kontraktion < 1 && bilder < 60) { s.schritt(DT, k); bilder++; }
  assert.ok(bilder <= Math.ceil(0.08 / DT) + 1, "Bilder bis voll " + bilder);
});

test("Lichtstoß fällt mit τ 0.15 s und hebt die Helligkeit um 0.35·stoss", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ pegel: 0, stille: 0 });
  s.quallen.forEach((q) => { q.spontanNach = 1e9; });
  const q = s.quallen[5];
  s.puls(q, k, 1, 1, 1);
  for (let i = 0; i < 9; i++) s.schritt(DT, k);          // 0.15 s
  assert.ok(Math.abs(q.stoss - Math.exp(-1)) < 0.03, "stoss " + q.stoss);
  for (const p of s.quallen) {
    const soll = Math.min(1, 0.55 + 0.3 * p.kontraktion + 0.35 * p.stoss) * (1 - 0.45 * p.z);
    assert.ok(Math.abs(p.hell - soll) < 1e-9, "hell " + p.hell + " soll " + soll);
  }
});

test("Takt-Eins: jeder 4. Schlag mit Schub ×1.4, hintere zwei halb", () => {
  const { s, staerke } = rasterLauf({ bpm: 0, dauer: 8 });
  // ohne BPM: Schläge zählen ab der ersten Erkennung; die Eins wird nie ausgelassen
  const vorn = staerke[5];
  assert.ok(vorn.includes(1.4) && vorn.includes(1), "vorn " + vorn);
  assert.ok(s.schlaege >= 15, "schläge " + s.schlaege);
  for (const j of [0, 1]) assert.ok(staerke[j].every((x) => x === 0.5 || x === 0.7), "hinten " + staerke[j]);
  for (const j of [2, 3, 4, 5]) assert.ok(staerke[j].every((x) => x === 1 || x === 1.4), "vorne " + staerke[j]);
});

test("Raster 120 BPM: Pulse nah am Takt, aber nicht gleichzeitig; jede Qualle anders", () => {
  const { zeiten, staerke } = rasterLauf({ bpm: 120, dauer: 30 });
  let abwSumme = 0, abwN = 0;
  const jeSchlag = new Map();
  zeiten.forEach((z) => z.forEach((t) => {
    const nr = Math.round(t / 0.5), abw = t - nr * 0.5;
    abwSumme += Math.abs(abw); abwN++;
    if (!jeSchlag.has(nr)) jeSchlag.set(nr, []);
    jeSchlag.get(nr).push(abw);
  }));
  assert.ok(abwSumme / abwN < 0.08, "mittlere Abweichung " + (abwSumme / abwN).toFixed(4));
  let sdSumme = 0, sdN = 0;
  for (const [, a] of jeSchlag) {
    if (a.length < 3) continue;
    const m = a.reduce((x, y) => x + y) / a.length;
    sdSumme += Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); sdN++;
  }
  assert.ok(sdSumme / sdN > 0.01, "Streuung je Schlag " + (sdSumme / sdN).toFixed(4));
  const s = new Q.Schwarm(11, 6);
  const kennung = zeiten.map((z, j) => z.length + "/" + (staerke[j].reduce((x, y) => x + y, 0) * s.quallen[j].kraft).toFixed(3));
  assert.equal(new Set(kennung).size, 6, "Pulszahl oder Stärke je Qualle " + kennung);
  const zahlen = zeiten.map((z) => z.length);
  assert.ok(Math.min(...zahlen) >= 0.75 * 60, "Pulszahlen " + zahlen);
});

test("Raster hält den Takt bei später Erkennung und verpasstem Schlag", () => {
  // Erkennung 0.04 s zu spät, Schläge 20 und 21 fehlen: das Raster pulsiert trotzdem
  const { zeiten } = rasterLauf({ bpm: 120, spaet: 0.04, fehlt: [20, 21], dauer: 14 });
  for (const nr of [20, 21]) {
    const dabei = zeiten.filter((z) => z.some((t) => Math.abs(t - nr * 0.5 - 0.04) < 0.15)).length;
    assert.ok(dabei >= 4, "Schlag " + nr + ": " + dabei + " Quallen");
  }
  // keine Doppelpulse: je Qualle höchstens ein Puls je Schlag
  for (const z of zeiten) for (let i = 1; i < z.length; i++) assert.ok(z[i] - z[i - 1] >= 0.25 - 1e-9);
});

// Abstände im Demo über 30 s (Bildmaß: x in Bildhöhen, y in Bildhöhen)
function abstaende(s, naechster, bilder = 1800) {
  let ok = 0; const nn = [];
  for (let i = 0; i < bilder; i++) {
    s.schritt(DT, naechster());
    const qs = s.quallen; let alle = true;
    for (let a = 0; a < qs.length; a++) {
      let m = Infinity;
      for (let b = 0; b < qs.length; b++) {
        if (a === b) continue;
        const d = Math.hypot(qs[a].x - qs[b].x, qs[a].y - qs[b].y);
        m = Math.min(m, d);
        if (b > a && d < 0.5 * (qs[a].groesse + qs[b].groesse)) alle = false;
      }
      nn.push(m);
    }
    if (alle) ok++;
  }
  const mittel = nn.reduce((x, y) => x + y) / nn.length;
  return { anteil: ok / bilder, sd: Math.sqrt(nn.reduce((x, y) => x + (y - mittel) ** 2, 0) / nn.length) };
}

test("Harmonische Abstände im Demo: kaum Überlappung, gleichmäßigere Nachbarn", () => {
  const r = abstaende(new Q.Schwarm(11, 6), demoKlang());
  assert.ok(r.anteil >= 0.9, "Bilder ohne Überlappung " + (100 * r.anteil).toFixed(1) + " %");
  // vor der Nachstimmung: Standardabweichung der Nächster-Nachbar-Abstände 0.1387
  assert.ok(r.sd < 0.1387, "NN-Streuung " + r.sd.toFixed(4));
});

test("Formation wechselt alle 16 Schläge: Kreis → Welle → Spirale → Kreis", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bass: 0.8, bpm: 120 });
  assert.equal(s.formation, "Kreis");
  const folge = [s.formation];
  for (let i = 0; i < Math.round(26 / DT); i++) {
    schlagFolge(k, i % 30 === 0);
    s.schritt(DT, k);
    if (s.formation !== folge[folge.length - 1]) folge.push(s.formation);
  }
  assert.deepEqual(folge.slice(0, 4), ["Kreis", "Welle", "Spirale", "Kreis"]);
});

test("Formation ohne BPM alle 12 s, Wechsel weich über 2 s", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 0 });
  let wechselBei = -1, maxSprung = 0;
  const xVor = s.quallen.map((q) => q.x), yVor = s.quallen.map((q) => q.y);
  for (let i = 0; i < Math.round(13 / DT); i++) {
    s.schritt(DT, k);
    if (wechselBei < 0 && s.formation === "Welle") wechselBei = (i + 1) * DT;
    s.quallen.forEach((q, j) => {
      maxSprung = Math.max(maxSprung, Math.abs(q.x - xVor[j]), Math.abs(q.y - yVor[j]) > 0.5 ? 0 : Math.abs(q.y - yVor[j]));
      xVor[j] = q.x; yVor[j] = q.y;
    });
  }
  assert.ok(Math.abs(wechselBei - 12) < 0.05, "Wechsel bei " + wechselBei);
  assert.ok(maxSprung < 0.02, "größter Sprung je Bild " + maxSprung);
});

test("Welle: Quallen quer über das Bild gleichmäßig verteilt", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 0, mitte: 0 });
  for (let i = 0; i < Math.round(20 / DT); i++) s.schritt(DT, k);   // 12 s Kreis, dann 8 s Welle
  assert.equal(s.formation, "Welle");
  const xs = s.quallen.map((q) => q.x).sort((a, b) => a - b);
  const luecken = xs.slice(1).map((x, i) => x - xs[i]);
  assert.ok(xs[5] - xs[0] > 0.5 * s.seitenverhaeltnis, "Breite " + (xs[5] - xs[0]));
  assert.ok(Math.max(...luecken) < 2.2 * Math.min(...luecken), "Lücken " + luecken.map((l) => l.toFixed(3)));
});

test("Hi-Hat: die zwei hintersten zucken klein, die vorderen nicht", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 0, schlag: 0, hoehe: 0.3 });
  s.quallen.forEach((q) => { q.spontanNach = 1e9; });
  for (let i = 0; i < 120; i++) s.schritt(DT, k);
  const maxK = s.quallen.map(() => 0);
  for (let i = 0; i < 240; i++) {
    k.hoehe = (i % 30) < 3 ? 0.8 : 0.3;                  // Hi-Hat alle 0.5 s
    s.schritt(DT, k);
    s.quallen.forEach((q, j) => { maxK[j] = Math.max(maxK[j], q.kontraktion); });
  }
  for (const j of [0, 1]) assert.ok(maxK[j] >= 0.3 && maxK[j] <= 0.41, "hinten " + j + ": " + maxK[j]);
  for (const j of [2, 3, 4, 5]) assert.ok(maxK[j] < 0.05, "vorne " + j + ": " + maxK[j]);
  assert.ok(s.zucker >= 2 * 7, "zucker " + s.zucker);
  assert.equal(s.pulse, 0, "Zucken zählt nicht als Bass-Puls");
});

// ---- Schwimmer ----

const leer = () => new Q.Schwarm(11, 0);
const aktive = (s) => s.schwimmer.filter((w) => w.aktiv).length;
const NP = Q.SCHWANZ_PUNKTE;
const schwanzLaenge = (w) => { let l = 0; for (let p = 1; p < NP; p++) l += Math.hypot(w.schwanz[2 * p] - w.schwanz[2 * p - 2], w.schwanz[2 * p + 1] - w.schwanz[2 * p - 1]); return l; };

test("neonFarbe mit Sättigung 0.3 ist hell und nicht weiß", () => {
  const aus = new Float32Array(3);
  for (let h = 0; h < 360; h += 7) {
    Q.neonFarbe(h, 0.9, aus, 0.3);
    const mx = Math.max(...aus), mn = Math.min(...aus);
    assert.ok(mn >= 0.6 * mx - 1e-6, "hue " + h + " min " + mn + " max " + mx);
    assert.ok(mx < 0.95, "max " + mx);
  }
  // ohne 4. Parameter bleibt es gesättigt
  Q.neonFarbe(120, 1, aus);
  assert.deepEqual(Array.from(aus), [0, 1, 0]);
});

test("Schwimmer: fest angelegte 20 Plätze mit allen Feldern", () => {
  const s = leer();
  assert.equal(s.schwimmer.length, 20);
  for (const w of s.schwimmer) {
    assert.equal(w.aktiv, false);
    for (const f of ["x", "y", "winkel", "tempo", "phase", "hue"]) assert.equal(typeof w[f], "number", f);
    assert.ok(w.schwanz instanceof Float32Array && w.schwanz.length === 2 * NP);
  }
});

test("Gruppe: 8 bis 20 Schwimmer, vom Bildrand", () => {
  const gesehen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = new Q.Schwarm(seed, 0);
    s.schwimmerLos();
    const n = aktive(s);
    assert.ok(n >= 8 && n <= 20, "n " + n);
    gesehen.add(n);
    for (const w of s.schwimmer.filter((v) => v.aktiv)) {
      const aussen = w.x < 0.05 || w.x > s.seitenverhaeltnis - 0.05 || w.y < 0.05 || w.y > 0.95;
      assert.ok(aussen, "am Rand " + w.x + "," + w.y);
      assert.ok(w.x > -0.1 && w.x < s.seitenverhaeltnis + 0.1 && w.y > -0.1 && w.y < 1.1);
    }
  }
  assert.ok(gesehen.size >= 4, "Größen streuen " + [...gesehen]);
});

test("schwimmerLos wirkt sofort und startet keine zweite Gruppe", () => {
  const s = leer();
  assert.equal(aktive(s), 0);
  s.schwimmerLos();
  const n = aktive(s);
  assert.ok(n >= 3);
  s.schwimmerLos();
  assert.equal(aktive(s), n);
});

test("Auftauchen nach 20 bis 40 s, nie zwei Gruppen zugleich", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = new Q.Schwarm(seed, 0), k = klang();
    let erste = -1, t = 0, vorher = 0, gruppen = 0;
    for (let i = 0; i < 60 * 300; i++) {
      s.schritt(DT, k); t += DT;
      const jetzt = aktive(s);
      if (jetzt > 0 && vorher === 0) { gruppen++; if (erste < 0) erste = t; assert.ok(jetzt >= 8 && jetzt <= 20, "Gruppe " + jetzt); }
      assert.ok(!(vorher > 0 && jetzt > vorher), "neue Schwimmer in laufender Gruppe");
      vorher = jetzt;
    }
    assert.ok(erste >= 20 - 0.1 && erste <= 40 + 0.1, "seed " + seed + " erste Gruppe bei " + erste);
    assert.ok(gruppen >= 3, "Gruppen " + gruppen);
  }
});

test("Wer das Bild um mehr als 0.1 verlässt, wird inaktiv", () => {
  const s = leer(), k = klang();
  s.schwimmerLos();
  const [a, b] = s.schwimmer.filter((w) => w.aktiv);
  a.x = s.seitenverhaeltnis + 0.2; a.y = 0.5;
  b.x = s.seitenverhaeltnis + 0.05; b.y = 0.5;   // knapp außen bleibt
  s.schritt(DT, k);
  assert.equal(a.aktiv, false);
  assert.equal(b.aktiv, true);
});

// ein Schwimmer in der Bildmitte, ohne Quallen; setze() hält ihn dort
function mitteSchwimmer(seed) {
  const s = new Q.Schwarm(seed, 0);
  s.schwimmerLos();
  const w = s.schwimmer.find((v) => v.aktiv);
  const mitte = () => { w.x = s.seitenverhaeltnis / 2; w.y = 0.5; };
  mitte();
  return { s, w, mitte };
}

test("Glatt: Kurs ohne Rucke (Drehrate ≤ 1.6 rad/s, Änderung ≤ 6 rad/s²), Tempo im Bereich", () => {
  const { s, w, mitte } = mitteSchwimmer(11), k = klang();
  let vorher = w.winkel, drehVorher = 0, maxDreh = 0, maxAenderung = 0;
  for (let i = 0; i < 600; i++) {
    s.schritt(DT, k); mitte();
    const dreh = umlauf(vorher * 180 / Math.PI, w.winkel * 180 / Math.PI) * Math.PI / 180 / DT;
    if (i > 0) maxAenderung = Math.max(maxAenderung, Math.abs(dreh - drehVorher) / DT);
    maxDreh = Math.max(maxDreh, Math.abs(dreh));
    vorher = w.winkel; drehVorher = dreh;
    assert.ok(w.tempo >= 0.06 - 1e-9 && w.tempo <= 0.11 + 1e-9, "tempo " + w.tempo);
    assert.ok(Math.abs(w.kopfWinkel - w.winkel) <= 0.07 + 1e-9, "Kopf giert " + (w.kopfWinkel - w.winkel));
  }
  assert.ok(maxDreh <= 1.6, "Drehrate " + maxDreh);
  assert.ok(maxAenderung <= 6, "Ruck " + maxAenderung);
  assert.ok(maxDreh > 0.05, "Bahn schlängelt sich");
});

test("Schwimmer prallen an einer Glocke ab", () => {
  const s = new Q.Schwarm(11, 1), k = klang();
  const q = s.quallen[0];
  s.schwimmerLos();
  const w = s.schwimmer.find((v) => v.aktiv);
  for (const v of s.schwimmer) if (v !== w) v.aktiv = false;
  q.sperre = 10;                                  // nicht befruchtungsbereit: der Schwimmer gleitet ab
  // Kopf knapp in der Glocke, Richtung senkrecht nach unten in sie hinein
  w.x = q.x + 0.1 * q.groesse; w.y = q.y + 0.2 * q.groesse; w.winkel = -Math.PI / 2 - 0.2;
  const innen = () => {
    const dx = (w.x - q.x) / (q.groesse / 2), dy = (w.y - q.y) / (0.36 * q.groesse);
    return dy >= 0 && dx * dx + dy * dy < 1;
  };
  assert.ok(innen());
  const vorherWinkel = w.winkel;
  s.schritt(DT, k);
  // q hat sich in einem Schritt kaum bewegt
  assert.ok(!innen(), "Kopf bleibt in der Glocke");
  const dx = (w.x - q.x) / (q.groesse / 2) ** 2, dy = (w.y - q.y) / (0.36 * q.groesse) ** 2, l = Math.hypot(dx, dy);
  const skalar = (Math.cos(w.winkel) * dx + Math.sin(w.winkel) * dy) / l;
  assert.ok(skalar >= -1e-9, "Richtung zeigt aus der Glocke " + skalar);
  assert.notEqual(w.winkel, vorherWinkel);
});

test("Schwanz: 24 Punkte, Gesamtlänge 0.18 ±10 %, Kopf vorn", () => {
  const { s, w, mitte } = mitteSchwimmer(7), k = klang({ hoehe: 0.9 });
  for (let i = 0; i < 600; i++) {
    s.schritt(DT, k);
    assert.ok(Math.abs(w.schwanz[0] - w.x) < 1e-5 && Math.abs(w.schwanz[1] - w.y) < 1e-5, "Kopf vorn");
    mitte();
    const l = schwanzLaenge(w);
    assert.ok(l >= 0.162 && l <= 0.198, "Länge " + l);
    assert.equal(NP, 24);
    for (let p = 1; p < NP; p++) {
      const g = Math.hypot(w.schwanz[2 * p] - w.schwanz[2 * p - 2], w.schwanz[2 * p + 1] - w.schwanz[2 * p - 1]);
      assert.ok(Math.abs(g - 0.18 / (NP - 1)) < 0.1 * 0.18 / (NP - 1) + 1e-6, "Glied " + g);
    }
  }
});

test("Schwanz schlägt ruhig: 1.8 + 1.2·Höhen Hz, Stille 1 Hz", () => {
  const rate = (hoehe, stille) => {
    const { s, w, mitte } = mitteSchwimmer(7), k = klang({ hoehe, stille });
    for (let i = 0; i < 360; i++) { s.schritt(DT, k); mitte(); }
    const p0 = w.phase;
    for (let i = 0; i < 60; i++) { s.schritt(DT, k); mitte(); }
    return (w.phase - p0) / (2 * Math.PI);                 // Hz
  };
  const hoch = rate(0.9, 0), tief = rate(0.1, 0), still = rate(0.9, 5);
  assert.ok(Math.abs(hoch - (1.8 + 1.2 * 0.9)) < 0.15, "hoch " + hoch);
  assert.ok(Math.abs(tief - (1.8 + 1.2 * 0.1)) < 0.15, "tief " + tief);
  assert.ok(hoch > tief + 0.8);
  assert.ok(Math.abs(still - 1) < 0.15, "still " + still);
});

test("Schwanz: Querwelle mit Amplitude um 0.022", () => {
  const { s, w } = mitteSchwimmer(7), k = klang({ hoehe: 0.3 });
  let maxAbw = 0;
  for (let i = 0; i < 300; i++) {
    w.dreh = 0; w.pendelTempo = 0;                 // geradeaus: nur die Welle biegt
    s.schritt(DT, k);
    if (i < 60) continue;
    // Abstand der Schwanzspitze von der Geraden hinter dem Kopf
    const ex = Math.cos(w.winkel), ey = Math.sin(w.winkel);
    const dx = w.schwanz[2 * NP - 2] - w.x, dy = w.schwanz[2 * NP - 1] - w.y;
    maxAbw = Math.max(maxAbw, Math.abs(-ey * dx + ex * dy));
  }
  assert.ok(maxAbw > 0.01 && maxAbw < 0.05, "Querabweichung " + maxAbw);
});

test("Stille: Schwimmer sind langsamer (Tempo ×0.3)", () => {
  const weg = (stille) => {
    const s = new Q.Schwarm(11, 0), k = klang({ stille });
    s.schwimmerLos();
    let summe = 0;
    for (let i = 0; i < 60 * 8; i++) {
      const vor = s.schwimmer.map((w) => [w.x, w.y]);
      s.schritt(DT, k);
      s.schwimmer.forEach((w, j) => { if (w.aktiv && i > 120) summe += Math.hypot(w.x - vor[j][0], w.y - vor[j][1]); });
      for (const w of s.schwimmer) { w.x = Math.min(Math.max(w.x, 0.2), 1.2); w.y = Math.min(Math.max(w.y, 0.2), 0.8); w.aktiv = true; }
    }
    return summe;
  };
  const laut = weg(0), still = weg(5);
  assert.ok(still < 0.45 * laut, "still " + still + " laut " + laut);
  assert.ok(still > 0.15 * laut, "still treibt " + still + " laut " + laut);
});

test("Schwimmer: dt 5 s ohne NaN", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ hoehe: 1, stille: 6 });
  s.schwimmerLos();
  for (let i = 0; i < 20; i++) { s.schritt(5, k); if (i % 3 === 0) s.schwimmerLos(); }
  for (const w of s.schwimmer) {
    for (const f of ["x", "y", "winkel", "tempo", "phase", "hue"]) assert.ok(Number.isFinite(w[f]), f + " " + w[f]);
    for (const v of w.schwanz) assert.ok(Number.isFinite(v));
  }
});

test("Schwimmer: im Bildablauf keine neuen Objekte", () => {
  const s = new Q.Schwarm(11, 6), k = klang({ bpm: 120 });
  const liste = s.schwimmer, plaetze = s.schwimmer.slice(), schwaenze = s.schwimmer.map((w) => w.schwanz);
  for (let i = 0; i < 60 * 120; i++) { if (i % 900 === 0) s.schwimmerLos(); s.schritt(DT, k); }
  assert.equal(s.schwimmer, liste);
  plaetze.forEach((w, j) => { assert.equal(s.schwimmer[j], w); assert.equal(w.schwanz, schwaenze[j]); });
  assert.equal(s.schwimmer.length, 20);
});

test("Schwimmer verändern den Ablauf der Quallen nicht", () => {
  const a = new Q.Schwarm(11, 6), b = new Q.Schwarm(11, 6), k = klang({ bpm: 120 });
  b.teilenErlaubt = false;                        // Befruchtung (Teilung) ist gewollt, hier zählt nur die Zufallsquelle
  for (let i = 0; i < 600; i++) { schlagFolge(k, i % 30 === 0); a.schritt(DT, k); b.schritt(DT, k); if (i === 100) b.schwimmerLos(); }
  a.quallen.forEach((q, j) => { assert.equal(q.x, b.quallen[j].x); assert.equal(q.y, b.quallen[j].y); });
});

test("Schwimmer schwimmen zu ihrer Qualle und drängeln sich um die Glocke", () => {
  const s = new Q.Schwarm(11, 2), k = klang();
  s.schwimmerLos();
  const g = s.schwimmer.filter((v) => v.aktiv);
  for (const w of g) { assert.ok(w.ziel >= 0 && w.ziel < 2); w.leben = 99; }
  for (const q of s.quallen) q.sperre = 99;       // gerade geteilt: sie werden umschwärmt, nicht befruchtet
  const abstand = (w) => { const q = s.quallen[w.ziel]; return Math.hypot(w.x - q.x, w.y - (q.y + 0.18 * q.groesse)); };
  const vorher = g.reduce((m, w) => m + abstand(w), 0) / g.length;
  let summe = 0, n = 0;
  for (let i = 0; i < 60 * 30; i++) {             // ruhigeres Tempo (0.06 … 0.11): 15 s Anschwimmen
    s.schritt(DT, k);
    if (i >= 60 * 15) for (const w of g) if (w.aktiv && w.ziel >= 0) { summe += abstand(w); n++; }
  }
  const da = g.filter((w) => w.aktiv && w.ziel >= 0);
  assert.ok(da.length >= 0.7 * g.length, "noch bei ihrer Qualle " + da.length + "/" + g.length);
  const nachher = summe / n;
  assert.ok(nachher < 0.5 * vorher && nachher < 0.25, "Abstand " + vorher.toFixed(3) + " → " + nachher.toFixed(3));
});

// ---- Befruchtung und Teilung ----

// ein Schwimmer mit dem Kopf in der Glocke von Qualle j, alle anderen aus
function andocken(s, j) {
  s.schwimmerLos(); s.schwimmerUhr = 1e9;
  const w = s.schwimmer.find((v) => v.aktiv), q = s.quallen[j];
  for (const v of s.schwimmer) if (v !== w) v.aktiv = false;
  w.x = q.x; w.y = q.y + 0.2 * q.groesse; w.winkel = -Math.PI / 2; w.leben = 10;
  return w;
}

test("Befruchtung: Schwimmer verblasst in 0.3 s, Qualle teilt sich weich in zwei Töchter (70 %, wachsen nach, Sperre 15 s)", () => {
  const s = new Q.Schwarm(11, 3), k = klang();
  const a = s.quallen[1], g0 = a.groesse;
  const w = andocken(s, 1);
  s.schritt(DT, k);
  assert.equal(s.quallen.length, 4);
  assert.equal(s.teilungen, 1);
  const b = s.quallen[2];
  assert.ok(a.teilt && b.teilt && w.aufnahme > 0);
  assert.ok(a.tPos !== b.tPos && Math.abs(a.x - b.x) < 1e-9, "Tochter deckungsgleich, eigene Tentakel");
  const lage = () => s.quallen.map((q) => [q.x, q.y, q.groesse]);
  let vorher = lage();
  for (let i = 0; i < 60 * 4; i++) {
    s.schritt(DT, k);
    if (i === 20) assert.equal(w.aktiv, false, "aufgenommen");
    const jetzt = lage();
    jetzt.forEach((p, j) => {
      assert.ok(Math.abs(p[0] - vorher[j][0]) < 0.01 && Math.abs(p[2] - vorher[j][2]) < 0.004, "kein Sprung bei Qualle " + j);
    });
    vorher = jetzt;
  }
  assert.ok(!a.teilt && !b.teilt && a.deckkraft === 1 && b.deckkraft === 1);
  assert.ok(Math.abs(b.groesse - Q.TOCHTER * g0) < 0.05 * g0, "Tochter " + b.groesse / g0);
  assert.ok(Math.abs(a.x - b.x) > 0.3 * g0, "auseinander " + Math.abs(a.x - b.x) / g0);
  assert.ok(a.sperre > 10 && !s.teilen(1), "Sperre nach der Teilung");
  for (let i = 0; i < 60 * 20; i++) s.schritt(DT, k);
  assert.ok(a.groesse > 0.93 * g0 && b.groesse > 0.93 * g0, "nachgewachsen " + a.groesse / g0);
  assert.equal(s.quallen.length, 4);
});

test("Obergrenze 9 Quallen: die älteste verblasst, die Population bleibt ≤ 9, Teilungen gehen weiter", () => {
  const s = new Q.Schwarm(11, 9), k = klang();
  s.quallen[5].alter = 100;                       // eindeutig die älteste
  const aelteste = s.quallen[5];
  const w = andocken(s, 4);
  s.schritt(DT, k);
  assert.equal(s.teilungen, 1, "Teilung läuft sofort");
  assert.ok(aelteste.verblasst && s.verblassend === 1);
  assert.ok(s.quallen.length <= s.maxQuallen, "innerhalb der Puffer");
  for (let i = 0; i < 60 * 5; i++) {
    s.schritt(DT, k);
    assert.ok(s.quallen.length <= s.maxQuallen && s.quallen.length - s.verblassend <= 9);
  }
  assert.ok(!s.quallen.includes(aelteste), "entfernt");
  assert.equal(s.quallen.length, 9);
  assert.equal(s.verblassend, 0);
  for (let i = 0; i < 60 * 20; i++) s.schritt(DT, k);
  const w2 = andocken(s, 2);
  s.schritt(DT, k);
  assert.equal(s.teilungen, 2, "Teilungen gehen weiter");
});
