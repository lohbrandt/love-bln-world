// Tests für boerse.js (Fisch-Börse in der Szene: Körper, Singles, Platzwechsel, Nachwuchs, Kescher-Zugriffe).
// Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const S = require("./szene3d.js");
const L = require("./leben.js");
const { festerZufall } = require("./testzufall.js");
const test = (name, fn) => test0(name, (...a) => { festerZufall(7); return fn(...a); });

const K = () => ({ pegel: 0.3, bass: 0.3, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 });
const DT = 1 / 60;
function szene(opt = {}, seed = 7) {
  const s = new S.Szene3D(80, 34, seed, Object.assign({ boerse: true, boerseSchnell: true }, opt));
  s.dichte = 0.5;
  return s;
}
// Läuft `sek` Sekunden; prüft dabei, dass kein Körper zwischen zwei Bildern springt.
function laufe(s, sek, jeBild) {
  const k = K(), vorher = new Map();
  for (const [nr, f] of s.koerper) vorher.set(nr, Object.assign({}, f.lage));
  for (let i = 0, n = Math.round(sek / DT); i < n; i++) {
    s.schritt(DT, k);
    for (const [nr, f] of s.koerper) {
      const a = vorher.get(nr), l = f.lage;
      assert.ok(Number.isFinite(l.x + l.y + l.z + l.yaw + l.pitch), "Lage endlich");
      if (a) assert.ok(Math.hypot(l.x - a.x, l.y - a.y, l.z - a.z) < 0.5, "Sprung von #" + nr + " bei " + (i * DT).toFixed(2) + " s");
      if (a) Object.assign(a, l); else vorher.set(nr, Object.assign({}, l));
    }
    for (const nr of vorher.keys()) if (!s.koerper.has(nr)) vorher.delete(nr);
    if (jeBild && jeBild(i * DT) === true) return i * DT;
  }
  return sek;
}

test("ohne opt.boerse gibt es keine Börse", () => {
  const s = new S.Szene3D(80, 34, 7);
  assert.equal(s.leben, undefined);
  assert.equal(s.fische.length, 2);
  assert.equal(s.nimm(1), null);
});

test("Start: fünf Körper im Riff, die Plätze halten zwei davon, jeder aus seinem Erbgut", () => {
  const s = szene();
  laufe(s, 3);
  assert.equal(s.koerper.size, 5);
  assert.equal(s.leben.erwachsene.length, 5);
  for (const w of s.leben.erwachsene) {
    const f = s.koerper.get(w.nr);
    assert.ok(f && Math.abs(f.groesse - w.erbgut.laenge) < 1e-9);
    assert.ok(Math.abs(f.lage.x) <= s.welt.X_MAX + 0.01 && f.lage.y > 0 && f.lage.y <= s.welt.Y_MAX + 0.01);
  }
  const koerper = Array.from(s.koerper.values());
  assert.ok(koerper.includes(s.fische[0]) && koerper.includes(s.fische[1]) && s.fische[0] !== s.fische[1]);
  s.bild();
});

test("Dates besetzen die zwei Plätze neu, ohne dass ein Fisch springt", () => {
  const s = szene();
  let wechsel = 0, f0 = s.fische[0], f1 = s.fische[1];
  laufe(s, 60, () => {
    if (s.fische[0] !== f0 || s.fische[1] !== f1) { wechsel++; f0 = s.fische[0]; f1 = s.fische[1]; }
    if (s.leben.date && !s.boerse.wartend) {
      assert.equal(s.fische[0], s.koerper.get(s.leben.date.paar[0].nr));
      assert.equal(s.fische[1], s.koerper.get(s.leben.date.paar[1].nr));
    }
  });
  assert.ok(wechsel >= 3, "Wechsel: " + wechsel);
  assert.ok(s.leben.erwachsene.some((w) => w.paarungen > 0));
});

test("Tanzliebe und Rhythmus des Paars gehen ans Verhalten", () => {
  const s = szene();
  laufe(s, 3, () => !!s.leben.date);
  const [a, b] = s.leben.date.paar, bo = s.einzelEin.boerse;
  assert.deepEqual(bo.tanz, [a.erbgut.tanzliebe, b.erbgut.tanzliebe]);
  assert.ok(Math.abs(bo.versatz[0] - (1 - a.erbgut.rhythmus) * 0.12) < 1e-9);
  assert.equal(s.ein.boerse, bo);
});

