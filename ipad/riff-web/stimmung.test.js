// Tests für stimmung.js (Höhepunkt und ruhige Stelle aus Pegel-Verlauf und Schlag-Dichte).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Stimmung, STIMMUNGEN } = require("./stimmung.js");

const DT = 1 / 60;

// Spielt Abschnitte {sek, pegel, schlagAbstand?} ab. Je Bild: Zustand, Zeit, Stimmung; Einsatz = Bild mit Schlag.
function spiele(abschnitte, s = new Stimmung()) {
  const k = { pegel: 0 };
  const verlauf = [];
  let t = 0, naechster = 0;
  for (const a of abschnitte) {
    const n = Math.round(a.sek / DT);
    for (let i = 0; i < n; i++) {
      k.pegel = typeof a.pegel === "function" ? a.pegel(i / n) : a.pegel;
      let einsatz = false;
      if (a.schlagAbstand && t >= naechster) { einsatz = true; naechster = t + a.schlagAbstand; }
      const w = s.schritt(DT, k, einsatz);
      verlauf.push({ t, w });
      t += DT;
    }
  }
  return { verlauf, s };
}
const erste = (v, w, ab = 0) => { const e = v.find((x) => x.w === w && x.t >= ab); return e ? e.t : -1; };
const dauer = (v, w) => v.filter((x) => x.w === w).length * DT;

test("Drop nach 30 s → hoehepunkt nach 3…6 s, zurück zu normal nach dem Drop", () => {
  const { verlauf } = spiele([
    { sek: 30, pegel: 0.4, schlagAbstand: 0.5 },
    { sek: 12, pegel: 0.7, schlagAbstand: 0.25 },
    { sek: 15, pegel: 0.4, schlagAbstand: 0.5 },
  ]);
  assert.equal(erste(verlauf, "hoehepunkt", 0), erste(verlauf, "hoehepunkt", 29), "vor dem Drop kein Höhepunkt");
  const t = erste(verlauf, "hoehepunkt", 30);
  assert.ok(t >= 33 && t <= 36.5, `Höhepunkt bei ${t}`);
  const ende = verlauf.filter((x) => x.t > 42).find((x) => x.w === "normal");
  assert.ok(ende, "wieder normal");
  assert.equal(verlauf[verlauf.length - 1].w, "normal");
});

test("Break → ruhig nach 3…6 s", () => {
  const { verlauf } = spiele([
    { sek: 30, pegel: 0.4, schlagAbstand: 0.5 },
    { sek: 12, pegel: 0.15, schlagAbstand: 1.0 },
  ]);
  assert.equal(erste(verlauf, "ruhig", 0) >= 30, true, "vorher nicht ruhig");
  const t = erste(verlauf, "ruhig", 30);
  assert.ok(t >= 33 && t <= 36.5, `ruhig bei ${t}`);
});

test("Stille ist nicht ruhig", () => {
  const { verlauf } = spiele([
    { sek: 30, pegel: 0.4, schlagAbstand: 0.5 },
    { sek: 15, pegel: 0.02 },
  ]);
  assert.equal(dauer(verlauf, "ruhig"), 0);
  assert.equal(verlauf[verlauf.length - 1].w, "normal");
});

test("kurzer Ausreißer 1 s → bleibt normal", () => {
  const { verlauf } = spiele([
    { sek: 30, pegel: 0.4, schlagAbstand: 0.5 },
    { sek: 1, pegel: 0.8, schlagAbstand: 0.15 },
    { sek: 10, pegel: 0.4, schlagAbstand: 0.5 },
  ]);
  assert.equal(dauer(verlauf, "hoehepunkt"), 0);
  assert.equal(dauer(verlauf, "ruhig"), 0);
});

test("Crescendo 60 s (pegel 0.2→0.8, Schläge 0.5 s) → höchstens 10 s hoehepunkt", () => {
  const { verlauf } = spiele([{ sek: 60, pegel: (p) => 0.2 + 0.6 * p, schlagAbstand: 0.5 }]);
  const d = dauer(verlauf, "hoehepunkt");
  assert.ok(d <= 10, `Höhepunkt ${d} s`);
});

