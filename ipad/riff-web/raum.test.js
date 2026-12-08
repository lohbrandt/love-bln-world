// Tests für raum.js (Kamera: gedämpfte Tiefenfolge, Mindestabstand). Aufruf: node --test ipad/riff-web/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { Kamera } = require("./raum.js");

const SP = 142, ZE = 59, FISCH_Y = 1.5, FISCH_BREITE = 1.5;
const sx = new Float32Array(2), sy = new Float32Array(2), tz = new Float32Array(2);
const P = new Float32Array(6);

// Projizierte Breite (Zellen) eines Fisches der Größe 1.5 am Punkt [x, y, z].
function breite(k, x, y, z) {
  P[0] = x - FISCH_BREITE / 2; P[1] = y; P[2] = z;
  P[3] = x + FISCH_BREITE / 2; P[4] = y; P[5] = z;
  k.projiziere(P, 2, sx, sy, tz);
  return Math.abs(sx[1] - sx[0]);
}

test("Frontal: Fisch kommt näher und wird größer", () => {
  const k = new Kamera(SP, ZE);
  const b0 = breite(k, 0, FISCH_Y, 1.0);
  let z = 1;
  for (let i = 0; i < 120; i++) { z = 1.0 + (-2.3 - 1.0) * (i + 1) / 120; k.folge([0, FISCH_Y, z], 1 / 60); }
  const b1 = breite(k, 0, FISCH_Y, z);
  // Ruling: ≥ 1.4 statt 1.6 – bei τ 1.5 s hat die Kamera nach 2 s erst etwa 74 % des Weges nachgeholt.
  assert.ok(b1 / b0 >= 1.4, "Wachstum nur ×" + (b1 / b0).toFixed(2));
});

test("z folgt gedämpft (τ 1.5 s), nicht voll", () => {
  const k = new Kamera(SP, ZE);
  for (let i = 0; i < 60; i++) k.folge([0, FISCH_Y, 1.5], 1 / 60);
  // nach 1 s: etwa 1 − e^(−1/1.5) = 49 % des Weges
  assert.ok(k.kz > 0.6 && k.kz < 0.9, "kz = " + k.kz);
});

test("Mindestabstand: nie Bildfüllen", () => {
  for (const zz of [-2.8, -3.5, -5]) {
    const k = new Kamera(SP, ZE);
    for (let i = 0; i < 600; i++) {
      k.folge([0, FISCH_Y, zz], 1 / 60);
      if (i >= 60) assert.ok(breite(k, 0, FISCH_Y, zz) <= 0.6 * SP, "z " + zz + " Bild " + i + ": " + breite(k, 0, FISCH_Y, zz).toFixed(1));
    }
  }
});

test("Kein Ruck: Blickpunkt ändert sich je Bild höchstens 0.1", () => {
  const k = new Kamera(SP, ZE);
  let ax = k.kx, ay = k.ky, az = k.kz, maxd = 0;
  for (let i = 0; i < 60 * 12; i++) {
    const t = i / 60;
    const z = t < 2 ? 1 - 3.3 * t / 2 : t < 6 ? -2.3 - 0.5 * Math.min(1, (t - 2)) : t < 9 ? -2.8 : 1;
    k.folge([Math.sin(t) * 2, FISCH_Y, z], 1 / 60, 1, Math.cos(t) * 2);
    maxd = Math.max(maxd, Math.abs(k.kx - ax), Math.abs(k.ky - ay), Math.abs(k.kz - az));
    ax = k.kx; ay = k.ky; az = k.kz;
  }
  assert.ok(maxd <= 0.1, "max Sprung " + maxd);
});

// --- Panorama: stehende Kamera mit festem Maßstab ---
function punkt(k, x, y, z) {
  const sx = new Float32Array(1), sy = new Float32Array(1), t = new Float32Array(1);
  k.projiziere(new Float32Array([x, y, z]), 1, sx, sy, t);
  return { sx: sx[0], sy: sy[0] };
}

test("stehende Kamera: Blickpunkt in der Bildmitte bei 0.6 der Höhe, 41.75 Spalten je Welteinheit", () => {
  const k = new Kamera(777, 103, { zellenJeEinheit: 25 });
  k.stehe(0, 0.75, 0);
  const m = punkt(k, 0, 0.75, 0), r = punkt(k, 1, 0.75, 0);
  assert.ok(Math.abs(m.sx - 388.5) < 0.01, "sx " + m.sx);
  assert.ok(Math.abs(m.sy - 61.8) < 0.01, "sy " + m.sy);
  assert.ok(Math.abs(r.sx - m.sx - 41.75) < 0.01, "Δsx " + (r.sx - m.sx));
});

test("stehende Kamera: folge ändert nichts mehr", () => {
  const k = new Kamera(777, 103, { zellenJeEinheit: 25 });
  k.stehe(0, 0.75, 0);
  for (let i = 0; i < 120; i++) k.folge([5, 2, 1], 1 / 60, 2, 3);
  assert.deepEqual([k.kx, k.ky, k.kz, k.yaw, k.zoom], [0, 0.75, 0, 0, 1]);
});

test("ohne Angabe bleibt der Maßstab des Einzelbilds (0.42·zeilen)", () => {
  const k = new Kamera(142, 59);
  assert.ok(Math.abs(k.skalaY - 0.42 * 59) < 1e-9);
});
