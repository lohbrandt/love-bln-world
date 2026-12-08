// Tests für fenster.js (Fenster auf dem Schreibtisch → Ausschnitte eines gemeinsamen Zeichenrasters).
// Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { anordnung, schneide, monitore, feinabgleich } = require("./fenster.js");
const { Raster } = require("./raster.js");

// Die drei LG am Mac, in Punkten auf dem Schreibtisch
const LG = [
  { id: "a", x: 0, y: 0, breite: 2560, hoehe: 1440 },
  { id: "b", x: 2560, y: 180, breite: 1920, hoehe: 1080 },
  { id: "c", x: 4480, y: 144, breite: 2048, hoehe: 1152 },
];
const kurz = (a) => a.teile.map((t) => [t.id, t.spalte0, t.spalten, t.zeile0, t.zeilen]);

test("anordnung: drei Monitore nebeneinander, lückenlos in Spalten, Höhe nach der Lage", () => {
  const a = anordnung(LG);
  assert.deepEqual(kurz(a), [["a", 0, 304, 0, 102], ["b", 304, 228, 13, 77], ["c", 532, 243, 10, 82]]);
  assert.deepEqual([a.spalten, a.zeilen], [775, 102]);
});

test("anordnung: die Reihenfolge der Meldungen ist egal", () => {
  assert.deepEqual(anordnung([LG[2], LG[0], LG[1]]), anordnung(LG));
});

test("anordnung: fällt ein Fenster weg, schließen die übrigen lückenlos an", () => {
  const a = anordnung([LG[0], LG[2]]);
  assert.deepEqual(a.teile.map((t) => t.spalte0), [0, 304]);
  assert.equal(a.spalten, 547);
});

test("anordnung: keine Fenster, ein Fenster", () => {
  assert.deepEqual(anordnung([]), { spalten: 0, zeilen: 0, teile: [] });
  assert.deepEqual(kurz(anordnung([LG[1]])), [["b", 0, 228, 0, 77]]);
});

test("anordnung: Feinabgleich – skala ändert die Zellgröße, versatz schiebt um Zeilen", () => {
  assert.equal(anordnung([{ ...LG[1], skala: 1.25 }]).teile[0].spalten, 182);
  assert.equal(anordnung([{ ...LG[1], skala: 1.25 }]).teile[0].zeilen, 61);
  assert.equal(anordnung([{ ...LG[1], versatz: 3 }, LG[0]]).teile[1].zeile0, 16);
  assert.equal(anordnung([{ ...LG[0], versatz: -5 }, LG[1]]).teile[0].zeile0, 0, "nie über den oberen Rand");
});

test("anordnung: Fenster links vom Hauptmonitor steht vorn; gleiches x: nach id, beide mit eigenen Spalten", () => {
  const links = anordnung([LG[0], { id: "z", x: -1920, y: 0, breite: 1920, hoehe: 1080 }]);
  assert.deepEqual(links.teile.map((t) => [t.id, t.spalte0]), [["z", 0], ["a", 228]]);
  const gleich = anordnung([{ ...LG[0], id: "q" }, { ...LG[0], id: "p" }]);
  assert.deepEqual(gleich.teile.map((t) => [t.id, t.spalte0]), [["p", 0], ["q", 304]]);
});

test("schneide: kopiert den Ausschnitt, außerhalb des Bildes bleibt es leer", () => {
  const bild = { spalten: 10, zeilen: 4, zeichen: new Uint8Array(40), farbe: new Uint8Array(40), art: new Uint8Array(40) };
  for (let i = 0; i < 40; i++) { bild.zeichen[i] = i; bild.farbe[i] = 100 + i; bild.art[i] = i % 7; }
  const ziel = new Raster(4, 2);
  ziel.zeichen.fill(9);
  assert.equal(schneide(bild, { spalte0: 8, zeile0: 1, spalten: 4, zeilen: 2 }, ziel), ziel);
  assert.deepEqual(Array.from(ziel.zeichen), [18, 19, 0, 0, 28, 29, 0, 0]);
  assert.deepEqual(Array.from(ziel.farbe), [118, 119, 0, 0, 128, 129, 0, 0]);
  assert.deepEqual(Array.from(ziel.art), [18 % 7, 19 % 7, 0, 0, 28 % 7, 29 % 7, 0, 0]);
});

test("schneide: Ziel größer oder kleiner als der Teil, Ausschnitt unterhalb des Bildes", () => {
  const bild = { spalten: 3, zeilen: 2, zeichen: Uint8Array.from([1, 2, 3, 4, 5, 6]), farbe: new Uint8Array(6), art: new Uint8Array(6) };
  const gross = new Raster(4, 3);
  schneide(bild, { spalte0: 0, zeile0: 1, spalten: 3, zeilen: 2 }, gross);
  assert.deepEqual(Array.from(gross.zeichen), [4, 5, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test("monitore: Stück Welt je Fenster, aneinander anschließend, Mitte bei kx", () => {
  const a = anordnung(LG), m = monitore(a);
  assert.equal(m.length, 3);
  assert.ok(Math.abs(m[0].x0 + 775 / 2 / 41.75) < 1e-9);
  assert.ok(Math.abs(m[0].x1 - (304 - 387.5) / 41.75) < 1e-9);
  assert.equal(m[0].x1, m[1].x0); assert.equal(m[1].x1, m[2].x0);
  assert.ok(Math.abs(m[2].x1 - 775 / 2 / 41.75) < 1e-9);
  assert.ok(Math.abs(monitore(a, 2)[0].x0 - (2 - 775 / 2 / 41.75)) < 1e-9);
  assert.deepEqual(monitore(anordnung([])), []);
});

test("feinabgleich: Pfeile ändern Größe und Höhe in Grenzen, andere Tasten nichts", () => {
  const alt = { skala: 1, versatz: 0 };
  assert.deepEqual(feinabgleich(alt, "ArrowRight"), { skala: 1.02, versatz: 0 });
  assert.deepEqual(feinabgleich(alt, "ArrowLeft"), { skala: 0.98, versatz: 0 });
  assert.deepEqual(feinabgleich(alt, "ArrowUp"), { skala: 1, versatz: -1 });
  assert.deepEqual(feinabgleich(alt, "ArrowDown"), { skala: 1, versatz: 1 });
  assert.equal(feinabgleich({ skala: 1.5, versatz: 0 }, "ArrowRight").skala, 1.5);
  assert.equal(feinabgleich({ skala: 0.7, versatz: 0 }, "ArrowLeft").skala, 0.7);
  assert.equal(feinabgleich({ skala: 1, versatz: 40 }, "ArrowDown").versatz, 40);
  assert.equal(feinabgleich({ skala: 1, versatz: -40 }, "ArrowUp").versatz, -40);
  assert.equal(feinabgleich(alt, "x"), alt);
});