test("Nachwuchs: sechs Geburten vom Paar des Geleges, später ein Erwachsener der Generation 1 an der Stelle des Jungen", () => {
  const s = szene();
  let eltern = null;
  laufe(s, 60, () => {
    if (!eltern && s.brut.zustand === "gelege") eltern = [s.fische[0], s.fische[1]].map((f) => s.leben.erwachsene.find((w) => s.koerper.get(w.nr) === f).nr);
    return s.leben.register.geboren === 6;
  });
  assert.ok(eltern, "es wurde gelaicht");
  const junge = s.leben.junge;
  assert.equal(junge.length, 6);
  for (const w of junge) { assert.equal(w.elterA, eltern[0]); assert.equal(w.elterB, eltern[1]); assert.equal(w.generation, 1); }
  assert.equal(s.brut.fische[0].palette !== undefined, true);
  laufe(s, 50, () => s.leben.erwachsene.some((w) => w.generation === 1));
  const neu = s.leben.erwachsene.filter((w) => w.generation === 1);
  assert.ok(neu.length >= 1, "ein Junges ist erwachsen geworden");
  const f = s.koerper.get(neu[0].nr);
  assert.ok(f.skala < 1 && f.skala > 0.15, "wächst noch: " + f.skala);
  laufe(s, 8);
  assert.equal(f.skala, 1);
  laufe(s, 25, () => s.leben.junge.length === 0);
  assert.equal(s.leben.junge.length, 0);
  assert.ok(s.leben.register.eintraege.filter((w) => w.generation === 1 && w.ende === "wanderschaft").length >= 4);
});

test("wer sein Höchstalter erreicht, schwimmt aus dem Bild: Wanderschaft, Körper fort", () => {
  const s = szene();
  laufe(s, 2);
  const w = s.leben.erwachsene.find((x) => !s.fische.includes(s.koerper.get(x.nr)));
  w.alter = w.erbgut.hoechstalter - 1;
  const dauer = laufe(s, 40, () => w.ende !== null);
  assert.equal(w.ende, "wanderschaft");
  assert.ok(dauer > 1, "er schwimmt erst hinaus: " + dauer);
  assert.equal(s.koerper.has(w.nr), false);
  laufe(s, 5);
});

test("auch ein Fisch auf einem Platz kann gehen: der Platz bekommt einen anderen", () => {
  const s = szene();
  laufe(s, 2);
  for (const w of s.leben.erwachsene) w.alter = w.erbgut.hoechstalter - 2 - w.nr;
  laufe(s, 90);
  assert.ok(s.leben.register.gestorben >= 5);
  assert.ok(s.leben.erwachsene.length >= 2 && s.leben.erwachsene.length <= 8);
  assert.ok(s.koerper.has(s.leben.erwachsene[0].nr));
  assert.ok(Array.from(s.koerper.values()).includes(s.fische[0]) && Array.from(s.koerper.values()).includes(s.fische[1]));
});

test("orte: nach bild() steht jeder Erwachsene mit Spalte, Zeile und Tiefe da", () => {
  const s = szene();
  laufe(s, 2);
  s.bild();
  assert.equal(s.orte.size, 5);
  for (const w of s.leben.erwachsene) {
    const o = s.orte.get(w.nr);
    assert.ok(Number.isFinite(o.spalte) && Number.isFinite(o.zeile) && Number.isFinite(o.tiefe));
  }
  const im = s.leben.erwachsene.filter((w) => { const o = s.orte.get(w.nr); return o.spalte >= 0 && o.spalte < 80 && o.zeile >= 0 && o.zeile < 34; });
  assert.ok(im.length >= 2);
});

test("nimm: ein Fisch im Date verlässt das Riff, das Date endet, die Szene läuft weiter", () => {
  const s = szene();
  laufe(s, 3, () => !!s.leben.date);
  const w = s.leben.date.paar[0], anderer = s.leben.date.paar[1];
  assert.equal(s.nimm(w.nr), w);
  assert.equal(w.ende, "mitgenommen");
  assert.equal(s.leben.date, null);
  assert.equal(s.koerper.has(w.nr), false);
  assert.ok(s.koerper.has(anderer.nr));
  assert.ok(Array.from(s.koerper.values()).includes(s.fische[0]) && Array.from(s.koerper.values()).includes(s.fische[1]));
  assert.equal(s.nimm(w.nr), null);
  assert.equal(s.nimm(9999), null);
  laufe(s, 20);
  s.bild();
  assert.equal(s.orte.has(w.nr), false);
});

test("nimm: die letzten zwei bleiben; danach wandert wieder einer zu", () => {
  const s = szene();
  laufe(s, 1);
  let genommen = 0;
  for (const w of s.leben.erwachsene.slice()) if (s.nimm(w.nr)) genommen++;
  assert.equal(genommen, 3);
  assert.equal(s.leben.erwachsene.length, 2);
  laufe(s, 3);
  assert.equal(s.leben.erwachsene.length, 3);
  assert.equal(s.koerper.size, 3);
});

