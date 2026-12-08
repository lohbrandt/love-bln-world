// Tests für leuchtbild.js (nur reine Logik, kein WebGL). Aufruf: node --test ipad/riff-web/*.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

test("require ohne DOM wirft nicht", () => {
  assert.doesNotThrow(() => require("./leuchtbild.js"));
  const L = require("./leuchtbild.js");
  assert.equal(typeof L.verblassen, "function");
  assert.equal(typeof L.tonwert, "function");
  assert.equal(typeof L.Leuchtbild, "function");
});

test("verblassen(1/60) = 0.95, verblassen(1/120)² ≈ 0.95", () => {
  const { verblassen } = require("./leuchtbild.js");
  assert.ok(Math.abs(verblassen(1 / 60) - 0.95) < 1e-12);
  assert.ok(Math.abs(verblassen(1 / 120) ** 2 - 0.95) < 1e-12);
  assert.ok(verblassen(1 / 30) < verblassen(1 / 60));
});

test("tonwert: helle gesättigte Farbe bleibt gesättigt, nichts über 1", () => {
  const { tonwert } = require("./leuchtbild.js");
  const aus = new Float32Array(3);
  for (const [r, g, b] of [[4, 0, 4], [0, 6, 3], [9, 2, 0], [2, 2, 2], [0.3, 0, 0.6], [50, 10, 0]]) {
    const o = tonwert(r, g, b, aus);
    assert.equal(o, aus, "schreibt nach aus");
    for (const c of o) assert.ok(c >= 0 && c <= 1, "Kanal in 0…1: " + c);
    // Farbton und Sättigung bleiben: Verhältnisse der Kanäle wie am Eingang
    const m = Math.max(r, g, b), om = Math.max(o[0], o[1], o[2]);
    assert.ok(Math.abs(o[0] / om - r / m) < 1e-5 && Math.abs(o[1] / om - g / m) < 1e-5 && Math.abs(o[2] / om - b / m) < 1e-5);
  }
  // Magenta mit vierfacher Überhelligkeit bleibt Magenta: Grün bleibt 0, nicht Weiß
  const m = tonwert(4, 0, 4, aus);
  assert.equal(m[1], 0);
  assert.ok(m[0] > 0.99 && m[2] > 0.99);
  // Schwarz bleibt Schwarz, ohne NaN
  const s = tonwert(0, 0, 0, aus);
  assert.deepEqual(Array.from(s), [0, 0, 0]);
  // monoton: heller hinein, heller heraus (unterhalb der Kappung)
  assert.ok(tonwert(0.2, 0, 0, aus)[0] < tonwert(0.4, 0, 0, new Float32Array(3))[0]);
  // Kurve c/(1+c)·1.6 am hellsten Kanal
  assert.ok(Math.abs(tonwert(0.5, 0.25, 0, aus)[0] - 0.5 / 1.5 * 1.6) < 1e-6);
});

// Gleichgewicht einer ruhenden Qualle: Spur = Spur · verblassen(dt) + Szene · zufuhr(dt), Bild für Bild iteriert
function gleichgewicht(dt) {
  const { verblassen, zufuhr } = require("./leuchtbild.js");
  let spur = 0;
  for (let t = 0; t < 10; t += dt) spur = spur * verblassen(dt) + zufuhr(dt);
  return spur;
}

test("zufuhr: ruhende Qualle bei 60 und 120 Hz gleich hell, bei 60 Hz genau GEWINN", () => {
  const { zufuhr, GEWINN } = require("./leuchtbild.js");
  assert.ok(Math.abs(zufuhr(1 / 60) - GEWINN) < 1e-12);
  const g60 = gleichgewicht(1 / 60), g120 = gleichgewicht(1 / 120), g30 = gleichgewicht(1 / 30);
  assert.ok(Math.abs(g60 - g120) < 1e-6 * g60, g60 + " vs " + g120);
  assert.ok(Math.abs(g60 - g30) < 1e-6 * g60);
  // Gleichgewicht im halbhellen RGBA8-Puffer unter 1, damit nichts kappt
  assert.ok(g60 > 0.4 && g60 < 0.9, "Gleichgewicht " + g60);
});

