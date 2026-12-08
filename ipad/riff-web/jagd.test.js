// Tests für jagd.js (Fisch-Börse Stufe 2: Raubfisch und Angler).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const J = require("./jagd.js");
const S = require("./szene3d.js");
const W = require("./welt.js");
const R = require("./raster.js");
const { festerZufall } = require("./testzufall.js");
const test = (name, fn) => test0(name, (...a) => { festerZufall(7); return fn(...a); });

const WELT = W.RIFF || { X_MAX: 6, Z_MIN: -2.8, Z_MAX: 2.5, Y_MAX: 2.4, panorama: false };
const ANEMONE = { x: 0, y: 1.35, z: 0.1 };
const DT = 0.05;
const tier = (nr, abstand, mut = 0.5) => ({ nr, mut, lage: { x: ANEMONE.x + abstand, y: ANEMONE.y, z: ANEMONE.z, yaw: 0, pitch: 0 } });
const ein = (erwachsene, junge = []) => ({ erwachsene, junge, anemone: ANEMONE, knall: false });
const neu = (seed = 7) => new J.Jagd(seed, WELT, 0.5, { schnell: true });

// Ein Durchzug des Raubfischs: sofort auslösen, laufen, bis er wieder fort ist. → Liste der Meldungen.
function durchzug(j, e, jeBild) {
  j.raub.uhr = 0; j.angel.uhr = 1e9;
  const meldungen = [];
  let war = false;
  for (let i = 0; i < 4000; i++) {
    const erg = j.schritt(DT, e);
    if (erg.gefressen) meldungen.push(Object.assign({}, erg.gefressen));
    if (j.raub.aktiv) war = true; else if (war) return meldungen;
    if (jeBild) jeBild(i, j);
  }
  assert.fail("der Raubfisch zieht nicht ab");
}

test("Raubfisch: kommt im Schnellmodus binnen 40 s und zieht in höchstens 30 s durch", () => {
  const j = neu(), e = ein([]);
  let erst = -1, fort = -1;
  for (let t = 0; t < 80 && fort < 0; t += DT) {
    j.schritt(DT, e);
    if (j.raub.aktiv && erst < 0) erst = t;
    if (!j.raub.aktiv && erst >= 0) fort = t;
  }
  assert.ok(erst >= 0 && erst <= 40, "erst " + erst);
  assert.ok(fort > erst + 5 && fort < erst + 30, "Durchzug " + (fort - erst));
  assert.ok(j.raub.fisch.groesse > 2.5);
});

test("Raubfisch: wer nah an der Anemone bleibt, ist sicher", () => {
  const j = neu(), e = ein([tier(1, 0.3), tier(2, -0.5)], [{ platz: 0, lage: tier(0, 0.55).lage }]);
  for (let i = 0; i < 10; i++) assert.deepEqual(durchzug(j, e), []);
});

test("Raubfisch: ein Tier weit draußen wird gefressen und genau ein Bild lang gemeldet", () => {
  const j = neu();
  assert.deepEqual(durchzug(j, ein([tier(4, 3)])), [{ art: "erwachsen", nr: 4, platz: -1 }]);
  assert.deepEqual(durchzug(j, ein([], [{ platz: 5, lage: tier(0, -3).lage }])), [{ art: "jung", nr: -1, platz: 5 }]);
});

test("Raubfisch: das fernere Tier trifft es mindestens doppelt so oft", () => {
  const j = neu(), e = ein([tier(1, 1.2), tier(2, 3.0)]), n = { 1: 0, 2: 0 };
  for (let i = 0; i < 200; i++) for (const m of durchzug(j, e)) n[m.nr]++;
  assert.ok(n[1] > 5 && n[2] >= 2 * n[1], JSON.stringify(n));
  assert.equal(n[1] + n[2], 200);
});

test("Raubfisch: ein Knall verscheucht ihn, er frisst nichts mehr", () => {
  const j = neu(), e = ein([tier(1, 3)]);
  const m = durchzug(j, e, (i) => { e.knall = i === 20; });
  assert.deepEqual(m, []);
});

test("Raubfisch: verschwindet das Opfer (Kescher), zieht er ohne Beute ab", () => {
  const j = neu(), e = ein([tier(1, 3)]);
  assert.deepEqual(durchzug(j, e, (i) => { if (i === 10) e.erwachsene.length = 0; }), []);
});