test("setzeEin: ein Rückkehrer schwimmt vom Rand herein, mit Namen und Erbgut", () => {
  const s = szene();
  laufe(s, 1);
  const w = s.leben.erwachsene.find((x) => !s.fische.includes(s.koerper.get(x.nr))), datei = L.alsDatei(w);
  s.nimm(w.nr);
  const z = s.setzeEin(L.ausDatei(datei));
  assert.equal(z.name, w.name);
  const f = s.koerper.get(z.nr);
  assert.ok(Math.abs(f.lage.x) > s.welt.X_MAX, "beginnt außerhalb: " + f.lage.x);
  assert.equal(f.palette, s.koerper.get(z.nr).palette);
  laufe(s, 12);
  assert.ok(Math.abs(f.lage.x) < s.welt.X_MAX - 0.5, "ist hereingeschwommen: " + f.lage.x);
  while (s.setzeEin(L.ausDatei(datei))) { /* füllen */ }
  assert.equal(s.leben.erwachsene.length, 8);
  assert.equal(s.setzeEin(L.ausDatei(datei)), null);
  laufe(s, 5);
});

test("Stand: eine neue Szene aus dem gesicherten Stand hat dieselben Fische", () => {
  const s = szene();
  laufe(s, 5);
  const t = szene({ stand: s.leben.sichern() }, 99);
  assert.deepEqual(t.leben.erwachsene.map((w) => w.name), s.leben.erwachsene.map((w) => w.name));
  assert.equal(t.koerper.size, s.koerper.size);
  laufe(t, 5);
});

test("neue Dichte: jeder behält seinen Platz und seine Lage", () => {
  const s = szene();
  laufe(s, 2);
  const lagen = new Map(Array.from(s.koerper, ([nr, f]) => [nr, Object.assign({}, f.lage)]));
  const nr0 = s.leben.erwachsene.find((w) => s.koerper.get(w.nr) === s.fische[0]).nr;
  s.dichte = 0.7;
  for (const [nr, f] of s.koerper) assert.deepEqual(Object.assign({}, f.lage), lagen.get(nr));
  assert.equal(s.fische[0], s.koerper.get(nr0));
  laufe(s, 2);
});

test("ein Knall wirft die Börse nicht um", () => {
  const s = szene(), k = K();
  for (let i = 0; i < 600; i++) { k.knall = i % 120 === 60; s.schritt(DT, k); }
  s.bild();
  assert.ok(s.koerper.size >= 2);
});

test("Angler: mutige Singles kreisen um den Köder, scheue bleiben bei der Anemone", () => {
  const s = szene(), haken = { x: 1.6, y: 2.0, z: 0.3 };
  s.jagd = { koeder: haken, schritt: () => ({ gefressen: null, geangelt: null }), zeichne() {}, neueDichte() {} };
  const singles = s.leben.erwachsene.filter((w) => !s.fische.includes(s.koerper.get(w.nr)));
  singles.forEach((w, i) => { w.erbgut.mut = i === 0 ? 0.9 : 0.1; w.hoechstalter = 1e9; });
  const k = K(), summe = singles.map(() => 0);
  let n = 0;
  s.leben.schritt = () => ({ faellig: [], zugewandert: [], dateNeu: false, dateEnde: false });   // niemand wechselt den Platz
  for (let i = 0; i < 60 * 14; i++) {
    s.schritt(DT, k);
    if (i < 60 * 8) continue;
    n++;
    singles.forEach((w, q) => { const l = s.koerper.get(w.nr).lage; summe[q] += Math.hypot(l.x - haken.x, l.y - haken.y, l.z - haken.z); });
  }
  const mittel = summe.map((x) => x / n);
  assert.ok(mittel[0] < 0.6, "mutig: " + mittel[0]);
  for (let q = 1; q < mittel.length; q++) assert.ok(mittel[q] > mittel[0] + 0.4, "scheu " + q + ": " + mittel[q]);
});

test("Angler: wer anbeißt, fährt am Haken mit hinauf und endet im Register als Angler", () => {
  const s = szene();
  for (const w of s.leben.erwachsene) w.erbgut.mut = 0.9;
  s.jagd.raub.uhr = 1e9; s.jagd.angel.uhr = 0;
  const k = K();
  let hing = false, mitKoerper = false;
  for (let i = 0; i < 60 * 25; i++) {
    s.schritt(DT, k);
    if (s.jagd.angel.zustand !== "fort") hing = true; else if (hing) break;
    if (s.jagd.angel.fang) mitKoerper = true;
  }
  const geangelt = s.leben.register.eintraege.filter((w) => w.ende === "angler");
  assert.equal(geangelt.length, 1);
  assert.ok(mitKoerper, "der Körper fährt am Haken mit");
  assert.equal(s.koerper.has(geangelt[0].nr), false);
  assert.equal(s.leben.erwachsene.length, 4);
});
