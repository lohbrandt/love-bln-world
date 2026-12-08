// Tests für die Ansicht „Zuhause“ (szene3d.js mit opt.zuhause): der Fisch vom Stick schwimmt, die Kamera folgt ihm,
// zu Hause gibt es keinen Nachwuchs. Aufruf: node --test ipad/riff-web/*.test.js
const test0 = require("node:test");
const assert = require("node:assert/strict");
const S = require("./szene3d.js");
const { festerZufall } = require("./testzufall.js");
const test = (name, fn) => test0(name, (...a) => { festerZufall(7); return fn(...a); });

const klang = (w = {}) => Object.assign({ pegel: 0.3, bass: 0.5, mitte: 0.3, hoehe: 0.3, schlag: 0, knall: false, bpm: 0, stille: 0 }, w);
const ERBGUT = { laenge: 1.1, dicke: 1.0, streifen: 2, streifenBreite: 1, farbe: 0.95, flosse: 1, mut: 0.5, tanzliebe: 0.5, rhythmus: 0.5, hoechstalter: 3000 };
const datei = (name, erbgut) => ({ art: "riff-fisch", version: 1, name, generation: 3, erbgut, alter: 10, paarungen: 2 });

test("der Fisch vom Stick ist Fisch 0 (dem folgt die Kamera): Länge und Farbe aus seinem Erbgut, Name für die Anzeige", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: null } });
  assert.equal(s.fische[0].groesse, 1.1);
  assert.ok(s.fische[0].palette, "Körperfarbe aus dem Erbgut");
  assert.equal(s.zuhause.name, "Ayo");
  assert.equal(s.zuhause.generation, 3);
});

test("ohne Begleiter schwimmt ein namenloser kleiner Riff-Fisch mit (Länge 0.9, Standardfarbe)", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: null } });
  assert.equal(s.fische[1].groesse, 0.9);
  assert.equal(s.fische[1].palette, null);
  assert.equal(s.zuhause.begleiter, null);
});

test("mit Begleiter (der zweite Fisch vom Stick) hat Fisch 1 dessen Erbgut", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: datei("Mika", Object.assign({}, ERBGUT, { laenge: 1.4 })) } });
  assert.equal(s.fische[1].groesse, 1.4);
  assert.equal(s.zuhause.begleiter, "Mika");
});

test("Daten vom Stick sind Eingabe von außen: Merkmale werden geklemmt, Kaputtes ergibt keinen Zuhause-Fisch", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", Object.assign({}, ERBGUT, { laenge: 99 })), begleiter: { art: "x" } } });
  assert.equal(s.fische[0].groesse, 1.6);
  assert.equal(s.zuhause.begleiter, null);
  assert.throws(() => new S.Szene3D(142, 59, 7, { zuhause: { fisch: { art: "kaputt" } } }), /kein Fisch/);
});

test("zu Hause gibt es keinen Nachwuchs: auch mit schnellem Laichen bleibt die Brut leer (150 s)", () => {
  const s = new S.Szene3D(142, 59, 7, { laichenSchnell: 20, zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: datei("Mika", ERBGUT) } });
  const k = klang();
  let laichte = false;
  for (let i = 0; i < 150 * 60; i++) {
    s.schritt(1 / 60, k);
    if (s.verhalten.zustand === "laichen") laichte = true;
    assert.equal(s.brut.zustand, "leer");
  }
  assert.equal(laichte, false);
});

test("neue Dichte behält Länge und Farbe der Fische vom Stick", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: null } });
  const farbe = s.fische[0].palette;
  s.dichte = 0.6;
  assert.equal(s.fische[0].groesse, 1.1);
  assert.equal(s.fische[0].palette, farbe);
  assert.equal(s.fische[1].groesse, 0.9);
});

test("die Kamera folgt dem Fisch vom Stick (nach 20 s Musik höchstens 2 Einheiten von ihm entfernt)", () => {
  const s = new S.Szene3D(142, 59, 7, { zuhause: { fisch: datei("Ayo", ERBGUT), begleiter: null } });
  const k = klang({ pegel: 0.6, bpm: 120 });
  for (let i = 0; i < 20 * 60; i++) { s.schritt(1 / 60, k); if (i % 6 === 0) s.bild(); }
  assert.ok(Math.abs(s.kamera.kx - s.fische[0].lage.x) < 2, `Kamera ${s.kamera.kx.toFixed(2)}, Fisch ${s.fische[0].lage.x.toFixed(2)}`);
});

// ---------- Texte der Seite (zuhause.js) ----------
const Z = require("./zuhause.js");

test("Sprache aus dem Browser: de, en, fr, es, zh, ru; alles andere Englisch", () => {
  assert.deepEqual(["de-DE", "en-US", "fr", "es-MX", "zh-CN", "ru-RU", "pt-BR", "", undefined].map(Z.sprache),
    ["de", "en", "fr", "es", "zh", "ru", "en", "en", "en"]);
});

test("jede Sprache hat alle Texte, keiner leer", () => {
  const schluessel = Object.keys(Z.TEXTE.de).sort();
  for (const s of Z.SPRACHEN) {
    assert.deepEqual(Object.keys(Z.TEXTE[s]).sort(), schluessel, s);
    for (const k of schluessel) assert.ok(Z.TEXTE[s][k].trim(), s + "." + k);
  }
});

test("Anzeigezeile nennt Name, Generation und warum gerade dieser Fisch", () => {
  const z = Z.zeile({ grund: "frisch" }, { name: "Ayo", generation: 3, begleiter: null }, "de");
  assert.match(z, /Ayo/); assert.match(z, /3/); assert.match(z, /frisch aus dem Club/);
  assert.match(Z.zeile({ grund: "zufall" }, { name: "Mika", generation: 0, begleiter: "Ayo" }, "en"), /Mika.*Ayo/);
});