// Angler: sofort auslösen; läuft, bis die Schnur wieder fort ist.
function angeln(j, e, jeBild) {
  j.angel.uhr = 0; j.raub.uhr = 1e9;
  const aus = { geangelt: [], dauer: 0, zustaende: [] };
  let war = false;
  for (let i = 0; i < 4000; i++) {
    const erg = j.schritt(DT, e), z = j.angel.zustand;
    if (erg.geangelt !== null) aus.geangelt.push(erg.geangelt);
    if (aus.zustaende[aus.zustaende.length - 1] !== z) aus.zustaende.push(z);
    if (z !== "fort") { war = true; aus.dauer += DT; } else if (war) return aus;
    if (jeBild) jeBild(j, erg);
  }
  assert.fail("die Schnur fährt nicht hoch");
}

test("Angler: beißt keiner, fährt die Schnur nach 4 + 12 + 3 s leer hoch", () => {
  const j = neu(), aus = angeln(j, ein([tier(1, 0.2)]));
  assert.deepEqual(aus.geangelt, []);
  assert.deepEqual(aus.zustaende, ["senkt", "wartet", "hebt", "fort"]);
  assert.ok(Math.abs(aus.dauer - 19) < 0.3, "Dauer " + aus.dauer);
});

test("Angler: der Köder hängt nur beim Warten, auf Höhe 1.5…2.1 und im Sichtbaren", () => {
  const j = new J.Jagd(7, WELT, 0.5, { schnell: true, sichtX: 1.8 });
  assert.ok(j.rand > 3.9 && j.rand < 4.1);
  let gesehen = 0;
  angeln(j, ein([]), (jj) => {
    assert.equal(jj.koeder !== null, jj.angel.zustand === "wartet");
    if (jj.koeder) { gesehen++; assert.ok(jj.koeder.y >= 1.5 && jj.koeder.y <= 2.1 && Math.abs(jj.koeder.x) <= 1.5 && Math.abs(jj.koeder.x) >= 0.6, JSON.stringify(jj.koeder)); }
  });
  assert.ok(gesehen > 100);
});

test("Angler: wer auf 0.3 an den Haken kommt, beißt an und fährt mit hoch", () => {
  const j = neu(), fisch = tier(3, 2), e = ein([tier(1, 0.2), fisch]);
  const koerper = { lage: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, schwimm: { phase: 0 }, zeichne() {} };
  let hoch = -Infinity;
  const aus = angeln(j, e, (jj, erg) => {
    if (jj.koeder) { fisch.lage.x = jj.koeder.x + 0.3; fisch.lage.y = jj.koeder.y; fisch.lage.z = jj.koeder.z; }
    if (erg.geangelt === 3) { e.erwachsene.pop(); jj.haengeAn(koerper); }
    if (jj.angel.fang) hoch = Math.max(hoch, koerper.lage.y);
  });
  assert.deepEqual(aus.geangelt, [3]);
  assert.ok(aus.dauer < 4 + 1 + 3 + 0.3, "Dauer " + aus.dauer);
  assert.ok(hoch > WELT.Y_MAX + 0.5, "Höhe " + hoch);
  assert.equal(j.angel.fang, null);
});

test("zeichne: Raubfisch in Blau, Schnur und Haken als Zeichen", () => {
  const s = new S.Szene3D(80, 34, 7, { boerse: true, boerseSchnell: true });
  const kk = { pegel: 0.3, bass: 0.3, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 };
  for (let i = 0; i < 60; i++) s.schritt(1 / 60, kk);     // die Kamera steht
  const j = s.jagd, r = new R.Raster(80, 34), wasser = R.FARBEN.qualle;
  assert.ok(j.rand < 5, "Start nah am Bild: " + j.rand);
  const zaehle = () => { let fisch = 0, schnur = 0; const strich = R.GLYPHEN.indexOf("|");
    for (let i = 0; i < r.zeichen.length; i++) {
      if (r.farbe[i] >= wasser[0] && r.farbe[i] < wasser[0] + wasser[1] && r.zeichen[i]) fisch++;
      if (r.zeichen[i] === strich) schnur++;
    }
    return { fisch, schnur }; };
  j.zeichne(r, s.kamera, 0);
  assert.deepEqual(zaehle(), { fisch: 0, schnur: 0 });
  j.raub.uhr = 0; j.angel.uhr = 0;
  const e = ein([]);
  for (let i = 0; i < 110; i++) j.schritt(DT, e);          // 5.5 s: der Räuber ist mitten im Bild, der Haken hängt
  j.zeichne(r, s.kamera, 6);
  const n = zaehle();
  assert.ok(n.fisch > 20, "Raubfisch " + n.fisch);
  assert.ok(n.schnur >= 3, "Schnur " + n.schnur);
});
