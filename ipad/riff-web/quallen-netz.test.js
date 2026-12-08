"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Schwarm, TENTAKEL, GLIEDER } = require("./quallen.js");
const { GLOCKE_SEGMENTE, GLOCKE_ECKEN, SCHWIMMER_ECKEN, QUALLE_ECKEN, istArm, glockenNetz, ringeNetz, bandNetz, armNetz, kopfNetz, netzGroesse } = require("./quallen-netz.js");

function glocke(kontraktion) {
  const s = new Schwarm(3, 1);
  const q = s.quallen[0];
  q.kontraktion = kontraktion;
  const aus = new Float32Array(GLOCKE_ECKEN * 3 + 30);
  const n = glockenNetz(q, aus, 3);
  return { q, aus, n };
}

function ausdehnung(g) {
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < g.n; i++) {
    const x = g.aus[3 + 3 * i], y = g.aus[4 + 3 * i];
    xMin = Math.min(xMin, x); xMax = Math.max(xMax, x); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
  }
  return { xMin, xMax, yMin, yMax };
}

test("Glocke: Eckenzahl stimmt mit GLOCKE_ECKEN überein", () => {
  assert.equal(GLOCKE_SEGMENTE, 32);
  assert.equal(GLOCKE_ECKEN, 32 * 3 * 2);
  assert.equal(glocke(0).n, GLOCKE_ECKEN);
});

test("Glocke: alle Ecken innerhalb ihrer Breite und Höhe", () => {
  for (const k of [0, 0.5, 1]) {
    const g = glocke(k), q = g.q, e = 1e-5;
    // Ruling (Tune): flacher Schirm, Höhe 0.36 (erst 0.6, dann 0.45), Kontraktion ×(1 − 0.2k) / ×(1 + 0.1k) statt 0.35 / 0.25
    const breite = q.groesse * (1 - 0.2 * k), hoehe = 0.36 * q.groesse * (1 + 0.1 * k), amp = 0.06 * q.groesse;
    const a = ausdehnung(g);
    assert.ok(a.xMin >= q.x - breite / 2 - e && a.xMax <= q.x + breite / 2 + e, "x");
    assert.ok(a.yMin >= q.y - amp - e && a.yMax <= q.y + hoehe + e, "y");
    assert.ok(a.yMax > q.y + 0.95 * hoehe, "Kuppel erreicht ihre Höhe");
  }
});

test("Glocke: Kontraktion macht schmaler und höher", () => {
  const a = ausdehnung(glocke(0)), b = ausdehnung(glocke(1));
  assert.ok(b.xMax - b.xMin < a.xMax - a.xMin);
  assert.ok(b.yMax > a.yMax);
});

test("Glocke: rand Mitte 0, Kuppelrand 1, sonst 0…1", () => {
  const g = glocke(0.3);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < g.n; i++) { const r = g.aus[5 + 3 * i]; min = Math.min(min, r); max = Math.max(max, r); }
  assert.equal(min, 0); assert.equal(max, 1);
  assert.ok(Math.abs(g.aus[3] - g.q.x) < 1e-6 && Math.abs(g.aus[4] - g.q.y) < 1e-6); assert.equal(g.aus[5], 0);
  for (let i = 0; i < g.n; i++) assert.ok(Number.isFinite(g.aus[3 + 3 * i]) && Number.isFinite(g.aus[4 + 3 * i]));
});

test("Glocke: schreibt nicht außerhalb von start…start+3·n", () => {
  const g = glocke(0);
  assert.equal(g.aus[0], 0); assert.equal(g.aus[2], 0);
  assert.equal(g.aus[3 + 3 * g.n], 0);
});

function band(pts, bA, bE) {
  const p = new Float32Array(pts);
  const aus = new Float32Array(p.length / 2 * 6 * 3 + 6);
  const n = bandNetz(p, 0, p.length / 2, bA, bE, aus, 0);
  return { aus, n };
}

test("Band: Breite an Anfang und Ende stimmt (±10 %)", () => {
  const b = band([0, 1, 0.01, 0.9, 0, 0.8, -0.01, 0.7, 0, 0.6], 0.04, 0.01);
  assert.equal(b.n, 4 * 6);
  const dist = (i, j) => Math.hypot(b.aus[3 * i] - b.aus[3 * j], b.aus[3 * i + 1] - b.aus[3 * j + 1]);
  assert.ok(Math.abs(dist(0, 1) - 0.04) < 0.004, "Anfang " + dist(0, 1));   // Ecken 0 und 1: links/rechts am ersten Punkt
  const e = b.n - 6;
  assert.ok(Math.abs(dist(e + 2, e + 4) - 0.01) < 0.001, "Ende " + dist(e + 2, e + 4));  // links/rechts am letzten Punkt
});

test("Band: rand läuft quer von −1 bis 1", () => {
  const b = band([0, 1, 0, 0.9, 0, 0.8], 0.04, 0.02);
  const r = new Set();
  for (let i = 0; i < b.n; i++) r.add(b.aus[3 * i + 2]);
  assert.deepEqual([...r].sort(), [-1, 1]);
});

test("Band senkrecht und waagerecht ohne NaN; zwei gleiche Punkte ohne NaN", () => {
  for (const pts of [[0, 1, 0, 0.5, 0, 0], [0, 0, 0.5, 0, 1, 0], [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], [0.3, 0.3, 0.3, 0.3]]) {
    const b = band(pts, 0.03, 0.01);
    for (let i = 0; i < b.n * 3; i++) assert.ok(Number.isFinite(b.aus[i]), "NaN bei " + i);
  }
});