test("schritt legt nichts an, bleibt endlich bei fehlenden Werten", () => {
  const s = new Stimmung();
  assert.deepEqual(STIMMUNGEN, ["normal", "hoehepunkt", "ruhig"]);
  for (const k of [{}, { pegel: NaN }, { pegel: undefined }, { pegel: Infinity }]) {
    const w = s.schritt(DT, k, false);
    assert.ok(STIMMUNGEN.includes(w));
  }
  assert.ok(Number.isFinite(s.lang) && Number.isFinite(s.kurz));
  const k = { pegel: 0.4 };
  const vorher = Object.keys(s).join();
  for (let i = 0; i < 100000; i++) s.schritt(DT, k, i % 30 === 0);
  assert.equal(Object.keys(s).join(), vorher);
  assert.ok(Number.isFinite(s.lang) && Number.isFinite(s.kurz));
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 100000; i++) s.schritt(DT, k, i % 30 === 0);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 100000;
  assert.ok(ms < 0.01, `${ms} ms je Schritt`);
});

// --- Echte Dynamik (klang.js) → Stimmung ---
const { Dynamik } = require("./klang.js");

// Abschnitte {sek, mal, kickAbstand?}: alle Bänder 0.6·mal, Bass und Tief mit Kick-Pulsen
// (0.6 → 1.0·mal, Abfall exp(−12·t)). Einsatz wie in verhalten.js: Schlag springt über 0.99.
function spieleDynamik(abschnitte, s = new Stimmung()) {
  const d = new Dynamik(), roh = { bass: 0, mitte: 0, hoehe: 0, tief: 0 };
  const verlauf = [];
  let t = 0, schlagVorher = 0;
  for (const a of abschnitte) {
    const n = Math.round(a.sek / DT);
    for (let i = 0; i < n; i++) {
      const ts = i * DT;
      const puls = a.kickAbstand ? Math.exp(-12 * (ts % a.kickAbstand)) : 0;
      roh.bass = roh.tief = Math.min(1, a.mal * (0.6 + 0.4 * puls));
      roh.mitte = roh.hoehe = 0.6 * a.mal;
      const k = d.schritt(DT, roh);
      const einsatz = k.schlag > 0.99 && schlagVorher <= 0.99;
      schlagVorher = k.schlag;
      verlauf.push({ t, w: s.schritt(DT, k, einsatz) });
      t += DT;
    }
  }
  return { verlauf, s };
}

test("Dynamik: leise Strophe (×0.4, Kicks laufen weiter) → ruhig nach 3…8 s", () => {
  const { verlauf } = spieleDynamik([
    { sek: 30, mal: 1, kickAbstand: 0.5 },
    { sek: 15, mal: 0.4, kickAbstand: 0.5 },
  ]);
  const t = erste(verlauf, "ruhig", 30);
  assert.ok(t >= 33 && t <= 38, `ruhig bei ${t}`);
});

test("Dynamik: leiser Aufbau, dann dichter lauter Refrain → hoehepunkt nach 2…6 s", () => {
  const { verlauf } = spieleDynamik([
    { sek: 30, mal: 0.4, kickAbstand: 0.5 },
    { sek: 12, mal: 1, kickAbstand: 0.25 },
  ]);
  const t = erste(verlauf, "hoehepunkt", 30);
  assert.ok(t >= 32 && t <= 36, `Höhepunkt bei ${t}`);
});

test("Dynamik: Liedanfang nach Stille und Neustart → kein falscher Höhepunkt", () => {
  const lied = { sek: 20, mal: 1, kickAbstand: 0.5 };
  const { verlauf } = spieleDynamik([{ sek: 20, mal: 0 }, lied, { sek: 6, mal: 0 }, lied]);
  assert.equal(dauer(verlauf, "hoehepunkt"), 0, `Höhepunkt ab ${erste(verlauf, "hoehepunkt")}`);
});