test("Bild-Shader enthält dieselbe Tonwert-Formel wie tonwert()", () => {
  const { SHADER, TONWERT_GLSL, TONWERT_HUB } = require("./leuchtbild.js");
  assert.ok(SHADER.bild.includes(TONWERT_GLSL), "Bild-Shader nutzt TONWERT_GLSL");
  assert.ok(TONWERT_GLSL.includes("m / (1.0 + m) * " + TONWERT_HUB.toFixed(3)), "Kurve c/(1 + c)·HUB");
  assert.ok(TONWERT_GLSL.includes("max(max(c.r, c.g), c.b)"), "am hellsten Kanal");
  assert.ok(TONWERT_GLSL.includes("c * (min(1.0, "), "alle Kanäle gleich skaliert, auf 1 gekappt");
  // Die GLSL-Zeile als JS nachgerechnet ergibt dasselbe wie tonwert()
  const { tonwert } = require("./leuchtbild.js");
  const zeile = TONWERT_GLSL.match(/return c \* \((.*)\);\s*}\s*$/)[1].replace(/min\(/g, "Math.min(");
  const faktor = new Function("m", "return " + zeile + ";");
  for (const [r, g, b] of [[3, 1, 0], [0.2, 0.1, 0.4], [0, 9, 9]]) {
    const m = Math.max(r, g, b), o = tonwert(r, g, b, new Float32Array(3));
    assert.ok(Math.abs(o[0] - r * faktor(m)) < 1e-6 && Math.abs(o[2] - b * faktor(m)) < 1e-6);
  }
});

// RGBA8-Spurpuffer mit Dithering nachgebildet: Wert · verblassen + Rauschen ±DITHER/2, auf 1/255 gerundet
function spurSchritt(k, f, zufall) {
  const { DITHER } = require("./leuchtbild.js");
  return Math.round(Math.max(k / 255 * f + (zufall() - 0.5) * DITHER, 0) * 255);
}

test("Spur mit Dithering: jeder RGBA8-Rest verschwindet, im Mittel wie verblassen() (keine Stufen)", () => {
  const { verblassen, DITHER, SHADER } = require("./leuchtbild.js");
  const { zufallsquelle } = require("./riff.js");
  const zufall = zufallsquelle(5);
  assert.ok(Math.abs(DITHER - 1 / 255) < 1e-12, "Rauschen ±0.5/255");
  assert.ok(SHADER.spur.includes("rauschen(") && SHADER.szene.includes("rauschen("), "Spur- und Szenen-Shader dithern");
  for (const dt of [1 / 60, 1 / 120]) {
    const f = verblassen(dt);
    for (let start = 1; start <= 255; start += 6) {
      let k = start;
      for (let n = 0; n < 10 / dt && k > 0; n++) k = spurSchritt(k, f, zufall);
      assert.equal(k, 0, "Rest von " + start + "/255 bleibt bei dt " + dt + " stehen");
    }
  }
  // Mittel über viele Pixel folgt der echten Kurve, auch tief unten, wo Runden allein stehen bliebe (8/255 · 0.95 → 8)
  const f = verblassen(1 / 60);
  for (const [start, bilder] of [[100, 20], [8, 10]]) {
    let summe = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) { let k = start; for (let b = 0; b < bilder; b++) k = spurSchritt(k, f, zufall); summe += k; }
    const soll = start * Math.pow(f, bilder);
    assert.ok(Math.abs(summe / n - soll) < 0.1 * soll + 0.3, "Mittel " + (summe / n).toFixed(2) + " statt " + soll.toFixed(2));
  }
});

test("Glocke: heller Rand, farbig leuchtende Mitte (40–60 % des Randes), Fransen voll", () => {
  const { glockeDeckkraft } = require("./leuchtbild.js");
  const mitte = glockeDeckkraft(0), rand = glockeDeckkraft(1);
  assert.ok(rand >= 0.95 && rand <= 1.0001, "Rand und Fransen (rand = 1) voll: " + rand);
  assert.ok(mitte >= 0.4 * rand && mitte <= 0.6 * rand, "Mitte " + mitte);
  for (let r = 0; r <= 1; r += 0.05) assert.ok(glockeDeckkraft(r) >= 0.4 * rand, "nirgends dunkel: " + r);
  assert.ok(glockeDeckkraft(0.5) < glockeDeckkraft(0.95), "Rand leuchtet heraus");
});

test("bloomSchritt: Bezug dpr 1, skala 1 = 2.5; wächst mit dpr·skala", () => {
  const { bloomSchritt } = require("./leuchtbild.js");
  assert.equal(bloomSchritt(1, 1), 2.5);
  assert.equal(bloomSchritt(2, 1), 5);
  assert.equal(bloomSchritt(2, 0.5), 2.5);
  assert.equal(bloomSchritt(1, 0.75), 1.875);
});

test("Bloom- und Spur-Shader rechnen mit highp (Apple-GPUs: mediump = fp16 flimmert)", () => {
  const { SHADER } = require("./leuchtbild.js");
  for (const s of Object.values(SHADER)) assert.ok(!/mediump/.test(s));
});

test("leuchtFaktor: Blitz ×2 und Lichtstoß ×0.6 addieren sich", () => {
  const { leuchtFaktor } = require("./leuchtbild.js");
  assert.equal(leuchtFaktor({ blitz: 0, stoss: 0 }), 1);
  assert.ok(Math.abs(leuchtFaktor({ blitz: 0.5, stoss: 0.5 }) - 2.3) < 1e-12);
  assert.ok(Math.abs(leuchtFaktor({ blitz: 0, stoss: 1 }) - 1.6) < 1e-12);
});