test("Band: senkrechte Linie wird in x verbreitert", () => {
  const b = band([0.5, 1, 0.5, 0.5], 0.04, 0.04);
  const xs = [0, 1, 2].map((i) => b.aus[3 * i]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 0.039);
});

test("netzGroesse reicht für 7 Quallen", () => {
  const s = new Schwarm(5, 7);
  const aus = new Float32Array(netzGroesse(7, 0));
  let pos = 0;
  for (let i = 0; i < 7; i++) {
    pos += 3 * glockenNetz(s.quallen[i], aus, pos);
    pos += 3 * ringeNetz(s.quallen[i], aus, pos);
    for (let j = 0; j < TENTAKEL; j++) {
      if (istArm(j)) pos += 3 * armNetz(s.tentakel(i), j * (GLIEDER + 1), GLIEDER + 1, 0.04, 0.01, 0.3, aus, pos);
      else pos += 3 * bandNetz(s.tentakel(i), j * (GLIEDER + 1), GLIEDER + 1, 0.02, 0.004, aus, pos);
    }
  }
  assert.equal(pos, netzGroesse(7, 0));
  assert.equal(netzGroesse(7, 0), 7 * QUALLE_ECKEN * 3);
  for (const v of aus) assert.ok(Number.isFinite(v));
});

test("Glocke als Schirm: im Demo im Mittel Breite/Höhe ≥ 1.8", () => {
  const K = require("./klang.js");
  const s = new Schwarm(11, 6), d = new K.Dynamik(), p = new Uint8Array(1024), aus = new Float32Array(GLOCKE_ECKEN * 3);
  let summe = 0, n = 0, t = 0;
  for (let i = 0; i < 1800; i++) {
    K.demoSpektrum(t, p, 48000, 2048); t += 1 / 60;
    s.schritt(1 / 60, d.schritt(1 / 60, K.baender(p, 48000, 2048)));
    for (const q of s.quallen) {
      const m = glockenNetz(q, aus, 0);
      let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let e = 0; e < m; e++) { x0 = Math.min(x0, aus[3 * e]); x1 = Math.max(x1, aus[3 * e]); y1 = Math.max(y1, aus[3 * e + 1]); }
      summe += (x1 - x0) / (y1 - q.y); n++;           // Kuppelhöhe über dem Rand, ohne Fransen
    }
  }
  assert.ok(summe / n >= 1.8, "Breite/Höhe " + (summe / n).toFixed(3));
});

test("Glocke ist flach: Kuppelhöhe 0.36·groesse in Ruhe", () => {
  const g = glocke(0), a = ausdehnung(g);
  assert.ok(Math.abs(a.yMax - g.q.y - 0.36 * g.q.groesse) < 1e-5);
});

test("kopfNetz: Ellipse als Fächer aus 12 Dreiecken, längs zur Richtung", () => {
  const aus = new Float32Array(36 * 3 + 6);
  const n = kopfNetz(0.5, 0.4, Math.PI / 2, 0.012, 0.008, aus, 6);
  assert.equal(n, 36);
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity, mitte = 0, rand = 0;
  for (let i = 0; i < n; i++) {
    const x = aus[6 + 3 * i], y = aus[7 + 3 * i], r = aus[8 + 3 * i];
    xMin = Math.min(xMin, x); xMax = Math.max(xMax, x); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
    if (r === 0) { mitte++; assert.ok(Math.abs(x - 0.5) < 1e-6 && Math.abs(y - 0.4) < 1e-6); } else { assert.equal(r, 1); rand++; }
  }
  assert.equal(mitte, 12); assert.equal(rand, 24);
  // Winkel 90°: lange Achse a senkrecht
  assert.ok(Math.abs((yMax - yMin) - 2 * 0.012) < 1e-3, "Höhe " + (yMax - yMin));
  assert.ok(Math.abs((xMax - xMin) - 2 * 0.008) < 1e-3, "Breite " + (xMax - xMin));
});

test("netzGroesse(nQuallen, nSchwimmer = 20) deckt Schwimmer ab", () => {
  assert.equal(SCHWIMMER_ECKEN, 36 + 23 * 6);
  assert.equal(netzGroesse(6), netzGroesse(6, 20));
  assert.equal(netzGroesse(6, 20) - netzGroesse(6, 0), 20 * SCHWIMMER_ECKEN * 3);
  const aus = new Float32Array(SCHWIMMER_ECKEN * 3);
  const s = new Schwarm(3, 0); s.schwimmerLos();
  const sw = s.schwimmer.find((w) => w.aktiv);
  const n = kopfNetz(sw.x, sw.y, sw.winkel, 0.006, 0.004, aus, 0) + bandNetz(sw.schwanz, 0, 24, 0.004, 0.001, aus, 36 * 3) / 1;
  assert.equal(n, SCHWIMMER_ECKEN);
});

test("Ringe: vier Hufeisen liegen innerhalb der Kuppel", () => {
  const s = new Schwarm(3, 1), q = s.quallen[0], aus = new Float32Array(4 * 12 * 6 * 3);
  for (const k of [0, 1]) {
    q.kontraktion = k;
    const n = ringeNetz(q, aus, 0), a = q.groesse * (1 - 0.2 * k) / 2, h = 0.36 * q.groesse * (1 + 0.1 * k);
    assert.equal(n, 4 * 12 * 6);
    for (let e = 0; e < n; e++) {
      const ux = (aus[3 * e] - q.x) / a, uy = (aus[3 * e + 1] - q.y) / h;
      assert.ok(uy > 0 && ux * ux + uy * uy < 1, "Ecke " + e + " außerhalb");
    }
  }
});
